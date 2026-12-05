import IORedis from "ioredis";
import { logger } from "../utils/logger.js";

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

export const redis = new IORedis(redisUrl, {
  maxRetriesPerRequest: null, // Requisito recomendado para uso com BullMQ
  enableReadyCheck: true,
});

redis.on("connect", () => {
  logger.info({ redisUrl }, "Conectado ao Redis");
});

redis.on("error", (err) => {
  logger.error({ err: err.message }, "Erro na conexão com Redis");
});

export async function disconnectRedis() {
  await redis.quit();
  logger.info("Conexão com Redis encerrada");
}