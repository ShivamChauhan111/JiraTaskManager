import path from "node:path";
import { PrismaClient } from "@/generated/prisma";

const globalForPrisma = globalThis as unknown as {
  prismaSqliteClient: PrismaClient | undefined;
  prismaSqliteUrl: string | undefined;
};

function resolveSqliteUrl(): string | undefined {
  const envUrl = process.env.DATABASE_URL;
  if (envUrl && envUrl.startsWith("file:")) {
    return undefined; // Let Prisma resolve file:./dev.db from prisma/schema.prisma
  }
  return `file:${path.join(process.cwd(), "prisma", "dev.db")}`;
}

const overrideUrl = resolveSqliteUrl();
const cacheKey = overrideUrl ?? process.env.DATABASE_URL ?? "default";

const cached = globalForPrisma.prismaSqliteClient;
const isSameClientClass = cached instanceof PrismaClient;

export const prisma =
  cached && isSameClientClass && globalForPrisma.prismaSqliteUrl === cacheKey
    ? cached
    : new PrismaClient({
        ...(overrideUrl ? { datasources: { db: { url: overrideUrl } } } : {}),
        log:
          process.env.NODE_ENV === "development"
            ? ["error", "warn"]
            : ["error"],
      });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prismaSqliteClient = prisma;
  globalForPrisma.prismaSqliteUrl = cacheKey;
}
