# ShopCore BD — Delivery Roadmap, Test Matrix & Worker Workflow

## 1. Phased Delivery Roadmap

### Phase 0 — Architecture & Product Design (Current)
- Define product scope, fashion & cosmetics domain rules (FEFO, expiry, opened-cosmetics returns), modular monolith architecture, `store_id` SaaS-ready seams, BDT minor-unit data model, OpenAPI-first API design, Bangladesh payment/courier/notification/Meta designs, and roadmap/test matrix.
- **Deliverables:** `README.md`, `.gitignore`, and `docs/*.md`.
- **Gate:** Design review & second-eyes verification by Neko and Claude; owner approval by Rafi.

### Phase 1 — Foundation, Auth, RBAC, Settings, Secrets, Seed & CI
- Scaffold Docker Compose (`api`, `worker`, `beat`, `postgres`, `redis`, `web`, `admin`), Django modular monolith skeleton, Next.js storefront shell, React admin shell.
- Implement `Store` / `StoreSetting` (`store_id` middleware), custom `User`, RBAC roles/permissions, encrypted `IntegrationConfig` storage with masked readbacks, immutable `AuditLog` with universal secret redaction, `OutboxEvent`, `IdempotencyRecord`, OpenAPI TypeScript codegen, demo fashion/cosmetics seed script, and CI pipeline.

### Phase 2 — Catalog, Storefront, Admin & Inventory (FEFO)
- Implement Categories, Brands, Products, Variants (size/color/shade/volume, fabric, ingredients, skin/hair type, authenticity notes), ProductMedia, and PostgreSQL Full-Text Search + facets.
- Implement `Warehouse`, `StockLevel`, `StockMovement`, `InventoryBatch` (batch/lot, manufacture & expiry dates), FEFO picking allocator, near-expiry alert scanner, and expired-stock blocking/quarantine workflows in Admin and API.
- Build Storefront catalog/PDP/search pages and Admin catalog/inventory/batch UIs.

### Phase 3 — Cart, Checkout, Orders, Coupons, Shipping, COD & Stock Race Handling
- Implement Cart, Coupons & redemptions, Bangladesh Shipping Zones & flat/threshold rates, `CheckoutSession` with `StockReservation` TTL and Celery abandoned-checkout release.
- Implement atomic `Order` + `OrderItem` snapshots + `OrderStatusHistory` + `StockMovement(DEDUCT)` transitions, COD placement flow, and `SELECT ... FOR UPDATE` deterministic locking for flash-sale race protection.
- Build Storefront cart/checkout/order-tracking pages and Admin order management UI.

### Phase 4 — Bangladesh Payments, Webhooks, Reconciliation & Refunds
- Implement `PaymentAdapter` registry with aggregator-first adapter (SSLCommerz or aamarPay; verify official provider docs at integration time) and future-ready hook for direct bKash/Nagad.
- Build Admin gateway settings (sandbox/live, masked secrets, webhook/callback URLs, `test-connection`, logs), signature-verified webhook receiver with `dedup_hash` idempotency, never-trust-browser-redirect flow, periodic Celery reconciliation job, Admin manual `check-status` action, and gateway/manual refund ledger.

### Phase 5 — Meta, Notifications, BD Couriers, Reviews & Item-Level Returns
- **Meta Integration:** Admin Pixel ID / encrypted CAPI token / test event code / domain verification, browser+server `event_id` deduplication across standard events (`PageView` through `Purchase` & `CompleteRegistration`), and Meta catalog CSV feed.
- **Notifications:** SMS and Email provider adapters with primary + fallback failover, `NotificationMessage` delivery status tracking, and retry scheduling.
- **Couriers:** Unified Bangladesh `CourierAdapter` (e.g., Steadfast / Pathao / RedX / Manual), consignment booking, canonical `normalized_status` mapping, and periodic/webhook tracking sync.
- **Reviews & Returns:** Verified-purchase reviews/moderation and item-level `ReturnRequest` / `ReturnItem` enforcing opened-cosmetics hygiene rules, restock vs. quarantine disposition, and partial refunds by order item.

