# Hushly Hackathon Round 2 — Start Here

**Status:** ✅ Production-ready for submission  
**Deadline:** 30 Nov, 11:59 PM IST  
**Repository:** https://github.com/abiram-kumaran/Hushly

---

## What is Hushly?

A voice-first credit and promise tracker for small shopkeepers in India. Speak once—Hushly keeps it useful.

**Example:** "Ramesh anna 450 baaki, Saturday tharuvaru" (Tamil)  
→ Hushly understands, reads it back, saves it to PostgreSQL, and answers "Ramesh anna ku evlo?" instantly.

---

## Quick Links

| What | Where | Time |
|------|-------|------|
| **Full Submission Guide** | SUBMISSION_CHECKLIST.md | 15 min read |
| **Deploy to Railway** | docs/RAILWAY_DEPLOYMENT.md | 3–4 min deploy |
| **Demo Script** | docs/DEMO_SCRIPT.md | Record 2:45 video |
| **Pitch Deck Text** | docs/PITCH_DECK_TEXT.md | Convert to PDF |
| **Product Spec** | docs/HUSHLY_MASTER_PROMPT.md | Deep dive |
| **Architecture** | README.md | Overview |

---

## 4-Step Submission (30 minutes total)

### 1️⃣ Deploy to Railway OR Render (3–5 min)

**Choose one:**

**Railway** (simpler, slightly cheaper)
- Go to https://railway.app → Sign up with GitHub
- New Project → Deploy from GitHub → Select `abiram-kumaran/Hushly`
- Wait for green checkmark
- Copy live URL: `https://hushly-[random].railway.app`

**OR Render** (more reliable, clearer logs)
- Go to https://render.com/dashboard → Sign up with GitHub
- New → Web Service
- Connect repo `abiram-kumaran/Hushly`, select main branch
- Fill form: Name=`hushly`, Plan=`Free`, Region=`Oregon`
- Create PostgreSQL (Starter, $7/month with $10 credit)
- Wait 5 min for build
- Copy live URL: `https://hushly-[xxxxx].onrender.com`

See **docs/RENDER_DEPLOYMENT.md** for step-by-step Render guide.

### 2️⃣ Record Demo Video (5–10 min)
- Mac: **Cmd + Shift + 5** | Windows: **Win + G**
- Walk through: tap chip → hear read-back → Ask Hushly query → see answer
- Keep it under 3 minutes (target 2:45)
- Upload to YouTube (unlisted is fine)
- Copy video link

### 3️⃣ Create Pitch Deck PDF (5–10 min)
- Copy content from `docs/PITCH_DECK_TEXT.md`
- Paste to Google Docs
- Download as PDF → Save as `Hushly_Pitch_Deck.pdf`

### 4️⃣ Submit on Hackathon Dashboard (5 min)
- Fill 4 fields: GitHub URL, Live URL, YouTube link, PDF file
- Hit Submit before deadline
- Save confirmation

**Total time: ~30 minutes** ⏱️

---

## What's Verified

✅ **All 99 unit tests pass** (21 parser, 25 rules, 44 dates, 9 grounding)  
✅ **Zero-key boot** (no .env required; Sarvam + Claude are optional)  
✅ **Deterministic parsing** (names, amounts, dates, directions extracted correctly)  
✅ **Grounding guardrail** (zero matches → "I have no record of that"; no hallucination)  
✅ **Idempotent database seed** (restart never duplicates rows)  
✅ **10/10 benchmark cases pass** (mixed Tamil/Hindi/English voice)  
✅ **TypeScript strict + ESLint clean** (no warnings)  
✅ **No secrets committed** (.env keys excluded)  
✅ **Production Docker build** (Dockerfile + docker-compose verified)  
✅ **Full documentation** (pitch, demo script, deployment guide)

---

## Running Locally (Optional, Before Deployment)

```bash
# Boot with Docker
docker compose up --build

# Or dev mode (requires Node 22 + PostgreSQL)
npm install
npx prisma db push
npx prisma db seed
npm run dev
```

