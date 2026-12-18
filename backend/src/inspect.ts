import fs from 'fs';
import pdf from 'pdf-parse';
import { nubank } from './pdf/nubank';
import { generic } from './pdf/generic';

// uso: npm run inspect -- caminho.pdf [--mask] [--parse]
// --mask: nomes viram xxxx e dígitos viram 9, dá para colar sem expor dados. --parse: mostra como cada linha foi lida (já mascarado).
const KEEP = /^(total|de|entradas?|sa[ií]das?|transfer[eê]ncia|recebida|enviada|pelo|pix|compra|no|d[eé]bito|cr[eé]dito|saldo|do|dia|estorno|pagamento|boleto|jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez|r|fatura|vencimento|anterior|final|inicial|tarifa|saque|dep[oó]sito|c|d)$/i;
const mask = (t: string) => t.replace(/\p{L}+/gu, w => (KEEP.test(w) ? w : 'x'.repeat(w.length))).replace(/\d/g, '9');

(async () => {
  const f = process.argv[2];
  if (!f) { console.log('uso: npm run inspect -- caminho.pdf [--mask] [--parse]'); return; }
  const pages: string[] = [];
  await pdf(fs.readFileSync(f), { pagerender: async (pg: any) => {
    const tc = await pg.getTextContent(); let y: number | null = null, s = '';
    for (const it of tc.items) { const ny = it.transform[5]; s += (y !== null && Math.abs(ny - y) > 2 ? '\n' : ' ') + it.str; y = ny; }
    pages.push(s); return s; } });
  const norm = pages.map(p => p.replace(/ +/g, ' ').replace(/\n /g, '\n')); const text = norm.join('\n');
  if (process.argv.includes('--parse')) {
    const isNu = /nubank|nu pagamentos/i.test(norm[0]?.slice(0, 1200) ?? '') || (/nubank|nu pagamentos/i.test(text) && /total de entradas/i.test(text) && /^\d{1,2} (JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ) \d{4}/im.test(text));
    let r = isNu ? nubank.parse(norm) : generic.parse(norm);
    if (!r.txs.length) r = isNu ? generic.parse(norm) : nubank.parse(norm);
    console.log(`leitor: ${isNu ? 'Nubank' : 'genérico'}`);
    r.txs.forEach((t, i) => console.log(`${i + 1} | ${t.type} | ${t.reason} | ${mask(t.description)} | ${mask((t.amountCents / 100).toFixed(2).replace('.', ','))}`));
    console.log(r.warnings);
    return;
  }
  const m = process.argv.includes('--mask');
  pages.slice(0, 2).forEach((p, i) => console.log(`--- página ${i + 1} ---\n${m ? mask(p) : p}`));
})();
