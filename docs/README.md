# ShopCore BD — Phase 0 Design Documentation

This directory holds the Phase 0 architecture, domain, API, integration, and delivery specifications for **ShopCore BD**.

- **Owner / Final Approval:** Rafi
- **Planner / Judge:** Neko (Muse)
- **Second-Eyes Review:** Claude (incorporated into Phase 0 addendum items)
- **Builder:** Antigravity

## Document Map

| Document | Purpose |
| --- | --- |
| [product-scope.md](product-scope.md) | Target domain (Bangladesh fashion & cosmetics), feature set, fashion/cosmetics attributes, FEFO & expiry policy, return/refund rules, roles, and explicit MVP vs. later boundaries. |
| [architecture.md](architecture.md) | Modular monolith boundaries, SaaS-ready `store_id` seams, concurrency/flash-sale safety, outbox pattern, Redis/Celery async jobs, search, storage, observability, secret redaction, and public-core/private-ops split. |
| [data-model.md](data-model.md) | Core entities, `store_id` scoping, BDT minor-unit money conventions, batch/lot & FEFO inventory schema, stock reservations, immutable order snapshots, partial item returns, payment/webhook/reconciliation records, courier shipments, notifications, and immutable audit logs. |
| [api-contract.md](api-contract.md) | OpenAPI-first API conventions, storefront/admin/webhook endpoints, pagination, filtering, idempotency keys, error envelope, admin test/check-status endpoints, and TypeScript type generation pipeline. |
| [payments-meta.md](payments-meta.md) | Bangladesh payment gateway adapter design (COD + aggregator-first SSLCommerz/aamarPay + future direct bKash/Nagad), webhook verification/reconciliation, unified Bangladesh courier provider interface, SMS/email fallback & retries, and Meta Pixel + Conversions API (CAPI) deduplication & catalog feed. |
| [roadmap.md](roadmap.md) | Phased delivery roadmap (Phases 0–6), phase-aligned test matrix, definition of done per phase, and Git branch/commit/review workflow. |

## Locked Phase 0 Decisions

1. **Single-store first, SaaS-ready seams:** Every core domain table includes `store_id` (scoped to a single default store in v1), keeping modular-monolith simplicity while avoiding costly future rewrites.
2. **Aggregator-first online payments:** Launch online payments via a Bangladesh aggregator adapter (e.g., SSLCommerz or aamarPay) alongside COD; direct bKash/Nagad adapters remain optional follow-ons when merchant credentials are available. Current gateway fees and onboarding rules must be verified against official docs at integration time.
3. **Cosmetics batch/FEFO modeled in Phase 0:** Batch/lot tracking, manufacture/expiry dates, FEFO allocation, near-expiry alerts, and expired-stock quarantine are designed into the Phase 0 schema and state machines even though implementation lands in Phase 2.
4. **Support SLA:** No special formal support SLA is locked yet, but audit and support timelines must capture granular, immutable timestamps and actor metadata from day one.
5. **Public core vs. private operations:** No real credentials, secrets, customer/order records, or private client business rules are committed to the repository.
