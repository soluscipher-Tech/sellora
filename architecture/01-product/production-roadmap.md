# SELLORA AI production roadmap

SELLORA is a Nigeria-first commerce platform for independent sellers on WhatsApp, Instagram, and TikTok. Each business has its own branded storefront, catalogue, staff, customers, stock, orders, and financial reports. One merchant account can manage multiple businesses. The commercial model is freemium with paid features and metered AI usage.

## How an order works

1. The owner verifies their account, creates a business, configures delivery zones and pickup, connects payments, publishes products, and shares the storefront link.
2. A shopper opens the storefront from a social post or chat, selects a variant, adds it to the cart, chooses delivery or pickup, and checks out as a guest.
3. The server recalculates prices, discounts, and delivery charges in kobo and reserves stock in one transaction. Retries return the same order. Unpaid reservations expire and release stock once.
4. For online payment, SELLORA opens hosted checkout and records the order as unpaid or pending until a signed provider event and a server-side verification match the reference, currency, and expected amount. Repeated notifications do not create duplicate payments. For WhatsApp checkout, SELLORA creates the same order and opens a chat with its reference. The merchant sees an unpaid order until payment is verified through an approved flow.
5. The merchant accepts and prepares the order, then dispatches it or marks it ready for pickup. The customer can open a branded digital receipt on the private link from checkout once payment is verified. The receipt shows the merchant name and brand colour, order reference, date, line items, quantities, amounts and payment status. The customer can print it or save a PDF. A later increment adds logo support, delivery by email or messaging, and a private fulfilment timeline. Fulfilment and payment have separate statuses. Cancellation, refund, and stock return are recorded as separate auditable operations.

## Feature scope

| Area | Production behaviour |
| --- | --- |
| Accounts and staff | Email verification, password recovery, session revocation, role permissions for owners, managers and staff, tenant-scoped invitations, audit history. |
| Storefront builder | Mobile-first templates, section editor, brand assets, category pages, featured products, draft preview, publish and rollback, custom domains and search metadata. |
| Catalogue and stock | Products, variants, SKUs, photos, prices, bulk import with row errors, inventory history, reservations, expiry and low-stock alerts. |
| Checkout and payments | Guest checkout, delivery fee, coupons, online payments and WhatsApp order handoff, verified webhooks, receipts, settlement reconciliation and refunds. |
| Branded customer receipts | A private link shows an order confirmation while unpaid and an itemised payment receipt after verification. Merchants can reopen the link from paid orders. Add merchant logos, issuance snapshots, delivery, refund details and independent link revocation before release. |
| Orders and delivery | Searchable order queue, timeline, staff assignment, fulfilment updates, dispatch and pickup, customer notifications, returns and exports. |
| Customer records | Tenant-scoped contact and order history, communication consent, tracking links, export and deletion workflows. |
| Social commerce | Shareable links and campaign attribution first. Official integrations for eligible WhatsApp, Instagram and TikTok accounts, with a unified inbox where channel permissions allow. |
| Analytics and marketing | Verified sales, refunds, conversion, channel attribution, stock reports, discounts, campaign drafts and opt-in customer messaging. |
| Multimodal AI | Read-only sales and stock questions, text and voice input, product-photo assistance, product descriptions, creative assets and campaign drafts. Show a review step before publishing, changing stock, updating prices or sending messages. Authorize and log every approved action. |
| Billing and administration | Free tier, premium subscriptions, metered AI, invoices, plan limits, billing recovery, support tools, platform abuse handling and audit logs. |

## Build and acceptance order

| Milestone | Acceptance gate |
| --- | --- |
| M002 hosting and persistence | Connect the existing Vercel project to the intended GitHub repo. Run the staging database readiness probe through the existing Supabase project. Complete the merchant-to-shopper HTTP flow over HTTPS with two synthetic tenants and verify cancellation restores stock once. |
| M003 identity | Verify onboarding, recovery, token expiry and revocation, staff roles, tenant isolation and shared rate limits across instances. |
| Commerce pilot | Verify real PostgreSQL concurrency, order retries, expired reservations and hosted payment sandbox cases for success, failure, delayed callbacks, duplicate events, refunds and reconciliation. Verify branded receipt issuance, private access, printable output and delivery. Check mobile storefront, accessibility and slow networks. |
| Merchant growth | Ship the visual builder, customer records, analytics and delivery workflows. Pilot with a small group of Nigerian merchants and measure whether they can publish and fulfil an order without assistance. |
| Channels, AI and subscriptions | Verify provider account permissions, model cost ceilings, action confirmation, billing and platform admin controls before enabling each feature. |
| Production release | Protect the release branch, separate environment secrets, verify backups by restoring a copy, exercise rollback and incident response, add alerts for checkout and payment failures, and approve a controlled rollout with a support owner. |

## Current checkpoint

The existing Vercel project owns the existing SELLORA production alias. The requested GitHub repository is public and empty. The project Git link and first Git-triggered deployment are pending. The protected staging build serves the frontend. Staging database readiness is still blocked by the unresolved direct Supabase hostname. Use the exact Session pooler hostname from the existing project to resume hosted verification.

## Receipt development evidence

The customer receipt page and merchant receipt link work in the development build. SQLite and disposable PostgreSQL HTTP tests use a synthetic paid fixture. Real gateway verification, receipt delivery and hosted acceptance are pending.
