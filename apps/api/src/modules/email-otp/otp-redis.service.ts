import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomUUID } from 'node:crypto';
import type Redis from 'ioredis';
import { REDIS_CLIENT } from 'src/common/cache/cache.types';
import type { IENV, IOtp } from 'src/common/config/env.interface';
import { OtpPurpose } from './constants/otp-purpose.enum';
import { OtpErrorCode } from './constants/otp.constants';
import { FINISH_OTP, ISSUE_OTP, PROBE_OTP } from './otp-redis.scripts';
import {
  generateOtpCode,
  hashOtpCode,
  verifyOtpCode,
} from './utils/otp-code.util';

interface OtpScope {
  tenantId: number | 'platform';
  purpose: OtpPurpose;
}

export interface OtpTarget extends OtpScope {
  identifier: string;
  userId: number;
}

const purposes: Record<OtpPurpose, string> = {
  [OtpPurpose.EMAIL_VERIFICATION]: 'email-verification',
  [OtpPurpose.PASSWORD_RESET]: 'password-reset',
  [OtpPurpose.SENSITIVE_ACTION]: 'sensitive-action',
};

function scopedKey(
  { tenantId, purpose }: OtpScope,
  identifier: string,
): string {
  if (
    tenantId !== 'platform' &&
    !(Number.isSafeInteger(tenantId) && tenantId > 0)
  ) {
    throw new Error('Invalid OTP scope');
  }
  if (!Object.hasOwn(purposes, purpose)) throw new Error('Invalid OTP purpose');
  const scope = tenantId === 'platform' ? 'platform' : `tenant_${tenantId}`;
  return `otp:${scope}:${purposes[purpose]}:${createHash('sha256').update(identifier).digest('hex')}`;
}

export function otpRedisKey(target: OtpTarget): string {
  const mailbox = target.identifier.trim().toLowerCase();
  if (!mailbox || !Number.isSafeInteger(target.userId) || target.userId <= 0)
    throw new Error('Invalid OTP account');
  // SQL email uniqueness is case-sensitive. Distinct accounts and reused addresses
  // must never share even the resend budget, not just the verifier.
  return scopedKey(target, `${target.userId}:${mailbox}`);
}

type VerifyResult =
  | 'verified'
  | typeof OtpErrorCode.INVALID
  | typeof OtpErrorCode.EXPIRED
  | typeof OtpErrorCode.ALREADY_USED
  | typeof OtpErrorCode.TOO_MANY_ATTEMPTS;

@Injectable()
export class OtpRedisService {
  private readonly options: IOtp;

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Pick<Redis, 'get' | 'eval'>,
    config: ConfigService<IENV>,
  ) {
    this.options = config.getOrThrow<IOtp>('otp');
  }

  private async useRedis<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch {
      // Redis errors can include command arguments. Never log or expose them.
      throw new ServiceUnavailableException({
        code: 'OTP_STORAGE_UNAVAILABLE',
        message: 'Verification service is temporarily unavailable',
      });
    }
  }

  async assertAvailable(scope: OtpScope): Promise<void> {
    await this.useRedis(async () => {
      // Match script admission and ACLs without allocating state for unknown emails.
      const key = scopedKey(scope, 'availability');
      if ((await this.redis.eval(PROBE_OTP, 2, key, `${key}:state`)) !== 1)
        throw new Error();
    });
  }

  private async readChallenge(key: string) {
    const raw = await this.redis.get(key);
    if (raw === null) return null;
    const record = JSON.parse(raw) as { id: string; codeHash: string };
    if (
      typeof record.id !== 'string' ||
      !record.id ||
      !/^[0-9a-f]{64}$/.test(record.codeHash)
    ) {
      throw new Error('Invalid OTP record');
    }
    return record;
  }

  private async issue(
    key: string,
    args: [] | [previousId: string, record: string],
  ): Promise<boolean> {
    const {
      resendCooldownSeconds,
      requestWindowSeconds,
      maxRequests,
      expirationSeconds,
    } = this.options;
    const result = await this.redis.eval(
      ISSUE_OTP,
      2,
      key,
      `${key}:state`,
      args.length ? 'issue' : 'check',
      resendCooldownSeconds * 1000,
      requestWindowSeconds * 1000,
      maxRequests,
      expirationSeconds * 1000,
      ...args,
    );
    if (result !== 0 && result !== 1)
      throw new Error('Invalid OTP issue result');
    return result === 1;
  }

  canResendOtp(target: OtpTarget): Promise<boolean> {
    return this.useRedis(() => this.issue(otpRedisKey(target), []));
  }

  createOtp(target: OtpTarget): Promise<string | null> {
    return this.useRedis(async () => {
      const key = otpRedisKey(target);
      const { length, hashSecret, maxAttempts } = this.options;
      const previous = await this.readChallenge(key);
      let code: string;
      do {
        code = generateOtpCode(length);
      } while (
        previous &&
        verifyOtpCode(
          hashSecret,
          `${key}:${previous.id}`,
          code,
          previous.codeHash,
        )
      );
      const id = randomUUID();
      const codeHash = hashOtpCode(hashSecret, `${key}:${id}`, code);
      const issued = await this.issue(key, [
        previous?.id ?? '',
        JSON.stringify({ id, codeHash, attempts: 0, maxAttempts }),
      ]);
      return issued ? code : null;
    });
  }

  // Initial send and resend must use the same atomic replacement and limits.
  resendOtp(target: OtpTarget): Promise<string | null> {
    return this.createOtp(target);
  }

  verifyOtp(target: OtpTarget, code: string): Promise<VerifyResult> {
    return this.useRedis(async () => {
      const key = otpRedisKey(target);
      const current = await this.readChallenge(key);
      const match =
        current &&
        verifyOtpCode(
          this.options.hashSecret,
          `${key}:${current.id}`,
          code,
          current.codeHash,
        );
      const result = await this.redis.eval(
        FINISH_OTP,
        2,
        key,
        `${key}:state`,
        'verify',
        current?.id ?? '',
        match ? '1' : '0',
      );
      switch (result) {
        case 'verified':
          if (!match) throw new Error('Unmatched OTP verification result');
          return result;
        case OtpErrorCode.INVALID:
        case OtpErrorCode.EXPIRED:
        case OtpErrorCode.ALREADY_USED:
        case OtpErrorCode.TOO_MANY_ATTEMPTS:
          return result;
        default:
          throw new Error('Invalid OTP verification result');
      }
    });
  }

  deleteOtp(target: OtpTarget): Promise<void> {
    return this.useRedis(async () => {
      const key = otpRedisKey(target);
      if (
        (await this.redis.eval(
          FINISH_OTP,
          2,
          key,
          `${key}:state`,
          'delete',
        )) !== 'deleted'
      ) {
        throw new Error('Invalid OTP deletion result');
      }
    });
  }
}
