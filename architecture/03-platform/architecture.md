# Technical Architecture — Decision 0002 (Working)

## Current local preview

Node.js standard-library HTTP server, SQLite via `node:sqlite`, and dependency-free responsive HTML/CSS/JavaScript. Intended as a quick executable validation of merchant onboarding, catalogue and order logic only. Binds localhost; unsuitable for public deployment.

## Proposed production architecture

- Web: Next.js/TypeScript, responsive PWA and SSR storefronts.
- API: server-side authenticated tenant-aware commerce services; typed input validation.
- Database: dedicated Supabase-hosted PostgreSQL with strict tenant ownership checks, RLS deny-by-default and indexed foreign keys.
- Identity: secure server-managed sessions with email verification, recovery and abuse controls, or an equivalent audited identity solution. Supabase Auth is not required.
- Files: managed object storage with virus/content validation, signed upload and transformed display images.
- Payments: Paystack and/or Flutterwave verified payment initiation and signed webhooks; never mark paid from client confirmation.
- AI: provider-agnostic gateway with scoped read/action tools, approval engine, bounded prompts, cost metering, logging without unnecessary PII, model and voice support.
- Jobs: durable queue for webhooks, notifications, indexing, reports and automation, with retries and idempotency.
- Social: official API integrations with eligibility checks and fallback share links.
- Delivery: modular merchant delivery zones, pickup and external logistics providers.
- Operations: monitoring, metrics, alerts, backups, key rotation, migrations, disaster recovery and CI.

## Data separation

Each merchant has a stable UUID `business_id`. Every catalogue, order, order-item and audit query must be tenant scoped. Compound order-item foreign keys guard against cross-tenant item linkage. Public catalogue visibility requires published businesses and products. Private customer data must never be returned from anonymous store endpoints.

## Deployment gate

Do not deploy to an internet-facing endpoint until authentication is hardened, payment flows audited, data protection addressed, CSRF/rate-limit protections installed and a proper PostgreSQL backend is integrated.
