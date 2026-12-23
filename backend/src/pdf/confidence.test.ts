import { describe, it, expect } from 'vitest';
import { confidenceOf } from './confidence';
import { nubank } from './nubank';

describe('confiança por linha', () => {
  it('evidência do extrato é alta, palavra-chave é média', () => {
    for (const r of ['saldo', 'coluna', 'C/D', 'sinal', 'seção do PDF']) expect(confidenceOf(r)).toBe('HIGH');
    for (const r of ['palavra-chave', 'fatura', 'indefinido']) expect(confidenceOf(r)).toBe('MEDIUM');
  });
  it('linha sem direção é sempre baixa', () => {
    const [t] = nubank.parse(['04 MAR 2025\nMovimentação misteriosa 10,00']).txs;
    expect(confidenceOf(t.reason, t.uncertain)).toBe('LOW');
  });
});
