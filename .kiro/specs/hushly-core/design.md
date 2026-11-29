# Hushly Core — Design

## Architecture

```
┌─────────────────────────── Next.js App (App Router, TS strict) ───────────────────────────┐
│                                                                                            │
│  Home ──tap mic──► MediaRecorder ──► POST /api/transcribe ──► SarvamSTT ──┐                 │
│   │                                    │  (key not set → Web Speech)     │                 │
│   │                                    ▼                                  ▼                 │
│   │                          POST /api/entries/parse ◄── ClaudeLLM (live) │ ruleParser     │
│   │                                    │                                  (fallback)      │
│   │                                    ▼                                                  │
│   │                          dateResolver.resolveDate (pure, Asia/Kolkata)                 │
│   │                                    │                                                  │
│   │                                    ▼                                                  │
│   │                          Read-back card + TTS (SarvamTTS / speechSynthesis)           │
│   │                                    │                                                  │
│   │                          Confirm (yes / edit / re-speak) ──► POST /api/entries        │
│   │                                                                                       │
│  Ask Hushly ──► POST /api/ask ──► filter extraction (LLM or rules) ──► grounded query    │
│                                     │       (0 rows → "I have no record", no LLM)        │
│                                     ▼                                                    │
│                              template answer / LLM phrasing (verified) ──► Evidence      │
│                              Cards + TTS                                                  │
│                                                                                            │
└──────────────────────────────► PostgreSQL 16 (Prisma)                                     │
```

8-line summary:
1. Next.js App Router serves a mobile-first single-user app, no auth.
2. Voice capture via MediaRecorder; STT/LLM/TTS are adapter interfaces with a live and a fallback implementation each.
3. The rule parser and date resolver are deterministic pure TypeScript, so the whole loop works with zero keys.
4. Prisma + PostgreSQL 16; all money integer paise; every query scoped by `userId`.
5. Read-back/confirm is a state machine in the client (pending entry held in React state until saved).
6. Ask Hushly converts a question to Zod-validated filters, queries Postgres, computes totals in code, and only then lets the LLM phrase the answer, with cited-ID and amount verification.
7. Grounding guardrail: zero rows short-circuits before any LLM call.
8. Docker Compose: one command boots Postgres (healthcheck) + app (waits for DB, pushes schema, seeds idempotently).

## File tree (core slice)

```
prisma/schema.prisma
prisma/seed.ts
src/app/page.tsx                    # Home (mic, chips, ask, due today, summary)
src/app/layout.tsx
src/app/api/transcribe/route.ts
src/app/api/entries/parse/route.ts
src/app/api/entries/route.ts        # POST save, GET list
src/app/api/ask/route.ts
src/app/api/health/route.ts
src/lib/dateResolver.ts
src/lib/ruleParser.ts
src/lib/grounding.ts                # filter→query, totals, template answer, LLM verification
src/lib/numberParser.ts             # number words/digits → paise
src/lib/aliasMatcher.ts             # person alias/ILIKE matching
src/lib/schemas.ts                  # all Zod schemas
src/lib/rateLimit.ts                # in-memory 20/min
src/lib/providers/stt.ts            # SarvamSTT adapter (live) — provider details only here
src/lib/providers/llm.ts            # ClaudeLLM adapter (live) — provider details only here
src/lib/providers/tts.ts            # SarvamTTS adapter (live) — provider details only here
src/components/                     # MicButton, ConfirmCard, EvidenceCard, SampleChips, StatusBadges
tests/dateResolver.test.ts
tests/ruleParser.test.ts
tests/numberParser.test.ts
tests/grounding.test.ts
tests/integration.test.ts           # parse→resolve→save→ask scripted, fallback mode
tests/benchmark.json
```

## Prisma data model

