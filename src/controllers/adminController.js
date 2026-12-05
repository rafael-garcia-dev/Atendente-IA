import { z } from "zod";
import { prisma } from "../config/database.js";
import { logger } from "../utils/logger.js";

const createKnowledgeSchema = z.object({
  title: z.string().min(2, "Título é obrigatório"),
  keywords: z.array(z.string().min(1)).min(1, "Informe ao menos uma palavra-chave"),
  content: z.string().min(5, "Conteúdo é obrigatório"),
  active: z.boolean().optional().default(true),
});

const handoverSchema = z.object({
  phone: z.string().min(5, "Telefone é obrigatório"),
  handover: z.boolean(),
});

export async function listKnowledge(_req, res, next) {
  try {
    const items = await prisma.knowledgeBase.findMany({
      orderBy: { createdAt: "desc" },
    });
    return res.status(200).json({ items });
  } catch (err) {
    return next(err);
  }
}

export async function createKnowledge(req, res, next) {
  try {
    const parsed = createKnowledgeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Payload inválido",
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const item = await prisma.knowledgeBase.create({
      data: parsed.data,
    });

    logger.info({ id: item.id, title: item.title }, "Item adicionado à KnowledgeBase");
    return res.status(201).json({ item });
  } catch (err) {
    return next(err);
  }
}

export async function setCustomerHandover(req, res, next) {
  try {
    const parsed = handoverSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Payload inválido",
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const { phone, handover } = parsed.data;

    const customer = await prisma.customer.upsert({
      where: { phone },
      update: { handover },
      create: { phone, handover },
    });

    logger.info({ phone, handover }, "Status de handover atualizado");
    return res.status(200).json({
      phone: customer.phone,
      handover: customer.handover,
    });
  } catch (err) {
    return next(err);
  }
}
