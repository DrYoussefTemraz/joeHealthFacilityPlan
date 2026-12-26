import { PrismaClient } from "@prisma/client";

import { resolveRuntimeDatabaseUrl } from "./database-url";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

const runtimeDatabaseUrl = resolveRuntimeDatabaseUrl();

/**
 * One client per process. Next.js hot reload re-evaluates modules in
 * development, so the instance is parked on `globalThis` to avoid exhausting
 * Neon connections.
 *
 * Runtime queries prefer the pooled Neon URL and a bounded pool; migrations
 * still use `DATABASE_URL` directly through the Prisma CLI.
 */
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient(
    runtimeDatabaseUrl ? { datasourceUrl: runtimeDatabaseUrl } : undefined,
  );

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
