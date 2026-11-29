# AGENTS.md: Hushly

Voice-first two-way credit and promise tracker for small shopkeepers in India. Entry for Scaler x Wispr Flow "India Runs on Voice", Round 2 (theme: Livelihoods and small business). Hard rules are in `.kiro/steering/hushly-rules.md`. The full product spec is `docs/HUSHLY_MASTER_PROMPT.md`.

## Stack
Next.js 14+ (App Router), TypeScript (strict), Tailwind CSS, Zod, PostgreSQL 16, Prisma, Vitest. PWA manifest. No other heavy dependencies.

## Commands
- Run everything: `docker compose up --build`
- Clean verify: `docker compose down -v && docker compose up --build`
- Unit and integration tests: `npm test`
- Typecheck and lint: `npm run typecheck && npm run lint`
- Schema and seed (inside the app container on start): `npx prisma db push && npx prisma db seed`

## Layout
- `src/app/` pages and `src/app/api/*` routes
- `src/lib/dateResolver.ts`, `ruleParser.ts`, `grounding.ts`
- `src/lib/providers/stt.ts`, `llm.ts`, `tts.ts` (live adapter plus fallback each; the only place provider details may appear)
- `prisma/schema.prisma`, `prisma/seed.ts`
- `tests/` and `tests/benchmark.json` (10 spoken cases)
- `docs/` submission documents

## Conventions
- Validate every API input and every LLM output with Zod. Errors use `{ "error": { "code", "message" } }`.
- Small pure functions for logic; adapters for anything networked.
- Fixed test clock: `2026-11-29T01:45:00+05:30` (a Sunday); "Saturday" resolves to `2026-12-05`.
- Keep `README.md` and `DECISIONS.md` current (run steps, `.env.example` table, architecture, assumptions).

## Round 2 deliverables
1. Public repo that runs with one `docker compose up --build` and zero keys.
2. `docs/PITCH_DECK_TEXT.md`: plain text only, 10 slides, no images (source for a text-only PDF under 30 pages).
3. `docs/DEMO_SCRIPT.md`: demo script under 3 minutes (target 2:45) for the YouTube video.
4. Honest benchmark result from the About screen quoted in the pitch text.
Check the exact submission format and deadline on the hackathon dashboard.

## Definition of done
Clone, one command, open localhost:3000, tap a sample chip, hear the read-back, confirm, see it in the Ledger, ask a question and get an answer with the original transcript, ask something unknown and get "I have no record of that". All tests pass. No secrets committed.
