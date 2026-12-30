<div align="center">

<img src="assets/banner.svg" alt="Finanly" width="100%"/>

[![CI](https://github.com/G-Leao/Finan.ly/actions/workflows/ci.yml/badge.svg)](https://github.com/G-Leao/Finan.ly/actions/workflows/ci.yml)
![Versão](https://img.shields.io/badge/vers%C3%A3o-1.0.0-0b1f4a)
![React](https://img.shields.io/badge/React-18-0b1f4a?logo=react&logoColor=22d3ee)
![TypeScript](https://img.shields.io/badge/TypeScript-5-0b1f4a?logo=typescript&logoColor=3b82f6)
![Node](https://img.shields.io/badge/Node.js-20-0b1f4a?logo=nodedotjs&logoColor=22d3ee)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-0b1f4a?logo=postgresql&logoColor=3b82f6)
![Prisma](https://img.shields.io/badge/Prisma-5-0b1f4a?logo=prisma&logoColor=22d3ee)
![Tailwind](https://img.shields.io/badge/Tailwind-3-0b1f4a?logo=tailwindcss&logoColor=22d3ee)
![PWA](https://img.shields.io/badge/PWA-instalável-0b1f4a)

**Importe seus extratos em PDF, entenda para onde o dinheiro vai e decida melhor.**

### [Acessar o Finanly →](https://finan-ly.vercel.app)

[Funcionalidades](#funcionalidades) · [Como rodar](#como-rodar) · [Arquitetura](#arquitetura) · [API](#api) · [Privacidade e termos](#privacidade-e-termos) · [Roadmap](#roadmap)

</div>

---

## O que é

Extrato em PDF é difícil de analisar: são páginas de lançamentos sem categoria nem resumo. O **Finanly** é um assistente financeiro pessoal full-stack que transforma esse arquivo em um retrato claro do seu mês.

Você envia um ou vários extratos bancários em PDF e ele lê cada movimentação, separa **entradas, saídas, transferências e estornos**, sugere categorias, classifica as despesas como **essenciais ou não essenciais** e mostra tudo em um painel, com metas, comparação entre períodos e, opcionalmente, análise e chat com IA que respondem a partir dos seus números reais.

"Não essencial" não é julgamento de lazer: é só uma forma de enxergar as próprias escolhas.

> **Status honesto:** em desenvolvimento ativo. Importe o extrato em PDF do seu banco e confira a leitura na tela de revisão. Há um leitor dedicado ao Nubank e um leitor genérico para outros bancos. O PDF precisa ter **texto selecionável**: imagens digitalizadas não são lidas. A IA é opcional e só funciona com `GEMINI_API_KEY` ou `OPENAI_API_KEY` configurada no servidor, com Gemini primeiro e OpenAI como reserva.

## Funcionalidades

### Importação e revisão
- **Vários PDFs de uma vez** (até 36 arquivos, 15 MB cada, só `application/pdf`), lidos em memória, o arquivo não é guardado.
- **Parser dedicado ao Nubank** e **leitor genérico** para outros bancos, que decide a direção (entrada/saída) por saldo, colunas, marcação C/D, sinal, palavra-chave e seção do PDF, nessa ordem.
- **Estorno de compra** volta como estorno e abate a despesa. **Estorno de venda** desfaz um recebimento, então entra como saída. Os dois ganham a categoria Estornos e continuam conferíveis na revisão.
- Quando não dá para saber a direção, a linha fica como **"Conferir"** em vez de virar chute; valores a partir de R$ 20 pedem confirmação de entrada ou saída na revisão.
- **Bloqueio de duplicados:** hash do arquivo por usuário e impressão digital por transação evitam importar o mesmo extrato/lançamento duas vezes.
- **Tela de revisão antes de contabilizar**, com classificação em lote, preenchimento automático das despesas pequenas ainda sem classificação e confirmação em transação atômica.
- **Atualizar extrato sem reimportar tudo:** importou o mês ainda aberto e depois pegou o PDF do mês fechado? O botão **Atualizar** compara o PDF novo com o extrato já importado e mostra só a diferença em uma prévia, sem gravar nada: linhas novas entram, linhas corrigidas são atualizadas preservando categoria, classificação e edições já feitas, linhas que sumiram do mês saem e o resto fica como está. Confirmar aplica a diferença em uma transação. Linha de outro mês nunca sai por essa atualização, direção corrigida por você não é sobrescrita e o PDF continua só em memória.
- **Exclusão de extrato** (remove também as movimentações dele, em cascata).

### Organização
- **Categorias e essencial × não essencial** sugeridos automaticamente por regras, editáveis a qualquer momento, com opção de aplicar a todas as despesas iguais.
- **Aprende com você:** cada correção vira uma regra do usuário; há uma página de **Regras** para criar e apagar regras ("sempre classificar X como Y").
- **Movimentações:** listagem com filtros e busca, edição, **cadastro manual** de movimentação e **exportação em CSV** (separador `;` e vírgula decimal, para abrir direto no Excel brasileiro, com proteção contra injeção de fórmula).

### Painel, metas e comparação
- **Visão geral:** saldo, receitas, despesas, economia, evolução mensal, categorias, maiores gastos, recorrentes e comparativo essencial × não essencial, com filtro de período.
- **Metas** de economia e limites por categoria, com progresso calculado a partir das movimentações reais.
- **Comparar** períodos lado a lado.

### IA (opcional)
- **Análise** e **chat financeiro** com Gemini primeiro (`gemini-3.5-flash-lite` por padrão) e OpenAI como reserva (`gpt-4o-mini`): conforme o recurso, a IA recebe descrições curtas, totais, categorias, maiores despesas com data e valor, recorrentes, até 200 lançamentos resumidos, a pergunta e o histórico recente do chat. Ela pode errar na interpretação, então a tela pede conferência e ela não altera os valores guardados. A análise avalia **cada entrada e saída** com os padrões que o app já calcula (recorrência, essencialidade, categoria e peso nas entradas), fecha com uma **avaliação geral** do conjunto e completa com avaliação padrão qualquer lançamento que o modelo omitir. A resposta é normalizada no servidor e na tela, então um formato inesperado do modelo não quebra a página.
- **Classificação por IA** das movimentações pendentes.
- Sem `GEMINI_API_KEY` e sem `OPENAI_API_KEY`, os endpoints de IA respondem erro 503 com a explicação na tela e o restante do app funciona normalmente.

### Conta, privacidade e PWA
- Cadastro com **nome de usuário único** e login pelo nome de usuário ou pelo e-mail, sempre com a senha. O nome é único sem diferenciar maiúsculas de minúsculas, garantido por índice único no banco sobre a versão em minúsculas: se uma conta é Gustavo, ninguém mais registra gustavo nem GUSTAVO. Contas antigas continuam entrando pelo e-mail, herdam o nome simples que já usavam no aplicativo quando ele é único e, nos demais casos, escolhem o nome uma única vez em **Privacidade**.
- Cadastro e login com **JWT** (HS256, expira em 12h), senha com **bcrypt** (custo 12), validação com **Zod**, **Helmet**, CORS restrito e limite de tentativas (login e IA).
- **Isolamento por usuário:** cada conta só enxerga os próprios dados.
- **Privacidade e termos:** página pública de [Privacidade](https://finan-ly.vercel.app/privacidade) e [Termos de Uso](https://finan-ly.vercel.app/termos) acessível antes do login, aceite obrigatório com data e versão no cadastro, conta antiga podendo aceitar a versão atual em **Privacidade**, exportação completa em JSON incluindo o registro de aceite, CSV de movimentações e exclusão total da conta em cascata no banco.
- **PWA instalável** (manifest + service worker em produção) para a tela inicial do celular ou do computador; navegação adaptada ao celular, com menu inferior.

## Como funciona

```mermaid
flowchart LR
    A[PDF do extrato] --> B[Leitura e parser<br/>por seção do PDF]
    B --> C{Conferência<br/>dos totais}
    C --> D[Tela de revisão<br/>entrada, saída, essencial]
    D --> E[Confirmar<br/>transação atômica]
    E --> F[Painel]
    E --> G[Análise com IA]
    E --> H[Chat financeiro]
    D -. aprende .-> I[(Regras do usuário)]
    I -. sugere .-> B
```

## Stack

| Camada | Tecnologias |
|---|---|
| Frontend | React 18, TypeScript 5, Vite 5, Tailwind CSS 3, Recharts, Lucide |
| Backend | Node.js 20, Express 4, TypeScript 5, Zod, Multer, pdf-parse, Helmet, express-rate-limit, bcryptjs, jsonwebtoken |
| Banco | PostgreSQL via Prisma 5 (schema + migrations) |
| IA (opcional) | Gemini primeiro e OpenAI como reserva, com os recortes descritos na política de privacidade |
| Testes/CI | Vitest (parser e categorização); GitHub Actions (lint, build e testes do backend; lint, build e ponta a ponta do frontend) |
| Deploy | Frontend na Vercel, backend no Render (`render.yaml`), banco no Neon, ver [`DEPLOY.md`](DEPLOY.md) |

## Arquitetura

```mermaid
flowchart TB
    subgraph Cliente
      W[React + Vite + Tailwind<br/>PWA]
    end
    subgraph Servidor
      API[Express + TypeScript<br/>JWT, limites, validação Zod]
      P[Parsers de PDF<br/>Nubank + genérico]
      AI[Serviço de IA<br/>recortes descritos na política]
    end
    DB[(PostgreSQL<br/>via Prisma)]
    O[Gemini e OpenAI]
    W -->|REST + JWT| API
    API --> P
    API --> DB
    API --> AI
    AI -->|recortes descritos na política| O
```

**Parsers:** o do Nubank é dedicado; o genérico é o último recurso. Para um novo parser, implemente `BankParser` em `backend/src/pdf` e registre em `PARSERS`, antes do genérico. Os dados já são gravados em um formato padronizado de transação (origem `PDF`, `MANUAL` ou `OPEN_FINANCE` no schema), pensado para receber outras fontes no futuro.

### Estrutura de pastas

```
.
├── assets/banner.svg
├── backend/
│   ├── prisma/            schema.prisma e migrations
│   └── src/
│       ├── pdf/           parsers (nubank, generic), testes e fixtures
│       ├── index.ts       app Express, CORS, limites, /health
│       ├── auth.ts        cadastro/login com JWT
│       ├── routes.ts      extratos, revisão, movimentações, resumo, CSV
│       ├── ai.ts          análise, chat e classificação por IA
│       ├── aiRoutes.ts    rotas /api/ai
│       ├── categorize.ts  sugestão de categoria e essencialidade
│       ├── rules.ts       regras do usuário
│       ├── goals.ts       metas, comparação e insights
│       ├── account.ts     conta, aceite, exportar e excluir dados
│       ├── legal.ts       versão e validação do aceite de privacidade e termos
│       └── inspect.ts     CLI para inspecionar a leitura de um PDF
├── frontend/
│   ├── public/            manifest, service worker e ícones (PWA)
│   └── src/
│       ├── pages/         Login, Dashboard, Statements, Review,
│       │                  Transactions, Analysis, Chat, Goals,
│       │                  Compare, Rules, Privacy, Legal
│       ├── components/    componentes de UI compartilhados
│       └── api.ts         cliente da API (token + VITE_API_URL)
├── .github/workflows/ci.yml
├── render.yaml            backend no Render
└── SETUP.md · DEPLOY.md
```

### Modelo de dados

`User` 1, N `Statement`, `Transaction`, `Goal` e `Preference` (regra); `Statement` 1, N `Transaction`. Valores monetários são guardados em centavos (`amountCents`). Tipos: `INCOME`, `EXPENSE`, `TRANSFER`, `REFUND`; essencialidade: `ESSENTIAL` / `NON_ESSENTIAL`; metas: `SAVINGS` / `CATEGORY_LIMIT`.

## API

Autenticação por `Authorization: Bearer <JWT>` em tudo que está sob `/api`.

| Método e rota | O que faz |
|---|---|
| `GET /health` | Saúde do serviço |
| `POST /auth/register` · `POST /auth/login` | Cadastro e login |
| `POST /api/statements` | Upload de PDFs (campo `files`) |
| `GET /api/statements` · `DELETE /api/statements/:id` | Listar / excluir extratos |
| `GET /api/statements/:id/review` | Dados da tela de revisão |
| `POST /api/statements/:id/update/preview` | Prévia da atualização do extrato com um PDF novo (campo `file`), sem gravar nada |
| `POST /api/statements/:id/update/apply` | Aplica só a diferença do PDF novo (campo `file`) em uma transação |
| `POST /api/statements/:id/auto-fill` | Classifica despesas pequenas pendentes |
| `POST /api/statements/:id/confirm` | Confirma a revisão |
| `GET /api/transactions` · `POST /api/transactions` | Listar (com filtros) / cadastrar manual |
| `PATCH /api/transactions/:id` · `POST /api/transactions/bulk` | Editar uma / várias |
| `GET /api/transactions/export` | Exporta CSV com os mesmos filtros |
| `GET /api/summary` | Resumo do painel |
| `GET/POST/DELETE /api/goals` · `GET /api/compare` · `GET /api/insights` | Metas, comparação, maiores gastos e recorrentes |
| `GET/POST/DELETE /api/rules` | Regras do usuário |
| `POST /api/ai/analysis` · `POST /api/ai/chat` · `POST /api/ai/categorize` | IA (requer `GEMINI_API_KEY` ou `OPENAI_API_KEY`) |
| `GET /api/me` · `POST /api/me/username` | Dados da conta / definir o nome de usuário uma única vez |
| `POST /api/me/legal-acceptance` | Registrar aceite da versão atual de privacidade e termos |
| `GET /api/me/export` · `DELETE /api/me` | Exportar dados com o registro de aceite / excluir conta |

## Como rodar

Requisitos: **Node 20+**, **PostgreSQL** e **Git**. Passo a passo detalhado em [`SETUP.md`](SETUP.md); deploy em [`DEPLOY.md`](DEPLOY.md).

```bash
git clone https://github.com/G-Leao/Finan.ly.git finanly && cd finanly

# backend (terminal 1): http://localhost:3333
cd backend
cp .env.example .env        # preencha DATABASE_URL e JWT_SECRET
npm install
npx prisma migrate deploy   # aplica as migrations versionadas
npm run dev

# frontend (terminal 2): http://localhost:5173
cd frontend
npm install
npm run dev
```

No desenvolvimento, o Vite faz proxy de `/api` e `/auth` para `localhost:3333`, então não é preciso configurar a URL da API no frontend.

### Variáveis de ambiente

Backend (`backend/.env`, a partir de `backend/.env.example`):

| Variável | Para quê |
|---|---|
| `DATABASE_URL` | Conexão com o PostgreSQL |
| `JWT_SECRET` | Segredo do login (use 32+ caracteres) |
| `CORS_ORIGIN` | Endereço(s) do frontend permitidos (separados por vírgula) |
| `PORT` | Porta da API (padrão `3333`) |
| `OPENAI_API_KEY` | Opcional: reserva da IA quando o Gemini não está configurado ou falha de forma transitória |
| `OPENAI_MODEL` | Opcional: modelo usado (padrão `gpt-4o-mini`) |
| `GEMINI_API_KEY` | Opcional: provedor principal da IA, incluindo direção nas linhas ambíguas, análise, chat e classificação. Sem nenhuma chave de IA, valem as regras locais e a revisão manual |
| `GEMINI_MODEL` | Opcional: modelo usado na direção com IA (padrão `gemini-3.5-flash-lite`) |
| `TRUST_PROXY` | `1` quando o backend roda atrás de proxy (ex.: Render) |

Frontend (só em produção, ex.: Vercel):

| Variável | Para quê |
|---|---|
| `VITE_API_URL` | URL pública do backend, sem barra no final |

O `.env` nunca vai para o Git.

### Scripts

| Onde | Comando | O que faz |
|---|---|---|
| backend | `npm run dev` | API com recarregamento (`tsx watch`) |
| backend | `npm run build` / `npm start` | Compila o TypeScript / roda o build |
| backend | `npm test` | Testes (Vitest) do parser e da categorização |
| backend e frontend | `npm run lint` | ESLint com regras de TypeScript |
| backend | `npm run migrate` | `prisma migrate dev` (desenvolvimento) |
| backend | `npm run inspect -- extrato.pdf --parse` | Mostra como cada linha do PDF foi lida, já mascarada (`--mask` mostra o texto mascarado) |
| frontend | `npm run dev` | Vite em `http://localhost:5173` |
| frontend | `npm run build` | Checagem de tipos + build de produção |
| backend | `DEMO_ENABLED=1` no `.env` | Liga o botão Ver demonstração: conta demo isolada, só com dados fictícios recriados a cada acesso e teto menor de IA |
| frontend | `npm run test:e2e` | Teste de ponta a ponta (Playwright): entrar, importar extrato fictício e ver o painel, com a API simulada e dados fictícios. Antes da primeira vez, rode `npx playwright install chromium` |

## Privacidade e termos

Eu publico a [Política de Privacidade](https://finan-ly.vercel.app/privacidade) e os [Termos de Uso](https://finan-ly.vercel.app/termos) na página pública do Finanly, acessível antes do login e reaproveitada na tela **Privacidade** de quem já entrou. O cadastro novo exige aceite da versão atual e eu registro data e versão no banco. Conta criada antes desse registro continua funcionando e pode aceitar a versão atual em **Privacidade**.

- O arquivo PDF fica só na memória durante a leitura e não é guardado. As movimentações lidas e os metadados do extrato, incluindo nome do arquivo, banco, páginas e hash SHA-256, ficam guardados na conta até a exclusão do extrato ou da conta, porque o painel precisa deles nas próximas visitas.
- Cada conta só enxerga os próprios dados. Senha somente como hash bcrypt com custo 12 e sessão JWT de 12 horas guardada no armazenamento local do navegador. A demonstração é isolada, usa dados fictícios e tem sessão de 2 horas.
- A IA é opcional, com Gemini primeiro e OpenAI como reserva, e só quando configurada e acionada. Na direção da importação ela recebe descrições curtas e o palpite local, sem valores e sem datas. Na classificação pendente, identificador interno e descrição curta. Na análise, período, totais, categorias, meses, maiores despesas com data, descrição e valor, recorrentes e até 200 lançamentos resumidos. No chat, a pergunta, o histórico recente e contexto resumido, ou ferramentas equivalentes na OpenAI. Nunca recebe o PDF nem a senha. Ela pode errar e não é aconselhamento financeiro.
- Operadores da operação atual: Vercel na interface, Render na API, Neon no banco PostgreSQL, Google Gemini e OpenAI quando a IA é acionada e Google Fonts nas fontes da página. Planos gratuitos podem dormir e limites dos provedores podem afetar a disponibilidade. Backup e restauração dependem do plano do Neon, sem promessa de backup automatizado próprio.
- Sem cookies de publicidade nem analytics no código. O cache do aplicativo instalável guarda só arquivos estáticos e nunca respostas de `/api` ou `/auth`.
- Em **Privacidade**, você baixa a exportação completa em JSON, incluindo o registro de aceite, e exclui a conta em cascata. Em **Movimentações**, você exporta CSV. Contato de privacidade: Dev.g.leao@gmail.com.
- Hoje não há cobrança, assinatura, publicidade ou venda de dados. Se isso mudar, política e termos mudam antes, com aviso prévio. Eu não afirmo auditoria externa nem conformidade total com a LGPD.

## Roadmap

- [x] Importação de vários PDFs, com conferência de totais e bloqueio de arquivo repetido
- [x] Revisão antes de contabilizar e classificação automática editável
- [x] Painel com período e comparativo essencial × não essencial
- [x] Regras próprias, metas e comparação de períodos
- [x] Cadastro manual e exportação CSV de movimentações
- [x] Análise e chat com IA
- [x] Privacidade, termos, exportação e exclusão de dados, CI, deploy e PWA
- [x] Leitor genérico para outros bancos
- [ ] Fatura de cartão e parcelas
- [ ] Validação e parsers dedicados para outros bancos
- [ ] Importação de OFX e CSV
- [x] Atualizar extrato com o PDF do mês fechado, conferindo só a diferença
- [ ] Relatório em PDF e resumo mensal por IA
- [ ] Detecção de recorrências com aviso de aumento de preço

## Contribuindo

Commits no formato `feat:`, `fix:`, `chore:`, `test:`. Antes de abrir um PR, rode `npm run build` e `npm test` no backend e `npm run build` no frontend.

---

<div align="center">

Feito por **Gustavo Leão** · [GitHub](https://github.com/G-Leao) · [Portfólio](https://gustavol.vercel.app)

</div>
