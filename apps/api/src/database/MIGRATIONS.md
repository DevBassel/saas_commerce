# TypeORM Migrations

This API has two independent migration tracks:

- Platform migrations run in the `public` schema and record history in `public.platform_migrations`.
- Tenant migrations run independently in every registered `tenant_<slug>` schema and record history in that schema's `tenant_migrations` table.

Application startup never runs migrations. `synchronize` and `migrationsRun` are always disabled. The pre-deploy job and live tenant provisioning use **ordinary migrations only**. The [OTP contract](#postgresql-otp-retirement) is a separate, explicit post-deploy operation; it uses the same tenant history table, not a second ledger.

## Prerequisites

- PostgreSQL is reachable using the `DB_*` variables in `apps/api/.env`.
- `DB_SYNCHRONIZE=false`.
- `DB_SYNCHRONIZE_TENANTS=false`.
- Dependencies are installed with `pnpm install` from the repository root.
- Production commands use a completed `pnpm --filter saas_store_api build`.

## Fresh Database

From the repository root, initialize the platform schema first:

```powershell
pnpm --filter saas_store_api migration:run:platform
```

Then migrate all tenants already registered in `public.tenants`:

```powershell
pnpm --filter saas_store_api migration:run:tenants
```

The combined command runs both steps in that order:

```powershell
pnpm --filter saas_store_api migration:run
```

On a completely fresh database there are no registered tenants yet, so the tenant phase processes zero schemas. Store registration creates the tenant record as inactive, runs tenant migrations, seeds tenant RBAC, completes owner setup, and only then activates the tenant.

## Production Deployment

Build the API image or application, then run exactly one migration job:

```powershell
pnpm --filter saas_store_api build
pnpm --filter saas_store_api migration:run:prod
```

After that job succeeds and the applicable release-specific drain conditions below are met, start the API replicas:

```powershell
pnpm --filter saas_store_api start:prod
```

Do not add migration execution to Nest bootstrap or to every replica's startup command. The migration runner uses PostgreSQL advisory locks, but deployment orchestration should still have one migration owner.

### PostgreSQL OTP Retirement

**Leave `otp_challenges` in place during deployment.** `migration:run`, `migration:run:prod`, `migration:run:tenants`, registration, and reactivation do not select `RetireOtpChallenges1795914000000`. The immutable `InitialTenant` still creates the table on fresh tenants. The Redis-only release does not map or use it. The table remains until an operator opts in for that tenant; normal reruns do not recreate a contracted table.

1. Take a protected PostgreSQL backup, verify it can be restored in isolation, and retain the release artifact for rollback. Run the ordinary pre-deploy job (`pnpm --filter saas_store_api migration:run:prod`). Observe any other release-specific sequencing, including the hero feed below.
2. Stop **all** SQL OTP issuance, including registration, resend and password reset. Let the old fleet finish outstanding verifications, or pause OTP traffic and allow its codes to expire. Count from the last SQL issuance and allow the longest deployed challenge TTL, resend cooldown and request window to drain. SQL challenges and throttle counters are not transferred. Do not forcibly expire rows or copy hashes into Redis to pass the check.
3. Drain old requests, replicas and workers on every host before routing OTP traffic to the Redis-only fleet. **Never serve OTP from a mixed SQL/Redis fleet**, even with the SQL table present. Start the new replicas. Verify Redis health, issue and consume a test challenge across replicas, verify replay rejection and password reset, and confirm there are no remaining SQL OTP readers/writers or automatic rollbacks to an old image. Keep the table through the verification/rollback observation window. If verification fails, do not contract.
4. After fleet verification, enumerate `SELECT "schemaName" FROM public.tenants ORDER BY id` (including inactive tenants). For each migrated tenant, run the explicit contraction below. A registered but incompletely provisioned tenant must finish ordinary migrations first. Reconcile the registry again for tenants added during the batch. New tenants provisioned later need their own opt-in if the unused table is to be removed.

From the repository root, for **one** registered tenant:

```powershell
pnpm --filter saas_store_api exec node dist/database/migrate.js --scope otp-contract --tenant tenant_acme
```

In a source checkout without `dist`, the equivalent is `pnpm --filter saas_store_api exec ts-node -r tsconfig-paths/register src/database/migrate.ts --scope otp-contract --tenant tenant_acme`. Inside the built API image use `node dist/database/migrate.js` with the same arguments. Do not put this command in startup or the pre-deploy job.

The runner holds the same per-tenant advisory lock as provisioning and refuses to combine pending ordinary migrations with contraction. In one TypeORM transaction it locks the tenant's `otp_challenges` table `ACCESS EXCLUSIVE`, then checks for unconsumed, unexpired rows. An in-flight writer must finish before that check; no writer can slip between it and the drop. A live challenge, missing table, dependency, or lock timeout fails the operation without recording it. Investigate or wait, then rerun. Only consumed/expired challenges may be discarded; no challenges are logged or exported. A successful rerun skips the already applied migration.

Read-only checks for the selected tenant (do not select codes, emails or hashes):

```sql
-- Before contraction: must be false. This check does not replace the migration's lock.
SELECT EXISTS (SELECT 1 FROM "tenant_acme"."otp_challenges"
  WHERE "consumedAt" IS NULL AND "expiresAt" > statement_timestamp()) AS live_sql_otp;

-- After contraction: both must be true. After rollback: both must be false.
SELECT to_regclass('"tenant_acme"."otp_challenges"') IS NULL AS table_retired,
  EXISTS (SELECT 1 FROM "tenant_acme"."tenant_migrations"
    WHERE name = 'RetireOtpChallenges1795914000000') AS retirement_recorded;
```

**Rollback:** Pause issuance (including registration), drain in-flight Redis OTP requests and let outstanding Redis challenges/cooldowns/request windows expire. Do not run SQL and Redis OTP fleets together. Pause migration/provisioning jobs and verify a backup. Before contraction no SQL schema rollback is needed. After contraction, use the artifact containing this migration and restore the table on **every contracted tenant before starting any SQL-dependent replica**:

```powershell
pnpm --filter saas_store_api exec node dist/database/migrate.js --scope otp-contract --tenant tenant_acme --revert
```

The command refuses unless OTP retirement is the last applied migration; it never reverts an unrelated migration. `down` reconstructs the original, **empty** table (including UUID/defaults, primary key, both lookup indexes, partial unique index and tenant-user cascade FK). Verify both flags above are false and the restored table is empty. Only then switch the entire OTP fleet and resume issuance; users needing a code must request a fresh one. Backups may contain OTP hashes or Redis challenge state: restrict access/retention and never restore old challenges or counters into a serving fleet.

**Future migrations:** Keep ordinary tenant migrations compatible with both stages. Do not move the contract into the ordinary glob or assume all newly provisioned tenants are contracted. Use this release for ordinary prerequisites and verified per-tenant contraction **before** deploying a follow-up that depends on the table being absent. Such a release must also sequence fresh tenant provisioning explicitly: this release's normal track alone still creates the table. For rollback, inspect `SELECT id, name FROM "tenant_acme"."tenant_migrations" ORDER BY id DESC`; TypeORM undoes **execution order**, not the largest filename timestamp. If other migrations ran after retirement, review and undo them first using their owning release and rollback procedure, or use a reviewed forward repair. Never delete/fake history to force the OTP rollback.

### Hero Slide Feed Removal

`AddHeroSlides1795903000000` remains in tenant history. Its follow-up, `RemoveHeroSlideFeed1795908600000`, removes only the revision trigger on `hero_slides`, its function, and the `hero_slide_feed` table. Fresh and upgraded tenants keep `hero_slides` and `hero_slide_image_cleanup`, including attached image metadata and pending cleanup work.

**Deploy:** Drain every API replica that uses the feed and let its in-flight requests finish before running the follow-up. The feed-independent API can serve tenants that already have `AddHeroSlides` while the old schema remains; old replicas cannot serve contracted schemas. During a mixed rollout, hold the migration job and pause tenant provisioning or reactivation that could apply pending migrations. Once old replicas are drained, run the single migration job and resume provisioning.

**Revert:** Pause provisioning and migration jobs. Using the release that contains the follow-up, revert **only** `RemoveHeroSlideFeed1795908600000` on every tenant where it ran, before starting any feed-dependent API replicas. Its `down` creates a singleton with a fresh UUID and restores the trigger that changes the revision on slide writes. Do not revert `AddHeroSlides`; neither slides nor pending cleanup need to be removed.

## Tenant Migrations

Run migrations for every registered tenant:

```powershell
pnpm --filter saas_store_api migration:run:tenants
```

Run one registered tenant schema:

```powershell
pnpm --filter saas_store_api migration:run:tenants -- --tenant tenant_acme
```

The schema must:

- Start with `tenant_`.
- Contain only lowercase letters, digits, and underscores.
- Exist in the platform `tenants` registry.

The runner creates the schema when the registered tenant is being provisioned, prevents concurrent execution for the same tenant, closes any cached runtime DataSource before migration, and uses a short-lived single-connection migration DataSource.

## Migration Status

Show pending platform migrations:

```powershell
pnpm --filter saas_store_api migration:show:platform
```

Show pending migrations for one tenant:

```powershell
$env:TYPEORM_TENANT_SCHEMA="tenant_acme"
pnpm --filter saas_store_api migration:show:tenant
```

For Bash-compatible shells:

```bash
TYPEORM_TENANT_SCHEMA=tenant_acme pnpm --filter saas_store_api migration:show:tenant
```

This shows ordinary migrations only. For OTP retirement status use the table/history check above.

## Generate Migrations

Generate a platform migration after changing a platform entity:

```powershell
pnpm --filter saas_store_api migration:generate:platform
```

Generate a tenant migration by comparing against an existing tenant schema:

```powershell
$env:TYPEORM_TENANT_SCHEMA="tenant_acme"
pnpm --filter saas_store_api migration:generate:tenant
```

After generation:

1. Rename `Generated` to a descriptive migration class and filename.
2. Confirm it is in `migrations/platform` or `migrations/tenant`.
3. Review every `up` and `down` statement.
4. For tenant SQL, replace the generation schema qualifier with `"__tenant_schema__"` where practical. `TenantMigrationDataSource` also rebinds generated `"tenant_*".` qualifiers at execution.
5. Never include a real tenant's data in a migration.
6. Run the migration verification script and the API build.

Do not move a tenant entity into the platform registry. Platform entities are explicitly listed in `platform-entities.ts`; tenant entities are explicitly listed in `modules/tenants/utils/tenant-entities.ts`.

## Verification

The live verifier never uses `DB_*` or `apps/api/.env`. Opt in with a **disposable loopback PostgreSQL server** and an account with `CREATEDB`; the URL must name `/postgres` (maintenance DB). It creates a unique database from `template0`, runs migration tests only there, and drops only that database. Do not point it at a shared or production server.

It checks ordinary provisioning and history, both tenant inventories, a concurrent writer whose active SQL challenge must block retirement, data-free rollback/reapply, and isolation from the neighboring tenant. It also checks schema parity, idempotency and the existing populated hero slide/cleanup rollback cases.

```powershell
$env:MIGRATION_VERIFY_DATABASE_URL="postgres://test_role:test_password@127.0.0.1:55432/postgres"
pnpm --filter saas_store_api migration:verify
pnpm --filter saas_store_api test --runInBand --runTestsByPath src/database/specs/retire-otp-challenges.spec.ts src/database/specs/data-source-options.spec.ts
pnpm --filter saas_store_api build
```

Expected final verification message:

```text
Verified schema parity, tenant isolation, hero slide rollback, staged OTP retirement, empty OTP rollback, and idempotent reruns
```

## Existing Databases

The initial platform and tenant migrations are baselines for fresh schemas. Do not run them directly against tables previously created by TypeORM `synchronize`; they will attempt to create tables that already exist.

Before adopting migrations on an existing database:

1. Take and verify a backup.
2. Compare the existing platform and every tenant schema with the initial migrations.
3. Resolve all schema drift.
4. Baseline the corresponding migration history tables only after exact parity is proven.
5. Test the process on a restored copy before production.

There is intentionally no automatic fake-history or destructive conversion command.

For pre-migration adoption, compare against the **historical** tenant baseline, not just today's entity registry: it includes `otp_challenges` with `uuid_generate_v4()`, the original PK/indexes and user FK. The retired one-off helper could have used different defaults/names; reconcile that drift on a restored copy before adoption. An absent table with no retirement history, or a present table with retirement recorded, is drift, not a completed stage. Never synthesize retirement history for it.

## Failure And Rollback

- A failed platform migration exits non-zero and API replicas must not be deployed.
- A failed tenant migration exits non-zero and tenant registration or reactivation does not mark that tenant active.
- Migrations run with transaction mode `each`, so each migration is atomic when all of its PostgreSQL statements are transactional.
- Re-running the runner is safe; TypeORM skips migration names already present in the relevant history table.
- There is no generic production revert script. The OTP-specific `--revert` above is deliberately last-migration guarded. All rollbacks must be reviewed, backed up, and executed during a controlled maintenance operation.

Never edit an already-applied migration. Add a new migration instead.
