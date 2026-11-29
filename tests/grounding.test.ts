import { describe, it, expect } from "vitest";
import {
  extractFilters,
  templateAnswer,
  verifyAndAdjust,
  groundedAnswer,
  type PublicEntry,
} from "../src/lib/grounding";

// Note: LLM-dependent branches are not testable without an API key;
// these tests cover the fallback paths, which are what zero-key boot uses.

const sampleRows: PublicEntry[] = [
  {
    id: "e1",
    transcript: "Ramesh anna 450 baaki",
    language: "ta-IN",
    createdAt: "2026-11-20T10:00:00Z",
    amountPaise: 45000,
    status: "PENDING",
    type: "FOLLOWUP",
    direction: "OWED_TO_ME",
    personName: "Ramesh",
    dueDate: "2026-12-05T00:00:00Z",
    title: "Ramesh owes you ₹450",
  },
  {
    id: "e2",
    transcript: "Ramesh anna 200 baaki",
    language: "ta-IN",
    createdAt: "2026-11-22T10:00:00Z",
    amountPaise: 20000,
    status: "PENDING",
    type: "FOLLOWUP",
    direction: "OWED_TO_ME",
    personName: "Ramesh",
    dueDate: "2026-11-24T00:00:00Z",
    title: "Ramesh owes you ₹200",
  },
];

const emptyRows: PublicEntry[] = [];

describe("grounding — zero rows", () => {
  it("returns 'I have no record' with provider 'grounding'", async () => {
    const result = await groundedAnswer(emptyRows, "Who is Priya?");
    expect(result.entries).toHaveLength(0);
    expect(result.provider).toBe("grounding");
    expect(result.answer.toLowerCase()).toContain("no record");
  });

  it("returns 'no record' template for empty rows", () => {
    const answer = templateAnswer(emptyRows, 0, "en-IN");
    expect(answer.toLowerCase()).toContain("no record");
  });
});

describe("grounding — totals", () => {
  it("computes total in code from rows", async () => {
    const result = await groundedAnswer(sampleRows, "Ramesh anna ku evlo baaki?");
    expect(result.totalAmountPaise).toBe(65000); // 450 + 200
    expect(result.entries).toHaveLength(2);
    // No LLM (key not set) → template provider
    expect(result.provider).toBe("template");
  });

  it("template answer mentions total and count", () => {
    const answer = templateAnswer(sampleRows, 65000, "en-IN");
    expect(answer).toContain("₹650");
    expect(answer).toMatch(/2 entries/);
  });
});

describe("grounding — verification", () => {
  it("rejects an answer citing an id not in the retrieved set", () => {
    const bad = { text: "Ramesh owes ₹650.", citedIds: ["e1", "e99"] };
    const { provider, answer } = verifyAndAdjust(bad, sampleRows, 65000, "en-IN");
    expect(provider).toBe("template");
    expect(answer).toContain("₹650"); // template also has correct total
  });

  it("accepts a correctly-cited answer", () => {
    const good = { text: "Ramesh owes you ₹650 in total.", citedIds: ["e1", "e2"] };
    const { provider, answer } = verifyAndAdjust(good, sampleRows, 65000, "en-IN");
    expect(provider).toBe("claude");
    expect(answer).toBe(good.text);
  });
});

describe("extractFilters — fallback (no LLM key)", () => {
  it("extracts a person name from a question", async () => {
    const f = await extractFilters("Ramesh anna ku evlo baaki?");
    expect(f.person).toBe("Ramesh");
    expect(f.direction).toBe("OWED_TO_ME");
  });

  it("extracts I_OWE direction from 'naan yaarukku'", async () => {
    const f = await extractFilters("Naan yaarukku enna promise pannen?");
    expect(f.direction).toBe("I_OWE");
  });

  it("builds a today range for 'what is due today'", async () => {
    const f = await extractFilters("What is due today?");
    expect(f.dateRange?.from).toBeTruthy();
    expect(f.dateRange?.to).toBeTruthy();
  });
});
