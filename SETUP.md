# Finanly: como rodar

Requisitos: Node 20+, PostgreSQL, Git.

## Primeira vez
1. Crie o banco `finanly` no PostgreSQL (pgAdmin).
2. Backend:
   ```
   cd backend
   copy .env.example .env     (preencha DATABASE_URL, JWT_SECRET e, se quiser IA, OPENAI_API_KEY)
   npm install
   npx prisma migrate dev
   npm run dev
   ```
3. Frontend (outro terminal):
   ```
   cd frontend
   npm install
   npm run dev
   ```
4. Abra http://localhost:5173

Gerar JWT_SECRET: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

## Depois de atualizar o código
`npm install` nas duas pastas; se o schema mudou, `npx prisma migrate dev` e `npx prisma generate`. Se o Prisma oferecer reset do banco, responda não.

## Comandos úteis (backend)
- `npm test`: testes do parser
- `npm run build`: confere TypeScript
- `npm run inspect -- extrato.pdf --mask`: mostra o texto lido do PDF sem dados pessoais
- `npx prisma studio`: ver o banco no navegador

## Privacidade
Nunca faça commit de `.env` nem de PDFs de extrato. O `.gitignore` já bloqueia os dois.
