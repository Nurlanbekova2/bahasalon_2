import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient; prismaSource?: unknown };

/** Клиент создаётся при первом обращении, чтобы сборка не падала без DATABASE_URL. */
export function getDb(): PrismaClient {
  // В разработке после `prisma generate` класс меняется, и старый клиент не знает новых таблиц.
  if (!globalForPrisma.prisma || globalForPrisma.prismaSource !== PrismaClient) {
    globalForPrisma.prismaSource = PrismaClient;
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL не задан");
    // pg и так проверяет сертификат при этих режимах, но предупреждает об их неявной трактовке.
    const connectionString = url.replace(/sslmode=(prefer|require|verify-ca)\b/, "sslmode=verify-full");
    globalForPrisma.prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 10_000 }),
    });
  }
  return globalForPrisma.prisma;
}
