# AGENTS.md — apps/store-frontend (`store-frontend`)

Public, SEO-oriented customer storefront. Next.js 16 App Router + React 19 + NextAuth v4 +
Tailwind v4 + shadcn/ui (`base-rhea` style over Base UI primitives) + Stripe.

See the [root `AGENTS.md`](../../AGENTS.md) for cross-app contracts. This guide covers the storefront.

## Commands

Run from the repository root with a filter, or from the app directory.

- `pnpm --filter store-frontend dev` — `next dev` on **port 3000**.
- `pnpm --filter store-frontend build` — `next build`.
- `pnpm --filter store-frontend start` — `next start` on port 3000.
- `pnpm --filter store-frontend lint` — `eslint` (auto-discovers `eslint.config.mjs`).
- `pnpm --filter store-frontend typecheck` — `tsc --noEmit`.

Use `typecheck` and `lint` for routine checks; there is no `test` task. Do not add a test runner.
For routing changes, check `/` on the platform apex and a known tenant subdomain. With
`NEXT_PUBLIC_ALLOW_SUBDOMAIN=false`, also check that tenant links retain `?tenant=<slug>` on the apex.

## Tenant resolution

- Host classification has a single source of truth: `src/lib/tenant/host.ts`
  (`classifyHost`, `normalizeRootDomain`, `getAppRootDomain`, `getTenantSlugFromHost`,
  `isValidTenantSlug`, `allowSubdomain`, `getTenantSlugFromParam`, `resolveTenantSlug`). It is pure
  and edge-safe. `src/lib/tenant/slug.ts` is a back-compat re-export of `getTenantSlugFromHost`;
  import from `host.ts` for new code.
