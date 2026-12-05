import { app } from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { disconnectRedis } from "./config/redis.js";
import { messageQueue } from "./queues/messageQueue.js";
import { messageWorker } from "./queues/messageWorker.js";
import { logger } from "./utils/logger.js";

let server;

async function start() {
  await connectDatabase();

  server = app.listen(env.port, () => {
    logger.info(
      { port: env.port, env: env.nodeEnv, dryRun: env.dryRun, debounceMs: env.debounceMs },
      `Servidor Atendente-IA ativo em http://localhost:${env.port}`
    );
  });
}

let isShuttingDown = false;

async function gracefulShutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logger.warn({ signal }, "Sinal de encerramento recebido. Iniciando desligamento seguro...");

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }

    await messageWorker.close();
    await messageQueue.close();
    await disconnectRedis();
    await disconnectDatabase();

    logger.info("Recursos encerrados com segurança.");
    process.exit(0);
  } catch (err) {
    logger.error({ err: err.message }, "Erro durante graceful shutdown");
    process.exit(1);
  }
}

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

start().catch((err) => {
  logger.error({ err: err.message }, "Falha crítica na inicialização");
  process.exit(1);
});