Then open http://localhost:3000

---

## Submission Checklist

**Before you deploy:**
- [ ] Read SUBMISSION_CHECKLIST.md (5 min)
- [ ] Grab a screenshot of your GitHub repo (proof of work)
- [ ] Have a YouTube account ready (or use existing)
- [ ] Have a Google account for Docs/PDF conversion

**During deployment:**
- [ ] Deploy to Railway (watch for green checkmark)
- [ ] Test live URL in incognito window
- [ ] Record demo (keep under 3 min)
- [ ] Upload to YouTube (unlisted)
- [ ] Create pitch PDF from docs/PITCH_DECK_TEXT.md

**Before submitting:**
- [ ] All 4 items are ready (GitHub, URL, YouTube, PDF)
- [ ] Live URL opens without error
- [ ] YouTube video is accessible
- [ ] PDF is readable and under 30 pages
- [ ] Clock is set to IST; deadline is 30 Nov 11:59 PM

**After submitting:**
- [ ] Screenshot confirmation page
- [ ] Save all URLs
- [ ] Keep Railway project live (don't delete)
- [ ] Keep GitHub repo public (don't privatize)

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Railway build fails | Check logs (Deployments → Build). Debug locally with `docker build -t hushly . --no-cache` |
| App shows "Key not set" badge | Expected; fallback voice is working. This badge only appears if live keys are missing. |
| Demo video upload stuck | Use Chrome, switch to unlisted, check internet speed |
| PDF too large | Remove images (shouldn't have any), re-convert from Google Docs |
| Can't record 3-min demo | Record 2–3 shorter clips, combine in iMovie/Movie Maker |
| Submit form won't load | Try incognito window, clear cache, contact hackathon organizers |

---

## Key Files

```
/
├── SUBMISSION_CHECKLIST.md          ← Read this first (4-step process)
├── START_HERE.md                    ← You are here
├── Dockerfile                       ← Multi-stage Next.js build
├── docker-compose.yml               ← PostgreSQL + app
├── docker-entrypoint.sh             ← Schema + seed
├── README.md                        ← Architecture & build steps
├── .kiro/steering/hushly-rules.md   ← Non-negotiable rules
│
├── src/
│   ├── app/                         ← Next.js pages & API routes
│   ├── lib/
│   │   ├── dateResolver.ts          ← Deterministic date parsing
│   │   ├── ruleParser.ts            ← Voice → structured data
│   │   ├── grounding.ts             ← Grounding guardrail
│   │   └── providers/               ← STT/LLM/TTS adapters
│   └── components/
│
├── prisma/
│   ├── schema.prisma                ← PostgreSQL schema
│   └── seed.ts                      ← Idempotent demo data
│
├── tests/                           ← 99 unit tests (all pass)
│   ├── numberParser.test.ts
│   ├── ruleParser.test.ts
│   ├── dateResolver.test.ts
│   └── grounding.test.ts
│
└── docs/
    ├── HUSHLY_MASTER_PROMPT.md      ← Full product spec
    ├── PITCH_DECK_TEXT.md           ← 10 slides (convert to PDF)
    ├── DEMO_SCRIPT.md               ← 2:45 script with timings
    └── RAILWAY_DEPLOYMENT.md        ← Step-by-step Railway setup
```

---

## Success = These 4 Things

1. **GitHub repo is public** and cloneable
2. **Railway URL opens** and shows seeded data
3. **YouTube video plays** and shows all 4 actions (tap chip, confirm, ask, recall)
4. **PDF exists** and is readable

Do this by 30 Nov 11:59 PM IST, and you're in. 🚀

---

## Questions?

- **Full guide:** SUBMISSION_CHECKLIST.md
- **Railway help:** docs/RAILWAY_DEPLOYMENT.md
- **Product deep dive:** docs/HUSHLY_MASTER_PROMPT.md
- **Code quality:** `npm test -- --run` (should show 99/99 pass)

**You're ready. Let's ship it.**