- Tenant resolution has two modes, gated by the build-time `NEXT_PUBLIC_ALLOW_SUBDOMAIN` flag
  (`allowSubdomain()`; only the literal string `"false"` turns subdomain mode off). A tenant
  subdomain host always wins in either mode. When the flag is off it also accepts `?tenant=<slug>`
  on the platform apex; a value that fails `isValidTenantSlug` (or is absent) is the platform
  context, and a valid-but-unknown slug becomes a tenant 404 via `loadStoreInfo`. When the flag is
  on, `?tenant=` is ignored entirely (today's behavior, unchanged).
- The proxy is also the only place that sets the tenant signal: it strips any client-sent
  `x-tenant-slug`, then sets it for tenant contexts (host subdomain or apex `?tenant=`) and deletes
  it for platform/invalid ones, forwarding the request headers via `NextResponse.next/rewrite({request})`.
  Server code (`loadStoreInfo`, `apiClient`) reads that trusted header and falls back to the host.
- In `?tenant=` mode the tenant stays in the URL: server components use `getTenantParam()`
  (`src/lib/tenant/index.ts`) + `withTenantParam()` (`src/lib/tenant/url.ts`); client components use
  `TenantLink` / `useTenantRouter` / `useTenantParam` (`src/lib/tenant/nav.tsx`), fed by the
  `TenantSlugProvider` the tenant layout mounts from the trusted header. Platform-group links are
  intentionally left untouched.
- Classification is root-domain aware. `NEXT_PUBLIC_APP_ROOT_DOMAIN` (default `localhost`) is the
  apex: the root and `www.<root>` are the **platform** context, `<label>.<root>` is a **tenant**
  context (slug = the single label), and anything else (lookalikes such as
  `nike.<root>.evil.com`, deeper subdomains, or `127.0.0.1`) is **invalid**. This is why the apex can
  no longer collide with a tenant named like the root's first label.
- The entrypoint is `src/proxy.ts` (Next 16 renamed `middleware.ts` to `proxy.ts`). Adding a
  `src/middleware.ts` would conflict — keep the logic in `src/proxy.ts`.
- The proxy branches on `resolveTenantSlug` (host first, then apex `?tenant=` when the flag is off):
  invalid host rewrites to `/404`; a resolved slug serves the storefront and redirects platform-only
  paths to `/`; no slug on the platform host serves `/`, `/home`, `/plans`, `/register-store` and
  redirects tenant-only paths to `/`. Tenant public paths pass without auth (`/`, `/login`,
  `/register`, `/verify-email`, `/forgot-password`, `/reset-password`, `/products`, `/api/refresh`,
  `/products/*`). On protected routes, the proxy sends sessions with `verified === false` to
  `/verify-email` before checking for token rotation. Guests go to `/login` with a `callbackUrl`.
- Context is decided by host and (in param mode) the validated `?tenant=` parameter, never by path;
  `x-tenant-slug` is attached to tenant requests only and deleted for platform/invalid hosts.
- A host whose label does not resolve to a tenant is a hard 404: the tenant layout calls `notFound()`
  when `loadStoreInfo()` reports the backend returned 404 for `GET /store/info`.


## Routing

Server components unless noted. Two route groups carry two root layouts (each owning
`<html>`/`<body>`); there is **no** top-level `src/app/layout.tsx`.

- `src/app/(tenant)/layout.tsx` — storefront shell. Fetches store info (`loadStoreInfo`) and calls
  `notFound()` for an unknown tenant, wraps `Providers` + `TenantSlugProvider` (the trusted tenant
  slug for client navigation) + `CurrencyProvider`, `NavBar`, `Toaster`, and exports
  `generateMetadata` (store name/description, `metadataBase` from the request host).
  `src/components/providers.tsx` uses `next-themes` with a dark default and system detection off;
  `NavBar` toggles light/dark and the preference persists under `tenant-store-theme`.
- `src/app/(platform)/layout.tsx` — platform shell (apex). Static: it never calls `headers()` or
  `loadStoreInfo`; it sets `dark` on `<html>` and has its own nav and `Toaster`.
- Tenant pages under `src/app/(tenant)/`: `/` (Home, server component), `/login`, `/register`,
  `/verify-email`, `/forgot-password`, `/reset-password`, `/products`, `/products/[productId]`
  (numeric id, `Number(productId)`; calls `notFound()` and exports `generateMetadata`), `/cart`,
  `/orders`.
- Platform pages under `src/app/(platform)/`: `/home` (the apex `/` is rewritten here by the proxy;
  the URL stays `/`), `/plans` (reads the public `GET /platform/subscription-plans` via
  `src/api/plansApi.ts`; human formatting in `src/lib/platform/plans.ts`), `/register-store`
  (tenant-less `POST /auth/register-store`), and `404/page.tsx` (rewrite target for invalid hosts
  that calls `notFound()`).
- Shared `src/app/not-found.tsx` is context-aware (platform vs tenant vs invalid), preferring the
  trusted `x-tenant-slug` header over the host classification for the tenant branch (so an apex
  `?tenant=` miss is still a tenant 404) and wraps `/404/page.tsx` and the tenant layout's
  `notFound()`.
- Every tenant data route has `loading.tsx`/`error.tsx` boundaries backed by
  `src/components/shared/` (`RouteLoading`, `RouteError`, `Pagination`).
- Route handlers: only `src/app/api/refresh/route.ts` (`POST`) and
  `src/app/api/auth/[...nextauth]/route.ts` (`GET`, `POST`).
- There is no `/check-out` page, no server actions, and no `src/hooks/`.

Product detail pages resolve by **numeric id**, not slug. `IProduct.slug` exists in the API types but
is never used for routing or fetching here.

## Auth and session

- `src/lib/auth.ts` defines NextAuth v4 (JWT strategy, `pages.signIn: "/login"`) with a Credentials
  provider whose `authorize` posts to `${NEXT_PUBLIC_BACKEND_URL}/auth/login` through `apiClient`
  (so `x-tenant-slug` is attached).
- JWTs live encrypted in the httpOnly NextAuth session cookie (`next-auth.session-token`, or
  `__Secure-` when `NEXTAUTH_URL` is https). The cookie name, options, and the 30-day max age live
  in one module (`src/lib/auth/session-cookie.ts`) imported by `src/proxy.ts` and
  `src/app/api/refresh/route.ts`.
- The refresh token is **not** placed on the client session (only `session.user.accessToken` is);
  it stays in the httpOnly cookie read by `getToken`. Refresh is rotation-sensitive (the API rotates
  `jti`), so exactly one refresh may run at a time.
- Shared rotation logic lives in `src/lib/auth/refresh.ts` (`requestTokenRotation`,
  `encodeRotatedSession`), used by both refresh paths: the proxy before render, and the browser
  single-flight `POST /api/refresh`. The two paths do not share a lock. Never refresh mid-render.
- A failed proxy rotation clears the session cookie and redirects to `/login` with a `callbackUrl`.
  The browser interceptor signs out only when `/api/refresh` returns 401; network and 5xx errors
  leave the session intact.
- `apiClient` is isomorphic. Server usage calls `getServerSession` + `next/headers`; browser usage
  calls `getSession` + `window.location`. Both derive the tenant from the trusted `x-tenant-slug`
  header (server) or the host label with the `?tenant=` fallback when the flag is off (browser); the
  browser single-flight `POST /api/refresh` carries the tenant parameter so it is never mistaken for
  a platform request. Catalog pages resolve the tenant per request; they are not ISR-cached.
- NextAuth's `/api/auth/*` routes are **excluded from the proxy matcher**, so `authorize` (credentials
  login) never sees an `x-tenant-slug` header — in `?tenant=` mode the host is the apex and there is
  no host slug either. The login form therefore passes the resolved tenant as a `tenant` credential
  and `authorize` sets the header explicitly (`src/lib/auth.ts`); without it the backend rejects
  login with `400 Tenant not resolvable`. Empty in subdomain mode, where the host resolves it.
