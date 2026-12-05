import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "./env.js";
import { logger } from "../utils/logger.js";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

export const prisma = new PrismaClient({
  adapter,
  log: [
    { level: "error", emit: "event" },
    { level: "warn", emit: "event" },
  ],
});

prisma.$on("error", (e) => {
  logger.error({ err: e.message }, "Erro no Prisma Client");
});

prisma.$on("warn", (e) => {
  logger.warn({ warn: e.message }, "Aviso no Prisma Client");
});

export async function connectDatabase() {
  await prisma.$connect();
  logger.info({ env: env.nodeEnv }, "Conectado ao PostgreSQL via Prisma");
}

export async function disconnectDatabase() {
  await prisma.$disconnect();
  logger.info("Conexão com PostgreSQL encerrada");
}