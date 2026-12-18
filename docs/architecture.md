# ShopCore BD — System Architecture

## 1. Architectural Style & Tenets

ShopCore BD uses a **single-deployment modular monolith** backend paired with decoupled TypeScript frontends:

- **Backend API & Workers:** Django + Django REST Framework (DRF) + Celery + Redis + PostgreSQL.
- **Storefront:** Next.js (App Router, SSR/ISR for SEO & fast BD mobile loads).
- **Admin Dashboard:** React SPA (TypeScript) consuming generated OpenAPI client types.
- **Local Development:** Docker Compose (`web`, `admin`, `api`, `worker`, `beat`, `postgres`, `redis`) with zero cloud dependencies required locally.
- **No Microservices Day One:** Domain modules live in one Django repository with strict service boundaries, avoiding distributed-transaction overhead while keeping clean extraction seams.

```mermaid
flowchart LR
    Customer["Customer Browser"] --> Storefront["Next.js Storefront"]
    AdminUser["Staff / Owner"] --> AdminUI["React Admin SPA"]
    Storefront -->|"REST + OpenAPI"| API["Django + DRF Modular Monolith"]
    AdminUI -->|"REST + OpenAPI"| API
    PayGW["BD Payment Gateways / Webhooks"] --> API
    CourierGW["BD Couriers"] <--> Worker["Celery Workers & Beat"]
    API --> PG[("PostgreSQL (Primary + FTS + Outbox)")]
    API --> Redis[("Redis (Cache / Locks / Broker)")]
    Worker --> PG
    Worker --> Redis
    Worker -->|"CAPI Events"| Meta["Meta Conversions API"]
    Worker -->|"Primary / Fallback"| Notify["SMS & Email Providers"]
    API -.->|"Dev local / Prod S3"| Media["Object Storage"]
```

## 2. SaaS-Ready Seams (Single-Store First)

- Every core table includes a non-null `store_id` foreign key pointing to `Store`.
- Every HTTP request resolves `request.store` via a `StoreContext` middleware (defaulting to the single active store in v1 via host/header/default fallback).
- Service-layer queries, Redis cache keys (`scbd:{store_id}:...`), Celery task payloads, storage prefixes (`stores/{store_id}/...`), and `AuditLog` rows are always `store_id`-scoped.
- Multi-store onboarding, tenant billing, and per-tenant domain provisioning are deferred until SaaS expansion; no single-store assumption is baked into primary keys or unique constraints (unique constraints are scoped by `(store_id, ...)` such as `(store_id, sku)` and `(store_id, order_number)`).

## 3. Modular Monolith Package Layout

Each Django app owns its models and writes to its own tables exclusively through public Python service functions (no cross-module direct `.objects.create/update()` calls):

| Module | Responsibility |
| --- | --- |
| `tenancy` | `Store`, store settings, encrypted integration credentials, domain verification settings. |
| `accounts` | Custom `User`, RBAC roles/permissions, customer profiles, BD addresses. |
| `catalog` | Categories, brands, products, variants (fashion/cosmetics attributes), media, PostgreSQL FTS index. |
| `inventory` | Warehouses, `StockLevel`, `InventoryBatch` (batch/lot, mfg/expiry), FEFO allocation, `StockReservation`, `StockMovement`, near-expiry alerts, quarantine. |
| `cart` | Guest/auth carts, coupon validation, checkout session orchestration. |
| `orders` | Order snapshots, atomic order lifecycle state machine, timeline history. |
| `payments` | Payment gateway adapter registry, payment attempts, webhook verification/idempotency, reconciliation, manual check-status, refunds. |
| `shipping` | Bangladesh shipping zones/rates, unified courier provider interface, tracking sync. |
| `returns` | Item-level return requests, hygiene/opened-cosmetics validation, restock/quarantine disposition, partial refund trigger. |
| `notifications` | SMS/email templates, provider primary + fallback routing, delivery status & retry tracking. |
| `marketing` | Meta Pixel config, CAPI outbox consumer (`event_id` dedup), Meta catalog feed generator. |
| `cms` | Static pages, banners, SEO sitemap/JSON-LD helpers. |
| `reviews` | Verified-purchase reviews and moderation. |
| `audit` | Append-only `AuditLog`, secret redaction utilities, support/audit timeline queries. |
| `common` | `OutboxEvent`, `IdempotencyRecord`, BDT minor-unit helpers, correlation IDs, encryption helpers. |

