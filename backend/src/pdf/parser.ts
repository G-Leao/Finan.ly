import pdf from 'pdf-parse'; import { nubank, BankParser } from './nubank';
export type { RawTx, TxType, BankParser } from './nubank';
export const PARSERS: BankParser[] = [nubank]; // novos bancos: adicionar aqui
export async function parsePdf(buf: Buffer) {
  if (buf.subarray(0, 4).toString() !== '%PDF') throw Object.assign(new Error('Arquivo não é um PDF válido'), { status: 400 });
  const pages: string[] = [];
  const data = await pdf(buf, { pagerender: async (pg: any) => {
    const tc = await pg.getTextContent(); let y: number | null = null, s = '';
    for (const it of tc.items) { const ny = it.transform[5]; s += (y !== null && Math.abs(ny - y) > 2 ? '\n' : ' ') + it.str; y = ny; }
    pages.push(s); return s; } }).catch(() => { throw new Error('PDF protegido ou ilegível'); });
  const parser = PARSERS.find(p => p.detect(pages.join('\n')));
  if (!parser) throw new Error('Instituição não reconhecida');
  const { txs, warnings } = parser.parse(pages.map(p => p.replace(/ +/g, ' ').replace(/\n /g, '\n')));
  return { bank: parser.bank, pages: data.numpages, txs, warnings };
}
