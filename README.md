Atendente-IA/
├── prisma/
│   └── schema.prisma               # Tabelas: Customers, Messages, KnowledgeBase
├── src/
│   ├── config/
│   │   ├── env.js                  # Validação estrita com Zod
│   │   ├── database.js             # Conexão Prisma (PostgreSQL)
│   │   └── redis.js                # Conexão Redis (Cache, Debounce e Filas)
│   ├── controllers/
│   │   ├── webhookController.js    # Valida assinatura e enfileira evento (200 OK imediato)
│   │   └── adminController.js      # Rotas para cadastrar FAQ/produtos e assumir chat
│   ├── middlewares/
│   │   ├── verifySignature.js      # Segurança: valida HMAC SHA-256 do provedor
│   │   ├── rateLimiter.js          # Proteção contra spam/flood por número
│   │   └── errorHandler.js         # Tratamento centralizado com logs estruturados
│   ├── queues/
│   │   ├── messageQueue.js         # Produtor BullMQ com debounce e idempotência
│   │   └── messageWorker.js        # Consumidor que processa IA e envia resposta
│   ├── services/
│   │   ├── aiService.js            # Gemini com Function Calling (agendar, consultar pedido)
│   │   ├── ragService.js           # Busca contexto real da empresa antes de responder
│   │   └── whatsappService.js      # Envio de mensagens com retry automático (backoff)
│   ├── utils/
│   │   └── logger.js               # Logs JSON profissionais com Pino
│   ├── routes/
│   │   └── index.js                # Agrupador de rotas (/health, /webhook, /admin)
│   ├── app.js                      # Configuração do Express (testável sem subir porta)
│   └── server.js                   # Ponto de entrada + Graceful Shutdown
├── tests/
│   ├── integration/
│   │   └── webhook.test.js         # Testes de fluxo completo da API com Vitest/Supertest
│   └── unit/
│       └── aiService.test.js       # Testes unitários das regras de negócio e fallback
├── docker-compose.yml              # Sobe API + PostgreSQL + Redis com 1 comando
├── Dockerfile                      # Imagem otimizada para produção
├── .env.example
├── .gitignore
├── package.json
└── README.md                       # Com diagrama de fluxo e decisões técnicas