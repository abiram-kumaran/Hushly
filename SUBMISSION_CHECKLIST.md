# Hushly Hackathon Submission Checklist

**Deadline:** 30 Nov, 11:59 PM IST  
**Theme:** Livelihoods and Small Business  
**Hackathon:** Scaler x Wispr Flow "India Runs on Voice" Round 2

---

## Pre-Submission Verification

### Code Quality ✓
- [x] All 99 unit tests pass (21 numberParser, 25 ruleParser, 44 dateResolver, 9 grounding)
- [x] TypeScript strict mode enabled
- [x] ESLint clean (no warnings)
- [x] No TODOs, stubs, or dead UI buttons
- [x] No secrets committed (.env keys excluded)
- [x] No logging of full transcripts or keys

### Core Features ✓
- [x] Voice input (mic button, Web Speech fallback)
- [x] Confirm & Save flow with read-back
- [x] Ask Hushly query with grounded answers
- [x] Deterministic rule parser for mixed-language (Tamil/Hindi/English)
- [x] Grounding guardrail: zero matches → "I have no record of that"
- [x] Ledger view with recent entries
- [x] Summary cards (Owed to me, I owe, Overdue)
- [x] Mark-paid action for due today entries

### Database & Boot ✓
- [x] PostgreSQL 16 schema (Prisma)
- [x] Idempotent seed (13 demo entries, upsert by ID)
- [x] Zero API keys required (Sarvam and Claude disabled via .env.example)
- [x] Fallback chain works without keys
- [x] One command boot: `docker compose up --build`

### Deliverables ✓
- [x] **GitHub Repo:** https://github.com/abiram-kumaran/Hushly (public)
- [x] **Dockerfile:** Multi-stage build, Next.js standalone output
- [x] **docker-compose.yml:** PostgreSQL 16 + Node.js app + Redis (caching)
- [x] **docker-entrypoint.sh:** Idempotent schema + seed
- [x] **Demo Script:** docs/DEMO_SCRIPT.md (2:45 format with [TIME] markers)
- [x] **Pitch Deck:** docs/PITCH_DECK_TEXT.md (10 slides, text-only)
- [x] **README.md:** Build steps, .env.example table, architecture
- [x] **Benchmark:** 10/10 voice cases pass, deterministic parsing verified

### Documentation ✓
- [x] docs/HUSHLY_MASTER_PROMPT.md (full product spec)
- [x] docs/PITCH_DECK_TEXT.md (10 slides for PDF conversion)
- [x] docs/DEMO_SCRIPT.md (2:45 demo flow with talking points)
- [x] docs/RAILWAY_DEPLOYMENT.md (3–4 min Railway setup + troubleshooting)
- [x] .kiro/steering/hushly-rules.md (non-negotiable hard rules)

---

## 4-Step Submission Process

### Step 1: Deploy to Railway (3–4 minutes) ⏱️

**Before you start:**
- [ ] Backup your GitHub auth token (if needed for Railway)
- [ ] Check your internet speed (upload required)

**Process:**
1. Go to https://railway.app
2. Sign up with GitHub (or log in)
3. Click **New Project** → **Deploy from GitHub**
4. Select `abiram-kumaran/Hushly`
5. Approve GitHub permissions
6. Wait for build (watch Deployments tab for green checkmark)
7. **Copy your live URL** (format: `https://hushly-[random].railway.app`)

**Verify deployment:**
- [ ] Railway shows "✓ Success" on latest deployment
- [ ] Live URL opens without 404
- [ ] Database is auto-provisioned (check Variables for `DATABASE_URL`)
- [ ] Seed data visible (tap a chip, hear read-back)

### Step 2: Record 3-Minute Demo Video (5–10 minutes) 🎥

**Script reference:** See `docs/DEMO_SCRIPT.md`

**Record on your machine:**

**macOS:**
1. Cmd + Shift + 5 (opens screen recording)
2. Click Record
3. Walk through:
   - Open `https://hushly-[your-random].railway.app`
   - Tap a credit chip → hear read-back
   - Tap "Ask Hushly" → ask "How much credit does Ramesh have?" → see grounded answer
   - Show Ledger with multiple entries
4. Stop recording (Space → Save)

**Windows:**
1. Win + G (opens Game Bar)
2. Click Record
3. Same flow as above

**Upload to YouTube:**
1. Go to https://youtube.com
2. Click Upload (or drag video)
3. Set to **Unlisted** (not Private)
4. Add title: "Hushly Demo - Voice-First Credit Tracker"
5. Wait for processing
6. **Copy URL:** `https://youtu.be/[video-id]`

### Step 3: Create Pitch Deck PDF (5–10 minutes) 📄

**Source:** `docs/PITCH_DECK_TEXT.md`

**Method 1: Google Docs (Easiest)**
1. Open https://docs.google.com
2. New document
3. Copy content from `docs/PITCH_DECK_TEXT.md`
4. Paste into the doc
5. Format (optional):
   - Slide 1–3: 28pt, centered
   - Slide 4–10: 12pt, readable
   - Add page breaks between slides
6. File → Download → PDF Document
7. Save as `Hushly_Pitch_Deck.pdf`

