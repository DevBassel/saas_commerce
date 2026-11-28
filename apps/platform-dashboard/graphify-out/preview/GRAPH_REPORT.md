# Graph Preview - platform-dashboard  (2026-11-28)

## Corpus Check
- Corpus is ~38,162 words - fits in a single context window. You may not need a graph.

## Summary
- 1074 nodes · 3398 edges · 60 communities (39 shown, 21 thin omitted)
- Evidence: 3,374 EXTRACTED (99.29%), 23 INFERRED (0.68%, average confidence 0.88), and 1 AMBIGUOUS (0.03%).
- Extraction token cost: not reported by the host agent. The extraction's zero input/output counts are placeholders, not measured usage.

## Incremental Preview
- 165 supported files; 3 new or changed: `package.json`, `AGENTS.md`, `README.MD`. 0 deleted.
- Previous graph: 1029 nodes, 3323 edges. Current graph: 1074 nodes, 3398 edges.
- The in-place update was refused because 38 saved document IDs still use the old app name. This side-by-side preview uses the new extraction; the published graph and manifest were not replaced.
- Both documents were read in full: `AGENTS.md` (155/155 lines) and `README.MD` (49/49 lines). All nodes and relationships attributed to unchanged files were retained.
- Graph integrity: every edge has two existing endpoints. No self-loops or collapsed edges were found in the merged graph.
- Retrieval benchmark (five sample questions): about 1,915 tokens per query versus 50,882 for the full corpus, a 26.6:1 reduction. This estimates retrieval size, not extraction cost.
- Open `graph.html` locally; its renderer loads `vis-network` 9.1.6 from the unpkg CDN. To query the preview from `apps/platform-dashboard`, use `graphify query "Embedded platform dashboard build" --graph graphify-out/preview/graph.json`. Without `--graph`, the CLI queries the published graph.
- `graphify-out/preview/` is in the Git working tree and is not ignored. Its three new artifacts appear as untracked files until the team chooses to share or ignore them.

## Community Hubs (Navigation)
- Refine CRUD Views
- Subscription Plans and Usage
- Dashboard and Tenant Details
- Payment Operations and History
- Filtering Dialog Components
- Advanced Interaction Components
- Platform API and Sessions
- Core Runtime Dependencies
- Administrative Data Tables
- Header Theme Controls
- Responsive Sidebar Components
- Development Toolchain Dependencies
- Package Metadata and Dependencies
- Dashboard Layout Navigation
- Application Routes and Resources
- Application TypeScript Configuration
- Shadcn Component Configuration
- Node TypeScript Configuration
- Action Dialogs and Authentication
- Context Menu Components
- Toggle Control Components
- App Shell and Bundling
- Sidebar Sheet Components
- Dashboard Setup and Documentation
- Header and Sidebar Layout
- User Identity Display
- Chart Visualization Components
- Drawer Overlay Components
- Embedded and Standalone Builds
- Application Bootstrap Strategy
- Vite Build Configuration
- Pagination Controls
- Turborepo Build Configuration
- Admin Routes and Resources
- Toast Notification System
- Package Command Scripts
- Platform Authentication Provider
- Dashboard Development Checks
- Radix Avatar Primitive
- Aspect Ratio Component
- Hover Card Components
- Browser Target Configuration
- Radix Context Menu
- Dayjs Date Library
- Embla Carousel Library
- Radix Navigation Menu
- Radix Switch Primitive
- Refine Development Tools
- Radix Hover Card
- Refine Form Adapter
- Radix Progress Primitive
- Radix Scroll Area
- Calendar Picker Library
- Resizable Panels Library
- Recharts Visualization Library
- Refine Command Palette
- Refine REST Adapter
- Tailwind Class Merging
- Drawer Primitive Library

## God Nodes (most connected - your core abstractions)
1. `cn()` - 348 edges
2. `react` - 85 edges
3. `Button()` - 75 edges
4. `lucide-react` - 56 edges
5. `@refinedev/core` - 45 edges
6. `Separator()` - 42 edges
7. `Card()` - 41 edges
8. `CardContent()` - 41 edges
9. `CardHeader()` - 40 edges
10. `CardTitle()` - 40 edges

