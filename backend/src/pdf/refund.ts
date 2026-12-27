import type { TxType } from './nubank';

// Estorno não é sempre entrada. O de compra devolve dinheiro para a conta e
// abate a despesa original. O de venda desfaz um recebimento, então o dinheiro
// sai da conta e entra nos cálculos como saída. Evidência forte do extrato,
// como saldo, coluna, sinal ou seção, continua vencendo esta leitura do texto.
export type RefundKind = 'purchase' | 'sale' | 'generic';

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const WORD = '(?:estorno|reembolso|devolucao|chargeback)';
const SALE = new RegExp(
  `\\b${WORD}\\b[^.]{0,40}\\b(?:venda|recebimento|pix recebido|transferencia recebida|ted recebida|doc recebido|credito de venda)\\b` +
  `|\\b(?:venda|recebimento)\\b[^.]{0,24}\\b(?:estornad[ao]|cancelad[ao]|devolvid[ao])\\b`,
);
const PURCHASE = new RegExp(
  `\\b${WORD}\\b[^.]{0,40}\\b(?:compra|pagamento|boleto|debito|credito|cartao|tarifa|anuidade|mensalidade|assinatura|pix enviado|transferencia enviada|ted enviada|doc enviado)\\b` +
  `|\\bcompra\\b[^.]{0,24}\\b(?:estornad[ao]|cancelad[ao]|devolvid[ao])\\b` +
  `|\\breembolso recebido\\b`,
);
const ANY = new RegExp(`\\b${WORD}\\b`);

export function refundKind(description: string): RefundKind | null {
  const d = plain(description);
  if (SALE.test(d)) return 'sale';
  if (PURCHASE.test(d)) return 'purchase';
  return ANY.test(d) ? 'generic' : null;
}

export const refundDirection = (kind: RefundKind): 'IN' | 'OUT' => kind === 'sale' ? 'OUT' : 'IN';

export function refundType(kind: RefundKind, dir: 'IN' | 'OUT' | null): TxType {
  if (kind === 'sale') return 'EXPENSE';
  if (kind === 'generic' && dir === 'OUT') return 'EXPENSE';
  return 'REFUND';
}