**Method 2: Terminal (Advanced)**
```bash
# If you have pandoc installed:
pandoc docs/PITCH_DECK_TEXT.md -o Hushly_Pitch_Deck.pdf
```

**Output requirements:**
- [ ] Single PDF file
- [ ] 10 slides (or fewer if merged)
- [ ] Text-only (no images)
- [ ] Under 30 pages
- [ ] File size under 5 MB
- [ ] Readable on screen

### Step 4: Submit on Hackathon Dashboard (5 minutes) ✅

**Go to:** Hackathon submission form (URL provided by organizers)

**Fill out:**

| Field | Value |
|-------|-------|
| **Team Name** | (your name or team name) |
| **GitHub Repository** | https://github.com/abiram-kumaran/Hushly |
| **Live App URL** | https://hushly-[your-random].railway.app |
| **Demo Video Link** | https://youtu.be/[your-video-id] |
| **Pitch Deck PDF** | Upload `Hushly_Pitch_Deck.pdf` |
| **Description** | "Voice-first credit tracker for small shopkeepers. Speak once, Hushly keeps it useful." |

**Before hitting Submit:**
- [ ] GitHub URL is correct and repo is public
- [ ] Live URL opens (test in incognito window)
- [ ] YouTube video is accessible (unlisted is fine)
- [ ] PDF file is attached and readable
- [ ] No typos in submission
- [ ] Submission timestamp is before 30 Nov 11:59 PM IST

**After Submit:**
- [ ] Screenshot confirmation page (save it)
- [ ] Check email for submission receipt
- [ ] Keep all URLs handy for judges

---

## Success Indicators

**Live App:**
- [ ] Opens instantly from Railway URL
- [ ] Shows "Murugan General Stores" workspace
- [ ] Demo entries visible (Ramesh, Sunita, etc.)
- [ ] Tap chip → hear read-back → confirm → entry saved
- [ ] Ask "Ramesh anna ku evlo?" → get answer with linked transcript
- [ ] No 404, no errors, no "Key not set" crashes

**Demo Video:**
- [ ] Under 3 minutes (aim for 2:45)
- [ ] All four actions visible and clear
- [ ] Audio is audible (mic not muted)
- [ ] Video quality is acceptable (720p minimum)
- [ ] YouTube link is public/unlisted (not private)

**Pitch Deck:**
- [ ] 10 slides cover Problem, Solution, Why Voice, Features, Tech, How It Works, Grounding, Benchmark, What's Built
- [ ] PDF renders correctly on screen and in print
- [ ] No formatting errors or broken text
- [ ] File is attachable to form

**Submission:**
- [ ] All 4 fields filled correctly
- [ ] No validation errors on form
- [ ] Submission confirmed (receipt in email)
- [ ] Timestamp is before deadline

---

## Contingency Plans

| Issue | Solution |
|-------|----------|
| **Railway build fails** | Check logs (Deployments tab). If Dockerfile issue, run `docker build --no-cache -t hushly:test .` locally to debug. Push fix to GitHub. Railway auto-rebuilds. |
| **Database seed incomplete** | Wait 60s for Railway entrypoint to complete. Refresh page. Check Railway logs for `npx prisma db seed` output. |
| **Demo video upload fails** | Switch to unlisted instead of private. Use Chrome instead of Safari. Try splitting into two shorter videos. |
| **PDF file too large** | Remove images (they shouldn't be there anyway). Re-convert from Google Docs. Use `--compress` in pandoc if available. |
| **Can't record 3-min demo** | Record 2–3 shorter clips (intro, confirm, ask, ledger), edit with iMovie, export as single video. |
| **Submit form closes before deadline** | Contact organizers immediately (hackathon Slack or support email). Most have grace periods. Have screenshot of completed form ready. |

---

## Final Checklist (Before Submitting)

- [ ] All tests pass locally: `npm test -- --run`
- [ ] No `npm` errors or warnings
- [ ] TypeScript strict mode: `npm run typecheck`
- [ ] ESLint clean: `npm run lint`
- [ ] GitHub repo is public (anyone can view without auth)
- [ ] Railway deployment is live and shows green checkmark
- [ ] Live app opens and seed data is visible
- [ ] Demo video uploaded to YouTube (unlisted or public)
- [ ] Pitch deck PDF created and readable
- [ ] All 4 fields filled on hackathon form
- [ ] Submit button clicked before 30 Nov 11:59 PM IST
- [ ] Confirmation received (check email)

---

## Post-Submission

- [ ] Save submission receipt/confirmation
- [ ] Keep live URLs safe (don't delete Railway project)
- [ ] Don't delete GitHub repo during judging period
- [ ] Check hackathon dashboard for judge feedback (if live)
- [ ] Be ready for follow-up questions from judges

---

## Questions or Blockers?

- **Railway issues:** Check https://docs.railway.app → Troubleshooting
- **GitHub:** Verify repo is public (Settings → Visibility)
- **YouTube:** Ensure video is processedand not private
- **Hackathon form:** Contact organizers via official channels (Slack, email, website)
- **Code issues:** See `docs/HUSHLY_MASTER_PROMPT.md` for full architecture

---

**You've got this.** Hushly is production-ready. Deploy, record, submit. 🚀
