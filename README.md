# saas_commerce

Monorepo for the multi-tenant SaaS commerce platform: a NestJS API, a tenant (store owner)
dashboard, a super admin console, and a public SEO-first customer storefront. One root git repo,
one `pnpm install`, Turborepo for task orchestration.

- Architected a **schema-per-tenant SaaS commerce platform** using NestJS, TypeORM, and PostgreSQL, providing isolated `tenant_<slug>` schemas with tenant resolution via headers and subdomains.
- Built a **tenant-aware DataSource manager** with connection pooling, LRU caching, in-flight request deduplication, and automatic connection teardown to support scalable multi-tenant database access.
- Designed a **RBAC system** with granular permissions, hierarchical roles, super-admin privileges, and direct per-user permissions, with rank-based controls to prevent privilege escalation.
- Implemented **stateless JWT authentication** with separate access/refresh secrets, refresh-token rotation, JTI revocation, and tenant-bound claims to prevent cross-tenant token reuse.
- Automated the **tenant lifecycle**, including schema provisioning, RBAC/category seeding, boot-time tenant reseeding, and super-admin activation/deactivation with automatic DataSource and connection cleanup.
- Built **platform-level SaaS subscription plans**: seeded Free/Starter/Growth/Pro/Enterprise tiers with plan limits (storage, database size, store admins, monthly coupons) and feature entitlements, Super-Admin plan assignment, tenant read-only usage APIs, and server-side enforcement integrated into user/coupon/product/order flows.
- Integrated **Stripe payment processing** with tenant-scoped payment workflows, payment status tracking, transaction handling, and controlled customer refunds through the Tenant Admin dashboard.
- Implemented **tenant-scoped Cloudflare R2 object storage** with per-tenant quotas, MIME/size validation, multi-file upload rollback, and PostgreSQL-based storage usage accounting for live capacity monitoring.
- Built a **Super Admin console** using React, TypeScript, Refine, React Router, shadcn/ui, and Tailwind CSS, supporting tenant provisioning, lifecycle management, RBAC inspection, and storage telemetry.
- Built the **Tenant Admin dashboard** with server-side pagination, sorting, category management, ordered product images, permission-aware staff administration, and authorized customer refund management.
- Built a **public, SEO-first storefront** with Next.js App Router server components, subdomain tenant resolution, ISR-cached catalog reads, JSON-LD/sitemap/robots, a cookie-backed customer session proxied through route handlers, and a guest cart that merges into the server cart on sign-in.

## Layout

| Path | Package | Stack | Dev port |
| --- | --- | --- | --- |
| `apps/api` | `saas_store_api` | NestJS 10 + TypeORM 0.3 + Postgres | 4000 |
| `apps/store-dashboard` | `store-dashboard` | Refine v5 + Vite 6 + React 19 | 5174 |
| `apps/platform-dashboard` | `platform-dashboard` | Refine v5 + Vite 6 + React 19 | 5173 |
| `apps/store-frontend` | `store-frontend` | Next.js 16 App Router + React 19 | 3000 |

`packages/*` is declared as a workspace glob but is intentionally empty for now.

## Requirements

- Node.js `>=20` (the dashboards use Vite; the storefront runs Next.js 16).
- pnpm `12.4.1` (`corepack enable` honors the root `packageManager` field).
- Docker + Docker Compose for the API and Redis (`compose.yaml` at the root). Postgres is external.

## Install

Run from the repository root:

```bash
pnpm install
```

A single root `pnpm-lock.yaml` covers all four apps. Do not run installs from `apps/*`, and do
not reintroduce a nested `pnpm-workspace.yaml` or lockfile.

## Commands (root, Turborepo)

```bash
pnpm dev        # turbo run dev — API + both SPAs + storefront in parallel
pnpm build      # turbo run build
pnpm lint       # turbo run lint
pnpm typecheck  # turbo run typecheck
pnpm test       # turbo run test (platform-dashboard and store-frontend have no test task and are skipped)
pnpm clean      # remove dist/, build/, coverage/, .turbo/, node_modules/ from all apps
```

When both dashboards run at the same time, Refine Devtools binds port 5001 for whichever starts
first; the second one logs a non-fatal "port 5001 already in use" and keeps serving. Give each its
own port with `REFINE_DEVTOOLS_PORT` if the devtools UI matters. The SPA servers themselves use
5174 and 5173.

