import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { DataSource } from 'typeorm';
import { IENV } from '../src/common/config/env.interface';
import { buildDataSourceOptions } from '../src/database/data-source.factory';
import { buildPlatformDataSourceOptions } from '../src/database/data-source-options';
import { RetireOtpChallenges1795914000000 } from '../src/database/migrations/tenant-contract/1795914000000-RetireOtpChallenges';
import { InitialTenant1795099463316 } from '../src/database/migrations/tenant/1795099463316-InitialTenant';
import { AddOrderRefund1795105096742 } from '../src/database/migrations/tenant/1795105096742-AddOrderRefund';
import { AddProductImageSizes1795125000000 } from '../src/database/migrations/tenant/1795125000000-AddProductImageSizes';
import { AddUserTokenVersion1795130000001 } from '../src/database/migrations/tenant/1795130000001-AddUserTokenVersion';
import { AddHeroSlides1795903000000 } from '../src/database/migrations/tenant/1795903000000-AddHeroSlides';
import { runTenantOtpContract } from '../src/database/tenant-otp-contract';
import { TenantManagerService } from '../src/modules/tenants/services/tenant-manager.service';
import { TenantMigrationService } from '../src/modules/tenants/services/tenant-migration.service';

const PLATFORM_SCHEMA = 'migration_verify_platform';
const TENANT_SCHEMAS = [
  'tenant_migration_verify_a',
  'tenant_migration_verify_b',
] as const;
const throughAddHeroSlides = [
  InitialTenant1795099463316,
  AddOrderRefund1795105096742,
  AddProductImageSizes1795125000000,
  AddUserTokenVersion1795130000001,
  AddHeroSlides1795903000000,
];
const FEED_REMOVAL = 'RemoveHeroSlideFeed1795908600000';
const OTP_RETIREMENT = RetireOtpChallenges1795914000000.name;

const expectedPlatformTables = [
  'currency_change_requests',
  'permissions',
  'platform_migrations',
  'role_permissions',
  'roles',
  'stripe_webhook_events',
  'subscription_payments',
  'subscription_plan_features',
  'subscription_plan_limits',
  'subscription_plans',
  'subscription_refunds',
  'subscriptions',
  'tenant_usage_counters',
  'tenants',
  'user',
  'user_permissions',
].sort();

const expectedTenantTables = [
  'addresses',
  'cart_items',
  'carts',
  'categories',
  'coupon_redemptions',
  'coupons',
  'hero_slide_image_cleanup',
  'hero_slides',
  'order_items',
  'orders',
  'order_refunds',
  'payments',
  'permissions',
  'product_images',
  'products',
  'role_permissions',
  'roles',
  'tenant_migrations',
  'user',
  'user_permissions',
].sort();

const tablesIn = async (
  dataSource: DataSource,
  schemaName: string,
): Promise<string[]> => {
  const rows = await dataSource.query<Array<{ table_name: string }>>(
    'SELECT table_name FROM information_schema.tables WHERE table_schema = $1 ORDER BY table_name',
    [schemaName],
  );
  return rows.map((row) => row.table_name);
};

const assertNoSchemaDrift = async (dataSource: DataSource): Promise<void> => {
  const schemaLog = await dataSource.driver.createSchemaBuilder().log();
  assert.deepEqual(
    schemaLog.upQueries.map(({ query }) => query),
    [],
  );
};

const assertTenantInventory = async (
  tenant: DataSource,
  schemaName: string,
  otpRetired = false,
): Promise<void> => {
  assert.deepEqual(
    await tablesIn(tenant, schemaName),
    otpRetired
      ? expectedTenantTables
      : [...expectedTenantTables, 'otp_challenges'].sort(),
  );
  assert.deepEqual(
    await tenant.query(
      `SELECT to_regprocedure($1) AS function,
        EXISTS (SELECT FROM pg_trigger WHERE tgrelid = $2::regclass AND tgname = 'bump_hero_slide_feed') AS trigger`,
      [`"${schemaName}".bump_hero_slide_feed()`, `"${schemaName}".hero_slides`],
    ),
    [{ function: null, trigger: false }],
  );
};

