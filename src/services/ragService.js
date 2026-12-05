const KNOWLEDGE_ITEMS = [
  {
    id: "horario",
    keywords: ["horario", "horário", "abre", "fecha", "funcionamento", "atendimento"],
    content: "Atendimento de segunda a sexta, das 09:00 às 18:00, e sábados das 09:00 às 13:00.",
  },
  {
    id: "pagamento",
    keywords: ["pagamento", "pix", "cartao", "cartão", "parcela", "boleto"],
    content: "Aceitamos Pix com 5% de desconto, cartão de crédito em até 6x sem juros e boleto bancário.",
  },
  {
    id: "entrega",
    keywords: ["entrega", "frete", "prazo", "envio", "retirada"],
    content: "Prazo de entrega de 1 a 3 dias úteis para região local; retirada no balcão disponível sem custo.",
  },
];

export async function retrieveCompanyContext(query) {
  const normalized = query.toLowerCase();

  const matches = KNOWLEDGE_ITEMS.filter((item) =>
    item.keywords.some((kw) => normalized.includes(kw))
  );

  if (matches.length === 0) {
    return KNOWLEDGE_ITEMS.map((item) => `- ${item.content}`).join("\n");
  }

  return matches.map((item) => `- ${item.content}`).join("\n");
}