- Logout (`src/api/authApi.ts`) posts `/auth/logout`, then signs out locally and returns to the
  tenant's `/login` even if the backend call fails.

## API client and data fetching

- `src/api/apiClient.ts` is an axios instance with `baseURL: NEXT_PUBLIC_BACKEND_URL`. The request
  interceptor attaches `Authorization: Bearer <accessToken>` and `x-tenant-slug` when available.
  A browser 401 with an expired access token triggers a single-flight `/api/refresh` and at most
  one retry; server 401s reject.
- Browser code talks to the backend **directly**; there is no Next route-handler proxy holding JWTs.
  `src/lib/api.ts`, `src/lib/client-api.ts`, and `src/lib/session.ts` do not exist.
- `loadStoreInfo()` (`src/lib/tenant/index.ts`) caches store info for 60 seconds with `store` and
  `store:<slug>` tags. Keep the slug in the fetch URL as well as the header so each tenant has a
  distinct cache entry. Platform plans (`src/api/plansApi.ts`) use a separate `platform:plans`
  tag and a 300-second revalidation interval, with no tenant header.
- The homepage hero reads `GET /storefront/hero-slides` through `src/api/heroSlidesApi.ts` once per
  render. The API reads active slides directly from the tenant database; keep the Next request
  uncached so a deactivated slide disappears on the next render. An empty feed hides only the hero.
- API modules: `src/api/productsApi.ts`, `categoriesApi.ts`, `cartApi.ts`, `orderApi.ts`,
  `addressesApi.ts`, `paymentsApi.ts`, `couponsApi.ts`, `authApi.ts`, `otpApi.ts`.
- The `/products` Server Component is the one public catalog path with a deliberate transport
  exception: it creates a request-scoped anonymous Axios instance (`baseURL` plus the trusted
  `x-tenant-slug` header only) and passes it through `getProductPage(..., undefined, client)` and
  `getStoreCategoryOptions(client)`. It never forwards cookies, `Authorization`, incoming
  `x-tenant-id`, or arbitrary request headers, and it never mutates `apiClient`. Authenticated
  cart/order/payment calls keep using the shared client.
