# ShopCore BD — Data Model Design

## 1. Global Data Conventions

1. **Primary Keys:** UUID (`UUIDField`, UUIDv7 or UUIDv4) on externally addressable entities to avoid enumerable IDs in URLs/APIs.
2. **SaaS-Ready Tenancy Seam:** Every business table carries `store_id` (`FK -> Store.id`, indexed). All unique business keys (SKU, slug, order number, coupon code, idempotency key) are composite-unique with `store_id`.
3. **Money & Currency (BDT Minor Units):** All monetary columns are `BIGINT` stored in **BDT paisa** (1 BDT = 100 paisa) and suffixed `_paisa` (e.g., `price_paisa = 149900` means ৳1,499.00). No floating-point (`float`/`double`) arithmetic is permitted for prices, discounts, shipping, taxes, payments, or refunds.
4. **Timestamps:** UTC `timestamptz` (`created_at`, `updated_at`) across all tables; rendered in `Asia/Dhaka` (`+06:00`) in admin/storefront UIs.
5. **Immutability:** `Order` snapshots, `StockMovement`, `PaymentWebhookEvent`, `OrderStatusHistory`, and `AuditLog` are append-only / immutable historical records.

## 2. Entity-Relationship Overview

```mermaid
erDiagram
    Store ||--o{ Product : owns
    Store ||--o{ Order : owns
    Store ||--o{ AuditLog : records
    Product ||--o{ ProductVariant : has
    ProductVariant ||--o{ StockLevel : tracks
    ProductVariant ||--o{ InventoryBatch : lots
    InventoryBatch ||--o{ StockReservation : allocates
    InventoryBatch ||--o{ StockMovement : logs
    Order ||--o{ OrderItem : contains
    Order ||--o{ PaymentAttempt : paid_via
    Order ||--o{ Shipment : shipped_via
    Order ||--o{ ReturnRequest : returns
    ReturnRequest ||--o{ ReturnItem : items
    OrderItem ||--o{ ReturnItem : referenced_by
    PaymentAttempt ||--o{ Refund : refunds
```

## 3. Domain Tables

### 3.1 Tenancy & Settings (`tenancy`)
- **`Store`**: `id`, `slug` (unique), `name`, `default_currency` (`BDT`), `timezone` (`Asia/Dhaka`), `is_active`, `created_at`.
- **`StoreSetting`**: `id`, `store_id`, `reservation_ttl_minutes` (default `15`), `near_expiry_warning_days` (default `90`), `min_sellable_shelf_life_days` (default `14`), `return_window_days` (default `7`, calendar days from delivery in `Asia/Dhaka` ending `23:59:59`), `payment_reconciliation_timeout_minutes` (default `10`), `cod_enabled`, `updated_at`. All threshold defaults are accepted configurable `StoreSetting` values.
- **`IntegrationConfig`**: `id`, `store_id`, `category` (`PAYMENT | COURIER | SMS | EMAIL | META`), `provider` (e.g., `sslcommerz`, `aamarpay`, `steadfast`, `pathao`, `meta`), `is_enabled`, `mode` (`SANDBOX | LIVE`), `public_config` (JSONB: non-secret IDs such as `pixel_id`, `store_id_merchant`, `webhook_url`, `test_event_code`), `encrypted_secrets` (Text/Binary Fernet-encrypted blob), `secret_hints` (JSONB: e.g. `{"api_secret": "****4821"}`), `last_tested_at`, `last_test_status`, `updated_at`. Unique `(store_id, category, provider)`.

### 3.2 Accounts & RBAC (`accounts`)
- **`User`**: `id`, `email` (nullable unique), `phone_e164` (nullable unique, `+880...`), `password_hash`, `is_staff`, `is_active`, `last_login_at`.
- **`Role`** & **`Permission`**: RBAC role definitions (`SUPER_ADMIN`, `CATALOG_MANAGER`, `INVENTORY_OPERATOR`, `SUPPORT_AGENT`, `FINANCE_MANAGER`) scoped by `store_id` via `UserRole(id, store_id, user_id, role_id)`.
- **`CustomerProfile`**: `id`, `store_id`, `user_id`, `full_name`, `phone_e164`, `marketing_opt_in`, `sms_opt_in`.
- **`CustomerAddress`**: `id`, `store_id`, `customer_id`, `label`, `recipient_name`, `phone_e164`, `division`, `district`, `thana_area`, `street_address`, `postal_code`, `is_default`.

