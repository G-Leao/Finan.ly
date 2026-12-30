import { describe, it, expect } from 'vitest';
import { generic } from './generic';
const run = (t: string) => generic.parse([t]);
const pick = (t: string) => run(t).txs.map(x => [x.type, x.amountCents, x.reason]);
describe('parser genérico', () => {
  it('usa a conta do saldo para achar entrada e saída', () => {
    expect(pick('Extrato Itaú\n01/09/2025 SALDO ANTERIOR 1.000,00\n02/09/2025 PIX RECEBIDO FULANO 200,00 1.200,00\n03/09/2025 COMPRA MERCADO 45,90 1.154,10\n05/09/2025 TARIFA CESTA 29,90 1.124,20'))
      .toEqual([['INCOME', 20000, 'saldo'], ['EXPENSE', 4590, 'saldo'], ['EXPENSE', 2990, 'saldo']]);
  });
  it('entende sufixo C/D', () => { expect(pick('10/09/2025 DEPOSITO 500,00 C\n11/09/2025 PAGAMENTO BOLETO 120,00 D').map(x => x[0])).toEqual(['INCOME', 'EXPENSE']); });
  it('entende colunas débito, crédito e saldo', () => {
    expect(pick('12/09/2025 ENVIO JOAO 50,00 0,00 950,00\n13/09/2025 ACERTO 0,00 3.000,00 3.950,00').map(x => [x[0], x[1], x[2]])).toEqual([['EXPENSE', 5000, 'coluna'], ['INCOME', 300000, 'coluna']]);
  });
  it('valor sozinho na linha usa a descrição de cima', () => { expect(run('15/09/2025 PIX RECEBIDO MARIA\n80,00').txs.map(x => [x.type, x.amountCents])).toEqual([['INCOME', 8000]]); });
  it('não chuta quando não há pista', () => { const r = run('14/09/2025 MOVIMENTO XYZ 10,00'); expect(r.txs[0].uncertain).toBe(true); expect(r.warnings.length).toBe(1); });
  it('fatura de cartão: compra é saída e pagamento é transferência', () => {
    expect(pick('Fatura Cartão Vencimento 10/10/2025\n12 SET LOJA ABC 99,90\n15 SET PAGAMENTO EFETUADO -500,00').map(x => x[0])).toEqual(['EXPENSE', 'TRANSFER']);
  });
  it('reconhece benefício, cashback e débito automático pela descrição', () => {
    expect(pick('10/09/2025 BENEFICIO INSS 1.500,00\n11/09/2025 CASHBACK CARTAO 25,00\n12/09/2025 DEBITO AUTOMATICO ENERGIA 180,00\n13/09/2025 MENSALIDADE ACADEMIA 99,00').map(x => x[0]))
      .toEqual(['INCOME', 'INCOME', 'EXPENSE', 'EXPENSE']);
  });
  it('ignora nome do banco na descrição', () => { expect(run('16/09/2025 PIX RECEBIDO NU PAGAMENTOS SA 30,00').txs[0].type).toBe('INCOME'); });
  it('separa estorno de compra de estorno de venda', () => {
    expect(pick('17/09/2025 ESTORNO DE COMPRA LOJA ABC 99,90\n18/09/2025 ESTORNO DE VENDA MARKETPLACE 150,00\n19/09/2025 VENDA ESTORNADA CLIENTE 80,00\n20/09/2025 REEMBOLSO COMPRA FARMACIA 35,00').map(x => x[0]))
      .toEqual(['REFUND', 'EXPENSE', 'EXPENSE', 'REFUND']);
  });
  it('usa a coluna Tipo como evidência forte e limpa a descrição', () => {
    const r = run('Data Descrição Tipo Valor\n14/07/2026 Venda de eletrônico usado Entrada R$ 480,00\n15/07/2026 Aluguel Saída -R$ 950,00\n16/07/2026 Reembolso de compra Estorno/Devolução R$ 59,90\n17/07/2026 Acerto com irmão Transferência recebida R$ 300,00\n18/07/2026 Acerto com irmão Transferência enviada -R$ 300,00');
    expect(r.txs.map(x => [x.type, x.reason, x.description])).toEqual([
      ['INCOME', 'coluna tipo', 'Venda de eletrônico usado'],
      ['EXPENSE', 'coluna tipo', 'Aluguel'],
      ['REFUND', 'coluna tipo', 'Reembolso de compra'],
      ['TRANSFER', 'coluna tipo', 'Acerto com irmão'],
      ['TRANSFER', 'coluna tipo', 'Acerto com irmão'],
    ]);
    expect(r.warnings).toEqual([]);
  });
  it('sem cabeçalho de coluna Tipo, palavra solta na descrição não vira evidência', () => {
    expect(run('14/09/2025 TAXA DE ENTRADA 50,00').txs[0].reason).not.toBe('coluna tipo');
  });
  it('transferência entre minhas contas é transferência própria, não receita nem despesa', () => {
    expect(pick('15/01/2026 Transferência entre minhas contas - conta poupança -R$ 300,00\n15/01/2026 Transferência entre minhas contas - conta corrente R$ 300,00').map(x => x[0]))
      .toEqual(['TRANSFER', 'TRANSFER']);
  });
  it('resumo mensal não vira transação e saldo inicial é o primeiro valor da linha', () => {
    const r = run([
      'Saldo inicial R$ 1.000,00 Entradas R$ 2.170,00',
      'Saídas R$ 220,00 Saldo final R$ 2.950,00',
      'Data Descrição Valor Saldo Tipo',
      '05/01/2026 PIX RECEBIDO - PAGAMENTO R$ 2.000,00 R$ 3.000,00 Entrada',
      '16/01/2026 TRANSFERÊNCIA ENVIADA - CONTA PRÓPRIA -R$ 120,00 R$ 2.880,00 Transferência própria',
      '17/01/2026 TRANSFERÊNCIA RECEBIDA - CONTA PRÓPRIA R$ 120,00 R$ 3.000,00 Transferência própria',
      '25/01/2026 APLICAÇÃO RDB - RESERVA -R$ 100,00 R$ 2.900,00 Investimento',
      '26/01/2026 RESGATE RDB - RESERVA R$ 50,00 R$ 2.950,00 Investimento',
      'Saldo inicial R$ 2.950,00 Entradas R$ 10,00',
      'Saídas R$ 5,00 Saldo final R$ 2.955,00',
      'Data Descrição Valor Saldo Tipo',
      '05/02/2026 PIX RECEBIDO - PAGAMENTO R$ 10,00 R$ 2.960,00 Entrada',
    ].join('\n'));
    expect(r.txs.map(x => x.type)).toEqual(['INCOME', 'TRANSFER', 'TRANSFER', 'EXPENSE', 'INCOME', 'INCOME']);
    expect(r.txs.every(x => !x.uncertain)).toBe(true);
    expect(r.warnings).toEqual([]);
  });
  it('usa a coluna Tipo depois do valor, com despesa, transferência própria e investimento bruto', () => {
    const r = run([
      'Data Descrição Valor Tipo',
      '14/07/2026 Venda de eletrônico usado R$ 480,00 Entrada',
      '15/07/2026 Aluguel -R$ 950,00 Despesa',
      '16/07/2026 Acerto comigo mesmo R$ 300,00 Transferência própria',
      '17/07/2026 Aplicação RDB -R$ 100,00 Investimento',
      '18/07/2026 Resgate RDB R$ 40,00 Investimento',
    ].join('\n'));
    expect(r.txs.map(x => [x.type, x.description])).toEqual([
      ['INCOME', 'Venda de eletrônico usado'],
      ['EXPENSE', 'Aluguel'],
      ['TRANSFER', 'Acerto comigo mesmo'],
      ['EXPENSE', 'Aplicação RDB'],
      ['INCOME', 'Resgate RDB'],
    ]);
    expect(r.warnings).toEqual([]);
  });
  it('seção do PDF vence o título de investimento', () => {
    const r = run('Saídas\n12/09/2025 Resgate de empréstimo pagamento 319,61');
    expect(r.txs.map(x => [x.type, x.amountCents, x.reason])).toEqual([['EXPENSE', 31961, 'seção do PDF']]);
  });
  it('estorno genérico segue a evidência forte do saldo', () => {
    expect(pick('Extrato Banco Exemplo\n01/09/2025 SALDO ANTERIOR 1.000,00\n02/09/2025 ESTORNO LOJA ABC 50,00 1.050,00\n03/09/2025 ESTORNO PLATAFORMA 70,00 980,00').map(x => x[0]))
      .toEqual(['REFUND', 'EXPENSE']);
  });
});
