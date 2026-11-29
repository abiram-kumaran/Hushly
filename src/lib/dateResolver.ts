// dateResolver — pure TypeScript, no network.
// All arithmetic in Asia/Kolkata (UTC+5:30).
// Bare weekday → next occurrence STRICTLY AFTER today's calendar date.

export interface ResolvedDate {
  date: string | null;   // ISO 8601 "YYYY-MM-DD" or null
  label: string;         // human label for TTS/UI
  ambiguous: boolean;
}

const TZ = "Asia/Kolkata";

// ── Helpers ──────────────────────────────────────────────────────────────────

function kolkataToday(now: Date): string {
  // Returns "YYYY-MM-DD" for now in Kolkata.
  return now.toLocaleDateString("en-CA", { timeZone: TZ });
}

function addDays(isoDate: string, n: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d) + n * 86400_000);
  return dt.toISOString().slice(0, 10);
}

function monthEnd(isoDate: string): string {
  const [y, m] = isoDate.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)); // day 0 of next month = last day of this
  return last.toISOString().slice(0, 10);
}

function todayDow(now: Date): number {
  // 0=Sun…6=Sat in Kolkata
  return new Date(
    now.toLocaleString("en-US", { timeZone: TZ })
  ).getDay();
}

function label(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

// ── Weekday tables ───────────────────────────────────────────────────────────

const WEEKDAY: Record<string, number> = {
  // English
  sunday: 0, sun: 0, monday: 1, mon: 1, tuesday: 2, tue: 2, tues: 2,
  wednesday: 3, wed: 3, thursday: 4, thu: 4, thur: 4, thurs: 4,
  friday: 5, fri: 5, saturday: 6, sat: 6,
  // Hindi
  raviwar: 0, ravivaar: 0, somwar: 1, somvaar: 1, mangalwar: 2, mangalvaar: 2,
  budhwar: 3, budhvaar: 3, guruwar: 4, guruvaar: 4, brihaspatiwar: 4,
  shukravar: 5, shukrwar: 5, shaniwar: 6, shanivaar: 6,
  // Tamil
  nyayiru: 0, nyayirukilamai: 0, thingal: 1, thingalkilamai: 1,
  chevvai: 2, chevvaikilamai: 2, budhan: 3, budhankilamai: 3,
  viyazhan: 4, viyazhankilamai: 4, velli: 5, vellikilamai: 5,
  sanikizhamai: 6, sani: 6, sanikilazmai: 6,
};

// ── Next-occurrence logic ────────────────────────────────────────────────────

function nextWeekday(targetDow: number, today: string, now: Date): string {
  const currentDow = todayDow(now);
  let daysAhead = targetDow - currentDow;
  if (daysAhead <= 0) daysAhead += 7;  // strictly after today
  return addDays(today, daysAhead);
}

// ── Main export ───────────────────────────────────────────────────────────────

/**
 * Resolve a natural-language date string to an ISO date in Asia/Kolkata.
 * @param text   — the date phrase, case-insensitive (may be a full transcript excerpt)
 * @param now    — the reference instant; injected for deterministic tests
 */
export function resolveDate(text: string, now: Date): ResolvedDate {
  if (!text || text.trim() === "") return { date: null, label: "unknown", ambiguous: false };

  const raw = text.trim().toLowerCase().replace(/\s+/g, " ");
  const today = kolkataToday(now);

  // ── Today ───────────────────────────────────────────────────────────────────
  if (/\b(today|indru|aaj|innaiku)\b/.test(raw)) {
    return { date: today, label: "Today", ambiguous: false };
  }

  // ── Day after tomorrow (must come before tomorrow check) ───────────────────
  if (/\b(day after tomorrow|parso|naaLai kiLamai|innikku pinnadi)\b/.test(raw) ||
      raw === "parso") {
    const d = addDays(today, 2);
    return { date: d, label: label(d), ambiguous: false };
  }

  // ── Tomorrow (after day-after-tomorrow, which contains "tomorrow") ─────────
  if (/\b(tomorrow|naalaiku|naalai|kal|nale)\b/.test(raw)) {
    const d = addDays(today, 1);
    return { date: d, label: `Tomorrow, ${label(d)}`, ambiguous: false };
  }

  // ── Yesterday ───────────────────────────────────────────────────────────────
  if (/\b(yesterday|nethu|nettru|kal)\b/.test(raw) && !/tomorrow|naalaiku|naalai/.test(raw)) {
    const d = addDays(today, -1);
    return { date: d, label: `Yesterday, ${label(d)}`, ambiguous: false };
  }

  // ── In N days ───────────────────────────────────────────────────────────────
  const inNDays = raw.match(/\bin\s+(\d+)\s+days?\b/);
  if (inNDays) {
    const d = addDays(today, parseInt(inNDays[1], 10));
    return { date: d, label: label(d), ambiguous: false };
  }

  // ── After N weeks ───────────────────────────────────────────────────────────
  const afterNWeeks = raw.match(/\bafter\s+(\d+)\s+weeks?\b/);
  if (afterNWeeks) {
    const d = addDays(today, parseInt(afterNWeeks[1], 10) * 7);
    return { date: d, label: label(d), ambiguous: false };
  }

  // ── Next week (generic) ─────────────────────────────────────────────────────
  if (/\bnext\s+week\b/.test(raw)) {
    const d = addDays(today, 7);
    return { date: d, label: `Next week, ${label(d)}`, ambiguous: false };
  }

  // ── Month end / end of month ─────────────────────────────────────────────────
  if (/\b(month\s*end|end\s*of\s*(the\s*)?month|month\s*last)\b/.test(raw) ||
      /\b(maadha\s*kadaisi|madam\s*last)\b/.test(raw)) {
    const d = monthEnd(today);
    return { date: d, label: `Month end, ${label(d)}`, ambiguous: false };
  }

  // ── Ordinal "1st" (meaning 1st of next month if today is after 1st) ─────────
  const ordinalMatch = raw.match(/\b(\d{1,2})(st|nd|rd|th)\b/);
  if (ordinalMatch) {
    const day = parseInt(ordinalMatch[1], 10);
    const [y, m, d] = today.split("-").map(Number);
    const candidateSameMonth = `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    if (candidateSameMonth > today) {
      return { date: candidateSameMonth, label: label(candidateSameMonth), ambiguous: false };
    }
    // Next month
    const nextMonth = m === 12 ? 1 : m + 1;
    const nextYear = m === 12 ? y + 1 : y;
    const nextDate = `${nextYear}-${String(nextMonth).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return { date: nextDate, label: label(nextDate), ambiguous: false };
  }

  // ── Next <weekday> / this <weekday> ─────────────────────────────────────────
  const nextThisMatch = raw.match(/\b(next|this)\s+([a-zA-Z]+)\b/);
  if (nextThisMatch) {
    const dowName = nextThisMatch[2];
    const targetDow = WEEKDAY[dowName];
    if (targetDow !== undefined) {
      const d =
        nextThisMatch[1] === "next"
          ? addDays(today, 7 + (targetDow - todayDow(now) <= 0 ? 0 : 0)) // "next" always adds 7 to the upcoming occurrence
          : nextWeekday(targetDow, today, now);
      // "next Monday" = at least 7 days forward from the upcoming Monday
      if (nextThisMatch[1] === "next") {
        const upcoming = nextWeekday(targetDow, today, now);
        const withNext = addDays(upcoming, 7);
        return { date: withNext, label: label(withNext), ambiguous: false };
      }
      return { date: d, label: label(d), ambiguous: false };
    }
  }

  // ── Bare weekday ─────────────────────────────────────────────────────────────
  for (const [name, dow] of Object.entries(WEEKDAY)) {
    if (new RegExp(`\\b${name}\\b`).test(raw)) {
      const d = nextWeekday(dow, today, now);
      return { date: d, label: label(d), ambiguous: false };
    }
  }

  return { date: null, label: "unknown", ambiguous: false };
}
