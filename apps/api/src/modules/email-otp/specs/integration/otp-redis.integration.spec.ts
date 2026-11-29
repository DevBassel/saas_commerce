import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import Redis from 'ioredis';
import type { IOtp } from 'src/common/config/env.interface';
import { OtpPurpose } from '../../constants/otp-purpose.enum';
import { OtpErrorCode as E } from '../../constants/otp.constants';
import {
  OtpRedisService,
  otpRedisKey,
  type OtpTarget,
} from '../../otp-redis.service';

const url = process.env.REDIS_URL;
const describeRedis = url ? describe : describe.skip;
const defaults: IOtp = {
  hashSecret: 'synthetic-otp-redis-integration-secret',
  length: 6,
  expirationSeconds: 300,
  maxAttempts: 5,
  resendCooldownSeconds: 60,
  requestWindowSeconds: 3600,
  maxRequests: 5,
  requireEmailVerified: false,
};

describeRedis('OTP lifecycle (real Redis)', () => {
  let redis: Redis;
  const keys = new Set<string>();
  function target(overrides: Partial<OtpTarget> = {}): OtpTarget {
    const result = {
      tenantId: 1,
      userId: 17,
      identifier: `${randomUUID()}@example.invalid`,
      purpose: OtpPurpose.EMAIL_VERIFICATION,
      ...overrides,
    };
    const key = otpRedisKey(result);
    keys.add(key);
    keys.add(`${key}:state`);
    return result;
  }
  const store = (
    options: Partial<IOtp> = {},
    client: Pick<Redis, 'get' | 'eval'> = redis,
  ) =>
    new OtpRedisService(
      client,
      new ConfigService({ otp: { ...defaults, ...options } }),
    );

  beforeAll(async () => {
    redis = new Redis(url!, { lazyConnect: true, maxRetriesPerRequest: 0 });
    await redis.connect();
  });
  afterEach(async () => {
    if (keys.size) await redis.del(...keys);
    keys.clear();
  });
  afterAll(() => redis?.disconnect());

  it('admits exactly one concurrent send and applies the cooldown after consumption', async () => {
    const service = store();
    const t = target();
    await expect(service.canResendOtp(t)).resolves.toBe(true);
    const issued = await Promise.all(
      Array.from({ length: 16 }, () => service.resendOtp(t)),
    );
    const codes = issued.filter((code): code is string => code !== null);
    expect(codes).toHaveLength(1);
    const [code] = codes;
    const key = otpRedisKey(t);
    const raw = (await redis.get(key))!;
    const record = JSON.parse(raw) as { codeHash: string; createdAt: number };
    expect(Object.keys(record).sort()).toEqual([
      'attempts',
      'codeHash',
      'createdAt',
      'id',
      'maxAttempts',
    ]);
    expect(record.codeHash).toMatch(/^[0-9a-f]{64}$/);
    expect(record.createdAt).toEqual(expect.any(Number));
    expect(record).toMatchObject({ attempts: 0, maxAttempts: 5 });
    expect(Object.values(record)).not.toContain(code);
    expect(raw).not.toContain(t.identifier);
    const ttl = await redis.pttl(key);
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(defaults.expirationSeconds * 1000);
    const results = await Promise.all(
      Array.from({ length: 16 }, () => service.verifyOtp(t, code)),
    );
    expect(results.filter((r) => r === 'verified')).toHaveLength(1);
    expect(results.filter((r) => r === E.ALREADY_USED)).toHaveLength(15);
    await expect(redis.get(key)).resolves.toBeNull();
    const state = (await redis.get(`${key}:state`))!;
    expect(state).not.toContain(record.codeHash);
    expect(JSON.parse(state)).toMatchObject({ sends: [expect.any(Number)] });
    await expect(service.canResendOtp(t)).resolves.toBe(false);
    await expect(service.createOtp(t)).resolves.toBeNull();
  });

  it('never admits more than the issued attempt limit under concurrent failures', async () => {
    const t = target();
    const code = (await store({ maxAttempts: 3 }).createOtp(t))!;
    const verifier = store({ maxAttempts: 10 });
    const results = await Promise.all(
      Array.from({ length: 20 }, () => verifier.verifyOtp(t, '0')),
    );
    expect(results.filter((r) => r === E.INVALID)).toHaveLength(3);
    expect(results.filter((r) => r === E.TOO_MANY_ATTEMPTS)).toHaveLength(17);
    await expect(redis.get(otpRedisKey(t))).resolves.toBeNull();
    await expect(verifier.verifyOtp(t, code)).resolves.toBe(
      E.TOO_MANY_ATTEMPTS,
    );
  });

  it('lets Redis expire the code without extending its lifetime on mistakes', async () => {
    const t = target();
    const service = store({
      expirationSeconds: 1,
      resendCooldownSeconds: 2,
      requestWindowSeconds: 1,
    });
    const code = (await service.createOtp(t))!;
    const key = otpRedisKey(t);
    const deadline = await redis.pexpiretime(key);
    await expect(service.verifyOtp(t, '0')).resolves.toBe(E.INVALID);
    await expect(redis.pexpiretime(key)).resolves.toBe(deadline);
    await delay(1050);
    await expect(redis.get(key)).resolves.toBeNull();
    await expect(service.verifyOtp(t, code)).resolves.toBe(E.EXPIRED);
    await expect(service.resendOtp(t)).resolves.toBeNull();
    await delay(1050);
    await expect(redis.get(`${key}:state`)).resolves.toBeNull();
    await expect(service.verifyOtp(t, code)).resolves.toBe(E.INVALID);
  });

  it('rejects an orphaned verifier and explicitly deletes it', async () => {
    const t = target();
    const service = store();
    const key = otpRedisKey(t);
    const code = (await service.createOtp(t))!;
    await redis.del(`${key}:state`);
    await expect(service.verifyOtp(t, code)).resolves.toBe(E.INVALID);
    await expect(service.resendOtp(t)).rejects.toMatchObject({ status: 503 });
    await service.deleteOtp(t);
    await expect(redis.get(key)).resolves.toBeNull();
  });

  it('enforces both the rolling send budget and explicit deletion without resetting limits', async () => {
    const t = target();
    const service = store({
      resendCooldownSeconds: 0,
      maxRequests: 2,
      requestWindowSeconds: 1,
    });
    const first = (await service.createOtp(t))!;
    const key = otpRedisKey(t);
    await redis.pexpire(key, 1000);
    const second = (await service.resendOtp(t))!;
    expect(second).not.toBe(first);
    expect(await redis.pttl(key)).toBeGreaterThan(1000);
    await expect(service.verifyOtp(t, first)).resolves.toBe(E.INVALID);
    await expect(service.canResendOtp(t)).resolves.toBe(false);
    await service.deleteOtp(t);
    await expect(service.verifyOtp(t, second)).resolves.toBe(E.INVALID);
    await expect(service.createOtp(t)).resolves.toBeNull();
    await delay(1050);
    await expect(service.canResendOtp(t)).resolves.toBe(true);
    await expect(service.createOtp(t)).resolves.toMatch(/^\d{6}$/);
  });

  it('isolates tenants, purposes, platform and a replacement account at the same address', async () => {
    const t = target();
    const reset = target({ ...t, purpose: OtpPurpose.PASSWORD_RESET });
    const other = target({ ...t, tenantId: 2 });
    const platform = target({ ...t, tenantId: 'platform' });
    const service = store();
    const code = (await service.createOtp(t))!;
    for (const otherTarget of [
      reset,
      other,
      platform,
      { ...t, userId: t.userId + 1 },
    ]) {
      await expect(service.verifyOtp(otherTarget, code)).resolves.toBe(
        E.INVALID,
      );
      await service.deleteOtp(otherTarget);
    }
    const resetCode = (await service.createOtp(reset))!;
    const otherCode = (await service.createOtp(other))!;
    const platformCode = (await service.createOtp(platform))!;
    await expect(
      service.verifyOtp(
        { ...t, identifier: ` ${t.identifier.toUpperCase()} ` },
        code,
      ),
    ).resolves.toBe('verified');
    await expect(service.verifyOtp(other, otherCode)).resolves.toBe('verified');
    await expect(service.verifyOtp(reset, resetCode)).resolves.toBe('verified');
    await expect(service.verifyOtp(platform, platformCode)).resolves.toBe(
      'verified',
    );
  });

  it('cannot spend a stale HMAC match on a generation created between read and consume', async () => {
    const t = target();
    const service = store({ resendCooldownSeconds: 0 });
    const old = (await service.createOtp(t))!;
    let fresh: string | null = null;
    const verify = store(
      {},
      {
        get: jest.fn(async (key: string) => {
          const value = await redis.get(key);
          fresh = await service.resendOtp(t);
          return value;
        }),
        eval: redis.eval.bind(redis) as Redis['eval'],
      },
    );
    await expect(verify.verifyOtp(t, old)).resolves.toBe(E.INVALID);
    expect(fresh).not.toBeNull();
    await expect(service.verifyOtp(t, fresh!)).resolves.toBe('verified');
  });

  it('does not accept a read record when the command connection is lost before consumption', async () => {
    const t = target();
    const service = store();
    const code = (await service.createOtp(t))!;
    const disconnected = new Redis(url!, {
      lazyConnect: true,
      enableOfflineQueue: false,
      retryStrategy: () => null,
    });
    try {
      await disconnected.connect();
      const verify = store(
        {},
        {
          get: jest.fn(async (key: string) => {
            const snapshot = await disconnected.get(key);
            disconnected.disconnect();
            return snapshot;
          }),
          eval: disconnected.eval.bind(disconnected) as Redis['eval'],
        },
      );
      await expect(verify.verifyOtp(t, code)).rejects.toMatchObject({
        status: 503,
        response: { code: 'OTP_STORAGE_UNAVAILABLE' },
      });
      await expect(service.verifyOtp(t, code)).resolves.toBe('verified');
    } finally {
      disconnected.disconnect();
    }
  });
});
