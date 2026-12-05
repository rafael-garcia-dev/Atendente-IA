import { Router } from "express";
import { handleWhatsAppWebhook, verifyWebhook } from "../controllers/webhookController.js";
import {
  createKnowledge,
  listKnowledge,
  setCustomerHandover,
} from "../controllers/adminController.js";
import { requireAdminKey } from "../middlewares/adminAuth.js";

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
router.use("/admin", requireAdminKey);
router.get("/admin/knowledge", listKnowledge);
router.post("/admin/knowledge", createKnowledge);
router.post("/admin/handover", setCustomerHandover);

export { router };