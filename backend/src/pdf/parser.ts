import pdf from 'pdf-parse';
import { nubank, BankParser } from './nubank';
import { generic, detectBank } from './generic';
import { MAX_PDF_PAGES, assertPdfWithinLimits } from '../security';
export type { RawTx, TxType, BankParser } from './nubank';
export const PARSERS: BankParser[] = [nubank, generic]; // o genérico é o último recurso e atende qualquer banco

export async function parsePdf(buf: Buffer) {
  if (buf.subarray(0, 4).toString() !== '%PDF') throw Object.assign(new Error('Arquivo não é um PDF válido'), { status: 400 });
  const pages: string[] = [];
  const data = await pdf(buf, { pagerender: async (pg: any) => {
    if (pages.length >= MAX_PDF_PAGES) assertPdfWithinLimits(MAX_PDF_PAGES + 1, 0);
    const tc = await pg.getTextContent(); let y: number | null = null, s = '';
    for (const it of tc.items) { const ny = it.transform[5]; s += (y !== null && Math.abs(ny - y) > 2 ? '\n' : ' ') + it.str; y = ny; }
    pages.push(s); return s; } }).catch((e: any) => { if (e?.status) throw e; throw new Error('PDF protegido por senha ou ilegível'); });
  assertPdfWithinLimits(data.numpages, pages.reduce((sum, p) => sum + p.length, 0));
  if (pages.join('').replace(/\s/g, '').length < 80) throw new Error('Este PDF parece ser uma imagem (escaneado) e não tem texto para ler. Baixe o extrato em PDF direto pelo app ou site do banco.');
  const norm = pages.map(p => p.replace(/ +/g, ' ').replace(/\n /g, '\n'));
  const text = norm.join('\n'); const head = (norm[0] ?? '').slice(0, 1200);
  // Nubank: o nome no cabeçalho, ou o nome em qualquer lugar junto com as marcas do layout dele
  const isNu = /nubank|nu pagamentos/i.test(head) || (/nubank|nu pagamentos/i.test(text) && /total de entradas/i.test(text) && /^\d{1,2} (JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ) \d{4}/im.test(text));
  let bank = isNu ? 'Nubank' : detectBank(head);
  let r = isNu ? nubank.parse(norm) : generic.parse(norm);
  if (!r.txs.length) { const alt = isNu ? generic.parse(norm) : nubank.parse(norm); if (alt.txs.length) { r = alt; if (isNu) bank = detectBank(head); } }
  return { bank, pages: data.numpages, txs: r.txs, warnings: r.warnings };
}