- `/products` filter state is URL-backed (`search`, `categoryId`, `minPrice`, `maxPrice`, `inStock`,
  `sortBy`, `sortOrder`, `page`) and parsed/validated by the pure `src/lib/product-filters.ts`.
  `CatalogGrid` is presentation-only; totals and pages always come from the API envelope with a
  fixed `limit=12`. Invalid/repeated parameters suppress the product request and show editable
  errors; they are never silently dropped. Category options come from the public
  `GET /store/categories`; a failure degrades only that control.
- Product filters use one left `Sheet` at every viewport width, opened by a fixed lower-left
  **Filters** button; there is no separate desktop sidebar. Price is one two-handle Base UI slider
  built on `src/components/ui/slider.tsx`: the display ceiling comes from a separate bounded
  `GET /products?page=1&limit=1&sortBy=price&sortOrder=desc` lookup (not the visible 12 items),
  unset bounds stay unset, and handles may meet but not cross. Availability is the
  `src/components/ui/switch.tsx` "In stock only" control: ON sends `inStock=true`, OFF omits it;
  legacy `inStock=false` links keep out-of-stock results behind an explicit notice and reset.
  Dragging/toggling never requests; draft edits commit on **Apply filters**. `sortBy` is case-sensitive
  (`createdAt`, not lowercased).
- Applied filter tags (`src/components/products/ActiveFilterChips.tsx`) render first in the product
  results section, below the page header and above results/errors on every width. They are outside
  the `Sheet`. `src/components/products/filter-navigation.tsx` wraps the catalog grid with one
  `FilterNavigationProvider`: Apply, tag removal, Clear all, and category/price retries share the
  pending guard. Its push uses `useTenantRouter`, preserving apex `?tenant=` navigation; removing a
  tag preserves other committed filters and resets page to 1.

## Email OTP

- `src/api/otpApi.ts` wraps the tenant-scoped API routes: `requestOtp(email, purpose)` →
  `POST /auth/email-otp/request`, `verifyEmailOtp(email, code)` → `POST /auth/email-otp/verify`
  (`EMAIL_VERIFICATION`), and `confirmPasswordReset(email, code, newPassword)` →
  `POST /auth/password-reset/confirm`. `x-tenant-slug` is attached by `apiClient`; the request
  response includes the configured `resendCooldownSeconds` on every generic anti-enumeration path.
- The code is entered with the shadcn/`input-otp` component (`src/components/ui/input-otp.tsx`,
  `input-otp` dependency); it has one slot per digit (6).
- Flows: `POST /auth/register` auto-sends a verification OTP, so `/register` routes to
  `/verify-email` without putting the email in the URL. `src/lib/auth/verification-context.ts`
  stores the pending email, tenant slug, and absolute resend deadline per tab in `sessionStorage`;
  the verification page prefers the NextAuth session email, resumes the API-driven countdown after
  reload, and clears the context after verification. `/forgot-password` still requests a
  `PASSWORD_RESET` code and routes to `/reset-password?email=…`, which confirms it. All three pages
  are public in `src/proxy.ts`. Request endpoints always return 200 (anti-enumeration).
- `/login` uses `signIn("credentials", { redirect: false })`. On `EMAIL_NOT_VERIFIED` or a
  successful sign-in with `session.user.verified === false`, the form saves the verification
  context and navigates directly to `/verify-email` instead of the callback. Verification success
  returns the shopper to `/login`.

## Cart, checkout, payments, orders

- Cart: `GET/POST/PATCH/DELETE` on `/cart` and `/cart/items[/:productId]`. `UpdateCartItem` and
  `ClearCart` exist but are not wired to the UI.
- Checkout (`src/components/cart/PlaceOrder.tsx`): pick or create an address
  (`GET/POST /addresses`), then `POST /orders { addressId }`, then Stripe.
