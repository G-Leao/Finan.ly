import pdf from 'pdf-parse';
export type TxType = 'INCOME' | 'EXPENSE' | 'TRANSFER' | 'REFUND';
export interface RawTx { date: Date; description: string; amountCents: number; type: TxType; page: number }
export interface BankParser { bank: string; detect(text: string): boolean; parse(pages: string[]): RawTx[] }
const MONTHS = ['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'];
const nubank: BankParser = {
  bank: 'Nubank',
  detect: t => /nubank|nu pagamentos/i.test(t),
  parse(pages) {
    const out: RawTx[] = []; let cur: Date | null = null;
    pages.forEach((p, i) => { for (const raw of p.split('\n')) {
      const line = raw.trim(); if (!line) continue;
      const d = line.match(/^(\d{1,2}) (JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ) (\d{4})/i);
      if (d) { cur = new Date(Date.UTC(+d[3], MONTHS.indexOf(d[2].toUpperCase()), +d[1])); continue; }
      if (!cur || /^(total|saldo)/i.test(line)) continue;
      const m = line.match(/^(.*?)\s*(?:R\$\s*)?(-?\d{1,3}(?:\.\d{3})*,\d{2})$/);
      if (!m || !m[1]) continue;
      const cents = Math.round(parseFloat(m[2].replace(/\./g, '').replace(',', '.')) * 100);
      const desc = m[1].trim();
      const type: TxType = /mesma titularidade|própria conta/i.test(desc) ? 'TRANSFER'
        : /estorno|reembolso/i.test(desc) ? 'REFUND'
        : /recebid|depósito|salário|rendimento/i.test(desc) ? 'INCOME' : 'EXPENSE';
      out.push({ date: cur, description: desc, amountCents: Math.abs(cents), type, page: i + 1 });
    } });
    return out; } };
export const PARSERS: BankParser[] = [nubank]; // novos bancos: adicionar aqui
export async function parsePdf(buf: Buffer) {
  if (buf.subarray(0, 4).toString() !== '%PDF') throw Object.assign(new Error('Arquivo não é um PDF válido'), { status: 400 });
  const pages: string[] = [];
  const data = await pdf(buf, { pagerender: async (pg: any) => {
    const tc = await pg.getTextContent(); let y: number | null = null, s = '';
    for (const it of tc.items) { const ny = it.transform[5]; s += (y !== null && Math.abs(ny - y) > 2 ? '\n' : ' ') + it.str; y = ny; }
    pages.push(s); return s; } }).catch(() => { throw new Error('PDF protegido ou ilegível'); });
  const all = pages.join('\n');
  const parser = PARSERS.find(p => p.detect(all));
  if (!parser) throw new Error('Instituição não reconhecida');
  return { bank: parser.bank, pages: data.numpages, txs: parser.parse(pages.map(p => p.replace(/ +/g, ' ').replace(/\n /g, '\n'))) };
}
