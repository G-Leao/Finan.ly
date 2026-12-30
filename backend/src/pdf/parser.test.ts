import { describe, it, expect } from 'vitest'; import { nubank } from './nubank';
const run = (t: string) => nubank.parse([t]);
describe('parser Nubank', () => {
  it('usa a seção entradas/saídas e fecha os totais', () => {
    const r = run('02 JAN 2025 Total de entradas + 1.500,00 Total de saídas - 70,40\nTotal de entradas\nTransferência recebida pelo Pix EMPRESA SA 1.500,00\nTotal de saídas\nCompra no débito Mercado 45,90\nTransferência enviada Fulano 24,50');
    expect(r.txs.map(t => [t.type, t.amountCents])).toEqual([['INCOME', 150000], ['EXPENSE', 4590], ['EXPENSE', 2450]]); expect(r.warnings).toEqual([]);
  });
  it('respeita sinal explícito e identifica transferência própria e estorno', () => {
    const r = run('03 FEV 2025\nSalário + 3.000,00\nNetflix - 55,90\nTransferência para mesma titularidade 500,00\nEstorno compra + 20,00');
    expect(r.txs.map(t => t.type)).toEqual(['INCOME', 'EXPENSE', 'TRANSFER', 'REFUND']);
  });
  it('transferência para conta própria fica fora dos totais', () => {
    expect(run('03 FEV 2025\nTransferência enviada - conta própria 120,00\nTransferência recebida - conta própria 120,00').txs.map(t => t.type))
      .toEqual(['TRANSFER', 'TRANSFER']);
  });
  it('separa estorno de compra de estorno de venda', () => {
    const r = run('03 FEV 2025\nEstorno de compra Loja ABC 99,90\nEstorno de venda Marketplace 150,00\nVenda estornada Cliente 80,00');
    expect(r.txs.map(t => t.type)).toEqual(['REFUND', 'EXPENSE', 'EXPENSE']);
  });
  it('não chuta direção quando não há sinal, seção ou palavra-chave', () => {
    const r = run('04 MAR 2025\nMovimentação misteriosa 10,00'); expect(r.txs[0].uncertain).toBe(true); expect(r.warnings.length).toBe(1);
  });
  it('seção do PDF vence o título de investimento', () => {
    const r = run('12 SET 2025 Total de entradas + 103,75\nTotal de entradas\nPix recebido Fulano 100,00\nAplicação Tesouro Selic 3,75\nTotal de saídas - 319,61\nTotal de saídas\nResgate de empréstimo 319,61');
    expect(r.txs.map(t => [t.type, t.amountCents, t.reason])).toEqual([
      ['INCOME', 10000, 'seção do PDF'], ['INCOME', 375, 'seção do PDF'], ['EXPENSE', 31961, 'seção do PDF'],
    ]);
    expect(r.warnings).toEqual([]);
  });
  it('avisa quando os totais não batem', () => {
    expect(run('05 MAR 2025 Total de entradas + 100,00\nTotal de entradas\nPix recebido 90,00').warnings[0]).toMatch(/diferem/);
  });
});
describe('parser Nubank, layouts alternativos', () => {
  it('valor sozinho na linha e descrição em várias linhas', () => {
    const r = run('02 JAN 2025\nTotal de entradas + 1.500,00\nTransferência recebida pelo Pix\nEMPRESA SA - CNPJ 12.345.678/0001-90\n1.500,00\nTotal de saídas - 45,90\nCompra no débito\nMercado Bom\n45,90');
    expect(r.txs.map(t => [t.type, t.amountCents])).toEqual([['INCOME', 150000], ['EXPENSE', 4590]]); expect(r.warnings).toEqual([]);
  });
  it('data dd/mm/aaaa e cabeçalhos Entradas/Saídas', () => {
    const r = run('02/01/2025\nEntradas\nPix 300,00\nSaídas\nPadaria 12,00');
    expect(r.txs.map(t => t.type)).toEqual(['INCOME', 'EXPENSE']);
  });
});
describe('parser Nubank, formato real (descrição em várias linhas)', () => {
  it('lê o tipo na 1ª linha e ignora "NU PAGAMENTOS" do banco', () => {
    const r = run('12 SET 2025 Total de entradas + 140,00\nTransferência Recebida Fulano de Tal - •••.123.456-•• -\nNU PAGAMENTOS S.A. - INSTITUIÇÃO DE PAGAMENTO (0260) Agência: 1 Conta:\n12345678-9\n100,00\nEstorno - Compra no débito Padaria 10,00\nResgate RDB 30,00\nTotal de saídas - 80,00\nCompra no débito Padaria 50,00\nAplicação RDB 30,00');
    expect(r.txs.map(t => [t.type, t.amountCents])).toEqual([['INCOME', 10000], ['REFUND', 1000], ['INCOME', 3000], ['EXPENSE', 5000], ['EXPENSE', 3000]]);
    expect(r.warnings).toEqual([]);
  });
});
