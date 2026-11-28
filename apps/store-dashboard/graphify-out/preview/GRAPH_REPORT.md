# Graph Report - store-dashboard  (2026-11-28)

## Corpus Check
- 204 files · ~94,354 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: .css 3, .ico 3, (none) 2)

## Summary
- 4436 nodes · 12704 edges · 137 communities (114 shown, 23 thin omitted)
- Extraction: 94% EXTRACTED, 6% INFERRED, less than 0.1% AMBIGUOUS (2 edges). Average confidence for the 823 inferred edges: 0.85.
- Token cost: host semantic input/output token counts were not reported. Structural extraction used no LLM; the semantic cost is unknown, not zero.

## Incremental Preview
- `package.json`, `AGENTS.md` (220/220 lines), and `README.MD` (71/71 lines) were re-extracted. No source files were deleted.
- Compared with the published graph: 92 nodes added, 38 retired; 122 edges added, 46 retired. No nodes from unchanged files were lost.
- This is a side-by-side preview. The main graph retains 38 document IDs under the former `store_owner_dashboard` name; its manifest is unchanged.
- Edge evidence: 11,879 EXTRACTED, 823 INFERRED, 2 AMBIGUOUS. The two ambiguous relationships document disagreements about staff access and refresh failure; they are not proof of runtime behavior.
- Graph health warning: 90 pre-existing self-loops (45 in each compiled bundle). The changed extraction added none. No dangling or missing endpoints, exact duplicates, or collapsed edge pairs were found in the merged extraction.
- Query benchmark (five questions): an estimated 1,624 tokens per graph query versus 125,805 tokens for the full corpus, a 77.5x reduction in context size. This is not a measure of extraction cost.
- `graphify-out/preview/` is in the Git working tree. The main graph is tracked; the preview is separate.

## Community Hubs (Navigation)
- dist-true Minified Main Bundle
- dist-false Minified Main Bundle
- dist-true Minified Runtime Functions
- dist-false Minified Runtime Functions
- dist-false Minified Bundle Functions
- dist-true Minified Bundle Functions
- dist-true Minified Bundle Functions
- Resource Tables and Row Actions
- dist-false Minified Bundle Functions
- dist-true Query Observer Internals
- Dashboard Layout and Navigation
- Forms and Email Verification
- Interactive Controls and Editors
- Detail Cards and Status Badges
- dist-false Minified Bundle Functions
- dist-true Minified Bundle Functions
- dist-true Minified Bundle Functions
- dist-false Query Client Internals
- dist-false Axios Data Structures
- dist-true Minified Bundle Functions
- dist-false Minified Bundle Helpers
- dist-true Minified Bundle Helpers
- dist-false Minified Runtime Helpers
- Subscription Settings and Usage
- dist-false Minified Bundle Functions
- dist-false Minified Bundle Functions
- dist-true Minified Bundle Functions
- Application Routing and Navigation
- dist-false Zod String Validation
- dist-true Minified Runtime Helpers
- dist-true Zod String Validation
- dist-false Minified Bundle Functions
- dist-true Minified Bundle Functions
- Table and Breadcrumb Styling
- dist-false Query Runtime Internals
- Catalog and User Form Validation
- dist-false Zod Schema Methods
- dist-true Zod Schema Methods
- dist-false Minified Bundle Functions
- dist-true Minified Bundle Functions
- dist-false Query Client Internals
- dist-false Zod Wrapper Schemas
- dist-false Zod Parser Types
- dist-true Zod Parser Types
- dist-true Minified Bundle Functions
- Coupon Forms and Validation
- Runtime Frontend Dependencies
- dist-false Minified Bundle Functions
- dist-false Minified Bundle Functions
- dist-true Query Client Internals
- dist-true Zod Collection Parsers
- dist-true Minified Bundle Functions
- Development Tooling Dependencies
- Tenant Resolution and Persistence
- dist-false Minified Bundle Functions
- dist-true Axios Data Structures
- dist-true Minified Bundle Functions
- Order Status and Permissions
- dist-false Minified Bundle Functions
- dist-false Zod Collection Parsers
- Package Metadata and Dependencies
- dist-false Minified Bundle Functions
- dist-true Minified Bundle Functions
- dist-true Zod Number Validation
- API Client and Endpoints
- dist-false Zod Number Validation
- Stripe Checkout and Activation
- dist-false Minified Bundle Functions
- dist-false Zod Object Schemas
- dist-false Minified Bundle Functions
- dist-true Minified Bundle Functions
- dist-true Zod Object Schemas
- dist-true Minified Bundle Functions
- TypeScript Application Configuration
- Shadcn Component Configuration
- dist-true Axios Request Internals
- dist-false Axios Request Internals
- dist-true Minified Parser Functions
- dist-true Axios Data Structures
- TypeScript Node Configuration
- Authentication and Session Refresh
- Data Provider Query Utilities
- dist-false Zod Numeric Bounds
- dist-true Zod Numeric Bounds
- Tenant Authentication and Tokens
- Apex Tenant Navigation
- Store Currency Settings
- dist-false Zod Parse Status
- dist-true Zod Parse Status
- Tenant API and Data Providers
- dist-false Minified Runtime Functions
- dist-true Zod Wrapper Schemas
- Email Verification Context
- Dashboard Framework and Forms
- dist-false Minified Bundle Helpers
- dist-false Minified Bundle Functions
- dist-true Minified Bundle Helpers
- dist-true Minified Bundle Functions
- dist-false Minified Bundle Helpers
- dist-false Zod Error Formatting
- dist-false Minified Bundle Helpers
- dist-false Zod Set Validation
- dist-true Minified Bundle Helpers
- dist-true Zod Error Formatting
- dist-true Minified Bundle Helpers
- Vite and Test Configuration
- dist-false Zod Enum Schemas
- dist-true Minified Main Bundle
- Package Scripts and Commands
- dist-true Zod Set Validation
- Subdomain Headers and Guards
- Dashboard Layout and Access
- dist-false Minified Bundle Helpers
- dist-true Minified Bundle Helpers
- Email Verification and Resends
- Tenant Navigation Sync Tests
- Dashboard Statistics API
- Subscription Cancellation and Refunds
- dist-false Compiled HTML Shell
- dist-true Compiled HTML Shell
- dist-false Minified Bundle Functions
- dist-true Minified Bundle Functions
- Application HTML Entry
- dist-false Minified Bundle Helpers
- dist-false Zod Parser Schema
- dist-true Zod Parser Schema
- JWT Decoding Dependency
- PostCSS Dependency
- Radix Avatar Dependency
- Radix Collapsible Dependency
- Radix Dropdown Dependency
- Radix Label Dependency
- Radix Popover Dependency
- Radix Select Dependency
- Radix Separator Dependency
- Refine Kbar Dependency