- Payments (`src/api/paymentsApi.ts`, `StripePaymentStep.tsx`): `POST /payments/stripe { orderId }`
  returns a `clientSecret`. `stripe.confirmPayment` uses `redirect: "if_required"`; build the
  return URL for `/orders?payment=return` with `withTenantParam` so it keeps the tenant. When the
  publishable key is missing, `stripePromise` is null and the UI shows "Payments are not configured".
- Orders: `GET /orders`, `GET /orders/:id`, `PATCH /orders/:id/cancel` (owner may cancel `PENDING`
  or `CONFIRMED`), `PATCH /orders/:id/return` (only `DELIVERED`). `OrderPaymentWatcher.tsx` polls
  pending orders after `?payment=return`. A paid cancellation may return
  `paymentStatus = REFUND_PENDING`; the order card hides Cancel and reports that Stripe confirmation is pending
  instead of claiming the order is already cancelled.
- Order rows (`src/components/cart/orderItem.tsx`) navigate to `/products/<id>` with
  `useTenantRouter` only when the item still has a `productId`.

## UI and styling

- Components: shadcn/ui in `src/components/ui/*`. `components.json` uses style `base-rhea`,
  base color `mist`, icon library `remixicon`, RSC true. Primitives import from `@base-ui/react/*`
  (**not** Radix); Base UI's `render={<Button/>}` trigger pattern is used in dialogs.
- Tailwind v4 is CSS-first (`src/app/globals.css` with `@import "tailwindcss"` and `@theme inline`
  tokens); there is no `tailwind.config.*`. `cn()` is `twMerge(clsx(...))` in `src/lib/utils.ts`.
- Use semantic colors such as `bg-background` and `text-foreground` for tenant UI so both themes
  work. `/login`, `/register`, and `/forgot-password` share `src/components/auth/TenantAuthShell.tsx`;
  keep form links and redirects tenant-aware.

## Environment

Referenced in code: `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `NEXT_PUBLIC_BACKEND_URL`,
`NEXT_PUBLIC_APP_ROOT_DOMAIN` (host classification; defaults to `localhost`, must be the real apex
in production), `NEXT_PUBLIC_ALLOW_SUBDOMAIN` (build-time tenant-resolution mode; unset/`true` =
subdomain, literal `false` = apex `?tenant=<slug>`), `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, and
`NEXT_STANDALONE` (build-time). Declared in `.env.example` but **unused in code**: `R2_PUBLIC_URL`.

`next.config.ts` hardcodes `images.remotePatterns` for `images.unsplash.com`, `cdn.pixabay.com`, and
an `r2.dev` host. New hosts for Next-optimized images need a matching pattern. Hero backgrounds
are already optimized WebPs and use `next/image` with `unoptimized`, so their R2 or custom CDN
URLs are loaded directly without an additional pattern.

`output: "standalone"` is enabled only when `NEXT_STANDALONE=1`; local `next build` skips it because
tracing the pnpm store creates symlinks Windows dev machines reject. Never set `NEXT_STANDALONE=1`
for a local Windows build.

## Pitfalls

- Do not add `src/middleware.ts`; Next 16 uses `src/proxy.ts` here.
- `VITE_*` does not apply here; this app reads `NEXT_PUBLIC_*` and is rebuilt when those change.
- `src/api/handleError.ts` is pure (`ApiError`, `isApiError`, `toApiError`) and safe to import from
  Server Components. The client toast wrapper lives in `src/api/toastError.ts` and must only be
  imported from Client Components.
- There is no slug-based product route and no ISR-cached catalog; do not reintroduce those
  assumptions from older docs.
- In `?tenant=` mode only the product-detail canonical (`products/[productId]`) includes the tenant
  parameter; the storefront home and product list have no per-tenant canonical, so indexable URLs
  there are not tenant-distinct. Extend `generateMetadata` if that SEO treatment is needed.
- Use `.env.example` for names and placeholders. `.gitignore` covers `.env*.local`; do not print
  or commit local values. `NEXTAUTH_SECRET` stays server-side. `NEXT_PUBLIC_*` values are visible
  to the browser: use only Stripe's publishable key here, never a Stripe secret or webhook secret.
