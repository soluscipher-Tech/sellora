# Sellora Intelligence — AI & Voice Specification

## Product vision

Every merchant should be able to manage business tasks through traditional UI, text instruction or voice. AI is a supervised interface into real business services, never an alternative source of truth.

## Capability stages

- **Local preview:** deterministic read-only summaries from real product/order records; optional browser speech recognition for basic read intents. **No live model or autonomous action.**
- **AI phase 1:** tenant-scoped LLM gateway, catalogue-aware Q&A, semantic product search, draft descriptions, multi-image product suggestions, AI usage accounting and consent.
- **AI phase 2:** approved product edits, prepared promotions, multilingual voice and text-to-speech, searchable knowledge base, generated storefront themes.
- **AI phase 3:** verified WhatsApp Business AI agent, escalation, workflow construction, predictive inventory and marketing generation.

## Tool contract

Every AI tool receives authenticated `user_id`, authorized `business_id`, validated operation name, normalized inputs and a maximum permitted scope. Read and write actions are strictly separated. No direct AI SQL execution. Every mutation is logged, permissions are checked again at execution time, and risky actions require a fresh confirmation.

## Safety and correctness

- The AI may never mark payments as paid, invent inventory, fabricate business analytics or bypass approval.
- Show the source and recency of financial and inventory figures.
- Redact sensitive personal information in prompts/logs by default.
- Apply per-plan budgets, timeouts, prompt length caps, retry limits and human escalation.
- Voice recognition must show text before a sensitive action and confirm untrusted/ambiguous instructions.
