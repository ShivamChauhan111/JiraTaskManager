import { PrismaClient } from "@/generated/prisma";

const globalForPrisma = globalThis as unknown as {
  prismaPostgresClient: PrismaClient | undefined;
};

const cached = globalForPrisma.prismaPostgresClient;

export const prisma =
  cached instanceof PrismaClient
    ? cached
    : new PrismaClient({
        log:
          process.env.NODE_ENV === "development"
            ? ["error", "warn"]
            : ["error"],
      });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prismaPostgresClient = prisma;
}