```prisma
model User {
  id           String   @id @default(cuid())
  name         String
  shopName     String
  languagePref String   @default("en-IN")
  createdAt    DateTime @default(now())
  people       Person[]
  entries      Entry[]
}

model Person {
  id        String   @id @default(cuid())
  userId    String
  name      String
  aliases   String[]
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id])
  entries   Entry[]

  @@index([userId, name])
}

model Entry {
  id          String    @id @default(cuid())
  userId      String
  type        EntryType          // FOLLOWUP | TASK | MEMORY
  title       String
  personId    String?
  amountPaise Int?
  direction   Direction?         // OWED_TO_ME | I_OWE
  dueDate     DateTime?
  dueText     String?
  status      EntryStatus        @default(PENDING)
  transcript  String
  language    String
  confidence  Float
  source      EntrySource        // VOICE | SAMPLE | TYPED
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  completedAt DateTime?
  user        User      @relation(fields: [userId], references: [id])
  person      Person?   @relation(fields: [personId], references: [id])

  @@index([userId, status, dueDate])
  @@index([personId])
}
```

## API routes

### POST /api/transcribe
Request: `multipart/form-data` — `audio: Blob`, `language?: "ta-IN"|"hi-IN"|"en-IN"` (hint).
Response 200: `{ transcript: string, language: "ta-IN"|"hi-IN"|"en-IN", provider: "sarvam" }`
Error: `401 STT_KEY_NOT_SET` when key missing (client falls back to Web Speech), `413 AUDIO_TOO_LARGE` (>10 MB), `429 RATE_LIMITED`, `502 STT_PROVIDER_FAILED`.
Rate limit: 20/min in memory.

### POST /api/entries/parse
Request: `{ "transcript": string, "language": "ta-IN"|"hi-IN"|"en-IN" }`
Response 200 (Zod `ParseResult`):
```json
{
  "type": "FOLLOWUP|TASK|MEMORY",
  "direction": "OWED_TO_ME|I_OWE|null",
  "person_name": "string|null",
  "person_aliases": ["anna","akka","ji","bhaiya","sir","madam"],
  "amount_inr": 450,
  "due_text": "Saturday|null",
  "title": "Ramesh anna — ₹450 baaki",
  "confidence": 0.86,
  "needs_clarification": false,
  "clarification_question": "string|null"
}
```
Error: `400 EMPTY_TRANSCRIPT`, `400 INVALID_INPUT` (Zod), `429 RATE_LIMITED`.

### POST /api/entries (save)
Request: `{ "parseResult": ParseResult, "transcript": string, "language": string, "source": "VOICE|SAMPLE|TYPED", "resolvedDueDate": "2026-12-05|null", "userId": "implicit-seed-user" }`
Response 201: the created Entry (serialised, dates as ISO).
Behaviour: match Person by name/alias; create if absent; ambiguity (2+ person match with different ids) → `409 PERSON_AMBIGUOUS` with `{ candidates: [...] }` so client asks "Is this the same Ramesh?".
Amount converted to `amountPaise = amount_inr * 100` (integer).
Error: `400 INVALID_INPUT`, `409 PERSON_AMBIGUOUS`, `429 RATE_LIMITED`.

### GET /api/entries
Query: `?type&status&person&from&to&q` — all optional, all Zod-validated. Response: `{ entries: [...] }`, always filtered by seeded `userId`.

### POST /api/ask
Request: `{ "question": string, "language"?: "ta-IN"|"hi-IN"|"en-IN" }`
Response:
```json
{
  "answer": "Ramesh anna owes you ₹450...",
  "entries": [ { "id","transcript","language","createdAt","amountPaise","status","type","direction" } ],
  "totalAmountPaise": 45000,
  "provider": "claude|template",
  "citedIds": ["..."]
}
```
Zero rows → `{ answer: "I have no record of that in your saved entries", entries: [], provider: "grounding" }` — **no LLM call**.

### GET /api/health
Response: `{ stt: {status, provider}, llm: {status, provider}, tts: {status, provider} }`

## Adapter interfaces

