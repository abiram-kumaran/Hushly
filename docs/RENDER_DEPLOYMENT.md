# Render Deployment Guide for Hushly

**Time:** 5–10 minutes  
**Cost:** Free tier available (note: PostgreSQL requires paid plan, but you get $10/month credit)  
**Live URL format:** `https://hushly-xxxxx.onrender.com`

---

## Step-by-Step: Create Web Service on Render

### 1. Sign Up / Log In

1. Go to https://render.com
2. **Sign up with GitHub** (recommended) or email
3. Authorize Render to access your GitHub account
4. Go to https://render.com/dashboard

---

### 2. Create New Web Service

1. Click **New** (top-right, blue button)
2. Select **Web Service**

---

### 3. Connect GitHub Repository

**Screen: "Connect a repository"**

| Field | Value |
|-------|-------|
| **Search repos** | Type `Hushly` |
| **Select repo** | `abiram-kumaran/Hushly` |
| **Branch** | `main` |
| **Auto-deploy** | Yes (default) |

Click **Connect**

---

### 4. Configure Web Service Settings

**Screen: "Create a New Web Service"**

Fill in these fields:

| Field | Value | Notes |
|-------|-------|-------|
| **Name** | `hushly` | URL will be `hushly-xxxxx.onrender.com` |
| **Environment** | `Docker` | Auto-detected from Dockerfile |
| **Region** | `Oregon (us-west)` | Closest to India (adjust if needed) |
| **Branch** | `main` | (should be pre-selected) |
| **Dockerfile path** | `./Dockerfile` | (auto-detected) |
| **Plan** | `Free` | (for now; web service is free) |

**Advanced settings (scroll down):**

| Field | Value |
|-------|-------|
| **Build Command** | Leave blank (Dockerfile handles it) |
| **Start Command** | Leave blank (use ENTRYPOINT from Dockerfile) |

Do **NOT** check "Auto-deploy" toggle (you can enable it later if desired)

Click **Deploy Web Service** (blue button at bottom)

---

### 5. Wait for Build (3–5 minutes)

**You'll see:**
- Status: "Building" (spinning wheel)
- Build logs streaming in real-time
- Expected steps:
  1. `Cloning repository...` ✓
  2. `Building Docker image...` (takes 2–3 min)
  3. `Pushing image...` ✓
  4. `Deploying...` ✓
  5. `Live` (green badge) ✓

**If build fails:**
- Scroll to see error messages
- Check "Logs" tab at the top
- Common issues:
  - `npm ERR!` → Check `.npmrc` and `--audit=false` in Dockerfile
  - `DATABASE_URL not set` → Scroll to Step 6 (add environment variable)
  - Port binding error → Ensure PORT=3000 is set

---

### 6. Add PostgreSQL Database (Environment Variable)

