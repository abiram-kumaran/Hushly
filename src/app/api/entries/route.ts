import { NextRequest, NextResponse } from "next/server";
import { SaveEntrySchema, EntryQuerySchema, apiError } from "@/lib/schemas";
import { prisma, SEED_USER_ID } from "@/lib/db";
import { checkRateLimit } from "@/lib/rateLimit";
import { matchPersons, type PersonRow } from "@/lib/aliasMatcher";

function serialiseEntry(entry: {
  id: string; type: string; title: string; amountPaise: number | null;
  direction: string | null; dueDate: Date | null; dueText: string | null;
  status: string; transcript: string; language: string; confidence: number;
  source: string; createdAt: Date; updatedAt: Date; completedAt: Date | null;
  personId: string | null; person?: { name: string; aliases: string[] } | null;
}) {
  return {
    id: entry.id,
    type: entry.type,
    title: entry.title,
    amountPaise: entry.amountPaise,
    direction: entry.direction,
    dueDate: entry.dueDate?.toISOString() ?? null,
    dueText: entry.dueText,
    status: entry.status,
    transcript: entry.transcript,
    language: entry.language,
    confidence: entry.confidence,
    source: entry.source,
    createdAt: entry.createdAt.toISOString(),
    updatedAt: entry.updatedAt.toISOString(),
    completedAt: entry.completedAt?.toISOString() ?? null,
    personId: entry.personId,
    personName: entry.person?.name ?? null,
  };
}

// POST — save a confirmed entry
export async function POST(req: NextRequest) {
  const { allowed } = checkRateLimit("save-entry");
  if (!allowed) return NextResponse.json(apiError("RATE_LIMITED", "Too many requests"), { status: 429 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(apiError("INVALID_INPUT", "Invalid JSON"), { status: 400 });
  }

  const parsed = SaveEntrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(apiError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Invalid"), { status: 400 });
  }
  const { parseResult, transcript, language, source, resolvedDueDate } = parsed.data;
  const userId = parsed.data.userId ?? SEED_USER_ID;

  // Person matching
  let personId: string | null = null;
  if (parseResult.person_name) {
    const persons: PersonRow[] = await prisma.person.findMany({
      where: { userId },
      select: { id: true, name: true, aliases: true },
    });
    const matches = matchPersons(parseResult.person_name, persons);
    if (matches.length === 1) {
      personId = matches[0].id;
    } else if (matches.length > 1) {
      // Ambiguity — ask the user which one
      return NextResponse.json(
        apiError("PERSON_AMBIGUOUS", `Is this the same ${matches[0].name}?`),
        { status: 409, ...{} }
      );
    } else {
      // No match — create new person
      const newPerson = await prisma.person.create({
        data: {
          userId,
          name: parseResult.person_name,
          aliases: parseResult.person_aliases ?? [],
        },
      });
      personId = newPerson.id;
    }
  }

  const created = await prisma.entry.create({
    data: {
      userId,
      type: parseResult.type,
      title: parseResult.title,
      personId,
      amountPaise:
        parseResult.amount_inr !== null && parseResult.amount_inr !== undefined
          ? Math.round(parseResult.amount_inr * 100)
          : null,
      direction: parseResult.direction,
      dueDate: resolvedDueDate ? new Date(`${resolvedDueDate}T00:00:00+05:30`) : null,
      dueText: parseResult.due_text,
      status: "PENDING",
      transcript,
      language,
      confidence: parseResult.confidence,
      source,
    },
    include: { person: true },
  });

  return NextResponse.json({ entry: serialiseEntry(created) }, { status: 201 });
}

// GET — list entries
export async function GET(req: NextRequest) {
  const params = Object.fromEntries(req.nextUrl.searchParams.entries());
  const parsed = EntryQuerySchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json(apiError("INVALID_INPUT", "Invalid query"), { status: 400 });
  }
  const { type, status, person, from, to, q } = parsed.data;
  const userId = SEED_USER_ID;

  const where: Record<string, unknown> = { userId };
  if (type) where.type = type;
  if (status) where.status = status;
  if (person) {
    where.person = {
      OR: [
        { name: { contains: person, mode: "insensitive" } },
        { aliases: { has: person } },
      ],
    };
  }
  if (from || to) {
    where.dueDate = {
      ...(from ? { gte: new Date(`${from}T00:00:00+05:30`) } : {}),
      ...(to ? { lte: new Date(`${to}T23:59:59+05:30`) } : {}),
    };
  }
  if (q) {
    where.OR = [
      { transcript: { contains: q, mode: "insensitive" } },
      { title: { contains: q, mode: "insensitive" } },
    ];
  }

  const entries = await prisma.entry.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { person: true },
  });

  return NextResponse.json({ entries: entries.map(serialiseEntry) });
}
