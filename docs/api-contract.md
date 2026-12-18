# ShopCore BD — API Contract Design

## 1. Contract & Type-Generation Pipeline

- **OpenAPI-First:** Django REST Framework + `drf-spectacular` exposes `/api/schema/` (OpenAPI 3.1).
- **Generated TypeScript Types:** CI and local scripts generate TypeScript types and fetch clients directly from the OpenAPI schema for both the **Next.js Storefront** and **React Admin SPA**. No hand-maintained duplicate API DTOs.
- **Base Prefix:** `/api/v1/`
- **Money Format:** All monetary fields in JSON payloads are integers in **BDT paisa** (suffix `_paisa`). Frontends format `_paisa / 100` for display in BDT (`৳`).

## 2. Cross-Cutting API Conventions

### 2.1 Headers & Auth Policy
- `Authorization: Bearer <token>` (customer or admin JWT; or HttpOnly session cookie where configured; token lifetimes and password validation follow current Django/OWASP guidance in Phase 1 and remain configurable)
- `X-Guest-Token: <uuid>` (for anonymous cart / checkout continuity)
- `Idempotency-Key: <uuid>` (required on `POST` checkout order placement, payment initiation, and refund execution)
- `X-Request-Id: <uuid>` (returned on all responses for log/audit correlation)

### 2.2 Standard Error Envelope
```json
{
  "error": {
    "code": "INSUFFICIENT_SELLABLE_STOCK",
    "message": "Requested quantity exceeds available non-expired stock.",
    "details": {
      "variant_id": "01941f2a-...",
      "available_qty": 2
    },
    "request_id": "req_8f92c1..."
  }
}
```

### 2.3 Pagination & Filtering
- Cursor or `page`/`page_size` pagination (default `page_size=24`, max `100`) returning `{ "items": [...], "pagination": { "count": ..., "next": ..., "previous": ... } }`.

## 3. Storefront Public & Customer Endpoints

| Method & Path | Purpose | Notes |
| --- | --- | --- |
| `GET /api/v1/storefront/config` | Public store config | Store name, enabled payment methods, shipping zones, **Meta Pixel ID & domain verification** (never CAPI token or secrets). |
| `GET /api/v1/catalog/products` | List/filter products | Filters: `category`, `brand`, `size`, `color`, `shade`, `skin_type`, `hair_type`, `min_price_paisa`, `max_price_paisa`, `in_stock`, `q` (PostgreSQL FTS). |
| `GET /api/v1/catalog/products/{slug}` | Product detail | Includes variants, fashion/cosmetics attributes (`ingredients`, `fabric`, `authenticity_notes`), stock availability (`in_stock`, `low_stock`), SEO JSON-LD fields. |
| `GET /api/v1/catalog/categories` | Category tree | Active categories & counts. |
| `GET /api/v1/cart` | Fetch active cart | Validates variant prices and current ATP stock. |
| `POST /api/v1/cart/items` | Add/increment item | Checks sellable ATP (excluding expired/quarantined batches). |
| `PATCH /api/v1/cart/items/{id}` | Update qty | Removes on `qty=0`. |
| `POST /api/v1/cart/coupon` | Apply coupon | Returns itemized discount preview in `_paisa`. |
| `POST /api/v1/checkout/sessions` | Create/update checkout | Reserves stock via FEFO for `reservation_ttl_minutes`; calculates BD shipping zone rate. |
| `POST /api/v1/checkout/sessions/{id}/place-order` | Place order (`Idempotency-Key`) | Atomic order + stock + payment initiation; returns `order_number`, `payment_redirect_url` (if online), and `meta_event_id` for browser/server dedup. |
| `GET /api/v1/orders` | Customer order history | Authenticated customer's orders. |
| `GET /api/v1/orders/{order_number}` | Order & tracking timeline | Includes item-level status, courier tracking events, and payment status. |
| `POST /api/v1/orders/{order_number}/returns` | Request item-level return | Per-`order_item_id` qty, reason, `is_cosmetics_seal_intact`, evidence image upload keys. |
| `POST /api/v1/auth/register` / `login` | Customer auth | Email or BD `+880` phone + OTP/password; triggers `CompleteRegistration` CAPI `event_id`. |
| `GET /api/v1/feeds/meta-catalog.csv` | Meta catalog feed | Public (or signed token) cached/pre-generated feed with short TTL, stable variant IDs, availability, BDT price/sale price, brand, category, image link. |

