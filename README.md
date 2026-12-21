<div align="center">

<img src="assets/banner.svg" alt="Finanly" width="100%"/>

<br/>

[![CI](https://github.com/G-Leao/Finan.ly/actions/workflows/ci.yml/badge.svg)](https://github.com/G-Leao/Finan.ly/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-18-0b1f4a?logo=react&logoColor=22d3ee)
![TypeScript](https://img.shields.io/badge/TypeScript-5-0b1f4a?logo=typescript&logoColor=3b82f6)
![Node](https://img.shields.io/badge/Node.js-20-0b1f4a?logo=nodedotjs&logoColor=22d3ee)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-0b1f4a?logo=postgresql&logoColor=3b82f6)
![Prisma](https://img.shields.io/badge/Prisma-5-0b1f4a?logo=prisma&logoColor=22d3ee)
![Tailwind](https://img.shields.io/badge/Tailwind-3-0b1f4a?logo=tailwindcss&logoColor=22d3ee)
![OpenAI](https://img.shields.io/badge/IA-OpenAI-0b1f4a?logo=openai&logoColor=3b82f6)
![PWA](https://img.shields.io/badge/PWA-instalável-0b1f4a?logo=pwa&logoColor=22d3ee)

**Importe seus extratos em PDF, entenda para onde o dinheiro vai e decida melhor.**

### [Acessar o Finanly →](https://finan-ly.vercel.app)

[Como rodar](#como-rodar) · [Como funciona](#como-funciona) · [Arquitetura](#arquitetura) · [Roadmap](#roadmap)

</div>

---

## O que é

Extrato em PDF é difícil de analisar: são páginas de lançamentos sem categoria nem resumo. O Finanly transforma esse arquivo em um retrato claro do seu mês.

O **Finanly** é um assistente financeiro pessoal. Você envia um ou vários extratos bancários em PDF e ele lê cada movimentação, separa **entradas, saídas, transferências e estornos**, sugere categorias, classifica as despesas como **essenciais ou não essenciais** e mostra tudo em um painel, com análises e um chat que responde com os seus números reais.

Não julga lazer: "não essencial" é só uma forma de enxergar as próprias escolhas.

## Destaques

| | |
|---|---|
| **Leitura de PDF** | Vários arquivos de uma vez. Parser dedicado ao Nubank e leitor genérico para outros bancos. Quando não dá para saber se é entrada ou saída, a linha fica como "Conferir" em vez de virar chute. |
| **Revisão antes de contabilizar** | Nada entra no painel sem passar por uma tela de revisão, com classificação em lote e pergunta de entrada ou saída em valores a partir de R$ 20. |
| **Essencial x Não essencial** | Classificação automática, editável a qualquer momento, com opção de aplicar a todas as despesas iguais. |
| **Aprende com você** | Cada correção vira uma regra. Há uma página para criar e apagar regras. |
| **Painel** | Saldo, receitas, despesas, economia, evolução mensal, categorias, maiores gastos, recorrentes e comparativo essencial x não essencial, com filtro de período. |
| **Análise e chat com IA** | A IA só recebe dados resumidos já validados pelo backend e consulta o banco por ferramentas. Ela não inventa números nem altera valores. |
| **Metas e comparações** | Metas de economia, limites por categoria e comparação entre períodos. |
| **Privacidade (LGPD)** | O PDF não é guardado. Exportação dos dados, exclusão de conta, limite de tentativas e isolamento por usuário. |
| **Instalável** | PWA para a tela inicial do celular ou do computador. |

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

## Arquitetura

```mermaid
flowchart TB
    subgraph Cliente
      W[React + Vite + Tailwind<br/>PWA]
    end
    subgraph Servidor
      API[Express + TypeScript<br/>JWT, limites, validação Zod]
      P[Parsers de PDF<br/>Nubank + genérico]
      AI[Serviço de IA<br/>dados minimizados]
    end
    DB[(PostgreSQL<br/>via Prisma)]
    O[OpenAI]
    W -->|REST + JWT| API
    API --> P
    API --> DB
    API --> AI
    AI -->|apenas resumos| O
```

**Parsers:** o do Nubank é dedicado; o genérico é o último recurso e decide a direção por saldo, colunas, marcação C/D, sinal, palavra-chave e seção do PDF, nessa ordem. Para um novo parser, implemente `BankParser` em `backend/src/pdf` e registre em `PARSERS`, antes do genérico.

 Os dados já são gravados em um formato padronizado de transação, pensado para receber também dados de **Open Finance** no futuro.

<details>
<summary><b>Modelo de dados</b></summary>

```mermaid
erDiagram
    USER ||--o{ STATEMENT : possui
    USER ||--o{ TRANSACTION : possui
    STATEMENT ||--o{ TRANSACTION : origina
    USER ||--o{ GOAL : define
    USER ||--o{ PREFERENCE : ensina
```

</details>

<details>
<summary><b>Estrutura de pastas</b></summary>

```
.
├── backend/
│   ├── prisma/            schema e migrations
│   └── src/
│       ├── pdf/           parsers, testes e fixtures mascaradas
│       ├── routes.ts      extratos, revisão, movimentações, resumo
│       ├── ai.ts          análise, chat e classificação por IA
│       ├── rules.ts       regras do usuário
│       ├── goals.ts       metas e comparação
│       ├── account.ts     exportar e excluir dados (LGPD)
│       └── auth.ts        login com JWT
├── frontend/
│   ├── public/            manifest, service worker e ícones
│   └── src/pages/         Painel, Extratos, Revisão, Movimentações...
├── .github/workflows/     CI
├── render.yaml            backend no Render
├── SETUP.md · DEPLOY.md
```

</details>

## Como rodar

Requisitos: **Node 20+**, **PostgreSQL** e **Git**. O passo a passo completo está em [`SETUP.md`](SETUP.md).

```bash
git clone https://github.com/G-Leao/Finan.ly.git finanly && cd finanly

# backend
cd backend
cp .env.example .env        # preencha DATABASE_URL e JWT_SECRET
npm install
npx prisma migrate deploy
npm run dev                 # http://localhost:3333

# frontend (outro terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

<details>
<summary><b>Variáveis de ambiente (backend/.env)</b></summary>

| Variável | Para quê |
|---|---|
| `DATABASE_URL` | Conexão com o PostgreSQL |
| `JWT_SECRET` | Segredo do login, com 32+ caracteres |
| `CORS_ORIGIN` | Endereço(s) do frontend permitidos |
| `OPENAI_API_KEY` | Opcional: ativa análise, chat e classificação por IA |
| `OPENAI_MODEL` | Opcional: modelo usado (padrão `gpt-4o-mini`) |
| `TRUST_PROXY` | `1` quando o backend roda atrás de proxy |

O `.env` nunca vai para o Git.

</details>

<details>
<summary><b>Comandos úteis</b></summary>

| Comando | O que faz |
|---|---|
| `npm test` (backend) | Testes do parser e da categorização |
| `npm run build` | Confere o TypeScript e gera o build |
| `npm run inspect -- extrato.pdf --parse` | Mostra como cada linha do PDF foi lida, já mascarada |
| `npx prisma studio` | Explora o banco no navegador |

</details>

## Privacidade

- O PDF é lido, as movimentações são registradas e o arquivo é descartado.
- Cada conta só enxerga os próprios dados.
- A IA recebe apenas totais e descrições resumidas.
- Em **Privacidade**, você baixa uma cópia dos seus dados ou apaga a conta de vez.

## Roadmap

- [x] Importação de vários PDFs, com conferência de totais e bloqueio de arquivo repetido
- [x] Revisão antes de contabilizar e classificação automática editável
- [x] Painel com período e comparativo essencial x não essencial
- [x] Regras próprias, metas e comparação de períodos
- [x] Análise e chat com IA
- [x] LGPD, CI, deploy e PWA
- [ ] Fatura de cartão e parcelas
- [x] Leitor genérico para outros bancos
- [ ] Validação e parsers dedicados para outros bancos
- [ ] Importação de OFX e CSV
- [ ] Reprocessar extrato
- [ ] Relatório em PDF e resumo mensal por IA
- [ ] Detecção de recorrências com aviso de aumento de preço

> **Status:** em desenvolvimento ativo. O leitor de PDF foi validado com extratos de conta do Nubank. Outros bancos passam pelo leitor genérico, então confira os lançamentos na revisão. O PDF precisa ter texto selecionável (imagens digitalizadas não são lidas).

## Contribuindo

Commits no formato `feat:`, `fix:`, `chore:`, `test:`. Antes de abrir um PR, rode `npm run build` e `npm test`.

---

<div align="center">

Feito por **Gustavo Leão** · [GitHub](https://github.com/G-Leao) · [Portfólio](https://gustavol.vercel.app)

</div>
