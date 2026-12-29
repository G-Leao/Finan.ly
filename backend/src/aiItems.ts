// Avaliação lançamento a lançamento: o backend calcula os sinais de cada
// entrada e saída a partir dos padrões que o app já conhece (recorrência,
// essencialidade, peso na renda e média da categoria) e a IA devolve só o
// veredito e uma nota curta por índice. Nenhum dado do lançamento volta da
// IA: data, descrição e valor exibidos na tela vêm do banco, e lançamento
// que o modelo omitir recebe a avaliação determinística daqui, para cada
// entrada e saída aparecer avaliada.
export interface ItemTx {
  date: Date;
  amountCents: number;
  type: string;
  category: string | null;
  description: string;
  necessity: string | null;
}

export type Verdict = 'positivo' | 'neutro' | 'atencao';

export interface ItemReview {
  data: string;
  descricao: string;
  tipo: 'entrada' | 'saida' | 'estorno';
  categoria: string;
  necessidade: string | null;
  valor: number;
  sinais: string[];
  veredito: Verdict;
  nota: string;
  fonte: 'ia' | 'padrao';
}

// Teto de lançamentos por análise, para a resposta caber em uma chamada só
// e respeitar o limite de uso da IA. Acima disso, avalio os maiores valores
// e a tela avisa quantos ficaram de fora.
export const MAX_ITEMS = 200;

const keyOf = (description: string) => description.toLowerCase().replace(/[\d./-]+/g, '').trim().slice(0, 40);
const monthOf = (d: Date) => d.toISOString().slice(0, 7);
const R = (cents: number) => Math.round(cents) / 100;

export interface PreparedItem {
  tx: ItemTx;
  sinais: string[];
  fallback: { veredito: Verdict; nota: string };
}

export function prepareItems(tx: ItemTx[]): { items: PreparedItem[]; total: number } {
  const income = tx.filter(t => t.type === 'INCOME' || t.type === 'REFUND').reduce((s, t) => s + t.amountCents, 0);
  const monthsByKey = new Map<string, Set<string>>();
  const catTotal = new Map<string, { total: number; n: number }>();
  for (const t of tx) {
    const months = monthsByKey.get(keyOf(t.description)) ?? new Set<string>();
    months.add(monthOf(t.date));
    monthsByKey.set(keyOf(t.description), months);
    if (t.type === 'EXPENSE') {
      const c = catTotal.get(t.category ?? 'Pendente') ?? { total: 0, n: 0 };
      c.total += t.amountCents; c.n++;
      catTotal.set(t.category ?? 'Pendente', c);
    }
  }
  const selected = [...tx].sort((a, b) => b.amountCents - a.amountCents).slice(0, MAX_ITEMS)
    .sort((a, b) => +b.date - +a.date);
  const items = selected.map(t => {
    const sinais: string[] = [];
    const recurring = (monthsByKey.get(keyOf(t.description))?.size ?? 0) >= 2;
    if (recurring) sinais.push('recorrente em meses diferentes');
    if (t.type === 'REFUND') sinais.push('estorno somando nas entradas');
    if (t.type === 'EXPENSE' && t.necessity === 'ESSENTIAL') sinais.push('essencial');
    if (t.type === 'EXPENSE' && t.necessity === 'NON_ESSENTIAL') sinais.push('não essencial');
    if (t.type === 'EXPENSE' && !t.necessity) sinais.push('essencialidade não classificada');
    const share = income > 0 ? t.amountCents / income : 0;
    if (share >= 0.05) sinais.push(`${Math.round(share * 100)}% das entradas do período`);
    if (t.type === 'EXPENSE') {
      const c = catTotal.get(t.category ?? 'Pendente');
      if (c && c.n >= 3 && t.amountCents > (c.total / c.n) * 2) sinais.push('acima do dobro da média da categoria');
    }
    return { tx: t, sinais, fallback: fallbackReview(t, recurring, share) };
  });
  return { items, total: tx.length };
}

