import { refundDirection, refundKind, refundType } from './refund';
export type TxType = 'INCOME' | 'EXPENSE' | 'TRANSFER' | 'REFUND';
export interface RawTx { date: Date; description: string; amountCents: number; type: TxType; page: number; uncertain?: boolean; reason?: string }
export interface ParseResult { txs: RawTx[]; warnings: string[] }
export interface BankParser { bank: string; detect(text: string): boolean; parse(pages: string[]): ParseResult }
const MONTHS = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const AMT = '(\\d{1,3}(?:\\.\\d{3})*,\\d{2})';
const toCents = (s: string) => parseInt(s.replace(/[.,]/g, ''), 10); // sem float: "1.234,56" -> 123456
const brl = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const OWN = /mesma titularidade|pr[óo]pria conta|conta pr[óo]pria|entre (minhas |suas |nossas )?contas|contas pr[óo]prias|transfer[eê]ncia interna/i;
const INVEST_TITLE = /^(resgate|aplica[cç][aã]o)/i; // aplicação sai e resgate volta: os dois entram brutos nos totais
const IN_KW = /recebid|cr[eé]dito|dep[oó]sito|sal[aá]rio|proventos|benef[ií]cio|rendimento|resgate|cashback|restitui[cç][aã]o|dividendos/i;
const OUT_KW = /enviad|pagamento|compra|d[eé]bito|boleto|saque|tarifa|fatura|mensalidade|anuidade|recarga|aplica[cç][aã]o/i;
const dateOf = (line: string): [Date, string] | null => {
  let m = line.match(/^(\d{1,2}) (JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ) (\d{4})(.*)$/i);
  if (m) return [new Date(Date.UTC(+m[3], MONTHS.indexOf(m[2].toUpperCase()), +m[1])), m[4]];
  m = line.match(/^(\d{2})\/(\d{2})\/(\d{4})(.*)$/); if (m) return [new Date(Date.UTC(+m[3], +m[2] - 1, +m[1])), m[4]];
  return null; };
export const nubank: BankParser = {
  bank: 'Nubank',
  detect: t => /nubank|nu pagamentos/i.test(t),
  parse(pages) {
    const txs: RawTx[] = []; const warnings: string[] = [];
    let cur: Date | null = null, mode: 'IN' | 'OUT' | null = null; // seção "entradas/saídas" define a direção
    let expIn = 0, expOut = 0, inSum = 0, outSum = 0, unknown = 0; let buf: string[] = []; // buf: linhas de uma descrição quebrada
    const scan = (s: string) => {
      const i = s.match(new RegExp('total de entradas\\s*\\+?\\s*' + AMT, 'i')); if (i) expIn += toCents(i[1]);
      const o = s.match(new RegExp('total de sa[ií]das\\s*[-−–]?\\s*' + AMT, 'i')); if (o) expOut += toCents(o[1]); };
    const IN_H = new RegExp('^(total de )?(entradas|cr[eé]ditos)(\\s*\\+?\\s*' + AMT + ')?$', 'i'), OUT_H = new RegExp('^(total de )?(sa[ií]das|d[eé]bitos)(\\s*[-−–]?\\s*' + AMT + ')?$', 'i');
    const LINE = new RegExp('^(.*?)\\s*(?:R\\$\\s*)?([+\\-−–])?\\s*' + AMT + '$');
    pages.forEach((p, pi) => { buf = []; for (const raw of p.split('\n')) {
      let line = raw.trim(); if (!line) continue;
      const d = dateOf(line);
      if (d) { cur = d[0]; buf = []; const rest = d[1].trim(); scan(rest); // a linha do dia já diz qual seção começa ("Total de entradas" ou "Total de saídas")
        mode = /total de entradas/i.test(rest) ? 'IN' : /total de sa[ií]das/i.test(rest) ? 'OUT' : null; if (!rest || /total de/i.test(rest)) continue; line = rest; }
      if (!cur) continue;
      if (IN_H.test(line)) { mode = 'IN'; buf = []; scan(line); continue; }
      if (OUT_H.test(line)) { mode = 'OUT'; buf = []; scan(line); continue; }
      if (/^(saldo|total)/i.test(line)) { buf = []; continue; }
      const m = line.match(LINE);
      if (!m) { buf = [...buf, line].slice(-6); continue; }
      const head = m[1].trim(); const parts = head ? [head] : buf; buf = []; // valor sozinho na linha usa as linhas de descrição acumuladas
      const desc = parts.join(' ').trim(); if (!desc) continue;
      const title = parts[0] ?? desc; // só a 1ª linha diz o que é (o resto traz banco, agência e conta: "NU PAGAMENTOS" não é pagamento)
      const cents = toCents(m[3]);
      // prioridade: seção do PDF > sinal > palavra-chave do título. Sem nenhum: não chuta.
      let dir: 'IN' | 'OUT' | null = mode, reason = mode ? 'seção do PDF' : '';
      if (!dir && m[2]) { dir = m[2] === '+' ? 'IN' : 'OUT'; reason = 'sinal'; }
      if (!dir) { const i = IN_KW.test(title), o = OUT_KW.test(title); dir = i && !o ? 'IN' : o && !i ? 'OUT' : null; if (dir) reason = 'palavra-chave'; }
      const refund = refundKind(title);
      if (refund && (!dir || reason === 'palavra-chave')) { dir = refundDirection(refund); reason = 'palavra-chave'; }
      // A seção do PDF vence o título: "Resgate de empréstimo" na seção de saídas é saída, não entrada.
      if (INVEST_TITLE.test(title) && (!dir || reason === 'palavra-chave')) { dir = /^resgate/i.test(title) ? 'IN' : 'OUT'; reason = 'palavra-chave'; }
      const type: TxType = OWN.test(desc) ? 'TRANSFER' : refund ? refundType(refund, dir) : dir === 'IN' ? 'INCOME' : 'EXPENSE';
      if (dir === 'IN') inSum += cents; else if (dir === 'OUT') outSum += cents; else if (type !== 'TRANSFER') unknown++;
      txs.push({ date: cur, description: desc, amountCents: cents, type, page: pi + 1, uncertain: !dir && type !== 'TRANSFER', reason: reason || 'indefinido' });
    } });
    if (!txs.length) warnings.push('Nenhuma movimentação reconhecida: o layout do PDF pode ser diferente do esperado.');
    if (unknown) warnings.push(`${unknown} movimentação(ões) sem direção clara (entrada ou saída): revise antes de confiar nos totais.`);
    if (expIn && expIn !== inSum) warnings.push(`Entradas lidas (${brl(inSum)}) diferem do total do extrato (${brl(expIn)}).`);
    if (expOut && expOut !== outSum) warnings.push(`Saídas lidas (${brl(outSum)}) diferem do total do extrato (${brl(expOut)}).`);
    return { txs, warnings };
  } };
