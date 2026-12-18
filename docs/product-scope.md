# ShopCore BD — Product Scope

## 1. Vision & Positioning

**ShopCore BD** is a single-store-first, SaaS-ready modular monolith e-commerce platform built for Bangladesh retail. The reference demo store targets **Fashion & Cosmetics**, combining apparel variant management with strict cosmetics batch, expiry, authenticity, and hygiene-aware return rules.

- **Day-1 operating model:** Single storefront + single admin back-office scoped to one primary store (`store_id`).
- **SaaS-ready seams:** Every core domain record carries `store_id` and per-store configuration boundaries so future multi-store SaaS expansion does not require rewriting schemas or service interfaces.
- **Public Core vs. Private Operations:** Generic platform code, demo catalog/seed fixtures, documentation, and tests are designed to be safe for public release. Store `.env` files, payment/Meta/SMS/courier secrets, real customer/order PII, production infra access, and private merchant SOPs remain strictly out of the repository.

## 2. Storefront & Back-Office Feature Scope

| Area | Capabilities |
| --- | --- |
| **Catalog & Variants** | Hierarchical categories, brands, collections, rich product descriptions, SEO metadata, variant matrices (size, color, shade, volume), per-variant SKU/barcode, BDT minor-unit pricing (`price_paisa`, `compare_at_price_paisa`), media gallery. |
| **Inventory & Cosmetics FEFO** | Multi-location-ready stock records (default warehouse v1), Stock Movements ledger, checkout reservations with expiry/abandoned release, batch/lot tracking with manufacture & expiry dates, FEFO picking, near-expiry alerts, expired-stock blocking & quarantine. |
| **Search & Merchandising** | PostgreSQL Full-Text Search (typos/synonyms/ranking via `tsvector`/`pg_trgm`) first; facets for category, brand, price range, size, color/shade, skin/hair type, in-stock status; CMS landing pages & hero banners. |
| **Cart & Checkout** | Persistent guest/authenticated cart, BDT minor-unit totals, coupon application, Bangladesh shipping zone calculation, atomic checkout reservation & order placement, flash-sale concurrency protection, idempotent checkout submission. |
| **Orders & Fulfillment** | Immutable order item/address/price/tax/shipping snapshots, atomic order/payment/stock state transitions, COD confirmation workflow, split/partial fulfillment readiness, invoice generation, timeline tracking. |
| **Payments** | COD + aggregator-first online payment adapter (e.g., SSLCommerz or aamarPay), future direct bKash/Nagad adapters, admin credential & sandbox/live toggles, webhook signature verification, idempotency, reconciliation job, admin manual `check-status` action. |
| **Shipping & BD Couriers** | Bangladesh division/district/zone shipping rules, free-shipping thresholds, unified courier provider interface, booking/consignment creation, normalized status mapping, periodic & webhook tracking sync. |
| **Returns & Partial Refunds** | Item-level return/refund requests and admin approvals (e.g., refunding one damaged cosmetics item while remaining items stay `DELIVERED`), opened-cosmetics hygiene rules, return-to-stock vs. quarantine/write-off disposition, gateway/manual refund ledger. |
| **Customers & Auth** | Customer registration/login (email and/or BD phone `+880`), saved addresses, order history, return requests, wishlist/saved items, profile & consent preferences. Auth, session/token lifetimes, and password policy follow current Django/OWASP guidance in Phase 1 and remain configurable where sensible. |
| **Coupons & Promotions** | Percentage, fixed-BDT, and free-shipping coupons; minimum spend, usage limits (global & per-customer), validity windows, category/product/brand inclusion rules. |
| **Reviews & Ratings** | Verified-purchase product reviews, moderation queue, star ratings, shade/skin-type helpful context tags on cosmetics reviews. |
| **CMS & SEO** | Static pages (About, Return Policy, Authenticity Guarantee, Privacy, Terms), dynamic URL slugs, OpenGraph/Twitter meta tags, canonical URLs, JSON-LD `Product` schema, XML sitemap. |
| **Notifications** | Transactional SMS (Bangladesh gateway adapter with primary + fallback provider) and email notifications for OTP/auth, order confirmation, payment receipt, courier dispatch/delivery, refund, and near-expiry admin alerts; per-message delivery status and retry tracking. |
| **Marketing & Analytics** | Admin-configured Meta Pixel + Conversions API (CAPI) with browser/server `event_id` deduplication, Meta catalog feed export, internal funnel/revenue/inventory dashboards. |
| **RBAC & Immutable Audit Log** | Role-Based Access Control (Owner/SuperAdmin, Catalog Manager, Inventory/Warehouse Operator, Order/Support Agent, Finance/Auditor) and an append-only audit log covering price, stock, order, payment, refund, settings, and secret-change events with secret redaction. |

## 3. Fashion & Cosmetics Domain Specifics

### 3.1 Attribute Model
- **Fashion attributes:** `size` (XS–XXL, numeric, free size), `color` (name + hex swatch), `fabric` (e.g., cotton, muslin, georgette, linen), `material` / care instructions, fit/cut notes.
- **Cosmetics attributes:** `shade` (name + swatch/undertone), `volume` / `weight` (ml / g), `ingredients` (full INCI/ingredient text), `skin_type` (oily, dry, combination, sensitive, all), `hair_type` (dry, frizzy, color-treated, scalp-care, all), `authenticity_notes` (importer/batch verification guidance, seal instructions, country of origin).

