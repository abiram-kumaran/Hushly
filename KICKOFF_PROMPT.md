# First message to Kiro (paste this after the three files are in place)

Read `AGENTS.md`, `.kiro/steering/hushly-rules.md` and `docs/HUSHLY_MASTER_PROMPT.md` fully before doing anything. Do not write application code yet.

Step 1, vertical-slice spec. Create a spec for ONE slice only: Tap Mic -> Transcribe -> Parse -> Date resolve -> Spoken read-back and confirm -> Save -> Ask Hushly (answer with original transcript, and "I have no record of that" on an empty match). Put it in `.kiro/specs/hushly-core/` as three files:
- `requirements.md`: user stories with testable acceptance criteria (include the noise, silence, misheard number, mixed-language, correction and key-not-set cases).
- `design.md`: the architecture, Prisma data model, every API route with request and response schemas, the provider adapter interfaces with their fallbacks, the grounding guardrail, the date resolver contract, the sample simulator path, and a Mermaid sequence diagram of the flow.
- `tasks.md`: ordered tasks that map to Milestones 1 to 3 of the master prompt, each with the test that proves it. Milestone 4 (screens polish, docs) is listed last and not started.

Step 2. Stop and show me the three files. I will reply "approved" or give changes. Make no code changes before that.

Step 3 (after approval). Execute tasks in order. After each task run the tests. After Milestone 1 and again after Milestone 3, run `docker compose down -v && docker compose up --build`, open http://localhost:3000, and confirm a clean zero-key boot and the full loop through the sample chips. Fix every failure before moving on. Record decisions in `DECISIONS.md`.

If time is short, finish Milestones 1 to 3 first; they must give a working capture-to-recall loop.