const verifyFeedRemoval = async (
  tenant: DataSource,
  schemaName: string,
): Promise<void> => {
  const slides = `"${schemaName}".hero_slides`;
  const cleanup = `"${schemaName}".hero_slide_image_cleanup`;
  const slideRows = await tenant.query<Array<{ id: string }>>(
    `INSERT INTO ${slides} (title, paragraph, background_image, background_image_key,
       image_size_bytes, buttons, sort_order, is_active)
     VALUES ('Summer', 'Featured products', 'https://example.invalid/current.webp', 'current.webp',
       2048, '[{"label":"Shop","href":"/products","variant":"default"}]', 3, true) RETURNING *`,
  );
  const cleanupRows = await tenant.query<unknown[]>(
    `INSERT INTO ${cleanup} (object_key, slide_id, attempts, retry_at)
     VALUES ('detached.webp', $1, 2, now() + interval '1 hour') RETURNING *`,
    [slideRows[0].id],
  );
  const assertRowsIntact = async () => {
    assert.deepEqual(await tenant.query(`SELECT * FROM ${slides}`), slideRows);
    assert.deepEqual(
      await tenant.query(`SELECT * FROM ${cleanup}`),
      cleanupRows,
    );
  };
  const readRevision = async () => {
    const rows = await tenant.query<
      Array<{ singleton: boolean; revision: string }>
    >(`SELECT singleton, revision FROM "${schemaName}".hero_slide_feed`);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].singleton, true);
    assert.ok(rows[0].revision);
    return rows[0].revision;
  };
  const applyRemoval = async () => {
    const applied = await tenant.runMigrations({ transaction: 'each' });
    assert.deepEqual(
      applied.map((migration) => migration.name),
      [FEED_REMOVAL],
    );
    await assertTenantInventory(tenant, schemaName);
    await assertRowsIntact();
  };

  const previousRevision = await readRevision();
  await applyRemoval();
  await tenant.undoLastMigration({ transaction: 'each' });
  await assertRowsIntact();
  const restoredRevision = await readRevision();
  assert.notEqual(restoredRevision, previousRevision);
  await tenant.query(`UPDATE ${slides} SET title = title WHERE id = $1`, [
    slideRows[0].id,
  ]);
  assert.notEqual(await readRevision(), restoredRevision);
  await applyRemoval();
};

const verifyOtpRetirement = async (
  db: DataSource,
  manager: TenantManagerService,
  schemaName: string,
): Promise<void> => {
  const table = `"${schemaName}"."otp_challenges"`;
  const runContract = (revert = false) =>
    runTenantOtpContract(
      manager.createMigrationDataSource({ schemaName }),
      revert,
    );
  const assertHistory = async (applied: boolean) => {
    assert.deepEqual(
      await db.query(
        `SELECT name FROM "${schemaName}".tenant_migrations WHERE name = $1`,
        [OTP_RETIREMENT],
      ),
      applied ? [{ name: OTP_RETIREMENT }] : [],
    );
  };
  await assert.rejects(runContract(true), /not the last applied migration/);
  await db.query(`ALTER TABLE ${table} RENAME TO withheld_otp_challenges`);
  await assert.rejects(
    runContract(),
    /relation .*otp_challenges.* does not exist/,
  );
  await assertHistory(false);
  await db.query(
    `ALTER TABLE "${schemaName}".withheld_otp_challenges RENAME TO otp_challenges`,
  );
  const [{ id }] = await db.query<Array<{ id: number }>>(
    `INSERT INTO "${schemaName}"."user" (name, email, password) VALUES ('Test', 'test@example.invalid', 'fixture') RETURNING id`,
  );

  const writer = db.createQueryRunner();
  await writer.startTransaction();
  try {
    await writer.query(
      `INSERT INTO ${table} ("userId", email, purpose, "codeHash", "expiresAt", "maxAttempts")
      VALUES ($1, 'test@example.invalid', 'EMAIL_VERIFICATION', repeat('0', 64), now() + interval '1 hour', 5)`,
      [id],
    );
    // This row is invisible to the migration until the writer commits.
    const refusal = runContract().then(
      () => undefined,
      (error: unknown) => error,
    );
    try {
      const deadline = Date.now() + 8_000;
      for (;;) {
        const [{ waiting }] = await db.query<Array<{ waiting: boolean }>>(
          `SELECT EXISTS (SELECT FROM pg_locks WHERE relation = $1::regclass AND mode = 'AccessExclusiveLock' AND NOT granted) AS waiting`,
          [table],
        );
        if (waiting) break;
        assert.ok(
          Date.now() < deadline,
          'contraction should wait for the writer',
        );
        await delay(20);
      }
    } finally {
      await writer.commitTransaction();
      const failure = await refusal;
      assert.ok(
        failure instanceof Error &&
          /unconsumed, unexpired/.test(failure.message),
        'committed active challenge must prevent retirement',
      );
    }
  } finally {
    if (writer.isTransactionActive) await writer.rollbackTransaction();
    await writer.release();
  }
  await assertHistory(false);
  await assertTenantInventory(db, schemaName);
  await db.query(
    `UPDATE ${table} SET "expiresAt" = now() - interval '1 second'`,
  );
  await db.query(
    `INSERT INTO ${table} ("userId", email, purpose, "codeHash", "expiresAt", "consumedAt", "maxAttempts")
    VALUES ($1, 'test@example.invalid', 'PASSWORD_RESET', repeat('0', 64), now() + interval '1 hour', now(), 5)`,
    [id],
  );
  await runContract();
  await assertHistory(true);
  await assertTenantInventory(db, schemaName, true);
  assert.equal(await runContract(), 'OTP retirement already applied');
  await runContract(true);
  await assertHistory(false);
  await assertTenantInventory(db, schemaName);
  assert.deepEqual(await db.query(`SELECT count(*)::int FROM ${table}`), [
    { count: 0 },
  ]);
  await runContract();
  await assertHistory(true);
};