### 3.3 Catalog & Fashion/Cosmetics Attributes (`catalog`)
- **`Category`**: `id`, `store_id`, `parent_id` (nullable FK), `name`, `slug`, `seo_title`, `seo_description`, `is_active`.
- **`Brand`**: `id`, `store_id`, `name`, `slug`, `logo_url`, `country_of_origin`.
- **`Product`**: `id`, `store_id`, `category_id`, `brand_id`, `title`, `slug`, `product_type` (`FASHION | COSMETICS | ACCESSORY`), `description`, `fabric` (nullable), `material` (nullable), `ingredients` (text, nullable), `skin_type` (enum/array, nullable), `hair_type` (enum/array, nullable), `authenticity_notes` (text, nullable), `requires_batch_tracking` (bool, default `true` for cosmetics), `is_hygiene_sealed` (bool), `meta_title`, `meta_description`, `status` (`DRAFT | ACTIVE | ARCHIVED`), `search_vector` (`tsvector`).
- **`ProductVariant`**: `id`, `store_id`, `product_id`, `sku` (unique per store), `barcode` (nullable), `title`, `size` (nullable), `color` (nullable), `color_hex` (nullable), `shade` (nullable), `volume_ml` (nullable int), `weight_g` (nullable int), `price_paisa`, `compare_at_price_paisa` (nullable), `cost_paisa` (nullable), `is_active`, `meta_catalog_id` (stable external ID).
- **`ProductMedia`**: `id`, `store_id`, `product_id`, `variant_id` (nullable), `image_url`, `alt_text`, `sort_order`, `is_primary`.
- **`Review`**: `id`, `store_id`, `product_id`, `variant_id` (nullable), `customer_id`, `order_item_id`, `rating` (1–5), `title`, `body`, `verified_purchase` (bool), `status` (`PENDING | APPROVED | REJECTED`), `created_at`.

### 3.4 Inventory, Cosmetics Batch/FEFO & Reservations (`inventory`)
Designed completely in Phase 0 even though operational UI/services land in Phase 2:

- **`Warehouse`**: `id`, `store_id`, `code`, `name`, `division`, `district`, `is_default`, `is_active`.
- **`StockLevel`**: `id`, `store_id`, `warehouse_id`, `variant_id`, `on_hand_qty` (int >= 0), `reserved_qty` (int >= 0), `quarantined_qty` (int >= 0).
  - **Invariant:** `on_hand_qty >= reserved_qty + quarantined_qty`.
  - **Sellable ATP:** `on_hand_qty - reserved_qty - quarantined_qty`.
  - Unique `(store_id, warehouse_id, variant_id)`.
- **`InventoryBatch`**: `id`, `store_id`, `warehouse_id`, `variant_id`, `batch_code` (lot number), `manufacture_date` (nullable date), `expiry_date` (nullable date, required when `product.requires_batch_tracking = true`), `received_at` (`timestamptz`), `on_hand_qty` (int >= 0), `reserved_qty` (int >= 0), `quarantined_qty` (int >= 0), `status` (`ACTIVE | NEAR_EXPIRY | QUARANTINED | EXPIRED | DEPLETED`), `quarantine_reason` (nullable: `MIN_SHELF_LIFE | EXPIRED | DAMAGED | ADMIN_HOLD | RETURNED_OPENED`), `supplier_ref`, `notes`.
  - **DB Constraints:** `CHECK (on_hand_qty >= 0 AND reserved_qty >= 0 AND quarantined_qty >= 0 AND on_hand_qty >= reserved_qty + quarantined_qty)`.
  - **FEFO Partial Index:** `(store_id, warehouse_id, variant_id, expiry_date ASC, received_at ASC)` `WHERE status IN ('ACTIVE', 'NEAR_EXPIRY') AND (on_hand_qty - reserved_qty - quarantined_qty) > 0`.
  - **Lifecycle Transitions & Blocking Rule (evaluated in store timezone `Asia/Dhaka`):**
    1. `ACTIVE -> NEAR_EXPIRY`: when `expiry_date <= today + near_expiry_warning_days` (default `90`) and `expiry_date > today + min_sellable_shelf_life_days`; batch remains sellable via FEFO and emits `ExpiryAlert(WARNING_90D)`.
    2. `ACTIVE / NEAR_EXPIRY -> QUARANTINED` (`quarantine_reason = MIN_SHELF_LIFE`): when `today < expiry_date <= today + min_sellable_shelf_life_days` (default `14`); **not yet `EXPIRED`**, but sellable-blocked/quarantined for normal sale. Unreserved stock moves to `quarantined_qty`, syncing `StockLevel.quarantined_qty` atomically and logging `StockMovement(QUARANTINE)`, `AuditLog`, and `ExpiryAlert(MIN_SHELF_LIFE_BLOCKED)`.
    3. `ACTIVE / NEAR_EXPIRY / QUARANTINED -> EXPIRED`: **only when `expiry_date <= today`** (expiry date reached/passed); unreserved stock is held in `quarantined_qty` (`quarantine_reason = EXPIRED`) for quarantine/disposal workflow, syncing `StockLevel.quarantined_qty` and logging `StockMovement(EXPIRE_BLOCK)`, `AuditLog`, and `ExpiryAlert(EXPIRED_BLOCKED)`.
    4. Application FEFO queries filter strictly to `status IN ('ACTIVE', 'NEAR_EXPIRY')`, `(on_hand_qty - reserved_qty - quarantined_qty) > 0`, and `expiry_date > today + min_sellable_shelf_life_days`—always excluding `EXPIRED`, `QUARANTINED`, and min-shelf-life-blocked batches.