## God Nodes (most connected - your core abstractions)
- `q3()` has 316 edges in each compiled bundle. The other repeated bundle names are `t()` (133 each), `n()` (113 each), and `r()` (71 each).
- In application source, `cn()` (`src/lib/utils.ts`) has 220 edges and `Button()` (`src/components/ui/button.tsx`) has 74.

## Surprising Connections (you probably didn't know these)
- **AMBIGUOUS:** `README.MD:55-57` describes an owner-only dashboard; `AGENTS.md:94-95` says staff and owners share authenticated routes. The graph records the disagreement, not a verdict on access.
- **EXTRACTED:** `DropdownMenuCheckboxItem()`, `DropdownMenuLabel()`, `DropdownMenuRadioItem()`, and `DropdownMenuSeparator()` all call the same `cn()` styling helper.

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Apex tenant continuity across tab storage, navigation, request headers and JWT checks** — apps_store_dashboard_agents_apex_tenant_mode, apps_store_dashboard_agents_isvalidtenantslug, apps_store_dashboard_agents_tenant_slug, apps_store_dashboard_agents_tenantparamsync, apps_store_dashboard_agents_gettenantheaderslug, apps_store_dashboard_agents_getguardtenantslug [EXTRACTED 1.00]
- **Tenant email verification before session creation, with per-tab resend timing** — apps_store_dashboard_agents_authprovider_login, apps_store_dashboard_agents_email_verification_context, apps_store_dashboard_agents_requestotp, apps_store_dashboard_agents_verifyemailotp, apps_store_dashboard_agents_otp_field, apps_store_dashboard_agents_resendcooldownseconds [EXTRACTED 1.00]
- **Subscription upgrade: payment intent, client confirmation, webhook assignment and observed plan change** — apps_store_dashboard_agents_plancheckoutdialog, apps_store_dashboard_agents_subscriptionsapi_createpaymentintent, apps_store_dashboard_agents_subscriptionpayment, apps_store_dashboard_agents_stripe_confirmpayment, apps_store_dashboard_agents_payment_intent_succeeded, apps_store_dashboard_agents_stripe_return, apps_store_dashboard_agents_subscription_completion_polling [EXTRACTED 1.00]

