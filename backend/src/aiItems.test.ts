import { describe, expect, it } from 'vitest';
import { itemPayload, MAX_ITEMS, mergeReviews, prepareItems, type ItemTx } from './aiItems';

const tx = (partial: Partial<ItemTx>): ItemTx => ({
  date: new Date('2026-01-10T12:00:00Z'), amountCents: 10000, type: 'EXPENSE',
  category: 'Lazer', description: 'Cinema', necessity: 'NON_ESSENTIAL', ...partial,
});

const sample: ItemTx[] = [
  tx({ type: 'INCOME', category: 'Salário', description: 'Salário mensal', amountCents: 300000, necessity: null, date: new Date('2026-01-05T12:00:00Z') }),
  tx({ type: 'INCOME', category: 'Salário', description: 'Salário mensal', amountCents: 300000, necessity: null, date: new Date('2026-02-05T12:00:00Z') }),
  tx({ description: 'Cinema', amountCents: 50000, date: new Date('2026-02-10T12:00:00Z') }),
  tx({ description: 'Mercado', category: 'Alimentação', necessity: 'ESSENTIAL', amountCents: 40000, date: new Date('2026-02-11T12:00:00Z') }),
  tx({ type: 'REFUND', category: 'Estornos', description: 'Estorno compra', amountCents: 3490, necessity: null, date: new Date('2026-02-12T12:00:00Z') }),
];

describe('prepareItems', () => {
  it('calcula sinais dos padrões que o app já conhece', () => {
    const { items, total } = prepareItems(sample);
    expect(total).toBe(5);
    const salario = items.find(i => i.tx.description === 'Salário mensal')!;
    expect(salario.sinais).toContain('recorrente em meses diferentes');
    const cinema = items.find(i => i.tx.description === 'Cinema')!;
    expect(cinema.sinais).toContain('não essencial');
    expect(cinema.fallback.veredito).toBe('atencao'); // 8% das entradas do período
    const estorno = items.find(i => i.tx.type === 'REFUND')!;
    expect(estorno.fallback.veredito).toBe('positivo');
  });

  it('não essencial com peso alto nas entradas cai em atenção no padrão', () => {
    const { items } = prepareItems([
      tx({ type: 'INCOME', category: 'Salário', description: 'Salário', amountCents: 100000, necessity: null }),
      tx({ description: 'Viagem', amountCents: 40000 }),
    ]);
    const viagem = items.find(i => i.tx.description === 'Viagem')!;
    expect(viagem.sinais.some(s => s.includes('% das entradas'))).toBe(true);
    expect(viagem.fallback.veredito).toBe('atencao');
  });

  it('limita a quantidade avaliada aos maiores valores e informa o total', () => {
    const many = Array.from({ length: MAX_ITEMS + 20 }, (_, i) => tx({ description: `Item ${i}`, amountCents: 1000 + i }));
    const { items, total } = prepareItems(many);
    expect(items).toHaveLength(MAX_ITEMS);
    expect(total).toBe(MAX_ITEMS + 20);
    expect(Math.min(...items.map(i => i.tx.amountCents))).toBe(1020);
  });

  it('payload da IA não leva data exata nem identificador', () => {
    const payload = itemPayload(prepareItems(sample).items);
    expect(payload[0]).not.toHaveProperty('data');
    expect(payload[0]).not.toHaveProperty('id');
    expect(payload.every(p => p.descricao.length <= 40)).toBe(true);
  });
});

describe('mergeReviews', () => {
  it('usa o veredito da IA e completa quem ela omitiu com o padrão', () => {
    const { items } = prepareItems(sample);
    const cinemaIndex = items.findIndex(i => i.tx.description === 'Cinema');
    const reviews = mergeReviews(items, [{ i: cinemaIndex, veredito: 'atenção', nota: 'Lazer acima do seu padrão.' }]);
    expect(reviews).toHaveLength(sample.length);
    expect(reviews[cinemaIndex]).toMatchObject({ veredito: 'atencao', fonte: 'ia', tipo: 'saida', valor: 500 });
    expect(reviews.filter(r => r.fonte === 'padrao')).toHaveLength(sample.length - 1);
    expect(reviews.every(r => r.nota.length > 0)).toBe(true);
  });

  it('descarta índice inventado, veredito fora do vocabulário e nota vazia', () => {
    const { items } = prepareItems(sample);
    const reviews = mergeReviews(items, [
      { i: 999, veredito: 'positivo', nota: 'Índice que não existe.' },
      { i: 0, veredito: 'excelente', nota: 'Veredito fora do vocabulário.' },
      { i: 1, veredito: 'positivo', nota: '   ' },
      'lixo',
      null,
    ]);
    expect(reviews.every(r => r.fonte === 'padrao')).toBe(true);
  });

  it('resposta sem lista de itens avalia tudo pelo padrão, sem quebrar', () => {
    const { items } = prepareItems(sample);
    for (const raw of [undefined, null, {}, 'texto']) {
      const reviews = mergeReviews(items, raw);
      expect(reviews).toHaveLength(sample.length);
      expect(reviews.every(r => r.fonte === 'padrao')).toBe(true);
    }
  });
});
