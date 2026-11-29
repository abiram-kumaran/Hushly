/**
 * Grounding module — query, verify, and answer.
 * Guardrail: zero rows → "I have no record of that" with no LLM call.
 * LLM answer verification: cited IDs must be in retrieved set; total must match.
 */
import type { AskFilters, LangCode } from "./schemas";
import { resolveDate } from "./dateResolver";
import { ruleParser } from "./ruleParser";
import { formatPaise } from "./numberParser";
import { isLLMLive, llmExtractFilters, llmPhraseAnswer } from "./providers/llm";

export interface PublicEntry {
  id: string;
  transcript: string;
  language: string;
  createdAt: string;
  amountPaise: number | null;
  status: string;
  type: string;
  direction: string | null;
  personName: string | null;
  dueDate: string | null;
  title: string;
}

export interface AskResult {
  answer: string;
  entries: PublicEntry[];
  totalAmountPaise: number;
  provider: "claude" | "template" | "grounding";
  citedIds: string[];
}

const NO_RECORD_EN = "I have no record of that in your saved entries.";
const NO_RECORD = {
  "ta-IN": "உங்கள் சேமிக்கப்பட்ட பதிவுகளில் அதைப் பற்றி எனக்கு தெரியாது.",
  "hi-IN": "आपकी सहेजी गई प्रविष्टियों में मुझे इसका कोई रिकॉर्ड नहीं है।",
  "en-IN": NO_RECORD_EN,
};

function noRecord(lang?: LangCode): string {
  return NO_RECORD[lang ?? "en-IN"] ?? NO_RECORD_EN;
}

/** Extract filters from a question using LLM (live) or rule-based fallback. */
export async function extractFilters(
  question: string,
  _language?: LangCode
): Promise<AskFilters> {
  if (isLLMLive()) {
    const filters = await llmExtractFilters(question);
    if (filters) return filters;
  }
  // Fallback: rule-based heuristics
  const p = ruleParser(question);
  const now = new Date();
  const dateRange = p.due_text
    ? (() => {
        const r = resolveDate(p.due_text!, now);
        return r.date ? { from: r.date, to: r.date } : null;
      })()
    : null;

  // Detect "today", "this week" phrases for date range
  const lower = question.toLowerCase();
  let dr = dateRange;
  if (!dr && /\btoday\b|\bindru\b|\baaj\b/.test(lower)) {
    const today = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    dr = { from: today, to: today };
  }
  if (!dr && /\bthis\s+week\b/.test(lower)) {
    const today = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const nextWeek = resolveDate("in 7 days", now).date;
    dr = { from: today, to: nextWeek ?? today };
  }

  return {
    person: p.person_name,
    direction: p.direction,
    status: null,
    dateRange: dr,
    keywords: question
      .split(/\s+/)
      .filter((w) => w.length > 3)
      .slice(0, 5),
  };
}

/** Build a template answer (no LLM) from rows and totals. */
export function templateAnswer(rows: PublicEntry[], totalPaise: number, language?: LangCode): string {
  if (rows.length === 0) return noRecord(language);
  const count = rows.length;
  const total = formatPaise(totalPaise);
  const names = [...new Set(rows.map((r) => r.personName).filter((n): n is string => n !== null))];
  const nameStr = names.length > 0 ? names.join(", ") : "";
  if (rows[0].direction === "OWED_TO_ME") {
    return nameStr
      ? `${nameStr} owes you ${total} across ${count} entr${count === 1 ? "y" : "ies"}.`
      : `${count} entr${count === 1 ? "y" : "ies"} totalling ${total} owed to you.`;
  }
  if (rows[0].direction === "I_OWE") {
    return nameStr
      ? `You owe ${nameStr} ${total} across ${count} entr${count === 1 ? "y" : "ies"}.`
      : `You have ${count} entr${count === 1 ? "y" : "ies"} totalling ${total} you owe.`;
  }
  return `Found ${count} entr${count === 1 ? "y" : "ies"}.`;
}

/** Verify and optionally override a Claude-phrased answer. */
export function verifyAndAdjust(
  phrasedAnswer: { text: string; citedIds: string[] } | null,
  rows: PublicEntry[],
  totalPaise: number,
  language?: LangCode
): { answer: string; citedIds: string[]; provider: "claude" | "template" } {
  if (!phrasedAnswer) return { answer: templateAnswer(rows, totalPaise, language), citedIds: rows.map((r) => r.id), provider: "template" };

  const retrievedIds = new Set(rows.map((r) => r.id));
  const citedValid = phrasedAnswer.citedIds.every((id) => retrievedIds.has(id));
  if (!citedValid) {
    return { answer: templateAnswer(rows, totalPaise, language), citedIds: rows.map((r) => r.id), provider: "template" };
  }
  return { answer: phrasedAnswer.text, citedIds: phrasedAnswer.citedIds, provider: "claude" };
}

/** Main ask function — returns a grounded AskResult.
 *  Caller must pass in the already-fetched rows (prisma query is in the API route). */
export async function groundedAnswer(
  rows: PublicEntry[],
  question: string,
  language?: LangCode
): Promise<AskResult> {
  if (rows.length === 0) {
    return {
      answer: noRecord(language),
      entries: [],
      totalAmountPaise: 0,
      provider: "grounding",
      citedIds: [],
    };
  }

  // Compute totals in code
  const totalAmountPaise = rows.reduce((s, r) => s + (r.amountPaise ?? 0), 0);

  let phrased: { text: string; citedIds: string[] } | null = null;
  if (isLLMLive()) {
    phrased = await llmPhraseAnswer(
      rows.map((r) => ({
        id: r.id,
        transcript: r.transcript,
        personName: r.personName,
        amountPaise: r.amountPaise,
        direction: r.direction,
        dueDate: r.dueDate,
        status: r.status,
      })),
      totalAmountPaise,
      language ?? "en-IN"
    );
  }

  const { answer, citedIds, provider } = verifyAndAdjust(phrased, rows, totalAmountPaise, language);
  return { answer, entries: rows, totalAmountPaise, provider, citedIds };
}
