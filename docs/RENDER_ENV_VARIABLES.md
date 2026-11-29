# Render Environment Variables Guide

**Where to find them:** Web Service Dashboard → **Environment** tab (left sidebar) → **Add Environment Variable** button

---

## Required Variables (MUST SET)

### 1. DATABASE_URL

**What it is:** Connection string to PostgreSQL database  
**Where to get it:** From your Render PostgreSQL service (see below)  
**Format:**
```
postgresql://USERNAME:PASSWORD@HOST:5432/DATABASE_NAME
```

**Example:**
```
postgresql://hushly_user:xyz123abc@db.render.com:5432/hushly
```

**How to find it:**
1. Go to Render Dashboard
2. Click on **hushly-postgres** (PostgreSQL service)
3. Scroll down to "Connections"
4. Find **"Internal Connection String"** (grey box)
5. Copy the entire string
6. Paste into Render **Environment** tab as `DATABASE_URL`

**Paste exactly as shown** (no modifications needed)

---

### 2. NODE_ENV

**What it is:** Environment mode (production or development)  
**Value:** `production`  
**Why:** Tells Node.js to run in production mode (optimized, no debug logging)

```
Key:   NODE_ENV
Value: production
```

---

### 3. PORT

**What it is:** Port the app listens on  
**Value:** `3000`  
**Why:** Render exposes port 3000 by default; Docker listens on 3000

```
Key:   PORT
Value: 3000
```

---

## Optional Variables (LEAVE BLANK or SKIP)

These are only needed if you have API keys. Leave them out for the demo (fallback works without them).

### WISPR_FLOW_API_KEY

**What it is:** API key for Wispr Flow (speech-to-text and text-to-speech provider)  
**Get it from:** https://www.wispr.flow/api  
**If you have it:**

```
Key:   WISPR_FLOW_API_KEY
Value: xxxxx...
```

**If you don't have it:** Skip this. Browser Web Speech works fine without it.

---

### ANTHROPIC_API_KEY

**What it is:** API key for Claude (LLM for grounding and phrasing)  
**Get it from:** https://console.anthropic.com/keys  
**If you have it:**

```
Key:   ANTHROPIC_API_KEY
Value: sk-ant-xxxxx...
```

**If you don't have it:** Skip this. Deterministic rule parser works fine without it.

---

## Full Environment Variables Quick Reference

**Copy these into Render Environment tab:**

### Minimal (Required only)
```
DATABASE_URL = postgresql://hushly_user:[PASSWORD]@db.render.com:5432/hushly
NODE_ENV = production
PORT = 3000
```

### Full (With optional API keys)
```
DATABASE_URL = postgresql://hushly_user:[PASSWORD]@db.render.com:5432/hushly
NODE_ENV = production
PORT = 3000
WISPR_FLOW_API_KEY = xxxxx...
ANTHROPIC_API_KEY = sk-ant-xxxxx...
```

---

## Step-by-Step: How to Add Variables in Render

### 1. Open Web Service Environment Tab

1. Render Dashboard → Click **hushly** (web service)
2. Click **Environment** tab (left sidebar)
3. You'll see a list of existing variables (or empty if new)

### 2. Add First Variable (DATABASE_URL)

1. Click **Add Environment Variable** (blue button)
2. A new row appears with two fields:
   - **Key** field (left)
   - **Value** field (right)
3. Type in Key field: `DATABASE_URL`
4. Type in Value field: Paste your PostgreSQL connection string
   - Get this from your **hushly-postgres** service (see below)
5. Click **Save** (blue button at bottom of that row)

### 3. Add Second Variable (NODE_ENV)

1. Click **Add Environment Variable** again
2. Key: `NODE_ENV`
3. Value: `production`
4. Click **Save**

### 4. Add Third Variable (PORT)

1. Click **Add Environment Variable** again
2. Key: `PORT`
3. Value: `3000`
4. Click **Save**

### 5. (Optional) Add API Keys

If you have Sarvam or Claude keys:

**For Wispr Flow:**
1. Click **Add Environment Variable**
2. Key: `WISPR_FLOW_API_KEY`
3. Value: Your Wispr Flow API key (get from https://www.wispr.flow/api)
4. Click **Save**

**For Claude:**
1. Click **Add Environment Variable**
2. Key: `ANTHROPIC_API_KEY`
3. Value: `sk-ant-...` (paste your full key)
4. Click **Save**

### 6. Watch for Auto-Redeploy

After clicking **Save** on each variable:
- The web service automatically redeploys
- Watch **Deployments** tab for "Deployment started..."
- Wait 1–2 minutes for deployment to complete

---

## Getting PostgreSQL Connection String

### From Render PostgreSQL Service

1. **Dashboard** → Click on **hushly-postgres** (PostgreSQL service)
2. Scroll down to **"Connections"** section
3. Find the **"Internal Connection String"** (grey box)
4. It looks like:
   ```
   postgresql://hushly_user:XXXXXXXX@dpg-xxxxx.render.com:5432/hushly
   ```
5. **Copy the entire string** (Ctrl+C or Cmd+C)
6. Paste into Render Web Service **Environment** tab as `DATABASE_URL`

---

## Common Mistakes to Avoid

| ❌ Wrong | ✅ Right |
|---------|---------|
| Modifying the connection string | Paste it exactly as-is from Render |
| Adding quotes around the value | Leave quotes out: `postgresql://...` not `"postgresql://..."` |
| Using External Connection String instead of Internal | Use **Internal** (grey box), not External (blue box) |
| Typo in `DATABASE_URL` key | Exactly: `DATABASE_URL` (all caps, no spaces) |
| Adding spaces around `=` | No spaces: `DATABASE_URL=value` |
| Missing `postgresql://` prefix | Must start with `postgresql://` |
| Adding `;` at the end | Don't add semicolons; connection string ends with the port/database name |

---

## Verification Checklist

After adding all variables and saving:

- [ ] `DATABASE_URL` is set (copy-pasted from PostgreSQL service)
- [ ] `NODE_ENV` is set to `production`
- [ ] `PORT` is set to `3000`
- [ ] Web service shows "Live" (green badge) in Deployments tab
- [ ] Open live URL: https://hushly-xxxxx.onrender.com
  - [ ] Page loads (no 404)
  - [ ] "Murugan General Stores" appears
  - [ ] Demo entries visible (Ramesh, Sunita, etc.)
  - [ ] Tap chip → hear read-back
  - [ ] Ask a question → get answer

---

## If Variables Don't Work

### Symptom: Page is blank or "Internal Server Error"

**Diagnosis:**
- `DATABASE_URL` is not set or malformed
- PostgreSQL still starting (takes 2–3 min)
- Schema not applied

**Fix:**
1. Check `DATABASE_URL` in Environment tab:
   - Should match PostgreSQL's "Internal Connection String"
   - Should start with `postgresql://`
   - Should have no spaces or extra quotes
2. Wait 2–3 minutes (PostgreSQL takes time to boot)
3. Manually apply schema:
   - Web service → **Shell** (top-right, may need to scroll)
   - Run: `npx prisma db push`
   - Run: `npx prisma db seed`
   - Refresh browser page

### Symptom: "Connection refused" or "timeout"

**Diagnosis:**
- PostgreSQL service not running
- Firewall/network issue

**Fix:**
1. Check PostgreSQL service status:
   - Dashboard → Click **hushly-postgres**
   - Look for status: should be "Available" (green)
2. If status is "Creating...", wait 2–3 minutes
3. If status is "Failed", delete and recreate it

### Symptom: Can tap chip but no audio plays

**Diagnosis:**
- Not an env var issue (database is working)
- Either:
  - Browser Web Speech is working (expected without SARVAM_API_KEY)
  - SARVAM_API_KEY is set but invalid
  - Browser microphone permissions denied

**Fix:**
1. Check browser console (F12):
   - Look for errors about Web Speech or Sarvam
2. Allow microphone access when browser asks
3. If you have SARVAM_API_KEY, verify it's valid:
   - Go to https://www.sarvam.ai/developer
   - Check key hasn't expired

---

## Production Considerations

For a real deployment (after hackathon):

1. **Keep keys secure:**
   - Never commit `.env` files to GitHub
   - Use Render's Environment tab (secrets are encrypted)
   - Rotate keys regularly

2. **Monitor logs:**
   - Render Dashboard → **Logs** tab
   - Watch for errors after deployment

3. **Backups:**
   - Render PostgreSQL has daily backups
   - Use their backup tools if needed

4. **Scaling:**
   - Starter plan is fine for demo
   - Upgrade to Pro ($20/month) if traffic grows

---

## Need Help?

- **Render docs:** https://render.com/docs/environment-variables
- **PostgreSQL connection:** https://render.com/docs/databases#connecting
- **Hushly spec:** docs/HUSHLY_MASTER_PROMPT.md
