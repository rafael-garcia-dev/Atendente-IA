import { GoogleGenAI, Type } from "@google/genai";
import { env } from "../config/env.js";
import { retrieveCompanyContext } from "./ragService.js";
import { logger } from "../utils/logger.js";

const ai = env.geminiApiKey ? new GoogleGenAI({ apiKey: env.geminiApiKey }) : null;

// Simulação local de ferramenta de negócio para Function Calling
const MOCK_ORDERS = {
  "1001": { status: "Em preparação", previsão: "Hoje até 17:30" },
  "1002": { status: "Saiu para entrega", previsão: "Chega em ~35 minutos" },
};

function getOrderStatusTool({ orderId }) {
  const order = MOCK_ORDERS[String(orderId)];
  if (!order) {
    return { found: false, message: `Pedido #${orderId} não encontrado.` };
  }
  return { found: true, orderId: String(orderId), ...order };
}

const orderStatusDeclaration = {
  name: "getOrderStatus",
  description: "Consulta o status atual e a previsão de entrega de um pedido pelo número.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      orderId: {
        type: Type.STRING,
        description: "Número do pedido informado pelo cliente, ex: 1001",
      },
    },
    required: ["orderId"],
  },
};

export async function generateAssistantReply({ phone, message, history = [] }) {
  const context = await retrieveCompanyContext(message);

  if (env.dryRun) {
    const orderMatch = message.match(/\b(100\d)\b/);
    if (orderMatch) {
      const toolResult = getOrderStatusTool({ orderId: orderMatch[1] });
      return toolResult.found
        ? `[DRY_RUN] Pedido #${toolResult.orderId}: ${toolResult.status} (${toolResult.previsão}).`
        : `[DRY_RUN] ${toolResult.message}`;
    }

    return `[DRY_RUN] Recebi sua mensagem (${phone}): "${message}". Posso ajudar com horários, pagamentos ou status de pedido.`;
  }

  const systemInstruction = [
    "Você é um atendente virtual objetivo, cordial e direto em português.",
    "Use apenas as informações da base de conhecimento abaixo quando responder sobre regras da empresa.",
    "Se o cliente perguntar sobre o status de um pedido com número, use a ferramenta getOrderStatus.",
    "Se não souber responder com segurança, informe que irá encaminhar para um atendente humano.",
    "",
    "Base de conhecimento:",
    context,
  ].join("\n");

  const contents = [
    ...history.map((item) => ({
      role: item.role,
      parts: [{ text: item.text }],
    })),
    {
      role: "user",
      parts: [{ text: message }],
    },
  ];

  let response = await ai.models.generateContent({
    model: env.geminiModel,
    contents,
    config: {
      systemInstruction,
      tools: [{ functionDeclarations: [orderStatusDeclaration] }],
    },
  });

  if (response.functionCalls && response.functionCalls.length > 0) {
    const call = response.functionCalls[0];
    logger.info({ phone, tool: call.name, args: call.args }, "IA solicitou execução de ferramenta");

    const toolOutput =
      call.name === "getOrderStatus"
        ? getOrderStatusTool(call.args || {})
        : { error: "Ferramenta desconhecida" };

    response = await ai.models.generateContent({
      model: env.geminiModel,
      contents: [
        ...contents,
        { role: "model", parts: [{ functionCall: call }] },
        {
          role: "user",
          parts: [
            {
              functionResponse: {
                name: call.name,
                response: { result: toolOutput },
              },
            },
          ],
        },
      ],
      config: {
        systemInstruction,
        tools: [{ functionDeclarations: [orderStatusDeclaration] }],
      },
    });
  }

  return response.text || "Não consegui gerar uma resposta no momento. Tente novamente.";
}