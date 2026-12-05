import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(3000),
    GEMINI_API_KEY: z.string().optional().default(""),
    GEMINI_MODEL: z.string().default("gemini-2.5-flash"),
    DRY_RUN: z
      .string()
      .transform((val) => val === "true")
      .default("true"),
    WEBHOOK_VERIFY_TOKEN: z.string().optional().default(""),
    WHATSAPP_API_URL: z.string().optional().default(""),
    WHATSAPP_ACCESS_TOKEN: z.string().optional().default(""),
    DATABASE_URL: z.string().min(1, "DATABASE_URL é obrigatória"),
    REDIS_URL: z.string().default("redis://127.0.0.1:6381"),
    DEBOUNCE_MS: z.coerce.number().int().min(500).max(15000).default(2500),
    DEDUP_TTL_SECONDS: z.coerce.number().int().min(60).default(86400),
    ADMIN_API_KEY: z.string().min(8, "ADMIN_API_KEY deve ter ao menos 8 caracteres").optional().default(""),
  })
  .superRefine((data, ctx) => {
    if (!data.DRY_RUN && !data.GEMINI_API_KEY.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["GEMINI_API_KEY"],
        message: "GEMINI_API_KEY é obrigatória quando DRY_RUN=false",
      });
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Erro na validação das variáveis de ambiente:");
  console.error(parsed.error.format());
  process.exit(1);
}

export const env = {
  nodeEnv: parsed.data.NODE_ENV,
  port: parsed.data.PORT,
  geminiApiKey: parsed.data.GEMINI_API_KEY,
  geminiModel: parsed.data.GEMINI_MODEL,
  dryRun: parsed.data.DRY_RUN,
  webhookVerifyToken: parsed.data.WEBHOOK_VERIFY_TOKEN,
  whatsappApiUrl: parsed.data.WHATSAPP_API_URL,
  whatsappAccessToken: parsed.data.WHATSAPP_ACCESS_TOKEN,
  databaseUrl: parsed.data.DATABASE_URL,
  redisUrl: parsed.data.REDIS_URL,
  debounceMs: parsed.data.DEBOUNCE_MS,
  dedupTtlSeconds: parsed.data.DEDUP_TTL_SECONDS,
  adminApiKey: parsed.data.ADMIN_API_KEY,
};