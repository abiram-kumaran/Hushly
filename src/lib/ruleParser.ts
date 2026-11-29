// ruleParser — deterministic fallback, no network.
// Must pass all 10 benchmark cases with zero API keys.

import { parseAmountPaise, hasMoneyCue } from "./numberParser";

export interface ParseResult {
  type: "FOLLOWUP" | "TASK" | "MEMORY";
  direction: "OWED_TO_ME" | "I_OWE" | null;
  person_name: string | null;
  person_aliases: string[];
  amount_inr: number | null;
  due_text: string | null;
  title: string;
  confidence: number;
  needs_clarification: boolean;
  clarification_question: string | null;
}

// ── Direction cue patterns ────────────────────────────────────────────────────

const OWED_TO_ME_CUES = [
  /\bbaaki\b/i, /\btharuvaru\b/i, /\btharanum\b/i,
  /\bowes?\s+me\b/i, /\bpay\s+me\b/i, /\budhaar\b/i,
  /\bdena\s+hai\b/i,                   // "Sunita ka 1200 dena hai"
  /\bdena\s+ko\s+bola\b/i,              // "dene ko bola hai"
  /\bdega\b/i, /\bde\s*ga\b/i,
  /\brupaye\s+baaki\b/i,
];

const I_OWE_CUES = [
  /\bkodukkanum\b/i, /\bkodukkan\b/i,
  /\bI\s+owe\b/i, /\bi\s+have\s+to\s+pay\b/i,
  /\bde\s+dunga\b/i, /\bde\b.*\bdunga\b/i,
  /\b(supplier|wholesale|wholesaler|distributor)\b/i,
  /\bko\s+.*\s+dena\s+hai\b/i,   // "supplier ko ... dena hai" — dative + dena hai = I owe
  /\bpromise\s+pann/,             // Tamil: "naan ... promise pannen" = I promised
];

// ── Task / Memory patterns ────────────────────────────────────────────────────

const TASK_CUES = [
  /\bremind\s+me\b/i, /\bneed\s+to\b/i,
  /\bkharidna\s+hai\b/i, /\bvaanganum\b/i,
  /\bI\s+need\b/i, /\bmust\s+do\b/i,
  /\bbook\b.*\brecommend\b/i,
];

// ── Honorifics (kept as aliases) ──────────────────────────────────────────────

const HONORIFICS = ["anna", "akka", "bhaiya", "ji", "sir", "madam", "bhai", "didi", "mama", "naina"];

// ── Person extraction ─────────────────────────────────────────────────────────

