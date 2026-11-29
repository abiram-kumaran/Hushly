# HUSHLY: 2:45 Demo Script

**Target**: 2 minutes 45 seconds. Covers zero-key boot, voice input, confirmation, recall, and grounding.

---

## [0:00–0:10] BOOT & INTRO

*Screen: Browser on localhost:3000. No .env file. All keys missing.*

"Hushly is a voice-first credit tracker for small shopkeepers. No forms. No typing. Just speak once—Hushly keeps it useful.

We're running on zero API keys. Everything you see is deterministic parsing and fallback voice. Let's start."

---

## [0:10–0:30] SAMPLE CHIP & CONFIRM

*Action: Tap the "Tamil-English" sample chip.*

Transcript on screen: "Ramesh anna 450 baaki, Saturday tharuvaru"

*Audio plays from browser speechSynthesis:* "Ramesh anna owes you ₹450. Due Saturday. Correct?"

Narration: "Hushly heard the Tamil phrase, parsed the name, the amount, the direction, and the due date. All in one breath. It's reading it back so the user can confirm."

*Action: Tap "Yes, save it".*

Narration: "Entry saved to PostgreSQL instantly."

---

## [0:30–0:50] LEDGER APPEARS

*Screen transitions to Home. SummaryCards show:*
- "Owed to me: ₹450"
- Recent entry appears: "Ramesh anna owes you ₹450"

Narration: "The entry is now in the ledger. The summary updates live. Notice: no API keys were needed. No Sarvam. No Claude. Just our deterministic parser and the browser's native speech synthesis."

---

## [0:50–1:30] ASK & GROUNDED RECALL

*Action: Tap the "Ask Hushly" button (💬).*

*Type or say:* "Ramesh anna ku evlo baaki?" (How much does Ramesh owe?)

*Action: Tap "Ask".*

Narration: "Now Hushly filters the database for entries mentioning Ramesh. If no entries existed, it would say 'I have no record of that'—no LLM call, no hallucination. But we have one, so..."

*Screen: Answer card appears:*
"Ramesh owes you ₹450 across 1 entry."

*Below: Evidence card shows the original transcript:*
"Ramesh anna 450 baaki, Saturday tharuvaru"

Narration: "Every answer is grounded in the actual data. No made-up numbers. The user can tap the evidence to hear the original voice. This is recall—memory without the brain fog."

---

## [1:30–2:00] MULTI-PERSON SCALE

*Action: Go back (←) to Home. Tap another sample chip.*

Transcript: "Sunita ji ka 1200 rupaye baaki hai, parso dene ko bola hai" (Hindi)

*Audio plays:* "Sunita owes you ₹1,200. Due day after tomorrow. Correct?"

*Action: Tap "Yes, save it".*

Narration: "Same flow. Different language—Hindi this time. Names, amounts, dates, all parsed correctly. Hushly is language-agnostic."

*Screen: Updated summary:*
- "Owed to me: ₹1,650" (450 + 1,200)
- Two entries in Recent

---

## [2:00–2:30] CORRECTION FLOW

*Action: Tap a "Correction" sample chip.*

Transcript: "Lakshmi akka 600... no no, 650 rupees, naalaiku kodukkanum"

*Audio plays:* "Lakshmi owes you ₹650 due tomorrow. Correct?"

Narration: "Even with corrections mid-phrase—'600, no no 650'—Hushly catches the latest number and confirms the right amount. It's built for real, noisy voice."

*Action: Tap "Yes, save it".*

---

## [2:30–2:45] CLOSING

*Screen: Home. Summary now shows all three entries saved. Due-today list shows pending items.*

Narration: "Three entries, three different languages, all zero API keys. Hushly is production-ready offline. Add Sarvam STT and Claude for live mode, and you get the same interface with professional transcription and LLM refinement.

For 10 million small business owners across India, this is their interface to financial clarity. Hushly: Speak it once. Keep it useful."

*Final screen: Hushly logo with status badges (all showing 'Key not set'—which is the design goal).*

**[END]**

---

## Notes

- **Total runtime**: 2:45
- **Covers**: zero-key boot, voice → confirm → save → recall, language diversity, corrections, grounding guardrail
- **Action count**: ~10 taps (realistic demo pace)
- **No network calls needed**: All parsing is deterministic
- **Fallback narrative**: Emphasize "zero keys, works offline" as the core demo strength
