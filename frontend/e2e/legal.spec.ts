import { test, expect } from '@playwright/test';

test('privacidade e termos abrem antes do login com o texto completo', async ({ page }) => {
  await page.goto('/privacidade');

  await expect(page.getByRole('heading', { name: 'Privacidade e Termos de Uso' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Política de Privacidade', exact: true })).toBeVisible();
  await expect(page.getByText('As movimentações lidas do PDF e os metadados do extrato')).toBeVisible();
  await expect(page.getByText('Google Gemini primeiro e a OpenAI como reserva')).toBeVisible();
  await expect(page.getByText('Dev.g.leao@gmail.com').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Termos de Uso', exact: true })).toBeVisible();
  await expect(page.getByText('Hoje o uso é gratuito, sem cobrança, sem assinatura, sem')).toBeVisible();
});

test('login mostra os links legais e cadastro exige o aceite', async ({ page }) => {
  let chamouCadastro = false;
  await page.route('**/auth/register', async route => {
    chamouCadastro = true;
    return route.fulfill({ status: 409, json: { error: 'Cadastro conferido no teste.' } });
  });

  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Política de Privacidade' }).first()).toHaveAttribute('href', '/privacidade');
  await expect(page.getByRole('link', { name: 'Termos de Uso' }).first()).toHaveAttribute('href', '/termos');

  await page.getByRole('button', { name: 'Ainda não tenho conta' }).click();
  await page.getByLabel('Nome de usuário', { exact: true }).fill('pessoa.teste');
  await page.getByLabel('E-mail').fill('pessoa@exemplo.dev');
  await page.getByLabel('Senha', { exact: true }).fill('senha-ficticia');
  await page.getByRole('button', { name: 'Criar conta' }).click();

  await expect(page.getByRole('alert')).toContainText('Leia e aceite a Política de Privacidade e os Termos de Uso');
  expect(chamouCadastro).toBe(false);

  await page.locator('#aceite-legal').check();
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page.getByRole('alert')).toContainText('Cadastro conferido no teste.');
  expect(chamouCadastro).toBe(true);
});
