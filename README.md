# Atendente-IA

Backend assíncrono para atendimento automatizado via mensagens e webhooks, construído em **Node.js**, **Express**, **PostgreSQL (Prisma 7)**, **Redis (BullMQ)** e **Google Gemini (`@google/genai`)**.

---

## Diagrama de Rotas e Fluxo

```mermaid
sequenceDiagram
    autonumber
    actor Cliente as Cliente / WhatsApp
    participant API as Express API (Zod + Auth)
    participant Redis as Redis + BullMQ
    participant PG as PostgreSQL (Prisma 7)
    participant Worker as BullMQ Worker
    participant Gemini as Google Gemini + Tools
    actor Admin as Operador (/admin/*)

    Note over API: GET /health -> 200 OK (status e uptime)
    Cliente->>API: GET /webhook/whatsapp (hub.verify_token)
    API-->>Cliente: 200 OK (hub.challenge)

    Cliente->>API: POST /webhook/whatsapp (messageId, from, text)
    API->>Redis: Verifica idempotência por messageId
    alt Mensagem duplicada
        API-->>Cliente: 200 OK { duplicate: true }
    else Nova mensagem
        API->>PG: Salva mensagem recebida
        API->>PG: Consulta estado de handover do telefone
        alt Handover ativo
            API-->>Cliente: 200 OK { queued: false, reason: "handover_active" }
        else Atendimento automático ativo
            API->>Redis: Agenda/atualiza job com delay (debounce)
            API-->>Cliente: 200 OK { queued: true }
            Redis-->>Worker: Dispara job após janela de debounce
            Worker->>PG: Busca histórico e itens ativos da KnowledgeBase (RAG)
            Worker->>Gemini: Envia contexto, histórico e tools (getOrderStatus)
            Gemini-->>Worker: Retorna resposta final
            Worker->>Cliente: Envia resposta (com retry e suporte a DRY_RUN)
            Worker->>PG: Registra resposta enviada
        end
    end

    Admin->>API: GET / POST /admin/knowledge (header: x-admin-key)
    API->>PG: Lê ou cadastra regras de FAQ/RAG
    API-->>Admin: 200 / 201 OK

    Admin->>API: POST /admin/handover (header: x-admin-key)
    API->>PG: Atualiza flag de handover do cliente
    API-->>Admin: 200 OK
```

---

## Arquitetura e Decisões Técnicas

* **Resposta rápida no webhook + fila assíncrona (`BullMQ`):** O endpoint `POST /webhook/whatsapp` valida a carga útil com `Zod`, aplica deduplicação por `messageId` no Redis, persiste a mensagem no PostgreSQL e devolve `200 OK` imediatamente sem bloquear o provedor externo.
* **Debounce por cliente:** Agrupa mensagens enviadas em sequência rápida pelo mesmo número antes de acionar a IA, evitando múltiplas respostas fragmentadas.
* **Contexto de negócio (`RAG` + `Function Calling`):** Consulta itens ativos da `KnowledgeBase` no PostgreSQL para reduzir alucinações e expõe ferramentas (`getOrderStatus`) para consulta de dados estruturados.
* **Handoff humano:** Permite pausar o atendimento automático por número (`handover: true`) quando um operador humano assume a conversa.
* **Segurança nas rotas administrativas:** Endpoints `/admin/*` protegidos pelo header `x-admin-key` validado via comparação em tempo constante (`crypto.timingSafeEqual`).
* **Graceful Shutdown:** Encerra o servidor HTTP, o `Worker` do BullMQ, a conexão Redis e o Prisma Client de forma ordenada em sinais `SIGINT` e `SIGTERM`.
* **Modo `DRY_RUN`:** Simula chamadas externas de IA e envio de mensagens quando `DRY_RUN=true`, permitindo testes locais sem consumo de cota.

---

## Pré-requisitos

* Node.js 20+
* Docker e Docker Compose

---

## Como executar localmente

1. Instale as dependências:
   ```bash
   npm install
   ```

2. Configure as variáveis de ambiente:
   ```bash
   cp .env.example .env
   ```

3. Suba o PostgreSQL e o Redis via Docker:
   ```bash
   docker compose up -d
   ```

4. Gere o Prisma Client e aplique as migrações:
   ```bash
   npx prisma generate
   npx prisma migrate dev
   ```

5. Inicie o servidor em modo desenvolvimento:
   ```bash
   npm run dev
   ```

---

## Endpoints da API

| Método | Rota | Autenticação | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Pública | Status da aplicação e uptime |
| `GET` | `/webhook/whatsapp` | `WEBHOOK_VERIFY_TOKEN` | Verificação inicial do webhook |
| `POST` | `/webhook/whatsapp` | Pública | Recebe mensagens e enfileira com debounce |
| `GET` | `/admin/knowledge` | Header `x-admin-key` | Lista itens da base de conhecimento |
| `POST` | `/admin/knowledge` | Header `x-admin-key` | Cadastra novo item na base de conhecimento |
| `POST` | `/admin/handover` | Header `x-admin-key` | Ativa ou desativa atendimento humano por telefone |

---

## Testes Automatizados

```bash
npm test
```

---

## Licença

Este projeto está licenciado sob a licença MIT — veja o arquivo [LICENSE](LICENSE) para mais detalhes.