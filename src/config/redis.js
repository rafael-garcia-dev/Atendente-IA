import IORedis from "ioredis";
import { env } from "./env.js";
import { logger } from "../utils/logger.js";

export const redis = new IORedis(env.redisUrl, {
  maxRetriesPerRequest: null,
  enableReadyCheck: true,
});

redis.on("connect", () => {
  logger.info({ redisUrl: env.redisUrl }, "Conectado ao Redis");
});

redis.on("error", (err) => {
  logger.error({ err: err.message }, "Erro na conexão com Redis");
});

export async function disconnectRedis() {
  await redis.quit();
  logger.info("Conexão com Redis encerrada");
}