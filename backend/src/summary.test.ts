import { describe, expect, it } from 'vitest';
import { aggregateSummary, SummaryTx } from './summary';

const tx = (date: string, amountCents: number, type: string, category: string | null, necessity: string | null = null): SummaryTx =>
  ({ date: new Date(`${date}T00:00:00Z`), amountCents, type, category, necessity });

describe('aggregateSummary', () => {
  it('bate com o resumo do extrato de teste: estornos nas entradas e gastos brutos', () => {
    // Números do extrato fictício de janeiro a dezembro de 2026.
    const s = aggregateSummary([
      tx('2026-01-05', 3807500, 'INCOME', 'Salário'),
      tx('2026-03-13', 5990, 'REFUND', 'Estornos'),
      tx('2026-08-21', 7490, 'REFUND', 'Estornos'),
      tx('2026-12-26', 8990, 'REFUND', 'Estornos'),
      tx('2026-12-20', 1950855, 'EXPENSE', 'Outros', 'NON_ESSENTIAL'),
      tx('2026-06-15', 125000, 'TRANSFER', 'Transferências'),
    ]);

    expect(s.income).toBe(3829970);
    expect(s.expense).toBe(1950855);
    expect(s.net).toBe(1879115);
    expect(s.savingsRate).toBeCloseTo(0.49, 2);
    expect(s.byCat).toEqual({ Outros: 1950855 });
    expect(s.byMonth['2026-03'].income).toBe(5990);
    expect(s.byMonth['2026-12'].income).toBe(8990);
    expect(s.byMonth['2026-12'].expense).toBe(1950855);
    expect(s.byMonth['2026-06']).toBeUndefined();
  });

  it('estorno de venda como saída continua contando nos gastos', () => {
    const s = aggregateSummary([
      tx('2026-07-14', 48000, 'INCOME', 'Outros'),
      tx('2026-07-15', 15000, 'EXPENSE', 'Estornos', 'NON_ESSENTIAL'),
    ]);

    expect(s.income).toBe(48000);
    expect(s.expense).toBe(15000);
    expect(s.net).toBe(33000);
    expect(s.byCat).toEqual({ Estornos: 15000 });
  });
});
