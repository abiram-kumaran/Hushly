import { NextRequest, NextResponse } from "next/server";
import { AskRequestSchema, apiError } from "@/lib/schemas";
import type { LangCode } from "@/lib/schemas";
import { prisma, SEED_USER_ID } from "@/lib/db";
import { checkRateLimit } from "@/lib/rateLimit";
import { extractFilters, groundedAnswer } from "@/lib/grounding";
import { resolveDate } from "@/lib/dateResolver";
import type { PublicEntry } from "@/lib/grounding";

export async function POST(req: NextRequest) {
  const { allowed } = checkRateLimit("ask");
  if (!allowed) return NextResponse.json(apiError("RATE_LIMITED", "Too many requests"), { status: 429 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(apiError("INVALID_INPUT", "Invalid JSON"), { status: 400 });
  }

  const parsed = AskRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Invalid"), { status: 400 });
  }
  const { question, language } = parsed.data;
  const userId = SEED_USER_ID;

  // 1. Extract filters
  const filters = await extractFilters(question, language as LangCode | undefined);

  // 2. Build the query
  const now = new Date();
  const where: Record<string, unknown> = { userId };
  if (filters.direction) where.direction = filters.direction;
  if (filters.status) where.status = filters.status;
  if (filters.person) {
    where.person = {
      OR: [
        { name: { contains: filters.person, mode: "insensitive" } },
        { aliases: { has: filters.person } },
      ],
    };
  }
  if (filters.dateRange?.from || filters.dateRange?.to) {
    const fromDate = filters.dateRange.from
      ? resolveDate(filters.dateRange.from, now).date ?? filters.dateRange.from
      : null;
    const toDate = filters.dateRange.to
      ? resolveDate(filters.dateRange.to, now).date ?? filters.dateRange.to
      : null;
    where.dueDate = {
      ...(fromDate ? { gte: new Date(`${fromDate}T00:00:00+05:30`) } : {}),
      ...(toDate ? { lte: new Date(`${toDate}T23:59:59+05:30`) } : {}),
    };
  }
  if (filters.keywords.length > 0) {
    where.OR = filters.keywords.map((kw) => ({
      OR: [
        { transcript: { contains: kw, mode: "insensitive" } },
        { title: { contains: kw, mode: "insensitive" } },
      ],
    }));
  }

  // 3. Query
  const entries = await prisma.entry.findMany({
    where,
    include: { person: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  // 4. Map to public shape
  const publicRows: PublicEntry[] = entries.map((e) => ({
    id: e.id,
    transcript: e.transcript,
    language: e.language,
    createdAt: e.createdAt.toISOString(),
    amountPaise: e.amountPaise,
    status: e.status,
    type: e.type,
    direction: e.direction,
    personName: e.person?.name ?? null,
    dueDate: e.dueDate?.toISOString() ?? null,
    title: e.title,
  }));

  // 5. Grounded answer (zero rows → no LLM)
  const result = await groundedAnswer(publicRows, question, language as LangCode | undefined);
  return NextResponse.json(result);
}
