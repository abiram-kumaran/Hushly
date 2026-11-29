/**
 * Idempotent seed — safe to run on every restart.
 * Uses upsert by name so re-running never duplicates rows.
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function daysFromNow(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(0, 0, 0, 0);
  return d;
}

async function main() {
  // ── User ──────────────────────────────────────────────────────────────────
  const user = await prisma.user.upsert({
    where: { id: "seed-user-murugan" },
    update: {},
    create: {
      id: "seed-user-murugan",
      name: "Murugan",
      shopName: "Murugan General Stores",
      languagePref: "ta-IN",
    },
  });

  // ── People ────────────────────────────────────────────────────────────────
  const ramesh = await prisma.person.upsert({
    where: { id: "seed-person-ramesh" },
    update: {},
    create: {
      id: "seed-person-ramesh",
      userId: user.id,
      name: "Ramesh",
      aliases: ["anna", "Ramesh anna"],
    },
  });

  const lakshmi = await prisma.person.upsert({
    where: { id: "seed-person-lakshmi" },
    update: {},
    create: {
      id: "seed-person-lakshmi",
      userId: user.id,
      name: "Lakshmi",
      aliases: ["akka", "Lakshmi akka"],
    },
  });

  const sunita = await prisma.person.upsert({
    where: { id: "seed-person-sunita" },
    update: {},
    create: {
      id: "seed-person-sunita",
      userId: user.id,
      name: "Sunita",
      aliases: ["ji", "Sunita ji"],
    },
  });

  const raja = await prisma.person.upsert({
    where: { id: "seed-person-raja" },
    update: {},
    create: {
      id: "seed-person-raja",
      userId: user.id,
      name: "Raja",
      aliases: ["Raja bhai"],
    },
  });

  const priya = await prisma.person.upsert({
    where: { id: "seed-person-priya" },
    update: {},
    create: {
      id: "seed-person-priya",
      userId: user.id,
      name: "Priya",
      aliases: [],
    },
  });

  // ── Entries ────────────────────────────────────────────────────────────────
  type EntryCreate = Parameters<typeof prisma.entry.create>[0]["data"];

  const entries: Array<EntryCreate & { id: string }> = [
    // --- FOLLOWUP: Ramesh owes milk money (overdue, 15 days ago) ---
    {
      id: "seed-entry-1",
      userId: user.id,
      type: "FOLLOWUP",
      title: "Ramesh anna owes ₹450 for milk and groceries",
      personId: ramesh.id,
      amountPaise: 45000,
      direction: "OWED_TO_ME",
      dueDate: daysFromNow(-15),
      dueText: "last week",
      status: "PENDING",
      transcript: "Ramesh anna 450 baaki, Saturday tharuvaru",
      language: "ta-IN",
      confidence: 0.9,
      source: "SAMPLE",
    },
    // --- FOLLOWUP: Lakshmi — tailoring advance (pending, due 7 days) ---
    {
      id: "seed-entry-2",
      userId: user.id,
      type: "FOLLOWUP",
      title: "Lakshmi akka owes ₹1,200 tailoring advance",
      personId: lakshmi.id,
      amountPaise: 120000,
      direction: "OWED_TO_ME",
      dueDate: daysFromNow(7),
      dueText: "next week",
      status: "PENDING",
      transcript: "Lakshmi akka 1200 rupees tailoring advance baaki, next week tharuvaru",
      language: "ta-IN",
      confidence: 0.88,
      source: "VOICE",
    },
    // --- FOLLOWUP: Sunita ji — 800 pending ---
    {
      id: "seed-entry-3",
      userId: user.id,
      type: "FOLLOWUP",
      title: "Sunita ji owes ₹800",
      personId: sunita.id,
      amountPaise: 80000,
      direction: "OWED_TO_ME",
      dueDate: daysFromNow(2),
      dueText: "parso",
      status: "PENDING",
      transcript: "Sunita ji ka 800 rupaye baaki hai, parso dene ko bola hai",
      language: "hi-IN",
      confidence: 0.91,
      source: "VOICE",
    },
    // --- FOLLOWUP: I owe milk supplier 3500 (due next Monday) ---
    {
      id: "seed-entry-4",
      userId: user.id,
      type: "FOLLOWUP",
      title: "You owe milk supplier ₹3,500",
      personId: null,
      amountPaise: 350000,
      direction: "I_OWE",
      dueDate: daysFromNow(2),
      dueText: "Monday",
      status: "PENDING",
      transcript: "I owe the milk supplier 3500 rupees, I will pay on Monday",
      language: "en-IN",
      confidence: 0.95,
      source: "SAMPLE",
    },
    // --- FOLLOWUP: Ramesh — additional grocery dues (overdue) ---
    {
      id: "seed-entry-5",
      userId: user.id,
      type: "FOLLOWUP",
      title: "Ramesh anna owes ₹200 groceries",
      personId: ramesh.id,
      amountPaise: 20000,
      direction: "OWED_TO_ME",
      dueDate: daysFromNow(-5),
      dueText: "last week",
      status: "PENDING",
      transcript: "Ramesh anna 200 baaki irukku, indru tharuvaru solliraan",
      language: "ta-IN",
      confidence: 0.85,
      source: "VOICE",
    },
    // --- DONE: Raja paid ---
    {
      id: "seed-entry-6",
      userId: user.id,
      type: "FOLLOWUP",
      title: "Raja bhai — ₹600 received",
      personId: raja.id,
      amountPaise: 60000,
      direction: "OWED_TO_ME",
      dueDate: daysFromNow(-3),
      dueText: "yesterday",
      status: "DONE",
      transcript: "Raja bhai 600 rupees diya tha, aaj le liya",
      language: "hi-IN",
      confidence: 0.9,
      source: "VOICE",
      completedAt: new Date(),
    },
    // --- FOLLOWUP: I owe Lakshmi for tailoring materials ---
    {
      id: "seed-entry-7",
      userId: user.id,
      type: "FOLLOWUP",
      title: "You owe Lakshmi akka ₹650 for materials",
      personId: lakshmi.id,
      amountPaise: 65000,
      direction: "I_OWE",
      dueDate: daysFromNow(1),
      dueText: "naalaiku",
      status: "PENDING",
      transcript: "Lakshmi akka 650 rupees naalaiku kodukkanum",
      language: "ta-IN",
      confidence: 0.92,
      source: "SAMPLE",
    },
    // --- TASK: Buy flour ---
    {
      id: "seed-entry-8",
      userId: user.id,
      type: "TASK",
      title: "Buy maida flour from wholesale market",
      personId: null,
      amountPaise: null,
      direction: null,
      dueDate: daysFromNow(1),
      dueText: "tomorrow",
      status: "PENDING",
      transcript: "Remind me to buy maida flour from wholesale market tomorrow",
      language: "en-IN",
      confidence: 0.95,
      source: "TYPED",
    },
    // --- MEMORY: Priya book recommendation ---
    {
      id: "seed-entry-9",
      userId: user.id,
      type: "MEMORY",
      title: "Priya recommended Atomic Habits",
      personId: priya.id,
      amountPaise: null,
      direction: null,
      dueDate: null,
      dueText: null,
      status: "PENDING",
      transcript: "Remind me the book Priya recommended is Atomic Habits",
      language: "en-IN",
      confidence: 0.95,
      source: "SAMPLE",
    },
    // --- TASK: Pay electricity bill ---
    {
      id: "seed-entry-10",
      userId: user.id,
      type: "TASK",
      title: "Pay electricity bill by month end",
      personId: null,
      amountPaise: null,
      direction: null,
      dueDate: daysFromNow(2),
      dueText: "month end",
      status: "PENDING",
      transcript: "Need to pay electricity bill by month end, kharidna hai",
      language: "en-IN",
      confidence: 0.9,
      source: "TYPED",
    },
    // --- FOLLOWUP: Sunita ji, an older completed entry ---
    {
      id: "seed-entry-11",
      userId: user.id,
      type: "FOLLOWUP",
      title: "Sunita ji — ₹500 received (done)",
      personId: sunita.id,
      amountPaise: 50000,
      direction: "OWED_TO_ME",
      dueDate: daysFromNow(-10),
      dueText: "last week",
      status: "DONE",
      transcript: "Sunita ji 500 rupaye de diye, le liya",
      language: "hi-IN",
      confidence: 0.88,
      source: "VOICE",
      completedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
    },
    // --- FOLLOWUP: wholesale flour supplier (overdue) ---
    {
      id: "seed-entry-12",
      userId: user.id,
      type: "FOLLOWUP",
      title: "You owe wholesale supplier ₹5,000 for flour",
      personId: null,
      amountPaise: 500000,
      direction: "I_OWE",
      dueDate: daysFromNow(-2),
      dueText: "last Friday",
      status: "PENDING",
      transcript: "wholesale supplier ko paanch hazaar dena hai, overdue ho gaya",
      language: "hi-IN",
      confidence: 0.85,
      source: "VOICE",
    },
    // --- SNOOZED: Raja still owes small amount ---
    {
      id: "seed-entry-13",
      userId: user.id,
      type: "FOLLOWUP",
      title: "Raja bhai owes ₹150 (snoozed)",
      personId: raja.id,
      amountPaise: 15000,
      direction: "OWED_TO_ME",
      dueDate: daysFromNow(5),
      dueText: "next week",
      status: "SNOOZED",
      transcript: "Raja 150 baaki, naalaiku paarkalaam",
      language: "ta-IN",
      confidence: 0.8,
      source: "VOICE",
    },
  ];

  for (const entry of entries) {
    const { id, ...data } = entry;
    await prisma.entry.upsert({
      where: { id },
      update: {},
      create: { id, ...data },
    });
  }

  console.log(
    `✅ Seed complete: 1 user, 5 people, ${entries.length} entries.`
  );
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
