# Graph Report - store-frontend  (2026-11-28)

## Corpus Check
- Corpus is ~37,035 words - fits in a single context window. You may not need a graph.

## Summary
- 786 nodes · 2364 edges · 37 communities (26 shown, 11 thin omitted)
- Extraction: 99.3% EXTRACTED · 0.5% INFERRED · 0.2% AMBIGUOUS · INFERRED: 12 edges (avg confidence: 0.89)
- Token cost (documents): 17,676 uncached input, 42,317 output; 174,569 cache-write and 643,820 cache-read input tokens. Package extraction used no model tokens.

## Graph Freshness
- Built from commit: `7505e70c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Incremental Audit
- Scanned 135 files: 126 code, 3 documents and 6 images. Re-extracted `package.json` and both changed documents: `AGENTS.md` (252 lines), `README.md` (407 lines). No deletions or sensitive-file skips.
- Compared with the previous graph: 49 new nodes, 114 new edges, 30 edges removed. 39 documented concepts retained their published identifiers after the app rename; all unchanged-source relationships were preserved.
- Edge evidence: 2,348 EXTRACTED, 12 INFERRED, 4 AMBIGUOUS.
- Changed extraction (224 raw relationships): no dangling or missing endpoints, self-loops, or collapsed edges. Merged graph: no dangling or missing endpoints, self-loops, or collapsed edges.
- Verification: the HTML and JSON contain the same nodes, labeled communities and relationships. A second scan found no new, changed or deleted files; both changed documents hit the extraction cache.
- Documentation disagreement: [README.md](../README.md#L219) describes a bare-host 404 and [lists a `/check-out` page](../README.md#L264). [AGENTS.md](../AGENTS.md#L31) documents an optional apex `?tenant=` mode and [explicitly rules out that page](../AGENTS.md#L94). An extracted README claim is evidence of what the README says, not independent proof of runtime behavior.
- `graphify-out/` is tracked in this Git working tree.

## Community Hubs (Navigation)
- Catalog Filtering Interface
- Authentication Forms and Navigation
- Cart Orders and Payments
- Shared Navigation and Controls
- Tenant Routing and Sessions
- Catalog Pages and Homepage
- Subscription Plans and Pricing
- Shadcn Component Configuration
- Runtime Dependencies
- Development Dependencies
- TypeScript Compiler Settings
- Session Guards and Refresh
- README Storefront Features
- Tenant Layouts and Navigation
- Authentication Architecture and Types
- ESLint and Next Configuration
- Applying Catalog Filters
- Storefront Tooling and Setup
- NextAuth Integration Notes
- Checkout and Order Lifecycle
- Electronics Hero Artwork
- Route Loading States
- Store Registration API
- Package Scripts
- Verification TypeScript Configuration
- Cart Interface and API
- Tenant Host Resolution
- Document File Illustration
- Browser Window Illustration
- Vercel Brand Mark
- CSS Variant Dependency
- Conditional CSS Classes
- Embla Carousel Dependency
- Stripe Browser SDK
- PostCSS Configuration
- Globe Illustration
- Next.js Brand Mark

## God Nodes (most connected - your core abstractions)
1. `cn()` - 105 edges
2. `Button()` - 58 edges
3. `react` - 43 edges
4. `next` - 37 edges
5. `lucide-react` - 36 edges
6. `useTenantRouter()` - 35 edges
7. `withTenantParam()` - 29 edges
8. `PlaceOrder()` - 26 edges
9. `VerifyEmailForm()` - 26 edges
10. `formatMoney()` - 25 edges

## Surprising Connections (you probably didn't know these)
- `Authentication Flow Diagram` --semantically_similar_to--> `Authentication Flow`  [INFERRED] [semantically similar]
  memory.md → README.md
- `Core Auth Options` --semantically_similar_to--> `NextAuth JWT Session`  [INFERRED] [semantically similar]
  memory.md → AGENTS.md
- `Subdomain-only storefront` --conceptually_related_to--> `resolveTenantSlug`  [AMBIGUOUS]
  README.md → AGENTS.md
- `Protected /check-out page` --conceptually_related_to--> `PlaceOrder`  [AMBIGUOUS]
  README.md → AGENTS.md
- `Remote Image Domains` --conceptually_related_to--> `Remote image patterns`  [AMBIGUOUS]
  README.md → AGENTS.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Right-side product grouping: smartwatch in front of headphones and phone, green ring behind all three** — apps_tenant_store_public_assets_langing_hero_section_bg_rectangular_smartwatch, apps_tenant_store_public_assets_langing_hero_section_bg_black_over_ear_headphones, apps_tenant_store_public_assets_langing_hero_section_bg_triple_camera_smartphone, apps_tenant_store_public_assets_langing_hero_section_bg_neon_green_ring [EXTRACTED 1.00]
- **Documented NextAuth Login Flow** — apps_tenant_store_memory_custom_login_screen, apps_tenant_store_memory_nextauth_route_handler, apps_tenant_store_memory_core_auth_options, apps_tenant_store_memory_nextauth_type_extension, apps_tenant_store_memory_client_session_wrapper [EXTRACTED 1.00]
- **Tenant context from host or apex query through the proxy to server requests and client links** — apps_tenant_store_agents_tenant_resolution, apps_tenant_store_agents_proxy_routing_and_auth_guard, apps_tenant_store_agents_trusted_tenant_signal, agents_tenant_root_layout, apps_tenant_store_agents_isomorphic_api_client, apps_tenant_store_agents_tenant_parameter_navigation [EXTRACTED 1.00]
- **Draft controls, applied chips and URL-backed results share one tenant-aware navigation guard** — apps_tenant_store_agents_draft_commit_filter_ui, apps_tenant_store_agents_url_backed_product_filters, agents_activefilterchips, agents_filternavigationprovider, agents_cataloggrid, apps_tenant_store_agents_tenant_parameter_navigation [EXTRACTED 1.00]
- **Checkout from address selection through order creation and Stripe confirmation to return-time polling** — apps_tenant_store_agents_checkout_and_payment_flow, agents_checkout_address, agents_post_orders, apps_tenant_store_agents_stripe_payments, apps_tenant_store_agents_tenant_parameter_navigation, agents_orderpaymentwatcher [EXTRACTED 1.00]

## Communities (37 total, 11 thin omitted)

### Community 0 - "Catalog Filtering Interface"
Cohesion: 0.06
Nodes (88): getStoreCategoryOptions(), IStoreCategoryOption, CategoryOutcome, ProductOutcome, ProductsPage(), ActiveFilterChips(), ActiveFilterChipsProps, buildChips() (+80 more)

### Community 1 - "Authentication Forms and Navigation"
Cohesion: 0.08
Nodes (64): lucide-react, next, react, registerRequest(), confirmPasswordReset(), ConfirmPasswordResetResponse, OtpPurpose, requestOtp() (+56 more)

### Community 2 - "Cart Orders and Payments"
Cohesion: 0.08
Nodes (60): sonner, createAddress(), getAddresses(), IAddress, ICreateAddress, apiClient, AddToCart(), GetUserCart() (+52 more)

### Community 3 - "Shared Navigation and Controls"
Cohesion: 0.05
Nodes (59): @base-ui/react@^1.5.0, @remixicon/react@^4.9.0, @base-ui/react, next-themes, @remixicon/react, metadata, navLinks, PlatformLayout() (+51 more)

### Community 4 - "Tenant Routing and Sessions"
Cohesion: 0.06
Nodes (55): next-auth, ApiErrorBody, getClientSession(), redirectToVerifyEmail(), requestNewAccessToken(), RetryableConfig, IRegister, logout() (+47 more)

### Community 5 - "Catalog Pages and Homepage"
Cohesion: 0.08
Nodes (54): ApiError, isApiError(), toApiError(), getProductById(), getProductPage(), getProducts(), ICategory, IProduct (+46 more)

### Community 6 - "Subscription Plans and Pricing"
Cohesion: 0.10
Nodes (26): getPublicPlans(), IPlanFeature, IPlanLimit, ISubscriptionPlan, PublicPlansResult, highlights, metadata, PlatformHomePage() (+18 more)

### Community 7 - "Shadcn Component Configuration"
Cohesion: 0.09
Nodes (22): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+14 more)

### Community 8 - "Runtime Dependencies"
Cohesion: 0.10
Nodes (21): dependencies, input-otp@^1.5.0, jwt-decode@^4.0.0, lucide-react@^1.17.0, next@16.2.7, next-auth@^4.24.14, next-themes@^0.4.6, react@19.2.4 (+13 more)

### Community 9 - "Development Dependencies"
Cohesion: 0.15
Nodes (18): devDependencies, babel-plugin-react-compiler@1.0.0, tailwindcss@^4, @tailwindcss/postcss@^4, @types/node@^20, @types/react@^19, @types/react-dom@^19, typescript@^5 (+10 more)

### Community 10 - "TypeScript Compiler Settings"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 11 - "Session Guards and Refresh"
Cohesion: 0.18
Nodes (4): shadcn/ui, apiClient, NextAuth v4, x-tenant-slug

### Community 12 - "README Storefront Features"
Cohesion: 0.15
Nodes (10): E-Commerce Store UI, Shopping experience, API README, Embla Carousel, Environment variables, Payment Dialog, Products Slider, Protected /check-out page (+2 more)

### Community 13 - "Tenant Layouts and Navigation"
Cohesion: 0.18
Nodes (5): orderItem, Platform subscription plans, tenant-store-theme, TenantAuthShell, Next.js 16 App Router

### Community 14 - "Authentication Architecture and Types"
Cohesion: 0.15
Nodes (8): NestJS Backend API, Tech Stack, Next.js App Router, JWT, next-auth, next-auth/jwt, Session, User

### Community 15 - "ESLint and Next Configuration"
Cohesion: 0.17
Nodes (8): eslintConfig, tsconfigRootDir, nextConfig, remotePatterns, eslint@^9, eslint-config-next@16.2.7, eslint, eslint-config-next

### Community 17 - "Storefront Tooling and Setup"
Cohesion: 0.22
Nodes (5): Workspace AGENTS.md, React 19, Tailwind v4, store-frontend, NEXT_STANDALONE

### Community 18 - "NextAuth Integration Notes"
Cohesion: 0.33
Nodes (9): Authentication Flow Diagram, Client Session Wrapper, Core Auth Options, Custom Login Screen, NextAuth Environment Configuration, Interactive Homepage Dashboard, NextAuth Integration, NextAuth Route Handler (+1 more)

### Community 19 - "Checkout and Order Lifecycle"
Cohesion: 0.29
Nodes (5): Checkout address, OrderPaymentWatcher, POST /orders, REFUND_PENDING, PlaceOrder

### Community 20 - "Electronics Hero Artwork"
Cohesion: 0.29
Nodes (6): Black over-ear headphones, Electronics hero background, Neon green ring, Rectangular smartwatch, Rock ledges, floating stones and green mist, Triple-camera smartphone

### Community 22 - "Store Registration API"
Cohesion: 0.33
Nodes (5): axios@^1.17.0, axios, IRegisterStore, IStoreCredentials, platformClient

### Community 23 - "Package Scripts"
Cohesion: 0.33
Nodes (6): scripts, build, dev, lint, start, typecheck

### Community 24 - "Verification TypeScript Configuration"
Cohesion: 0.33
Nodes (5): ./tsconfig.json, compilerOptions, incremental, extends, include

### Community 25 - "Cart Interface and API"
Cohesion: 0.67
Nodes (4): Cart API, UI Components, Add to Cart, Cart Item Card

### Community 27 - "Document File Illustration"
Cohesion: 0.50
Nodes (4): Document Content Lines, Document File Icon, Document Outline, Folded Document Corner

### Community 28 - "Browser Window Illustration"
Cohesion: 0.67
Nodes (3): Three Circular Window Controls, Rectangular Window Frame, Window Icon

## Ambiguous Edges - Review These
- `Subdomain-only storefront` → `resolveTenantSlug` [AMBIGUOUS 0.10]. [README.md, lines 216-221](../README.md#L216) · relation: conceptually_related_to
- `Cart Item Card` → `Cart API` [AMBIGUOUS 0.20]. [README.md, lines 369-373](../README.md#L369) · relation: references
- `Protected /check-out page` → `PlaceOrder` [AMBIGUOUS 0.10]. [README.md, lines 261-265](../README.md#L261) · relation: conceptually_related_to
- `Remote Image Domains` → `Remote image patterns` [AMBIGUOUS 0.20]. [README.md, lines 395-401](../README.md#L395) · relation: conceptually_related_to

## Knowledge Gaps
- **32 isolated node(s):** `./tsconfig.json`, `Black over-ear headphones`, `Neon green ring`, `Rectangular smartwatch`, `Rock ledges, floating stones and green mist` (+27 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 206 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `Authentication Forms and Navigation` to `Catalog Filtering Interface`, `Cart Orders and Payments`, `Shared Navigation and Controls`, `Tenant Routing and Sessions`, `Catalog Pages and Homepage`, `Subscription Plans and Pricing`, `Runtime Dependencies`, `Development Dependencies`, `ESLint and Next Configuration`?**
  _High betweenness centrality (0.147) - this node is a cross-community bridge._
- **What connects `./tsconfig.json`, `Black over-ear headphones`, `Neon green ring` to the rest of the system?**
  _32 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Catalog Filtering Interface` be split into smaller, more focused modules?**
  _Cohesion score 0.056064690026954175 - nodes in this community are weakly interconnected._
- **Why does `next-auth` connect `Tenant Routing and Sessions` to `Authentication Forms and Navigation`, `Cart Orders and Payments`, `Shared Navigation and Controls`, `Runtime Dependencies`, `Development Dependencies`, `Authentication Architecture and Types`?**
  _High betweenness centrality (0.140) - this node is a cross-community bridge._
- **Should `Authentication Forms and Navigation` be split into smaller, more focused modules?**
  _Cohesion score 0.07584269662921349 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `resolveTenantSlug` and `Subdomain-only storefront`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `Cart API` and `Cart Item Card`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._