const verify = async (config: ConfigService<IENV>): Promise<void> => {
  const control = new DataSource(buildDataSourceOptions(config));
  let platform: DataSource | undefined;
  const manager = new TenantManagerService(config);

  await control.initialize();
  try {
    await control.query(`CREATE SCHEMA "${PLATFORM_SCHEMA}"`);
    platform = new DataSource(
      buildPlatformDataSourceOptions(config, PLATFORM_SCHEMA),
    );
    await platform.initialize();

    const firstPlatformRun = await platform.runMigrations({
      transaction: 'each',
    });
    assert.deepEqual(
      firstPlatformRun.map((migration) => migration.name),
      [
        'InitialPlatform1795099462973',
        'AddSubscriptionRefund1795105096743',
        'AddTenantProvisioningState1795105096744',
        'AddTenantStripeAccountState1795121230425',
        'ReconcileProductImageStorage1795125000001',
        'AddUserTokenVersion1795130000000',
      ],
    );
    assert.deepEqual(
      await tablesIn(platform, PLATFORM_SCHEMA),
      expectedPlatformTables,
    );
    await assertNoSchemaDrift(platform);

    const tenantMigrations = new TenantMigrationService(manager, platform);
    for (const schemaName of TENANT_SCHEMAS) {
      await control.query(`CREATE SCHEMA "${schemaName}"`);
    }
    const [existingSchema, freshSchema] = TENANT_SCHEMAS;
    const previous = manager.createMigrationDataSource({
      schemaName: existingSchema,
    });
    previous.setOptions({ migrations: throughAddHeroSlides });
    await previous.initialize();
    try {
      const previousNames = throughAddHeroSlides.map(
        (migration) => migration.name,
      );
      assert.deepEqual(
        (await previous.runMigrations({ transaction: 'each' })).map(
          (migration) => migration.name,
        ),
        previousNames,
      );
      assert.deepEqual(
        (await tenantMigrations.migrate(freshSchema)).executedMigrations,
        [...previousNames, FEED_REMOVAL],
      );

      await previous.query(
        `INSERT INTO "${existingSchema}".permissions (key, name) VALUES ($1, $2)`,
        ['migration:isolation', 'Migration isolation'],
      );
      const isolatedCount = await platform.query<Array<{ count: string }>>(
        `SELECT COUNT(*)::text AS count FROM "${freshSchema}".permissions`,
      );
      assert.equal(isolatedCount[0].count, '0');

      await previous.query(
        `INSERT INTO "${existingSchema}".hero_slides (title, paragraph) VALUES ('Draft', 'Body')`,
      );
      await assert.rejects(
        previous.undoLastMigration({ transaction: 'each' }),
        /Unsafe rollback refused/,
      );
      await previous.query(`DELETE FROM "${existingSchema}".hero_slides`);
      await previous.query(
        `INSERT INTO "${existingSchema}".hero_slide_image_cleanup (object_key, slide_id) VALUES ('pending.webp', gen_random_uuid())`,
      );
      await assert.rejects(
        previous.undoLastMigration({ transaction: 'each' }),
        /Unsafe rollback refused/,
      );
      await previous.query(
        `DELETE FROM "${existingSchema}".hero_slide_image_cleanup`,
      );
      await previous.undoLastMigration({ transaction: 'each' });
      assert.ok(
        !(await tablesIn(previous, existingSchema)).includes('hero_slides'),
      );
      await assertTenantInventory(platform, freshSchema);
      assert.deepEqual(
        (await previous.runMigrations({ transaction: 'each' })).map(
          (migration) => migration.name,
        ),
        [AddHeroSlides1795903000000.name],
      );
    } finally {
      await previous.destroy();
    }

    await assert.rejects(
      runTenantOtpContract(
        manager.createMigrationDataSource({ schemaName: existingSchema }),
        false,
      ),
      /Apply ordinary tenant migrations before OTP retirement/,
    );
    const current = manager.createMigrationDataSource({
      schemaName: existingSchema,
    });
    await current.initialize();
    try {
      await verifyFeedRemoval(current, existingSchema);
    } finally {
      await current.destroy();
    }
    await verifyOtpRetirement(platform, manager, existingSchema);
    assert.deepEqual(
      await platform.query(
        `SELECT name FROM "${existingSchema}".permissions WHERE key = $1`,
        ['migration:isolation'],
      ),
      [{ name: 'Migration isolation' }],
    );

    assert.equal(
      (await platform.runMigrations({ transaction: 'each' })).length,
      0,
    );
    for (const schemaName of TENANT_SCHEMAS) {
      assert.equal(
        (await tenantMigrations.migrate(schemaName)).executedMigrations.length,
        0,
      );
      await assertTenantInventory(
        platform,
        schemaName,
        schemaName === existingSchema,
      );
      await assertNoSchemaDrift(await manager.getDataSource({ schemaName }));
    }

    console.log(
      'Verified schema parity, tenant isolation, hero slide rollback, staged OTP retirement, empty OTP rollback, and idempotent reruns',
    );
  } finally {
    await manager.onModuleDestroy();
    if (platform?.isInitialized) await platform.destroy();
    await control.destroy();
  }
};

