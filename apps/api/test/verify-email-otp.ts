import {
  type INestApplicationContext,
  UnauthorizedException,
} from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type Redis from 'ioredis';
import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import { REDIS_CLIENT } from '../src/common/cache/cache.types';
import { TenantService } from '../src/modules/tenants/tenant.service';
import { TenantProvisionerService } from '../src/modules/tenants/services/tenant-provisioner.service';
import { TenantManagerService } from '../src/modules/tenants/services/tenant-manager.service';
import { Tenant } from '../src/modules/tenants/entities/tenant.entity';
import { buildSchemaName } from '../src/modules/tenants/utils/tenant.utils';
import { UsersService } from '../src/modules/users/users.service';
import { AuthService } from '../src/modules/auth/auth.service';
import { EMAIL_TRANSPORT } from '../src/modules/email/transports/email-transport.interface';
import { MemoryEmailTransport } from '../src/modules/email/transports/memory-email.transport';
import { tenantStorage } from '../src/modules/auth/tenant-context';
import { OtpPurpose } from '../src/modules/email-otp/constants/otp-purpose.enum';
import { otpRedisKey } from '../src/modules/email-otp/otp-redis.service';

const SLUG = `verify-otp-${randomUUID()}`;
const EMAIL = `${SLUG}@example.test`;
const PASSWORD = 'password1';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(`ASSERT FAILED: ${msg}`);
  console.log(`  ok - ${msg}`);
}

const errorCode = (error: unknown): string | undefined =>
  (error as { getResponse?: () => { code?: string } })?.getResponse?.()?.code;

async function verifyFlows(app: INestApplicationContext, tenant: Tenant) {
  const usersService = app.get(UsersService);
  const authService = app.get(AuthService);
  const mail = app.get<unknown>(EMAIL_TRANSPORT);
  assert(
    mail instanceof MemoryEmailTransport,
    'using in-memory email delivery',
  );
  const takeCode = (action: string) => {
    const message = mail.sent.shift();
    const code = message?.text.match(/code is: (\d+)\b/)?.[1];
    assert(
      message?.to === EMAIL &&
        message.subject.includes(action) &&
        code &&
        !mail.sent.length,
      `one email delivered to the registered address to ${action}`,
    );
    return code;
  };
  const verification = { email: EMAIL, purpose: OtpPurpose.EMAIL_VERIFICATION };
  const verify = (code: string) =>
    authService.verifyEmailOtp({ ...verification, code });
  const getUser = () => usersService.findOne({ email: EMAIL }, {}, tenant);

  const registered = await authService.register({
    name: 'OTP User',
    email: EMAIL,
    password: PASSWORD,
  });
  assert(registered.success, 'registration succeeded');
  const code = takeCode('verify your email address');
  assert(
    (await getUser())?.emailVerified === false,
    'registered user starts unverified',
  );
  assert((await verify(code)).verified, 'registration OTP verifies');
  assert(
    (await getUser())?.emailVerified === true,
    'user.emailVerified became true',
  );
  const replay = await verify(code).catch((error: unknown) => error);
  assert(
    errorCode(replay) === 'OTP_ALREADY_USED',
    'a replayed code returns OTP_ALREADY_USED',
  );

  await authService.requestEmailOtp(verification);
  const activeCode = takeCode('verify your email address');
  await authService.requestEmailOtp(verification);
  const replacement = takeCode('verify your email address');
  const stale = await verify(activeCode).catch((error: unknown) => error);
  assert(
    errorCode(stale) === 'OTP_INVALID',
    'the superseded active code is rejected',
  );
  assert((await verify(replacement)).verified, 'the replacement code verifies');

  await authService.login({ email: EMAIL, password: PASSWORD });
  await authService.requestEmailOtp({
    email: EMAIL,
    purpose: OtpPurpose.PASSWORD_RESET,
  });
  const resetCode = takeCode('reset your password');
  const beforeReset = await getUser();
  assert(
    typeof beforeReset?.jti === 'string',
    'a refresh session is active before reset',
  );
  const newPassword = 'newpass12';
  const result = await authService.confirmPasswordReset({
    email: EMAIL,
    code: resetCode,
    newPassword,
  });
  assert(result.success, 'password reset confirmed');
  const afterReset = await getUser();
  assert(afterReset?.jti === null, 'reset cleared the active refresh session');
  assert(
    afterReset.tokenVersion === beforeReset.tokenVersion + 1,
    'reset incremented tokenVersion',
  );

  const oldLogin = await authService
    .login({ email: EMAIL, password: PASSWORD })
    .catch((error: unknown) => error);
  assert(
    oldLogin instanceof UnauthorizedException,
    'old password no longer logs in',
  );
  const newLogin = await authService.login({
    email: EMAIL,
    password: newPassword,
  });
  assert(typeof newLogin.access_token === 'string', 'new password logs in');
}

async function main(): Promise<void> {
  // Require explicit scratch targets before AppModule can load the workspace .env.
  if (
    process.env.NODE_ENV !== 'test' ||
    process.env.EMAIL_PROVIDER !== 'memory' ||
    process.env.DB_HOST !== '127.0.0.1' ||
    !process.env.DB_PORT ||
    !process.env.DB_NAME ||
    !process.env.DB_USERNAME ||
    !process.env.DB_PASSWORD ||
    !/^redis:\/\/127\.0\.0\.1:\d+\/?$/.test(process.env.REDIS_URL ?? '')
  ) {
    throw new Error(
      'Requires NODE_ENV=test, EMAIL_PROVIDER=memory, and explicit loopback scratch Postgres and Redis settings',
    );
  }
  process.env.SEED_CLI = 'true'; // Skip bootstrap seeding and background workers.
  process.env.OTP_RESEND_COOLDOWN_SECONDS = '0';
  process.env.OTP_MAX_REQUESTS = '50';
  const { AppModule } = module.require(
    '../src/app.module',
  ) as typeof import('../src/app.module');
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  try {
    const publicDs = app.get(DataSource);
    const manager = app.get(TenantManagerService);
    const provisioner = app.get(TenantProvisionerService);
    const redis = app.get<Redis>(REDIS_CLIENT);
    const schema = buildSchemaName(SLUG);
    const tenant = await app
      .get(TenantService)
      .create({ name: 'Verify OTP', slug: SLUG });
    let ownsSchema = false;
    try {
      // Provisioning accepts an existing schema; claim a new one exclusively first.
      await publicDs.query(`CREATE SCHEMA "${schema}"`);
      ownsSchema = true;
      await provisioner.provision(tenant);
      console.log(`tenant ready: id=${tenant.id} schema=${schema}`);
      try {
        await tenantStorage.run({ tenant, tenantSchema: schema }, () =>
          verifyFlows(app, tenant),
        );
      } finally {
        const user = await app
          .get(UsersService)
          .findOne({ email: EMAIL }, {}, tenant);
        if (user) {
          const keys = [
            OtpPurpose.EMAIL_VERIFICATION,
            OtpPurpose.PASSWORD_RESET,
          ].flatMap((purpose) => {
            const key = otpRedisKey({
              tenantId: tenant.id,
              userId: user.id,
              purpose,
              identifier: user.email,
            });
            return [key, `${key}:state`];
          });
          await redis.del(...keys);
        }
      }
    } finally {
      await manager.release(tenant);
      await publicDs.transaction(async (tx) => {
        if (ownsSchema) await tx.query(`DROP SCHEMA "${schema}" CASCADE`);
        await tx.delete(Tenant, { id: tenant.id, slug: SLUG });
      });
    }
  } finally {
    await app.close();
  }
  console.log('VERIFY EMAIL OTP: PASS');
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
