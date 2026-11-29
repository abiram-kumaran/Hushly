import { PrismaClient } from "@prisma/client";

// Singleton pattern for Next.js hot-reload in dev.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
export const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export const SEED_USER_ID = "seed-user-murugan";
