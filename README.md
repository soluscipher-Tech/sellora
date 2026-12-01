# Sellora AI — Local Commerce Foundation

**Version 0.7.0 development preview**

Sellora AI is a multi-merchant social commerce storefront and business workspace by SOLUSCIPHER TECHNOLOGIES. The development server supports SQLite and a server-side PostgreSQL adapter for the existing SELLORA AI Supabase project.

## Requirements

- Node.js 22.13+ (M002 verified on Node 24.22.3)
- A browser with JavaScript

## Quick start

```bash
npm ci
npm start
```

Open `http://localhost:3000`. Choose **Create your store** to register a local account, create your first business, add products and browse its storefront. Run `npm test` for automated API tests. The local SQLite database is created in `data/local.sqlite` and ignored by Git. Do not upload it or share it with anyone.

## Implemented in the local preview

- Local password hashing, server-side session cookies, sign-in and sign-out
- Multiple businesses per user with explicit membership checks
- Independent merchant catalogue routes and stock quantities
- Storefront product listings, cart and order submission
- Server-calculated order prices, stock checks and atomic reservation
- Unpaid order records, merchant order list, fulfilment transitions and cancellation stock restoration
- WhatsApp order confirmation deep link (only when merchant has added a number)
- Merchant insights from stored order/product data
- Brand-colour selection
- Read-only, deterministic local business assistant
- Browser speech-to-text for a small read-only intent set, where supported

## What is NOT implemented

- Live HTTP acceptance using the hosted PostgreSQL runtime login and complete hardened authentication
- Real payments, payment verification, settlement, refund processing or online checkout
- Live AI provider acceptance, image generation, model-driven actions and high-quality multilingual voice
- WhatsApp messaging API, Instagram API, TikTok integration or automated social publishing
- Production subscriptions, email verification, account recovery, rate limits, anti-abuse, comprehensive CSRF protection, VAT/taxes, delivery integration
- Production-quality website builder, media uploads, admin tooling, regulatory and accessibility validation
- Load, browser automation, security penetration and production deployment testing

**Do not deploy this prototype publicly.** The development server binds to `127.0.0.1`. Local accounts are not yet protected by all safeguards needed for customer-facing internet usage.

## Supabase

Apply the SQL migrations in `supabase/migrations/` to the dedicated Supabase project. The PostgreSQL adapter uses the private `sellora_app` schema. Hosted developer verification requires a dedicated login with membership in `sellora_app_runtime`, a server-only `DATABASE_URL` (direct connection or session pooler) and a stable random `SESSION_SECRET` of at least 32 bytes. Use `SECURE_SESSION_COOKIE=true` when serving through an HTTPS reverse proxy. Keep credentials in the host's secret settings. Existing local SQLite data stays local.

Run `npm test` for the SQLite HTTP regression suite and `npm run test:postgres` for the same suite over a disposable PostgreSQL-compatible PGlite instance. PGlite multiplexes a single backend connection. Verify real PostgreSQL concurrency and failover against an isolated staging setup.

## Security & data notes

- Passwords are stored as salted scrypt hashes; tokens are stored as hashes.
- Separate merchant IDs govern private business queries.
- Payment status is *not* editable by a merchant API; it stays `unpaid` until real provider verification is integrated.
- Storefront requests do not trust browser-supplied totals.
- Stock decrement and order insertion occur in a database transaction.
- `data/` contains local user information; protect it, never commit it.

## Important next engineering milestones

1. Verify the dedicated server login against the existing Supabase project over TLS.
2. Production authentication, email verification, recovery, rate limiting, CSRF protection, role and session hardening.
3. Payment initiation and signed webhook verification with idempotent confirmation and reconciliation.
4. Secure image uploads and full product variants/media support.
5. Hosted AI gateway with tenant-scoped tools, model configuration, metering, approval rules and multimodal support.
6. Official WhatsApp Business Platform and permitted social integrations.
7. Visual storefront builder, freemium subscription engine, super admin, delivery, promotions.
8. Browser E2E, concurrency, security, performance and accessibility tests, then controlled production rollout.

### Optional connected AI (v0.5)
Set `OPENAI_API_KEY` and `OPENAI_MODEL` in the server environment before `npm start`. The merchant assistant sends the question and up to 100 tenant-scoped product and order summary records (no customer names or phone numbers) to the OpenAI Responses API. It is read-only, rate limited per user, and fails explicitly when credentials are missing. Live provider testing has not been performed. Do not commit secrets. Production startup remains gated pending release acceptance.

## Protected Vercel staging

The Vercel Function routes requests into the existing Node handler. Its startup gate requires a Preview environment with PostgreSQL and uses secure session cookies. Keep Vercel Authentication enabled for the entire project. Deploy using an explicit Staging target if uploading source files through the API. The first upload can otherwise default to Production.

Configure `DATABASE_URL` and `SESSION_SECRET` as sensitive Preview-only variables. The Session pooler connection uses the project's exact host from the Connect dialog and the username `sellora_staging.<project-ref>`. Verify `GET /api/health` and run tenant-isolated synthetic commerce acceptance before using the preview.

## Customer receipts

After checkout, the shopper can save a private link to their order confirmation and receipt. Once the database records verified payment, the page shows the merchant name and brand colour, order reference, date, itemised charges and total. Use the browser print dialog to print or save as PDF. Merchants can reopen receipts from paid orders. The current implementation uses the existing brand colour and name and has no live payment provider integration.

## Sales Inbox

Owners and managers can record leads, set follow-up dates, and prepare a checkout link for a published product. Links expire after seven days and can create one attributed order. The shopper confirms their cart. Paid status follows the linked order's payment status. Follow-up drafts are copied and sent by the merchant. Live payment verification still requires a gateway integration.
