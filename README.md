# ShopCore BD

**ShopCore BD** is a single-store-first, SaaS-ready e-commerce platform designed for Bangladesh retail, starting with a **Fashion & Cosmetics** demo store.

> **Current Phase:** Phase 10 complete — Baksho-inspired bilingual (English/Bangla) storefront, mobile app bottom nav, product cards, sticky buy bar, cart delivery summary, real order tracking, category filters, FAQ. Next: real-store configuration.

## Core Principles

- **Single-Store First, SaaS-Ready Seams:** Built as a clean Django modular monolith with explicit `store_id` tenancy seams across domain models, queries, caches, and audit logs—without premature microservices or multi-tenant SaaS day-one complexity.
- **Public Core vs. Private Operations:** Generic platform code, demo catalog/seed data, design documentation, and automated tests may be open-sourced later. Environment files (`.env`), credentials, tokens, real customer/order/payment/Meta data, production access, and private client rules remain strictly private and excluded from the repository.
- **Bangladesh-Native Commerce:** Prices and ledgers stored in BDT minor units (paisa), Cash on Delivery (COD) plus aggregator-first online payments (e.g., SSLCommerz / aamarPay, followed by direct bKash/Nagad if merchant access is obtained), Bangladesh shipping zones and unified courier adapter, and SMS/email notifications with provider fallback.
- **Cosmetics & Fashion Rigor:** Variant matrices (size, color, shade, volume), fashion/cosmetics attributes (fabric, material, ingredients, skin/hair type, authenticity notes), batch/lot tracking with manufacture and expiry dates, FEFO (First Expired, First Out) picking, near-expiry alerts, expired-stock quarantine, and opened-cosmetics return rules.
- **Financial & Stock Integrity:** Checkout stock reservations with expiry and abandoned-checkout release, atomic order/payment/stock state transitions, flash-sale concurrency protection, idempotent payment webhooks, reconciliation jobs, and an immutable, secret-redacted audit log.

## Planned Tech Stack

| Layer | Technology |
| --- | --- |
| Storefront | Next.js (App Router, TypeScript) |
| Admin Dashboard | React (TypeScript) |
| Backend API | Django + Django REST Framework (modular monolith) |
| API Contract | OpenAPI schema with generated TypeScript types |
| Database | PostgreSQL (including PostgreSQL Full-Text Search initially) |
| Cache & Async Jobs | Redis + Celery (outbox dispatch, webhooks, tracking sync, notifications) |
| Media Storage | Local volume in dev; S3-compatible object storage later |
| Local Dev & CI | Docker Compose (local-first), `pytest`, `Vitest`, `Playwright` |

## Documentation Index

Start at [docs/README.md](docs/README.md) for the full Phase 0 design suite:

- [Product Scope](docs/product-scope.md)
- [System Architecture](docs/architecture.md)
- [Data Model](docs/data-model.md)
- [API Contract](docs/api-contract.md)
- [Payments, Couriers & Meta Integration](docs/payments-meta.md)
- [Delivery Roadmap & Worker Workflow](docs/roadmap.md)

## Repository Workflow

- Contributors and coding agents follow [AGENTS.md](AGENTS.md) and [CLAUDE.md](CLAUDE.md).
- Work happens on dedicated feature branches (`docs/...`, `feat/...`, `fix/...`) with small, logical local commits.
- Never commit directly to `main`, never push or merge without owner (Rafi) approval, and never commit `.env` files, keys, credentials, or real data.
