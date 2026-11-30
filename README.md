# Finan.ly

<p align="center">
  <strong>Seu dinheiro. Sua visão. Suas decisões.</strong>
</p>

<p align="center">
  Uma plataforma inteligente para organizar sua vida financeira, analisar movimentações e transformar dados em decisões melhores.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Status-Em%20desenvolvimento-22C55E?style=for-the-badge" alt="Status" />
  <img src="https://img.shields.io/badge/Frontend-React-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Backend-Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Database-PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
</p>

---

## Sobre o projeto

O **Finan.ly** é uma aplicação de gestão financeira pessoal desenvolvida para simplificar o controle das finanças.

A proposta é centralizar informações financeiras em um único ambiente, permitindo que o usuário acompanhe receitas, despesas, movimentações, categorias e metas financeiras.

Mais do que registrar números, o objetivo é transformar informações financeiras em uma visão clara da situação econômica do usuário.

## Funcionalidades

O projeto está sendo desenvolvido com as seguintes funcionalidades:

- [x] Estrutura inicial do projeto.
- [x] Modelagem inicial do banco de dados.
- [ ] Cadastro e autenticação de usuários.
- [ ] Dashboard financeiro.
- [ ] Registro e gerenciamento de transações.
- [ ] Importação de extratos bancários em PDF.
- [ ] Identificação e classificação de movimentações.
- [ ] Detecção de transações duplicadas.
- [ ] Organização por categorias.
- [ ] Metas financeiras e limites de gastos.
- [ ] Relatórios e gráficos financeiros.
- [ ] Análise inteligente dos dados financeiros.
- [ ] Integração com instituições financeiras.

## Tecnologias

### Frontend

- React
- JavaScript
- Vite
- CSS

### Backend

- Node.js
- Express
- TypeScript
- Prisma ORM

### Banco de dados

- PostgreSQL

### Ferramentas

- Git
- GitHub
- VS Code

## Arquitetura

O Finan.ly utiliza uma arquitetura separada entre frontend e backend, permitindo maior organização, manutenção e evolução da aplicação.

```text
finanly/
│
├── backend/
│   ├── prisma/
│   │   └── schema.prisma
│   ├── src/
│   ├── .env
│   └── package.json
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
└── README.md
```

## Executando localmente

### 1. Pré-requisitos

- Node.js
- npm
- PostgreSQL

### 2. Clone o repositório

```bash
git clone https://github.com/G-Leao/Finanly.git
cd Finanly
```

### 3. Configure o backend

```bash
cd backend
npm install
```

Configure o arquivo `.env` com sua conexão PostgreSQL:

```env
DATABASE_URL="postgresql://USUARIO:SENHA@localhost:5432/finanly"
```

### 4. Configure o banco de dados

```bash
npx prisma migrate dev --name init
npx prisma generate
```

### 5. Inicie o backend

```bash
npm run dev
```

### 6. Inicie o frontend

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

Acesse a aplicação pelo endereço disponibilizado pelo Vite, normalmente:

```text
http://localhost:5173
```

## Roadmap

| Etapa | Objetivo                                     |
| ----- | -------------------------------------------- |
| 01    | Estrutura e configuração inicial             |
| 02    | Autenticação e gerenciamento de usuários     |
| 03    | Dashboard e movimentações financeiras        |
| 04    | Importação e análise de extratos             |
| 05    | Metas e relatórios financeiros               |
| 06    | Inteligência artificial aplicada às finanças |
| 07    | Integrações bancárias                        |

## Visão do produto

A visão de longo prazo do Finan.ly é se tornar um assistente financeiro pessoal capaz de reunir diferentes fontes de informação, interpretar movimentações e ajudar o usuário a compreender melhor seus hábitos financeiros.

Entre as possibilidades futuras estão a análise simultânea de múltiplos extratos, identificação de padrões de consumo e integração com serviços financeiros externos.

## Desenvolvedor

**Gustavo Leão**

Estudante de Engenharia de Software e desenvolvedor Front-end.

- GitHub: [@G-Leao](https://github.com/G-Leao)
- LinkedIn: [Gustavo Leão](https://linkedin.com/in/Gustavo-leaodev)
- Portfolio: [gustavol.vercel.app](https://gustavol.vercel.app)

---

<p align="center">
  Desenvolvido com dedicação e propósito.
  <br />
  <strong>Finan.ly — Take control of your finances.</strong>
</p>
