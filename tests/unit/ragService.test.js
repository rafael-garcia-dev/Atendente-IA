import { describe, it, expect, vi, beforeEach } from "vitest";
import { prisma } from "../../src/config/database.js";
import { retrieveCompanyContext } from "../../src/services/ragService.js";

vi.mock("../../src/config/database.js", () => ({
  prisma: {
    knowledgeBase: {
      findMany: vi.fn(),
    },
  },
}));

describe("retrieveCompanyContext", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("retorna itens cadastrados no banco que correspondem à consulta", async () => {
    prisma.knowledgeBase.findMany.mockResolvedValue([
      {
        title: "Política de troca",
        keywords: ["troca", "devolução"],
        content: "Trocas em até 7 dias corridos com embalagem original.",
      },
      {
        title: "Horário",
        keywords: ["horario"],
        content: "Seg a sex das 09h às 18h.",
      },
    ]);

    const context = await retrieveCompanyContext("Como funciona a troca de produto?");
    expect(context).toContain("Política de troca");
    expect(context).toContain("7 dias corridos");
    expect(context).not.toContain("Política de horário");
  });

  it("usa base padrão quando o banco ainda não tem itens ativos", async () => {
    prisma.knowledgeBase.findMany.mockResolvedValue([]);

    const context = await retrieveCompanyContext("Qual o horário?");
    expect(context).toContain("09:00 às 18:00");
  });
});