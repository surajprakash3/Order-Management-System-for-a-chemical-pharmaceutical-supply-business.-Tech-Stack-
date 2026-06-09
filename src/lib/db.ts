import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    // Avoid noisy Prisma `warn` logs like "could not parse an IP from hosts file".
    // Keep only errors in development to reduce log spam.
    log: ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;

// Warm the Prisma connection to reduce first-request latency.
// We intentionally do not await here to avoid blocking startup.
db
  .$connect()
  .then(() => {
    if (process.env.NODE_ENV !== "production") {
      console.log("[db] Prisma connected (warm).");
    }
    // After a warm connect, ensure dev seed exists (non-blocking)
    if (process.env.NODE_ENV !== "production") {
      // Import here to avoid circular import at module init time in prod builds
      import("./seedDev").then((m) => m.ensureDevSeed()).catch((e) => console.error(e));
    }
  })
  .catch((err) => {
    console.error("[db] Prisma warm connect failed:", err);
  });
