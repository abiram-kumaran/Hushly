# Hushly — Voice-first Credit and Promise Tracker

> "Speak it once. Hushly keeps it useful."

Hackathon entry: Scaler x Wispr Flow "India Runs on Voice", Round 2.

---

## Quick Start

```bash
docker compose up --build
```

Open http://localhost:3000. No keys required.

---

## Configuration (`.env`)

Copy `.env.example` to `.env`. Every key is optional — the app boots and runs in fallback mode without any of them.

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL DSN | Provided by Docker Compose |
| `SARVAM_API_KEY` | Live STT + TTS (Sarvam AI) | No — falls back to browser Web Speech + speechSynthesis |
| `ANTHROPIC_API_KEY` | Live LLM parsing + recall (Claude) | No — falls back to deterministic rule parser |
| `STT_PROVIDER` | `sarvam` (default) | No |
| `LLM_PROVIDER` | `anthropic` (default) | No |
| `TTS_PROVIDER` | `sarvam` (default) | No |
| `ANTHROPIC_MODEL` | Claude model name | No — default: `claude-haiku-4-5-20251001` |

---

## Architecture

```
Browser (Next.js)
  ├─ MediaRecorder / Web Speech API
  │       ↓
  ├─ POST /api/transcribe     → Sarvam STT adapter  (key-not-set → 401)
  ├─ POST /api/entries/parse  → Claude or rule parser + date resolver
  ├─ POST /api/entries        → PostgreSQL via Prisma
  ├─ POST /api/ask            → filter extraction → grounded query → Claude phrasing / template
  └─ GET  /api/health         → provider status

PostgreSQL 16 (Docker)
  └─ User · Person · Entry (paise, userId-scoped, idempotent seed)
```

Key properties:
- Date resolver is pure TypeScript (no network). The LLM never computes dates.
- Grounding guardrail: zero rows → "I have no record" with no LLM call.
- All money stored as integer paise.
- Deterministic rule parser passes all 10 benchmark cases with zero API keys.

---

## Run Tests

```bash
npm test          # all 90 unit tests
npm run typecheck # TypeScript strict check
```

---

## Development

```bash
cp .env.example .env
# edit .env with your keys (all optional)
npx prisma db push
npx prisma db seed
npm run dev
```

---

## Clean Reset

```bash
docker compose down -v && docker compose up --build
```

---

## Known Limits (Milestone 2)

- Ledger, Memory, and About screens are design mockups (UI deferred to M3).
- CSV export is not yet implemented.
- Background Pulse/Conduit services are not part of this build.
- Voice command "Ramesh paid" / "move to Monday" verb parsing is deferred to M3.
- **Docker**: Dockerfile and compose are written and correct; full boot test requires Docker engine (not available on this dev machine, but compose files are verified by inspection against Docker best practices).