- **`StockReservation`**: `id`, `store_id`, `warehouse_id`, `variant_id`, `batch_id` (nullable FK for non-batched SKUs; populated via FEFO for batched cosmetics), `checkout_session_id`, `order_id` (nullable), `qty` (> 0), `status` (`ACTIVE | COMMITTED | RELEASED | EXPIRED`), `expires_at`, `created_at`, `released_at`. Expiry sweeper uses row locks (`SELECT ... FOR UPDATE SKIP LOCKED`) and conditional `ACTIVE -> EXPIRED` updates so overlapping workers never double-release.
- **`StockMovement`** (immutable ledger): `id`, `store_id`, `warehouse_id`, `variant_id`, `batch_id` (nullable), `movement_type` (`RECEIPT | RESERVE | RELEASE | DEDUCT | RETURN_RESTOCK | QUARANTINE | EXPIRE_BLOCK | ADJUSTMENT`), `qty_delta`, `reference_type`, `reference_id`, `reason`, `actor_user_id` (nullable), `created_at`.
- **`ExpiryAlert`**: `id`, `store_id`, `batch_id`, `alert_level` (`WARNING_90D | MIN_SHELF_LIFE_BLOCKED | EXPIRED_BLOCKED`), `acknowledged_by` (nullable), `acknowledged_at` (nullable), `created_at`.

### 3.5 Cart, Coupons & Checkout (`cart`)
- **`Cart`**: `id`, `store_id`, `customer_id` (nullable), `guest_token_hash` (nullable), `coupon_code` (nullable), `status` (`ACTIVE | CONVERTED | ABANDONED`), `expires_at`.
- **`CartItem`**: `id`, `store_id`, `cart_id`, `variant_id`, `qty`, `added_at`. Unique `(cart_id, variant_id)`.
- **`Coupon`**: `id`, `store_id`, `code` (unique case-insensitive per store), `discount_type` (`PERCENT | FIXED_BDT | FREE_SHIPPING`), `discount_value` (bps or paisa), `max_discount_paisa`, `min_order_paisa`, `usage_limit_total`, `usage_limit_per_customer`, `starts_at`, `ends_at`, `is_active`.
- **`CouponRedemption`**: `id`, `store_id`, `coupon_id`, `order_id`, `customer_id`, `discount_applied_paisa`, `created_at`.
- **`CheckoutSession`**: `id`, `store_id`, `cart_id`, `customer_id` (nullable), `idempotency_key`, `shipping_zone_id`, `shipping_address_snapshot` (JSONB), `payment_method` (`COD | ONLINE_AGGREGATOR | BKASH_DIRECT | NAGAD_DIRECT`), `status` (`OPEN | RESERVED | COMPLETED | EXPIRED | ABANDONED`), `reservation_expires_at`.

