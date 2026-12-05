import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function sendWhatsAppMessage(to, text, maxRetries = 3) {
  if (env.dryRun) {
    logger.info({ to, text }, "[DRY_RUN] Mensagem simulada enviada ao cliente");
    return { ok: true, dryRun: true };
  }

  if (!env.whatsappApiUrl || !env.whatsappAccessToken) {
    throw new Error("WHATSAPP_API_URL e WHATSAPP_ACCESS_TOKEN são obrigatórios com DRY_RUN=false");
  }

  let lastError;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(env.whatsappApiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.whatsappAccessToken}`,
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to,
          type: "text",
          text: { body: text },
        }),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Falha no provedor (${response.status}): ${errorBody}`);
      }

      const data = await response.json();
      logger.info({ to, attempt }, "Mensagem enviada via WhatsApp com sucesso");
      return { ok: true, data };
    } catch (err) {
      lastError = err;
      logger.warn({ to, attempt, maxRetries, err: err.message }, "Tentativa de envio falhou");

      if (attempt < maxRetries) {
        const backoffMs = 500 * 2 ** (attempt - 1);
        await sleep(backoffMs);
      }
    }
  }

  throw lastError;
}