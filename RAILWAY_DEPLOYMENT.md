# Hushly: Railway Deployment Guide

## Overview
Railway will automatically:
1. Detect your Dockerfile
2. Build the Docker image
3. Provision a PostgreSQL database
4. Deploy your app
5. Give you a live URL

**Time to live**: 3-5 minutes

---

## Step-by-Step Deployment

### Step 1: Go to Railway Dashboard

1. Open https://railway.app in your browser
2. Click **"Start New Project"** (or sign in if you have an account)

### Step 2: Connect GitHub

1. Click **"Deploy from GitHub"**
2. Authorize Railway to access your GitHub account
3. Select the **Hushly** repo (abiram-kumaran/Hushly)
4. Click **"Deploy"**

### Step 3: Railway Auto-Configuration

Railway will:
- ✅ Detect Dockerfile
- ✅ Read docker-compose.yml
- ✅ Create PostgreSQL database automatically
- ✅ Set DATABASE_URL environment variable automatically

**You don't need to do anything here** — just wait.

### Step 4: Monitor Deployment

1. Go to your Railway project dashboard
2. Click on the **app** service
3. Watch the logs in real-time

**Expected log sequence:**
```
Building Dockerfile...
Step 1/N: FROM node:22-alpine
...
Build successful ✓

Starting container...
⏳ Waiting for Postgres...
🌱 Seeding database (idempotent)...
✅ Seed complete: 1 user, 5 people, 13 entries.
🚀 Starting Hushly...
- ready started server on 0.0.0.0:3000, url: http://localhost:3000
```

### Step 5: Get Your Live URL

1. In Railway dashboard, click **Settings** tab
2. Under "Domains", copy your auto-generated URL
3. Format: `https://hushly-[random-id].railway.app`

**Test it**: Open the URL in your browser → Should show Hushly home screen

---

## Verification Checklist

After deployment, verify:

- [ ] App loads at `https://hushly-[random].railway.app`
- [ ] Home screen appears (no errors)
- [ ] Three status badges visible (all showing "Key not set")
- [ ] Summary cards show values (Owed to me, I owe, Overdue)
- [ ] Tap a sample chip → app responds
- [ ] "Ask Hushly" button works
- [ ] No white screen / 502 / 503 errors

---

## Troubleshooting

### "Build failed"
- Check Railway logs (Deployments tab)
- Likely issue: Dockerfile syntax error
- Solution: Our Dockerfile is correct, but verify it's not modified

### "App crashes after deploy"
- Check Railway logs
- Look for database connection error
- Solution: Railway auto-sets DATABASE_URL; verify it exists in Railway Variables tab

### "Port 3000 not accessible"
- Check docker-compose.yml has `ports: - "3000:3000"`
- Verify in Railway logs: "listening on 0.0.0.0:3000"
- Solution: Our config is correct

### "Seed doesn't run"
- Check logs for "✅ Seed complete"
- If missing, schema migration may have failed
- Solution: Check Railway PostgreSQL service is running

### "502 Bad Gateway"
- App crashed or not responding
- Check Recent Logs in Railway
- Solution: Usually temporary; refresh after 1 minute

---

## Environment Variables

Railway automatically sets:
- `DATABASE_URL` → PostgreSQL connection string
- `NODE_ENV` → production

Your app doesn't need:
- `SARVAM_API_KEY` (optional, falls back to Web Speech)
- `ANTHROPIC_API_KEY` (optional, falls back to rule parser)
- `.env` file (not needed; Railway provides vars)

---

## Database

Railway PostgreSQL:
- **Free tier**: 5 GB storage, unlimited queries
- **Auto-backup**: Yes
- **Connection pooling**: Yes

Your Hushly usage:
- 1 user (Murugan)
- 5 people (Ramesh, Lakshmi, etc.)
- 13 seed entries
- ~1 KB of data

**Result**: Well within free tier

---

## Custom Domain (Optional)

To add your own domain (e.g., hushly.yoursite.com):

1. In Railway, click **Settings** → **Domain**
2. Click **"Add Custom Domain"**
3. Enter your domain
4. Update your domain's DNS records per Railway's instructions
5. Wait 5 minutes for DNS propagation

---

## Monitoring

After deployment, monitor:

```
Railway Dashboard:
├─ Deployments → View logs, restart app
├─ Variables → See environment variables
├─ Settings → Domain, billing
└─ Database → PostgreSQL backups, usage
```

---

## Live URL for Hackathon

After deployment, your submission link is:
```
https://hushly-[random-id].railway.app
```

**Example:**
```
https://hushly-production-a1b2.railway.app
```

---

## Redeploy (If needed)

To redeploy:
1. Push new code to GitHub
2. Railway auto-detects and redeploys
3. Takes 2-3 minutes

---

## Questions?

- **Build not starting**: Check GitHub repo is public and has Dockerfile
- **Database not provisioning**: Railway should auto-provision; wait 2 minutes
- **App crashes on startup**: Check logs for database connection error
- **Still stuck**: Manual redeploy: Railway Dashboard → Click project → Redeploy button

---

## Expected Result

✅ **Live app**: https://hushly-[random].railway.app  
✅ **No keys required**: Shows "Key not set" badges  
✅ **Full flow works**: Sample chip → confirm → ask → answer  
✅ **Database persists**: Seed data stays across restarts  

You're ready to submit! 🚀
