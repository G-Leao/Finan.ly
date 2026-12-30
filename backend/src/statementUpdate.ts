// Atualização de extrato: compara o PDF novo (por exemplo o mês fechado) com
// as movimentações já importadas do mesmo extrato (por exemplo o mês parcial)
// e separa só o que mudou. Nada aqui grava no banco: a rota mostra a prévia,
// a pessoa confirma e só então a diferença é aplicada numa transação.
// O PDF continua só em memória, como na importação.
import { keyOf, Necessity } from './categorize';
import { Dir } from './learn';
import { Confidence } from './pdf/confidence';

export interface ExistingTx {
  id: string; date: Date; description: string; amountCents: number; type: Dir;
  category: string | null; necessity: Necessity | null; fingerprint: string;
  directionReason?: string | null; uncertain?: boolean; confidence?: Confidence | null; page?: number | null;
}
export interface IncomingTx {
  userId: string; bank: string;
  date: Date; description: string; amountCents: number; type: Dir;
  category: string | null; necessity: Necessity | null; status: 'CLASSIFIED' | 'PENDING'; page: number;
  uncertain: boolean; confidence: Confidence; directionReason: string; fingerprint: string;
}
export interface ChangedTx { existing: ExistingTx; incoming: IncomingTx; fields: string[] }
export interface StatementDiff {
  added: IncomingTx[]; changed: ChangedTx[]; removed: ExistingTx[];
  unchanged: number; keptOutside: ExistingTx[]; duplicates: IncomingTx[];
  period: { from: Date; to: Date } | null;
}

const normDesc = (d: string) => d.toLowerCase().replace(/\s+/g, ' ').trim();
const sameDay = (a: Date, b: Date) => a.getTime() === b.getTime();

// Direção corrigida pela pessoa não é sobrescrita pela leitura nova do PDF.
const userDirection = (e: ExistingTx) => e.directionReason === 'usuário';

function fieldsOf(e: ExistingTx, i: IncomingTx): string[] {
  const f: string[] = [];
  if (!sameDay(e.date, i.date)) f.push('date');
  if (normDesc(e.description) !== normDesc(i.description)) f.push('description');
  if (e.amountCents !== i.amountCents) f.push('amountCents');
  if (e.type !== i.type && !userDirection(e)) f.push('type');
  return f;
}

// Pareamento de linha corrigida: mesma descrição com valor ou data novos, ou
// mesma data e valor com descrição nova. Exige evidência forte para não casar
// duas compras diferentes parecidas.
function score(e: ExistingTx, i: IncomingTx): number {
  const descEq = normDesc(e.description) === normDesc(i.description);
  const keyEq = keyOf(e.description).length >= 3 && keyOf(e.description) === keyOf(i.description);
  const dateEq = sameDay(e.date, i.date);
  const amountEq = e.amountCents === i.amountCents;
  if (!descEq && !(dateEq && amountEq && keyEq)) return 0;
  if (descEq && !dateEq && !amountEq) return 0;
  let s = (descEq ? 50 : 30) + (dateEq ? 30 : 0) + (amountEq ? 30 : 0) + (e.type === i.type ? 10 : 0);
  if (!dateEq) s -= Math.min(20, Math.abs(e.date.getTime() - i.date.getTime()) / 86400000);
  return s;
}

export function diffStatement(existing: ExistingTx[], incoming: IncomingTx[], externalFingerprints: Set<string> = new Set()): StatementDiff {
  // Período fechado nos limites do mês do PDF novo: o extrato do mês fechado
  // fala do mês inteiro, mesmo que a primeira ou a última linha não caia no
  // dia 1 ou no último dia. Linha de outro mês nunca sai por esta atualização.
  const period = incoming.length ? (() => {
    const min = new Date(Math.min(...incoming.map(t => t.date.getTime())));
    const max = new Date(Math.max(...incoming.map(t => t.date.getTime())));
    return { from: new Date(Date.UTC(min.getUTCFullYear(), min.getUTCMonth(), 1)),
      to: new Date(Date.UTC(max.getUTCFullYear(), max.getUTCMonth() + 1, 0)) };
  })() : null;
  const changed: ChangedTx[] = []; const duplicates: IncomingTx[] = [];
  let unchanged = 0;

  // 1) Linha idêntica pela impressão digital (data, valor, descrição e
  // ocorrência). Categoria, classificação e edições da pessoa ficam como estão.
  const byFingerprint = new Map<string, ExistingTx[]>();
  for (const e of existing) byFingerprint.set(e.fingerprint, [...(byFingerprint.get(e.fingerprint) ?? []), e]);
  const usedExisting = new Set<string>(); const restIncoming: IncomingTx[] = [];
  for (const i of incoming) {
    const e = (byFingerprint.get(i.fingerprint) ?? []).find(x => !usedExisting.has(x.id));
    if (!e) { restIncoming.push(i); continue; }
    usedExisting.add(e.id);
    // Mesma impressão digital: diferença de valor, data ou descrição aqui é
    // edição da pessoa e fica. Só a direção lida de novo conta como alteração.
    const fields = e.type !== i.type && !userDirection(e) ? ['type'] : [];
    if (fields.length) changed.push({ existing: e, incoming: i, fields }); else unchanged++;
  }

  // 2) Linha corrigida no PDF fechado: casa com a antiga mais parecida.
  const restExisting = existing.filter(e => !usedExisting.has(e.id));
  const pairs: { e: ExistingTx; i: IncomingTx; s: number }[] = [];
  for (const e of restExisting) for (const i of restIncoming) { const s = score(e, i); if (s >= 60) pairs.push({ e, i, s }); }
  pairs.sort((a, b) => b.s - a.s);
  const matchedIncoming = new Set<IncomingTx>(); const duplicateExisting = new Set<string>();
  for (const { e, i } of pairs) {
    if (usedExisting.has(e.id) || matchedIncoming.has(i)) continue;
    usedExisting.add(e.id); matchedIncoming.add(i);
    const fields = fieldsOf(e, i);
    if (!fields.length) { unchanged++; continue; }
    // A linha corrigida já existe em outro extrato: não duplica aqui. A antiga
    // sai deste extrato e a nova conta como repetida ignorada.
    if (externalFingerprints.has(i.fingerprint)) { duplicates.push(i); duplicateExisting.add(e.id); continue; }
    changed.push({ existing: e, incoming: i, fields });
  }

  // 3) O que sobrou do PDF é novo, salvo repetida de outro extrato.
  const added: IncomingTx[] = [];
  for (const i of restIncoming) {
    if (matchedIncoming.has(i)) continue;
    if (externalFingerprints.has(i.fingerprint)) duplicates.push(i); else added.push(i);
  }

  // 4) O que sobrou do extrato antigo só sai se estiver dentro do período do
  // PDF novo. Fora do período fica, porque o PDF novo não fala daqueles dias.
  const removed: ExistingTx[] = []; const keptOutside: ExistingTx[] = [];
  for (const e of existing) {
    if (duplicateExisting.has(e.id)) { removed.push(e); continue; }
    if (usedExisting.has(e.id)) continue;
    if (period && e.date >= period.from && e.date <= period.to) removed.push(e); else keptOutside.push(e);
  }
  return { added, changed, removed, unchanged, keptOutside, duplicates, period };
}