## Surprising Connections (you probably didn't know these)
- **AMBIGUOUS:** `README.MD` lists `pnpm start`; `AGENTS.md` documents `refine start` for a standalone build. `package.json` declares `refine` but no `start` script, so the graph does not treat the commands as interchangeable.
- **EXTRACTED:** `BreadcrumbEllipsis()` and `BreadcrumbLink()` in `src/components/ui/breadcrumb.tsx`, `Carousel()` in `src/components/ui/carousel.tsx`, and `SelectLabel()` in `src/components/ui/select.tsx` all call `cn()` in `src/lib/utils.ts`.

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Session recovery across route checks and HTTP retries** — apps_platform_dashboard_agents_authprovider_check, apps_platform_dashboard_agents_response_interceptor, apps_platform_dashboard_agents_refreshsession, apps_platform_dashboard_agents_tokenstorage [INFERRED 0.95]
- **Embedded delivery: Vite asset base, API image, router and login redirects agree on /platform** — apps_platform_dashboard_agents_embedded_build, apps_platform_dashboard_agents_apps_api_static, apps_platform_dashboard_agents_apps_api_dockerfile, apps_platform_dashboard_agents_import_meta_env_base_url, apps_platform_dashboard_agents_browserrouter, apps_platform_dashboard_agents_unauthenticatedredirect [EXTRACTED 1.00]
- **Production initial load: static shell and landing page, deferred routes, guarded devtools and selective vendor chunks** — apps_platform_dashboard_agents_layout, apps_platform_dashboard_agents_dashboard, apps_platform_dashboard_agents_react_lazy, apps_platform_dashboard_agents_refinedev_devtools, apps_platform_dashboard_agents_manualchunks [INFERRED 0.85]

## Communities (60 total, 21 thin omitted)

### Community 0 - "Refine CRUD Views"
Cohesion: 0.06
Nodes (54): lucide-react, react, @refinedev/core, CloneButton, CloneButtonProps, CreateButtonProps, EditButton, EditButtonProps (+46 more)

### Community 1 - "Subscription Plans and Usage"
Cohesion: 0.06
Nodes (67): @hookform/resolvers, ApiError, SUBSCRIPTION_PLANS_RESOURCE, subscriptionsApi, DataTablePagination(), DataTablePaginationProps, EditView(), planColumns (+59 more)

### Community 2 - "Dashboard and Tenant Details"
Cohesion: 0.09
Nodes (78): date-fns, @radix-ui/react-label, react-hook-form, BalanceValue(), StatusRow(), SignInFormValues, signInSchema, ForgotPasswordForm() (+70 more)

### Community 3 - "Payment Operations and History"
Cohesion: 0.09
Nodes (39): @radix-ui/react-tabs@^1.1.9, @radix-ui/react-tabs, PAYMENTS_RESOURCE, paymentsApi, Accordion(), AccordionContent(), AccordionItem(), AccordionTrigger() (+31 more)

### Community 4 - "Filtering Dialog Components"
Cohesion: 0.12
Nodes (33): DeleteButton, DeleteButtonProps, CRUD_OPERATOR_LABELS, DataTableFilterCombobox(), DataTableFilterComboboxProps, DataTableFilterDropdown(), DataTableFilterDropdownActions(), DataTableFilterDropdownActionsProps (+25 more)

### Community 5 - "Advanced Interaction Components"
Cohesion: 0.07
Nodes (38): Alert(), AlertDescription(), AlertTitle(), alertVariants, CardAction(), Checkbox(), InputOTP(), InputOTPGroup() (+30 more)