### 3.2 Cosmetics Batch, Expiry & FEFO Policy (Modeled in Phase 0, Implemented in Phase 2)
1. **Batch/Lot Tracking:** Cosmetics SKUs flagged `requires_batch_tracking = true` must receive stock into named `InventoryBatch` records carrying `batch_code`, `manufacture_date`, `expiry_date`, `quantity_on_hand`, `quantity_reserved`, `quantity_quarantined`, `status` (`ACTIVE`, `NEAR_EXPIRY`, `QUARANTINED`, `EXPIRED`, `DEPLETED`), and `quarantine_reason` (`MIN_SHELF_LIFE`, `EXPIRED`, `DAMAGED`, `ADMIN_HOLD`, `RETURNED_OPENED`). Non-perishable fashion SKUs may omit expiry dates while still using the unified `StockLevel` / `StockMovement` ledger.
2. **FEFO (First Expired, First Out) Picking:** During checkout reservation and warehouse pick-list allocation, eligible `ACTIVE` and `NEAR_EXPIRY` batches with `expiry_date > today + min_sellable_shelf_life_days` (default `14`) are allocated in ascending order of `expiry_date` (`NULLS LAST`, tie-broken by `received_at`). `EXPIRED`, `QUARANTINED`, and min-shelf-life-blocked batches are always excluded.
3. **Status Transitions & Near-Expiry Alerts:** A daily scheduled job (evaluated in `Asia/Dhaka` timezone) transitions `ACTIVE -> NEAR_EXPIRY` when `expiry_date <= today + near_expiry_warning_days` (configurable `StoreSetting`, default `90`) while `expiry_date > today + min_sellable_shelf_life_days`, emitting alerts for Merchandising/Inventory admins.
4. **Min-Shelf-Life Quarantine vs. Expired Blocking:**
   - **Min-shelf-life block (not yet expired):** When `today < expiry_date <= today + min_sellable_shelf_life_days` (default `14`), the batch transitions to `QUARANTINED` with `quarantine_reason = MIN_SHELF_LIFE` (not `EXPIRED`), is excluded from sellable ATP and FEFO allocation, and logs `StockMovement(QUARANTINE)` + `AuditLog` + `ExpiryAlert`.
   - **Expired stock:** Only when `expiry_date <= today` does the batch transition to `EXPIRED` (`quarantine_reason = EXPIRED`), entering the quarantine/disposal workflow and logging `StockMovement(EXPIRE_BLOCK)` + `AuditLog` + `ExpiryAlert`.

### 3.3 Opened Cosmetics & Partial Return Rules
- **Hygiene & Safety Policy:**
  - Unopened cosmetics with intact factory/tamper seals are eligible for return within the store's configurable return window: default **7 calendar days from delivery date in `Asia/Dhaka` timezone, ending at `23:59:59` (`+06:00`)** on the 7th calendar day.
  - Opened or unsealed cosmetics are **non-returnable for change-of-mind** due to hygiene/safety regulations.
  - **Exceptions (Always Eligible):** Damaged in transit, leaking/broken seal on arrival, wrong shade/item shipped, or expired/near-cutoff product delivered. Evidence (photo/notes) is attached to the return item record.
- **Partial Returns & Refunds by Order Item:**
  - Returns operate at the **order-item level** (`ReturnRequest` -> `ReturnItem` linked to `OrderItem`).
  - Example: If an order contains a kurta, a serum, and a damaged lipstick, only the damaged lipstick `OrderItem` enters `RETURN_REQUESTED` -> `REFUNDED` (with `restock_disposition = QUARANTINE_DAMAGED`), while the kurta and serum remain `DELIVERED`.
  - Refunds calculate exact prorated item price + any applicable item-level tax/discount adjustments in BDT minor units, never exceeding captured paid amount minus prior refunds.

## 4. Roles & Support Expectations

- **Roles (RBAC):**
  - `SUPER_ADMIN` / Owner: full system, settings, secret rotation, RBAC management.
  - `CATALOG_MANAGER`: products, variants, categories, pricing, CMS, Meta feed settings.
  - `INVENTORY_OPERATOR`: stock receipts, batch/FEFO management, quarantine, packing/picking, courier handoff.
  - `SUPPORT_AGENT`: order inspection, customer communication, courier tracking checks, initiating return/refund requests (subject to refund approval policy).
  - `FINANCE_MANAGER`: payment reconciliation, manual gateway `check-status`, refund execution/approval, financial exports, audit review.
- **Support SLA Decision:** No special formal customer support SLA (e.g., fixed response-time penalty) is locked in Phase 0. However, every customer support, order, payment, courier, and refund timeline event **must** be recorded with granular timestamps, actor identity, reason codes, and before/after state snapshots so SLAs can be measured and enforced later without schema changes.

## 5. Out of Scope for v1 (Explicit Non-Goals)

- Multi-tenant SaaS self-serve signup, billing, or custom-domain provisioning UI (only `store_id` schema/service seams are built in v1).
- Microservices or separate databases per module.
- Multi-vendor marketplace / third-party seller split payouts.
- Multi-currency FX checkout (all v1 pricing and settlement is BDT minor units).
- Native iOS/Android mobile apps (responsive Next.js web storefront first).
- Live in-store POS hardware integration.
