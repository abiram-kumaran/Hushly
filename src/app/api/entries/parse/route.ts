import { NextRequest, NextResponse } from "next/server";
import { ParseRequestSchema, apiError } from "@/lib/schemas";
import { ruleParser } from "@/lib/ruleParser";
import { resolveDate } from "@/lib/dateResolver";
import { isLLMLive, llmParseEntry } from "@/lib/providers/llm";
import { checkRateLimit } from "@/lib/rateLimit";

export async function POST(req: NextRequest) {
  const { allowed } = checkRateLimit("parse");
  if (!allowed) return NextResponse.json(apiError("RATE_LIMITED", "Too many requests"), { status: 429 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(apiError("INVALID_INPUT", "Invalid JSON"), { status: 400 });
  }

  const parsed = ParseRequestSchema.safeParse(body);
  if (!parsed.success) {
    const isEmptyTranscript = parsed.error.issues.some(
      (i) => i.path[0] === "transcript" && i.code === "too_small"
    );
    return NextResponse.json(
      apiError(
        isEmptyTranscript ? "EMPTY_TRANSCRIPT" : "INVALID_INPUT",
        parsed.error.issues[0]?.message ?? "Invalid input"
      ),
      { status: 400 }
    );
  }

  const { transcript, language } = parsed.data;

  // LLM (live) → fallback to rule parser. One retry happens inside the adapter.
  let result = null;
  if (isLLMLive()) {
    result = await llmParseEntry(transcript, language);
  }
  if (!result) {
    result = ruleParser(transcript, language);
  }

  // Date resolution in code, never from the LLM
  const dateResult = resolveDate(transcript, new Date());

  return NextResponse.json({
    parseResult: result,
    resolvedDueDate: dateResult.date,
    dueLabel: dateResult.label,
    ambiguousDate: dateResult.ambiguous,
    provider: isLLMLive() && result ? "claude" : "rules",
  });
}
