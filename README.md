# Finanly — backend (etapa 1)
Requisitos: Node 20+, PostgreSQL.
1. `cd backend && cp .env.example .env` e preencha DATABASE_URL e JWT_SECRET
2. `npm install && npx prisma migrate dev --name init && npm run dev`
Rotas: POST /auth/register|login; (Bearer) POST /api/statements (multipart `files`), GET/DELETE /api/statements, GET/PATCH /api/transactions, GET /api/summary.
Novos bancos: implemente `BankParser` em src/pdf/parser.ts. Open Finance: gravar em Transaction com source=OPEN_FINANCE.

## Frontend
`cd frontend && npm install && npm run dev` (abre em :5173; o Vite faz proxy para o backend em :3333).

## IA (OpenAI)
Defina `OPENAI_API_KEY` (e opcionalmente `OPENAI_MODEL`) em `backend/.env`. A chave fica só no servidor. Rotas: POST /api/ai/analysis e POST /api/ai/chat.
