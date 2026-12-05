import { z } from "zod";
import { env } from "../config/env.js";
import { enqueueDebouncedMessage, isDuplicateMessage } from "../queues/messageQueue.js";
import { logger } from "../utils/logger.js";

const incomingMessageSchema = z.object({
  messageId: z.string().min(1).optional(),
  from: z.string().min(5, "Telefone do remetente é obrigatório"),
  text: z.string().min(1, "Texto da mensagem é obrigatório"),
});

export function verifyWebhook(req, res) {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === env.webhookVerifyToken) {
    logger.info("Webhook verificado com sucesso");
    return res.status(200).send(challenge);
  }

  return res.status(403).json({ error: "Token de verificação inválido" });
}

export async function handleWhatsAppWebhook(req, res, next) {
  try {
    const parsed = incomingMessageSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: "Payload inválido",
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const { from, text, messageId } = parsed.data;

    const duplicate = await isDuplicateMessage(messageId);
    if (duplicate) {
      logger.info({ messageId, from }, "Mensagem duplicada ignorada por idempotência");
      return res.status(200).json({
        received: true,
        duplicate: true,
      });
    }

    const result = await enqueueDebouncedMessage({
      phone: from,
      text,
      providerMsgId: messageId,
    });

    return res.status(200).json({
      received: true,
      queued: result.queued,
      reason: result.reason,
    });
  } catch (err) {
    return next(err);
  }
}