### Phase 6 — Hardening, Launch Readiness, Backup/Restore & Performance
- Security hardening (RBAC audit, IDOR checks, header/CSP/CSRF review, log redaction audit), flash-sale load testing, PostgreSQL backup & restore drill, monitoring/alerting checks, and production runbooks (private ops repo/vault outside public core).

---

## 2. Phase-Aligned Test Matrix

| Phase | Required Test & Verification Scope | Tooling |
| --- | --- | --- |
| **Phase 0** | **Design review only:** cross-doc consistency, all domain invariants covered, zero placeholder secrets, zero `TODO`-only stubs, clean git history. | Manual / checklist review |
| **Phase 1** | **Foundation tests:** auth flows, RBAC permission enforcement across roles, store settings scoping, secret encryption & masked API responses, secret redaction in logs/`AuditLog`, immutable audit enforcement, demo seed smoke, OpenAPI schema/typegen check. | `pytest`, `Vitest`, CI lint/typecheck |
| **Phase 2** | **Catalog, Inventory & FEFO tests:** variant attribute validation, PostgreSQL FTS ranking/filters, batch receipt validation, **FEFO allocation order** (`expiry_date ASC`), near-expiry alert transitions, and **expired/quarantined stock exclusion** from ATP & checkout. | `pytest`, `Vitest` |
| **Phase 3** | **Cart, Checkout, Order & Stock Race tests:** BDT minor-unit math, coupon rules, Bangladesh zone shipping calculation, reservation TTL expiry & abandoned-checkout release, idempotent order placement, COD state transitions, and **concurrent flash-sale race tests** verifying zero overselling. | `pytest` (DB concurrency), `Vitest`, `Playwright` |
| **Phase 4** | **Payment, Webhook, Reconciliation & Refund tests:** signature verification, invalid/forged webhook rejection, duplicate webhook idempotency, browser-redirect-cannot-mark-paid test, reconciliation job healing & out-of-stock conflict flagging, Admin manual `check-status`, and partial/over-refund guards. | `pytest` (mocked gateway HTTP), `Vitest` |
| **Phase 5** | **Meta, Notifications, Courier, Review & Return tests:** Meta browser/CAPI `event_id` deduplication & catalog feed format, SMS/email primary-to-fallback failover & retry status transitions, Bangladesh courier status mapping & tracking sync, verified-purchase review rules, and **item-level partial return** (including damaged cosmetics refunded while sibling items stay `DELIVERED`, and opened change-of-mind rejection). | `pytest`, `Vitest`, `Playwright` |
| **Phase 6** | **Security, Load, Backup/Restore & Launch checks:** OWASP/RBAC penetration checks, flash-sale concurrency load tests, full database backup & point-in-time/dump restore drill, healthchecks, and launch readiness checklist. | `pytest`, `Playwright`, load runner, DB restore drill |

---

## 3. Worker & Git Commit Workflow

1. **Rule Books:** All contributors and AI workers follow [AGENTS.md](../AGENTS.md) and [CLAUDE.md](../CLAUDE.md).
2. **Branch Discipline:**
   - Never commit directly to `main`.
   - Always create or switch to the task's feature branch (`docs/...`, `feat/...`, `fix/...`).
3. **Granular Logical Commits:**
   - Split work into small, logical local commits with clear conventional messages—no monolithic dump commits.
   - Run the phase/brief-specified checks before committing.
4. **No Unapproved Push or Merge:**
   - Workers commit **locally** on their feature branch.
   - **Rafi (Owner)** gives final approval before any `git push` or merge into `main`; **Neko** reviews architecture and task completion.
5. **Public Core vs. Private Operations Guardrail:**
   - Never stage, commit, print, or share `.env` files, API keys, gateway credentials, Meta CAPI tokens, real customer/order PII, or private client operational rules.