Once the web service is deployed (even if it's not fully running yet):

1. **Click on your web service** (from dashboard)
2. **Go to "Environment" tab** (left sidebar)
3. **Add Environment Variable:**

| Field | Value |
|-------|-------|
| **Key** | `DATABASE_URL` |
| **Value** | `postgresql://localhost:5432/hushly` |

**Note:** Render's free tier doesn't auto-provision PostgreSQL. You have two options:

**Option A: Use Render's PostgreSQL (Starter plan, $7/month, includes $10/month credit)**
1. Go to Dashboard → **New** → **PostgreSQL**
2. Configure:
   - **Name:** `hushly-postgres`
   - **Database:** `hushly`
   - **User:** `hushly_user`
   - **Region:** Same as web service (Oregon)
   - **Plan:** `Starter` (includes $10 credit)
3. After created, Render auto-sets `DATABASE_URL` → **Skip manual entry**

**Option B: Use Railway's free PostgreSQL instead**
- Keep hushly web service on Render
- Create a separate PostgreSQL on Railway
- Get Railway's `DATABASE_URL`
- Paste it in Render Environment tab (as shown in table above)
- This keeps everything free for 30 days

**Recommended: Option A** (simplest, $10 credit covers it)

---

### 7. Configure Render PostgreSQL (If Choosing Option A)

1. From Dashboard → **New** → **PostgreSQL**
2. Fill in:

| Field | Value |
|-------|-------|
| **Name** | `hushly-postgres` |
| **Database** | `hushly` |
| **User** | `hushly_user` |
| **Plan** | `Starter` ($7/month, includes $10 credit) |
| **Region** | `Oregon (us-west)` |
| **Postgres Version** | `16` (or latest) |
| **Max connections** | `10` |
| **Encryption in transit** | Yes (default) |

Click **Create Database**

3. **Wait 2–3 minutes** for PostgreSQL to start
4. Once created, you'll see an **Internal Connection String** (grey box):
   ```
   postgresql://hushly_user:[PASSWORD]@[HOST]:5432/hushly
   ```
5. **Copy this string**

---

### 8. Connect Web Service to PostgreSQL

1. Go back to your **hushly web service** (Dashboard)
2. **Environment tab** → **Add Environment Variable**:

| Key | Value |
|-----|-------|
| `DATABASE_URL` | Paste the connection string from Step 7 |

3. Click **Save**
4. Web service **auto-redeploys** (watch Logs tab for `Deployment started...`)

---

### 9. Verify Deployment

**Once Render shows "Live" (green badge):**

1. Click the **Live URL** (looks like `https://hushly-xxxxx.onrender.com`)
2. Should see:
   - "Murugan General Stores" workspace
   - Demo entries (Ramesh, Sunita, etc.)
   - Tap a chip → hear read-back (browser Web Speech)

**If page is blank or errors:**
- Click **Logs** tab on Render
- Look for `npx prisma db push` and `npx prisma db seed` output
- If missing, manually trigger:
  - Go to Render web service → **Shell**
  - Run: `npx prisma db push && npx prisma db seed`

---

## Environment Variables Quick Reference

**Copy/paste these into Render Environment tab:**

```
DATABASE_URL = postgresql://hushly_user:[YOUR_PASSWORD]@[HOST]:5432/hushly
NODE_ENV = production
PORT = 3000
```

**Optional (if using Sarvam or Claude):**
```
SARVAM_API_KEY = sk-...
ANTHROPIC_API_KEY = sk-ant-...
```

Leave these blank if you don't have keys (fallback to browser Web Speech works fine).

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| **Build fails: npm ERR!** | Check Logs tab. Usually dependency issue. Render is more lenient than Railway; should work with our `.npmrc` and `--audit=false`. If not, try redeploying (sometimes transient). |
| **Build succeeds but page is blank** | PostgreSQL not connected. Check `DATABASE_URL` env var is set correctly (compare with PostgreSQL Internal Connection String). |
| **Page shows "Internal Server Error"** | Prisma schema mismatch. Run `npx prisma db push` in Render Shell. |
| **Demo data not visible** | Seed didn't run. SSH into Render Shell and run `npx prisma db seed` manually. |
| **Connection timeout** | PostgreSQL still starting (takes 2–3 min). Wait and refresh. |
| **Free tier doesn't have PostgreSQL** | That's correct. Render's free tier is web-only. Use Starter PostgreSQL ($7/month with $10 credit) or external DB. |

---

## Cost Breakdown

| Service | Plan | Cost | Notes |
|---------|------|------|-------|
| **Web Service** | Free | $0 | Render's free tier is generous |
| **PostgreSQL** | Starter | $7/month | Includes $10 credit (covers first month+) |
| **Total first month** | — | $0 (covered by $10 credit) | Add payment method to continue after credit |

---

## Success Checklist

- [ ] Render dashboard shows "Live" (green badge)
- [ ] Live URL opens without 404
- [ ] PostgreSQL is running (Starter plan or external)
- [ ] `DATABASE_URL` env var is set in Render
- [ ] Demo data appears (Ramesh, Sunita entries)
- [ ] Tap chip → hear read-back works
- [ ] Ask "Ramesh anna ku evlo?" → get answer
- [ ] Copy live URL for hackathon submission

---

## Copy Your Live URL

Once deployed, your live URL is:
```
https://hushly-[xxxxx].onrender.com
```

**Save this for submission** (Step 4 of SUBMISSION_CHECKLIST.md)

---

## Next Steps

1. ✅ Render web service deployed
2. Record 3-min demo video (use live Render URL)
3. Create pitch deck PDF
4. Submit to hackathon dashboard

See **SUBMISSION_CHECKLIST.md** for full process.

---

## Questions?

- **Render docs:** https://render.com/docs
- **PostgreSQL setup:** https://render.com/docs/databases
- **Hushly spec:** docs/HUSHLY_MASTER_PROMPT.md