## 4. Admin Back-Office Endpoints (RBAC-Protected)

| Module | Endpoints | Key Capabilities |
| --- | --- | --- |
| **Catalog** | `CRUD /api/v1/admin/products`, `/variants`, `/categories`, `/brands` | Manage fashion/cosmetics attributes, BDT `_paisa` prices (writes `PRICE` audit log), Meta catalog fields. |
| **Inventory & FEFO** | `POST /api/v1/admin/inventory/receipts` | Receive stock; requires `batch_code`, `manufacture_date`, `expiry_date` when `requires_batch_tracking=true`. |
| **Expiry Alerts & Quarantine** | `GET /api/v1/admin/inventory/batches`, `GET /api/v1/admin/inventory/expiry-alerts`, `POST /api/v1/admin/inventory/batches/{id}/quarantine` | Filter `NEAR_EXPIRY`/`QUARANTINED`/`EXPIRED` batches (including `quarantine_reason`); manually quarantine/release non-expired batches with `STOCK` audit log. |
| **Orders** | `GET /api/v1/admin/orders`, `POST /api/v1/admin/orders/{id}/status` | Granular order timeline, FEFO batch pick-list view, validated state transitions. |
| **Payments & Reconciliation** | `GET /api/v1/admin/payments/attempts`, `POST /api/v1/admin/payments/{id}/check-status`, `POST /api/v1/admin/payments/reconcile`, `GET /api/v1/admin/payments/webhooks` | Manual gateway `check-status` when webhook is missing/inconsistent; run reconciliation sweep; inspect redacted webhook logs. |
| **Returns & Refunds** | `GET /api/v1/admin/returns`, `POST /api/v1/admin/returns/{id}/review`, `POST /api/v1/admin/refunds` | Approve/reject per-item returns (opened-cosmetics policy check), set `restock_disposition`, execute item-level partial refund (`Idempotency-Key`). |
| **Couriers** | `POST /api/v1/admin/orders/{id}/shipments`, `POST /api/v1/admin/shipments/{id}/sync-tracking` | Book consignment via unified BD courier interface; sync tracking status on demand. |
| **Integrations & Settings** | `GET/PUT /api/v1/admin/integrations/{category}/{provider}`, `POST .../test-connection` | Configure Payment gateways, Couriers, SMS/Email primary+fallback, and Meta Pixel/CAPI. Secrets encrypted on write, returned **masked only**; writes `SETTINGS`/`SECRET` audit log. |
| **Meta Test & Feed Refresh** | `POST /api/v1/admin/integrations/meta/test-event`, `POST /api/v1/admin/integrations/meta/refresh-feed` | Sends server CAPI test event using `test_event_code`; manually triggers cached Meta catalog feed regeneration. |
| **Notifications** | `GET /api/v1/admin/notifications`, `POST /api/v1/admin/notifications/{id}/retry` | View SMS/email delivery status, fallback provider usage, and trigger manual retry. |
| **RBAC & Audit** | `CRUD /api/v1/admin/roles`, `GET /api/v1/admin/audit-logs` | Manage staff roles; query immutable secret-redacted audit logs by category, actor, target, and date range. |

## 5. Gateway Webhooks & Browser Redirect Endpoints

- `POST /api/v1/webhooks/payments/{provider}`: Server-to-server IPN/webhook receiver. Verifies gateway signature/validation API, records `PaymentWebhookEvent`, enforces idempotency, transitions `PaymentAttempt` + `Order` + `StockReservation` atomically.
- `GET|POST /api/v1/payments/{provider}/callback/{outcome}` (`success` | `fail` | `cancel`): Browser return handler. Redirects user to Storefront `/checkout/result?order=...` where Storefront polls `GET /api/v1/orders/{order_number}/payment-status`. **Never marks an order `PAID` from browser callback parameters alone.**
- `POST /api/v1/webhooks/couriers/{provider}`: Optional courier status push receiver. Verifies authenticity per provider's supported mechanism (HMAC, shared secret, OAuth/bearer token, or IP allowlist), stores webhook secrets encrypted, enforces replay/idempotency deduplication, logs secret-redacted raw payloads, and maps status via `CourierAdapter.parse_webhook()`.
