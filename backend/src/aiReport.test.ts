import { describe, expect, it } from 'vitest';
import { normalizeReport, parseAnalysis, parseReport } from './aiReport';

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
    expect(Object.keys(r)).toHaveLength(8);
  });

  it('aceita relatório embrulhado e chaves fora do formato pedido', () => {
    const r = normalizeReport({ relatorio: { resumoFinanceiro: 'Saldo positivo.', topExpenses: ['Moradia'], 'pontos-de-atenção': 'Lazer subiu.', recommendations: [{ title: 'Reserva', text: 'Guarde 10% ao mês.' }] } });
    expect(r.resumo_financeiro).toEqual(['Saldo positivo.']);
    expect(r.principais_despesas).toEqual(['Moradia']);
    expect(r.pontos_atencao).toEqual(['Lazer subiu.']);
    expect(r.recomendacoes_praticas).toEqual(['Reserva: Guarde 10% ao mês.']);
  });

  it('preserva texto útil quando todas as chaves são desconhecidas', () => {
    const r = normalizeReport({ diagnostico: ['Você guardou metade do que entrou.'], observacao: 'Assinaturas merecem revisão.' });
    expect(r.resumo_financeiro).toEqual(['Você guardou metade do que entrou.', 'Assinaturas merecem revisão.']);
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

  it('aceita JSON dentro de bloco de código e texto ao redor', () => {
    const r = parseReport('Segue a análise:\n```json\n{"summary":"Tudo certo."}\n```');
    expect(r.resumo_financeiro).toEqual(['Tudo certo.']);
  });

  it('relatório sem nenhuma frase vira erro amigável, não tela vazia', () => {
    expect(() => parseReport('{"resumo_financeiro":[],"pontos_positivos":null}')).toThrow('resposta vazia');
  });

  it('JSON inválido vira erro amigável, não quebra o servidor', () => {
    expect(() => parseReport('não é json')).toThrow('não consegui ler');
    expect(() => parseReport('[1,2]')).toThrow('não consegui ler');
  });
});

describe('parseAnalysis', () => {
  it('separa a avaliação geral e os itens de cada lançamento', () => {
    const parsed = parseAnalysis(JSON.stringify({
      avaliacao_geral: ['Entradas recorrentes sustentam o período.'],
      resumo_financeiro: ['Sobra positiva.'],
      itens: [{ i: 0, veredito: 'positivo', nota: 'Entrada recorrente.' }],
    }));
    expect(parsed.report.avaliacao_geral).toEqual(['Entradas recorrentes sustentam o período.']);
    expect(parsed.itens).toEqual([{ i: 0, veredito: 'positivo', nota: 'Entrada recorrente.' }]);
  });

  it('aceita itens com outro nome de chave e sem itens não quebra', () => {
    expect(parseAnalysis('{"resumo_financeiro":["Ok."],"lancamentos":[]}').itens).toEqual([]);
    expect(parseAnalysis('{"resumo_financeiro":["Ok."]}').itens).toBeUndefined();
  });
});
