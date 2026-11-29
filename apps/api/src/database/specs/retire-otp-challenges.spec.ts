import { QueryRunner } from 'typeorm';
import { InitialTenant1795099463316 } from '../migrations/tenant/1795099463316-InitialTenant';
import { RetireOtpChallenges1795914000000 } from '../migrations/tenant-contract/1795914000000-RetireOtpChallenges';

const migration = new RetireOtpChallenges1795914000000();
const table = '"tenant_test"."otp_challenges"';
const lock = `LOCK TABLE ${table} IN ACCESS EXCLUSIVE MODE`;
const check = `SELECT EXISTS (SELECT 1 FROM ${table} WHERE "consumedAt" IS NULL AND "expiresAt" > statement_timestamp()) AS active`;

function fixture(active = false, schema = 'tenant_test', transaction = true) {
  const query = jest.fn((sql: string) =>
    Promise.resolve(sql === check ? [{ active }] : []),
  );
  const runner = {
    connection: { options: { schema } },
    isTransactionActive: transaction,
    query,
  } as unknown as QueryRunner;
  return { query, runner };
}

describe('tenant OTP retirement', () => {
  it('takes the table lock before testing for live codes and refuses to drop them', async () => {
    const { query, runner } = fixture(true);
    await expect(migration.up(runner)).rejects.toThrow('unconsumed, unexpired');
    expect(query.mock.calls).toEqual([[lock], [check]]);
  });

  it('drops only the drained tenant table, without CASCADE or IF EXISTS', async () => {
    const { query, runner } = fixture();
    await migration.up(runner);
    expect(query.mock.calls).toEqual([
      [lock],
      [check],
      [`DROP TABLE ${table}`],
    ]);
  });

  it.each([
    ['public', true, 'Invalid tenant schema'],
    ['tenant_test', false, 'active transaction'],
  ] as const)(
    'rejects an unsafe target or missing transaction (%s, %s)',
    async (schema, transaction, error) => {
      const { query, runner } = fixture(false, schema, transaction);
      await expect(migration.up(runner)).rejects.toThrow(error);
      await expect(migration.down(runner)).rejects.toThrow(error);
      expect(query).not.toHaveBeenCalled();
    },
  );

  it('restores exactly the five OTP DDL statements from InitialTenant, never data', async () => {
    const { query, runner } = fixture();
    const statements = () =>
      query.mock.calls.map(([sql]) => sql.replace(/\s+/g, ''));
    await new InitialTenant1795099463316().up(runner);
    const original = statements().filter((sql) => sql.includes(table));
    expect(original).toHaveLength(5);
    query.mockClear();
    await migration.down(runner);
    expect(statements()).toEqual(original);
  });
});
