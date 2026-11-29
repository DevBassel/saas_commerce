```mermaid
flowchart TD
    Browser["Storefront / SEO crawler<br/>Host: my-store.APP_ROOT_DOMAIN"] --> MW["TenantMiddleware<br/>subdomain -> tenant + AsyncLocalStorage"]
    MW --> TG{"TenantGuard — runs even for @Public routes"}
    TG -->|"no identifier / unknown tenant"| ERR["400 Tenant not resolvable / 404 Tenant not found"]
    TG -->|"resolved ACTIVE tenant"| CTRL["StorefrontController<br/>GET /api/v1/store/info<br/>GET /api/v1/store/categories"]
    CTRL -->|"info"| INFO["{ name, slug, currency }<br/>from req.tenant — no database reads"]
    CTRL -->|"categories"| CS["CategoriesService.findStorefrontOptions(tenant)<br/>active categories projected to { id, name }"]
    CS --> CDB[("PostgreSQL tenant schema<br/>categories")]
```

```mermaid
flowchart TD
    subgraph PUBLIC["Public tenant-scoped catalog (@Public, TenantGuard still resolves the tenant)"]
        PP["GET /products, GET /products/:id"] --> PS["ProductsService<br/>reads tenant schema via x-tenant-slug / subdomain"]
        SC["GET /store/categories"] --> CSF["CategoriesService.findStorefrontOptions<br/>active only, ordered by name then id"]
    end

    subgraph AUTH["Authenticated catalog management (no @Public)"]
        CC["GET /categories, GET /categories/:id<br/>+ category and product writes"] --> GUARD["JwtGuard + PermissionGuard<br/>products:read / categories:read / ..."]
        GUARD --> CS["CategoriesService / ProductsService"]
    end

    PS --> DB[("PostgreSQL tenant schema<br/>products, product_images, categories")]
    CSF --> DB
    CS --> DB
```

`GET /store/categories` is additive and intentionally uncached (no `@CacheResponse`), so the response
interceptor emits `Cache-Control: private, no-store` and `X-Cache: BYPASS`. It exposes only active
category IDs and names; it does not make the protected `/categories` management routes public.

The storefront application (`apps/store-frontend`) renders `/products` in a Server Component. It
resolves the tenant from the trusted `x-tenant-slug` header, then loads `/store/categories` and the
filtered `/products` envelope concurrently through a request-local anonymous Axios instance that
sends only that tenant header — no session token or cookies. Filter state lives in the URL. Browser
code still calls the backend directly for authenticated cart/order/payment flows.

## Hero slide management

`StorefrontModule` owns both hero slide controllers. A store starts with no slides. To publish a
slide, create a draft, upload its image, then activate it. Replacing an image preserves activation;
deleting an image deactivates the slide. The API does not seed any default slides.

### Dashboard API

Base: `/api/v1/store/hero-slides`. Every route requires a verified tenant user and a tenant-matching
bearer token. Both permissions are seeded for `STORE_OWNER` and `ADMIN`, neither for `CUSTOMER`.
Management reads require `hero-slides:read`; mutations require `hero-slides:manage`. The server
derives the schema from resolved tenant context, never from a body field.

| Method and path | Request | Result |
| --- | --- | --- |
| `GET /` | None | All slides, including drafts, in display order. |
| `GET /:id` | Slide UUID | One management slide; `404` if not in this store. |
| `POST /` | JSON: `title`, `paragraph`, optional `buttons` and `sortOrder` | `201` with the draft. Defaults: `buttons: []`, `sortOrder: 0`, `isActive: false`, `backgroundImage: null`. |
| `PATCH /:id` | At least one create field | Updated slide. Omitted fields keep their values. |
| `PATCH /:id/status` | `{"isActive":true}` or `{"isActive":false}` | Updated slide. Activation without an image returns `409 HERO_SLIDE_IMAGE_REQUIRED`. |
| `PATCH /reorder` | `{"slideIds":[...]}` | Ordered management list. Supply every current slide UUID exactly once, including drafts. Positions start at zero; invalid orders change nothing. |
| `POST /upload-image` | `multipart/form-data`: `slideId` and one binary `file` | `201` with the updated slide. Use the same endpoint for initial upload and replacement. |
| `DELETE /:id/image` | None | Updated inactive slide with `backgroundImage: null`. |
| `DELETE /:id` | None | `{"deleted":true}`. The associated object is removed or queued for retry. |

Slide IDs are UUIDv4. Titles and paragraphs are required, trimmed, and limited to 255 and 4,000
characters. `sortOrder` is a JSON integer from 0 through 2,147,483,647. The storefront interface
supports zero, one, or two buttons. Each button requires a nonblank label (up to 80 characters), a
root-relative `href` (up to 2,048 characters), and `variant: "default"` or `"outline"`. Query
strings and fragments are allowed; external URLs, protocol-relative links, whitespace, and
backslashes are not. Unknown fields, including image URLs, storage keys, and tenant IDs, are rejected.

### Public API

`GET /api/v1/storefront/hero-slides` requires a resolved active tenant, not a token. Use the store
subdomain or the existing tenant header. The API returns only active slides, ordered by `sortOrder`
and then `id` for ties. It returns `{"data":[]}` when none are active. The response excludes keys,
byte counts, activation state, and timestamps.

