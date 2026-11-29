---
inclusion: always
---

# Hushly: non-negotiable rules (apply to every task)

1. Boot: `docker compose up --build` from the repo root starts PostgreSQL 16 and the Next.js app at http://localhost:3000. The schema is applied and demo data is seeded idempotently (a restart never duplicates rows).
2. Zero-key boot: the app must start and work with no `.env` and no API keys. Missing keys show a clear "Key not set" badge and fall back to: sample voice inputs, the deterministic rule parser, browser Web Speech for input, and browser speechSynthesis for output. No crash, no stack trace on any screen.
3. No login or signup wall, no admin panel, no roles, no cron. Boot straight into the seeded "Murugan General Stores" workspace.
4. No TODOs, stubs, mock data in the UI, or dead buttons. If a feature is not built, its button does not exist. Every visible action is backed by the real database.
5. Dates are resolved by deterministic code in Asia/Kolkata (`src/lib/dateResolver.ts`, with the current time injected for tests). The LLM never computes a calendar date, weekday or total.
6. Recall is grounded: zero matching rows returns "I have no record of that" without calling the LLM. Otherwise the LLM sees only the retrieved rows, and every cited entry id and amount is verified in code.
7. Money is stored as integer paise. Every query filters by user_id.
8. Provider specifics (Sarvam, Anthropic) live only in adapter files. Check current provider docs before coding them; never guess endpoints, parameters or model names.
9. Never commit secrets. Never log full transcripts or keys.
10. A task is done only after the tests pass and `docker compose up --build` has been run and checked.

Full product and build detail: docs/HUSHLY_MASTER_PROMPT.md. Rules above win on any conflict.