### Community 6 - "Platform API and Sessions"
Cohesion: 0.12
Nodes (7): apiClient (shared axios instance in src/api/client.ts), POST auth/refresh, POST auth/register-store (tenant creation), tenantsApi.registerStore, toApiError (normalizes axios errors and joins array messages), tokenStorage (localStorage in src/api/client.ts), REST Data Provider docs (https://refine.dev/docs/core/providers/data-provider/#overview)

### Community 7 - "Core Runtime Dependencies"
Cohesion: 0.05
Nodes (40): dependencies, axios@^1.20.0, date-fns@^4.1.0, @hookform/resolvers@^5.0.1, input-otp@^1.4.2, jwt-decode@^4.0.0, lucide-react@^0.487.0, @radix-ui/react-accordion@^1.2.8 (+32 more)

### Community 8 - "Administrative Data Tables"
Cohesion: 0.09
Nodes (37): @refinedev/react-table@^6.0.0, react-router, @refinedev/react-table, @tanstack/react-table, currencyRequestColumns, STATUS_VARIANT, paymentColumns, CreateButton (+29 more)

### Community 9 - "Header Theme Controls"
Cohesion: 0.15
Nodes (17): UserDropdown(), SidebarItemDropdown(), useTheme(), ThemeOption, themeOptions, ThemeSelect(), DropdownMenu(), DropdownMenuCheckboxItem() (+9 more)

### Community 10 - "Responsive Sidebar Components"
Cohesion: 0.11
Nodes (25): ErrorComponent(), SidebarFooter(), SidebarGroup(), SidebarGroupAction(), SidebarGroupContent(), SidebarGroupLabel(), SidebarInput(), SidebarMenu() (+17 more)

### Community 11 - "Development Toolchain Dependencies"
Cohesion: 0.08
Nodes (29): devDependencies, eslint@^9.25.0, @eslint/js@^9.25.0, eslint-plugin-react-hooks@^5.2.0, eslint-plugin-react-refresh@^0.4.19, globals@^16.0.0, tailwindcss@^4.1.4, @tailwindcss/postcss@^4.1.4 (+21 more)

### Community 12 - "Package Metadata and Dependencies"
Cohesion: 0.06
Nodes (30): clsx@^2.1.1, cmdk@^1.1.1, postcss@^8.5.3, @radix-ui/react-collapsible@^1.1.8, @radix-ui/react-dialog@^1.1.11, @radix-ui/react-dropdown-menu@^2.1.12, @radix-ui/react-popover@^1.1.11, @radix-ui/react-select@^2.2.2 (+22 more)

### Community 13 - "Dashboard Layout Navigation"
Cohesion: 0.20
Nodes (16): getDisplayName(), IconProps, ItemIcon(), MenuItemProps, SidebarButton(), SidebarButtonProps, SidebarItem(), SidebarItemCollapsible() (+8 more)

### Community 14 - "Application Routes and Resources"
Cohesion: 0.08
Nodes (27): App(), CurrencyRequestsList, Devtools(), Login, PaymentsList, PaymentsShow, SubscriptionPlanCreate, SubscriptionPlanEdit (+19 more)

### Community 15 - "Application TypeScript Configuration"
Cohesion: 0.10
Nodes (20): compilerOptions, allowImportingTsExtensions, baseUrl, jsx, lib, module, moduleDetection, moduleResolution (+12 more)

### Community 16 - "Shadcn Component Configuration"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 17 - "Node TypeScript Configuration"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, lib, module, moduleDetection, moduleResolution, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 18 - "Action Dialogs and Authentication"
Cohesion: 0.06
Nodes (60): authApi, PlatformLoginPayload, TokenPair, apiClient, AUTH_ENDPOINTS, extractMessage(), refreshSession(), RetriableRequestConfig (+52 more)

### Community 19 - "Context Menu Components"
Cohesion: 0.12
Nodes (9): ContextMenuCheckboxItem(), ContextMenuContent(), ContextMenuItem(), ContextMenuLabel(), ContextMenuRadioItem(), ContextMenuSeparator(), ContextMenuShortcut(), ContextMenuSubContent() (+1 more)

### Community 20 - "Toggle Control Components"
Cohesion: 0.21
Nodes (11): class-variance-authority@^0.7.1, @radix-ui/react-toggle@^1.1.6, @radix-ui/react-toggle-group@^1.1.7, class-variance-authority, @radix-ui/react-toggle, @radix-ui/react-toggle-group, ToggleGroup(), ToggleGroupContext (+3 more)

### Community 21 - "App Shell and Bundling"
Cohesion: 0.15
Nodes (10): Dashboard (authenticated / landing page), react-hook-form (Zod validation via @hookform/resolvers), Refine notification provider, sonner (toast library), src/App.tsx (BrowserRouter, ErrorBoundary, RefineKbarProvider, ThemeProvider, Devtools, Refine), src/index.tsx (index.html entry point), apps/store-dashboard (tenant-scoped console), ThemeProvider (persists to refine-ui-theme) (+2 more)

### Community 22 - "Sidebar Sheet Components"
Cohesion: 0.26
Nodes (9): Sheet(), SheetContent(), SheetDescription(), SheetFooter(), SheetHeader(), SheetOverlay(), SheetPortal(), SheetTitle() (+1 more)

### Community 23 - "Dashboard Setup and Documentation"
Cohesion: 0.17
Nodes (14): GET health, platform-dashboard (platform super admin console), recharts (available chart library), refine dev (Vite 6, strictPort 5173), shadcn/ui (Radix primitives, new-york, neutral), create refine-app (https://github.com/refinedev/refine/tree/master/packages/create-refine-app), MIT license, platform-dashboard README (+6 more)

### Community 24 - "Header and Sidebar Layout"
Cohesion: 0.32
Nodes (12): DesktopHeader(), Header(), MobileHeader(), Layout(), Sidebar(), SidebarHeader(), ThemeProvider(), ThemeToggle() (+4 more)

### Community 25 - "User Identity Display"
Cohesion: 0.35
Nodes (8): getInitials(), User, UserAvatar(), User, UserInfo(), Avatar(), AvatarFallback(), AvatarImage()

### Community 26 - "Chart Visualization Components"
Cohesion: 0.27
Nodes (10): ChartConfig, ChartContainer(), ChartContext, ChartContextProps, ChartLegendContent(), ChartStyle(), ChartTooltipContent(), getPayloadConfigFromPayload() (+2 more)

### Community 27 - "Drawer Overlay Components"
Cohesion: 0.22
Nodes (7): DrawerContent(), DrawerDescription(), DrawerFooter(), DrawerHeader(), DrawerOverlay(), DrawerPortal(), DrawerTitle()

### Community 28 - "Embedded and Standalone Builds"
Cohesion: 0.22
Nodes (8): apps/api/Dockerfile, apps/api/static (embedded assets served at /platform), BrowserRouter (React Router 7), refine start (standalone dist preview), apps/platform-dashboard/turbo.json, unauthenticatedRedirect (src/api/client.ts), pnpm build (production build), React Router provider docs (https://refine.dev/docs/core/providers/router-provider/)

### Community 29 - "Application Bootstrap Strategy"
Cohesion: 0.40
Nodes (5): JavaScript Runtime Requirement, Refine HTML Shell, Refine Page Metadata, Root Mount Point, src/index.tsx Entrypoint

### Community 30 - "Vite Build Configuration"
Cohesion: 0.22
Nodes (6): @tailwindcss/vite@^4.1.8, vite@^6.3.5, @vitejs/plugin-react@^4.4.1, @tailwindcss/vite, vite, @vitejs/plugin-react

### Community 31 - "Pagination Controls"
Cohesion: 0.28
Nodes (7): Pagination(), PaginationContent(), PaginationEllipsis(), PaginationLink(), PaginationLinkProps, PaginationNext(), PaginationPrevious()

### Community 32 - "Turborepo Build Configuration"
Cohesion: 0.25
Nodes (7): //, env, outputs, extends, $schema, tasks, build

### Community 33 - "Admin Routes and Resources"
Cohesion: 0.22
Nodes (10): Layout (SidebarProvider, Sidebar, SidebarInset, Header and main), platform/currency-requests (list, PATCH approve/reject), platform/payments (list, summary, detail, charges, payouts, payments-paused and payouts-paused), platform/subscription-plans (plan CRUD), platform/tenants (list, detail, PATCH toggle-active), platform/tenants/:id/subscription (get, usage, assign, update status), Vendored Refine UI kit (src/components/refine-ui), Refine resource registry (src/lib/Resources.tsx) (+2 more)

### Community 34 - "Toast Notification System"
Cohesion: 0.33
Nodes (4): next-themes@^0.4.6, sonner@^2.0.3, next-themes, sonner

### Community 35 - "Package Command Scripts"
Cohesion: 0.33
Nodes (6): scripts, build, dev, lint, refine, typecheck

### Community 36 - "Platform Authentication Provider"
Cohesion: 0.25
Nodes (8): authApi.loginPlatform, authProvider (src/providers/auth.ts), authProvider.check (access JWT validation), authProvider.getIdentity ({ id, name, roles }), authProvider.getPermissions (JWT role claim), authProvider.login, POST auth/login/platform, Custom Auth Provider docs (https://refine.dev/docs/core/providers/auth-provider/)

### Community 37 - "Dashboard Development Checks"
Cohesion: 0.40
Nodes (3): Platform dashboard AGENTS.md, Workspace AGENTS.md (../../AGENTS.md), tsconfig.json (strict, noUnusedParameters, noUnusedLocals: false)

### Community 41 - "Browser Target Configuration"
Cohesion: 0.67
Nodes (3): browserslist, development, production

## Ambiguous Edges - Review These
- `refine start (standalone dist preview)` → `pnpm start (README production-server command)`  [AMBIGUOUS]
  README.MD · relation: conceptually_related_to

## Knowledge Gaps
- **18 isolated node(s):** `//`, `Refine Page Metadata`, `Root Mount Point`, `src/index.tsx Entrypoint`, `JavaScript Runtime Requirement` (+13 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 229 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **21 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect shared UI components to 20 other communities, including payments and subscriptions?**
  _High betweenness centrality (0.323) - this node is a cross-community bridge._
- **What connects `//`, `Refine Page Metadata`, `Root Mount Point` to the rest of the system?**
  _18 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Refine CRUD Views` be split into smaller, more focused modules?**
  _Cohesion score 0.062456140350877196 - nodes in this community are weakly interconnected._
- **How does `react` connect `Refine CRUD Views` to 22 other communities, including tables, charts, and navigation?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._
- **Should `Subscription Plans and Usage` be split into smaller, more focused modules?**
  _Cohesion score 0.055651176133103844 - nodes in this community are weakly interconnected._
- **How does `@refinedev/core` connect CRUD views to routing, authentication, and user identity?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `refine start (standalone dist preview)` and `pnpm start (README production-server command)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
