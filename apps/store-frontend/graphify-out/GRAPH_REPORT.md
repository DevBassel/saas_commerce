# Graph Report - tenant_store  (2026-11-28)

## Corpus Check
- Corpus is ~36,937 words - fits in a single context window. You may not need a graph.

## Summary
- 737 nodes · 2280 edges · 31 communities (20 shown, 11 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 14 edges (avg confidence: 0.89)
- Token cost (image extraction): 2,051 uncached input, 5,927 output; separately, 43,732 cache-write and 146,054 cache-read input tokens (191,837 total input). Code extraction used no model tokens.

## Graph Freshness
- Built from commit: `99895445`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Incremental Audit
- Scanned 135 supported files; re-extracted 25 code files and 1 complete image. No files were deleted or flagged as sensitive.
- Compared with the previous graph: 45 new nodes, 226 new edges, 2 nodes removed, 92 edges removed.
- Evidence in the exported graph: 2,266 EXTRACTED, 14 INFERRED, 0 AMBIGUOUS edges.
- Graph health warning: 805 raw relationships in the change set became 644 distinct endpoint pairs. The undirected graph collapsed 161 records (154 exact duplicates); one exported edge can represent multiple source locations.
- Final graph: 0 dangling-endpoint edges, 0 missing-endpoint edges, 0 self-loops.
- `graphify-out/` is in the Git working tree. The HTML, JSON, and Markdown outputs are already tracked and will appear as changes in `git status`.

## Community Hubs (Navigation)
- Catalog Filtering Interface
- Cart Orders and Payments
- Authentication Forms and Navigation
- Tenant Routing and Sessions
- Catalog Pages and Homepage
- Shared Navigation and Controls
- Storefront Architecture and Flows
- Subscription Plans and Pricing
- Shadcn Component Configuration
- Homepage Hero and Carousels
- Runtime Dependencies
- Development Dependencies
- TypeScript Compiler Settings
- ESLint and Next Configuration
- Route Error Boundaries
- Electronics Hero Artwork
- Route Loading States
- Package Scripts
- Verification TypeScript Configuration
- OTP and Component Libraries
- Document File Illustration
- Browser Window Illustration
- Vercel Brand Mark
- JWT Decoding Dependency
- React DOM Dependency
- Remix Icon Dependency
- PostCSS Configuration
- Globe Illustration
- Next.js Brand Mark
- Numeric Product Routing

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
- `CategoryCardData` --inherits--> `IStoreCategoryOption`  [EXTRACTED]
  src/components/home/ShopByCategorySection.tsx → src/api/categoriesApi.ts
- `SortFilterProps` --inherits--> `FilterControlProps`  [EXTRACTED]
  src/components/products/filters/SortFilter.tsx → src/components/products/filters/types.ts
- `PlatformLayout()` --calls--> `cn()`  [EXTRACTED]
  src/app/(platform)/layout.tsx → src/lib/utils.ts
- `API Client Layer` --semantically_similar_to--> `Isomorphic API Client`  [INFERRED] [semantically similar]
  README.md → AGENTS.md
- `Core Auth Options` --semantically_similar_to--> `NextAuth JWT Session`  [INFERRED] [semantically similar]
  memory.md → AGENTS.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Documented NextAuth Login Flow** — apps_tenant_store_memory_custom_login_screen, apps_tenant_store_memory_nextauth_route_handler, apps_tenant_store_memory_core_auth_options, apps_tenant_store_memory_nextauth_type_extension, apps_tenant_store_memory_client_session_wrapper [EXTRACTED 1.00]
- **Session Refresh and Retry Flow** — apps_tenant_store_agents_nextauth_jwt_session, apps_tenant_store_agents_refresh_token_rotation, apps_tenant_store_agents_failed_refresh_signout, apps_tenant_store_agents_isomorphic_api_client [EXTRACTED 1.00]
- **Tenant Resolution and Navigation Flow** — apps_tenant_store_agents_tenant_resolution, apps_tenant_store_agents_root_domain_host_classification, apps_tenant_store_agents_proxy_routing_and_auth_guard, apps_tenant_store_agents_trusted_tenant_signal, apps_tenant_store_agents_tenant_parameter_navigation, apps_tenant_store_agents_context_aware_not_found [EXTRACTED 1.00]
- **Right-side product grouping: smartwatch in front of headphones and phone, green ring behind all three** — apps_tenant_store_public_assets_langing_hero_section_bg_rectangular_smartwatch, apps_tenant_store_public_assets_langing_hero_section_bg_black_over_ear_headphones, apps_tenant_store_public_assets_langing_hero_section_bg_triple_camera_smartphone, apps_tenant_store_public_assets_langing_hero_section_bg_neon_green_ring [EXTRACTED 1.00]

## Communities (31 total, 11 thin omitted)

### Community 0 - "Catalog Filtering Interface"
Cohesion: 0.05
Nodes (91): IStoreCategoryOption, CategoryOutcome, ProductOutcome, ProductsPage(), ActiveFilterChips(), ActiveFilterChipsProps, buildChips(), FilterChip (+83 more)

### Community 1 - "Cart Orders and Payments"
Cohesion: 0.07
Nodes (69): axios, sonner, createAddress(), getAddresses(), IAddress, ICreateAddress, apiClient, AddToCart() (+61 more)

### Community 2 - "Authentication Forms and Navigation"
Cohesion: 0.08
Nodes (59): lucide-react, next, react, registerRequest(), confirmPasswordReset(), ConfirmPasswordResetResponse, OtpPurpose, requestOtp() (+51 more)

### Community 3 - "Tenant Routing and Sessions"
Cohesion: 0.06
Nodes (58): next-auth, ApiErrorBody, getClientSession(), redirectToVerifyEmail(), requestNewAccessToken(), RetryableConfig, IRegister, RegisterResponse (+50 more)

### Community 4 - "Catalog Pages and Homepage"
Cohesion: 0.06
Nodes (52): next-themes, getStoreCategoryOptions(), ApiError, isApiError(), toApiError(), getProductById(), getProductPage(), ICategory (+44 more)

### Community 5 - "Shared Navigation and Controls"
Cohesion: 0.09
Nodes (37): @base-ui/react@^1.5.0, @base-ui/react, logout(), guestItems, NavBar(), NavItem, userItems, CategoryFilter() (+29 more)

### Community 6 - "Storefront Architecture and Flows"
Cohesion: 0.05
Nodes (42): Base UI and shadcn Design System, Checkout and Payment Flow, Context-Aware Not Found Handling, Draft-Commit Product Filter UI, Dual Root Layouts, Email OTP Flow, Isomorphic API Client, NextAuth JWT Session (+34 more)

### Community 7 - "Subscription Plans and Pricing"
Cohesion: 0.14
Nodes (25): getPublicPlans(), IPlanFeature, IPlanLimit, ISubscriptionPlan, PublicPlansResult, highlights, metadata, PlatformHomePage() (+17 more)

### Community 8 - "Shadcn Component Configuration"
Cohesion: 0.09
Nodes (22): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+14 more)

