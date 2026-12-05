import { Queue } from "bullmq";
import { env } from "../config/env.js";
import { redis } from "../config/redis.js";
import { prisma } from "../config/database.js";
import { logger } from "../utils/logger.js";

export const MESSAGE_QUEUE_NAME = "incoming-whatsapp-messages";

export const messageQueue = new Queue(MESSAGE_QUEUE_NAME, {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 1000,
    },
    removeOnComplete: 100,
    removeOnFail: 200,
  },
});

export async function isDuplicateMessage(messageId) {
  if (!messageId) return false;
  const key = `dedup:msg:${messageId}`;
  // SET NX retorna "OK" se a chave não existia; null se já existia
  const result = await redis.set(key, "1", "EX", env.dedupTtlSeconds, "NX");
  return result === null;
}

export async function enqueueDebouncedMessage({ phone, text, providerMsgId }) {
  const customer = await prisma.customer.upsert({
    where: { phone },
    update: {},
    create: { phone },
  });

  await prisma.message.create({
    data: {
      providerMsgId: providerMsgId || null,
      customerId: customer.id,
      role: "USER",
      content: text,
    },
  });

  if (customer.handover) {
    logger.info({ phone }, "Cliente em atendimento humano (handover); IA pausada");
    return { queued: false, reason: "handover_active" };
  }

  const debounceKey = `debounce:customer:${customer.id}`;
  const jobId = `reply-${customer.id}`;

  // Se já existe um job agendado para esse cliente, remove para reiniciar o timer de debounce
  const existingJob = await messageQueue.getJob(jobId);
  if (existingJob) {
    await existingJob.remove();
  }

  await redis.set(debounceKey, String(Date.now()), "EX", 60);

  await messageQueue.add(
    "process-customer-messages",
    {
      customerId: customer.id,
      phone: customer.phone,
    },
    {
      jobId,
      delay: env.debounceMs,
    }
  );

  logger.debug(
    { phone, debounceMs: env.debounceMs },
    "Mensagem persistida e debounce agendado na fila"
  );

  return { queued: true, debounceMs: env.debounceMs };
}