# Graph Report - api  (2026-11-28)

## Corpus Check
- 482 files · ~179,790 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 5, .example 1)

## Summary
- 3288 nodes · 9465 edges · 158 communities (116 shown, 42 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 398 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Incremental Update
- 17 new or changed code/configuration files; 0 deleted. Unchanged documents were not re-extracted.
- Delta: 80 new nodes, 282 new edges, 1 node removed, 4 edges removed. All 6 semantic hyperedges retained.
- Extraction cost for this update: 0 input and 0 output LLM tokens (structural extraction only).
- Graph health warning: 2 self-loops carried over from the prior graph; 0 missing endpoints and 0 dangling endpoints.
- The undirected merge collapsed 116 relationships sharing endpoints in the incremental input. This excludes relationships already collapsed on earlier builds. See `.graphify_health.json`.
- Three test suites and one re-export file produced file nodes and relationships, but no named symbols: `src/modules/orders/specs/orders.service.spec.ts`, `src/modules/seeding/demo-tenant/index.ts`, `src/modules/seeding/specs/demo-tenant.data.spec.ts`, `src/modules/subscriptions/specs/services/subscription-lifecycle.worker.spec.ts`.
- The `graphify-out/` outputs are tracked in this Git working tree and appear in `git status`.

## Community Hubs (Navigation)
- Tenant Provisioning and Management
- Subscription Lifecycle Management
- Subscription Payment Refunds
- Order Payments and Refunds
- TypeORM Migration Configuration
- Product Image Storage
- Development Dependencies
- Shopping Cart Management
- Subscription Plan Assignment
- Tenant Resolution and Guards
- Stripe Webhook Infrastructure
- Order Management API
- Tenant Database Provisioning
- Demo Catalog and Images
- Email Delivery Transports
- Permission Definitions and Seeding
- User Administration Endpoints
- Coupon Rules and Validation
- Subscription Plan Seeding
- Build and Migration Scripts
- Runtime Package Dependencies
- Email OTP Contracts
- Demo Tenant Provisioning
- Address Module API
- Platform Payment Administration
- Pagination and Sorting
- Authentication API Validation
- Tenant Runtime Configuration
- Order Lifecycle Operations
- Stripe Connect Onboarding
- Tenant Response Cache
- User Authorization Management
- Subscription Entitlement Guards
- User Management Workflow
- Tenant Data Seeding
- Tenant Commerce Entities
- Product Catalog Entities
- Subscription Plan Administration
- TypeScript Compiler Configuration
- Subscription Entitlement Enforcement
- Redis Cache Infrastructure
- Platform Tenant Subscriptions
- Cache Store Contracts
- Coupon Management Endpoints
- Email OTP Security
- Currency Change Validation
- Subscription Payment Intents
- Tenant Feature Modules
- User Access Administration
- Coupon Redemption Entities
- RBAC Seeding Infrastructure
- RBAC Role Management
- Platform Seeders
- Stripe Payment Endpoints
- Cache Route Decoration
- Role and Permission Guards
- Application Module Composition
- Subscription Usage Tracking
- Transactional Commerce Workflows
- Product Catalog Endpoints
- JWT Authentication Guard
- Public Authentication Endpoints
- Permission Management API
- Platform Tenant Administration
- Tenant Cache Infrastructure
- Coupon Validation and Consumption
- Currency Change Workflow
- Payment API Facade
- Shopping Cart Entities
- Category Management API
- User Persistence and Tests
- Product Catalog Operations
- Email Verification Guard
- Core Infrastructure Modules
- API Maintenance Scripts
- Authentication Service Flows
- Order Refund Processing
- Subscription Plan Input Validation
- System Architecture Documentation
- Seeder Execution Policy
- Customer Address Management
- Seeder Registry
- RBAC Role API
- Tenant Request Context
- Paginated List Queries
- Product Image Storage Migration
- Token Version Migrations
- Address Persistence Operations
- Currency Review Request Validation
- Order Request Handlers
- Product Query Validation
- Role Management Endpoints
- Subscription Plan Management
- Load Test Data Seeding
- Authentication Service Tests
- Shopping Cart API
- Category Management Endpoints
- Dashboard Metrics API
- RBAC Permission API
- Seeding Execution Orchestration
- Subscription Feature Definitions
- Tenant Identity Utilities
- Coupon Input Validation
- Controller Route Templates
- Store Currency Requests
- Currency Request Moderation
- Order Service Test Utilities
- Subscription Plan Feature Storage
- Jest Test Configuration
- HTTP Response Caching
- Service Health Monitoring
- CORS Origin Validation
- Storefront Catalog Endpoints
- Category Catalog Services
- Product Updates and Uploads
- Environment Configuration Validation
- Product Slug Generation
- Currency Change Requests
- Product Filters and Sorting
- Product Creation Validation
- API Request Pipeline
- Linting Configuration
- Database and Application Logging
- Tenant Provisioning Migration
- Stripe Account State Migration
- Customer Address Entity
- Email OTP Endpoints
- Order Refund Entity
- Catalog Entitlement Workflows
- Role Seeders
- TypeORM Compiler Configuration
- Authentication Token Lifecycle
- Checkout Input Validation
- Order Item Entity
- Nest Build Configuration
- API Architecture Documentation
- Initial Platform Migration
- Subscription Refund Migration
- Initial Tenant Schema Migration
- Order Refund Migration
- Tenant Provisioning and RBAC
- Cart and Address Workflows
- Public Storefront Catalog
- SKU Format Validation
- Permission Entity Mapping
- Seeding Command Line
- Application Bootstrap Infrastructure
- Database Migration Operations
- Currency Approval Workflow
- User Response Formatting
- RBAC Service Testing
- Tenant Architecture Workflows
- Unique Constraint Retries
- TypeScript Build Configuration
- Cache Header Test Guard
- Dashboard Statistics Types
- Stripe Refund Recovery

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 179 edges
2. `TenantRef` - 155 edges
3. `typeorm` - 124 edges
4. `Tenant` - 97 edges
5. `TenantManagerService` - 81 edges
6. `RequestWithUser` - 78 edges
7. `TenantService` - 75 edges
8. `Permissions` - 75 edges
9. `IENV` - 69 edges
10. `RoleKey` - 59 edges

## Surprising Connections (you probably didn't know these)
- `Known Limitations` --conceptually_related_to--> `Platform and Tenant Migration Tracks`  [AMBIGUOUS]
  README.md → src/database/MIGRATIONS.md
- `Dashboard Graceful Degradation` --semantically_similar_to--> `Tenant-Aware Redis Response Cache`  [INFERRED] [semantically similar]
  src/modules/dashboard/workflow.md → AGENTS.md
- `run()` --calls--> `TenantManagerService`  [EXTRACTED]
  test/verify-typeorm-migrations.ts → src/modules/tenants/services/tenant-manager.service.ts
- `run()` --calls--> `TenantMigrationService`  [EXTRACTED]
  test/verify-typeorm-migrations.ts → src/modules/tenants/services/tenant-migration.service.ts
- `Tenant Resolution Workflow` --references--> `TenantMiddleware`  [EXTRACTED]
  src/modules/tenants/workflow.md → workflow.md

## Import Cycles
- 3-file cycle: `src/modules/coupons/entities/coupon-redemption.entity.ts -> src/modules/orders/entities/order.entity.ts -> src/modules/coupons/entities/coupon.entity.ts -> src/modules/coupons/entities/coupon-redemption.entity.ts`

## Hyperedges (group relationships)
- **Normalized User Presentation Contract** — src_modules_users_workflow_presentuser, src_modules_users_workflow_normalized_user_response, src_modules_users_workflow_role_identity_projection, src_modules_users_workflow_direct_permission_projection [EXTRACTED 1.00]
- **Secure Tenant OTP Flow** — src_modules_email_otp_workflow_anti_enumeration_request, src_modules_email_otp_workflow_atomic_verification, src_modules_email_otp_workflow_challenge_lifecycle, src_modules_email_otp_workflow_hmac_security, src_modules_email_otp_workflow_purpose_routing [EXTRACTED 1.00]
- **Stripe Payment Processing Flow** — src_modules_payments_workflow_compatibility_facade, src_modules_payments_workflow_order_payment_intent, src_modules_payments_workflow_subscription_payment_intent, src_modules_payments_workflow_webhook_dispatch, src_modules_payments_workflow_durable_order_refunds, src_modules_payments_workflow_durable_subscription_refunds, src_modules_payments_workflow_stripe_connect [EXTRACTED 1.00]
- **Tenant Users Request Flow** — src_modules_users_workflow_global_user_request_pipeline, src_modules_users_workflow_userscontroller, src_modules_users_workflow_usersservice, src_modules_users_workflow_tenant_context_resolution, src_modules_users_workflow_tenantmanagerservice_getrepository, src_modules_users_workflow_tenant_user_schema [EXTRACTED 1.00]
- **User Authorization Mutation Governance** — src_modules_users_workflow_assignrole, src_modules_users_workflow_deassignrole, src_modules_users_workflow_grantpermissions, src_modules_users_workflow_revokepermissions, src_modules_users_workflow_role_rank_enforcement, src_modules_users_workflow_actor_permission_ownership, src_modules_users_workflow_seed_role_permissions [EXTRACTED 1.00]
- **Global Request Pipeline** — workflow_tenant_middleware, workflow_tenant_guard, workflow_jwt_guard, workflow_permission_guard, workflow_subscription_guard, workflow_throttler_guard, workflow_validation_serialization, workflow_tenant_repository_access [EXTRACTED 1.00]

## Communities (158 total, 42 thin omitted)

### Community 0 - "Tenant Provisioning and Management"
Cohesion: 0.04
Nodes (27): RegisterStoreDto, build(), compareMock, dto, hashMock, StoreProvisioningResult, StoreProvisioningService, Tenant (+19 more)

### Community 1 - "Subscription Lifecycle Management"
Cohesion: 0.05
Nodes (37): @nestjs/typeorm, FREE_PLAN_SLUG, SUBSCRIPTION_LIFECYCLE_INTERVAL_MS, SUBSCRIPTION_REFUND_WINDOW_DAYS, SUBSCRIPTION_SORTABLE_FIELDS, UNLIMITED_STORAGE_BYTES, SubscriptionStatus, ACTIVE (+29 more)

### Community 2 - "Subscription Payment Refunds"
Cohesion: 0.05
Nodes (16): subscriptionPaymentMetaData, RefundStatus, FAILED, PENDING, PROCESSING, SUCCEEDED, SubscriptionPayment, SubscriptionRefund (+8 more)

### Community 3 - "Order Payments and Refunds"
Cohesion: 0.07
Nodes (25): stripe, IStripe, isSubscriptionPaymentMetaData(), paymentMetaData, PaymentStatus, CANCELED, FAILED, PAID (+17 more)

### Community 4 - "TypeORM Migration Configuration"
Cohesion: 0.06
Nodes (43): reflect-metadata, ConfigEnv(), EmailProvider, IDB, buildEnv(), build(), db, entities (+35 more)

### Community 5 - "Product Image Storage"
Cohesion: 0.06
Nodes (23): @aws-sdk/client-s3@^3.1131.0, @aws-sdk/client-s3, IFiles, IR2, R2ImageOptimizerService, R2Upload, R2Service, buildService() (+15 more)

### Community 6 - "Development Dependencies"
Cohesion: 0.05
Nodes (51): author, @nestjs/platform-express@^10.4.22, rxjs@^7.8.2, description, devDependencies, eslint@^9.39.5, eslint-config-prettier@^10.1.8, @eslint/eslintrc@^3.3.6 (+43 more)

### Community 7 - "Shopping Cart Management"
Cohesion: 0.09
Nodes (17): CartService, MAX_CART_ITEM_QUANTITY, MAX_CART_ITEMS, SerializedCart, SerializedCartItem, CartPermissionKey, CREATE, DELETE (+9 more)

### Community 8 - "Subscription Plan Assignment"
Cohesion: 0.06
Nodes (5): Subscription, SubscriptionPlan, addMonths(), addYears(), SubscriptionService

### Community 9 - "Tenant Resolution and Guards"
Cohesion: 0.09
Nodes (14): @nestjs/core, supertest, TenantGuard, ResolutionMock, tenant, TenantMiddleware, CACHE, TenantStatus (+6 more)

### Community 10 - "Stripe Webhook Infrastructure"
Cohesion: 0.07
Nodes (11): StripeWebhookEventStatus, FAILED, PENDING, PROCESSED, PROCESSING, StripeWebhookEvent, buildMocks(), ORDER_METADATA (+3 more)

### Community 11 - "Order Management API"
Cohesion: 0.08
Nodes (20): OrderStatus, CANCELLED, CONFIRMED, DELIVERED, PENDING, PROCESSING, RETURN_REQUESTED, RETURNED (+12 more)

### Community 12 - "Tenant Database Provisioning"
Cohesion: 0.10
Nodes (17): typeorm, StripeMock, TenantManagerService, TenantMigrationResult, TenantMigrationService, buildMocks(), seedRbacMock, tenant (+9 more)

### Community 13 - "Demo Catalog and Images"
Cohesion: 0.09
Nodes (33): sharp, buildDemoImageManifest(), DemoImageManifestEntry, escapeXml(), IMAGE_VIEWS, renderDemoImage(), validateDemoImageManifest(), DemoSeedProgress (+25 more)

### Community 14 - "Email Delivery Transports"
Cohesion: 0.10
Nodes (16): IEmail, EmailModule, EmailService, SendOtpEmailParams, buildOtpEmail(), formatExpiry(), OtpEmailContent, OtpEmailParams (+8 more)

### Community 15 - "Permission Definitions and Seeding"
Cohesion: 0.09
Nodes (31): CouponPermissionKey, CREATE, DELETE, READ, UPDATE, VALIDATE, OrderPermissionKey, CANCEL (+23 more)

### Community 16 - "User Administration Endpoints"
Cohesion: 0.08
Nodes (8): AssignPermissionsDto, AssignRoleDto, ListUsersQueryDto, RevokePermissionsDto, UpdateUserDto, pipe, mockUsersService, PartialUser

### Community 17 - "Coupon Rules and Validation"
Cohesion: 0.14
Nodes (18): class-transformer, round2(), COUPON_CODE_MESSAGE, COUPON_CODE_REGEX, MAX_COUPON_CODE_LENGTH, normalizeCouponCodeValue(), CouponApplication, CouponSnapshot (+10 more)

### Community 18 - "Subscription Plan Seeding"
Cohesion: 0.08
Nodes (22): ALL_FEATURES, FREE_FEATURES, GROWTH_FEATURES, PLAN_SEEDS, PlanFeatureSeed, PlanLimitSeed, PlanSeed, PRO_FEATURES (+14 more)

### Community 19 - "Build and Migration Scripts"
Cohesion: 0.06
Nodes (35): scripts, build, dev, format, lint, migrate:stripe-webhooks, migration:generate:platform, migration:generate:tenant (+27 more)

### Community 20 - "Runtime Package Dependencies"
Cohesion: 0.06
Nodes (34): dependencies, bcrypt@^5.1.1, class-transformer@^0.5.1, class-validator@^0.15.1, compression@^1.8.2, dotenv@^17.4.2, @faker-js/faker@9.9.0, helmet@^8.3.0 (+26 more)

### Community 21 - "Email OTP Contracts"
Cohesion: 0.10
Nodes (13): IOtp, OtpPurpose, EMAIL_VERIFICATION, PASSWORD_RESET, SENSITIVE_ACTION, RequestOtpDto, VerifyOtpDto, RequestOtpInput (+5 more)

### Community 22 - "Demo Tenant Provisioning"
Cohesion: 0.09
Nodes (6): DemoSeedLogger, DemoSeedData, DemoTenantSeedService, build(), main(), parseArgs()

### Community 23 - "Address Module API"
Cohesion: 0.10
Nodes (12): MAX_ADDRESSES, AddressPermissionKey, CREATE, DELETE, READ, UPDATE, CreateAddressDto, UpdateAddressDto (+4 more)

### Community 24 - "Platform Payment Administration"
Cohesion: 0.11
Nodes (5): PauseToggleDto, PlatformPaymentsController, PlatformPaymentsService, mockPlatformPaymentsService, buildMocks()

### Community 25 - "Pagination and Sorting"
Cohesion: 0.12
Nodes (25): RFC-4648, clampLimit(), DEFAULT_LIMIT, DEFAULT_PAGE, MAX_LIMIT, SortOrderValue, isPaginatedQuery(), PaginatedResult (+17 more)

### Community 26 - "Authentication API Validation"
Cohesion: 0.10
Nodes (6): class-validator, ConfirmPasswordResetDto, LoginUserDto, RefreshTokenDto, mockAuthService, CreateUserDto

### Community 27 - "Tenant Runtime Configuration"
Cohesion: 0.10
Nodes (13): @nestjs/config, IAPP, ICORS, IENV, IRedisCache, TenantStorage, buildOptionsMock, DataSourceMock (+5 more)

### Community 28 - "Order Lifecycle Operations"
Cohesion: 0.15
Nodes (14): SerializedDeliveryAddress, SerializedOrder, SerializedOrderCoupon, SerializedOrderItem, findOrderForUpdate(), refundOrderIfPaid(), restockOrderItems(), serializeDeliveryAddress() (+6 more)

### Community 29 - "Stripe Connect Onboarding"
Cohesion: 0.09
Nodes (5): buildMocks(), StripeInvalidRequestError, StripeMock, StripePaymentService, StripeConnectService

### Community 30 - "Tenant Response Cache"
Cohesion: 0.12
Nodes (19): nestjs-pino, CacheModule, CACHE_POLICIES, CACHEABLE_ROUTES, CachePolicyDefinition, CachePolicyName, resolveCacheTtlMs(), CACHE_RESPONSE (+11 more)

### Community 31 - "User Authorization Management"
Cohesion: 0.16
Nodes (8): RoleKey, ADMIN, CUSTOMER, STORE_OWNER, SUPER_ADMIN, SeedRbacOptions, UsersService, ensureUser()

### Community 32 - "Subscription Entitlement Guards"
Cohesion: 0.15
Nodes (17): IS_PLATFORM, SubscriptionLimitKey, COUPONS_PER_MONTH, DATABASE_BYTES, PRODUCTS, STORAGE_BYTES, STORE_ADMINS, REQUIRE_ACTIVE_SUBSCRIPTION (+9 more)

### Community 33 - "User Management Workflow"
Cohesion: 0.12
Nodes (28): Actor Permission Ownership, assignRole, Bcrypt Password Hashing, Creatable Role Policy, create, deassignRole, Direct Permission Projection, Effective Authorization Permission Union (+20 more)

### Community 34 - "Tenant Data Seeding"
Cohesion: 0.16
Nodes (12): PLATFORM_SEEDERS, TENANT_SEEDERS, TenantSeeder, TenantSeederContext, NamedSeeder, sortSeeders(), validateSeeders(), BASE_CATEGORIES (+4 more)

### Community 35 - "Tenant Commerce Entities"
Cohesion: 0.17
Nodes (3): moneyColumn, moneyColumnWithDefault(), Order

### Community 36 - "Product Catalog Entities"
Cohesion: 0.08
Nodes (4): Category, Product, ProductImage, product()

### Community 38 - "TypeScript Compiler Configuration"
Cohesion: 0.07
Nodes (26): compilerOptions, allowSyntheticDefaultImports, baseUrl, declaration, emitDecoratorMetadata, esModuleInterop, experimentalDecorators, forceConsistentCasingInFileNames (+18 more)

### Community 40 - "Redis Cache Infrastructure"
Cohesion: 0.14
Nodes (10): ioredis@^6.0.0, ioredis, InvalidationHandler, RedisCacheStore, logger, build(), CACHE, fakeClient() (+2 more)

### Community 41 - "Platform Tenant Subscriptions"
Cohesion: 0.13
Nodes (5): PlatformTenantSubscriptionController, AssignSubscriptionDto, UpdateSubscriptionStatusDto, mockSubscriptionService, mockUsageService

### Community 42 - "Cache Store Contracts"
Cohesion: 0.09
Nodes (7): CacheEntry, CacheStore, build(), buildConfig(), CACHE, FakeCacheStore, logger

### Community 43 - "Coupon Management Endpoints"
Cohesion: 0.10
Nodes (3): CouponsController, UpdateCouponStatusDto, ValidateCouponDto

### Community 44 - "Email OTP Security"
Cohesion: 0.13
Nodes (13): OTP_ERROR_MESSAGES, otpError(), OtpErrorCode, EmailOtpService, buildHarness(), config, Harness, makeChallenge() (+5 more)

### Community 45 - "Currency Change Validation"
Cohesion: 0.12
Nodes (12): CURRENCIES, Currency, AED, AUD, CAD, EGP, EUR, GBP (+4 more)

### Community 46 - "Subscription Payment Intents"
Cohesion: 0.15
Nodes (9): toMajorUnit(), toMinorUnit(), PaymentsProviders, PAYPAL, STRIPE, CreateSubDto, BillingInterval, MONTHLY (+1 more)

### Community 47 - "Tenant Feature Modules"
Cohesion: 0.17
Nodes (7): CartModule, CouponsModule, EmailOtpModule, RbacModule, SubscriptionsModule, TenantModule, UsersModule

### Community 48 - "User Access Administration"
Cohesion: 0.21
Nodes (3): Permissions, presentUser(), UsersController

### Community 49 - "Coupon Redemption Entities"
Cohesion: 0.11
Nodes (8): Coupon, CouponRedemption, asCreateDto(), buildCouponMocks(), couponEntity(), createDto(), NOW, TENANT

### Community 50 - "RBAC Seeding Infrastructure"
Cohesion: 0.13
Nodes (13): SEED_PERMISSIONS, mergePermissions(), BootstrapSuperAdminOptions, ensureBootstrapSuperAdmin(), logger, RepositoryHost, seedRbac(), TENANT_ROLE_KEYS (+5 more)

### Community 52 - "Platform Seeders"
Cohesion: 0.15
Nodes (8): SeederOrder, PlatformSeeder, SeederContext, PlatformPermissionsSeeder, SubscriptionBackfillSeeder, SubscriptionPlansSeeder, SuperAdminSeeder, build()

### Community 53 - "Stripe Payment Endpoints"
Cohesion: 0.17
Nodes (3): RequestWithUser, CreatePaymentDto, PaymentsController

### Community 54 - "Cache Route Decoration"
Cohesion: 0.12
Nodes (7): CacheResponse(), DemoController, ApprovedPublicController, ApprovedTenantController, build(), PlainController, UnapprovedController

### Community 55 - "Role and Permission Guards"
Cohesion: 0.16
Nodes (8): PermissionKey, ROLE_RANK, Roles, PermissionGuard, buildGuard(), UserShape, PlatformSubscriptionPaymentController, mockStripePaymentService

### Community 56 - "Application Module Composition"
Cohesion: 0.13
Nodes (8): AddressesModule, AuthModule, CurrencyRequestsModule, DashboardModule, OrdersModule, PaymentsModule, PlatformModule, ProductsModule

### Community 57 - "Subscription Usage Tracking"
Cohesion: 0.17
Nodes (4): currentUtcPeriodStart(), SubscriptionUsageService, buildMocks(), TENANT

### Community 58 - "Transactional Commerce Workflows"
Cohesion: 0.10
Nodes (12): Coupon Management Workflow, Coupon Discount Rules, OTP Challenge Lifecycle, Email OTP Ownership Boundary, OTP Purpose Routing, Order Status Lifecycle, Transactional Checkout, StripePaymentService Compatibility Facade (+4 more)

### Community 60 - "JWT Authentication Guard"
Cohesion: 0.17
Nodes (8): @nestjs/jwt@^10.2.0, @nestjs/jwt, IJWT, JwtPayload, JwtGuard, JWT, base, tenantRefFromPayload()

### Community 61 - "Public Authentication Endpoints"
Cohesion: 0.24
Nodes (4): R2HealthController, AuthController, Platform(), Public()

### Community 62 - "Permission Management API"
Cohesion: 0.16
Nodes (12): RbacPermissionKey, PERMISSIONS_CREATE, PERMISSIONS_DELETE, PERMISSIONS_READ, PERMISSIONS_UPDATE, ROLES_CREATE, ROLES_DELETE, ROLES_READ (+4 more)

### Community 63 - "Platform Tenant Administration"
Cohesion: 0.15
Nodes (5): @nestjs/testing, mockPlatformTenantsService, buildMocks(), PlatformTenantsController, PlatformTenantsService

### Community 65 - "Coupon Validation and Consumption"
Cohesion: 0.27
Nodes (4): normalizeCouponCode(), SerializedCoupon, CouponsService, serializeCoupon()

### Community 66 - "Currency Change Workflow"
Cohesion: 0.14
Nodes (10): RequestActor, CurrencyChangeRequest, CurrencyChangeRequestStatus, APPROVED, CANCELLED, PENDING, REJECTED, ACTOR (+2 more)

### Community 67 - "Payment API Facade"
Cohesion: 0.19
Nodes (5): StripeAccountStatus, mockStripePaymentService, SubscriptionPermissionKey, MANAGE, READ

### Community 69 - "Category Management API"
Cohesion: 0.17
Nodes (8): CategoryPermissionKey, CREATE, DELETE, READ, UPDATE, CreateCategoryDto, UpdateCategoryDto, mockCategoriesService

### Community 70 - "User Persistence and Tests"
Cohesion: 0.12
Nodes (6): bcrypt, User, buildMocks(), DTO, permissionObjects(), TENANT

### Community 71 - "Product Catalog Operations"
Cohesion: 0.32
Nodes (3): ProductsService, buildMocks(), resolveTenantScope()

### Community 72 - "Email Verification Guard"
Cohesion: 0.21
Nodes (8): @nestjs/common, ALLOW_UNVERIFIED_EMAIL, AllowUnverifiedEmail(), IS_PUBLIC, EmailVerifiedGuard, buildGuard(), Meta, context()

### Community 73 - "Core Infrastructure Modules"
Cohesion: 0.13
Nodes (9): @nestjs/throttler, IThrottling, ImagePreset, OptimizedImage, QUALITY_LEVELS, SCALE_LEVELS, R2Module, CoreModule (+1 more)

### Community 74 - "API Maintenance Scripts"
Cohesion: 0.14
Nodes (7): AppModule, DDL(), main(), DDL, assert(), main(), storePayload()

### Community 77 - "Subscription Plan Input Validation"
Cohesion: 0.15
Nodes (3): CreateSubscriptionPlanDto, SubscriptionPlanFeatureDto, SubscriptionPlanLimitDto

### Community 78 - "System Architecture Documentation"
Cohesion: 0.12
Nodes (8): Email OTP Security, SaaS Store API Architecture Reference, Tenant Storage Accounting, Subscription Entitlement Enforcement, Tenant DataSource LRU, Tenant Dashboard Statistics, Tenant Active-State Toggle, Platform Tenant Inspection

### Community 79 - "Seeder Execution Policy"
Cohesion: 0.15
Nodes (11): ISeeding, SeederScope, PLATFORM, TENANT, EnvironmentScoped, RunPlatformOptions, RunTenantsOptions, SeederFailure (+3 more)

### Community 81 - "Seeder Registry"
Cohesion: 0.15
Nodes (3): pick(), SeederRegistry, build()

### Community 82 - "RBAC Role API"
Cohesion: 0.26
Nodes (6): @nestjs/mapped-types@^2.1.1, @nestjs/mapped-types, CreateRoleDto, UpdateRoleDto, SYSTEM_ROLES, mockRbacService

### Community 83 - "Tenant Request Context"
Cohesion: 0.24
Nodes (9): getTenantContext(), TenantContext, tenantRefFromContext(), tenantStorage, buildMocks(), TENANT, explicit, tenant (+1 more)

### Community 85 - "Product Image Storage Migration"
Cohesion: 0.20
Nodes (4): ColumnRow, ReconcileProductImageStorage1795125000001, TenantStorageRow, AddProductImageSizes1795125000000

### Community 87 - "Address Persistence Operations"
Cohesion: 0.30
Nodes (3): AddressesService, serializeAddress(), SerializedAddress

### Community 88 - "Currency Review Request Validation"
Cohesion: 0.20
Nodes (3): ListCurrencyChangeRequestsDto, ReviewCurrencyChangeRequestDto, mockCurrencyRequestsService

### Community 92 - "Subscription Plan Management"
Cohesion: 0.28
Nodes (4): ListSubscriptionPlansQueryDto, UpdateSubscriptionPlanDto, PLAN_RELATIONS, mockPlansService

### Community 93 - "Load Test Data Seeding"
Cohesion: 0.22
Nodes (14): assert(), DEFAULT_TENANTS, indexLine(), main(), ownerEmail(), parseTenants(), positiveInt(), REPO_ROOT (+6 more)

### Community 94 - "Authentication Service Tests"
Cohesion: 0.14
Nodes (10): buildService(), compareMock, config, hashMock, jwt, jwtConfig, otpConfig, TENANT (+2 more)

### Community 97 - "Dashboard Metrics API"
Cohesion: 0.22
Nodes (5): DashboardController, DashboardService, mockDashboardService, buildMocks(), TENANT

### Community 99 - "Seeding Execution Orchestration"
Cohesion: 0.24
Nodes (3): SeedingBootstrapService, SeedingService, build()

### Community 100 - "Subscription Feature Definitions"
Cohesion: 0.15
Nodes (12): SubscriptionFeatureKey, ADVANCED_ANALYTICS, ADVANCED_REPORTS, AUDIT_LOGS, COUPONS, CUSTOM_DOMAIN, PRIORITY_SUPPORT, PRODUCT_IMPORT_EXPORT (+4 more)

### Community 101 - "Tenant Identity Utilities"
Cohesion: 0.21
Nodes (6): CreateTenantDto, buildSchemaName(), resolveSubdomain(), sanitizeSchemaName(), SLUG_MESSAGE, SLUG_REGEX

### Community 103 - "Controller Route Templates"
Cohesion: 0.24
Nodes (12): buildRouteTemplate(), ControllerRouteHandler, firstPath(), getRouteTemplate(), joinRoutePath(), listControllerRouteHandlers(), listControllerRoutes(), METHOD_NAMES (+4 more)

### Community 106 - "Order Service Test Utilities"
Cohesion: 0.37
Nodes (10): buildMocks(), buildOrderRaceMocks(), customerCart(), defaultAddress(), manager(), NOW, orderEntity(), product() (+2 more)

### Community 107 - "Subscription Plan Feature Storage"
Cohesion: 0.15
Nodes (3): SubscriptionPlanFeature, buildMocks(), NOW

### Community 108 - "Jest Test Configuration"
Cohesion: 0.17
Nodes (12): jest, collectCoverageFrom, coverageDirectory, coverageReporters, moduleFileExtensions, moduleNameMapper, rootDir, testEnvironment (+4 more)

### Community 110 - "Service Health Monitoring"
Cohesion: 0.20
Nodes (3): HealthController, buildController(), CACHE

### Community 111 - "CORS Origin Validation"
Cohesion: 0.29
Nodes (8): buildCorsOrigin(), CorsOriginDelegate, hostnameFromOrigin(), HTTP_PROTOCOLS, isRootDomainOrigin(), normalizeRootDomain(), Delegate, bootstrap()

### Community 112 - "Storefront Catalog Endpoints"
Cohesion: 0.18
Nodes (3): CategoriesModule, StorefrontController, StorefrontModule

### Community 114 - "Product Updates and Uploads"
Cohesion: 0.25
Nodes (4): FALLBACK_MAX_FILE_SIZE, MAX_FILES_PER_REQUEST, ReorderImagesDto, UpdateProductDto

### Community 115 - "Environment Configuration Validation"
Cohesion: 0.22
Nodes (6): joi@^18.2.3, joi, EnvSchema, PLACEHOLDER_SECRETS, baseEnv(), validate()

### Community 116 - "Product Slug Generation"
Cohesion: 0.38
Nodes (7): slugify(), buildProductSlugBase(), ensureUniqueProductSlug(), sanitizeSeed(), slugifyProductName(), SlugOwner, withSlugSuffix()

### Community 118 - "Product Filters and Sorting"
Cohesion: 0.20
Nodes (3): PRODUCT_SORTABLE_FIELDS, PriceRangeConstraint, pipe

### Community 120 - "API Request Pipeline"
Cohesion: 0.20
Nodes (10): High-Level Architecture, API Request Pipeline, JwtGuard, PermissionGuard, SubscriptionGuard, TenantGuard, TenantMiddleware, Tenant Repository Access (+2 more)

### Community 121 - "Linting Configuration"
Cohesion: 0.22
Nodes (8): @eslint/js@^9.39.5, eslint-plugin-prettier@^5.5.6, globals@^16.5.0, typescript-eslint@^8.66.0, @eslint/js, eslint-plugin-prettier, globals, typescript-eslint

### Community 122 - "Database and Application Logging"
Cohesion: 0.28
Nodes (4): rotating-file-stream@^3.2.9, rotating-file-stream, Ilog, AppLoggerModule

### Community 128 - "Catalog Entitlement Workflows"
Cohesion: 0.22
Nodes (9): Product Catalog Workflow, R2 Product Image Lifecycle, Product Image Storage Quota, Unique Product Slugs, Subscription Entitlement Enforcement, Subscription Lifecycle Worker, Subscription Plan Management, Seeded Subscription Plans (+1 more)

### Community 129 - "Role Seeders"
Cohesion: 0.31
Nodes (4): upsertRoles(), PlatformRolesSeeder, upsertRolesMock, upsertRolesMock

### Community 130 - "TypeORM Compiler Configuration"
Cohesion: 0.22
Nodes (8): compilerOptions, module, moduleResolution, resolvePackageJsonExports, extends, ./tsconfig.json, ts-node, transpileOnly

### Community 131 - "Authentication Token Lifecycle"
Cohesion: 0.32
Nodes (8): Authentication and Authorization, Authentication Pipeline, Credential Issuance, Logout Token Revocation, Platform Login, Refresh Token Rotation, Resumable Store Registration, Tenant Login

### Community 134 - "Nest Build Configuration"
Cohesion: 0.29
Nodes (6): collection, compilerOptions, deleteOutDir, plugins, $schema, sourceRoot

### Community 135 - "API Architecture Documentation"
Cohesion: 0.29
Nodes (7): Caching and Performance, Database Design, Known Limitations, REST API Conventions, SaaS Commerce API, Security and Operations, Testing Strategy

### Community 140 - "Tenant Provisioning and RBAC"
Cohesion: 0.33
Nodes (6): Tenant Migration Runner, Platform RBAC Seeding, Seeded Role-Permission Matrix, Tenant RBAC Management, Tenant RBAC Seeding, Per-Schema DataSource Cache

### Community 141 - "Cart and Address Workflows"
Cohesion: 0.29
Nodes (4): Address Management Workflow, One Default Address Constraint, Cart Quantity and Line Limits, Cart Management Workflow

### Community 142 - "Public Storefront Catalog"
Cohesion: 0.29
Nodes (4): Category Management Workflow, Filtered Product Listing, Public Storefront Projection, Server Component Catalog Loading

### Community 145 - "Seeding Command Line"
Cohesion: 0.43
Nodes (6): CliArgs, main(), parseArgs(), resolveMode(), SeedMode, splitList()

### Community 146 - "Application Bootstrap Infrastructure"
Cohesion: 0.33
Nodes (6): Application Bootstrap, Configuration Validation, HTTP Security Setup, Application and TypeORM Logging, Public TypeORM DataSource, Tenant DataSource Reuse

### Community 147 - "Database Migration Operations"
Cohesion: 0.33
Nodes (3): Migration Generation Workflow, Platform and Tenant Migration Tracks, Migration Verification

### Community 148 - "Currency Approval Workflow"
Cohesion: 0.33
Nodes (5): Currency Change Workflow, Platform Currency Approval, Platform Currency Review, Platform Payment Oversight, Platform Administration Scope

### Community 149 - "User Response Formatting"
Cohesion: 0.33
Nodes (3): PermissionSummary, RoleSummary, UserResponse

### Community 151 - "RBAC Service Testing"
Cohesion: 0.50
Nodes (4): makeRepo(), MockRepo, service(), TENANT

### Community 152 - "Tenant Architecture Workflows"
Cohesion: 0.50
Nodes (4): Multi-Tenant Architecture, Tenant Registry Operations, Tenant Storage Accounting, Tenant Resolution Workflow

### Community 154 - "TypeScript Build Configuration"
Cohesion: 0.50
Nodes (3): exclude, extends, ./tsconfig.json

## Ambiguous Edges - Review These
- `Known Limitations` → `Platform and Tenant Migration Tracks`  [AMBIGUOUS]
  README.md · relation: conceptually_related_to

## Knowledge Gaps
- **175 isolated node(s):** `ADVANCED_ANALYTICS`, `ADVANCED_REPORTS`, `AUDIT_LOGS`, `COUPONS`, `CUSTOM_DOMAIN` (+170 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1258 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **42 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `Email Verification Guard` to 63 other communities, including `Tenant Provisioning and Management` and `Demo Catalog and Images`?**
  _High betweenness centrality (0.203) - this node is a cross-community bridge._
- **What connects `ADVANCED_ANALYTICS`, `ADVANCED_REPORTS`, `AUDIT_LOGS` to the rest of the system?**
  _175 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Tenant Provisioning and Management` be split into smaller, more focused modules?**
  _Cohesion score 0.04369538077403246 - nodes in this community are weakly interconnected._
- **Why does `TenantRef` connect `Subscription Entitlement Enforcement` to 33 other communities, including `Order Lifecycle Operations` and `Order Refund Processing`?**
  _High betweenness centrality (0.095) - this node is a cross-community bridge._
- **Should `Subscription Lifecycle Management` be split into smaller, more focused modules?**
  _Cohesion score 0.05028305028305028 - nodes in this community are weakly interconnected._
- **Why does `typeorm` connect `Tenant Database Provisioning` to 44 other communities, including `Subscription Refund Migration` and `Demo Catalog and Images`?**
  _High betweenness centrality (0.081) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Known Limitations` and `Platform and Tenant Migration Tracks`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
