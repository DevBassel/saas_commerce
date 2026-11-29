import { MigrationInterface, QueryRunner } from 'typeorm';
import { assertTenantSchemaName } from '../../data-source-options';

export class RetireOtpChallenges1795914000000 implements MigrationInterface {
  private schema(runner: QueryRunner): string {
    if (!runner.isTransactionActive) {
      throw new Error('OTP retirement requires an active transaction');
    }
    const { schema } = runner.connection.options as { schema?: string };
    return `"${assertTenantSchemaName(schema ?? '')}"`;
  }

  async up(runner: QueryRunner): Promise<void> {
    const table = `${this.schema(runner)}."otp_challenges"`;
    // Wait for in-flight writers before checking, and exclude new ones until DROP commits.
    await runner.query(`LOCK TABLE ${table} IN ACCESS EXCLUSIVE MODE`);
    const [{ active }] = (await runner.query(
      `SELECT EXISTS (SELECT 1 FROM ${table} WHERE "consumedAt" IS NULL AND "expiresAt" > statement_timestamp()) AS active`,
    )) as Array<{ active: boolean }>;
    if (active !== false) {
      throw new Error(
        `Refusing to retire ${table}: unconsumed, unexpired SQL OTP challenges remain`,
      );
    }
    await runner.query(`DROP TABLE ${table}`);
  }

  async down(runner: QueryRunner): Promise<void> {
    const schema = this.schema(runner);
    const table = `${schema}."otp_challenges"`;
    await runner.query(`CREATE TABLE ${table} (
      "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
      "userId" integer NOT NULL,
      "email" character varying(320) NOT NULL,
      "purpose" character varying(32) NOT NULL,
      "codeHash" character varying(64) NOT NULL,
      "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL,
      "attempts" integer NOT NULL DEFAULT '0',
      "maxAttempts" integer NOT NULL,
      "requestCount" integer NOT NULL DEFAULT '1',
      "lastSentAt" TIMESTAMP WITH TIME ZONE,
      "consumedAt" TIMESTAMP WITH TIME ZONE,
      "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      CONSTRAINT "PK_c34f21df6c8aa51229715452068" PRIMARY KEY ("id")
    )`);
    await runner.query(
      `CREATE INDEX "IDX_76ee90684ace18fe71e2cccb3a" ON ${table} ("userId")`,
    );
    await runner.query(
      `CREATE INDEX "IDX_cd376a0c34234bd1e9b9453600" ON ${table} ("email")`,
    );
    await runner.query(
      `CREATE UNIQUE INDEX "IDX_7126bbcca780d13343c72d131c" ON ${table} ("userId", "purpose") WHERE "consumedAt" IS NULL`,
    );
    await runner.query(
      `ALTER TABLE ${table} ADD CONSTRAINT "FK_76ee90684ace18fe71e2cccb3a8" FOREIGN KEY ("userId") REFERENCES ${schema}."user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }
}
