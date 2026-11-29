# Hushly Core — Requirements

Vertical slice: **Tap Mic → Transcribe → Parse → Date Resolve → Read-back & Confirm → Save → Ask Hushly**

---

## US-01 Voice Capture

**As** Murugan (shopkeeper),  
**I want to** tap a mic button and speak a credit entry in Tamil, Hindi or English (or mixed),  
**so that** the entry is captured hands-free without typing.

### Acceptance Criteria

| ID | Criterion |
|----|-----------|
| AC-01-1 | A 96 px mic button is visible on Home. Tapping it starts recording. |
| AC-01-2 | A pulsing indicator and a live timer are shown while recording. |
| AC-01-3 | Recording ends when the user taps again OR after 2.5 s of silence (detected from audio level). Hard cap: 30 s. |
| AC-01-4 | The mic is released (MediaStream stopped) when recording ends. |
| AC-01-5 | If mic permission is denied, show a plain-language explanation and offer sample chips and typed input. No crash. |
| AC-01-6 | If 0 s of audio is recorded (silence case), show "I didn't hear anything." and re-activate the mic. |
| AC-01-7 | If two consecutive silence retries occur, offer the typed input box. |

---

## US-02 Transcription

**As** Murugan,  
**I want** my spoken audio converted to text with the correct language tag,  
**so that** the parser receives accurate input.

### Acceptance Criteria

| ID | Criterion |
|----|-----------|
| AC-02-1 | `POST /api/transcribe` accepts audio (FormData), returns `{ transcript, language, provider }`. `language` ∈ `{ta-IN, hi-IN, en-IN}`. |
| AC-02-2 | With `SARVAM_API_KEY` set: audio is converted to the format the Sarvam STT adapter requires, sent to the live API, and the response mapped to the schema. |
| AC-02-3 | With `SARVAM_API_KEY` unset or empty: the endpoint returns `{ error: { code: "STT_KEY_NOT_SET", message: "..." } }` and the client uses browser Web Speech API, posts the resulting transcript directly to `/api/entries/parse`. |
| AC-02-4 | If the Sarvam call fails at runtime, the server degrades to returning the error code; the client falls back to Web Speech for that request and shows a non-blocking notice. No stack trace shown. |
| AC-02-5 | Audio body is rejected (400) if it exceeds the configured size limit (10 MB). |
| AC-02-6 | `/api/transcribe` is rate-limited to 20 req/min; excess returns 429. |

---

## US-03 Parse

**As** the system,  
**I want** the transcript parsed into a structured entry,  
**so that** the user can confirm accurate structured data.

### Acceptance Criteria

| ID | Criterion |
|----|-----------|
| AC-03-1 | `POST /api/entries/parse` accepts `{ transcript, language }` and returns a Zod-validated payload: `{ type, direction, person_name, person_aliases, amount_inr, due_text, title, confidence, needs_clarification, clarification_question }`. |
| AC-03-2 | With `ANTHROPIC_API_KEY` set: Claude is called with structured output / tool-call; Zod validates; on invalid output it retries once then falls back to the rule parser. |
| AC-03-3 | With `ANTHROPIC_API_KEY` unset: rule parser (`src/lib/ruleParser.ts`) is used. The rule parser alone must pass all 10 benchmark cases. |
| AC-03-4 | The rule parser recognises number words: `nooru`, `aayiram`, `irupathu`, `sau`, `hazaar`, `paanch sau`, `five hundred`, `1,200`, `1200`, `₹450`, `450 rupees`, `twelve hundred`. |
| AC-03-5 | Direction cues: `baaki`, `tharuvaru`, `tharanum`, `dena hai`, `owes me`, `pay me`, `udhaar` → `OWED_TO_ME`; `kodukkanum`, `I owe`, `I have to pay`, `de dunga`, supplier/wholesale/distributor context → `I_OWE`. |
| AC-03-6 | Type classification: money + person → `FOLLOWUP`; "remind me", "kharidna hai", "vaanganum" → `TASK`; otherwise `MEMORY`. |
| AC-03-7 | Missing fields return `null`; nothing is invented. |
| AC-03-8 | `/api/entries/parse` rate-limited to 20 req/min. |

**Edge cases:**

