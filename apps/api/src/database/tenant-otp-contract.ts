import { DataSource, MigrationExecutor } from 'typeorm';
import { RetireOtpChallenges1795914000000 } from './migrations/tenant-contract/1795914000000-RetireOtpChallenges';

// The CLI holds the same tenant advisory lock as provisioning throughout this operation.
export const runTenantOtpContract = async (
  source: DataSource,
  revert: boolean,
): Promise<string> => {
  const contract = RetireOtpChallenges1795914000000;
  source.setOptions({
    migrations: [...Object.values(source.options.migrations ?? {}), contract],
  });
  await source.initialize();
  try {
    const history = new MigrationExecutor(source);
    if (revert) {
      const [latest] = await history.getExecutedMigrations();
      if (latest?.name !== contract.name) {
        throw new Error(
          `Refusing rollback: ${contract.name} is not the last applied migration (last: ${latest?.name ?? 'none'})`,
        );
      }
      await source.undoLastMigration({ transaction: 'each' });
      return `Reverted ${contract.name}`;
    }

    const pending = await history.getPendingMigrations();
    if (pending.some(({ name }) => name !== contract.name)) {
      throw new Error('Apply ordinary tenant migrations before OTP retirement');
    }
    const applied = await source.runMigrations({ transaction: 'each' });
    return applied.length
      ? `Applied ${contract.name}`
      : 'OTP retirement already applied';
  } finally {
    await source.destroy();
  }
};
