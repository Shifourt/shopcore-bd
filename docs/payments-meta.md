# ShopCore BD — Payments, Couriers, Notifications & Meta Integration Design

## 1. Bangladesh Payments Architecture

### 1.1 Rollout Strategy (Locked Decision)
1. **COD (Cash on Delivery):** Supported day one with optional phone/order verification and BD zone rules.
2. **Aggregator-First Online Payments:** First online payment adapter targets a Bangladesh aggregator (e.g., **SSLCommerz** or **aamarPay**) to cover cards, bKash, Nagad, and Rocket through one merchant agreement.
3. **Direct MFS Adapters (Future):** Direct **bKash** and **Nagad** adapters share the same `PaymentAdapter` interface and are enabled only if direct merchant credentials/approvals are obtained.

> **Important:** Do **not** hardcode or assume current gateway transaction fees, settlement windows, or merchant KYC requirements in design docs. Always **verify official provider documentation at integration time**.

### 1.2 Gateway Adapter Contract & Admin Configuration
Every payment provider implements a common interface:
- `initiate_payment(order, payment_attempt, callback_urls) -> RedirectPayload`
- `verify_webhook(request) -> VerifiedWebhookResult`
- `check_status(payment_attempt) -> GatewayStatusResult`
- `issue_refund(refund, payment_attempt) -> RefundResult`
- `test_connection(config) -> HealthResult`

**Admin Credential & Operational Fields (`IntegrationConfig`):**
- Enable/disable toggle (`is_enabled`) and environment mode (`SANDBOX` vs. `LIVE`)
- Merchant / Store ID (`public_config`)
- Secret keys / API passwords (`encrypted_secrets`, displayed masked in Admin UI, e.g. `****9102`)
- Auto-generated read-only Webhook/IPN URL and Success / Fail / Cancel callback URLs
- **"Test Connection"** button recording `last_tested_at` and `last_test_status`
- Searchable Payment Attempt & redacted Webhook Event logs

### 1.3 Payment Reliability, Security & Reconciliation
1. **Never Trust Browser Success:** A browser hitting `/callback/success` never marks an order `PAID`. Only verified server-to-server webhooks, gateway server validation queries (`check_status`), or reconciliation runs may mark a payment `PAID`.
2. **Signature & Server Verification:** Webhooks validate provider HMAC/signature headers and/or perform a server-to-server transaction validation call before altering state.
3. **Webhook Retry & Idempotency:** Every incoming webhook is persisted to `PaymentWebhookEvent` with a unique `dedup_hash` (`provider + provider_event_id / gateway_txn_id + status`). Duplicate deliveries return `200 OK` (`IGNORED_DUPLICATE`) without double-charging or double-deducting stock. Failed processing enters retry with backoff.
4. **Atomic Transitions:** Validating a `PAID` webhook inside `transaction.atomic()` updates `PaymentAttempt -> PAID`, `Order -> CONFIRMED`, commits `StockReservation -> COMMITTED`, writes `StockMovement(DEDUCT)`, appends `OrderStatusHistory`, and queues `OutboxEvent` (Meta CAPI `Purchase`, SMS/email receipt) in one transaction.
5. **Reconciliation Job & Race Handling:** A periodic Celery Beat job scans `PaymentAttempt` records stuck in `INITIATED`/`PENDING` past `StoreSetting.payment_reconciliation_timeout_minutes` (default `10`), calls `adapter.check_status()`, and heals missed webhooks atomically. If the gateway reports `PAID` after checkout reservation expiry and sellable stock is now unavailable, the order transitions to `PAID_OUT_OF_STOCK_REVIEW` (`payment_status = PAID`), **no automatic stock allocation occurs**, an urgent finance/admin alert is raised, and the customer-contact / refund / backorder resolution is recorded in `AuditLog` + `OrderStatusHistory`.
6. **Admin Manual `check-status` Action:** Finance/Support admins can click **"Check Gateway Status"** on any pending or disputed `PaymentAttempt` to run `adapter.check_status()` synchronously, reconcile state, and log an `AuditLog(PAYMENT)` entry.
7. **Partial / Item-Level Refunds:** Refunds link to `ReturnRequest` / `OrderItem` and `PaymentAttempt`, enforce `amount_paisa <= paid_paisa - refunded_paisa`, use gateway refund APIs when supported (or `MANUAL_MFS`/`BANK_TRANSFER` tracking for COD/manual payouts), and write immutable `REFUND` audit entries.

---

## 2. Unified Bangladesh Courier Provider Interface

### 2.1 Adapter Interface
All courier integrations (e.g., Steadfast, Pathao, RedX, Paperfly, plus a `ManualCourier` fallback) implement:
- `create_consignment(order, shipment) -> ConsignmentResult` (`consignment_id`, `tracking_code`)
- `get_tracking(shipment) -> CourierTrackingResult`
- `cancel_consignment(shipment) -> CancelResult`
- `parse_webhook(request) -> NormalizedCourierEvent` (when courier supports push webhooks)
- `test_connection(config) -> HealthResult`

### 2.2 Canonical Status Mapping & Tracking Sync
Heterogeneous courier status strings are mapped to ShopCore BD's canonical `Shipment.normalized_status`:

| Canonical Status | Triggered Order / Operational Effect |
| --- | --- |
| `PENDING_PICKUP` | Consignment booked; awaiting rider pickup. |
| `PICKED_UP` / `IN_TRANSIT` | Order transitions to `SHIPPED` if not already; customer tracking notification queued. |
| `OUT_FOR_DELIVERY` | Optional customer SMS/email heads-up. |
| `DELIVERED` | Order transitions to `DELIVERED`; for COD orders, marks COD collection pending/settled per finance policy; starts return window clock. |
| `PARTIAL_DELIVERY` | Flags order for support/finance partial settlement & item return check. |
| `RETURN_IN_TRANSIT` / `RETURNED` | Alerts warehouse for returned parcel intake & batch/seal inspection. |
| `ON_HOLD` / `CANCELLED` | Alerts support timeline for follow-up. |