| ID | Case | Expected behaviour |
|----|------|--------------------|
| AC-03-E1 | Noise / unintelligible audio | `confidence < 0.4`, `needs_clarification: true`, question: "The shop is noisy, please say that again closer to the phone." |
| AC-03-E2 | Silence passed as transcript (`""`) | 400 with `{ error: { code: "EMPTY_TRANSCRIPT" } }` |
| AC-03-E3 | Misheard number ("450" heard as "150") | Read-back shows parsed value; user can correct inline or re-speak |
| AC-03-E4 | Mixed language ("Ramesh anna 450 baaki, Saturday tharuvaru") | Parsed correctly without language-switch prompt |
| AC-03-E5 | Key not set | Rule parser used; no crash; status badge updated |
| AC-03-E6 | LLM returns invalid JSON | Zod rejects; retry once; fall back to rule parser; non-blocking notice shown |

---

## US-04 Date Resolution

**As** the system,  
**I want** natural-language date expressions resolved to ISO dates in `Asia/Kolkata`,  
**so that** due dates are correct and the LLM never computes calendar arithmetic.

### Acceptance Criteria

| ID | Criterion |
|----|-----------|
| AC-04-1 | `resolveDate(text, now)` is pure TypeScript with no network calls. |
| AC-04-2 | Returns `{ date: string \| null, label: string, ambiguous: boolean }`. |
| AC-04-3 | Supports: today/tomorrow/yesterday, `naalaiku`/`naalai`/`nethu`/`indru`, `kal`/`parso`/`aaj`, weekdays in EN/TA/HI, "next week", "next Monday", "this Saturday", "month end", "1st", "in 3 days", "after 2 weeks". |
| AC-04-4 | A bare weekday resolves to the **next occurrence strictly after today** (not today itself). |
| AC-04-5 | Unknown text returns `{ date: null, label: "unknown", ambiguous: false }`. |
| AC-04-6 | ≥ 30 unit tests pass with fixed `now = 2026-11-29T01:45:00+05:30` (Sunday). "Saturday" → `2026-12-05`. |
| AC-04-7 | Month and year boundary cases are covered (e.g. "month end" on 29 Nov → 30 Nov; "in 3 days" crossing Dec 1). |

---

## US-05 Read-back & Confirm

**As** Murugan,  
**I want** the parsed entry read back to me aloud and shown on screen before saving,  
**so that** I can catch mistakes before they are stored.

### Acceptance Criteria

| ID | Criterion |
|----|-----------|
| AC-05-1 | A high-contrast confirmation card is shown with: person, direction label, amount (₹ with Indian grouping), due date (weekday + date formatted from resolved ISO date, never from LLM), confidence badge. |
| AC-05-2 | The entry is spoken aloud using the Sarvam TTS adapter (live) or `speechSynthesis` (fallback). |
| AC-05-3 | With `TTS` live: example read-back "Ramesh anna owes you ₹450, due Saturday, 5 December. Correct?" |
| AC-05-4 | With TTS key not set: same card shown; `speechSynthesis` reads aloud; no crash. If browser has no voice for the language, the text is shown as a caption. |
| AC-05-5 | User can tap **Yes** or say "yes / seri / haan / sari / theek hai" → proceeds to save. |
| AC-05-6 | User can tap **Edit** → fields become inline-editable; re-read-back after save of edits. |
| AC-05-7 | User can re-speak a correction → parsed as a patch to the pending entry → new read-back shown. After two failed correction rounds, the editable card opens automatically. |
| AC-05-8 | If `needs_clarification` is true OR any key field confidence < 0.6: ask exactly one short question (spoken + shown); do not save until answered. |

---

## US-06 Save

**As** Murugan,  
**I want** the confirmed entry saved to the database with the original transcript,  
**so that** I have an auditable record.

### Acceptance Criteria

| ID | Criterion |
|----|-----------|
| AC-06-1 | `POST /api/entries` accepts the confirmed payload; creates the entry; returns the created entry. |
| AC-06-2 | The original transcript, language, confidence, source (`VOICE \| SAMPLE \| TYPED`) and resolved `dueDate` are stored. |
| AC-06-3 | `Person` is matched by exact name or alias (`person_aliases`); if no match, a new `Person` row is created. If two people match, ask "Is this the same Ramesh?" before saving. |
| AC-06-4 | Money is stored as integer paise (`amount_inr * 100`). |
| AC-06-5 | A confirmation chime / visual plays after save. |
| AC-06-6 | `POST /api/entries` validates input with Zod; invalid input → 400. |
| AC-06-7 | Every query filters by `userId`. |