### Community 9 - "Homepage Hero and Carousels"
Cohesion: 0.19
Nodes (20): getProducts(), HeroSection(), HeroSectionProps, HeroSlide, HeroSlideButton, heroSlides, ProductsSlider(), Carousel() (+12 more)

### Community 10 - "Runtime Dependencies"
Cohesion: 0.09
Nodes (22): dependencies, axios@^1.17.0, class-variance-authority@^0.7.1, clsx@^2.1.1, embla-carousel-react@^8.6.0, lucide-react@^1.17.0, next@16.2.7, next-auth@^4.24.14 (+14 more)

### Community 11 - "Development Dependencies"
Cohesion: 0.15
Nodes (18): devDependencies, babel-plugin-react-compiler@1.0.0, tailwindcss@^4, @tailwindcss/postcss@^4, @types/node@^20, @types/react@^19, @types/react-dom@^19, typescript@^5 (+10 more)

### Community 12 - "TypeScript Compiler Settings"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 13 - "ESLint and Next Configuration"
Cohesion: 0.17
Nodes (8): eslintConfig, tsconfigRootDir, nextConfig, remotePatterns, eslint@^9, eslint-config-next@16.2.7, eslint, eslint-config-next

### Community 15 - "Electronics Hero Artwork"
Cohesion: 0.29
Nodes (6): Black over-ear headphones, Electronics hero background, Neon green ring, Rectangular smartwatch, Rock ledges, floating stones and green mist, Triple-camera smartphone

### Community 17 - "Package Scripts"
Cohesion: 0.33
Nodes (6): scripts, build, dev, lint, start, typecheck

### Community 18 - "Verification TypeScript Configuration"
Cohesion: 0.33
Nodes (5): ./tsconfig.json, compilerOptions, incremental, extends, include

### Community 19 - "OTP and Component Libraries"
Cohesion: 0.33
Nodes (4): input-otp@^1.5.0, shadcn@^4.10.0, input-otp, shadcn

### Community 20 - "Document File Illustration"
Cohesion: 0.50
Nodes (4): Document Content Lines, Document File Icon, Document Outline, Folded Document Corner

### Community 21 - "Browser Window Illustration"
Cohesion: 0.67
Nodes (3): Three Circular Window Controls, Rectangular Window Frame, Window Icon

## Knowledge Gaps
- **34 isolated node(s):** `./tsconfig.json`, `Document Content Lines`, `Document Outline`, `Folded Document Corner`, `Three Circular Window Controls` (+29 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 203 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `Shared Navigation and Controls` to `Catalog Filtering Interface`, `Cart Orders and Payments`, `Authentication Forms and Navigation`, `Tenant Routing and Sessions`, `Catalog Pages and Homepage`, `Subscription Plans and Pricing`, `Homepage Hero and Carousels`?**
  _High betweenness centrality (0.104) - this node is a cross-community bridge._
- **What connects `./tsconfig.json`, `Document Content Lines`, `Document Outline` to the rest of the system?**
  _34 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Catalog Filtering Interface` be split into smaller, more focused modules?**
  _Cohesion score 0.05215766224940537 - nodes in this community are weakly interconnected._
- **Why does `next` connect `Authentication Forms and Navigation` to `Catalog Filtering Interface`, `Cart Orders and Payments`, `Tenant Routing and Sessions`, `Catalog Pages and Homepage`, `Shared Navigation and Controls`, `Subscription Plans and Pricing`, `Homepage Hero and Carousels`, `Runtime Dependencies`, `Development Dependencies`, `ESLint and Next Configuration`?**
  _High betweenness centrality (0.091) - this node is a cross-community bridge._
- **Should `Cart Orders and Payments` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `Authentication Forms and Navigation` to `Catalog Filtering Interface`, `Cart Orders and Payments`, `Tenant Routing and Sessions`, `Catalog Pages and Homepage`, `Shared Navigation and Controls`, `Subscription Plans and Pricing`, `Homepage Hero and Carousels`, `Runtime Dependencies`, `Development Dependencies`, `Route Error Boundaries`, `Route Loading States`?**
  _High betweenness centrality (0.073) - this node is a cross-community bridge._
- **Should `Authentication Forms and Navigation` be split into smaller, more focused modules?**
  _Cohesion score 0.08257419923596826 - nodes in this community are weakly interconnected._