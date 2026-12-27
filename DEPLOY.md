# Deploy do Finanly

Frontend na Vercel, backend no Render, banco no Neon. Tudo tem plano gratuito.

## Antes de começar
- O projeto precisa estar no GitHub, com o `.gitignore` já commitado (nada de `.env` nem PDFs).
- **Faça commit da pasta `backend/prisma/migrations`.** O servidor aplica as migrations de lá ao iniciar.

## 1. Banco (Neon)
1. Crie conta em neon.tech e um projeto (região mais próxima de você).
2. Copie a connection string **direta** (sem "pooled"). Ela termina com `?sslmode=require`.

## 2. Backend (Render)
1. Em render.com: **New > Blueprint**, escolha o repositório. Ele lê o `render.yaml`.
2. Preencha as variáveis pedidas:
   - `DATABASE_URL`: a string do Neon.
   - `CORS_ORIGIN`: ainda não sabemos, ponha `https://temporario.exemplo` e troque no passo 4.
   - `OPENAI_API_KEY`: opcional.
   - `GEMINI_API_KEY`: opcional. Ativa a sugestão de entrada ou saída com IA nas linhas ambíguas da importação. Sem a chave, a importação usa só as regras locais.
3. `JWT_SECRET` o Render gera sozinho.
4. Quando o deploy terminar, abra `https://SEU-SERVICO.onrender.com/health`. Deve mostrar `{"ok":true}`.

## 3. Frontend (Vercel)
1. Em vercel.com: **Add New > Project**, escolha o repositório.
2. **Root Directory:** `frontend`. Framework: Vite (detectado).
3. Em Environment Variables: `VITE_API_URL` = `https://SEU-SERVICO.onrender.com` (sem barra no final).
4. Deploy. Anote a URL final (ex.: `https://finanly.vercel.app`).

## 4. Fechar o ciclo
No Render, troque `CORS_ORIGIN` pela URL exata da Vercel (várias separadas por vírgula) e salve. O serviço reinicia.

## 5. Testar
Abra a URL da Vercel, crie uma conta, importe um extrato, revise e confirme.

## Avisos
- No plano gratuito do Render o servidor "dorme" após alguns minutos parado: a primeira requisição pode levar cerca de um minuto.
- Se `npx prisma migrate deploy` falhar no log do Render, falta a pasta `migrations` no GitHub.
- Se a chave da OpenAI vazar, revogue e crie outra no painel deles.
- Backups: confira as opções de restauração do plano do Neon antes de guardar dados importantes.
