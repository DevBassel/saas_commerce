import {
  ForbiddenException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { IENV } from 'src/common/config/env.interface';
import { tenantStorage } from 'src/modules/auth/tenant-context';
import { Tenant } from 'src/modules/tenants/entities/tenant.entity';
import { User } from 'src/modules/users/entities/user.entity';
import { OTP_ERROR_MESSAGES, OtpErrorCode } from '../constants/otp.constants';
import { OtpPurpose } from '../constants/otp-purpose.enum';
import { EmailOtpService } from '../email-otp.service';

const tenant = { id: 3, schemaName: 'tenant_acme' };
const user = Object.assign(new User(), { id: 7, email: 'Jane@example.test' });
const purpose = OtpPurpose.EMAIL_VERIFICATION;
const input = { tenant, purpose, email: user.email };
const code = '012345';
const target = {
  tenantId: tenant.id,
  purpose,
  identifier: user.email,
  userId: user.id,
};
const response = { success: true, resendCooldownSeconds: 17 };

const buildHarness = () => {
  const users = { findOneBy: jest.fn().mockResolvedValue(user) };
  const manager = { getRepository: jest.fn().mockResolvedValue(users) };
  const email = { sendOtpEmail: jest.fn().mockResolvedValue(undefined) };
  const redis = {
    assertAvailable: jest.fn().mockResolvedValue(undefined),
    resendOtp: jest.fn().mockResolvedValue(code),
    verifyOtp: jest.fn().mockResolvedValue('verified'),
  };
  const config = new ConfigService<IENV>({
    otp: { expirationSeconds: 90, resendCooldownSeconds: 17 },
  });
  const service = new EmailOtpService(
    manager as never,
    email as never,
    config,
    redis as never,
  );
  return { service, manager, users, redis, email };
};

describe('EmailOtpService', () => {
  let h: ReturnType<typeof buildHarness>;

  beforeEach(() => {
    h = buildHarness();
  });
  afterEach(() => jest.restoreAllMocks());

  it('looks up the exact submitted email but binds and delivers to the persisted user', async () => {
    const submitted = 'Input@Example.test';
    await expect(
      h.service.request({ ...input, email: submitted }),
    ).resolves.toEqual(response);

    expect(h.manager.getRepository).toHaveBeenCalledTimes(1);
    expect(h.manager.getRepository).toHaveBeenCalledWith(User, tenant);
    expect(h.users.findOneBy).toHaveBeenCalledWith({ email: submitted });
    expect(h.redis.resendOtp).toHaveBeenCalledWith(target);
    expect(h.redis.assertAvailable).not.toHaveBeenCalled();
    expect(h.email.sendOtpEmail).toHaveBeenCalledWith({
      to: user.email,
      code,
      purpose,
      expiresInSeconds: 90,
      storeName: undefined,
    });
  });

  it('uses the full request tenant when none is supplied, including its delivery name', async () => {
    const current = Object.assign(new Tenant(), { ...tenant, name: 'Acme' });
    await tenantStorage.run(
      { tenant: current, tenantSchema: current.schemaName },
      () => h.service.request({ email: user.email, purpose }),
    );
    expect(h.manager.getRepository).toHaveBeenCalledWith(User, current);
    expect(h.redis.resendOtp).toHaveBeenCalledWith(target);
    expect(h.email.sendOtpEmail).toHaveBeenCalledWith(
      expect.objectContaining({ storeName: 'Acme' }),
    );
  });

  it.each([
    undefined,
    { schemaName: tenant.schemaName },
    { id: 'platform', schemaName: tenant.schemaName },
    { id: 3 },
    { id: 3, schemaName: 42 },
  ])(
    'rejects a missing or incomplete tenant identity (%p) before looking up users',
    async (identity) => {
      await expect(
        h.service.request({ ...input, tenant: identity as never }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(h.manager.getRepository).not.toHaveBeenCalled();
      expect(h.redis.assertAvailable).not.toHaveBeenCalled();
      expect(h.redis.resendOtp).not.toHaveBeenCalled();
    },
  );

  it('suppresses delivery when Redis returns no code', async () => {
    h.redis.resendOtp.mockResolvedValue(null);
    await expect(h.service.request(input)).resolves.toEqual(response);
    expect(h.email.sendOtpEmail).not.toHaveBeenCalled();
  });

  it('keeps the generic success response if SMTP delivery fails after issuance', async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    h.email.sendOtpEmail.mockRejectedValue(new Error('delivery failed'));
    await expect(h.service.request(input)).resolves.toEqual(response);
    expect(h.email.sendOtpEmail).toHaveBeenCalledTimes(1);
    expect(h.redis.resendOtp).toHaveBeenCalledTimes(1);
  });

  it('checks availability for an unknown user without issuing, verifying, or sending a code', async () => {
    h.users.findOneBy.mockResolvedValue(null);
    await expect(h.service.request(input)).resolves.toEqual(response);
    await expect(h.service.verify({ ...input, code })).rejects.toMatchObject({
      status: 400,
      response: {
        code: OtpErrorCode.INVALID,
        message: OTP_ERROR_MESSAGES[OtpErrorCode.INVALID],
      },
    });
    expect(h.redis.assertAvailable).toHaveBeenCalledTimes(2);
    expect(h.redis.resendOtp).not.toHaveBeenCalled();
    expect(h.redis.verifyOtp).not.toHaveBeenCalled();
    expect(h.email.sendOtpEmail).not.toHaveBeenCalled();
  });

  it('returns only the verified user using the same persisted identity and the explicit tenant', async () => {
    const current = Object.assign(new Tenant(), {
      id: 12,
      schemaName: 'tenant_other',
    });
    const result = await tenantStorage.run(
      { tenant: current, tenantSchema: current.schemaName },
      () => h.service.verify({ ...input, email: 'Input@Example.test', code }),
    );
    expect(h.manager.getRepository).toHaveBeenCalledWith(User, tenant);
    expect(h.users.findOneBy).toHaveBeenCalledWith({
      email: 'Input@Example.test',
    });
    expect(h.redis.verifyOtp).toHaveBeenCalledWith(target, code);
    expect(h.redis.assertAvailable).not.toHaveBeenCalled();
    expect(result).toEqual({ user });
  });

  it.each([
    OtpErrorCode.INVALID,
    OtpErrorCode.EXPIRED,
    OtpErrorCode.ALREADY_USED,
    OtpErrorCode.TOO_MANY_ATTEMPTS,
  ])('maps %s to its existing HTTP 400 response', async (error) => {
    h.redis.verifyOtp.mockResolvedValue(error);
    await expect(h.service.verify({ ...input, code })).rejects.toMatchObject({
      status: 400,
      response: { code: error, message: OTP_ERROR_MESSAGES[error] },
    });
  });

  it.each(['request', 'verify'] as const)(
    'propagates storage outages on %s for known and unknown users',
    async (method) => {
      const outage = new ServiceUnavailableException();
      h.redis.resendOtp.mockRejectedValue(outage);
      h.redis.verifyOtp.mockRejectedValue(outage);
      h.redis.assertAvailable.mockRejectedValue(outage);
      await expect(h.service[method]({ ...input, code })).rejects.toBe(outage);
      expect(h.redis.assertAvailable).not.toHaveBeenCalled();
      h.users.findOneBy.mockResolvedValue(null);
      await expect(h.service[method]({ ...input, code })).rejects.toBe(outage);
      expect(h.redis.assertAvailable).toHaveBeenCalledTimes(1);
      expect(h.email.sendOtpEmail).not.toHaveBeenCalled();
    },
  );
});
