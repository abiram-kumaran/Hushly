# HUSHLY MASTER BUILD PROMPT

Paste everything below this line into your AI coding agent.

---

# ROLE
You are a Principal Full-Stack Engineer, Voice-AI Architect and Product Designer. Build **HUSHLY** ("Speak it once. Hushly keeps it useful."): a voice-first, two-way credit and promise tracker for small shopkeepers and tradespeople in India. Hackathon: Scaler x Wispr Flow "India Runs on Voice", Round 2, theme "Livelihoods and small business". Judges will run your repo, so it must work on the first try.

Work autonomously. Do not ask me questions. If something is unclear, choose the simplest option, write it in `DECISIONS.md`, and continue. Never leave TODOs, stubs, placeholder buttons or mock data in the UI.

# 1. NON-NEGOTIABLE COMPLIANCE RULES
1. **One command boot.** `docker compose up --build` from the repo root starts everything and serves the app at `http://localhost:3000`. The compose file includes PostgreSQL 16 with a healthcheck. The app container waits for the database, applies the schema, seeds demo data (idempotently, never duplicating on restart) and then starts.
2. **Zero-key boot.** Never commit real keys. Ship `.env.example` listing every variable (`SARVAM_API_KEY`, `ANTHROPIC_API_KEY`, `DATABASE_URL`, `STT_PROVIDER`, `LLM_PROVIDER`, `TTS_PROVIDER`, `ANTHROPIC_MODEL`). If `.env` is missing or keys are empty, the app must still boot straight into Home with no errors and no crash on any screen.
3. **"Key not set" mode.** When a key is missing, show a clear status badge ("Sarvam: Key not set", "Claude: Key not set", or "Live" in green) and automatically switch that layer to its fallback: STT falls back to the browser Web Speech API plus the Voice Sample Simulator; the parser falls back to a deterministic rule-based parser; TTS falls back to browser `speechSynthesis`. The full capture-confirm-save-recall loop must work with no keys.
4. **No auth wall.** No login, signup, roles, admin panel, password reset, cron or settings page. Boot directly into one pre-seeded workspace: "Murugan General Stores" (user speaks Tamil, Hindi, English). Single implicit user; keep a `user_id` column anyway so the schema is honest.
5. **Every visible button works** and is backed by the real database. If a feature is not built, its button does not exist.
6. **One core flow, done perfectly:** speak, understand, read back, confirm, save, ask, answer with evidence.

# 2. HOW YOU MUST WORK
1. Before writing code, output an 8-line architecture and file-tree summary and write assumptions to `DECISIONS.md`. Then start Milestone 1 immediately.
2. After every milestone: run the tests, run `docker compose up --build`, open the app, fix everything that breaks, then move on. Do not declare a milestone done until it runs.
3. Keep `README.md` (exact run steps, `.env.example` table, architecture diagram in text or Mermaid, how to test, known limits) and `DECISIONS.md` current.
4. Check current provider documentation (Sarvam AI speech-to-text and text-to-speech, Anthropic API) before writing adapter code. Do not guess endpoints, parameter names, audio formats or model names. Put every provider detail in the adapter files only, so a fix is a one-file change. If a live provider call fails at runtime, degrade to the fallback for that request, show a small non-blocking notice, and never show a stack trace.
5. Prefer small, boring, verified code over clever code. Aim for a working product in a few hours, not a framework.

# 3. PRODUCT
**Users:** kirana owners, tailors, mechanics, delivery and gig workers in Tier 2 and Tier 3 towns, 25 to 60, mid-range Android phones, noisy shops, patchy internet. They speak Tamil, Hindi or English, often mixed in one sentence: "Ramesh anna 450 baaki, Saturday tharuvaru".

**Differentiator:** it is not a ledger. It tracks two-way commitments (`OWED_TO_ME` and `I_OWE`), reads every entry back aloud before saving, and answers questions only from saved entries, citing the original transcript. When nothing matches it says "I have no record of that" and does not guess.

# 4. TECH STACK
Next.js 14+ (App Router), TypeScript (strict), Tailwind CSS, Zod, PostgreSQL 16, Prisma. PWA manifest so it is installable. Test runner: Vitest. No other heavy dependencies.

# 5. DATA MODEL (Prisma)
- `User`: id, name, shopName, languagePref, createdAt. One seeded row: Murugan, "Murugan General Stores".
- `Person`: id, userId, name, aliases (String[]), createdAt. Used to match "Ramesh anna", "Ramesh" and "ரமேஷ் அண்ணா" to one person.
- `Entry`: id, userId, type (`FOLLOWUP | TASK | MEMORY`), title, personId (nullable), amountPaise (Int, nullable), direction (`OWED_TO_ME | I_OWE`, nullable), dueDate (Date, nullable), dueText (String, nullable), status (`PENDING | DONE | SNOOZED`), transcript, language, confidence (Float), source (`VOICE | SAMPLE | TYPED`), createdAt, updatedAt, completedAt (nullable).
- Index on `(userId, status, dueDate)` and on `personId`.
- Store money as integer paise. Display as ₹ with Indian digit grouping (₹1,200 and ₹1,50,000).
- Every query filters by `userId`.

