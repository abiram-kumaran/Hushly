# Docker Testing Guide - Final Verification

This document provides step-by-step instructions to verify Hushly works correctly with Docker.

**Prerequisites**: Docker Engine and Docker Compose installed on your machine.

---

## Test 1: Clean Boot (Zero Keys)

### Command
```bash
cd /path/to/Hushly
docker compose down -v  # Remove old containers and volume
docker compose up --build
```

### Expected Output (in order)
```
hushly-db-1 | PostgreSQL init process complete; ready for start up.
hushly-db-1 | 2026-11-29T19:00:00.000Z [1] LOG:  starting PostgreSQL 16.4...
hushly-db-1 | 2026-11-29T19:00:00.500Z [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
hushly-db-1 | 2026-11-29T19:00:01.000Z [1] LOG:  database system is ready to accept connections

hushly-app-1 | ⏳ Waiting for Postgres...
hushly-app-1 | (waits 5–10 seconds while checking healthcheck)
hushly-app-1 | > hushly@0.1.0 prepare
hushly-app-1 | > prisma db push --accept-data-loss
hushly-app-1 | Environment variables loaded from .env
hushly-app-1 | Prisma schema loaded from prisma/schema.prisma
hushly-app-1 | Datasource "db": PostgreSQL database "hushly", schema "public" at "db:5432"
hushly-app-1 | 
hushly-app-1 | CREATE TABLE ... ✓ 100ms
hushly-app-1 | ✅ Prisma schema applied
hushly-app-1 | 
hushly-app-1 | 🌱 Seeding database (idempotent)...
hushly-app-1 | ✅ Seed complete: 1 user, 5 people, 13 entries.
hushly-app-1 | 
hushly-app-1 | 🚀 Starting Hushly...
hushly-app-1 | > hushly@0.1.0 start
hushly-app-1 | > next start
hushly-app-1 | - ready started server on 0.0.0.0:3000, url: http://localhost:3000
```

### Verification Steps

1. **Open browser**: http://localhost:3000
   - Expected: Home screen loads, no JavaScript errors in console

2. **Check status badges** (top right):
   - Sarvam: 🟡 "Key not set"
   - Claude: 🟡 "Key not set"
   - TTS: 🟡 "Key not set"
   - Expected: All three show amber (yellow) badges

3. **Check summary cards**:
   - "Owed to me": shows ₹ amount (from seed data)
   - "I owe": shows ₹ amount (from seed data)
   - "Overdue": shows count (should be > 0 from seed)

4. **Full flow test**:
   - Tap "Tamil-English" sample chip
   - Hear browser voice: "Ramesh anna owes you ₹450. Due Saturday. Correct?"
   - Tap "Yes, save it"
   - Entry should appear in Recent list with ₹450
   - Tap "Ask Hushly"
   - Type: `Ramesh anna ku evlo baaki?`
   - Tap "Ask"
   - See answer: "Ramesh owes you ₹450 across 1 entry."
   - See evidence card with original transcript

**Result**: ✅ **PASS** if all steps succeed

---

## Test 2: Idempotent Seed Restart

### Command
```bash
docker compose down  # Keeps volume
docker compose up    # Restart
```

### Expected Behavior
- Same "✅ Seed complete: 1 user, 5 people, 13 entries." message
- Entry count in database should still be 13 (not 26)
- No error messages about duplicate IDs

### Verification
```bash
# In another terminal while containers are running:
docker compose exec app npx prisma studio  # Opens Prisma Studio on http://localhost:5555
# Count entries in the Entry table → should be 13
```

**Result**: ✅ **PASS** if entry count stays at 13

---

## Test 3: Database Persistence

### Command
```bash
docker compose down  # Remove containers but keep volume
docker compose up    # Restart
```

### Expected Behavior
- Database data persists (entries still there)
- Seed runs again (idempotent upsert, so no duplicates)

### Verification
```bash
# Check volume:
docker volume ls | grep postgres_data
# Should show the volume still exists

# After restart:
docker compose exec app curl http://localhost:3000/api/health
# Response should include provider status
```

**Result**: ✅ **PASS** if entries persist across restart

---

## Test 4: Zero Data Loss

### Command
```bash
# Add a new entry manually via UI
docker compose up  # Already running
# Tap a sample chip, confirm and save
# Note the entry count

docker compose down -v  # Remove volume (DESTRUCTIVE)
docker compose up  # Restart with fresh seed
```

