import type { RawTx, TxType, BankParser } from './nubank';
import { refundDirection, refundKind, refundType } from './refund';

// Leitor genérico: serve para extratos de qualquer banco cujo PDF tenha texto.
// A direção (entrada ou saída) é decidida, nesta ordem, por: conta do saldo > colunas débito/crédito > coluna Tipo > C/D > sinal > palavra-chave > seção do PDF.
// Se nada decidir, a linha vira "Conferir" em vez de chute.

const MON = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const NUM = '(?:\\d{1,3}(?:\\.\\d{3})+|\\d+),\\d{2}';
const AMT_RE = new RegExp('(?<![\\d.,])([-+−–])?\\s*(?:R\\$)?\\s*([-+−–])?\\s*(\\()?(' + NUM + ')(\\))?(?![\\d%])(?:\\s*(CR|DB|C|D)\\b)?', 'gi');
const BANKS: [RegExp, string][] = [
  [/nubank|nu pagamentos|nu financeira/i, 'Nubank'], [/ita[uú]/i, 'Itaú'], [/bradesco/i, 'Bradesco'], [/santander/i, 'Santander'],
  [/banco do brasil|bb\.com\.br/i, 'Banco do Brasil'], [/caixa econ[oô]mica|caixa\.gov/i, 'Caixa'], [/banco inter|inter\.co|bancointer/i, 'Inter'],
  [/c6 bank|c6bank/i, 'C6 Bank'], [/btg pactual/i, 'BTG Pactual'], [/sicredi/i, 'Sicredi'], [/sicoob/i, 'Sicoob'], [/mercado ?pago/i, 'Mercado Pago'],
  [/picpay/i, 'PicPay'], [/pagbank|pagseguro/i, 'PagBank'], [/banco original|original\.com/i, 'Original'], [/\bneon\b/i, 'Neon'], [/safra/i, 'Safra'],
  [/banrisul/i, 'Banrisul'], [/\bbrb\b/i, 'BRB'], [/will bank/i, 'Will Bank'],
];
export const detectBank = (head: string) => BANKS.find(([re]) => re.test(head))?.[1] ?? 'Extrato bancário';

const BANKWORDS = /nu pagamentos|pagamentos s\.?a\.?|institui[cç][aã]o de pagamento|\bip s\.?a\.?/gi; // nome do banco na descrição não indica a natureza
const OWN = /mesma titularidade|pr[óo]pria conta|conta pr[óo]pria|entre (minhas |suas |nossas )?contas|contas pr[óo]prias|transfer[eê]ncia interna/i;
// Coluna "Tipo" do extrato (Entrada, Saída, Despesa, Transferência própria,
// Investimento, Estorno/Devolução). Ela pode vir no fim da descrição, antes
// do valor, ou depois de Valor e Saldo, no fim da linha. Só vale quando o
// cabeçalho da tabela anuncia a coluna, para não confundir com descrição comum.
const TIPO_H = /\b(descri[çc][aã]o|hist[óo]rico|lan[çc]amentos?)\b.*(?:\btipo\b.*\bvalor\b|\bvalor\b.*\btipo\b)/i;
const TIPO_LABEL = 'transfer[êe]ncia\\s+(?:pr[óo]pria|recebida|enviada)|estorno\\s*\\/\\s*devolu[çc][aã]o|estorno|devolu[çc][aã]o|investimento|despesa|entrada|sa[íi]da|cr[ée]dito|d[ée]bito';
const TIPO = new RegExp('\\s+(' + TIPO_LABEL + ')$', 'i');
// Aplicação sai da conta e resgate volta para ela: os dois entram brutos nos
// totais, como no resumo do extrato, em vez de sumirem como transferência.
const INVEST_TITLE = /^(resgate|aplica[cç][aã]o)/i;
const IN_KW = /\b(recebid[oa]s?|cr[eé]dito( em conta| de sal[aá]rio)?|dep[oó]sito|sal[aá]rio|proventos?|benef[ií]cio|rendimentos?|resgate|reembolso|estorno|cashback|restitui[cç][aã]o|dividendos?|juros recebidos|pix (de|recebido)|transfer[eê]ncia recebida|ted recebida|doc recebido)\b/i;
const OUT_KW = /\b(enviad[oa]s?|pagamento|pgto|compra|d[eé]bito( autom[aá]tico| em conta)?|saque|tarifa|boleto|fatura|mensalidade|anuidade|recarga|iof|aplica[cç][aã]o|pix (para|enviado)|transfer[eê]ncia (para|enviada)|ted enviada|doc enviado)\b/i;
const IN_H = new RegExp('^(?:total (?:de |dos )?)?(?:entradas|cr[eé]ditos|receitas)(?:\\s*[:\\-]?\\s*[-+]?\\s*(?:R\\$)?\\s*' + NUM + ')?$', 'i');
const OUT_H = new RegExp('^(?:total (?:de |dos )?)?(?:sa[ií]das|d[eé]bitos|despesas)(?:\\s*[:\\-]?\\s*[-+−–]?\\s*(?:R\\$)?\\s*' + NUM + ')?$', 'i');

