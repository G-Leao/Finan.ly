import { defineConfig } from '@playwright/test';

// Teste de ponta a ponta da interface: a API é simulada nas rotas do
// navegador (page.route) com dados fictícios, então ele roda sem banco e
// sem servidor de backend. O parser de PDF de verdade é coberto pelos
// testes unitários do backend.
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  use: { baseURL: 'http://127.0.0.1:5173' },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5173 --strictPort',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
