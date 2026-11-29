/**
 * Anthropic Claude adapter — the ONLY file with Anthropic API details.
 * Docs (checked 2026-11-29):
 *   https://platform.claude.com/docs/en/build-with-claude/structured-outputs
 *   POST https://api.anthropic.com/v1/messages
 *   Headers: x-api-key, anthropic-version
 *   Structured output via output_config.format { type: "json_schema", ... }
 *   Model: ANTHROPIC_MODEL env, default claude-haiku-4-5-20251001 (cheap, fast).
 */
import {
  ParseResultSchema,
  AskFiltersSchema,
  type ParseResult,
  type AskFilters,
  type LangCode,
} from "../schemas";

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const DEFAULT_MODEL = "claude-haiku-4-5-20251001";

export function isLLMLive(): boolean {
  return !!process.env.ANTHROPIC_API_KEY;
}

// ── Low-level call with structured output ──────────────────────────────────

async function claudeStructured(
  system: string,
  user: string,
  schema: object,
  maxTokens = 1024
): Promise<unknown | null> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;

  let resp: Response;
  try {
    resp = await fetch(ANTHROPIC_URL, {
      method: "POST",
      headers: {
        "x-api-key": key,
        "anthropic-version": ANTHROPIC_VERSION,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || DEFAULT_MODEL,
        max_tokens: maxTokens,
        system,
        messages: [{ role: "user", content: user }],
        output_config: { format: { type: "json_schema", json_schema: schema } },
      }),
    });
  } catch {
    return null;
  }
  if (!resp.ok) return null;

  const data = (await resp.json()) as {
    content?: Array<{ type: string; text?: string }>;
  };
  const text = data.content?.find((c) => c.type === "text")?.text;
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// ── Entry parsing ────────────────────────────────────────────────────────────

const PARSE_SCHEMA = {
  name: "parse_credit_entry",
  schema: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["FOLLOWUP", "TASK", "MEMORY"] },
      direction: { anyOf: [{ type: "string", enum: ["OWED_TO_ME", "I_OWE"] }, { type: "null" }] },
      person_name: { anyOf: [{ type: "string" }, { type: "null" }] },
      person_aliases: { type: "array", items: { type: "string" } },
      amount_inr: { anyOf: [{ type: "number" }, { type: "null" }] },
      due_text: { anyOf: [{ type: "string" }, { type: "null" }] },
      title: { type: "string" },
      confidence: { type: "number" },
      needs_clarification: { type: "boolean" },
      clarification_question: { anyOf: [{ type: "string" }, { type: "null" }] },
    },
    required: [
      "type", "direction", "person_name", "person_aliases", "amount_inr",
      "due_text", "title", "confidence", "needs_clarification", "clarification_question",
    ],
    additionalProperties: false,
  },
};

const PARSE_SYSTEM = `You parse spoken credit entries from Indian shopkeepers. The transcript may be Tamil, Hindi, English, or mixed. Extract: the type (FOLLOWUP = a two-way credit/promise, TASK = a reminder/errand, MEMORY = a note), direction (OWED_TO_ME = someone owes the speaker; I_OWE = the speaker owes), the person's name and honorifics (anna, akka, ji, bhaiya — person_aliases), the amount in rupees (never invent; null if absent), the date phrase AS SPOKEN (due_text; a calendar date is NEVER computed by you), a short title, your confidence 0-1, and whether clarification is needed. Never invent a person, amount, or date. Missing = null.`;

export async function llmParseEntry(
  transcript: string,
  _language?: LangCode
): Promise<ParseResult | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const out = await claudeStructured(
      PARSE_SYSTEM,
      `Transcript: "${transcript}"`,
      PARSE_SCHEMA
    );
    if (out) {
      const parsed = ParseResultSchema.safeParse(out);
      if (parsed.success) return parsed.data;
    }
  }
  return null; // caller falls back to rule parser
}

// ── Ask-filter extraction ────────────────────────────────────────────────────

const FILTERS_SCHEMA = {
  name: "extract_question_filters",
  schema: {
    type: "object",
    properties: {
      person: { anyOf: [{ type: "string" }, { type: "null" }] },
      direction: { anyOf: [{ type: "string", enum: ["OWED_TO_ME", "I_OWE"] }, { type: "null" }] },
      status: { anyOf: [{ type: "string", enum: ["PENDING", "DONE", "SNOOZED"] }, { type: "null" }] },
      dateRange: {
        anyOf: [
          {
            type: "object",
            properties: {
              from: { anyOf: [{ type: "string" }, { type: "null" }] },
              to: { anyOf: [{ type: "string" }, { type: "null" }] },
            },
            required: ["from", "to"],
            additionalProperties: false,
          },
          { type: "null" },
        ],
      },
      keywords: { type: "array", items: { type: "string" } },
    },
    required: ["person", "direction", "status", "dateRange", "keywords"],
    additionalProperties: false,
  },
};

const FILTERS_SYSTEM = `You convert a spoken question about saved credit entries into structured filters. "evlo baaki" / "how much" questions get direction=OWED_TO_ME and status=PENDING unless asked otherwise. "naan yaarukku enna" / "what do I owe" = direction I_OWE. Date ranges: put the natural date phrase (from/to) as spoken, e.g. from="today". Person: the name spoken, null if none. Never invent a person.`;

export async function llmExtractFilters(question: string): Promise<AskFilters | null> {
  const out = await claudeStructured(
    FILTERS_SYSTEM,
    `Question: "${question}"`,
    FILTERS_SCHEMA
  );
  if (!out) return null;
  const parsed = AskFiltersSchema.safeParse(out);
  return parsed.success ? parsed.data : null;
}

// ── Answer phrasing (grounded) ───────────────────────────────────────────────

export interface PhrasedAnswer {
  text: string;
  citedIds: string[];
}

const PHRASE_SCHEMA = {
  name: "phrase_grounded_answer",
  schema: {
    type: "object",
    properties: {
      answer: { type: "string" },
      citedIds: { type: "array", items: { type: "string" } },
    },
    required: ["answer", "citedIds"],
    additionalProperties: false,
  },
};

export async function llmPhraseAnswer(
  rows: Array<{
    id: string;
    transcript: string;
    personName: string | null;
    amountPaise: number | null;
    direction: string | null;
    dueDate: string | null;
    status: string;
  }>,
  totalsPaise: number,
  language: LangCode
): Promise<PhrasedAnswer | null> {
  const system = `You phrase a SHORT spoken answer (max 2 sentences) to a shopkeeper's question, in the language: ${language}. Use ONLY the rows given. You MUST return the entry ids you used in citedIds. Never add amounts or entries not in the rows. The total owed/relevant amount is given to you; use exactly that number.`;
  const user = `Rows: ${JSON.stringify(rows)}\nTotal (paise): ${totalsPaise}`;
  const out = await claudeStructured(system, user, PHRASE_SCHEMA, 512);
  if (!out) return null;
  const o = out as { answer?: string; citedIds?: string[] };
  if (!o.answer || !Array.isArray(o.citedIds)) return null;
  return { text: o.answer, citedIds: o.citedIds };
}
