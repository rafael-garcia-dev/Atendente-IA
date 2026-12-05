import { PrismaClient } from "@prisma/client";
import { logger } from "../utils/logger.js";

export const prisma = new PrismaClient({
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
  logger.info("Conectado ao PostgreSQL via Prisma");
}

export async function disconnectDatabase() {
  await prisma.$disconnect();
  logger.info("Conexão com PostgreSQL encerrada");
}