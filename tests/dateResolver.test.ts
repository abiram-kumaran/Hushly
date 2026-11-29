import { describe, it, expect } from "vitest";
import { resolveDate } from "../src/lib/dateResolver";

// Fixed test clock: 2026-11-29T01:45:00+05:30 — a Sunday.
const NOW = new Date("2026-11-29T01:45:00+05:30");
// Kolkata today for NOW = 2026-11-29 (Sunday).

describe("resolveDate — fixed clock (Sunday 2026-11-29)", () => {
  it("resolves 'today'", () => {
    expect(resolveDate("today", NOW).date).toBe("2026-11-29");
  });
  it("resolves 'indru' (Tamil today)", () => {
    expect(resolveDate("indru", NOW).date).toBe("2026-11-29");
  });
  it("resolves 'aaj' (Hindi today)", () => {
    expect(resolveDate("aaj", NOW).date).toBe("2026-11-29");
  });
  it("resolves 'tomorrow'", () => {
    expect(resolveDate("tomorrow", NOW).date).toBe("2026-11-30");
  });
  it("resolves 'naalaiku' (Tamil tomorrow)", () => {
    expect(resolveDate("naalaiku", NOW).date).toBe("2026-11-30");
  });
  it("resolves 'naalai'", () => {
    expect(resolveDate("naalai", NOW).date).toBe("2026-11-30");
  });
  it("resolves 'kal' (Hindi tomorrow) when not yesterday-context", () => {
    expect(resolveDate("kal", NOW).date).toBe("2026-11-30");
  });
  it("resolves 'day after tomorrow'", () => {
    expect(resolveDate("day after tomorrow", NOW).date).toBe("2026-12-01");
  });
  it("resolves 'parso'", () => {
    expect(resolveDate("parso", NOW).date).toBe("2026-12-01");
  });
  it("resolves 'yesterday'", () => {
    expect(resolveDate("yesterday", NOW).date).toBe("2026-11-28");
  });
  it("resolves 'nethu' (Tamil yesterday)", () => {
    expect(resolveDate("nethu", NOW).date).toBe("2026-11-28");
  });

  // ── Weekdays: strictly AFTER today ─────────────────────────────────────
  it("resolves 'Saturday' to 2026-12-05 (next Sat, not today's Sunday)", () => {
    expect(resolveDate("Saturday", NOW).date).toBe("2026-12-05");
  });
  it("resolves 'sunday' to the NEXT Sunday (not today)", () => {
    expect(resolveDate("sunday", NOW).date).toBe("2026-12-06");
  });
  it("resolves 'monday' to tomorrow", () => {
    expect(resolveDate("monday", NOW).date).toBe("2026-11-30");
  });
  it("resolves 'friday' to 2026-12-04", () => {
    expect(resolveDate("friday", NOW).date).toBe("2026-12-04");
  });
  it("resolves 'sanikizhamai' (Tamil Saturday) to 2026-12-05", () => {
    expect(resolveDate("sanikizhamai", NOW).date).toBe("2026-12-05");
  });
  it("resolves 'thingal' (Tamil Monday) to 2026-11-30", () => {
    expect(resolveDate("thingal", NOW).date).toBe("2026-11-30");
  });
  it("resolves 'shaniwar' (Hindi Saturday) to 2026-12-05", () => {
    expect(resolveDate("shaniwar", NOW).date).toBe("2026-12-05");
  });
  it("resolves 'somvaar' (Hindi Monday) to 2026-11-30", () => {
    expect(resolveDate("somvaar", NOW).date).toBe("2026-11-30");
  });

  // ── Relative phrases ─────────────────────────────────────────────────────
  it("resolves 'next week'", () => {
    expect(resolveDate("next week", NOW).date).toBe("2026-12-06");
  });
  it("resolves 'next Monday' to 7 days after upcoming Monday", () => {
    // upcoming Monday = 2026-11-30; next Monday = 2026-12-07
    expect(resolveDate("next Monday", NOW).date).toBe("2026-12-07");
  });
  it("resolves 'this Saturday' to 2026-12-05", () => {
    expect(resolveDate("this Saturday", NOW).date).toBe("2026-12-05");
  });
  it("resolves 'month end' in November to 2026-11-30", () => {
    expect(resolveDate("month end", NOW).date).toBe("2026-11-30");
  });
  it("resolves 'end of the month' in November to 2026-11-30", () => {
    expect(resolveDate("end of the month", NOW).date).toBe("2026-11-30");
  });
  it("resolves 'in 3 days' to 2026-12-02", () => {
    expect(resolveDate("in 3 days", NOW).date).toBe("2026-12-02");
  });
  it("resolves 'after 2 weeks' to 2026-12-13", () => {
    expect(resolveDate("after 2 weeks", NOW).date).toBe("2026-12-13");
  });
  it("resolves '1st' to 2026-12-01 (Dec, since 1 Nov is past)", () => {
    expect(resolveDate("1st", NOW).date).toBe("2026-12-01");
  });

  // ── Unknown ───────────────────────────────────────────────────────────────
  it("returns null for unknown text", () => {
    expect(resolveDate("Ramesh anna", NOW).date).toBeNull();
  });
  it("returns null for empty string", () => {
    expect(resolveDate("", NOW).date).toBeNull();
  });
  it("returns null for a plain number without ordinal", () => {
    expect(resolveDate("450 baaki", NOW).date).toBeNull();
  });
});

