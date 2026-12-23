import { describe, it, expect } from 'vitest';
import { diffFields, revertData, Snapshot } from './history';

const base: Snapshot = { description: 'Mercado Bom', date: new Date('2026-01-05T00:00:00Z'), amountCents: 4590, type: 'EXPENSE', category: 'Alimentação', necessity: 'ESSENTIAL' };

describe('histórico de edições', () => {
  it('registra só o que mudou, com valor antigo e novo', () => {
    const d = diffFields(base, { description: 'Mercado Bom', amountCents: 5000, necessity: null });
    expect(d).toEqual([{ field: 'amountCents', oldValue: '4590', newValue: '5000' }, { field: 'necessity', oldValue: 'ESSENTIAL', newValue: null }]);
  });
  it('mesma data não conta como mudança, outra data sim', () => {
    expect(diffFields(base, { date: new Date('2026-01-05T00:00:00Z') })).toEqual([]);
    expect(diffFields(base, { date: new Date('2026-01-06T00:00:00Z') })[0].oldValue).toBe('2026-01-05T00:00:00.000Z');
  });
  it('desfazer devolve exatamente os valores antigos', () => {
    const changes = diffFields(base, { amountCents: 5000, date: new Date('2026-02-01T00:00:00Z'), necessity: null, type: 'INCOME' });
    const back = revertData(changes);
    expect(back).toEqual({ amountCents: 4590, date: base.date, necessity: 'ESSENTIAL', type: 'EXPENSE' });
  });
  it('ignora campos desconhecidos ao desfazer', () => {
    expect(revertData([{ field: 'userId', oldValue: 'x' }])).toEqual({});
  });
});