## Communities (137 total, 23 thin omitted)

### Community 0 - "dist-true Minified Main Bundle"
Cohesion: 0.01
Nodes (137): _0(), _4(), after(), are(), aue(), az(), b_(), Bc() (+129 more)

### Community 1 - "dist-false Minified Main Bundle"
Cohesion: 0.01
Nodes (134): _0(), $3(), _4(), a6(), after(), are(), aue(), az() (+126 more)

### Community 2 - "dist-true Minified Runtime Functions"
Cohesion: 0.03
Nodes (144): _5(), Aa(), accessor(), s(), aD(), aS(), B3(), s() (+136 more)

### Community 3 - "dist-false Minified Runtime Functions"
Cohesion: 0.03
Nodes (131): a5(), accessor(), s(), aD(), m(), aq(), b8(), B9() (+123 more)

### Community 4 - "dist-false Minified Bundle Functions"
Cohesion: 0.05
Nodes (80): q3(), _A(), a3(), aA(), AC(), ap(), AU(), Az() (+72 more)

### Community 5 - "dist-true Minified Bundle Functions"
Cohesion: 0.05
Nodes (80): q3(), _A(), a3(), aA(), AC(), ap(), AU(), Az() (+72 more)

### Community 6 - "dist-true Minified Bundle Functions"
Cohesion: 0.04
Nodes (86): _7(), a7(), ag(), AH(), Ak(), b7(), C7(), Cl() (+78 more)

### Community 7 - "Resource Tables and Row Actions"
Cohesion: 0.07
Nodes (54): @refinedev/core, @refinedev/react-table, @tanstack/react-table, categoryColumns, CategoryRowActions(), couponColumns, CouponRowActions(), CurrencyCell() (+46 more)

### Community 8 - "dist-false Minified Bundle Functions"
Cohesion: 0.04
Nodes (81): _7(), a7(), ag(), Ak(), b7(), C7(), Cl(), Cn() (+73 more)

### Community 9 - "dist-true Query Observer Internals"
Cohesion: 0.04
Nodes (67): addObserver(), bindMethods(), cancel(), cancelQueries(), clearGcTimeout(), constructor(), createResult(), defaultQueryOptions() (+59 more)

### Community 10 - "Dashboard Layout and Navigation"
Cohesion: 0.06
Nodes (62): ErrorComponent(), DesktopHeader(), Header(), MobileHeader(), UserDropdown(), Layout(), getDisplayName(), ItemIcon() (+54 more)

### Community 11 - "Forms and Email Verification"
Cohesion: 0.11
Nodes (53): class-variance-authority, @radix-ui/react-slot, react-hook-form, @refinedev/react-hook-form, confirmPasswordReset(), ConfirmPasswordResetResponse, OtpPurpose, requestOtp() (+45 more)

### Community 12 - "Interactive Controls and Editors"
Cohesion: 0.09
Nodes (56): lucide-react, react, toApiError(), productsApi, OrderStatusActions(), CategorySelect(), ProductImagesManager(), ProductImagesManagerProps (+48 more)

### Community 13 - "Detail Cards and Status Badges"
Cohesion: 0.14
Nodes (47): StatCard(), StorageCard(), StorageRing(), OrderStatusBadge(), PaymentStatusBadge(), RefreshButton, RefreshButtonProps, ActiveBadge() (+39 more)

### Community 14 - "dist-false Minified Bundle Functions"
Cohesion: 0.08
Nodes (68): Z(), ad(), AE(), aR(), As(), Av(), ay(), bv() (+60 more)

### Community 15 - "dist-true Minified Bundle Functions"
Cohesion: 0.08
Nodes (68): Z(), ad(), AE(), aR(), As(), Av(), ay(), bv() (+60 more)

### Community 16 - "dist-true Minified Bundle Functions"
Cohesion: 0.04
Nodes (52): a6(), bJ(), Dj(), s(), gg(), Gj(), e(), t() (+44 more)

### Community 17 - "dist-false Query Client Internals"
Cohesion: 0.05
Nodes (51): addObserver(), bindMethods(), cancel(), clearGcTimeout(), constructor(), createResult(), destroy(), fetch() (+43 more)

### Community 18 - "dist-false Axios Data Structures"
Cohesion: 0.04
Nodes (52): bJ(), delete(), deleteAt(), Dj(), s(), get(), getSetCookie(), gg() (+44 more)

