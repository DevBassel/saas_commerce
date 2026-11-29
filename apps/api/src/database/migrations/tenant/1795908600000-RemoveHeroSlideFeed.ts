import { MigrationInterface, QueryRunner } from 'typeorm';
import { assertTenantSchemaName } from '../../data-source-options';

export class RemoveHeroSlideFeed1795908600000 implements MigrationInterface {
  private schema(runner: QueryRunner): string {
    const { schema } = runner.connection.options as { schema?: string };
    return `"${assertTenantSchemaName(schema ?? '')}"`;
  }

  async up(runner: QueryRunner): Promise<void> {
    const schema = this.schema(runner);
    await runner.query(
      `DROP TRIGGER bump_hero_slide_feed ON ${schema}."hero_slides"`,
    );
    await runner.query(`DROP FUNCTION ${schema}.bump_hero_slide_feed()`);
    await runner.query(`DROP TABLE ${schema}."hero_slide_feed"`);
  }

  async down(runner: QueryRunner): Promise<void> {
    const schema = this.schema(runner);
    await runner.query(`CREATE TABLE ${schema}."hero_slide_feed" (
      singleton boolean CONSTRAINT "PK_hero_slide_feed" PRIMARY KEY,
      revision uuid NOT NULL, CONSTRAINT "CHK_hero_slide_feed_singleton" CHECK (singleton)
    )`);
    await runner.query(
      `INSERT INTO ${schema}."hero_slide_feed" (singleton, revision) VALUES (true, gen_random_uuid())`,
    );
    await runner.query(`CREATE FUNCTION ${schema}.bump_hero_slide_feed() RETURNS trigger
      LANGUAGE plpgsql AS $$ BEGIN
        UPDATE ${schema}."hero_slide_feed" SET revision = gen_random_uuid() WHERE singleton;
        RETURN NULL;
      END; $$`);
    await runner.query(`CREATE TRIGGER bump_hero_slide_feed AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE
      ON ${schema}."hero_slides" FOR EACH STATEMENT EXECUTE FUNCTION ${schema}.bump_hero_slide_feed()`);
  }
}
