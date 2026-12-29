import { describe, it, expect } from 'vitest';
import { demoTransactions, DEMO_EMAIL } from './demoData';

describe('dados fictícios da demo', () => {
  it('só tem descrição fictícia e valores positivos', () => {
    for (const t of demoTransactions()) {
      expect(t.description).toMatch(/fict/i);
      expect(t.amountCents).toBeGreaterThan(0);
    }
  });
  it('cobre entrada, saída, estorno e transferência própria', () => {
    const types = new Set(demoTransactions().map(t => t.type));
    expect(types).toEqual(new Set(['INCOME', 'EXPENSE', 'REFUND', 'TRANSFER']));
  });
  it('e-mail da demo é o endereço público da conta isolada', () => {
    expect(DEMO_EMAIL).toBe('demo@finanly.dev');
  });
});
