import { Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { compare } from 'bcrypt';
import Redis from 'ioredis';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { IENV, IOtp } from 'src/common/config/env.interface';
import { RoleKey } from 'src/common/constants/RoleKey.enum';
import { AuthService } from 'src/modules/auth/auth.service';
import { tenantStorage } from 'src/modules/auth/tenant-context';
import { EmailService } from 'src/modules/email/email.service';
import { MemoryEmailTransport } from 'src/modules/email/transports/memory-email.transport';
import { Permission } from 'src/modules/rbac/entities/permission.entity';
import { Role } from 'src/modules/rbac/entities/role.entity';
import { Tenant } from 'src/modules/tenants/entities/tenant.entity';
import { TenantStatus } from 'src/modules/tenants/enums/tenantStatus.enum';
import type { TenantManagerService } from 'src/modules/tenants/services/tenant-manager.service';
import type { TenantRef } from 'src/modules/tenants/utils/tenant.utils';
import { User } from 'src/modules/users/entities/user.entity';
import { UsersService } from 'src/modules/users/users.service';
import { OtpErrorCode } from '../../constants/otp.constants';
import { OtpPurpose } from '../../constants/otp-purpose.enum';
import { EmailOtpService } from '../../email-otp.service';
import { otpRedisKey, OtpRedisService } from '../../otp-redis.service';

const url = process.env.REDIS_URL;
const describeRedis = url ? describe : describe.skip;
const tenant = Object.assign(new Tenant(), {
  id: 41,
  schemaName: 'tenant_otp_test',
  name: 'OTP Test Store',
  status: TenantStatus.ACTIVE,
});
const inTenant = (test: () => Promise<void>) =>
  tenantStorage.run({ tenant, tenantSchema: tenant.schemaName }, test);
const otp: IOtp = {
  length: 6,
  hashSecret: randomUUID(),
  expirationSeconds: 120,
  resendCooldownSeconds: 60,
  requestWindowSeconds: 120,
  maxRequests: 5,
  maxAttempts: 5,
  requireEmailVerified: true,
};
const requestResponse = {
  success: true,
  resendCooldownSeconds: otp.resendCooldownSeconds,
};
const registrationResponse = { ...requestResponse, msg: 'register success' };
const oldPassword = 'oldPassword1';
const newPassword = 'newPassword2';
const registration = (email: string) => ({
  name: 'Customer',
  email,
  password: oldPassword,
});
const otpFailure = (code: OtpErrorCode) => ({
  status: 400,
  response: { code },
});

function buildFlow(client: Redis) {
  const config = new ConfigService<IENV>({
    otp,
    bcrypt: { rounds: 4 },
    app: { name: 'OTP Test' },
    email: { fromName: 'OTP Test' },
    jwt: {
      accessSecret: randomUUID(),
      refreshSecret: randomUUID(),
      accessExpiresIn: '5m',
      refreshExpiresIn: '1h',
      issuer: 'otp-test',
      audience: 'otp-test',
    },
  });
  const rows: User[] = [];
  type Where = Partial<Pick<User, 'id' | 'email'>>;
  const find = ({ id, email }: Where) =>
    rows.find((row) => (id != null ? row.id === id : row.email === email)) ??
    null;
  const repo = {
    findOneBy: find,
    findOne: ({ where }: { where: Where }) => find(where),
    create: (data: Partial<User>) =>
      Object.assign(
        new User(),
        {
          id: rows.length + 1,
          emailVerified: false,
          jti: null,
          tokenVersion: 0,
        },
        data,
      ),
    save: (row: User) => {
      rows.push(row);
      return row;
    },
    update: jest.fn(
      (
        { id }: { id: number },
        {
          tokenVersion,
          ...patch
        }: Partial<Pick<User, 'emailVerified' | 'password' | 'jti'>> & {
          tokenVersion?: () => string;
        },
      ) => {
        const row = find({ id });
        if (!row) throw new Error('Unexpected user update');
        Object.assign(row, patch);
        if (tokenVersion) row.tokenVersion += 1;
      },
    ),
  };
  const manager = {
    getRepository(entity: unknown, scope: TenantRef) {
      if (scope.schemaName !== tenant.schemaName)
        throw new Error('Unexpected tenant');
      if (entity === User) return repo;
      if (entity === Role)
        return {
          findOneBy: ({ key }: { key: RoleKey }) =>
            key === RoleKey.CUSTOMER ? { id: 1, key } : null,
        };
      if (entity === Permission) return { findBy: () => [] };
      throw new Error('Unexpected repository');
    },
  } as unknown as TenantManagerService;
  const users = new UsersService(
    {} as never,
    {} as never,
    {} as never,
    manager,
    config,
    {} as never,
    {} as never,
  );
  const transport = new MemoryEmailTransport();
  const facade = new EmailOtpService(
    manager,
    new EmailService(transport, config),
    config,
    new OtpRedisService(client, config),
  );
  const auth = new AuthService(
    users,
    new JwtService(),
    config,
    {
      findBySchemaName: (schema: string) =>
        schema === tenant.schemaName ? tenant : null,
    } as never,
    {} as never,
    facade,
  );
  return { auth, rows, transport, update: repo.update };
}

function deliveredCode(
  transport: MemoryEmailTransport,
  index: number,
  email: string,
  purpose: 'verify your email address' | 'reset your password',
) {
  const message = transport.sent[index];
  expect(message.to).toBe(email);
  expect(message.subject).toContain(purpose);
  const code = /code is: (\d{6})\b/.exec(message.text)?.[1];
  if (!code) throw new Error('No verification code in delivered message');
  return code;
}

describeRedis('Tenant auth OTP workflows (live Redis)', () => {
  const cleanupKeys = new Set<string>();
  let cleanup: Redis;
  let client: Redis;
  let h: ReturnType<typeof buildFlow>;
  const trackEmail = (identifier: string, userId: number) => {
    for (const purpose of [
      OtpPurpose.EMAIL_VERIFICATION,
      OtpPurpose.PASSWORD_RESET,
    ]) {
      const key = otpRedisKey({
        tenantId: tenant.id,
        purpose,
        identifier,
        userId,
      });
      cleanupKeys.add(key);
      cleanupKeys.add(`${key}:state`);
    }
    return identifier;
  };
  const newEmail = () =>
    trackEmail(`Customer-${randomUUID()}@example.test`, h.rows.length + 1);

  beforeAll(async () => {
    cleanup = new Redis(url!, {
      lazyConnect: true,
      enableOfflineQueue: false,
      connectTimeout: 1500,
      commandTimeout: 1500,
      maxRetriesPerRequest: 0,
      retryStrategy: () => null,
    });
    await cleanup.connect();
  });
  beforeEach(async () => {
    client = cleanup.duplicate();
    await client.connect();
    h = buildFlow(client);
  });
  afterEach(async () => {
    jest.restoreAllMocks();
    try {
      if (cleanupKeys.size) await cleanup.del(...cleanupKeys);
    } finally {
      cleanupKeys.clear();
      if (client?.status === 'ready') await client.quit();
    }
  });
  afterAll(async () => {
    if (cleanup?.status === 'ready') await cleanup.quit();
  });

  it('verifies the registered user without issuing a session; only reset confirmation revokes a session', () =>
    inTenant(async () => {
      const email = newEmail();
      const verification = { email, purpose: OtpPurpose.EMAIL_VERIFICATION };
      const reset = { email, purpose: OtpPurpose.PASSWORD_RESET };
      await expect(h.auth.register(registration(email))).resolves.toEqual(
        registrationResponse,
      );
      const [user] = h.rows;
      expect(user).toMatchObject({
        email,
        emailVerified: false,
        tokenVersion: 0,
        jti: null,
      });
      const verifyCode = deliveredCode(
        h.transport,
        0,
        email,
        'verify your email address',
      );
      await expect(h.auth.requestEmailOtp(verification)).resolves.toEqual(
        requestResponse,
      );
      await expect(
        h.auth.requestEmailOtp({ ...verification, email: email.toLowerCase() }),
      ).resolves.toEqual(requestResponse);
      expect(h.transport.sent).toHaveLength(1);
      await expect(
        h.auth.verifyEmailOtp({
          ...verification,
          email: email.toLowerCase(),
          code: verifyCode,
        }),
      ).rejects.toMatchObject(otpFailure(OtpErrorCode.INVALID));
      await expect(
        h.auth.confirmPasswordReset({ email, code: verifyCode, newPassword }),
      ).rejects.toMatchObject(otpFailure(OtpErrorCode.INVALID));
      await expect(
        h.auth.login({ email, password: oldPassword }),
      ).rejects.toMatchObject({
        status: 401,
        response: { code: 'EMAIL_NOT_VERIFIED' },
      });
      expect(h.update).not.toHaveBeenCalled();

      await expect(
        h.auth.verifyEmailOtp({ ...verification, code: verifyCode }),
      ).resolves.toEqual({ verified: true });
      expect(user).toMatchObject({
        emailVerified: true,
        tokenVersion: 0,
        jti: null,
      });
      await expect(
        h.auth.verifyEmailOtp({ ...verification, code: verifyCode }),
      ).rejects.toMatchObject(otpFailure(OtpErrorCode.ALREADY_USED));
      const session = await h.auth.login({ email, password: oldPassword });
      const activeJti = user.jti;
      expect(activeJti).toEqual(expect.any(String));
      await expect(h.auth.requestEmailOtp(reset)).resolves.toEqual(
        requestResponse,
      );
      expect(h.transport.sent).toHaveLength(2);
      const resetCode = deliveredCode(
        h.transport,
        1,
        email,
        'reset your password',
      );
      await expect(
        h.auth.verifyEmailOtp({ ...reset, code: resetCode }),
      ).rejects.toMatchObject(
        otpFailure(OtpErrorCode.PURPOSE_REQUIRES_CONFIRM),
      );
      expect(user).toMatchObject({ jti: activeJti, tokenVersion: 0 });

      const confirmation = { email, code: resetCode, newPassword };
      await expect(h.auth.confirmPasswordReset(confirmation)).resolves.toEqual({
        success: true,
      });
      await expect(compare(newPassword, user.password)).resolves.toBe(true);
      await expect(
        h.auth.refresh_user_credentials(session.refresh_token),
      ).rejects.toThrow('Token revoked');
      await expect(
        h.auth.confirmPasswordReset(confirmation),
      ).rejects.toMatchObject(otpFailure(OtpErrorCode.ALREADY_USED));
      expect(user).toMatchObject({
        emailVerified: true,
        tokenVersion: 1,
        jti: null,
      });
      await expect(
        h.auth.login({ email, password: oldPassword }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      await expect(
        h.auth.login({ email, password: newPassword }),
      ).resolves.toMatchObject({ id: user.id, verified: true });
    }));

  it('keeps concurrent case-distinct accounts and their cooldowns independent', () =>
    inTenant(async () => {
      const first = newEmail();
      const second = trackEmail(first.toLowerCase(), 2);
      await h.auth.register(registration(first));
      await h.auth.register(registration(second));
      const purpose = OtpPurpose.EMAIL_VERIFICATION;
      for (const [i, email] of [first, second].entries()) {
        const code = deliveredCode(
          h.transport,
          i,
          email,
          'verify your email address',
        );
        await expect(
          h.auth.verifyEmailOtp({ email, purpose, code }),
        ).resolves.toEqual({ verified: true });
      }
    }));

  it('does not verify a replacement account with a pending code for the previous owner of its email', () =>
    inTenant(async () => {
      const email = newEmail();
      await h.auth.register(registration(email));
      const code = deliveredCode(
        h.transport,
        0,
        email,
        'verify your email address',
      );
      const [previous] = h.rows;
      h.rows[0] = Object.assign(new User(), previous, { id: previous.id + 1 });

      await expect(
        h.auth.verifyEmailOtp({
          email,
          purpose: OtpPurpose.EMAIL_VERIFICATION,
          code,
        }),
      ).rejects.toMatchObject(otpFailure(OtpErrorCode.INVALID));
      expect(h.rows[0].emailVerified).toBe(false);
      expect(h.update).not.toHaveBeenCalled();
    }));

  it('fails closed during an outage without delivering email, applying an OTP effect, or undoing registration', () =>
    inTenant(async () => {
      const email = newEmail();
      await h.auth.register(registration(email));
      await h.auth.requestEmailOtp({
        email,
        purpose: OtpPurpose.PASSWORD_RESET,
      });
      const verifyCode = deliveredCode(
        h.transport,
        0,
        email,
        'verify your email address',
      );
      const resetCode = deliveredCode(
        h.transport,
        1,
        email,
        'reset your password',
      );
      const [user] = h.rows;
      const originalHash = user.password;
      const ended = once(client, 'end');
      client.disconnect();
      await ended;

      const unavailable = {
        status: 503,
        response: {
          code: 'OTP_STORAGE_UNAVAILABLE',
          message: 'Verification service is temporarily unavailable',
        },
      };
      const unknown = newEmail();
      for (const address of [email, unknown]) {
        const verification = {
          email: address,
          purpose: OtpPurpose.EMAIL_VERIFICATION,
        };
        await expect(
          h.auth.requestEmailOtp(verification),
        ).rejects.toMatchObject(unavailable);
        await expect(
          h.auth.verifyEmailOtp({ ...verification, code: verifyCode }),
        ).rejects.toMatchObject(unavailable);
        await expect(
          h.auth.confirmPasswordReset({
            email: address,
            code: resetCode,
            newPassword,
          }),
        ).rejects.toMatchObject(unavailable);
      }
      jest
        .spyOn(Logger.prototype, 'error')
        .mockImplementationOnce(() => undefined);
      await expect(h.auth.register(registration(unknown))).resolves.toEqual(
        registrationResponse,
      );
      expect(h.rows[1]).toMatchObject({
        email: unknown,
        emailVerified: false,
        tokenVersion: 0,
        jti: null,
      });
      expect(user).toMatchObject({
        password: originalHash,
        emailVerified: false,
        tokenVersion: 0,
        jti: null,
      });
      expect(h.transport.sent).toHaveLength(2);
      expect(h.update).not.toHaveBeenCalled();
    }));

  it('keeps registration and cooldown in effect when the mail transport rejects the send', () =>
    inTenant(async () => {
      const email = newEmail();
      jest
        .spyOn(Logger.prototype, 'error')
        .mockImplementationOnce(() => undefined);
      const send = jest
        .spyOn(h.transport, 'send')
        .mockRejectedValueOnce(new Error('SMTP unavailable'));
      await expect(h.auth.register(registration(email))).resolves.toEqual(
        registrationResponse,
      );
      await expect(
        h.auth.requestEmailOtp({
          email,
          purpose: OtpPurpose.EMAIL_VERIFICATION,
        }),
      ).resolves.toEqual(requestResponse);
      expect(send).toHaveBeenCalledTimes(1);
      expect(h.transport.sent).toHaveLength(0);
      expect(h.rows[0]).toMatchObject({
        email,
        emailVerified: false,
        jti: null,
      });
      expect(h.update).not.toHaveBeenCalled();
    }));
});
