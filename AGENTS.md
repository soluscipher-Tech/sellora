# Sellora AI Engineering Agent Rules

1. NEVER claim a feature is implemented unless its code exists, its paths are reachable and it has been tested. Do not label mock data as live metrics.
2. NEVER modify unrelated Supabase projects. Use a dedicated Sellora database and inspect schema before any changes.
3. Treat business_id as a security boundary. Authenticate and authorize before reading private tenant data or mutating records. Add cross-tenant tests for every API.
4. Customers can browse a merchant's public catalogue; private customer orders, credentials, session tokens and audit logs must never leak.
5. All order totals and inventory mutations must be computed and transacted server-side; no unverified payment can become `paid`.
6. AI may suggest and prepare actions, but changes with side effects require permission checks, clear confirmation and audit logs. Never let an AI model execute arbitrary SQL or unrestricted tool calls.
7. Use official supported APIs for Meta/WhatsApp and TikTok; do not scrape private messages or invent availability.
8. Keep local prototype and production pathways clearly distinguished. Protect secrets, rate limit public endpoints, follow least privilege.
9. Keep the workspace light and maintain developer instructions and functional tests.
10. Before calling a phase complete, record evidence: code, automated tests, unresolved risks and deployment status.