function fallbackReview(t: ItemTx, recurring: boolean, share: number): { veredito: Verdict; nota: string } {
  if (t.type === 'INCOME') {
    return recurring
      ? { veredito: 'positivo', nota: 'Entrada recorrente, ajuda a prever o mês.' }
      : { veredito: 'neutro', nota: 'Entrada sem recorrência identificada no período.' };
  }
  if (t.type === 'REFUND') return { veredito: 'positivo', nota: 'Estorno devolvendo parte do que saiu.' };
  if (t.necessity === 'NON_ESSENTIAL' && share >= 0.05) {
    return { veredito: 'atencao', nota: 'Não essencial com peso relevante nas entradas do período.' };
  }
  if (t.necessity === 'ESSENTIAL') {
    return { veredito: 'neutro', nota: recurring ? 'Gasto essencial recorrente, dentro do padrão.' : 'Gasto essencial do período.' };
  }
  if (t.necessity === 'NON_ESSENTIAL') return { veredito: 'neutro', nota: 'Não essencial com peso pequeno no período.' };
  return { veredito: 'neutro', nota: 'Sem essencialidade classificada para avaliar melhor.' };
}

// O que a IA recebe de cada lançamento: índice, tipo, descrição resumida,
// categoria, essencialidade, valor e os sinais já calculados. Sem data
// exata, sem identificador do banco e sem o PDF.
export function itemPayload(items: PreparedItem[]) {
  return items.map((item, i) => ({
    i,
    tipo: item.tx.type === 'EXPENSE' ? 'saida' : item.tx.type === 'REFUND' ? 'estorno' : 'entrada',
    descricao: item.tx.description.slice(0, 40),
    categoria: item.tx.category ?? 'Pendente',
    necessidade: item.tx.necessity === 'ESSENTIAL' ? 'essencial' : item.tx.necessity === 'NON_ESSENTIAL' ? 'não essencial' : null,
    valor: R(item.tx.amountCents),
    sinais: item.sinais,
  }));
}

const VERDICTS: Record<string, Verdict> = {
  positivo: 'positivo', positiva: 'positivo', bom: 'positivo', ok: 'positivo',
  neutro: 'neutro', neutra: 'neutro', normal: 'neutro',
  atencao: 'atencao', atenção: 'atencao', alerta: 'atencao', risco: 'atencao',
};

function noteText(value: unknown): string {
  const raw = typeof value === 'string' ? value
    : value && typeof value === 'object'
      ? Object.values(value as Record<string, unknown>).find(v => typeof v === 'string') as string | undefined
      : undefined;
  return (raw ?? '').trim().slice(0, 160);
}

// Valida a lista que a IA devolveu: índice fora da faixa e veredito fora do
// vocabulário são descartados, e quem faltar fica com a avaliação padrão.
export function mergeReviews(items: PreparedItem[], raw: unknown): ItemReview[] {
  const byIndex = new Map<number, { veredito: Verdict; nota: string }>();
  const list = Array.isArray(raw) ? raw : [];
  for (const entry of list) {
    if (!entry || typeof entry !== 'object') continue;
    const e = entry as Record<string, unknown>;
    const index = Number(e.i ?? e.indice ?? e.index);
    const verdict = VERDICTS[String(e.veredito ?? e.verdict ?? '').trim().toLowerCase()];
    const nota = noteText(e.nota ?? e.note ?? e.avaliacao ?? e.texto);
    if (!Number.isInteger(index) || index < 0 || index >= items.length || !verdict || !nota) continue;
    if (!byIndex.has(index)) byIndex.set(index, { veredito: verdict, nota });
  }
  return items.map((item, i) => {
    const ai = byIndex.get(i);
    return {
      data: item.tx.date.toISOString().slice(0, 10),
      descricao: item.tx.description.slice(0, 80),
      tipo: item.tx.type === 'EXPENSE' ? 'saida' : item.tx.type === 'REFUND' ? 'estorno' : 'entrada',
      categoria: item.tx.category ?? 'Pendente',
      necessidade: item.tx.necessity === 'ESSENTIAL' ? 'Essencial' : item.tx.necessity === 'NON_ESSENTIAL' ? 'Não essencial' : null,
      valor: R(item.tx.amountCents),
      sinais: item.sinais,
      veredito: ai?.veredito ?? item.fallback.veredito,
      nota: ai?.nota ?? item.fallback.nota,
      fonte: ai ? 'ia' : 'padrao',
    } satisfies ItemReview;
  });
}