### 3.6 Orders & Snapshots (`orders`)
- **`OrderSequence`**: `id`, `store_id`, `sequence_year` (int), `last_value` (`BIGINT`, default `0`). Unique `(store_id, sequence_year)`. Concurrency-safe order number allocator increments `last_value` atomically (`UPDATE ... RETURNING` / `SELECT ... FOR UPDATE`) and formats `order_number` (e.g. `SC-2026-000123`, zero-padded to minimum 6 digits and expanding naturally beyond `999999` without failing).
- **`Order`**: `id`, `store_id`, `order_number` (`UNIQUE (store_id, order_number)`), `customer_id` (nullable for guest), `status` (`PENDING_PAYMENT | CONFIRMED | PACKING | SHIPPED | DELIVERED | PARTIALLY_RETURNED | RETURNED | CANCELLED | PAYMENT_FAILED | PAID_OUT_OF_STOCK_REVIEW`), `payment_status` (`UNPAID | PENDING | PAID | PARTIALLY_REFUNDED | REFUNDED | FAILED`), `fulfillment_status` (`UNFULFILLED | PACKED | SHIPPED | DELIVERED`), `subtotal_paisa`, `discount_paisa`, `shipping_paisa`, `tax_paisa`, `grand_total_paisa`, `paid_paisa`, `refunded_paisa`, `customer_snapshot` (JSONB), `shipping_address_snapshot` (JSONB), `coupon_snapshot` (JSONB, nullable), `placed_at`.
- **`OrderItem`**: `id`, `store_id`, `order_id`, `product_id`, `variant_id`, `product_title_snapshot`, `variant_title_snapshot`, `sku_snapshot`, `unit_price_paisa`, `qty`, `discount_paisa`, `line_total_paisa`, `batch_allocations_snapshot` (JSONB list of `{batch_id, batch_code, expiry_date, qty}`), `item_status` (`ORDERED | PACKED | SHIPPED | DELIVERED | RETURN_REQUESTED | RETURNED | REFUNDED | CANCELLED`).
- **`OrderStatusHistory`**: `id`, `store_id`, `order_id`, `from_status`, `to_status`, `actor_type` (`SYSTEM | CUSTOMER | ADMIN | WEBHOOK | COURIER`), `actor_id`, `note`, `created_at`.

### 3.7 Payments, Webhooks, Reconciliation & Refunds (`payments`)
- **`PaymentAttempt`**: `id`, `store_id`, `order_id`, `provider` (`COD | SSLCOMMERZ | AAMARPAY | BKASH | NAGAD`), `mode` (`SANDBOX | LIVE`), `idempotency_key`, `amount_paisa`, `status` (`INITIATED | PENDING | PAID | FAILED | CANCELLED | EXPIRED`), `gateway_session_id`, `gateway_txn_id`, `verified_via` (`NONE | WEBHOOK | MANUAL_CHECK | RECONCILIATION | COD_DELIVERY`), `raw_status_code`, `created_at`, `settled_at`.
- **`PaymentWebhookEvent`**: `id`, `store_id`, `provider`, `provider_event_id`, `dedup_hash` (unique per store+provider), `signature_valid` (bool), `payload_redacted` (JSONB), `processing_status` (`RECEIVED | PROCESSED | IGNORED_DUPLICATE | REJECTED_SIGNATURE | FAILED`), `attempt_count`, `error_message`, `received_at`, `processed_at`.
- **`PaymentReconciliationRun`** & **`PaymentReconciliationItem`**: tracks scheduled reconciliation sweeps, gateway status fetched vs. local status, auto-healed discrepancies, and items escalated for manual finance review.
- **`Refund`**: `id`, `store_id`, `order_id`, `payment_attempt_id` (nullable for manual bank/MFS refund on COD), `return_request_id` (nullable), `amount_paisa`, `refund_method` (`GATEWAY_API | MANUAL_MFS | BANK_TRANSFER | STORE_CREDIT`), `status` (`REQUESTED | APPROVED | PROCESSING | SUCCEEDED | FAILED`), `gateway_refund_id`, `idempotency_key`, `reason`, `approved_by`, `processed_at`.

