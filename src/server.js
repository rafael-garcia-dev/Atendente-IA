import { app } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./utils/logger.js";

const server = app.listen(env.port, () => {
  logger.info(
    { port: env.port, env: env.nodeEnv, dryRun: env.dryRun },
    `Servidor Atendente-IA ativo em http://localhost:${env.port}`
  );
});

function gracefulShutdown(signal) {
  logger.warn({ signal }, "Sinal de encerramento recebido. Fechando servidor HTTP...");

  server.close((err) => {
    if (err) {
      logger.error({ err }, "Erro ao encerrar servidor HTTP");
      process.exit(1);
    }

    logger.info("Servidor encerrado com segurança.");
    process.exit(0);
  });
}

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));