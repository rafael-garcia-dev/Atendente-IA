# Atendente-IA

Backend assíncrono para atendimento automatizado via mensagens e webhooks, construído em **Node.js**, **Express**, **PostgreSQL (Prisma)**, **Redis (BullMQ)** e **Google Gemini (`@google/genai`)**.

## Arquitetura e Decisões Técnicas

* **Resposta rápida no webhook + fila assíncrona (`BullMQ`):** O endpoint `POST /webhook/whatsapp` valida a carga útil com `Zod`, aplica deduplicação por `messageId` no Redis, persiste a mensagem no PostgreSQL e devolve `200 OK` sem bloquear o provedor externo.
* **Debounce por cliente:** Agrupa mensagens enviadas em sequência rápida pelo mesmo número antes de acionar a IA, evitando múltiplas respostas fragmentadas.
* **Contexto de negócio (`RAG` simples + `Function Calling`):** Consulta itens ativos da `KnowledgeBase` no PostgreSQL para reduzir alucinações e expõe ferramentas (`getOrderStatus`) para consulta de dados estruturados.
* **Handoff humano:** Permite pausar o atendimento automático por número (`handover: true`) quando um operador humano assume a conversa.
* **Graceful Shutdown:** Encerra o servidor HTTP, o `Worker` do BullMQ, a conexão Redis e o Prisma Client de forma ordenada em sinais `SIGINT` e `SIGTERM`.
* **Modo `DRY_RUN`:** Simula chamadas externas de IA e envio de mensagens quando `DRY_RUN=true`, permitindo testes locais sem consumo de cota.

## Pré-requisitos

* Node.js 20+
* Docker e Docker Compose

## Como executar localmente

1. Instale as dependências:
   ```bash
   npm install