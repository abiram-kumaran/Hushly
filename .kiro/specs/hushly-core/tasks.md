# Hushly Core — Tasks

Ordered; maps to Milestones 1–3 of the master prompt. Milestone 4 (screens polish, docs, submission) is listed last and **not started**.

## Milestone 1 — Scaffold (zero-key boot)

| # | Task | Test / evidence |
|---|------|-----------------|
| 1.1 | Scaffold Next.js 14+ App Router, TS strict, Tailwind, Zod, Vitest, PWA manifest | `npm run typecheck` clean; vitest runs 0 tests green |
| 1.2 | `prisma/schema.prisma` with User/Person/Entry per design; enums; indexes | `npx prisma validate` |
| 1.3 | Dockerfile + `docker-compose.yml`: Postgres 16 + healthcheck, app waits for DB | `docker compose up --build` boots |
| 1.4 | Entrypoint script: `prisma db push` then idempotent seed (`prisma/seed.ts`, ~25 entries, relative dates, verbatim transcripts, single "Murugan General Stores" user) | restart does not duplicate rows: `SELECT COUNT(*) FROM "Entry"` stable |
| 1.5 | `.env.example` with all 7 vars; zero-key boot check | with no `.env`: app serves at :3000, no crash, no stack trace |
| 1.6 | `GET /api/health` provider status endpoint | returns `{ stt, llm, tts }` with `key_not_set` when keys absent |
| 1.7 | Rate limiter util (`src/lib/rateLimit.ts`, 20/min in memory) | unit test: 21st call in a minute returns limited |
| 1.8 | Zod schemas (`src/lib/schemas.ts`): ParseResult, EntryInput, AskFilters, error envelope | unit test: invalid payloads rejected |

**Milestone 1 gate:** `docker compose down -v && docker compose up --build`, open :3000, zero-key boot confirmed. Run before Milestone 2.

## Milestone 2 — Core logic

| # | Task | Test / evidence |
|---|------|-----------------|
| 2.1 | `src/lib/numberParser.ts`: number words/digits (Tamil, Hindi, English, ₹, commas) → integer paise | unit tests: `nooru`→10000, `paanch sau`→50000, `₹450`→45000, `1,200`→120000, `twelve hundred`→120000 |
| 2.2 | `src/lib/dateResolver.ts`: full contract (EN/TA/HI, next-occurrence rule, month/year boundaries, `in N days`, `after N weeks`, month end) | **30+ unit tests** incl. fixed `now = 2026-11-29T01:45:00+05:30`, "Saturday"→`2026-12-05` |
| 2.3 | `src/lib/ruleParser.ts`: deterministic parser (direction cues, person+honorifics, type classification, title, confidence, clarification) | unit tests; all 10 `tests/benchmark.json` cases pass with **no keys** |
| 2.4 | `src/lib/aliasMatcher.ts`: person name/alias matching, ILIKE fallback, ambiguity detection | unit tests: "Ramesh anna" matches Person "Ramesh"; ambiguity returns 2 candidates |
| 2.5 | `src/lib/providers/stt.ts`: Sarvam STT adapter (live; audio→WAV conversion inside adapter; endpoint/model per current docs) + `401 STT_KEY_NOT_SET` path | adapter unit tests with mocked fetch; verify docs before coding (log source in DECISIONS.md) |
| 2.6 | `src/lib/providers/llm.ts`: Claude adapter (parse, extractFilters, phraseAnswer with citedIds) + Zod validation + single retry | mocked-fetch unit tests incl. invalid-JSON→retry→fallback |
| 2.7 | `src/lib/providers/tts.ts`: Sarvam TTS adapter (live) + key-not-set path | mocked-fetch unit tests |
| 2.8 | `tests/benchmark.json`: 10 cases (3 TA-EN, 3 HI-EN, 2 EN, 2 noisy/corrected) with expected type/direction/person/amount/due, fixed `now` | `POST /api/benchmark` (or vitest) runs them; honest pass rate reported |

**Milestone 2 gate:** all unit tests green with zero keys.

## Milestone 3 — Flows

| # | Task | Test / evidence |
|---|------|-----------------|
| 3.1 | `POST /api/transcribe` route: size limit, rate limit, live Sarvam path, `STT_KEY_NOT_SET` | integration test (fallback mode) |
| 3.2 | `POST /api/entries/parse` route: LLM-or-ruleParser dispatch, Zod validation, `EMPTY_TRANSCRIPT` | integration test: mixed-language case parses; empty → 400 |
| 3.3 | Home UI: 96px mic button, pulsing indicator, timer, silence detect (2.5s), 30s cap, permission-denied fallback, Web Speech client fallback | manual 360px check + integration test of parse flow |
| 3.4 | Read-back/confirm card: high-contrast, ₹ Indian grouping, weekday+date from resolved ISO, TTS/speechSynthesis, Yes/Edit/re-speak correction state machine, 2-round correction → editable card | integration test: parse→confirm(patch)→save; manual: read-back heard |
| 3.5 | `POST /api/entries` (save) + `GET /api/entries`: Person match/create, ambiguity → 409 + client "same Ramesh?" question, paise conversion, userId scoping | integration test: save twice → person matched not duplicated |
| 3.6 | `src/lib/grounding.ts` + `POST /api/ask`: filter extraction (LLM/rules), userId+dateRange query, zero-rows short-circuit (no LLM), code-computed totals, citedIds ⊆ retrieved set, amount verification, template fallback | integration tests: no-record path (LLM call count = 0), rejected-cited-id path, totals-equal-DB test |
| 3.7 | Evidence Cards component: transcript, language badge, capture datetime, amount, status | rendered in integration test response / manual |
| 3.8 | Sample simulator: 5 chips, speechSynthesis playback with caption fallback, real pipeline with `source=SAMPLE` | manual: chip → confirm → saved in Ledger; zero keys |
| 3.9 | Low-confidence / noisy / clarification flow: `confidence < 0.4` → noise prompt; key-field `< 0.6` or `needs_clarification` → one question, no save | unit + integration tests |

**Milestone 3 gate:** `docker compose down -v && docker compose up --build` → clean zero-key boot → sample chip → read-back → confirm → Ledger shows entry → Ask → grounded answer with evidence → unknown ask → "I have no record of that". All tests green.

## Milestone 4 — Screens, docs, polish (LAST, do not start yet)

| # | Task |
|---|------|
| 4.1 | Ledger screen (tabs, search, per-person balances), Memory screen (inline edit, delete, CSV export), About screen (benchmark runner, provider status, architecture, privacy) |
| 4.2 | `GET /api/summary`, `GET /api/people`, `GET /api/export`, `PATCH /api/entries/:id`, `DELETE /api/entries/:id`, `POST /api/tts`, voice commands (paid/snooze/delete) |
| 4.3 | i18n label switch (TA/HI/EN), empty states, error states with Retry, `prefers-reduced-motion` |
| 4.4 | `docs/PITCH_DECK_TEXT.md` (10 slides, text only), `docs/DEMO_SCRIPT.md` (2:45 script), README final |
| 4.5 | Full clean-run verification + honest benchmark number in pitch |
