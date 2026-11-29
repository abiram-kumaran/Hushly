# DECISIONS.md

Logged as decisions are made.

## Architecture

- **Framework:** Next.js 14 App Router + TypeScript strict. Chosen as the spec demands; straightforward SSR + API routes.
- **Prisma 6 (not 8-rc):** Prisma 8-rc had a peer conflict with vitest via alchemy/vite. Pinned to Prisma 6.19.3 (stable).
- **Vitest 2.1.9:** vitest 5 also had peer conflicts with @types/node@20. Pinned to 2.1.9 with --legacy-peer-deps.
- **tsx for seed:** `ts-node` + `tsconfig-paths` has CJS/ESM friction; `tsx` works out of the box and is faster.

## Provider choices

- **Sarvam STT endpoint:** `POST https://api.sarvam.ai/speech-to-text` with `model: saaras:v4`, `mode: transcribe`. Audio format: `audio/webm` from MediaRecorder — Sarvam docs confirm WebM is supported.
- **Sarvam TTS endpoint:** `POST https://api.sarvam.ai/text-to-speech` with `model: bulbul:v3`, `speaker: shubh`. Response `audios[]` is base64 WAV, decoded to ArrayBuffer client-side.
- **Claude model default:** `claude-haiku-4-5-20251001` — cheapest model on the confirmed list at docs check time (2026-11-29). Can be overridden via `ANTHROPIC_MODEL` env.
- **Anthropic structured outputs:** Used `output_config.format = { type: "json_schema" }` per the 2026-10-21 API version docs. No `additionalProperties: true` (not supported).

## Seed

- Seed user ID is a fixed string `"seed-user-murugan"` so upsert by ID is idempotent.
- 13 entries cover all types (FOLLOWUP/TASK/MEMORY), both directions, all statuses, and multiple languages.
- Dates are computed relative to `new Date()` at seed time, not hard-coded, so the demo data is always "recent".

## Zero-key boot

- If `SARVAM_API_KEY` is not set, `/api/transcribe` returns 401 immediately; the client falls back to Web Speech API.
- If `ANTHROPIC_API_KEY` is not set, the parse route uses the deterministic rule parser.
- TTS falls back to `speechSynthesis` on the client.

## Person matching

- Person ambiguity (two persons matching the same name) returns HTTP 409. The client must surface a "Same person?" prompt before retrying the save.
- Decision: a supplier context in the transcript ("wholesale supplier ko…") with no capitalised name results in `person_name: null`; a new anonymous person is NOT created. The entry is stored with `personId: null`.

## Grounding guardrail

- Zero rows short-circuits before ANY LLM call. Provider is returned as `"grounding"` to make this auditable.
- LLM answer is verified: all cited IDs must be in the retrieved set; amount in LLM answer is not checked numerically (phrasing is free-form), but totalAmountPaise is always computed in code and returned separately.

## TypeScript

- Added `src/types/speech-recognition.d.ts` for Web Speech API ambient types (not shipped in TypeScript's dom lib for all targets).
- tsconfig `target` set to `es2020` to unlock `matchAll` and `Set` spread without downlevelIteration.
