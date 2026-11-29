import { MigrationInterface, QueryRunner } from 'typeorm';
import { assertTenantSchemaName } from '../../data-source-options';

export class AddHeroSlides1795903000000 implements MigrationInterface {
  private schema(runner: QueryRunner): string {
    const { schema } = runner.connection.options as { schema?: string };
    return `"${assertTenantSchemaName(schema ?? '')}"`;
  }

  async up(runner: QueryRunner): Promise<void> {
    const schema = this.schema(runner);
    await runner.query(`CREATE TABLE ${schema}."hero_slides" (
      id uuid DEFAULT gen_random_uuid() CONSTRAINT "PK_hero_slides" PRIMARY KEY,
      title varchar(255) NOT NULL, paragraph text NOT NULL,
      background_image text, background_image_key text, image_size_bytes integer NOT NULL DEFAULT 0,
      buttons jsonb NOT NULL DEFAULT '[]'::jsonb, sort_order integer NOT NULL DEFAULT 0,
      is_active boolean NOT NULL DEFAULT false,
      created_at timestamp NOT NULL DEFAULT now(), updated_at timestamp NOT NULL DEFAULT now(),
      CONSTRAINT "CHK_hero_slides_order" CHECK (sort_order >= 0),
      CONSTRAINT "CHK_hero_slides_buttons" CHECK (jsonb_typeof(buttons) = 'array' AND jsonb_array_length(buttons) <= 2),
      CONSTRAINT "CHK_hero_slides_image" CHECK (
        (background_image IS NULL AND background_image_key IS NULL AND image_size_bytes = 0 AND NOT is_active) OR
        (background_image IS NOT NULL AND background_image_key IS NOT NULL AND image_size_bytes > 0))
    )`);
    await runner.query(
      `CREATE INDEX "IDX_hero_slides_display" ON ${schema}."hero_slides" (is_active, sort_order, id)`,
    );
    await runner.query(
      `CREATE UNIQUE INDEX "UQ_hero_slides_image_key" ON ${schema}."hero_slides" (background_image_key)`,
    );
    await runner.query(`CREATE TABLE ${schema}."hero_slide_image_cleanup" (
      object_key text CONSTRAINT "PK_hero_slide_image_cleanup" PRIMARY KEY, slide_id uuid NOT NULL,
      attempts integer NOT NULL DEFAULT 0, retry_at timestamptz NOT NULL DEFAULT now()
    )`);
    await runner.query(
      `CREATE INDEX "IDX_hero_slide_cleanup_due" ON ${schema}."hero_slide_image_cleanup" (retry_at)`,
    );
    await runner.query(`CREATE TABLE ${schema}."hero_slide_feed" (
      singleton boolean CONSTRAINT "PK_hero_slide_feed" PRIMARY KEY,
      revision uuid NOT NULL, CONSTRAINT "CHK_hero_slide_feed_singleton" CHECK (singleton)
    )`);
    await runner.query(
      `INSERT INTO ${schema}."hero_slide_feed" VALUES (true, gen_random_uuid())`,
    );
    await runner.query(`CREATE FUNCTION ${schema}.bump_hero_slide_feed() RETURNS trigger
      LANGUAGE plpgsql AS $$ BEGIN
        UPDATE ${schema}."hero_slide_feed" SET revision = gen_random_uuid() WHERE singleton;
        RETURN NULL;
      END; $$`);
    await runner.query(`CREATE TRIGGER bump_hero_slide_feed AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE
      ON ${schema}."hero_slides" FOR EACH STATEMENT EXECUTE FUNCTION ${schema}.bump_hero_slide_feed()`);
  }

  async down(runner: QueryRunner): Promise<void> {
    const schema = this.schema(runner);
    await runner.query(
      `LOCK TABLE ${schema}."hero_slides", ${schema}."hero_slide_image_cleanup" IN ACCESS EXCLUSIVE MODE`,
    );
    const [{ occupied }] =
      (await runner.query(`SELECT EXISTS (SELECT FROM ${schema}."hero_slides")
      OR EXISTS (SELECT FROM ${schema}."hero_slide_image_cleanup") AS occupied`)) as {
        occupied: boolean;
      }[];
    if (occupied)
      throw new Error(
        'Unsafe rollback refused: hero slides or pending image cleanup exist',
      );
    await runner.query(
      `DROP TABLE ${schema}."hero_slide_image_cleanup", ${schema}."hero_slides", ${schema}."hero_slide_feed"`,
    );
    await runner.query(`DROP FUNCTION ${schema}.bump_hero_slide_feed()`);
  }
}
