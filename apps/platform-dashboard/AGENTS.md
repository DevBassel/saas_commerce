# AGENTS.md — apps/platform-dashboard (`platform-dashboard`)

Platform (super admin) console for tenant provisioning, tenant lifecycle, platform payments, and
currency requests. Refine v5 + Vite 6 + React 19 + React Router 7 + axios, Tailwind v4, shadcn/ui
(style `new-york`, base color `neutral`), Radix primitives.

See the [root AGENTS.md](../../AGENTS.md) for workspace commands and cross-app contracts.

## Commands

Run from the repository root with a filter, or from the app directory.

- `pnpm --filter platform-dashboard dev` — `refine dev` on **port 5173** (`strictPort`).
- `pnpm --filter platform-dashboard build` — `tsc && refine build`.
- `pnpm --filter platform-dashboard typecheck` — `tsc --noEmit`.
- `pnpm --filter platform-dashboard lint` — `eslint .` (flat config, no Prettier).
- `pnpm --filter platform-dashboard refine start`: previews a standalone `dist` build via the `refine` script.

There is no app `test` script. Use `typecheck` and `lint` for this package; the workspace
`pnpm test` does not run platform-dashboard tests.

## Platform scope

This console authenticates as a platform super admin and does not send `x-tenant-slug`.
Management calls use `platform/*`; login, refresh, and store registration use `auth/*`.
The dashboard also calls `GET health`.
The tenant-scoped console is `apps/store-dashboard`.

## Layout and routing

- Entry is `src/index.tsx` (`index.html` loads `/src/index.tsx`); `src/App.tsx` wires
  `BrowserRouter → ErrorBoundary → RefineKbarProvider → ThemeProvider → Devtools (dev-only) → Refine`.
- Routing is React Router v7 `<Routes>`. Auth-gated routes render inside `Layout`; `/login` is
  wrapped by an `Authenticated` group that redirects signed-in visitors to the `platform/tenants`
  resource: `/tenants` in dev, `/platform/tenants` when embedded.
- Routes: `/` dashboard; `/tenants`, `/tenants/create`, `/tenants/show/:id`; `/payments`,
  `/payments/show/:id`; `/currency-requests`; `/subscription-plans`,
  `/subscription-plans/create`, `/subscription-plans/edit/:id`; `/login`; `*` → `ErrorComponent`.
  Every page except `Dashboard` and the `*` error route is a `React.lazy()` chunk loaded through a
  `Suspense` boundary; `Dashboard` is the authenticated landing route and stays static.
- Refine resources in `src/lib/Resources.tsx`: `dashboard`, `platform/tenants`,
  `platform/payments`, `platform/currency-requests`, `platform/subscription-plans`. The sidebar is
  generated from `useMenu()`.
- `syncWithLocation: true` is set globally and on the list views, so list state lives in the URL.
- `src/App.tsx` statically imports `@refinedev/devtools`; the provider and panel only mount under
  `import.meta.env.DEV`, so Vite can drop the UI in production. As in `store-dashboard`, the
  devtools server defaults to `5001`, separate from Vite's `5173`; set a different
  `REFINE_DEVTOOLS_PORT` for one dashboard when running both.

## Auth and token storage

- `src/providers/auth.ts` is a custom `authProvider`. Login calls `authApi.loginPlatform`; logout
  clears storage and returns to `/login`.
- Token storage keys (`src/api/constants.ts`) are load-bearing — never rename them:
  `saas-admin-access-token`, `saas-admin-email`, `saas-admin-refresh-token`. They live in
  `localStorage` via `tokenStorage` in `src/api/client.ts`.
- `check` decodes the access JWT (must be `type: access` or absent, numeric `exp` in the future); on
  an invalid access token with a refresh token present it calls the single-flight `refreshSession`.
  A definitive 401/403 from refresh clears tokens; a transient error keeps them.
- Sign-in labels in `src/components/refine-ui/form/sign-in-form.tsx` ("Sign in",
  "Super admin platform access" description, `admin@example.com` placeholder, "saas_store platform"
  footer) are part of the byte-identical surface — do not reword them.
- `getPermissions` returns the JWT `role` claim.

## API client

- `src/api/client.ts` exports one `apiClient` (`axios.create({ baseURL: VITE_API_URL })`).
  - Request interceptor: attaches `Authorization: Bearer <access>` when present. No tenant header.
  - Response interceptor: on 401 for a non-auth endpoint, retries once after a single-flight refresh;
    redirects to `/login` only when the refresh token is gone.
  - `toApiError` normalizes axios errors and joins array `message` values.
- Endpoint modules: `auth.api.ts`, `tenants.api.ts`, `payments.api.ts`, `currency-requests.api.ts`,
  `subscriptions.api.ts`, and `health.api.ts`.
- `VITE_API_URL` defaults to `http://localhost:4000/api/v1`.

### Endpoints used

- `POST auth/login/platform`, `POST auth/refresh`, `POST auth/register-store` (tenant creation).
- `GET platform/tenants`, `GET platform/tenants/:id`, `PATCH platform/tenants/:id/toggle-active`.
- `GET platform/payments`, `GET platform/payments/summary`, `GET platform/payments/:id`,
  `GET platform/payments/:id/charges`, `GET platform/payments/:id/payouts`,
  `PATCH platform/payments/:id/payments-paused`, `PATCH platform/payments/:id/payouts-paused`.
