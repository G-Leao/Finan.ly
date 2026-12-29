import { test, expect } from '@playwright/test';

const resumo = {
  empty: false, income: 500000, expense: 150000, net: 350000, savingsRate: 0.7,
  byCat: { Moradia: 100000 }, byMonth: {},
  nec: { essential: 120000, nonEssential: 30000, unclassified: 0 },
};

async function entrar(page: any) {
  await page.route('**/auth/login', (route: any) => route.fulfill({ json: { token: 'token-de-teste' } }));
  await page.route('**/api/summary**', (route: any) => route.fulfill({ json: resumo }));
  await page.route('**/api/insights', (route: any) => route.fulfill({ json: { top: [], recurring: [] } }));
  await page.goto('/');
  await page.getByLabel('Nome de usuário ou e-mail').fill('Gustavo');
  await page.getByLabel('Senha', { exact: true }).fill('senha-ficticia');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Visão geral' })).toBeVisible();
}

test('análise da IA aceita seções fora do formato sem quebrar a tela', async ({ page }) => {
  await page.route('**/api/ai/analysis', route => route.fulfill({
    json: {
      report: {
        resumo_financeiro: 'Você guardou parte do que entrou.',
        principais_despesas: [{ titulo: 'Moradia', descricao: 'Maior gasto do período.' }],
        pontos_atencao: [[{ texto: 'Assinaturas subiram.' }]],
        recomendacoes_praticas: [null, '', { texto: 'Revise assinaturas.' }],
      },
    },
  }));
  await entrar(page);
  await page.getByRole('button', { name: 'Análise', exact: true }).click();
  await page.getByRole('button', { name: 'Gerar análise' }).click();
  await expect(page.getByText('Você guardou parte do que entrou.')).toBeVisible();
  await expect(page.getByText(/Moradia/)).toBeVisible();
  await expect(page.getByText(/Assinaturas subiram/)).toBeVisible();
  await expect(page.getByText('Algo quebrou nesta tela')).toHaveCount(0);
});

test('análise vazia da IA mostra aviso claro e mantém a navegação', async ({ page }) => {
  await page.route('**/api/ai/analysis', route => route.fulfill({ json: { report: { resumo_financeiro: [] } } }));
  await entrar(page);
  await page.getByRole('button', { name: 'Análise', exact: true }).click();
  await page.getByRole('button', { name: 'Gerar análise' }).click();
  await expect(page.getByRole('alert')).toContainText('resposta vazia');
  await expect(page.getByRole('button', { name: 'Chat', exact: true })).toBeVisible();
});

test('chat não quebra quando o scrollIntoView devolve uma Promise', async ({ page }) => {
  // No Chrome atual o scrollIntoView devolve uma Promise. Se o efeito do
  // chat devolver esse valor, o React o chama como limpeza e a tela quebra.
  await page.addInitScript(() => {
    Element.prototype.scrollIntoView = function () { return Promise.resolve(); } as any;
  });
  await page.route('**/api/ai/chat', route => route.fulfill({
    json: { reply: 'Você gastou R$ 1.500,00 no período.' },
  }));
  await entrar(page);
  await page.getByRole('button', { name: 'Chat', exact: true }).click();
  await page.getByRole('button', { name: 'Qual foi minha maior despesa?' }).click();
  await expect(page.getByText('Você gastou R$ 1.500,00 no período.')).toBeVisible();
  await expect(page.getByText('Algo quebrou nesta tela')).toHaveCount(0);
});

test('análise mostra avaliação geral e cada lançamento avaliado com filtro', async ({ page }) => {
  await page.route('**/api/ai/analysis', route => route.fulfill({
    json: {
      data: { avaliacao: { avaliados: 2, total: 2 } },
      report: {
        avaliacao_geral: ['Entradas recorrentes sustentam o período.'],
        resumo_financeiro: ['Sobra positiva no período.'],
      },
      itens: [
        { data: '2026-02-05', descricao: 'Salário mensal', tipo: 'entrada', categoria: 'Salário', necessidade: null, valor: 3000, sinais: ['recorrente em meses diferentes'], veredito: 'positivo', nota: 'Entrada recorrente, ajuda a prever o mês.', fonte: 'ia' },
        { data: '2026-02-10', descricao: 'Cinema', tipo: 'saida', categoria: 'Lazer', necessidade: 'Não essencial', valor: 500, sinais: ['não essencial'], veredito: 'atencao', nota: 'Lazer com peso relevante no período.', fonte: 'ia' },
      ],
    },
  }));
  await entrar(page);
  await page.getByRole('button', { name: 'Análise', exact: true }).click();
  await page.getByRole('button', { name: 'Gerar análise' }).click();
  await expect(page.getByRole('heading', { name: 'Avaliação geral' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Avaliação lançamento a lançamento' })).toBeVisible();
  await expect(page.getByText('Salário mensal')).toBeVisible();
  await expect(page.getByText('Cinema')).toBeVisible();
  await page.getByRole('button', { name: /Atenção/ }).click();
  await expect(page.getByText('Cinema')).toBeVisible();
  await expect(page.getByText('Salário mensal')).toHaveCount(0);
  await expect(page.getByText('Algo quebrou nesta tela')).toHaveCount(0);
});