---

## US-07 Ask Hushly (Recall)

**As** Murugan,  
**I want to** ask questions about my saved entries in natural language,  
**so that** I get grounded, evidence-backed answers without guessing.

### Acceptance Criteria

| ID | Criterion |
|----|-----------|
| AC-07-1 | `POST /api/ask` accepts `{ question, language? }` and returns `{ answer, entries[], totalAmountPaise? }`. |
| AC-07-2 | The question is converted to structured filters (`person`, `direction`, `status`, `dateRange`, `keywords`). Live: LLM extracts as validated JSON. Fallback: rule-based filter extraction. |
| AC-07-3 | Date ranges in filters use `resolveDate`. |
| AC-07-4 | **Grounding — zero rows:** returns "I have no record of that in your saved entries" in the user's language. No LLM call is made. |
| AC-07-5 | **Grounding — rows found:** totals and counts computed in code. LLM receives only retrieved rows and must return the entry IDs it used. Any answer citing an ID not in the retrieved set is rejected; any amount not equal to the code-computed total is rejected. On rejection, a template answer built from the rows is used. |
| AC-07-6 | Fallback mode always uses the template answer (no LLM call). |
| AC-07-7 | Evidence Cards are shown for each row: original transcript, language badge, capture datetime, amount, status. |
| AC-07-8 | The answer is read aloud (TTS or speechSynthesis). |
| AC-07-9 | `/api/ask` rate-limited to 20 req/min. |

**Edge cases:**

| ID | Case | Expected behaviour |
|----|------|--------------------|
| AC-07-E1 | "Ramesh anna ku evlo baaki?" — Ramesh exists with entries | Returns sum, evidence cards, reads aloud |
| AC-07-E2 | "Who is Priya?" — no entries for Priya | "I have no record of that" — no LLM call |
| AC-07-E3 | LLM returns a cited ID not in retrieved set | Rejected; template answer used; non-blocking notice |
| AC-07-E4 | LLM returns wrong total | Rejected; template answer used |
| AC-07-E5 | "What is due today?" | Filters by `dueDate = today` from `resolveDate`; returns matching entries |

---

## US-08 Voice Sample Simulator

**As** a judge or new user,  
**I want to** tap a sample chip and experience the full capture flow without speaking,  
**so that** I can evaluate the product without a mic or API keys.

### Acceptance Criteria

| ID | Criterion |
|----|-----------|
| AC-08-1 | Five sample chips are always visible on Home (with or without keys). |
| AC-08-2 | Tapping a chip plays the phrase aloud via `speechSynthesis`. If no voice is available for that language, the text is shown as a caption. |
| AC-08-3 | The transcript feeds the real parse → resolve → read-back → confirm → save path. `source = SAMPLE`. No part of the pipeline is faked after the transcript. |
| AC-08-4 | Sample 4 ("Lakshmi akka 600... no no, 650 rupees, naalaiku kodukkanum") demonstrates correction handling. |
| AC-08-5 | Sample chips work with zero API keys. |

---

## US-09 Status Badges & Zero-key Boot

**As** Murugan (or a judge),  
**I want** the app to boot with no `.env` and show which providers are live or unavailable,  
**so that** I always know the app state and it never crashes.

### Acceptance Criteria

| ID | Criterion |
|----|-----------|
| AC-09-1 | `GET /api/health` returns `{ stt, llm, tts }` each with `status: "live" \| "key_not_set" \| "error"` and `provider` name. |
| AC-09-2 | Home shows badges: "Sarvam: Live" (green) or "Sarvam: Key not set" (amber), "Claude: Live" or "Claude: Key not set", same for TTS. |
| AC-09-3 | With no `.env` file and no keys, the app boots, shows all "Key not set" badges, and the full sample chip flow completes without error. |
| AC-09-4 | No stack traces are ever shown to the user. All errors render as user-friendly messages with a Retry button where applicable. |