- `GET platform/currency-requests`, `PATCH platform/currency-requests/:id/approve`,
  `PATCH platform/currency-requests/:id/reject`.
- `GET|POST platform/subscription-plans`, `GET|PATCH|DELETE platform/subscription-plans/:id`
  (plan CRUD lives here), `GET platform/tenants/:id/subscription`,
  `GET platform/tenants/:id/subscription/usage`, `PUT platform/tenants/:id/subscription` (assign),
  `PATCH platform/tenants/:id/subscription/status`.

## Data provider

- `src/providers/data.ts` is a custom `DataProvider` over `apiClient`.
  - `getList`/`getOne` special-case `platform/tenants` through `tenantsApi`.
  - `create` special-cases `auth/register-store` through `tenantsApi.registerStore`.
  - Generic CRUD maps to `GET/POST/PATCH/DELETE resource[/:id]`; `custom` forwards `meta`, query,
    and headers.
  - Filtering/sorting/pagination are client-side over the full list (`src/api/query-utils.ts`,
    eq/ne/contains/in/nin/lt/lte/gt/gte/startswith/endswith/null/nnull).

## UI, forms, state

- Components: shadcn/ui primitives in `src/components/ui/*` (Radix-based), plus a vendored Refine UI
  kit in `src/components/refine-ui/**` (layout, views, data-table, form, theme, notification, error
  boundary).
- Layout: `ThemeProvider` → `SidebarProvider` → `Sidebar` + `SidebarInset` (`Header` + `main`).
  Header has a theme toggle and a user dropdown with logout.
- Theming: custom `ThemeProvider`, persists to `refine-ui-theme`. Tailwind v4 is CSS-first in
  `src/App.css` (emerald primary, oklch tokens); there is no `tailwind.config.*`.
- Toasts use `sonner` through the Refine notification provider. `recharts` is available for charts.
- Forms use `react-hook-form` + `zod` + `@hookform/resolvers`.

## Environment

The client API URL (`VITE_API_URL` in `src/api/constants.ts`) is inlined at build time. When using
`.env.example` locally, replace its example URL or leave the variable unset for the localhost default.

## Build output and base path

- `pnpm --filter platform-dashboard build` is an **embedded** production build for the API. Vite
  writes to `apps/api/static`, sets `base: "/platform/"`, and keeps `emptyOutDir` off so sibling
  files in the API static directory are preserved. The API serves it at `/platform`.
- Build the embedded dashboard **before** packaging the API image. `apps/api/Dockerfile` copies
  the gitignored `apps/api/static` directory instead of running Vite. Its `index.html` should
  reference `/platform/assets/`.
- `BrowserRouter` derives its `basename` from `import.meta.env.BASE_URL` (`/` in dev,
  `/platform/` embedded, with the trailing slash stripped). `unauthenticatedRedirect` in
  `src/api/client.ts` prefixes `BASE_URL` for the same reason, so dev URLs remain
  `localhost:5173/login`.
- `BUILD_STANDALONE=true` writes a clean `apps/platform-dashboard/dist` with `base: "/"`.
  This is the output used by `refine start`, not the directory served by the API.
- `apps/platform-dashboard/turbo.json` declares the embedded output
  (`$TURBO_ROOT$/apps/api/static/**`) and hashes `BUILD_STANDALONE`.
- `vite.config.ts` splits production output with `manualChunks` (path-normalized for Windows):
  `react` (React/React DOM/scheduler), `refine` (`@refinedev/core`, `devtools-internal`,
  `devtools-shared`, `react-router` adapter, `kbar`, `@tanstack/react-query`), `router`,
  `http` (axios/jwt-decode), `tables` (react-table), `forms` (react-hook-form/zod/resolvers), and a
  dev-only `devtools` group. Route pages are separate lazy chunks. Do **not** group all
  `@radix-ui/*`, `lucide-react`, or `sonner`: the layout needs them initially, so a broad group
  would pull lazy-route members back into the initial load.

## Pitfalls

- `tsconfig.json` enables `strict` and `noUnusedParameters`, but sets `noUnusedLocals: false`.
  Unused imports alone do not fail `tsc`.
- `authProvider.getIdentity` returns `{ id, name, roles }`, but `UserAvatar`/`UserInfo` expect
  `{ firstName, lastName, fullName, ... }`. Avatar initials and identity text render blank until that
  shape is aligned.
- The mounted `Toaster` comes from `refine-ui/notification/toaster.tsx` and reads the app's custom
  theme provider. `src/components/ui/sonner.tsx` uses `next-themes`; do not swap the mounted Toaster
  to it without a `next-themes` provider.
- Unused boilerplate: `@refinedev/rest`, `@refinedev/simple-rest`, `@refinedev/react-hook-form`,
  `sign-up-form.tsx`, `forgot-password-form.tsx`, and `edit-view.tsx` are declared/present but not
  wired. Do not wire them up unless intended.
- `platform-dashboard` identifies the package in pnpm/Turbo filters. The `saas-admin-*` keys in
  `localStorage` are independent of that name; keep them stable for existing admin sessions.
