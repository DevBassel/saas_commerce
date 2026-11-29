import { ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IENV, IOtp } from 'src/common/config/env.interface';
import { getTenantContext } from 'src/modules/auth/tenant-context';
import { TenantIdentity } from 'src/modules/auth/tenant-ref.util';
import { EmailService } from 'src/modules/email/email.service';
import { TenantManagerService } from 'src/modules/tenants/services/tenant-manager.service';
import { requireTenantContext } from 'src/modules/tenants/utils/tenant-scope';
import { User } from 'src/modules/users/entities/user.entity';
import { OtpErrorCode, otpError } from './constants/otp.constants';
import { OtpPurpose } from './constants/otp-purpose.enum';
import { OtpRedisService } from './otp-redis.service';

export interface RequestOtpInput {
  email: string;
  purpose: OtpPurpose;
  tenant?: TenantIdentity;
}

export interface VerifyOtpInput extends RequestOtpInput {
  code: string;
}

export interface VerifiedOtp {
  user: User;
}

@Injectable()
export class EmailOtpService {
  private readonly logger = new Logger(EmailOtpService.name);

  constructor(
    private readonly tenantManager: TenantManagerService,
    private readonly emailService: EmailService,
    private readonly config: ConfigService<IENV>,
    private readonly otpRedis: OtpRedisService,
  ) {}

  private async findRecipient(input: RequestOtpInput) {
    const tenant = input.tenant ?? requireTenantContext().tenant;
    if (
      !Number.isSafeInteger(tenant.id) ||
      tenant.id <= 0 ||
      typeof tenant.schemaName !== 'string' ||
      !tenant.schemaName.trim()
    ) {
      throw new ForbiddenException('Tenant context is required');
    }
    const users = await this.tenantManager.getRepository(User, tenant);
    const user = await users.findOneBy({ email: input.email });
    if (!user) {
      // An outage must not turn the generic response into an account-existence signal.
      await this.otpRedis.assertAvailable({
        tenantId: tenant.id,
        purpose: input.purpose,
      });
      return null;
    }
    return {
      user,
      target: {
        tenantId: tenant.id,
        purpose: input.purpose,
        identifier: user.email,
        userId: user.id,
      },
    };
  }

  async request(
    input: RequestOtpInput,
  ): Promise<{ success: true; resendCooldownSeconds: number }> {
    const recipient = await this.findRecipient(input);
    const { expirationSeconds, resendCooldownSeconds } =
      this.config.getOrThrow<IOtp>('otp');
    const response = { success: true as const, resendCooldownSeconds };
    if (!recipient) return response;

    const { target, user } = recipient;
    const code = await this.otpRedis.resendOtp(target);
    if (code === null) return response;

    const currentTenant = getTenantContext()?.tenant;
    try {
      await this.emailService.sendOtpEmail({
        to: user.email,
        code,
        purpose: input.purpose,
        expiresInSeconds: expirationSeconds,
        storeName:
          currentTenant?.id === target.tenantId
            ? currentTenant.name
            : undefined,
      });
    } catch {
      this.logger.error(
        `OTP email delivery failed for user=${user.id} purpose=${input.purpose}`,
      );
    }
    return response;
  }

  async verify(input: VerifyOtpInput): Promise<VerifiedOtp> {
    const recipient = await this.findRecipient(input);
    if (!recipient) throw otpError(OtpErrorCode.INVALID);

    const { target, user } = recipient;
    const result = await this.otpRedis.verifyOtp(target, input.code);
    if (result !== 'verified') throw otpError(result);
    return { user };
  }
}
