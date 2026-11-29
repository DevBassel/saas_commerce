import 'reflect-metadata';
import { parseArgs } from 'node:util';
import { DataSource, QueryRunner } from 'typeorm';
import { createDatabaseConfig } from './database-config';
import {
  assertTenantSchemaName,
  buildPlatformDataSourceOptions,
} from './data-source-options';
import { runTenantOtpContract } from './tenant-otp-contract';
import { TenantManagerService } from '../modules/tenants/services/tenant-manager.service';
import { TenantMigrationService } from '../modules/tenants/services/tenant-migration.service';

const withAdvisoryLock = async <T>(
  queryRunner: QueryRunner,
  lockName: string,
  work: () => Promise<T>,
): Promise<T> => {
  await queryRunner.connect();
  await queryRunner.query('SELECT pg_advisory_lock(hashtextextended($1, 0))', [
    lockName,
  ]);
  let operationError: unknown;
  let result: { value: T } | undefined;
  try {
    result = { value: await work() };
  } catch (error) {
    operationError = error;
  }

  const cleanupErrors: unknown[] = [];
  try {
    await queryRunner.query(
      'SELECT pg_advisory_unlock(hashtextextended($1, 0))',
      [lockName],
    );
  } catch (error) {
    cleanupErrors.push(error);
  }
  try {
    await queryRunner.release();
  } catch (error) {
    cleanupErrors.push(error);
  }

  const cleanupError =
    cleanupErrors.length > 0
      ? new AggregateError(
          cleanupErrors,
          `Migration lock cleanup failed for ${lockName}`,
        )
      : undefined;
  if (operationError) {
    if (cleanupError) console.error(cleanupError);
    throw operationError instanceof Error
      ? operationError
      : new Error('Non-Error migration failure', { cause: operationError });
  }
  if (cleanupError) throw cleanupError;
  if (!result) throw new Error(`Migration produced no result for ${lockName}`);
  return result.value;
};

const run = async (): Promise<void> => {
  const { values, tokens } = parseArgs({
    args: process.argv.slice(2).filter((arg) => arg !== '--'),
    tokens: true,
    options: {
      scope: { type: 'string', default: 'all' },
      tenant: { type: 'string' },
      revert: { type: 'boolean', default: false },
    },
  });
  const flags = tokens
    .filter((token) => token.kind === 'option')
    .map((token) => token.name);
  if (new Set(flags).size !== flags.length) {
    throw new Error('Specify each migration option only once');
  }
  const { scope, tenant: requestedTenant, revert } = values;
  if (!['all', 'platform', 'tenants', 'otp-contract'].includes(scope)) {
    throw new Error(`Invalid migration scope: ${scope}`);
  }
  if (requestedTenant && scope === 'platform') {
    throw new Error('--tenant cannot be used with --scope platform');
  }
  if (scope === 'otp-contract' && !requestedTenant) {
    throw new Error('--scope otp-contract requires one registered --tenant');
  }
  if (revert && scope !== 'otp-contract') {
    throw new Error('--revert is only supported with --scope otp-contract');
  }

  const config = createDatabaseConfig();
  const platformDataSource = new DataSource(
    buildPlatformDataSourceOptions(config),
  );
  const tenantManager = new TenantManagerService(config);

  await platformDataSource.initialize();
  try {
    if (scope === 'otp-contract' && requestedTenant) {
      const [schemaName] = await registeredTenantSchema(
        platformDataSource,
        requestedTenant,
      );
      const result = await withAdvisoryLock(
        platformDataSource.createQueryRunner(),
        `saas-commerce:tenant-migrations:${schemaName}`,
        () =>
          runTenantOtpContract(
            tenantManager.createMigrationDataSource({ schemaName }),
            revert,
          ),
      );
      console.log(`Tenant ${schemaName}: ${result}`);
      return;
    }
    if (scope === 'all' || scope === 'platform') {
      const migrations = await withAdvisoryLock(
        platformDataSource.createQueryRunner(),
        'saas-commerce:platform-migrations',
        () => platformDataSource.runMigrations({ transaction: 'each' }),
      );
      const names = migrations.map((migration) => migration.name);
      console.log(
        names.length > 0
          ? `Platform executed migrations: ${names.join(', ')}`
          : 'Platform is already up to date',
      );
    }

    if (scope === 'all' || scope === 'tenants') {
      const schemas = requestedTenant
        ? await registeredTenantSchema(platformDataSource, requestedTenant)
        : (
            await platformDataSource.query<Array<{ schemaName: string }>>(
              'SELECT "schemaName" FROM "public"."tenants" ORDER BY "id"',
            )
          ).map((tenant) => assertTenantSchemaName(tenant.schemaName));

      const tenantMigrations = new TenantMigrationService(
        tenantManager,
        platformDataSource,
      );
      for (const schemaName of schemas) {
        await tenantMigrations.migrate(schemaName);
      }
      console.log(`Tenant migrations complete for ${schemas.length} schema(s)`);
    }
  } finally {
    await tenantManager.onModuleDestroy();
    if (platformDataSource.isInitialized) await platformDataSource.destroy();
  }
};

const registeredTenantSchema = async (
  platformDataSource: DataSource,
  requestedSchema: string,
): Promise<string[]> => {
  const schemaName = assertTenantSchemaName(requestedSchema);
  const rows = await platformDataSource.query<Array<{ schemaName: string }>>(
    'SELECT "schemaName" FROM "public"."tenants" WHERE "schemaName" = $1',
    [schemaName],
  );
  if (rows.length === 0) {
    throw new Error(`Tenant schema is not registered: ${schemaName}`);
  }
  return [schemaName];
};

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.stack : error);
  process.exitCode = 1;
});