### Community 19 - "dist-true Minified Bundle Functions"
Cohesion: 0.04
Nodes (47): A1(), aee(), r(), t(), AJ(), m(), cee(), CJ() (+39 more)

### Community 20 - "dist-false Minified Bundle Helpers"
Cohesion: 0.07
Nodes (52): F3(), B(), F(), j(), k(), N(), P(), q() (+44 more)

### Community 21 - "dist-true Minified Bundle Helpers"
Cohesion: 0.07
Nodes (52): F3(), B(), F(), j(), k(), N(), P(), q() (+44 more)

### Community 22 - "dist-false Minified Runtime Helpers"
Cohesion: 0.06
Nodes (51): bN(), Br(), bW(), c1(), clearInterval(), clearTimeout(), EJ(), ez() (+43 more)

### Community 23 - "Subscription Settings and Usage"
Cohesion: 0.08
Nodes (44): inFlight, subscriptionsApi, Tabs(), TabsContent(), TabsList(), TabsTrigger(), stripePromise, BILLING_INTERVAL_LABELS (+36 more)

### Community 24 - "dist-false Minified Bundle Functions"
Cohesion: 0.07
Nodes (52): $1(), A4(), B1(), cne(), dne(), ds(), eM(), F1() (+44 more)

### Community 25 - "dist-false Minified Bundle Functions"
Cohesion: 0.05
Nodes (43): A1(), aee(), r(), t(), AJ(), bee(), cee(), CJ() (+35 more)

### Community 26 - "dist-true Minified Bundle Functions"
Cohesion: 0.07
Nodes (51): $1(), A4(), B1(), cne(), dne(), ds(), eM(), F1() (+43 more)

### Community 27 - "Application Routing and Navigation"
Cohesion: 0.08
Nodes (30): react-router, sonner, App(), Devtools(), ErrorBoundary, ErrorBoundaryProps, ErrorBoundaryState, Toaster() (+22 more)

### Community 29 - "dist-true Minified Runtime Helpers"
Cohesion: 0.07
Nodes (45): aq(), clearInterval(), clearTimeout(), EJ(), ez(), I4(), I9(), c() (+37 more)

### Community 31 - "dist-false Minified Bundle Functions"
Cohesion: 0.16
Nodes (45): bU(), cn(), Dy(), fR(), C(), dn(), dt(), ee() (+37 more)

### Community 32 - "dist-true Minified Bundle Functions"
Cohesion: 0.16
Nodes (45): bU(), cn(), Dy(), fR(), C(), dn(), dt(), ee() (+37 more)

### Community 33 - "Table and Breadcrumb Styling"
Cohesion: 0.11
Nodes (37): DataTable(), DataTableError(), DataTableNoData(), DataTableProps, getCommonStyles(), OTP_LENGTH, OtpField(), OtpFieldProps (+29 more)

### Community 34 - "dist-false Query Runtime Internals"
Cohesion: 0.05
Nodes (35): add(), build(), canRun(), clear(), FJ(), s(), Fq(), gs() (+27 more)

### Community 35 - "Catalog and User Form Validation"
Cohesion: 0.09
Nodes (27): @hookform/resolvers, zod, CategoryFormValues, categorySchema, valid, ProductFormValues, productSchema, valid (+19 more)

### Community 36 - "dist-false Zod Schema Methods"
Cohesion: 0.08
Nodes (4): At(), Qt(), RX, TS

### Community 37 - "dist-true Zod Schema Methods"
Cohesion: 0.08
Nodes (4): At(), Qt(), RX, TS

### Community 38 - "dist-false Minified Bundle Functions"
Cohesion: 0.12
Nodes (35): et(), _3(), at(), b3(), By(), dA(), Es(), Ev() (+27 more)

### Community 39 - "dist-true Minified Bundle Functions"
Cohesion: 0.12
Nodes (35): et(), _3(), at(), b3(), By(), dA(), Es(), Ev() (+27 more)

### Community 40 - "dist-false Query Client Internals"
Cohesion: 0.07
Nodes (31): cancelQueries(), defaultMutationOptions(), defaultQueryOptions(), ensureInfiniteQueryData(), ensureQueryData(), f4(), fetchInfiniteQuery(), fetchQuery() (+23 more)

### Community 41 - "dist-false Zod Wrapper Schemas"
Cohesion: 0.07
Nodes (28): aS(), Bc(), Bue(), ct(), Dl(), Dte(), f$(), FT() (+20 more)