A Celery Beat sync job polls active non-terminal shipments (`PENDING_PICKUP` through `RETURN_IN_TRANSIT`) and records deduplicated `ShipmentTrackingEvent` rows.

### 2.3 Courier Webhook Security & Idempotency
Not every Bangladesh courier supports HMAC signatures. For providers offering push webhooks:
- `CourierAdapter.parse_webhook(request)` verifies authenticity according to the provider's supported capability (**HMAC signature, shared secret/header token, OAuth/bearer token, or IP allowlist**), using secrets stored encrypted in `IntegrationConfig`.
- Incoming webhooks enforce replay/idempotency checks (provider event ID or payload hash + timestamp window) and persist a **secret-redacted raw event log** before updating `Shipment` and `ShipmentTrackingEvent`.

---

## 3. SMS & Email Notifications (Fallback & Delivery Tracking)

- **Provider Abstraction & Fallback:** Both SMS and Email configure a **Primary** provider and an optional **Fallback** provider in `IntegrationConfig`.
  - If the primary provider fails with a network/5xx/rate-limit/rejected error, the dispatcher logs the attempt and fails over to the secondary provider (or schedules an exponential-backoff retry).
- **Delivery Status Lifecycle:** Every outbound notification creates a `NotificationMessage` row tracking `QUEUED -> SENT -> DELIVERED` (via provider delivery webhook/poll where supported) or `RETRYING -> FAILED`, plus `provider_used`, `fallback_triggered`, `attempt_count`, and `next_retry_at`.
- **Secret & PII Hygiene:** OTP codes, auth tokens, and provider API keys are **never** written to `NotificationMessage.error_summary_redacted` or application logs; phone numbers/emails in operational logs are masked (`+88017****8901`).

---

## 4. Meta-Ready Integration (Pixel + CAPI + Catalog Feed)

### 4.1 Admin Configuration & Security
- Admin settings store: `pixel_id`, `capi_access_token` (encrypted at rest, displayed masked, **never sent to Next.js storefront or browser**), `test_event_code` (optional for Meta Events Manager testing), `domain_verification_code` (rendered as `<meta name="facebook-domain-verification" ...>`), and Catalog Feed toggle.

### 4.2 Events & Browser/Server Deduplication
Supported standard events:
`PageView`, `ViewContent`, `Search`, `AddToCart`, `InitiateCheckout`, `AddPaymentInfo`, `Purchase`, `CompleteRegistration`.

- **Deduplication & Hashing Rules:**
  1. **Deduplication:** For shared events (`ViewContent`, `Search`, `AddToCart`, `InitiateCheckout`, `AddPaymentInfo`, `Purchase`, `CompleteRegistration`), a single UUID `event_id` is generated and passed to **both** the browser Meta Pixel (`fbq('track', eventName, params, { eventID: event_id })`) and the backend `OutboxEvent` -> Celery Meta CAPI worker. Deduplication relies on matching `event_name` + `event_id` across browser and server, not `user_data` hashes.
  2. **Per-Field Customer Information Hashing:** Server CAPI payloads include `event_name`, `event_time`, `event_id`, `action_source: "website"`, `event_source_url`, `custom_data` (currency `"BDT"`, decimal `value` converted from `_paisa`, `content_ids` using `meta_catalog_id`), and `user_data`. Each customer-information field (`em`, `ph`, `fn`, `ln`, `ct`, `st`, `zp`, `country`; `external_id` recommended) is **normalized and SHA-256 hashed individually** per Meta CAPI customer-information rules (never concatenated together before hashing). **`fbp`, `fbc`, `client_ip_address`, and `client_user_agent` must never be hashed.** Exact Meta normalization/hashing specifications must be verified against official Meta documentation during Phase 5 integration.
  3. `MarketingEventLog` records every dispatch status (`PENDING | SENT | FAILED | SKIPPED`) for observability without exposing secrets.

### 4.3 Meta Catalog Feed
Generated from active `ProductVariant` + `StockLevel` / `InventoryBatch` data and served at `/api/v1/feeds/meta-catalog.csv`:
- **Generation & Caching:** Regenerated on a **configurable scheduled interval** via Celery Beat and on demand via an **Admin manual refresh** action, served from a **short-TTL cache** (exact Meta ingestion frequency is configurable—do not assume or invent a fixed Meta pull requirement).
- **Required fields:** `id` (stable `meta_catalog_id` / SKU), `title`, `description`, `availability` (`in stock` only when sellable ATP > 0 from non-expired/non-quarantined batches; otherwise `out of stock`), `condition` (`new`), `price` (e.g. `1499.00 BDT`), `sale_price` (when `compare_at_price_paisa > price_paisa`, regular price goes in `price` and active price in `sale_price`), `link` (canonical product URL with variant query), `image_link`, `brand`, `product_type` / category mapping.

---

## 5. Outbound Integration Resilience Standards

All external API calls across **Payments, Couriers, SMS/Email Notifications, and Meta CAPI** enforce:
- Explicit connect and read **timeouts** (never unbounded blocking requests).
- Retries with **exponential backoff and jitter** on transient network/5xx errors.
- **Rate-limit handling** (honoring `429` / `Retry-After` headers).
- **Circuit-breaker / dead-letter** (`DEAD_LETTER`) escalation and admin alerting when downstream providers experience sustained outages.