### Expected Behavior
- New entry is gone (volume was deleted)
- Only 13 seed entries remain
- Seed data is consistent and reproducible

**Result**: ✅ **PASS** if seed is consistent

---

## Test 5: Live Mode (Optional - with API keys)

### Command
```bash
export SARVAM_API_KEY=your_sarvam_key_here
export ANTHROPIC_API_KEY=your_anthropic_key_here
docker compose down -v
docker compose up --build
```

### Expected Behavior
- Status badges turn 🟢 green (live mode)
- Sample chip tap → real Sarvam STT is called → real Claude parse
- Read-back uses Sarvam TTS (not browser voice)
- Full live pipeline works

### Verification
```bash
# Check logs:
docker compose logs -f app
# Should show no errors from Sarvam or Claude APIs
```

**Result**: ✅ **PASS** if live APIs work without errors

---

## Test 6: Fallback on API Failure (Optional)

### Command
```bash
export SARVAM_API_KEY=invalid_key
export ANTHROPIC_API_KEY=invalid_key
docker compose up
```

### Expected Behavior
- App still starts (doesn't crash on bad keys)
- Status badges show keys are live (but API calls fail silently)
- Sample chip still works (falls back to Web Speech internally)
- No stack traces in browser or server logs

**Result**: ✅ **PASS** if graceful degradation works

---

## Test 7: Container Logs

### Command
```bash
docker compose logs app    # Recent logs
docker compose logs -f app # Follow logs (press Ctrl+C to exit)
docker compose logs db     # Database logs
docker compose logs -f     # Both services
```

### Expected Output
- No `ERROR` messages
- No `FATAL` messages
- Seed message: `✅ Seed complete: 1 user, 5 people, 13 entries.`
- Next.js message: `- ready started server on 0.0.0.0:3000`

**Result**: ✅ **PASS** if no errors in logs

---

## Test 8: Cleanup

### Command
```bash
docker compose down       # Stop and remove containers (keeps volume)
docker compose down -v    # Stop, remove containers AND volume (clean slate)
```

**Result**: ✅ **PASS** if cleanup succeeds

---

## Common Issues & Fixes

### "Port 3000 already in use"
```bash
# Kill process on port 3000
lsof -i :3000
kill -9 <PID>

# Or use a different port:
PORT=3001 docker compose up
# Then open http://localhost:3001
```

### "Cannot connect to Docker daemon"
```bash
# Start Docker:
docker --version  # Should print version
# If not, start Docker Desktop or daemon
```

### "Database connection refused"
```bash
# Wait longer for healthcheck:
docker compose logs db
# Should eventually show "ready to accept connections"

# If it hangs, check Docker resources (Memory, CPU)
```

### "Prisma schema migration fails"
```bash
# View full error:
docker compose logs app | grep -A10 "Error:"

# Reset database (destructive):
docker compose down -v
docker compose up --build
```

### "Seeds doesn't complete"
```bash
# Check seed output:
docker compose logs app | grep -i seed

# If stuck on "Waiting for Postgres":
docker compose logs db | grep "ready to accept"
# If not ready, increase healthcheck retries in docker-compose.yml
```

---

## Performance Notes

- **First build**: 2–3 minutes (downloads Node 22-alpine, installs deps, builds Next.js)
- **Subsequent rebuilds**: < 30 seconds (cached layers)
- **Container startup**: 20–30 seconds (waits for DB healthcheck, schema migration, seed)
- **App responsiveness**: Immediate (Next.js ready on 0.0.0.0:3000)

---

## Verification Checklist

- [ ] Bootstrap completes without errors
- [ ] Home screen loads at http://localhost:3000
- [ ] Three status badges visible (Sarvam, Claude, TTS)
- [ ] All badges show 🟡 "Key not set" (zero keys mode)
- [ ] Sample chip can be tapped
- [ ] Read-back plays (browser voice)
- [ ] Entry is confirmed and saved
- [ ] Entry appears in Recent list
- [ ] "Ask Hushly" query returns answer
- [ ] Evidence card shows original transcript
- [ ] `docker compose down && docker compose up` keeps data (idempotent seed)
- [ ] `docker compose down -v && docker compose up --build` succeeds

---

## Summary

If all tests pass, Hushly is production-ready on Docker. The app will work immediately on any machine with Docker installed, with zero configuration needed (zero keys = fallback mode).

**Expected time for full test suite**: ~15 minutes (including build time on first run)

---

For detailed Docker configuration, see `DOCKER_VERIFICATION.md`.
