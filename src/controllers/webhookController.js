import { z } from "zod";
import { env } from "../config/env.js";
import { generateAssistantReply } from "../services/aiService.js";
import { sendWhatsAppMessage } from "../services/whatsappService.js";
import { logger } from "../utils/logger.js";

const incomingMessageSchema = z.object({
  messageId: z.string().min(1).optional(),
  from: z.string().min(5, "Telefone do remetente é obrigatório"),
  text: z.string().min(1, "Texto da mensagem é obrigatório"),
});

// Memória temporária por número (será substituída por PostgreSQL na Fase 3)
const conversationHistory = new Map();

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
    const history = conversationHistory.get(from) || [];

    const reply = await generateAssistantReply({
      phone: from,
      message: text,
      history,
    });

    const updatedHistory = [
      ...history,
      { role: "user", text },
      { role: "model", text: reply },
    ].slice(-10);

    conversationHistory.set(from, updatedHistory);

    await sendWhatsAppMessage(from, reply);

    logger.info({ from, messageId }, "Atendimento concluído");

    return res.status(200).json({
      received: true,
      reply,
    });
  } catch (err) {
    return next(err);
  }
}