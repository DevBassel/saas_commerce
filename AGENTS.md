# SaaS Commerce workspace

Use this guide for work that spans apps. For changes inside one app, follow its guide below.

| App guide | pnpm package | Responsibility | Local dev port |
| --- | --- | --- | --- |
| [apps/api](apps/api/AGENTS.md) | `saas_store_api` | NestJS API for platform and tenant operations | 4000 |
| [apps/store-dashboard](apps/store-dashboard/AGENTS.md) | `store-dashboard` | Tenant-scoped console for store owners and staff | 5174 |
| [apps/platform-dashboard](apps/platform-dashboard/AGENTS.md) | `platform-dashboard` | Platform administration across tenants | 5173 |
| [apps/store-frontend](apps/store-frontend/AGENTS.md) | `store-frontend` | Customer storefront on tenant hosts and platform pages on the apex domain | 3000 |

## Workspace commands

Install from the repository root with `pnpm install`, using the pnpm version pinned in
[package.json](package.json). All apps share [pnpm-lock.yaml](pnpm-lock.yaml); do not create
per-app lockfiles. Use each app's `.env.example` for its configuration, not another app's `.env`.

Run one app with its package name, for example `pnpm --filter store-frontend dev` or
`pnpm --filter store-dashboard typecheck`. All four apps define `typecheck`, `lint`, and `build`.
Only `saas_store_api` (Jest) and `store-dashboard` (Vitest) define `test`. Root commands such as
`pnpm typecheck` and `pnpm test` run the matching tasks via [Turborepo](turbo.json).
API lint uses `--fix`, so `pnpm lint` can edit files.

## Cross-app contracts

- The store dashboard and the tenant storefront send tenant context for tenant API calls. The
  platform dashboard does not send `x-tenant-slug`. The API enforces tenant isolation, permissions,
  and subscription limits; client checks are not a substitute.
- The API serves the embedded platform dashboard at `/platform`, outside the default `/api/v1`
  API prefix. Run `pnpm --filter platform-dashboard build` before building the API image with
  [Compose](apps/docker-compose.yml): the [Dockerfile](apps/api/Dockerfile) copies `apps/api/static`
  rather than building the UI.
- App package names are tooling identifiers. They do not determine public routes, `tenant_<slug>`
  schema names, environment variable names, or keys for persisted browser sessions.