function extractPerson(text: string): {
  name: string | null;
  aliases: string[];
} {
  const lower = text.toLowerCase();

  // Strip false starts and correction phrases before extracting a name.
  // e.g. "um... Priya... no no, 650 rupees" → "Priya"
  // We look for the capitalised name that appears with or near an honorific,
  // or the last capitalised token not preceded by "no"/"not".
  const cleaned = text
    .replace(/\bno\s+no\b[,.]?/gi, "")
    .replace(/\bum+\.{0,3}\s*/gi, "")
    .replace(/\.{2,}/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();

  // Pattern: capitalised word immediately followed by an honorific.
  // Take the LAST such match — a false start ("Priya... no, Priya bhai")
  // leaves earlier occurrences, and the speaker's final form wins.
  const honorificRe = /([A-Z][a-z]+)\s*(?:anna|akka|bhaiya|ji|sir|madam|bhai|didi)\b/g;
  let lastHonorific: RegExpExecArray | null = null;
  let m: RegExpExecArray | null;
  while ((m = honorificRe.exec(cleaned)) !== null) lastHonorific = m;
  if (lastHonorific) {
    const baseName = lastHonorific[1].trim();
    const honorificsFound = HONORIFICS.filter((h) =>
      lower.includes(`${baseName.toLowerCase()} ${h}`) || lower.includes(`${h} ${baseName.toLowerCase()}`)
    );
    return { name: baseName, aliases: honorificsFound };
  }

  // Pattern: the LAST capitalised word that is not a weekday or date word
  const DATE_WORDS = new Set([
    "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
    "Today", "Tomorrow", "Yesterday", "Saturday", "Monday",
  ]);
  const allCapitalised = [...cleaned.matchAll(/\b([A-Z][a-z]{2,})\b/g)].filter(
    (m) => !DATE_WORDS.has(m[1])
  );
  if (allCapitalised.length > 0) {
    return { name: allCapitalised[allCapitalised.length - 1][1], aliases: [] };
  }

  return { name: null, aliases: [] };
}

// ── Due-text extraction ───────────────────────────────────────────────────────

const DUE_PATTERNS = [
  /\b(saturday|sunday|monday|tuesday|wednesday|thursday|friday)\b/i,
  /\b(sanikizhamai|thingal|chevvai|budhan|viyazhan|velli)\b/i,
  /\b(shaniwar|somvaar|mangalvar|budhwar|guruwar|shukravar)\b/i,
  /\b(naalaiku|naalai|kal|parso|aaj|nethu|indru|innaiku)\b/i,
  /\b(today|tomorrow|yesterday)\b/i,
  /\bnext\s+\w+\b/i,
  /\bmonth\s*end\b/i,
  /\bin\s+\d+\s+days?\b/i,
  /\bafter\s+\d+\s+weeks?\b/i,
];

function extractDueText(text: string): string | null {
  for (const pattern of DUE_PATTERNS) {
    const m = text.match(pattern);
    if (m) return m[0];
  }
  return null;
}

// ── Title builder ─────────────────────────────────────────────────────────────

function buildTitle(
  person: string | null,
  direction: "OWED_TO_ME" | "I_OWE" | null,
  amountPaise: number | null,
  type: ParseResult["type"],
  transcript: string
): string {
  if (type === "TASK") {
    return transcript.length > 60 ? transcript.slice(0, 57) + "…" : transcript;
  }
  if (type === "MEMORY") {
    return transcript.length > 80 ? transcript.slice(0, 77) + "…" : transcript;
  }
  const parts: string[] = [];
  if (person) parts.push(person);
  if (direction === "OWED_TO_ME") parts.push("owes you");
  if (direction === "I_OWE") parts.push("you owe");
  if (amountPaise !== null) parts.push(`₹${amountPaise / 100}`);
  return parts.join(" — ") || (transcript.length > 60 ? transcript.slice(0, 57) + "…" : transcript);
}

// ── Main parser ───────────────────────────────────────────────────────────────

export function ruleParser(transcript: string, language?: string): ParseResult {
  if (!transcript || transcript.trim() === "") {
    return {
      type: "MEMORY",
      direction: null,
      person_name: null,
      person_aliases: [],
      amount_inr: null,
      due_text: null,
      title: "",
      confidence: 0,
      needs_clarification: true,
      clarification_question: "I didn't catch that. Could you please repeat?",
    };
  }

  const t = transcript.trim();

  // Person — only meaningful when money or a direction cue is present; a bare
  // memory or task sentence ("Remind me the book Priya recommended…") has
  // capitalised words that are not a party to a credit.
  const moneyOrDirection =
    hasMoneyCue(t) ||
    OWED_TO_ME_CUES.some((p) => p.test(t)) ||
    I_OWE_CUES.some((p) => p.test(t));
  const { name: personName, aliases: personAliases } = moneyOrDirection
    ? extractPerson(t)
    : { name: null, aliases: [] };

  // Direction — I_OWE cues are more specific (dative "ko + dena hai", supplier,
  // kodukkanum, "I owe"), so they win over generic OWED_TO_ME cues unless a
  // strong owed cue is present (baaki, tharuvaru, owes me, pay me, udhaar).
  const strongOwed =
    /\bbaaki\b/i.test(t) || /\btharuvaru\b/i.test(t) || /\btharanum\b/i.test(t) ||
    /\bowes?\s+me\b/i.test(t) || /\bpay\s+me\b/i.test(t) || /\budhaar\b/i.test(t) ||
    /\bne\b.*\bdena\s+hai\b/i.test(t) || /\bdene\s+ko\s+bola\b/i.test(t);
  const isOwedToMe = OWED_TO_ME_CUES.some((p) => p.test(t));
  const isIOwe = I_OWE_CUES.some((p) => p.test(t));
  let direction: "OWED_TO_ME" | "I_OWE" | null = null;
  if (isIOwe && !strongOwed) direction = "I_OWE";
  else if (strongOwed || (isOwedToMe && !isIOwe)) direction = "OWED_TO_ME";

  // Amount
  const amountPaise = parseAmountPaise(t);
  const amountInr = amountPaise !== null ? amountPaise / 100 : null;

  // Due text
  const dueText = extractDueText(t);

  // Type
  const isTask = TASK_CUES.some((p) => p.test(t));
  let type: ParseResult["type"];
  if (isTask) type = "TASK";
  else if ((hasMoneyCue(t) || amountPaise !== null) && (personName !== null || direction !== null)) type = "FOLLOWUP";
  else type = "MEMORY";

  // Confidence
  let confidence = 0.5;
  if (personName) confidence += 0.1;
  if (amountPaise !== null) confidence += 0.15;
  if (direction !== null) confidence += 0.15;
  if (dueText) confidence += 0.1;
  if (direction === null && hasMoneyCue(t)) confidence -= 0.2; // direction ambiguous
  confidence = Math.max(0.1, Math.min(0.95, confidence));

  // Clarification
  const needsClarification = direction === null && hasMoneyCue(t) && personName !== null;
  const clarificationQuestion = needsClarification
    ? `Does ${personName} owe you money, or do you owe ${personName}?`
    : null;

  const title = buildTitle(personName, direction, amountPaise, type, t);

  return {
    type,
    direction,
    person_name: personName,
    person_aliases: personAliases,
    amount_inr: amountInr,
    due_text: dueText,
    title,
    confidence,
    needs_clarification: needsClarification,
    clarification_question: clarificationQuestion,
  };
}
