import 'reflect-metadata';
import assert from 'node:assert/strict';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from '../src/database/data-source.factory';
import { createDatabaseConfig } from '../src/database/database-config';
import { buildPlatformDataSourceOptions } from '../src/database/data-source-options';
import { InitialTenant1795099463316 } from '../src/database/migrations/tenant/1795099463316-InitialTenant';
import { AddOrderRefund1795105096742 } from '../src/database/migrations/tenant/1795105096742-AddOrderRefund';
import { AddProductImageSizes1795125000000 } from '../src/database/migrations/tenant/1795125000000-AddProductImageSizes';
import { AddUserTokenVersion1795130000001 } from '../src/database/migrations/tenant/1795130000001-AddUserTokenVersion';
import { AddHeroSlides1795903000000 } from '../src/database/migrations/tenant/1795903000000-AddHeroSlides';
import { TenantManagerService } from '../src/modules/tenants/services/tenant-manager.service';
import { TenantMigrationService } from '../src/modules/tenants/services/tenant-migration.service';

const PLATFORM_SCHEMA = 'migration_verify_platform';
const TENANT_SCHEMAS = [
  'tenant_migration_verify_a',
  'tenant_migration_verify_b',
] as const;
const ALL_SCHEMAS = [PLATFORM_SCHEMA, ...TENANT_SCHEMAS];
const throughAddHeroSlides = [
  InitialTenant1795099463316,
  AddOrderRefund1795105096742,
  AddProductImageSizes1795125000000,
  AddUserTokenVersion1795130000001,
  AddHeroSlides1795903000000,
];
const FEED_REMOVAL = 'RemoveHeroSlideFeed1795908600000';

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
  'otp_challenges',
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
): Promise<void> => {
  assert.deepEqual(await tablesIn(tenant, schemaName), expectedTenantTables);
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

const run = async (): Promise<void> => {
  const config = createDatabaseConfig();
  const control = new DataSource(buildDataSourceOptions(config));
  let platform: DataSource | undefined;
  const manager = new TenantManagerService(config);
  const ownedSchemas: string[] = [];

  await control.initialize();
  try {
    const existing = await control.query<Array<{ schema_name: string }>>(
      'SELECT schema_name FROM information_schema.schemata WHERE schema_name = ANY($1)',
      [ALL_SCHEMAS],
    );
    assert.equal(
      existing.length,
      0,
      `Verification schemas already exist: ${existing.map((row) => row.schema_name).join(', ')}`,
    );

    await control.query(`CREATE SCHEMA "${PLATFORM_SCHEMA}"`);
    ownedSchemas.push(PLATFORM_SCHEMA);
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
      ownedSchemas.push(schemaName);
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

    const current = manager.createMigrationDataSource({
      schemaName: existingSchema,
    });
    await current.initialize();
    try {
      await verifyFeedRemoval(current, existingSchema);
    } finally {
      await current.destroy();
    }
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
      await assertTenantInventory(platform, schemaName);
      await assertNoSchemaDrift(await manager.getDataSource({ schemaName }));
    }

    console.log(
      'Verified platform and tenant schema parity, tenant isolation, guarded hero slide rollback, data preservation across feed removal/rollback/reapply, and idempotent reruns',
    );
  } finally {
    await manager.onModuleDestroy();
    if (platform?.isInitialized) await platform.destroy();
    for (const schemaName of ownedSchemas) {
      await control.query(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`);
    }
    await control.destroy();
  }
};

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.stack : error);
  process.exitCode = 1;
});
