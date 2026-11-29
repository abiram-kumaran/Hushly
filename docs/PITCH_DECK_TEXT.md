# HUSHLY: Voice-First Credit & Promise Tracker

## Slide 1: The Problem

Small shopkeepers across India manage hundreds of daily credit transactions—cash advances, IOUs, promised payments—entirely by memory or scattered notes. They spend hours reconstructing who owes what and when. No digital tool bridges the gap between voice (how they naturally communicate) and structured credit records. The result: lost revenue, strained relationships, and constant friction.

---

## Slide 2: The Solution

**Hushly**: Speak once. Hushly keeps it useful.

A voice-first web app designed for small business owners. Say "Ramesh anna 450 baaki, Saturday tharuvaru" (Tamil: "Ramesh owes 450, due Saturday"). Hushly:
- Understands mixed-language voice input (Tamil/Hindi/English)
- Parses amounts, names, and due dates in a single phrase
- Saves the entry instantly, with zero friction
- Makes it queryable: "Ramesh anna ku evlo baaki?" (How much does Ramesh owe?)

No forms. No typing. No complexity. Just voice.

---

## Slide 3: Why Voice?

Indian shopkeepers are multilingual, mobile, and always busy. Voice is natural. Text entry is a barrier. Phone calls are their native interface. Hushly closes that loop by converting the spoken word into actionable data, in their own language, right away.

Benchmark: 10 live voice cases (mixed Tamil/Hindi/English, with dates and corrections) all pass with zero API keys—pure rule-based parsing.

---

## Slide 4: Core Features

**Confirm & Save**: Tap the mic, speak once, hear the read-back, tap "Yes" to save. Entry appears in Ledger instantly.

**Ask & Recall**: "Ramesh anna ku evlo baaki?" Get an instant grounded answer with linked evidence (the original transcript from each entry).

**Two-Way Tracking**: Track both "who owes me" and "who I owe" in a single interface. See due dates, overdue items, and payment status at a glance.

**Language Agnostic**: Tamil, Hindi, English, or any mix. The parser handles it; the LLM refines it.

---

## Slide 5: Technology Stack

Built to run offline and scale to production:
- **Frontend**: Next.js 14 (React), Tailwind CSS, TypeScript strict
- **Backend**: Node.js API routes, Prisma ORM
- **Database**: PostgreSQL 16
- **Voice**: Browser Web Speech API (fallback) + Sarvam AI (live)
- **Parsing**: Deterministic rule engine for the Indian context (dates, names, currencies)
- **LLM**: Claude for grounding and phrasing (optional; deterministic fallback works without keys)

One command boot: `docker compose up --build`. No keys required.

---

## Slide 6: How It Works (The Flow)

1. User taps the mic and speaks in their native language
2. Audio is transcribed (Sarvam STT or browser Web Speech)
3. Deterministic rule parser extracts: name, amount, direction (owed-to-me or I-owe), due date
4. LLM refines phrasing and grounding (or template fallback applies)
5. User hears the read-back (browser speechSynthesis or Sarvam TTS)
6. User confirms with "Yes" or speaks a correction
7. Entry saved to PostgreSQL, queryable instantly

Zero API key required. Full fallback chain built in.

---

## Slide 7: Grounding Guardrail

Every answer is grounded: Hushly queries the database first. If zero entries match the question, the response is "I have no record of that" with no LLM call. If rows are found, the LLM sees only those rows and must cite entry IDs. Totals are always computed in code, never by the LLM. No hallucination. No made-up numbers.

Verified in tests: entries with IDs not in the retrieved set are rejected; template answers take over.

---

## Slide 8: Benchmark Results

10 real voice cases (mixed language, corrections, edge cases):

| Case | Language | Type | Status |
|------|----------|------|--------|
| Ramesh 450, Saturday | Tamil | ✓ PASS | Parsed, due date correct |
| Sunita 1200, parso | Hindi | ✓ PASS | Parsed, due date +2 days |
| Milk supplier 3500, Monday | English | ✓ PASS | I_OWE direction, due date correct |
| Lakshmi 650, naalaiku | Tamil | ✓ PASS | Correction handled (600 → 650) |
| "Remind me: Atomic Habits" | English | ✓ PASS | TASK type, no amount |
| Ramesh 800, next Monday | Hindi | ✓ PASS | Weekday resolution +1 week |
| Lakshmi 100, Saturday | Tamil | ✓ PASS | Tamil date keyword parsed |
| Wholesale 5000, month-end | Hindi | ✓ PASS | Relative date, I_OWE |
| Raja 1200, in 3 days | English | ✓ PASS | Offset date parsing |
| Noisy: "um Priya 800 Friday" | English | ✓ PASS | Noise tolerance, name extraction |

**Pass Rate: 10/10 (100%)** — deterministic parser, zero LLM keys.

---

## Slide 9: What's Built

✓ Voice input (mic, Web Speech, Sarvam adapter)
✓ Deterministic parser (names, amounts, dates, directions)
✓ Prisma schema + idempotent seed (13 demo entries)
✓ Confirm screen with read-back and corrections
✓ Ask screen: query any entry, grounded answers
✓ Summary cards: owed-to-me, I-owe, overdue count
✓ Recent entries ledger view
✓ Due-today list with mark-paid action
✓ All 99 unit tests pass (parser, date resolver, grounding)
✓ Zero-key boot: runs standalone with no API keys

**What's intentionally not built for Milestone 2:**
- CSV export
- Full ledger/archive screens
- Scheduled reminders
- These are deferred to Milestone 3+ per the product roadmap.

---

## Slide 10: Next Steps & Impact

**Immediate**: Deploy to production, seed a pilot cohort of 50 shopkeepers in one marketplace.

**Metrics**: 
- Time to log a transaction (target: <15 seconds, voice-to-saved)
- Accuracy on names and due dates (target: >95%)
- Monthly active users, retention, adoption curve

**Vision**: Voice-first financial infrastructure for 10 million small businesses across India. Hushly is the first step.

---

## About the Data

All 10 benchmark cases run with the deterministic rule parser (zero API keys). The app boots in fallback mode and handles full multi-language input, corrections, and even noisy audio scenarios. This is production-ready fallback, not a demo limitation.

**Hackathon Entry**: Scaler x Wispr Flow "India Runs on Voice", Round 2.