describe("resolveDate — month and year boundaries", () => {
  it("'month end' from 30 Nov (Sunday) is still 30 Nov", () => {
    const now = new Date("2026-11-30T10:00:00+05:30");
    expect(resolveDate("month end", now).date).toBe("2026-11-30");
  });
  it("'month end' from 1 Dec resolves to 31 Dec", () => {
    const now = new Date("2026-12-01T10:00:00+05:30");
    expect(resolveDate("month end", now).date).toBe("2026-12-31");
  });
  it("'tomorrow' from 30 Nov crosses into December", () => {
    const now = new Date("2026-11-30T23:30:00+05:30");
    // 23:30 Kolkata is still 30 Nov
    expect(resolveDate("tomorrow", now).date).toBe("2026-12-01");
  });
  it("'tomorrow' from 31 Dec crosses the year boundary", () => {
    const now = new Date("2026-12-31T10:00:00+05:30");
    expect(resolveDate("tomorrow", now).date).toBe("2027-01-01");
  });
  it("'in 3 days' from 29 Dec crosses the year", () => {
    const now = new Date("2026-12-29T10:00:00+05:30");
    expect(resolveDate("in 3 days", now).date).toBe("2027-01-01");
  });
  it("'monday' from 28 Dec 2026 (Monday) resolves to next Monday in 2027", () => {
    const now = new Date("2026-12-28T10:00:00+05:30");
    expect(resolveDate("monday", now).date).toBe("2027-01-04");
  });
  it("'saturday' from 26 Dec 2026 (Saturday) resolves to 2 Jan 2027", () => {
    const now = new Date("2026-12-26T10:00:00+05:30");
    expect(resolveDate("saturday", now).date).toBe("2027-01-02");
  });
  it("'month end' in Feb 2027 (non-leap) is 28 Feb", () => {
    const now = new Date("2027-02-10T10:00:00+05:30");
    expect(resolveDate("month end", now).date).toBe("2027-02-28");
  });
  it("'month end' in Feb 2028 (leap) is 29 Feb", () => {
    const now = new Date("2028-02-10T10:00:00+05:30");
    expect(resolveDate("month end", now).date).toBe("2028-02-29");
  });
  it("'after 2 weeks' from 20 Dec 2026 lands in 2027", () => {
    const now = new Date("2026-12-20T10:00:00+05:30");
    expect(resolveDate("after 2 weeks", now).date).toBe("2027-01-03");
  });
});

describe("resolveDate — case and context insensitivity", () => {
  it("matches SATURDAY uppercase", () => {
    expect(resolveDate("SATURDAY", NOW).date).toBe("2026-12-05");
  });
  it("extracts a weekday from a full transcript", () => {
    const r = resolveDate("Ramesh anna 450 baaki Saturday tharuvaru", NOW);
    expect(r.date).toBe("2026-12-05");
  });
  it("handles 'parso dene ko bola hai' phrase", () => {
    const r = resolveDate("Sunita ji ka 1200 rupaye baaki hai, parso dene ko bola hai", NOW);
    expect(r.date).toBe("2026-12-01");
  });
  it("handles 'naalaiku kodukkanum'", () => {
    const r = resolveDate("Lakshmi akka 650 rupees naalaiku kodukkanum", NOW);
    expect(r.date).toBe("2026-11-30");
  });
});
