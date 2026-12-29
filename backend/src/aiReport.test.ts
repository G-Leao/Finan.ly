import { describe, expect, it } from 'vitest';
import { normalizeReport, parseReport } from './aiReport';

describe('normalizeReport', () => {
  it('mantém listas de frases como vieram', () => {
    const r = normalizeReport({ resumo_financeiro: ['Você guardou 49% do que entrou.'] });
    expect(r.resumo_financeiro).toEqual(['Você guardou 49% do que entrou.']);
    expect(r.pontos_positivos).toEqual([]);
  });

  it('aceita seção como texto solto, sem quebrar a tela', () => {
    const r = normalizeReport({ resumo_financeiro: 'Saldo positivo no período.', principais_despesas: 'Moradia lidera os gastos.' });
    expect(r.resumo_financeiro).toEqual(['Saldo positivo no período.']);
    expect(r.principais_despesas).toEqual(['Moradia lidera os gastos.']);
  });

  it('aceita itens como objeto com título e descrição', () => {
    const r = normalizeReport({ recomendacoes_praticas: [{ titulo: 'Reserva', descricao: 'Guarde 10% ao mês.' }, { texto: 'Revise assinaturas.' }] });
    expect(r.recomendacoes_praticas).toEqual(['Reserva: Guarde 10% ao mês.', 'Revise assinaturas.']);
  });

  it('descarta nulos e vazios e completa as seções que faltam', () => {
    const r = normalizeReport({ pontos_atencao: [null, '', '  ', 'Gasto com lazer subiu.'], oportunidades_economia: null });
    expect(r.pontos_atencao).toEqual(['Gasto com lazer subiu.']);
    expect(r.oportunidades_economia).toEqual([]);
    expect(Object.keys(r)).toHaveLength(7);
  });

  it('resposta que não é objeto vira relatório vazio', () => {
    expect(normalizeReport('texto solto').resumo_financeiro).toEqual([]);
    expect(normalizeReport(null).resumo_financeiro).toEqual([]);
  });
});

describe('parseReport', () => {
  it('lê o JSON da IA e normaliza as seções', () => {
    const r = parseReport(JSON.stringify({ resumo_financeiro: 'Tudo certo.', pontos_positivos: ['Sem dívidas.'] }));
    expect(r.resumo_financeiro).toEqual(['Tudo certo.']);
    expect(r.pontos_positivos).toEqual(['Sem dívidas.']);
  });

  it('JSON inválido vira erro amigável, não quebra o servidor', () => {
    expect(() => parseReport('não é json')).toThrow('não consegui ler');
    expect(() => parseReport('[1,2]')).toThrow('não consegui ler');
  });
});