### Community 42 - "dist-false Zod Parser Types"
Cohesion: 0.10
Nodes (12): bO(), EX(), He(), JN, i(), nX(), qN, RS (+4 more)

### Community 43 - "dist-true Zod Parser Types"
Cohesion: 0.10
Nodes (12): bO(), EX(), He(), JN, i(), nX(), qN, RS (+4 more)

### Community 44 - "dist-true Minified Bundle Functions"
Cohesion: 0.07
Nodes (29): bte(), da(), fee(), g4(), gte(), hee(), e(), HI() (+21 more)

### Community 45 - "Coupon Forms and Validation"
Cohesion: 0.13
Nodes (20): CouponDiscountCell(), CouponUsageCell(), CouponFormValues, couponSchema, validPercentage, COUPON_CODE_MESSAGE, COUPON_CODE_REGEX, DISCOUNT_TYPE_LABELS (+12 more)

### Community 46 - "Runtime Frontend Dependencies"
Cohesion: 0.06
Nodes (31): dependencies, axios@^1.20.0, class-variance-authority@^0.7.1, clsx@^2.1.1, @hookform/resolvers@^5.0.1, lucide-react@^0.487.0, @radix-ui/react-slot@^1.2.0, @radix-ui/react-tooltip@^1.2.4 (+23 more)

### Community 47 - "dist-false Minified Bundle Functions"
Cohesion: 0.08
Nodes (29): _5(), Aa(), AH(), b5(), c5(), E(), f5(), g5() (+21 more)

### Community 48 - "dist-false Minified Bundle Functions"
Cohesion: 0.12
Nodes (21): GM(), an(), be(), Ce(), de(), _e(), Ee(), Fe() (+13 more)

### Community 49 - "dist-true Query Client Internals"
Cohesion: 0.08
Nodes (23): defaultMutationOptions(), find(), findAll(), FJ(), getAll(), getMutationDefaults(), getQueryDefaults(), gO() (+15 more)

### Community 50 - "dist-true Zod Collection Parsers"
Cohesion: 0.07
Nodes (7): kI(), MI(), Mm, Pm, Tl, x1, yN()

### Community 51 - "dist-true Minified Bundle Functions"
Cohesion: 0.12
Nodes (21): GM(), an(), be(), Ce(), de(), _e(), Ee(), Fe() (+13 more)

### Community 52 - "Development Tooling Dependencies"
Cohesion: 0.08
Nodes (28): devDependencies, eslint@^9.25.0, @eslint/js@^9.25.0, eslint-plugin-react-hooks@^5.2.0, eslint-plugin-react-refresh@^0.4.19, globals@^16.0.0, jsdom@^30.0.1, tailwindcss@^4.1.4 (+20 more)

### Community 53 - "Tenant Resolution and Persistence"
Cohesion: 0.18
Nodes (25): unauthenticatedRedirect(), allowSubdomain(), ensureTenantParamInUrl(), getAppRootDomain(), getCurrentTenantSlug(), getGuardTenantSlug(), getPersistedTenantSlug(), getTenantHeaderSlug() (+17 more)

### Community 54 - "dist-false Minified Bundle Functions"
Cohesion: 0.13
Nodes (27): bd(), o(), BE(), bh(), Bn(), gE(), iA(), In() (+19 more)

### Community 55 - "dist-true Axios Data Structures"
Cohesion: 0.08
Nodes (26): a5(), add(), build(), bV(), c6(), canRun(), cD(), s() (+18 more)

### Community 56 - "dist-true Minified Bundle Functions"
Cohesion: 0.13
Nodes (27): bd(), o(), BE(), bh(), Bn(), gE(), iA(), In() (+19 more)

### Community 57 - "Order Status and Permissions"
Cohesion: 0.13
Nodes (22): ordersApi, BadgeVariant, ORDER_STATUS_VARIANTS, PAYMENT_STATUS_VARIANTS, canCancelOrder(), canManageOrders(), isTerminalStatus(), MANAGER_CANCELLABLE_STATUSES (+14 more)

### Community 58 - "dist-false Minified Bundle Functions"
Cohesion: 0.09
Nodes (24): bte(), da(), g4(), gte(), HI(), ho(), hte(), Ic() (+16 more)

### Community 59 - "dist-false Zod Collection Parsers"
Cohesion: 0.08
Nodes (6): MI(), Mm, Pm, Tl, x1, yN()

