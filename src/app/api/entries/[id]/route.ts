import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/schemas";
import { prisma, SEED_USER_ID } from "@/lib/db";

const PatchSchema = z.object({
  status: z.enum(["PENDING", "DONE", "SNOOZED"]).optional(),
  title: z.string().optional(),
  amountPaise: z.number().int().optional(),
  dueDate: z.string().optional(),
});

export async function PATCH(req: NextRequest, ctx: { params: { id: string } }) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(apiError("INVALID_INPUT", "Invalid JSON"), { status: 400 });
  }
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(apiError("INVALID_INPUT", "Invalid patch"), { status: 400 });
  }

  const { id } = ctx.params;
  const existing = await prisma.entry.findFirst({ where: { id, userId: SEED_USER_ID } });
  if (!existing) return NextResponse.json(apiError("NOT_FOUND", "Entry not found"), { status: 404 });

  const updated = await prisma.entry.update({
    where: { id },
    data: {
      ...(parsed.data.status ? { status: parsed.data.status, completedAt: parsed.data.status === "DONE" ? new Date() : null } : {}),
      ...(parsed.data.title ? { title: parsed.data.title } : {}),
      ...(parsed.data.amountPaise !== undefined ? { amountPaise: parsed.data.amountPaise } : {}),
      ...(parsed.data.dueDate ? { dueDate: new Date(`${parsed.data.dueDate}T00:00:00+05:30`) } : {}),
    },
  });

  return NextResponse.json({
    entry: {
      id: updated.id,
      status: updated.status,
      title: updated.title,
      amountPaise: updated.amountPaise,
    },
  });
}

export async function DELETE(_req: NextRequest, ctx: { params: { id: string } }) {
  const { id } = ctx.params;
  const existing = await prisma.entry.findFirst({ where: { id, userId: SEED_USER_ID } });
  if (!existing) return NextResponse.json(apiError("NOT_FOUND", "Entry not found"), { status: 404 });
  await prisma.entry.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