Target one app with its workspace package name:

```bash
pnpm --filter saas_store_api build
pnpm --filter store-dashboard test
pnpm --filter platform-dashboard build
pnpm --filter store-frontend build
turbo run build --filter saas_store_api...
```

## Per-app commands

### `apps/api`

```bash
pnpm --filter saas_store_api dev        # nest start --watch (alias: start:dev)
pnpm --filter saas_store_api build      # nest build
pnpm --filter saas_store_api lint       # eslint --fix over src/test
pnpm --filter saas_store_api typecheck  # tsc --noEmit
pnpm --filter saas_store_api test       # jest unit specs
pnpm --filter saas_store_api test:e2e   # needs a live Postgres
```

Integration verify scripts and the dev-DB reset are manual and need a live Postgres plus a real
`apps/api/.env`; they are documented in `apps/api/AGENTS.md`.

### `apps/store-dashboard`

```bash
pnpm --filter store-dashboard dev        # refine dev on http://localhost:5174
pnpm --filter store-dashboard build
pnpm --filter store-dashboard lint
pnpm --filter store-dashboard typecheck
pnpm --filter store-dashboard test       # Vitest
```

### `apps/platform-dashboard`

```bash
pnpm --filter platform-dashboard dev        # refine dev on http://localhost:5173
pnpm --filter platform-dashboard build
pnpm --filter platform-dashboard lint
pnpm --filter platform-dashboard typecheck
```

There is no `test` task for the super admin console yet.

### `apps/store-frontend`

```bash
pnpm --filter store-frontend dev        # next dev on http://localhost:3000
pnpm --filter store-frontend build      # next build
pnpm --filter store-frontend start      # next start on port 3000
pnpm --filter store-frontend lint
pnpm --filter store-frontend typecheck
```

The storefront is tenant-scoped by subdomain: browse `http://<tenant-slug>.localhost:3000`. The
bare `http://localhost:3000` renders a neutral "store not found" page. Copy
`apps/store-frontend/.env.example` to `.env` and set `R2_PUBLIC_URL` so product images load.
There is no `test` task.

## Database

Postgres is not managed by Compose; use a local or remote PostgreSQL 16 instance. `compose.yaml`
runs only the API and Redis. `docker compose up -d redis` starts the cache; the API container
reaches a database on the Docker host through `DB_HOST=host.docker.internal` by default.

Compose reads the DB-related variables from the root `.env` (see `.env.example`):
`DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`, and optional `DB_HOST` (set it for a remote database).

## Environment files

Per-app `.env` files stay per-app and are gitignored; only `.env.example` is committed.

- `apps/api/.env` — full API config (Joi-validated at boot).
- `apps/store-dashboard/.env` — `VITE_API_URL`.
- `apps/platform-dashboard/.env` — `VITE_API_URL`.
- `apps/store-frontend/.env` — `API_URL`, `APP_ROOT_DOMAIN`, `R2_PUBLIC_URL`, optional `NEXT_PUBLIC_*`.
- root `.env` — API container + Redis Compose values.

## Docker

Only the API is containerized. `compose.yaml` builds `apps/api/Dockerfile`, which builds the
embedded Super Admin dashboard (`/platform`) and the NestJS API, then runs it with Redis. Postgres
is supplied externally:

```bash
docker compose up -d --build
```

The API is available at `http://localhost:4000`, including the embedded dashboard at
`http://localhost:4000/platform`. Set `VITE_API_URL` (Compose build arg) only when the dashboard
must call an API on another origin, then rebuild. Set `DB_HOST` when Postgres is not on the Docker
host.

The three frontends are not containerized. Run them from source instead:

```bash
pnpm --filter store-dashboard dev
pnpm --filter platform-dashboard dev
pnpm --filter store-frontend dev
```

There are no per-app `Dockerfile`s and no `Dockerfile.dev`.

## Source archives

The original repositories are frozen archives — do not edit them further:

- `C:\works\saas_store` → `apps/api` (git history imported; `main` and the `pre-cleanup` tag preserved)
- `C:\works\dash\tenant_dash` → `apps/store-dashboard` (git history imported)
- `C:\works\dash\super_admin_dash` → `apps/platform-dashboard` (source repo had zero commits; imported as a plain copy)