```json
{
  "data": [{
    "id": "648adc3f-72dd-493c-a63c-f2adfab1ce53",
    "title": "New arrivals",
    "paragraph": "Discover the latest products.",
    "backgroundImage": "https://cdn.example.com/tenants/tenant_demo/storefront/hero-slides/648adc3f-72dd-493c-a63c-f2adfab1ce53/6cfedf3a-b646-47e6-a90b-26523ffe1f08.webp",
    "buttons": [{"label":"Shop now","href":"/products","variant":"default"}],
    "sortOrder": 0
  }]
}
```

### Persistence and rollout

If upgrading from a version that caches slides, drain all replicas of that version before running
`pnpm --filter saas_store_api migration:run:tenants`: those replicas require the old revision table.
For a built deployment, `migration:run:prod` runs both migration tracks. Boot seeding grants the
new permissions to active tenants; new registration uses the same tenant migration and role seeds.
If an inactive store missed boot seeding, run the existing tenant permission and role seeders after
reactivating it. No new runtime environment variables or platform migrations are required.

The [tenant migration](../../database/migrations/tenant/1795903000000-AddHeroSlides.ts) creates
`hero_slides` with a UUID primary key, JSONB buttons, timestamps, a display-order index, and unique
image keys. Database checks prevent active slides without an image. `image_size_bytes` records the
optimized size for quota accounting, not the submitted size. `hero_slide_image_cleanup` retains
pending image keys. The [follow-up migration](../../database/migrations/tenant/1795908600000-RemoveHeroSlideFeed.ts)
removes only the obsolete cache metadata, preserving both tables and their contents. No binary or
Base64 image data is written to PostgreSQL.

### Storage and caching

The existing `R2ImageOptimizerService` decodes a single static JPEG, PNG, or WebP and verifies the
declared MIME against its content. It rejects corrupt files, unsupported types, animation, and input
over 40,000,000 pixels. `MAX_FILE_SIZE` also limits the original bytes (`413` if exceeded). The
banner preset fits within 1,920 by 1,080 pixels without enlargement; WebP output is at most 500 KiB.
`R2Service` uploads to `tenants/{schemaName}/storefront/hero-slides/{slideId}/{uuid}.webp` and
derives the public URL from `R2_PUBLIC_URL`.

PostgreSQL and R2 cannot commit together. The API records the candidate key before uploading,
locks the slide during replacement, and commits the new reference, quota delta, and displaced-key
cleanup together. If a confirmed PUT is followed by a database failure, cleanup rechecks committed
state before deleting anything. A lost COMMIT acknowledgement therefore cannot delete a live image.
A storage outage returns `503 HERO_IMAGE_UPLOAD_UNAVAILABLE`; a possibly accepted PUT gets a grace
period rather than an immediate DELETE. No delete is issued for another store's key or a live key.

Failed deletes remain in the database. The worker checks up to 50 due keys per provisioned tenant
every five minutes, including inactive stores. Retry delays increase from one minute to one hour.
The worker uses a short-lived connection rather than evicting request pools. Removing a slide from
the feed does not revoke copies of its immutable image already held by a browser or CDN.

Both the public list and management endpoints bypass Redis. A public request reads active slides
directly from its tenant's `hero_slides` table and returns `Cache-Control: private, no-store`.
Reordering locks only that tenant's slide table for the transaction, so concurrent writes cannot
change the list between validation and update. Storefront reads can continue during a reorder.

### Verification

HTTP tests cover tenant access, active-only responses and uncached reads. The PostgreSQL lifecycle
tests cover concurrent reorders and inserts, image cleanup, quota rollback, and lost PUT and COMMIT
acknowledgements. They use real Sharp conversion and a mocked S3 transport, not a live R2 bucket.

To repeat the live lifecycle suite, point `HERO_SLIDES_TEST_DATABASE_URL` at a disposable PostgreSQL
server whose test role can create databases. The suite creates and drops its own random database.
Run `pnpm --filter saas_store_api test:integration --runInBand`. Run unit tests with
`pnpm --filter saas_store_api test --runInBand`.

### Changed files

Created under `apps/api/src/modules/storefront/`:

- `manage-hero-slides.controller.ts`, `public-hero-slides.controller.ts`, `hero-slides.service.ts`
- `hero-slide-images.service.ts`, `hero-slide-image-cleanup.worker.ts`
- `dto/hero-slide.dto.ts`, `constants/hero-slide-permissions.enum.ts`
- `entities/hero-slide.entity.ts`, `entities/hero-slide-image-cleanup.entity.ts`
- `specs/hero-slide-http.spec.ts`, `specs/hero-slide-storage.spec.ts`, `specs/hero-slide-image-cleanup.worker.spec.ts`, `specs/integration/hero-slide-lifecycle.spec.ts`

Tenant migrations: `1795903000000-AddHeroSlides.ts` and `1795908600000-RemoveHeroSlideFeed.ts`.

Modified files, relative to `apps/api/`:

- `src/modules/storefront/storefront.module.ts`, `src/modules/storefront/workflow.md`, `AGENTS.md`
- `src/common/constants/PermissionKey.enum.ts`, `src/modules/rbac/constants/seed-data.ts`
- `src/common/storage/image-optimizer.service.ts`, `src/common/storage/r2.service.ts`
- `src/modules/tenants/utils/tenant-entities.ts`, `src/modules/tenants/tenant.service.ts`, `src/modules/tenants/services/tenant-manager.service.ts`
- `src/modules/tenants/specs/tenant.service.spec.ts`, `src/modules/tenants/specs/services/tenant-manager.service.spec.ts`
- `src/database/MIGRATIONS.md`, `test/verify-typeorm-migrations.ts`
