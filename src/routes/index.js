import { Router } from "express";
import { handleWhatsAppWebhook, verifyWebhook } from "../controllers/webhookController.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

router.get("/webhook/whatsapp", verifyWebhook);
router.post("/webhook/whatsapp", handleWhatsAppWebhook);

export { router };