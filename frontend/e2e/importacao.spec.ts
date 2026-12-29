import { test, expect } from '@playwright/test';

const mesAtual = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const resumoVazio = {
  empty: true, income: 0, expense: 0, net: 0, savingsRate: null,
  byCat: {}, byMonth: {}, nec: { essential: 0, nonEssential: 0, unclassified: 0 },
};

const resumoComDados = () => ({
  empty: false, income: 500000, expense: 150000, net: 350000, savingsRate: 0.7,
  byCat: { Moradia: 100000, Alimentação: 50000 },
  byMonth: { [mesAtual()]: { income: 500000, expense: 150000, essential: 120000, nonEssential: 30000 } },
  nec: { essential: 120000, nonEssential: 30000, unclassified: 0 },
});

test('entrar, importar extrato fictício e ver o painel', async ({ page }) => {
  let importado = false;

  await page.route('**/auth/login', route =>
    route.fulfill({ json: { token: 'token-de-teste' } }));
  await page.route('**/api/summary**', route =>
    route.fulfill({ json: importado ? resumoComDados() : resumoVazio }));
  await page.route('**/api/insights', route =>
    route.fulfill({ json: { top: [{ descricao: 'Aluguel fictício', valor: 1000 }], recurring: [] } }));
  await page.route('**/api/statements', async route => {
    if (route.request().method() === 'POST') {
      importado = true;
      return route.fulfill({
        json: { results: [{ ok: true, file: 'extrato-ficticio.pdf', imported: 3, duplicatesSkipped: 0, statementId: 'extrato-1', warnings: [] }] },
      });
    }
    return route.fulfill({
      json: importado
        ? [{ id: 'extrato-1', fileName: 'extrato-ficticio.pdf', bank: 'Banco Fictício', txCount: 3, pages: 1, duplicates: 0, status: 'REVIEW', error: null }]
        : [],
    });
  });

  await page.goto('/');
  await page.getByLabel('Nome de usuário ou e-mail').fill('demo@exemplo.dev');
  await page.getByLabel('Senha', { exact: true }).fill('senha-ficticia');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();

  await expect(page.getByRole('heading', { name: 'Comece pelo seu extrato' })).toBeVisible();
  await page.getByRole('button', { name: 'Importar extrato' }).click();
  await expect(page.getByRole('heading', { name: 'Meus extratos' })).toBeVisible();

  await page.locator('input[type="file"]').setInputFiles({
    name: 'extrato-ficticio.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4 extrato ficticio de teste'),
  });
  await page.getByRole('button', { name: 'Importar 1 arquivo' }).click();

  await expect(page.getByRole('heading', { name: 'Resumo da importação' })).toBeVisible();
  await expect(page.getByText('3 movimentações lidas')).toBeVisible();

  await page.getByRole('button', { name: 'Visão geral' }).click();
  await expect(page.getByRole('heading', { name: 'Visão geral' })).toBeVisible();
  await expect(page.getByText('Sobra do mês')).toBeVisible();
  await expect(page.getByText('Para onde foi o dinheiro')).toBeVisible();
});
