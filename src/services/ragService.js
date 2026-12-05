import { prisma } from "../config/database.js";

const DEFAULT_KNOWLEDGE = [
  {
    title: "Horário de atendimento",
    keywords: ["horario", "horário", "abre", "fecha", "funcionamento", "atendimento"],
    content: "Atendimento de segunda a sexta, das 09:00 às 18:00, e sábados das 09:00 às 13:00.",
  },
  {
    title: "Formas de pagamento",
    keywords: ["pagamento", "pix", "cartao", "cartão", "parcela", "boleto"],
    content: "Aceitamos Pix com 5% de desconto, cartão de crédito em até 6x sem juros e boleto bancário.",
  },
  {
    title: "Entrega e retirada",
    keywords: ["entrega", "frete", "prazo", "envio", "retirada"],
    content: "Prazo de entrega de 1 a 3 dias úteis para região local; retirada no balcão disponível sem custo.",
  },
];

export async function retrieveCompanyContext(query) {
  const normalized = query.toLowerCase();

  const dbItems = await prisma.knowledgeBase.findMany({
    where: { active: true },
  });

  const sourceItems = dbItems.length > 0 ? dbItems : DEFAULT_KNOWLEDGE;

  const matches = sourceItems.filter((item) => {
    const inKeywords = Array.isArray(item.keywords) &&
      item.keywords.some((kw) => normalized.includes(String(kw).toLowerCase()));
    const inContent = String(item.content || "").toLowerCase().includes(normalized);
    return inKeywords || inContent;
  });

  const selected = matches.length > 0 ? matches : sourceItems;
  return selected.map((item) => `- [${item.title}] ${item.content}`).join("\n");
}