## 4. Concurrency, Flash-Sale Race Handling & Atomic Transitions

High-demand cosmetics drops and flash sales require strict protection against overselling and split-brain state:

1. **Checkout Stock Reservation & Expiry:**
   - Entering checkout (or clicking "Place Order") creates/refreshes `StockReservation` rows with `expires_at = now + reservation_ttl_minutes` (configurable `StoreSetting`, default `15` minutes).
   - **Abandoned Checkout Release (Idempotent & Worker-Safe):** A Celery Beat task runs every minute inside `transaction.atomic()`, selecting expired `ACTIVE` reservations via `SELECT ... FOR UPDATE SKIP LOCKED` and guarding transitions with a conditional `ACTIVE -> EXPIRED` status check. Matching `StockLevel` and `InventoryBatch` rows are locked in deterministic UUID order before decrementing `reserved_qty` and writing `RELEASE` `StockMovement` rows, guaranteeing zero double-release under overlapping workers.
2. **Flash-Sale Row Locking & Deadlock Prevention:**
   - All stock reservation, deduction, and release operations execute inside `transaction.atomic()`.
   - Variants (and `InventoryBatch` rows for FEFO SKUs) are locked with `SELECT ... FOR UPDATE` in deterministic ascending UUID order so concurrent checkouts cannot deadlock or oversell.
   - Optional Redis per-variant semaphore/rate-limit protects the database during extreme flash-sale bursts, while PostgreSQL remains the sole source of truth for Available-to-Promise (`ATP = on_hand - reserved - quarantined`).
3. **FEFO Picking & Expiry Guard:**
   - Before reserving or allocating batch-tracked cosmetics, eligible `InventoryBatch` rows are filtered to `status IN ('ACTIVE', 'NEAR_EXPIRY')`, `(on_hand_qty - reserved_qty - quarantined_qty) > 0`, and `expiry_date > today + min_sellable_shelf_life_days` (explicitly excluding `EXPIRED`, `QUARANTINED`, and cutoff batches), ordered by `expiry_date ASC, received_at ASC` (`NULLS LAST`).
   - Application-layer filtering is backed by PostgreSQL partial/composite FEFO indexes and `CHECK` constraints (`on_hand_qty >= reserved_qty + quarantined_qty`, non-negative quantities).
4. **Atomic Order / Payment / Stock Transitions:**
   - Order placement, COD confirmation, online payment capture, cancellation, and item-level refunds run inside `transaction.atomic()` with explicit state-transition validators:
     - **COD Order Placement:** `StockReservation` converts to `COMMITTED` + `StockMovement(DEDUCT)` + `Order(CONFIRMED / PENDING_PAYMENT)` in one DB transaction.
     - **Online Payment Order Placement:** `Order(PENDING_PAYMENT)` holds `StockReservation(ACTIVE)` until payment succeeds; if payment fails/cancels or reservation expires, stock is released and order transitions to `CANCELLED` / `PAYMENT_FAILED`.
     - **Late Webhook / Reconciliation Race After Expiry:** If the gateway reports `PAID` after reservation expiry, the handler re-checks ATP inside `transaction.atomic()`: if stock is available, it atomically re-allocates and marks the order `CONFIRMED` / `PAID`; if stock is unavailable, the order transitions to `PAID_OUT_OF_STOCK_REVIEW` (`payment_status = PAID`) with **no automatic stock allocation**, fires an immediate finance/admin alert, and requires an audited customer-contact / refund / backorder resolution (`AuditLog` + `OrderStatusHistory`).
5. **Idempotency Keys:**
   - Checkout submission, payment initiation, refund execution, and webhook ingestion require or derive an `idempotency_key` stored in `IdempotencyRecord` with a request payload hash. Duplicate requests return the stored response or safely no-op.

## 5. Transactional Outbox & Async Jobs (Celery + Redis)

Side effects (Meta CAPI, SMS/email, courier booking/sync, webhooks) never run inside open DB transactions and are never lost if Redis blips:

