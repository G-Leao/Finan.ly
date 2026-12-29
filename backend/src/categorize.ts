export type Necessity = 'ESSENTIAL' | 'NON_ESSENTIAL';
export interface Suggestion { category: string | null; necessity: Necessity | null; source: 'user' | 'rule' | 'auto' | null }
const E: Necessity = 'ESSENTIAL', N: Necessity = 'NON_ESSENTIAL';
const RULES: [RegExp, string, Necessity | null][] = [ // sugestões, nunca decisões: o usuário revisa tudo antes de confirmar
  // Compras vem antes de Alimentação: a regra específica de Mercado Livre
  // precisa vencer a regra genérica de mercado.
  [/amazon|shopee|mercado ?livre|shein|magalu|americanas/i, 'Compras', N],
  [/supermerc|mercado|padaria|hortifruti|a[cç]ougue/i, 'Alimentação', E], [/ifood|rappi|restaurante|lanchonete|pizzaria|burger|sorvete/i, 'Alimentação', N],
  [/uber|99 ?pop|99app|posto|combust|estacionamento|[oô]nibus|metr[oô]|bilhete/i, 'Transporte', E], [/netflix|spotify|prime video|disney|hbo|youtube|assinatura/i, 'Assinaturas', N],
  [/steam|playstation|xbox|nintendo|cinema|ingresso/i, 'Lazer', N],
  [/farm[aá]cia|drogaria|droga ?raia|hospital|cl[ií]nica|laborat/i, 'Saúde', E], [/aluguel|condom[ií]nio|energia|copel|sanepar|[aá]gua|internet/i, 'Moradia', E],
  [/escola|curso|faculdade|unicesumar|udemy|alura/i, 'Educação', E], [/cdb|tesouro|investimento|rdb/i, 'Investimentos', null], [/sal[aá]rio|folha pagamento/i, 'Salário', null]];
export const norm = (d: string) => d.toLowerCase().replace(/[\d./*\-_]+/g, ' ').replace(/\s+/g, ' ').trim();
export const keyOf = (d: string) => norm(d).slice(0, 30);
export function suggest(desc: string, type: string, prefs: Map<string, { category: string | null; necessity: Necessity | null }>): Suggestion {
  if (type === 'TRANSFER') return { category: 'Transferências', necessity: null, source: 'rule' };
  if (type === 'REFUND') return { category: 'Estornos', necessity: null, source: 'rule' };
  if (type === 'EXPENSE' && /\b(estorno|reembolso|devolu[cç][aã]o|chargeback)\b/i.test(desc)) return { category: 'Estornos', necessity: N, source: 'rule' };
  const nd = norm(desc); // regra do usuário: igualdade ou trecho contido (a mais específica vence)
  const p = prefs.get(keyOf(desc)) ?? [...prefs].filter(([k]) => k.length >= 3 && nd.includes(k)).sort((a, b) => b[0].length - a[0].length)[0]?.[1]; if (p) return { category: p.category, necessity: type === 'EXPENSE' ? p.necessity : null, source: 'user' };
  const r = RULES.find(([re]) => re.test(desc)); if (!r) return { category: 'Outros', necessity: type === 'EXPENSE' ? N : null, source: 'auto' }; // desconhecido: palpite marcado como "estimado", o usuário muda quando quiser
  return { category: r[1], necessity: type === 'EXPENSE' ? r[2] : null, source: 'rule' };
}
