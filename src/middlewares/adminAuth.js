import crypto from "node:crypto";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ""));
  const bufB = Buffer.from(String(b || ""));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function requireAdminKey(req, res, next) {
  if (!env.adminApiKey) {
    logger.error("ADMIN_API_KEY não configurada no ambiente");
    return res.status(503).json({
      error: "Autenticação administrativa não configurada",
    });
  }

  const providedKey = req.header("x-admin-key");

  if (!safeEqual(providedKey, env.adminApiKey)) {
    logger.warn({ path: req.originalUrl, ip: req.ip }, "Tentativa de acesso /admin não autorizada");
    return res.status(401).json({
      error: "Não autorizado: header x-admin-key inválido ou ausente",
    });
  }

  return next();
}