1. Domain services write an `OutboxEvent` row in the **same PostgreSQL transaction** as the business state change.
2. After commit (via `transaction.on_commit` trigger plus periodic Celery Beat fallback sweeper), a Celery worker claims pending `OutboxEvent` rows using `SELECT ... FOR UPDATE SKIP LOCKED`.
3. Workers dispatch events to downstream handlers with exponential backoff, jitter, and `DEAD_LETTER` alerting after max retries.
4. **External HTTP Resilience (Payments, Couriers, SMS/Email, Meta CAPI):** All outbound provider calls enforce explicit connect/read timeouts, retries with exponential backoff and jitter on transient failures, HTTP `429` / `Retry-After` rate-limit handling, and circuit-breaker / `DEAD_LETTER` escalation during sustained downstream outages.

### Scheduled Celery Beat Jobs
- **Abandoned reservation releaser** (every 1 min, idempotent/lock-safe)
- **Outbox fallback sweeper** (every 1 min)
- **Near-expiry & expired batch scanner** (daily, `Asia/Dhaka` date): transitions `ACTIVE -> NEAR_EXPIRY` at `near_expiry_warning_days` (default `90`), transitions `ACTIVE/NEAR_EXPIRY -> QUARANTINED` (`quarantine_reason = MIN_SHELF_LIFE`) when `today < expiry_date <= today + min_sellable_shelf_life_days` (default `14`), and transitions to `EXPIRED` (`quarantine_reason = EXPIRED`) **only when `expiry_date <= today`** for quarantine/disposal; emits `ExpiryAlert`, `StockMovement`, and `AuditLog`.
- **Payment reconciliation job** (every 15–30 min): queries pending online `PaymentAttempt` records older than `payment_reconciliation_timeout_minutes` (default `10`) against gateway `check-status` API.
- **Courier tracking sync** (every 30–60 min): polls active non-terminal `Shipment` records via unified courier adapter.
- **Notification retry & fallback dispatcher** (every 2 min): retries failed SMS/email deliveries and switches to fallback provider when configured.
- **Meta catalog feed regenerator** (scheduled interval, configurable + manual admin refresh): updates cached catalog feed output.

## 6. Search, Media & Storage

- **Search (v1):** PostgreSQL `tsvector` + `GIN` index weighted across product title, brand, category, SKU, shade/color, fabric, and ingredients, combined with `pg_trgm` trigram similarity for typo tolerance.
- **Media Storage:** Django `storages` abstraction: local bind-mounted media directory in Docker Compose dev; S3-compatible object storage (bucket + CDN URL prefix) in staging/production via environment variables.
- **OpenAPI-First Contract:** `drf-spectacular` generates `openapi.yaml` / JSON schema; CI generates TypeScript API clients/types for both Next.js storefront and React admin so contract drift breaks the build early.

## 7. Security, Secret Encryption, Redaction & Observability

- **Secret Storage:** Admin-configured credentials (payment gateway merchant secrets, Meta CAPI access token, SMS/email API keys, courier tokens) are encrypted at rest before saving to PostgreSQL using an application-level encryption key sourced strictly from environment/secret manager (never committed to Git).
- **Masked Readbacks:** Admin APIs return only masked hints (e.g., `****7890`) and boolean `is_configured` flags—never plaintext secrets.
- **Universal Secret Redaction:** A shared `redact_secrets()` filter runs on structured application logs, Celery exception traces, `PaymentWebhookEvent` payload storage, `NotificationMessage` error summaries, and `AuditLog` `before_state` / `after_state` diffs. Redacted keys include `password`, `secret`, `token`, `access_token`, `capi_token`, `store_passwd`, `api_key`, `signature`, `authorization`, `otp`, and `cookie`.
- **Immutable Granular Audit Log:** `AuditLog` is append-only (application model forbids `update`/`delete`, and DB role in production omits `UPDATE`/`DELETE` on `audit_log`). Every price, stock, order, payment, refund, settings, RBAC, and secret-change event records `actor_id`, `actor_role`, `request_id`, `store_id`, timestamp, and redacted diff.
- **Auth, Session & Password Policy:** Password complexity/validation, hashing, and JWT/session lifetimes are **not** locked to arbitrary numbers in Phase 0; Phase 1 implements them following current Django and OWASP guidance and keeps lifetimes configurable where sensible.
- **Public Core vs. Private Operations Boundary:** All configuration secrets, `.env` files, private merchant SOPs, and production backups live outside the Git repository and are excluded via `.gitignore`.
