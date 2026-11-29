# Railway Deployment Guide for Hushly

**Deadline:** 30 Nov, 11:59 PM IST  
**Live URL format:** `https://hushly-[random].railway.app`

## Why Railway?

Hushly requires:
- PostgreSQL database (PostgreSQL 16)
- Node.js server (Next.js 14+)
- Persistent storage for seeded data
- Zero API keys on boot (graceful fallbacks)

**Vercel** is serverless—no persistent database in free tier.  
**Railway** auto-provisions PostgreSQL, perfect for voice-first apps.

---

## 4-Step Deployment Process

### 1. Deploy to Railway (3–4 minutes)

1. **Sign up** at https://railway.app (GitHub login recommended)
2. **New Project** → "Deploy from GitHub"
3. **Select repository:** `abiram-kumaran/Hushly`
4. **Approve GitHub permissions** (Railway needs to read your repo)
5. **Wait 3–4 minutes** for build and deployment
   - Railway auto-detects `Dockerfile` and `docker-compose.yml`
   - PostgreSQL 16 is auto-provisioned
   - `DATABASE_URL` is set automatically
6. **Copy your live URL** from the Railway dashboard (looks like `https://hushly-abc123.railway.app`)

**Check deployment status:**
- Go to your Railway project → Deployments tab
- Look for a green "✓ Success" badge
- If build fails, click the failed build to see logs

---

### 2. Test Your Live App (1 minute)

1. **Open** `https://hushly-[your-random].railway.app`
2. **Should see:** "Murugan General Stores" workspace, credit entries pre-seeded
3. **Test voice:**
   - Tap a chip (e.g., "₹500 credit" entry)
   - You should hear the entry read back
4. **Test Ask Hushly:**
   - Tap the microphone icon in the query bar
   - Ask "How much credit does Ravi have?"
   - Should return the answer with the original entry

If you see errors, check:
- Railway logs: Project → Deployments → Logs tab
- Database connection: Project → Variables (should have `DATABASE_URL`)

---

### 3. Record Your 3-Minute Demo Video

**Target:** Under 3 minutes (aim for 2:45)  
**Content:** Show the live Railway app doing all four tasks

#### On macOS:
1. **Cmd + Shift + 5** to open screen recording
2. **Record a region** (or full screen)
3. **Walk through:**
   - Open the live Railway URL
   - Tap a credit chip → hear the read-back
   - Tap "Ask Hushly" → ask a question → see the answer
   - Show the Ledger view
4. **Stop** (Space to pause, then save)
5. **Upload to YouTube** (public or unlisted)
6. **Copy the link:** `https://youtu.be/[video-id]`

#### On Windows:
1. **Win + G** to open Game Bar
2. **Start recording** (same process)

**Demo script reference:** See `docs/DEMO_SCRIPT.md` for exact talking points.

---

### 4. Create Your Pitch Deck PDF

**Source:** `docs/PITCH_DECK_TEXT.md` (10 slides, plain text)

#### Steps:
1. **Open Google Docs** (https://docs.google.com)
2. **New document** → Blank
3. **Copy and paste** the content from `docs/PITCH_DECK_TEXT.md`
4. **Format** (optional):
   - **Slide 1–3:** Larger font (28pt), centered
   - **Slide 4–10:** Readable font (12pt)
   - Add page breaks between slides (Insert → Page break)
5. **Download as PDF:**
   - File → Download → PDF Document (.pdf)
   - Save as `Hushly_Pitch_Deck.pdf`

**Output:** Single PDF file, under 30 pages (text-only, no images)

---

### 5. Submit to Hackathon

**On the hackathon dashboard:**

1. **GitHub Repository:** `https://github.com/abiram-kumaran/Hushly`
2. **Live URL:** `https://hushly-[your-random].railway.app`
3. **Demo Video:** `https://youtu.be/[your-video-id]`
4. **Pitch Deck PDF:** Upload `Hushly_Pitch_Deck.pdf`
5. **Submit** before **30 Nov, 11:59 PM IST**

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| **Build fails** | Check Railway logs; ensure `Dockerfile` and `docker-compose.yml` are in repo root |
| **Database not connecting** | Verify `DATABASE_URL` env var in Railway project → Variables |
| **App shows "Key not set" badge** | Expected; fallback to browser Web Speech is working |
| **No demo data visible** | Wait 30s for seed to run; refresh page; check Railway logs |
| **Demo video upload stuck** | Use unlisted YouTube instead of private; check internet speed |

---

## Success Checklist

- [ ] Railway deployment shows green "✓ Success"
- [ ] Live app opens and shows "Murugan General Stores"
- [ ] Can tap a chip and hear read-back (browser Web Speech)
- [ ] Can ask "How much credit does [name] have?" and get answer
- [ ] Demo video recorded (under 3 min), uploaded to YouTube
- [ ] Pitch deck PDF created from `docs/PITCH_DECK_TEXT.md`
- [ ] All 4 items submitted on hackathon dashboard
- [ ] Submission timestamp before 30 Nov, 11:59 PM IST

---

## Questions?

- **Railway docs:** https://docs.railway.app
- **Hushly spec:** See `docs/HUSHLY_MASTER_PROMPT.md`
- **GitHub repo:** https://github.com/abiram-kumaran/Hushly