```ts
// src/lib/providers/stt.ts
export interface STTAdapter {
  transcribe(audio: ArrayBuffer, langHint: string):
    Promise<{ transcript: string; language: LangCode; provider: "sarvam" }>;
}
// Live: SarvamSTTAdapter — converts audio to required format (e.g. WAV) INSIDE the adapter,
// calls the current documented Sarvam STT endpoint. Check docs before coding (rule 8/AGENTS).
// Fallback: none server-side; client uses browser Web Speech when 401 returned.

// src/lib/providers/llm.ts
export interface LLMAdapter {
  parseEntry(input: {transcript, language}): Promise<ParseResult>;   // structured output, Zod-validated, 1 retry
  extractFilters(question: string): Promise<AskFilters>;              // JSON only
  phraseAnswer(rows, totals, language): Promise<{ text, citedIds }>;  // verified in grounding.ts
}
// Fallback: ruleParser (parse), ruleFilterExtraction (filters), template answer (phrasing).

// src/lib/providers/tts.ts
export interface TTSAdapter {
  synthesize(text: string, language: LangCode): Promise<{ audio: ArrayBuffer | null; provider: "sarvam" }>;
}
// Fallback: client speechSynthesis (browser).
```

Every provider detail (endpoint, model name, param names, audio format) lives **only** in the adapter file.

## Grounding guardrail (src/lib/grounding.ts)

```
ask(question):
  filters = LLM.extractFilters OR ruleFilter(question)     # Zod-validated
  dateRange = resolveDate-derived range
  rows = prisma.entry.findMany({ userId, ...filters, alias ILIKE/trigram })
  if (rows.length === 0) return { answer: "I have no record of that...", provider: "grounding" }  # no LLM
  totals = sum(rows.amountPaise) computed in code
  if (LLM live):
    resp = LLM.phraseAnswer(rows.map(publicFields), totals, language)
    if (!resp.citedIds ⊆ rows.ids) or (resp.total !== totals) → reject, template
  else:
    resp = templateAnswer(rows, totals, language)
  return { answer, entries: rows.publicFields, totalAmountPaise: totals, citedIds }
```

Template answer example (fallback): "Ramesh anna owes you ₹450, due Saturday 5 December. [2 entries, ₹450 total]"

## Date resolver contract

```ts
type ResolvedDate = { date: string | null; label: string; ambiguous: boolean };
export function resolveDate(text: string, now: Date): ResolvedDate;
// Pure, no network. All arithmetic in Asia/Kolkata.
// Bare weekday → next occurrence strictly AFTER now's date.
// Fixed test now: 2026-11-29T01:45:00+05:30 (Sunday) — "Saturday" → 2026-12-05.
```

## Sample simulator path

Chips carry the transcript string. On tap: `speechSynthesis.speak(phrase)` (caption fallback if no voice), then `POST /api/entries/parse` with the transcript → identical read-back → confirm → `POST /api/entries` with `source: "SAMPLE"`. Nothing after the transcript is faked.

## Sequence diagram

```mermaid
sequenceDiagram
    participant U as User (Home)
    participant B as Browser
    participant S as Next.js API
    participant P as Providers (Sarvam/Claude)
    participant D as PostgreSQL

    U->>B: Tap mic
    B->>B: MediaRecorder start (pulsing + timer)
    U->>B: Speak (TA/HI/EN mixed)
    B->>B: Tap / 2.5s silence / 30s cap → stop, release mic
    alt SARVAM_API_KEY set
        B->>S: POST /api/transcribe (audio)
        S->>P: Sarvam STT
        P-->>S: transcript + language
        S-->>B: { transcript, language, provider }
    else Key not set
        B->>B: Web Speech API
        B->>S: POST /api/entries/parse (transcript)
    end
    S->>S: LLM (if key) or ruleParser → ParseResult (Zod)
    S->>S: dateResolver.resolveDate (pure)
    S-->>B: ParseResult + resolvedDueDate
    B->>B: Confirmation card + TTS read-back
    alt Correct
        U->>B: "yes / seri / haan"
        B->>S: POST /api/entries
        S->>D: match/create Person, insert Entry (paise)
        S-->>B: 201 + chime
    else Correction
        U->>B: re-speak "no, 540 rupees"
        B->>S: POST /api/entries/parse (patch)
        Note over B: 2 failed rounds → editable card
    end
    U->>B: Tap "Ask Hushly"
    B->>S: POST /api/ask
    S->>D: filters → query (userId-scoped)
    alt 0 rows
        S-->>B: "I have no record of that" (no LLM)
    else rows
        S->>S: totals in code; LLM phrases (verified) or template
        S-->>B: answer + Evidence Cards
    end
```
