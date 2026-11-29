import { ConfigService } from '@nestjs/config';
import { createHash } from 'node:crypto';
import { OtpPurpose } from '../constants/otp-purpose.enum';
import { OtpErrorCode } from '../constants/otp.constants';
import {
  OtpRedisService,
  otpRedisKey,
  type OtpTarget,
} from '../otp-redis.service';
import { hashOtpCode, verifyOtpCode } from '../utils/otp-code.util';

const target: OtpTarget = {
  tenantId: 19,
  userId: 7,
  purpose: OtpPurpose.EMAIL_VERIFICATION,
  identifier: ' Alice@example.NET ',
};
const options = {
  length: 8,
  maxAttempts: 3,
  expirationSeconds: 300,
  resendCooldownSeconds: 60,
  requestWindowSeconds: 3600,
  maxRequests: 5,
  hashSecret: 'synthetic-otp-key-for-service-tests',
};
const key = otpRedisKey(target);
const unavailable = {
  status: 503,
  response: {
    code: 'OTP_STORAGE_UNAVAILABLE',
    message: 'Verification service is temporarily unavailable',
  },
};

function setup() {
  const client = { get: jest.fn().mockResolvedValue(null), eval: jest.fn() };
  const service = new OtpRedisService(
    client,
    new ConfigService({ otp: options }),
  );
  return { client, service };
}

describe('OtpRedisService', () => {
  it('hashes the normalized identifier and only accepts explicit scopes', () => {
    const digest = createHash('sha256')
      .update('7:alice@example.net')
      .digest('hex');
    expect(key).toBe(`otp:tenant_19:email-verification:${digest}`);
    expect(
      otpRedisKey({
        ...target,
        tenantId: 'platform',
        purpose: OtpPurpose.PASSWORD_RESET,
      }),
    ).toBe(`otp:platform:password-reset:${digest}`);
    expect(otpRedisKey({ ...target, identifier: 'alice@example.net' })).toBe(
      key,
    );
    expect(() =>
      otpRedisKey({ ...target, tenantId: undefined as never }),
    ).toThrow();
    expect(() =>
      otpRedisKey({ ...target, purpose: 'other' as never }),
    ).toThrow();
  });

  it('returns numeric plaintext only after an accepted write, sends only the scoped HMAC to Redis', async () => {
    const { client, service } = setup();
    client.eval.mockResolvedValue(1);
    const code = (await service.createOtp(target))!;
    expect(code).toMatch(/^\d{8}$/);
    const args = client.eval.mock.calls[0] as unknown[];
    const record = JSON.parse(String(args.at(-1))) as {
      id: string;
      codeHash: string;
    };
    expect(record.codeHash).toMatch(/^[0-9a-f]{64}$/);
    expect(record).toMatchObject({
      attempts: 0,
      maxAttempts: options.maxAttempts,
    });
    expect(
      verifyOtpCode(
        options.hashSecret,
        `${key}:${record.id}`,
        code,
        record.codeHash,
      ),
    ).toBe(true);
    expect(args).not.toContain(code);
    expect(JSON.stringify(args)).not.toContain(target.identifier);
    expect(JSON.stringify(args)).not.toContain(options.hashSecret);
    client.eval.mockResolvedValue(0);
    await expect(service.resendOtp(target)).resolves.toBeNull();
    await expect(service.canResendOtp(target)).resolves.toBe(false);
  });

  it.each([
    OtpErrorCode.INVALID,
    OtpErrorCode.EXPIRED,
    OtpErrorCode.ALREADY_USED,
    OtpErrorCode.TOO_MANY_ATTEMPTS,
  ])('preserves the atomic %s verdict', async (result) => {
    const { client, service } = setup();
    client.eval.mockResolvedValue(result);
    await expect(service.verifyOtp(target, '0000')).resolves.toBe(result);
  });

  it('does not authorize without both a local HMAC match and a successful Redis consume', async () => {
    const { client, service } = setup();
    const code = '00123456';
    const id = 'generation';
    const codeHash = hashOtpCode(options.hashSecret, `${key}:${id}`, code);
    client.get.mockResolvedValue(JSON.stringify({ id, codeHash }));
    client.eval.mockResolvedValue('verified');
    await expect(service.verifyOtp(target, code)).resolves.toBe('verified');
    await expect(service.verifyOtp(target, '999')).rejects.toMatchObject(
      unavailable,
    );
    client.eval.mockRejectedValue(new Error(`command timed out: ${codeHash}`));
    await expect(service.verifyOtp(target, code)).rejects.toMatchObject(
      unavailable,
    );
    client.get.mockResolvedValue('invalid json');
    await expect(service.verifyOtp(target, code)).rejects.toMatchObject(
      unavailable,
    );
  });

  it('fails every operation closed on errors without exposing Redis command arguments', async () => {
    const { service, client } = setup();
    const failure = new Error('synthetic unsafe Redis command arguments');
    client.get.mockRejectedValue(failure);
    client.eval.mockRejectedValue(failure);
    for (const action of [
      () => service.createOtp(target),
      () => service.verifyOtp(target, '0'),
      () => service.deleteOtp(target),
      () => service.canResendOtp(target),
      () => service.resendOtp(target),
      () => service.assertAvailable(target),
    ]) {
      await expect(action()).rejects.toMatchObject(unavailable);
    }
  });
});
