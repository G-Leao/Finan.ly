import { describe, it, expect } from 'vitest'; import { PARSERS } from './parser';
describe('parser Nubank', () => {
  it('lê data, valor e tipo e ignora totais', () => {
    const txs = PARSERS[0].parse(['02 JAN 2025\nTransferência recebida pelo Pix Fulano 1.234,56\nCompra no débito Mercado 45,90\nTotal de saídas 45,90']);
    expect(txs).toHaveLength(2); expect(txs[0]).toMatchObject({ type: 'INCOME', amountCents: 123456 }); expect(txs[1]).toMatchObject({ type: 'EXPENSE', amountCents: 4590 });
  });
});