### Community 60 - "Package Metadata and Dependencies"
Cohesion: 0.08
Nodes (23): browserslist, development, production, input-otp@^1.5.0, @radix-ui/react-dialog@^1.1.11, @radix-ui/react-switch@^1.2.2, @radix-ui/react-tabs@^1.1.9, react-dom@19.1.0 (+15 more)

### Community 61 - "dist-false Minified Bundle Functions"
Cohesion: 0.20
Nodes (23): br(), Bs(), cd(), Dd(), Ds(), Ed(), ep(), fn() (+15 more)

### Community 62 - "dist-true Minified Bundle Functions"
Cohesion: 0.20
Nodes (23): br(), Bs(), cd(), Dd(), Ds(), Ed(), ep(), fn() (+15 more)

### Community 63 - "dist-true Zod Number Validation"
Cohesion: 0.15
Nodes (4): Gk(), Kf(), Pc(), us()

### Community 64 - "API Client and Endpoints"
Cohesion: 0.13
Nodes (14): axios, apiClient, ApiError, AUTH_ENDPOINTS, extractCode(), extractMessage(), refreshSession(), RetriableRequestConfig (+6 more)

### Community 66 - "Stripe Checkout and Activation"
Cohesion: 0.13
Nodes (17): CreateStripePayment (storefront counterpart), Current-plan card, GET subscription, GET subscription/plans, GET subscription/usage, payment_intent.succeeded webhook, PlanCheckoutDialog, POST payments/stripe/subscription (returns clientSecret) (+9 more)

### Community 67 - "dist-false Minified Bundle Functions"
Cohesion: 0.17
Nodes (19): pt(), Ah(), Ai(), cA(), cy(), Eu(), Fv(), GU() (+11 more)

### Community 69 - "dist-false Minified Bundle Functions"
Cohesion: 0.22
Nodes (18): de(), Di(), Dv(), fp(), i(), Ih(), Ii(), IU() (+10 more)

### Community 70 - "dist-true Minified Bundle Functions"
Cohesion: 0.17
Nodes (19): pt(), Ah(), Ai(), cA(), cy(), Eu(), Fv(), GU() (+11 more)

### Community 72 - "dist-true Minified Bundle Functions"
Cohesion: 0.22
Nodes (18): de(), Di(), Dv(), fp(), i(), Ih(), Ii(), IU() (+10 more)

### Community 73 - "TypeScript Application Configuration"
Cohesion: 0.11
Nodes (19): compilerOptions, allowImportingTsExtensions, baseUrl, jsx, lib, module, moduleDetection, moduleResolution (+11 more)

### Community 74 - "Shadcn Component Configuration"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 75 - "dist-true Axios Request Internals"
Cohesion: 0.14
Nodes (11): gI(), mc, Ol(), c(), d(), i(), l(), r() (+3 more)

### Community 76 - "dist-false Axios Request Internals"
Cohesion: 0.16
Nodes (17): cI(), dI(), getUri(), gI(), nI(), Ol(), c(), d() (+9 more)

### Community 77 - "dist-true Minified Parser Functions"
Cohesion: 0.17
Nodes (17): bN(), Br(), bW(), c1(), Ie(), JW(), mn(), N1() (+9 more)

### Community 78 - "dist-true Axios Data Structures"
Cohesion: 0.13
Nodes (17): delete(), deleteAt(), from(), get(), getSetCookie(), h4(), HT(), indexOf() (+9 more)

