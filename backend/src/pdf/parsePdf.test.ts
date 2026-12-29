import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';

// O pdf-parse é mockado para testar a decisão do parsePdf sem PDF binário no
// repositório: cada teste entrega o texto que cada página teria.
const mock = vi.hoisted(() => ({ pages: [] as string[][], fail: false }));
vi.mock('pdf-parse', () => ({
  default: async (_buf: Buffer, opts: { pagerender: (pg: unknown) => Promise<string> }) => {
    if (mock.fail) throw new Error('senha');
    for (const items of mock.pages) {
      await opts.pagerender({
        getTextContent: async () => ({
          items: items.map((str, i) => ({ str, transform: [0, 0, 0, 0, 0, 800 - i * 20] })),
        }),
      });
    }
    return { numpages: mock.pages.length };
  },
}));
import { parsePdf } from './parser';

const pdf = Buffer.from('%PDF-1.4 conteudo ficticio');
const setPages = (...pages: string[]) => { mock.pages = pages.map(p => [p]); mock.fail = false; };

beforeEach(() => { mock.pages = []; mock.fail = false; });

describe('parsePdf, validação do arquivo', () => {
  it('recusa arquivo que não é PDF com status 400', async () => {
    await expect(parsePdf(Buffer.from('texto puro'))).rejects.toMatchObject({ status: 400, message: 'Arquivo não é um PDF válido' });
  });
  it('PDF protegido ou ilegível vira erro claro', async () => {
    mock.fail = true;
    await expect(parsePdf(pdf)).rejects.toThrow('PDF protegido por senha ou ilegível');
  });
  it('PDF escaneado sem texto pede o extrato direto do banco', async () => {
    setPages('página 1');
    await expect(parsePdf(pdf)).rejects.toThrow(/imagem \(escaneado\)/);
  });
});

describe('parsePdf, escolha do leitor', () => {
  it('cabeçalho Nubank usa o leitor dedicado', async () => {
    setPages('Nubank extrato da conta\n02 JAN 2025 Total de entradas + 1.500,00 Total de saídas - 70,40\nTotal de entradas\nTransferência recebida pelo Pix EMPRESA SA 1.500,00\nTotal de saídas\nCompra no débito Mercado 45,90\nTransferência enviada Fulano 24,50');
    const r = await parsePdf(pdf);
    expect(r.bank).toBe('Nubank');
    expect(r.pages).toBe(1);
    expect(r.txs.map(t => [t.type, t.amountCents])).toEqual([['INCOME', 150000], ['EXPENSE', 4590], ['EXPENSE', 2450]]);
  });
  it('marcas do layout Nubank fora do cabeçalho também detectam', async () => {
    const filler = 'informações gerais da conta e canais de atendimento ao cliente '.repeat(30);
    setPages(filler + '\nNU PAGAMENTOS extrato\n02 JAN 2025 Total de entradas + 100,00\nTotal de entradas\nPix recebido de Maria Exemplo 100,00');
    const r = await parsePdf(pdf);
    expect(r.bank).toBe('Nubank');
    expect(r.txs.map(t => t.type)).toEqual(['INCOME']);
  });
  it('outro banco conhecido usa o leitor genérico e mantém o nome', async () => {
    setPages('Extrato Itaú conta corrente do período de setembro\n01/09/2025 SALDO ANTERIOR 1.000,00\n02/09/2025 PIX RECEBIDO FULANO 200,00 1.200,00\n03/09/2025 COMPRA MERCADO 45,90 1.154,10');
    const r = await parsePdf(pdf);
    expect(r.bank).toBe('Itaú');
    expect(r.txs.map(t => t.type)).toEqual(['INCOME', 'EXPENSE']);
  });
  it('se o leitor dedicado lê zero linhas, tenta o genérico', async () => {
    // Data com ano de dois dígitos: o leitor Nubank não reconhece, o genérico sim.
    setPages('Nubank extrato da conta corrente do período\n02/01/25 Salário Empresa Exemplo + 3.000,00\n03/01/25 Supermercado Bom Preço - 250,00\n04/01/25 Padaria Central do Bairro - 32,50');
    const r = await parsePdf(pdf);
    expect(r.txs.map(t => [t.type, t.amountCents])).toEqual([['INCOME', 300000], ['EXPENSE', 25000], ['EXPENSE', 3250]]);
  });
});

describe('parsePdf, páginas e fixture genérica', () => {
  it('junta várias páginas e numera a página de cada movimentação', async () => {
    setPages(
      'Banco Horizonte extrato fictício da conta corrente, primeira página do período\n05/01/2026 Salário Empresa Exemplo + 3.000,00',
      'Banco Horizonte extrato fictício da conta corrente, segunda página do período\n06/01/2026 Supermercado Bom Preço - 250,00',
    );
    const r = await parsePdf(pdf);
    expect(r.pages).toBe(2);
    expect(r.txs.map(t => [t.type, t.page])).toEqual([['INCOME', 1], ['EXPENSE', 2]]);
  });
  it('itens em alturas diferentes viram linhas separadas', async () => {
    mock.pages = [[
      'Banco Horizonte extrato fictício da conta corrente do período de janeiro',
      '05/01/2026 Salário Empresa Exemplo + 3.000,00',
      '06/01/2026 Supermercado Bom Preço - 250,00',
    ]];
    const r = await parsePdf(pdf);
    expect(r.txs.map(t => t.type)).toEqual(['INCOME', 'EXPENSE']);
  });
  it('fixture fictícia do leitor genérico bate com o esperado', async () => {
    const dir = path.join(__dirname, 'fixtures', 'generico');
    const text = fs.readFileSync(path.join(dir, 'extrato-01.txt'), 'utf8');
    const exp = JSON.parse(fs.readFileSync(path.join(dir, 'extrato-01.expected.json'), 'utf8'));
    setPages(text);
    const r = await parsePdf(pdf);
    const count: Record<string, number> = {};
    r.txs.forEach(t => { count[t.type] = (count[t.type] ?? 0) + 1; });
    expect(r.bank).toBe(exp.bank);
    expect(count).toEqual(exp.types);
    expect(r.warnings.length).toBe(exp.warnings);
  });
});