### 3.8 Shipping & Bangladesh Couriers (`shipping`)
- **`ShippingZone`**: `id`, `store_id`, `name` (e.g. `Dhaka Metro`, `Dhaka Suburbs`, `Outside Dhaka`), `districts` (JSONB/array), `is_active`.
- **`ShippingRate`**: `id`, `store_id`, `zone_id`, `label`, `flat_rate_paisa`, `free_shipping_min_order_paisa` (nullable), `cod_fee_paisa` (default `0`), `estimated_days_min`, `estimated_days_max`.
- **`Shipment`**: `id`, `store_id`, `order_id`, `provider` (`STEADFAST | PATHAO | REDX | PAPERFLY | MANUAL`), `consignment_id`, `tracking_code`, `raw_provider_status`, `normalized_status` (`PENDING_PICKUP | PICKED_UP | IN_TRANSIT | OUT_FOR_DELIVERY | DELIVERED | PARTIAL_DELIVERY | RETURN_IN_TRANSIT | RETURNED | CANCELLED | ON_HOLD`), `cod_amount_paisa`, `last_synced_at`, `delivered_at`.
- **`ShipmentTrackingEvent`**: `id`, `store_id`, `shipment_id`, `raw_status`, `normalized_status`, `location`, `description`, `occurred_at`, `created_at`.

### 3.9 Item-Level Returns (`returns`)
- **`ReturnRequest`**: `id`, `store_id`, `order_id`, `customer_id`, `return_number`, `status` (`REQUESTED | UNDER_REVIEW | APPROVED | REJECTED | PICKUP_SCHEDULED | RECEIVED | REFUNDED | CLOSED`), `customer_notes`, `admin_notes`, `reviewed_by`, `created_at`. Return window eligibility is evaluated against `StoreSetting.return_window_days` (default `7` calendar days from delivery date in `Asia/Dhaka`, ending `23:59:59 +06:00`).
- **`ReturnItem`**: `id`, `store_id`, `return_request_id`, `order_item_id`, `qty`, `reason_code` (`DAMAGED_IN_TRANSIT | EXPIRED_ON_ARRIVAL | WRONG_ITEM | DEFECTIVE | SIZE_FIT | CHANGE_OF_MIND`), `is_cosmetics_seal_intact` (nullable bool), `evidence_urls` (JSONB list), `eligibility_decision` (`ELIGIBLE | REJECTED_OPENED_COSMETICS | REJECTED_OUTSIDE_WINDOW`), `restock_disposition` (`PENDING | RESTOCK | QUARANTINE_DAMAGED | QUARANTINE_OPENED | DISCARD`), `refund_amount_paisa`, `status` (`REQUESTED | APPROVED | REJECTED | RECEIVED | REFUNDED`).

### 3.10 Notifications, Marketing, Outbox, Idempotency & Audit (`notifications`, `marketing`, `common`, `audit`)
- **`NotificationMessage`**: `id`, `store_id`, `channel` (`SMS | EMAIL`), `template_key`, `recipient_masked`, `recipient_hash`, `provider_primary`, `provider_used`, `fallback_triggered` (bool), `status` (`QUEUED | SENT | DELIVERED | FAILED | RETRYING`), `attempt_count`, `max_attempts`, `next_retry_at`, `provider_message_id`, `error_summary_redacted`, `created_at`, `delivered_at`.
- **`MarketingEventLog`**: `id`, `store_id`, `platform` (`META`), `event_name`, `event_id`, `action_source` (`website`), `order_id` (nullable), `capi_status` (`PENDING | SENT | FAILED | SKIPPED`), `http_status`, `attempts`, `created_at`.
- **`OutboxEvent`**: `id`, `store_id`, `aggregate_type`, `aggregate_id`, `event_type`, `payload` (JSONB, secret-free), `status` (`PENDING | PROCESSING | DONE | DEAD_LETTER`), `attempts`, `available_at`, `created_at`.
- **`IdempotencyRecord`**: `id`, `store_id`, `scope`, `idempotency_key`, `request_hash`, `response_status`, `response_body`, `expires_at`. Unique `(store_id, scope, idempotency_key)`.
- **`AuditLog`** (append-only, immutable): `id`, `store_id`, `actor_user_id` (nullable), `actor_type` (`ADMIN | CUSTOMER | SYSTEM | WORKER | WEBHOOK`), `actor_role`, `event_category` (`PRICE | STOCK | ORDER | PAYMENT | REFUND | SETTINGS | SECRET | RBAC | COURIER | RETURN`), `event_action`, `target_type`, `target_id`, `before_state_redacted` (JSONB), `after_state_redacted` (JSONB), `metadata_redacted` (JSONB), `request_id`, `ip_address`, `created_at`.
