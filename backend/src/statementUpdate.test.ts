import { describe, it, expect } from 'vitest';
import { diffStatement, ExistingTx, IncomingTx } from './statementUpdate';
import { Dir } from './learn';

const d = (s: string) => new Date(`${s}T00:00:00Z`);
let seq = 0;
const fp = (date: string, amountCents: number, description: string, n = 1) => `${date}|${amountCents}|${description.toLowerCase()}|${n}`;
const ex = (date: string, amountCents: number, description: string, type: Dir = 'EXPENSE', extra: Partial<ExistingTx> = {}): ExistingTx => ({
  id: `e${++seq}`, date: d(date), description, amountCents, type, category: 'Outros', necessity: type === 'EXPENSE' ? 'NON_ESSENTIAL' : null,
  fingerprint: fp(date, amountCents, description), directionReason: 'seção do PDF', ...extra });
const inc = (date: string, amountCents: number, description: string, type: Dir = 'EXPENSE', extra: Partial<IncomingTx> = {}): IncomingTx => ({
  userId: 'u1', bank: 'Nubank',
  date: d(date), description, amountCents, type, category: 'Outros', necessity: type === 'EXPENSE' ? 'NON_ESSENTIAL' : null,
  status: 'PENDING', page: 1, uncertain: false, confidence: 'HIGH', directionReason: 'seção do PDF',
  fingerprint: fp(date, amountCents, description), ...extra });

describe('atualização de extrato', () => {
  it('mês fechado por cima do parcial: só entram os dias novos', () => {
    const existing = [ex('2026-12-01', 10000, 'Mercado'), ex('2026-12-29', 5000, 'Padaria')];
    const incoming = [inc('2026-12-01', 10000, 'Mercado'), inc('2026-12-29', 5000, 'Padaria'), inc('2026-12-30', 7000, 'Farmácia'), inc('2026-12-31', 200000, 'Salário', 'INCOME')];
    const diff = diffStatement(existing, incoming);
    expect(diff.added.map(t => t.description)).toEqual(['Farmácia', 'Salário']);
    expect(diff.changed).toEqual([]); expect(diff.removed).toEqual([]); expect(diff.unchanged).toBe(2);
  });

  it('valor corrigido casa com a linha antiga em vez de duplicar', () => {
    const diff = diffStatement([ex('2026-12-10', 4590, 'Mercado Bom')], [inc('2026-12-10', 5000, 'Mercado Bom')]);
    expect(diff.added).toEqual([]); expect(diff.removed).toEqual([]);
    expect(diff.changed).toHaveLength(1); expect(diff.changed[0].fields).toEqual(['amountCents']);
  });

  it('direção corrigida na mesma linha conta como alteração', () => {
    const diff = diffStatement([ex('2026-12-10', 15445, 'Resgate de empréstimo', 'INCOME')], [inc('2026-12-10', 15445, 'Resgate de empréstimo', 'EXPENSE')]);
    expect(diff.changed).toHaveLength(1); expect(diff.changed[0].fields).toEqual(['type']);
  });

  it('direção que a pessoa corrigiu não é sobrescrita', () => {
    const diff = diffStatement(
      [ex('2026-12-10', 15445, 'Resgate de empréstimo', 'EXPENSE', { directionReason: 'usuário' })],
      [inc('2026-12-10', 15445, 'Resgate de empréstimo', 'INCOME')]);
    expect(diff.changed).toEqual([]); expect(diff.unchanged).toBe(1);
  });

  it('edição da pessoa em linha idêntica fica como está', () => {
    const diff = diffStatement(
      [ex('2026-12-10', 9999, 'Mercado Bom', 'EXPENSE', { fingerprint: fp('2026-12-10', 4590, 'Mercado Bom'), category: 'Alimentação' })],
      [inc('2026-12-10', 4590, 'Mercado Bom')]);
    expect(diff.changed).toEqual([]); expect(diff.unchanged).toBe(1);
  });

  it('linha que sumiu dentro do período sai; fora do período fica', () => {
    const existing = [ex('2026-11-30', 1000, 'Antiga'), ex('2026-12-05', 2000, 'Sumiu'), ex('2026-12-10', 3000, 'Fica')];
    const incoming = [inc('2026-12-10', 3000, 'Fica'), inc('2026-12-31', 4000, 'Nova')];
    const diff = diffStatement(existing, incoming);
    expect(diff.removed.map(t => t.description)).toEqual(['Sumiu']);
    expect(diff.keptOutside.map(t => t.description)).toEqual(['Antiga']);
    expect(diff.added.map(t => t.description)).toEqual(['Nova']);
  });

  it('repetir o mesmo PDF não muda nada', () => {
    const existing = [ex('2026-12-01', 10000, 'Mercado'), ex('2026-12-02', 20000, 'Salário', 'INCOME')];
    const incoming = [inc('2026-12-01', 10000, 'Mercado'), inc('2026-12-02', 20000, 'Salário', 'INCOME')];
    const diff = diffStatement(existing, incoming);
    expect(diff.added).toEqual([]); expect(diff.changed).toEqual([]); expect(diff.removed).toEqual([]); expect(diff.unchanged).toBe(2);
  });

  it('duas linhas iguais: se o PDF fechado traz uma só, uma sai', () => {
    const a = ex('2026-12-10', 1500, 'Café'); const b = ex('2026-12-10', 1500, 'Café', 'EXPENSE', { fingerprint: fp('2026-12-10', 1500, 'Café', 2) });
    const diff = diffStatement([a, b], [inc('2026-12-10', 1500, 'Café'), inc('2026-12-11', 900, 'Ônibus')]);
    expect(diff.unchanged).toBe(1); expect(diff.removed.map(t => t.id)).toEqual([b.id]);
  });

  it('linha nova que já existe em outro extrato é repetida ignorada', () => {
    const nova = inc('2026-12-30', 7000, 'Farmácia');
    const diff = diffStatement([ex('2026-12-01', 10000, 'Mercado')], [inc('2026-12-01', 10000, 'Mercado'), nova], new Set([nova.fingerprint]));
    expect(diff.added).toEqual([]); expect(diff.duplicates).toEqual([nova]);
  });

  it('data corrigida casa pela descrição e pelo valor', () => {
    const diff = diffStatement([ex('2026-12-10', 4590, 'Mercado Bom')], [inc('2026-12-11', 4590, 'Mercado Bom')]);
    expect(diff.changed).toHaveLength(1); expect(diff.changed[0].fields).toEqual(['date']);
    expect(diff.added).toEqual([]); expect(diff.removed).toEqual([]);
  });
});
