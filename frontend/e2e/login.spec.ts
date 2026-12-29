import { test, expect } from '@playwright/test';

const resumoVazio = {
  empty: true, income: 0, expense: 0, net: 0, savingsRate: null,
  byCat: {}, byMonth: {}, nec: { essential: 0, nonEssential: 0, unclassified: 0 },
};

test('entrar com nome de usuário manda o identificador para a API', async ({ page }) => {
  let corpo: any = null;
  await page.route('**/auth/login', async route => {
    corpo = route.request().postDataJSON();
    return route.fulfill({ json: { token: 'token-de-teste' } });
  });
  await page.route('**/api/summary**', route => route.fulfill({ json: resumoVazio }));
  await page.route('**/api/insights', route => route.fulfill({ json: { top: [], recurring: [] } }));

  await page.goto('/');
  await page.getByLabel('Nome de usuário ou e-mail').fill('GUSTAVO');
  await page.getByLabel('Senha', { exact: true }).fill('senha-ficticia');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();

  await expect(page.getByRole('heading', { name: 'Comece pelo seu extrato' })).toBeVisible();
  expect(corpo).toEqual({ identifier: 'GUSTAVO', password: 'senha-ficticia' });
});

test('cadastro com nome de usuário já usado mostra o aviso e não entra', async ({ page }) => {
  let corpo: any = null;
  await page.route('**/auth/register', async route => {
    corpo = route.request().postDataJSON();
    return route.fulfill({
      status: 409,
      json: { error: 'Este nome de usuário já está em uso. Escolha outro.' },
    });
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Ainda não tenho conta' }).click();
  await page.getByLabel('Nome de usuário', { exact: true }).fill('gustavo');
  await page.getByLabel('E-mail').fill('outra-pessoa@exemplo.dev');
  await page.getByLabel('Senha', { exact: true }).fill('senha-ficticia');
  await page.locator('#aceite-legal').check();
  await page.getByRole('button', { name: 'Criar conta' }).click();

  await expect(page.getByRole('alert')).toContainText('Este nome de usuário já está em uso. Escolha outro.');
  expect(corpo.username).toBe('gustavo');
  expect(corpo.email).toBe('outra-pessoa@exemplo.dev');
  expect(corpo.acceptedTerms).toBe(true);
  expect(corpo.termsVersion).toBe('2026-12-29');
});