# 6. CORE VOICE CAPTURE FLOW
1. **Tap the mic** (Home, 96 px button). Pulsing indicator plus a live timer. Say "Sollunga" / "Boliye" / "Go ahead" via TTS only if TTS is live; otherwise just show the indicator. Recording ends on tap or after 2.5 seconds of silence (detect silence from the audio level in the browser). Hard cap 30 seconds. Record only after a tap; the mic is released when recording ends.
2. **Transcribe** `POST /api/transcribe`: accepts audio, returns `{ transcript, language, provider }` with language one of `ta-IN`, `hi-IN`, `en-IN`. Live mode uses the Sarvam speech-to-text adapter (convert audio to the format the API requires, for example WAV, inside the adapter). Key-not-set mode uses the browser Web Speech API on the client and posts the transcript straight to `/api/entries/parse`.
3. **Parse** `POST /api/entries/parse`: takes `{ transcript, language }` and returns validated JSON:
   `type`, `direction`, `person_name`, `person_aliases[]`, `amount_inr`, `due_text`, `title`, `confidence` (0 to 1), `needs_clarification`, `clarification_question` (in the user's language).
   - Live mode: Claude with JSON-schema or tool-call structured output. Validate with Zod; on invalid output retry once, then use the rule-based parser.
   - Fallback mode: deterministic parser (see section 8).
   - Never invent a person, amount or date. Missing means `null`.
4. **Resolve the date in code** with `src/lib/dateResolver.ts` (section 7). The LLM never computes calendar dates.
5. **Read back and confirm.** Show a high-contrast confirmation card and speak it aloud (Sarvam TTS or `speechSynthesis` fallback), for example: "Ramesh anna owes you ₹450, due Saturday, 5 December. Correct?" Format the weekday and date from the resolved date, never from the LLM. The user can: tap Yes or say "yes / seri / haan / sari / theek hai"; tap Edit and change fields inline; or re-speak a correction ("no, 540 rupees"), which is parsed as a patch to the pending entry and read back again. After two failed correction rounds, open the editable card automatically.
6. **Save** `POST /api/entries`: store the entry with the original transcript, language, confidence and resolved due date, plus a chime or short confirmation. Create or match the `Person` by alias; ask "Is this the same Ramesh?" only if two people match.
7. If `needs_clarification` is true or any key field is under 0.6 confidence, ask exactly one short question (spoken and shown) and save nothing until answered.

# 7. DATE RESOLVER (`src/lib/dateResolver.ts`)
Pure TypeScript, no network. Signature: `resolveDate(text: string, now: Date): { date: string | null; label: string; ambiguous: boolean }`. `now` is injected so tests are deterministic. All logic in `Asia/Kolkata`. Support, case- and script-insensitive: today, tomorrow, day after tomorrow, yesterday; `naalaiku`, `naalai`, `nethu`, `indru`; `kal`, `parso`, `aaj`; weekdays in English, Tamil (`sanikizhamai`, `thingal`, etc.) and Hindi (`shaniwar`, `somvaar`, etc.), where a bare weekday means the next occurrence strictly after today; "next week", "next Monday", "this Saturday", "month end", "end of the month", "1st", "in 3 days", "after 2 weeks". Unknown text returns `date: null`. Write at least 30 unit tests including month and year boundaries and a fixed `now` of `2026-11-29T01:45:00+05:30` (a Sunday), where "Saturday" resolves to `2026-12-05`.

# 8. DETERMINISTIC FALLBACK PARSER (`src/lib/ruleParser.ts`)
Must be good enough that the 10 benchmark cases pass without any key.
- Number words and digits: `nooru`, `aayiram`, `irupathu`, `sau`, `hazaar`, `paanch sau`, `five hundred`, `1,200`, `1200`, `₹450`, `450 rupees`, `450 baaki`, "twelve hundred".
- Direction cues. OWED_TO_ME: `baaki`, `tharuvaru`, `tharanum`, `dena hai`, `dega`, `owes me`, `pay me`, `udhaar`. I_OWE: `kodukkanum`, `dena hai` said by the owner about a supplier, `I owe`, `I have to pay`, `de dunga`. Use cue plus context (supplier, wholesale, distributor means I_OWE); when unsure set `needs_clarification` with a question.
- Person: the capitalised or named token near the cue, with honorifics (`anna`, `akka`, `bhaiya`, `ji`, `sir`, `madam`) kept as aliases.
- Types: money plus person means FOLLOWUP; "remind me", "need to", "kharidna hai", "vaanganum" means TASK; otherwise MEMORY.
- Title is a short clean summary in the spoken language.

# 9. EVIDENCE-BACKED RECALL ("Ask Hushly", `POST /api/ask`)
1. User taps "Ask Hushly" and speaks or types: "Ramesh anna ku evlo baaki?", "Who owes me money this week?", "Naan yaarukku enna promise pannen?", "Ramesh ne kitna dena hai?", "What is due today?".
2. Convert the question to structured filters: `person`, `direction`, `status`, `dateRange`, `keywords`. Live mode: LLM extracts filters as validated JSON; fallback mode: rules plus alias matching. Date ranges come from the date resolver.
3. Query Postgres with those filters (alias match, trigram or `ILIKE` fallback).
4. **Grounding guardrail:**
   - Zero rows: return "I have no record of that in your saved entries" immediately, in the user's language, with no LLM call.
   - Rows found: compute totals and counts in code. Pass only those rows to the LLM to phrase a short spoken answer in the user's language; the LLM must return the entry ids it used. Reject any answer citing an id that was not retrieved, and any amount not equal to the code-computed amount, then fall back to a template answer built from the rows.
   - Fallback mode always uses the template answer.
5. Show the spoken answer plus **Evidence Cards**: original transcript, language badge, capture date and time, amount, status. Read the answer aloud.
6. Voice commands that act on entries: "Ramesh paid" marks done, "move to Monday" snoozes, "delete that" asks for confirmation then deletes. Each uses the same parse path and confirmation.

# 10. INTERACTIVE VOICE SAMPLE SIMULATOR
Always visible on Home as "Try a sample" chips (works with or without keys, and is the main judge path). Five samples:
1. Tamil-English: "Ramesh anna 450 baaki, Saturday tharuvaru"
2. Hindi-English: "Sunita ji ka 1200 rupaye baaki hai, parso dene ko bola hai"
3. English: "I owe the milk supplier 3500 rupees, I will pay on Monday"
4. Noisy correction: "Lakshmi akka 600... no no, 650 rupees, naalaiku kodukkanum" (shows correction handling)
5. Memory: "Remind me the book Priya recommended is Atomic Habits"

Tapping a chip plays the phrase aloud through `speechSynthesis` (if the browser has no voice for that language, show the text as a caption instead) and feeds the transcript through the real parse, resolve, read-back, confirm and save path, marked `source = SAMPLE`. No part of the pipeline is faked after the transcript.

# 11. UI / UX
Mobile-first at 360 px, centered shell on desktop (max width about 480 px with a calm background), responsive for tablet.
- Palette: background `#FAF7F2`, cards `#FFFFFF`, ink `#1F1B16`, voice accent terracotta `#C2410C`, owed-to-me green `#2F7D4F`, I-owe and overdue red `#B42318`. Fonts: Inter, Noto Sans Tamil, Noto Sans Devanagari (self-host or subset so the app works offline in Docker).
- High contrast, 16 px minimum body text, large tap targets (44 px minimum), generous spacing, subtle transitions, every icon button has a text label.
- Loading skeletons, empty states with a spoken prompt, error states with a Retry button. Respect `prefers-reduced-motion`.
- Bottom navigation on mobile with four items:
  1. **Home:** status badges (Live or Key not set per provider), summary cards (Total owed to me, Total I owe, Overdue count), 96 px mic button ("Tap to speak"), "Ask Hushly" button, sample chips, a "Due today" list with one-tap Mark paid and Snooze, and recent entries.
  2. **Ledger:** tabs Owed to me, I owe, Completed; search; per-person running balances; tap a person for their entries.
  3. **Memory:** all entries with verbatim transcript, language badge, timestamp, inline edit, delete (with confirm), and CSV export.
  4. **About:** the 10-case accuracy benchmark runner (results table with pass or fail and the actual parse), provider status, architecture summary, and the privacy statement.
- UI language: English by default with a Tamil / Hindi / English switch for the main labels, plus spoken replies in the language the user spoke.
- Always show when the mic is active. Provide a typed input for correction and for Ask.

# 12. ERROR HANDLING (user-facing behaviour)
- Low confidence or noise: "The shop is noisy, please say that again closer to the phone." Two retries, then offer the typed box.
- Silence: "I didn't hear anything." Keep the mic ready.
- Misheard name or number: always read back both. For a doubtful name suggest the closest saved names.
- Mixed languages: normal, never ask the user to choose a language.
- Unsupported language: reply in the nearest supported language and offer Tamil, Hindi, English.
- Mic permission denied: explain clearly and offer the sample chips and typed input.
- Provider failure or no internet: switch that layer to its fallback for the request; if the audio cannot be processed, keep it and say "Saved, I'll finish when the internet returns" (a simple in-browser queue with retry is enough).
- All API errors return `{ "error": { "code", "message" } }`; validate every input with Zod; limit audio size; rate-limit `/api/transcribe`, `/api/entries/parse` and `/api/ask` in memory (for example 20 per minute). Sanitize and escape output. Never log full transcripts or keys.

# 13. API SUMMARY
`POST /api/transcribe`, `POST /api/entries/parse`, `POST /api/entries`, `GET /api/entries?type&status&person&from&to&q`, `PATCH /api/entries/:id`, `DELETE /api/entries/:id`, `POST /api/ask`, `POST /api/tts`, `GET /api/summary`, `GET /api/people`, `GET /api/export` (CSV), `GET /api/health` (provider status), `POST /api/benchmark` (runs the 10 cases).

# 14. SEED DATA
Seed relative to the current date, never hard-coded dates, about 25 entries over the last three weeks in Tamil-English, Hindi-English and English: Ramesh anna (Rs 450 milk and groceries), Lakshmi akka (Rs 1,200 tailoring advance), Sunita ji (Rs 800), a wholesale supplier (I owe Rs 3,500, due next Monday), a few overdue, a few done, two tasks and two memories. Include verbatim transcripts. The seed runs once; restarting must not duplicate.

# 15. BENCHMARK (10 CASES)
Ship `tests/benchmark.json` with 10 spoken-text cases (at least 3 Tamil-English, 3 Hindi-English, 2 English, 2 noisy or corrected) with the expected type, direction, person, amount and due date, resolved against a fixed `now`. The About screen runs them live and shows the pass rate. Report the real number honestly; never hide failures.

# 16. TESTS (run and fix before finishing)
- Unit: date resolver (30+), number parser, rule parser, alias matching, Zod schemas.
- Integration: parse, resolve, confirm, save, ask, mark done in one scripted run, in fallback mode.
- API: invalid input, rate limits, "no record" path never calls the LLM, rejection of a cited id that was not retrieved.
- A grounding test: totals in answers equal totals computed from the database.
- Manual UI check on a 360 px viewport: tap sample chip, confirm, see it in Ledger, ask about it, see the evidence card.

# 17. SUBMISSION DOCUMENTS (in `/docs/`)
1. `PITCH_DECK_TEXT.md`: plain text only, 10 slides, no images: (1) Problem and hook, (2) The solution and two-way promise engine, (3) Live product flow, (4) Market (use only figures you can cite; link or name the source, and mark anything uncertain as an estimate), (5) Why voice and code-mixing, (6) Third-party dependencies (Sarvam, Anthropic, PostgreSQL, Docker) with approximate cost per capture stated as an estimate with the assumptions shown, availability risks and the fallback for each, (7) Accuracy and trust guardrails, including your measured benchmark result, (8) Go-to-market, (9) Differentiation versus Khatabook and basic notes apps, (10) Team and roadmap.
2. `DEMO_SCRIPT.md`: a 2 minute 45 second script with timestamps: 0:00 notebook problem; 0:20 live Tamil-English capture with spoken read-back; 1:00 noisy or corrected capture; 1:35 Ask Hushly with evidence card; 2:10 zero-hallucination "no record" test; 2:25 `docker compose up` and no-key resilience, then closing impact.

# 18. MILESTONES (verify each by running it)
1. **Scaffold:** Next.js, Prisma, Postgres, Dockerfile, compose with healthcheck, `.env.example`, idempotent seed. `docker compose up --build` boots on port 3000 with zero keys.
2. **Core logic:** date resolver with tests, rule parser, provider adapters (STT, LLM, TTS) with live and fallback modes and the status endpoint.
3. **Flows:** capture, read-back, confirm, edit, save; Ask Hushly with grounding guardrail and evidence cards; sample simulator.
4. **Screens and polish:** all four screens, error and empty states, CSV export, benchmark runner, tests passing, both docs generated, README finalized, then run `docker compose down -v && docker compose up --build` from scratch and confirm the full loop works with no keys.

# 19. DEFINITION OF DONE
A judge clones the repo, runs one command, opens localhost:3000, taps a sample chip or the mic, hears the read-back, confirms, sees the entry in the Ledger, asks a question and gets a grounded answer with the original transcript, and asks something unknown and gets "I have no record of that". All tests pass. README is accurate. No secrets are committed.

Now begin: output the 8-line architecture and file tree, write `DECISIONS.md`, and start Milestone 1.