const run = async (): Promise<void> => {
  const value = process.env.MIGRATION_VERIFY_DATABASE_URL;
  if (!value)
    throw new Error(
      'MIGRATION_VERIFY_DATABASE_URL must opt in to a disposable PostgreSQL server',
    );
  const url = new URL(value);
  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
    !url.username ||
    url.pathname !== '/postgres' ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      'Use a loopback PostgreSQL URL with an explicit user and /postgres maintenance database, without query options',
    );
  }
  const connection = {
    host: url.hostname.replace(/^\[|\]$/g, ''),
    port: Number(url.port || 5432),
    username: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
  };
  const admin = new DataSource({
    type: 'postgres',
    ...connection,
    database: 'postgres',
    installExtensions: false,
  });
  const name = `migration_verify_${randomUUID().replaceAll('-', '')}`;
  await admin.initialize();
  try {
    await admin.query(`CREATE DATABASE "${name}" TEMPLATE template0`);
    try {
      await verify(
        new ConfigService<IENV>({
          db: {
            ...connection,
            name,
            synchronize: false,
            syncTenants: false,
            logging: false,
            ssl: false,
            tenantPoolSize: 2,
            tenantStorageCapacityBytes: 1_000,
            tenantDbCapacityBytes: 1_000,
            statementTimeoutMs: 15_000,
          },
        } satisfies Pick<IENV, 'db'>),
      );
    } finally {
      await admin.query(`DROP DATABASE "${name}"`);
    }
  } finally {
    await admin.destroy();
  }
};

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.stack : error);
  process.exitCode = 1;
});