### Community 79 - "TypeScript Node Configuration"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, lib, module, moduleDetection, moduleResolution, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 80 - "Authentication and Session Refresh"
Cohesion: 0.17
Nodes (12): authProvider (src/providers/auth.ts), authProvider.check, POST auth/refresh ({ refresh_token } with x-tenant-slug), refreshSession (single-flight), subscriptions:manage (STORE_OWNER permission), tokenStorage (localStorage: tenant-access-token, tenant-email, tenant-refresh-token), Custom Auth Provider docs (https://refine.dev/docs/core/providers/auth-provider/), MIT License (+4 more)

### Community 81 - "Data Provider Query Utilities"
Cohesion: 0.22
Nodes (12): meta.detailPath, users getOne, applyFilters(), applyPagination(), applySorters(), buildListParams(), getFieldValue(), resolveDetailPath() (+4 more)

### Community 84 - "Tenant Authentication and Tokens"
Cohesion: 0.20
Nodes (12): authApi, RegisterUserPayload, RegisterUserResponse, TenantLoginPayload, TenantLoginResponse, TokenPair, authProvider, decodeJwt() (+4 more)

### Community 85 - "Apex Tenant Navigation"
Cohesion: 0.14
Nodes (10): src/App.tsx (React 19 app, entered via src/index.tsx), store-dashboard pnpm scripts: dev, build, typecheck, lint, start, test, @refinedev/devtools (REFINE_DEVTOOLS_PORT), tenant-slug (sessionStorage key), src/api/tenant.test.ts (tenant resolution tests), TenantParamSync, Vite 6 (development port 5174, strictPort), VITE_APP_ROOT_DOMAIN (default: localhost) (+2 more)

### Community 86 - "Store Currency Settings"
Cohesion: 0.25
Nodes (10): currencyApi, CURRENCIES, currencyLabel(), CurrencyOption, formatDate(), STATUS_VARIANT, CurrencyChangeRequest, CurrencyChangeRequestStatus (+2 more)

### Community 87 - "dist-false Zod Parse Status"
Cohesion: 0.17
Nodes (6): AL(), ca, CX(), SX(), wX(), xX()

### Community 88 - "dist-true Zod Parse Status"
Cohesion: 0.17
Nodes (6): AL(), ca, CX(), SX(), wX(), xX()

### Community 89 - "Tenant API and Data Providers"
Cohesion: 0.18
Nodes (11): apiClient (shared Axios instance, src/api/client.ts), ApiError (optional API error code), AUTH_ENDPOINTS, confirmPasswordReset(email, code, newPassword): POST auth/password-reset/confirm, DataProvider (src/providers/data.ts), getList ({ data, total } or a plain array), src/api/otp.api.ts (tenant-scoped OTP routes), toApiError (normalizes Axios errors and joins array messages) (+3 more)

### Community 90 - "dist-false Minified Runtime Functions"
Cohesion: 0.17
Nodes (8): B3(), s(), continue(), execute(), KM(), qm(), rB(), WM()

### Community 91 - "dist-true Zod Wrapper Schemas"
Cohesion: 0.18
Nodes (9): Bue(), FT(), Fue(), l7(), lz(), oG(), oS(), Pt() (+1 more)

### Community 92 - "Email Verification Context"
Cohesion: 0.40
Nodes (9): clearVerificationContext(), getCurrentTenantSlug(), getSessionStorage(), normalizeEmail(), readVerificationContext(), removeStoredContext(), NOW, VerificationContext (+1 more)

### Community 93 - "Dashboard Framework and Forms"
Cohesion: 0.20
Nodes (10): store-dashboard AGENTS.md, react-hook-form, src/lib/Resources.tsx (Refine resource metadata), shadcn/ui (new-york style; src/components/ui), sonner (toasts), store-dashboard (tenant administration console), Workspace AGENTS.md (../../AGENTS.md), Zod (component-local schemas via @hookform/resolvers) (+2 more)

### Community 94 - "dist-false Minified Bundle Helpers"
Cohesion: 0.22
Nodes (6): b4(), D1(), fa(), G1(), v1(), x4()

### Community 95 - "dist-false Minified Bundle Functions"
Cohesion: 0.24
Nodes (10): eE(), fy(), HR(), Io(), LU(), te(), uv(), Yg() (+2 more)

### Community 96 - "dist-true Minified Bundle Helpers"
Cohesion: 0.22
Nodes (6): b4(), D1(), fa(), G1(), v1(), x4()

### Community 97 - "dist-true Minified Bundle Functions"
Cohesion: 0.24
Nodes (10): eE(), fy(), HR(), Io(), LU(), te(), uv(), Yg() (+2 more)

### Community 98 - "dist-false Minified Bundle Helpers"
Cohesion: 0.33
Nodes (9): b0(), bK(), eI(), sg(), b(), S(), v(), x() (+1 more)

### Community 100 - "dist-false Minified Bundle Helpers"
Cohesion: 0.39
Nodes (7): q5(), d(), g(), h(), m(), S(), v()

### Community 101 - "dist-false Zod Set Validation"
Cohesion: 0.22
Nodes (3): Rf, vse(), yse()

### Community 102 - "dist-true Minified Bundle Helpers"
Cohesion: 0.33
Nodes (9): b0(), bK(), eI(), sg(), b(), S(), v(), x() (+1 more)

### Community 104 - "dist-true Minified Bundle Helpers"
Cohesion: 0.39
Nodes (7): q5(), d(), g(), h(), m(), S(), v()

### Community 105 - "Vite and Test Configuration"
Cohesion: 0.22
Nodes (6): @tailwindcss/vite@^4.1.8, vite@^6.3.5, @vitejs/plugin-react@^4.4.1, @tailwindcss/vite, vite, @vitejs/plugin-react

### Community 107 - "dist-true Minified Main Bundle"
Cohesion: 0.25
Nodes (7): $3(), $9(), g(), m(), c_(), LB(), zB()

### Community 108 - "Package Scripts and Commands"
Cohesion: 0.25
Nodes (8): scripts, build, dev, lint, refine, start, test, typecheck

### Community 109 - "dist-true Zod Set Validation"
Cohesion: 0.29
Nodes (3): Rf, vse(), yse()

### Community 110 - "Subdomain Headers and Guards"
Cohesion: 0.33
Nodes (5): allowSubdomain(), getGuardTenantSlug(), getTenantSlug(), VITE_ALLOW_SUBDOMAIN, x-tenant-slug request header

### Community 111 - "Dashboard Layout and Access"
Cohesion: 0.33
Nodes (5): Layout (SidebarProvider, Sidebar, SidebarInset, Header), otp-field.tsx (shared vendored input-otp field), Vendored Refine UI kit (src/components/refine-ui), Tailwind CSS v4, ThemeProvider (dark default, persisted as refine-ui-theme)

### Community 112 - "dist-false Minified Bundle Helpers"
Cohesion: 0.40
Nodes (4): K3(), m(), r(), Y3()

### Community 113 - "dist-true Minified Bundle Helpers"
Cohesion: 0.40
Nodes (4): K3(), m(), r(), Y3()

### Community 114 - "Email Verification and Resends"
Cohesion: 0.40
Nodes (4): authApi.loginTenant, authProvider.login, requestOtp(email, purpose): POST auth/email-otp/request, resendCooldownSeconds

### Community 115 - "Tenant Navigation Sync Tests"
Cohesion: 0.50
Nodes (3): vitest, resolveTenantSync(), TenantSyncState

### Community 116 - "Dashboard Statistics API"
Cohesion: 0.50
Nodes (3): dashboardApi, Balance, DashboardStats

### Community 117 - "Subscription Cancellation and Refunds"
Cohesion: 0.67
Nodes (4): CancelSubscriptionDialog, POST payments/stripe/subscription/cancel, refundStatus, subscriptionsApi.cancelSubscription()

### Community 118 - "dist-false Compiled HTML Shell"
Cohesion: 0.50
Nodes (4): index-D7-PA71n.js Bundle, dist-false root Application Mount, Store Owner dist-false HTML Shell, index-D8gEIdtd.css Bundle

### Community 119 - "dist-true Compiled HTML Shell"
Cohesion: 0.50
Nodes (4): index-Dn-NGHJp.js Bundle, dist-true root Application Mount, Store Owner dist-true HTML Shell, index-IntX9V8r.css Bundle

### Community 120 - "dist-false Minified Bundle Functions"
Cohesion: 0.67
Nodes (4): aI(), iI(), t(), NK()

### Community 121 - "dist-true Minified Bundle Functions"
Cohesion: 0.67
Nodes (4): aI(), iI(), t(), NK()

### Community 122 - "Application HTML Entry"
Cohesion: 0.67
Nodes (3): root Application Mount, src/index.tsx Entry Module, Store Owner HTML Shell

### Community 123 - "dist-false Minified Bundle Helpers"
Cohesion: 1.00
Nodes (3): $9(), g(), m()

## Ambiguous Edges - Review These
- `Authenticated routes for store owners and staff` → `Single-role tenant-owner dashboard (README account)`  [AMBIGUOUS]
  README.MD · relation: conceptually_related_to
- `refreshSession (single-flight)` → `Refresh-failure logout (README account)`  [AMBIGUOUS]
  README.MD · relation: conceptually_related_to

## Knowledge Gaps
- **36 isolated node(s):** `index-D7-PA71n.js Bundle`, `dist-false root Application Mount`, `index-D8gEIdtd.css Bundle`, `index-Dn-NGHJp.js Bundle`, `dist-true root Application Mount` (+31 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 902 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **23 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
- Why is `q3()` a hub in both bundles, and which of its 33 inferred links can be verified in source?
- How do the `dist-false` JavaScript bundle, CSS bundle, and root mount connect to the rest of the app?
- What accounts for the low cohesion (0.009482363719651856) of the `dist-true` main bundle?
- Which dashboard routes do store owners and staff share? The two guides disagree.
- Which refresh failures clear the session, and which keep it? Compare `README.MD:58-59` with `AGENTS.md:91-93`.
