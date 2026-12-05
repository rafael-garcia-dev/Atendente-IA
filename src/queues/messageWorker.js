import { Worker } from "bullmq";
import { env } from "../config/env.js";
import { redis } from "../config/redis.js";
import { prisma } from "../config/database.js";
import { MESSAGE_QUEUE_NAME } from "./messageQueue.js";
import { generateAssistantReply } from "../services/aiService.js";
import { sendWhatsAppMessage } from "../services/whatsappService.js";
import { logger } from "../utils/logger.js";

export const messageWorker = new Worker(
  MESSAGE_QUEUE_NAME,
  async (job) => {
    const { customerId, phone } = job.data;

    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
    });

    if (!customer || customer.handover) {
      logger.info({ phone, customerId }, "Worker ignorou job: cliente inexistente ou em handover");
      return;
    }

    const recentMessages = await prisma.message.findMany({
      where: { customerId },
      orderBy: { createdAt: "desc" },
      take: 12,
    });

    const chronological = recentMessages.reverse();

    // Encontra a última mensagem enviada pelo assistente para agrupar todas as mensagens novas do usuário
    let lastAssistantIndex = -1;
    for (let i = chronological.length - 1; i >= 0; i--) {
      if (chronological[i].role === "ASSISTANT") {
        lastAssistantIndex = i;
        break;
      }
    }

    const pendingUserMessages = chronological
      .slice(lastAssistantIndex + 1)
      .filter((m) => m.role === "USER")
      .map((m) => m.content);

    if (pendingUserMessages.length === 0) {
      return;
    }

    const combinedUserText = pendingUserMessages.join("\n");

    const historyForAi = chronological
      .slice(0, Math.max(0, lastAssistantIndex + 1))
      .filter((m) => m.role === "USER" || m.role === "ASSISTANT")
      .map((m) => ({
        role: m.role === "USER" ? "user" : "model",
        text: m.content,
      }));

    const reply = await generateAssistantReply({
      phone,
      message: combinedUserText,
      history: historyForAi,
    });

    await prisma.message.create({
      data: {
        customerId,
        role: "ASSISTANT",
        content: reply,
      },
    });

    await sendWhatsAppMessage(phone, reply);

    logger.info(
      { phone, groupedMessages: pendingUserMessages.length },
      "Resposta gerada, persistida e enviada pelo worker"
    );
  },
  {
    connection: redis,
    concurrency: env.nodeEnv === "production" ? 5 : 2,
  }
);

messageWorker.on("failed", (job, err) => {
  logger.error(
    { jobId: job?.id, attemptsMade: job?.attemptsMade, err: err.message },
    "Job falhou no worker"
  );
});