interface Amt { cents: number; neg: boolean; pos: boolean; cd: 'C' | 'D' | null }
function amounts(line: string): (Amt & { start: number })[] {
  const out: (Amt & { start: number })[] = []; AMT_RE.lastIndex = 0; let m: RegExpExecArray | null;
  while ((m = AMT_RE.exec(line))) {
    const sign = m[1] || m[2] || ''; const c = (m[6] ?? '').toUpperCase();
    out.push({ cents: parseInt(m[4].replace(/[.,]/g, ''), 10), neg: !!(m[3] && m[5]) || /[-−–]/.test(sign), pos: sign === '+',
      cd: c === 'C' || c === 'CR' ? 'C' : c === 'D' || c === 'DB' ? 'D' : null, start: m.index });
  }
  return out;
}
const signed = (a: Amt) => (a.neg || a.cd === 'D' ? -a.cents : a.cents);
const mk = (y: number, mo: number, d: number, rest: string): [Date, string] | null => (mo >= 1 && mo <= 12 && d >= 1 && d <= 31 ? [new Date(Date.UTC(y, mo - 1, d)), rest.trim()] : null);
function dateOf(line: string, year: number): [Date, string] | null {
  let m = line.match(/^(\d{2})[\/.-](\d{2})[\/.-](\d{4}|\d{2})\b(.*)$/);
  if (m) return mk(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1], m[4]);
  m = line.match(/^(\d{2})\/(\d{2})\b(?!\/)(.*)$/); if (m) return mk(year, +m[2], +m[1], m[3]);
  m = line.match(/^(\d{1,2})\s+(?:de\s+)?(JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ)[A-Z]*\.?(?:\s+(?:de\s+)?(\d{4}))?(.*)$/i);
  if (m) return mk(m[3] ? +m[3] : year, MON.indexOf(m[2].toUpperCase()) + 1, +m[1], m[4]);
  return null;
}
function docYear(text: string) {
  const c = new Map<number, number>();
  for (const m of text.matchAll(/\b\d{2}[\/.-]\d{2}[\/.-](20\d{2})\b/g)) c.set(+m[1], (c.get(+m[1]) ?? 0) + 1);
  const top = [...c].sort((a, b) => b[1] - a[1])[0];
  return top ? top[0] : new Date().getFullYear();
}
const brl = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const generic: BankParser = {
  bank: 'Extrato bancário',
  detect: () => true, // último recurso: tenta qualquer PDF com texto
  parse(pages) {
    const text = pages.join('\n'); const year = docYear(text);
    const card = /fatura/i.test(text.slice(0, 1500)) && /(vencimento|pagamento m[ií]nimo)/i.test(text); // fatura: compra positiva, pagamento negativo
    const txs: RawTx[] = []; const warnings: string[] = [];
    let cur: Date | null = null, mode: 'IN' | 'OUT' | null = null, prevBal: number | null = null, pend: string[] = [], tipoCol = false;
    let expIn = 0, expOut = 0, inSum = 0, outSum = 0, unknown = 0;
    const totals = (s: string) => {
      const i = s.match(new RegExp('total (?:de |dos )?(?:entradas|cr[eé]ditos|receitas)\\D{0,12}(' + NUM + ')', 'i')); if (i) expIn += parseInt(i[1].replace(/[.,]/g, ''), 10);
      const o = s.match(new RegExp('total (?:de |dos )?(?:sa[ií]das|d[eé]bitos|despesas)\\D{0,12}(' + NUM + ')', 'i')); if (o) expOut += parseInt(o[1].replace(/[.,]/g, ''), 10);
    };
    pages.forEach((p, pi) => { pend = []; for (const raw of p.split('\n')) {
      const line = raw.trim().replace(/\s+/g, ' '); if (!line) continue;
      totals(line);
      const d = dateOf(line, year); let rest = line; const hasDate = !!d;
      if (d) { cur = d[0]; rest = d[1]; pend = []; }
      if (TIPO_H.test(rest)) { tipoCol = true; pend = []; continue; }
      if (IN_H.test(rest)) { mode = 'IN'; pend = []; continue; }
      if (OUT_H.test(rest)) { mode = 'OUT'; pend = []; continue; }
      // Resumo do período no topo da página ("Saídas R$ X Saldo final R$ Y")
      // não é movimentação: sem descartar, o total do mês vira uma transação
      // fantasma herdando a data do último lançamento da página anterior.
      if (/^(entradas|sa[ií]das|cr[eé]ditos|d[eé]bitos|receitas|despesas)\b.*\bsaldo\s+(inicial|final|anterior)\b/i.test(rest)) { pend = []; continue; }
      if (/^saldo\s+(anterior|inicial|final|do dia|em \d)/i.test(rest)) { const a = amounts(rest); if (a.length) prevBal = signed(a[0]); pend = []; continue; }
      if (/^(saldo|total|subtotal|limite|pagamento m[ií]nimo|valor total|resumo)\b/i.test(rest)) { pend = []; continue; }
      if (!cur) continue;
      const as = amounts(rest);
      if (!as.length) { if (rest) pend = [...pend, rest].slice(-4); continue; }
      const before = rest.slice(0, as[0].start).trim();
      let desc = (hasDate ? before : [...pend, before].join(' ')).replace(/\s*R\$\s*$/, '').replace(/[-–:]+\s*$/, '').trim() || 'Sem descrição';
      pend = [];
      // Rótulo da coluna Tipo: sai da descrição e vira evidência forte de direção.
      // Na ordem Valor, Saldo, Tipo ele vem depois dos valores, no fim da linha.
      let tipo: { dir?: 'IN' | 'OUT'; transfer?: boolean; refund?: boolean } | null = null;
      if (tipoCol && !card) {
        const tm = desc.match(TIPO);
        const tail = tm ? null : rest.match(TIPO);
        const label = (tm?.[1] ?? tail?.[1])?.toLowerCase();
        if (label) {
          tipo = /pr[óo]pria/.test(label) ? { transfer: true }
            : /recebida/.test(label) ? { dir: 'IN', transfer: true }
            : /enviada/.test(label) ? { dir: 'OUT', transfer: true }
            : /estorno|devolu/.test(label) ? { dir: 'IN', refund: true }
            : /investimento/.test(label) ? {}
            : /entrada|cr[ée]dito/.test(label) ? { dir: 'IN' } : { dir: 'OUT' };
          if (tm) desc = desc.slice(0, tm.index).trim() || 'Sem descrição';
        }
      }
      const clean = desc.replace(BANKWORDS, ' ');
      let v = as[0]; const bal = as.length >= 2 ? as[as.length - 1] : undefined;
      let dir: 'IN' | 'OUT' | null = null, reason = '';
      if (card) {
        const credit = v.neg || /pagamento (recebido|efetuado)|pgto|estorno|cr[eé]dito/i.test(clean);
        dir = credit ? 'IN' : 'OUT'; reason = 'fatura';
      } else {
        if (as.length === 3) { // colunas: débito, crédito, saldo
          if (as[0].cents > 0 && as[1].cents === 0) { v = as[0]; dir = 'OUT'; reason = 'coluna'; }
          else if (as[1].cents > 0 && as[0].cents === 0) { v = as[1]; dir = 'IN'; reason = 'coluna'; }
        }
        if (!dir && bal && prevBal !== null) { // conta do saldo: a mais confiável, pois é verificada
          const b = signed(bal);
          if (Math.abs(prevBal + v.cents - b) <= 1) { dir = 'IN'; reason = 'saldo'; } else if (Math.abs(prevBal - v.cents - b) <= 1) { dir = 'OUT'; reason = 'saldo'; }
        }
        if (!dir && tipo?.dir) { dir = tipo.dir; reason = 'coluna tipo'; }
        if (!dir && v.cd) { dir = v.cd === 'C' ? 'IN' : 'OUT'; reason = 'C/D'; }
        if (!dir && (v.neg || v.pos)) { dir = v.neg ? 'OUT' : 'IN'; reason = 'sinal'; }
        if (!dir) { const i = IN_KW.test(clean), o = OUT_KW.test(clean); if (i !== o) { dir = i ? 'IN' : 'OUT'; reason = 'palavra-chave'; } }
        if (!dir && mode) { dir = mode; reason = 'seção do PDF'; }
      }
      const refund = refundKind(clean);
      if (!card && refund && (!dir || reason === 'palavra-chave')) { dir = refundDirection(refund); reason = 'palavra-chave'; }
      // A seção do PDF vence o título: "Resgate de empréstimo" na seção de saídas é saída, não entrada.
      if (!card && INVEST_TITLE.test(clean) && (!dir || reason === 'palavra-chave')) {
        dir = /^resgate/i.test(clean) ? 'IN' : 'OUT'; reason = 'palavra-chave';
      }
      if (!reason && tipo?.transfer) reason = 'coluna tipo';
      if (bal) prevBal = signed(bal);
      const type: TxType = card && dir === 'IN' ? (/pagamento|pgto/i.test(clean) ? 'TRANSFER' : 'REFUND')
        : tipo?.transfer || OWN.test(clean) ? 'TRANSFER'
        : refund ? refundType(refund, dir) : tipo?.refund ? 'REFUND' : dir === 'IN' ? 'INCOME' : 'EXPENSE';
      // Transferência entre contas próprias não é receita nem despesa: fora dos totais.
      if (type === 'INCOME' || type === 'REFUND') inSum += v.cents; else if (type === 'EXPENSE' && dir) outSum += v.cents;
      if (!dir && type !== 'TRANSFER') unknown++;
      txs.push({ date: cur, description: desc.slice(0, 200), amountCents: v.cents, type, page: pi + 1, uncertain: !dir && type !== 'TRANSFER', reason: reason || 'indefinido' });
    } });
    if (!txs.length) warnings.push('Nenhuma movimentação reconhecida. Se o PDF for uma foto ou digitalização, baixe o extrato em PDF direto pelo app ou site do banco.');
    if (unknown) warnings.push(`${unknown} movimentação(ões) sem direção clara (entrada ou saída): confira na revisão.`);
    if (txs.length > 5 && unknown / txs.length > 0.4) warnings.push('Este formato de extrato só foi lido em parte. Confira os valores com atenção.');
    if (expIn && expIn !== inSum) warnings.push(`Entradas lidas (${brl(inSum)}) diferem do total do extrato (${brl(expIn)}).`);
    if (expOut && expOut !== outSum) warnings.push(`Saídas lidas (${brl(outSum)}) diferem do total do extrato (${brl(expOut)}).`);
    return { txs, warnings };
  },
};
