import { Router } from 'express'; import multer from 'multer'; import crypto from 'crypto'; import { z } from 'zod';
import { prisma } from './db'; import { parsePdf } from './pdf/parser'; import { suggest, keyOf, Necessity } from './categorize';
import { diffFields, revertData, Snapshot } from './history'; import { applyLearned, shouldLearn, Dir } from './learn';
import { classifyDirections, directionAiEnabled } from './directionAi';
import { aggregateSummary } from './summary';
import { diffStatement } from './statementUpdate';
import { safeFileName, uploadTotalExceeds } from './security';
export const api = Router();
const up = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15e6, files: 36, fields: 10, fieldSize: 1024, parts: 46 },
  fileFilter: (_r, f, cb) => cb(null, f.mimetype === 'application/pdf') });
const uid = (req: any): string => req.userId;
const TYPES = ['INCOME','EXPENSE','TRANSFER','REFUND'] as const;
const NEC = z.enum(['ESSENTIAL', 'NON_ESSENTIAL']).nullable();
const blank = (v: unknown) => (v === '' ? undefined : v); // campo vazio de formulário conta como "não enviado"
const changeShape = { date: z.preprocess(blank, z.coerce.date().optional()), amount: z.preprocess(blank, z.number().positive().max(1e9).optional()), category: z.preprocess(blank, z.string().max(40).optional()), description: z.preprocess(blank, z.string().max(200).optional()), type: z.preprocess(blank, z.enum(TYPES).optional()), necessity: z.preprocess(blank, NEC.optional()) };
type Change = { date?: Date; amount?: number; category?: string; description?: string; type?: typeof TYPES[number]; necessity?: Necessity | null };
const snap = (t: any): Snapshot => ({ description: t.description, date: t.date, amountCents: t.amountCents, type: t.type, category: t.category, necessity: t.necessity });
async function editTx(userId: string, cur: any, data: Record<string, any>) { // grava a edição e o histórico juntos: o que mudou, com o valor antigo
  const changes = diffFields(snap(cur), data as Partial<Snapshot>); const batchId = crypto.randomUUID();
  const [up] = await prisma.$transaction([prisma.transaction.update({ where: { id: cur.id }, data }),
    ...(changes.length ? [prisma.transactionEdit.createMany({ data: changes.map(c => ({ userId, transactionId: cur.id, batchId, ...c })) })] : [])]);
  return up; }
async function applyChange(userId: string, cur: any, b: Change) { // só despesa tem Essencial/Não essencial; correção do usuário vira preferência
  const type = b.type ?? cur.type; const category = b.category ?? cur.category;
  const necessity = type === 'EXPENSE' ? (b.necessity !== undefined ? b.necessity : cur.necessity) : null;
  const typeChanged = !!b.type && b.type !== cur.type;
  const up = await editTx(userId, cur, { description: b.description ?? cur.description, date: b.date ?? cur.date, amountCents: b.amount !== undefined ? Math.round(b.amount * 100) : cur.amountCents, type, category, necessity,
    status: category ? 'CLASSIFIED' : 'PENDING', uncertain: b.type ? false : cur.uncertain, ...(typeChanged ? { confidence: 'HIGH' as const, directionReason: 'usuário' } : {}) });
  if (typeChanged && cur.source === 'PDF' && shouldLearn(cur.directionReason)) { const key = keyOf(up.description); // aprende a direção só onde o extrato não dava evidência
    if (key.length >= 3) await prisma.directionPref.upsert({ where: { userId_key: { userId, key } }, update: { type }, create: { userId, key, type } }); }
  if (type === 'EXPENSE' && category && necessity) { const key = keyOf(up.description);
    if (key.length >= 3) await prisma.preference.upsert({ where: { userId_key: { userId, key } }, update: { category, necessity }, create: { userId, key, category, necessity } }); }
  if (type === 'EXPENSE' && category && necessity && up.statementId) { // mesmo estabelecimento no mesmo extrato: classifica junto
    const key = keyOf(up.description); const same = (await prisma.transaction.findMany({ where: { userId, statementId: up.statementId, type: 'EXPENSE', necessity: null, id: { not: up.id } } }))
      .filter((t: any) => keyOf(t.description) === key);
    for (const t of same) await editTx(userId, t, { category, necessity, status: 'CLASSIFIED' }); }
  return up; }
// Prepara as linhas lidas do PDF do mesmo jeito na importação e na
// atualização de extrato: direção aprendida, IA só onde falta evidência forte
// (sem chave ou com falha, vale a regra local) e sugestão de categoria.
async function prepareRows(userId: string, bank: string, txs: Awaited<ReturnType<typeof parsePdf>>['txs']) {
  const dirPrefs = new Map<string, Dir>((await prisma.directionPref.findMany({ where: { userId } })).map((p: { key: string; type: string }) => [p.key, p.type as Dir]));
  const prefs = new Map<string, { category: string | null; necessity: Necessity | null }>((await prisma.preference.findMany({ where: { userId } })).map((p: any) => [p.key, { category: p.category, necessity: p.necessity as Necessity | null }]));
  const seen = new Map<string, number>();
  const learned = txs.map(t => applyLearned({ type: t.type, uncertain: !!t.uncertain, reason: t.reason }, dirPrefs.get(keyOf(t.description))));
  const aiDirs = await classifyDirections(txs.flatMap((t, i) => {
    const rd = learned[i];
    return (rd.uncertain || rd.directionReason === 'palavra-chave') && (rd.type === 'INCOME' || rd.type === 'EXPENSE')
      ? [{ key: keyOf(t.description), description: t.description, guess: rd.type }] : [];
  }));
  let aiApplied = 0;
  const rows = txs.map((t, i) => { const base = `${t.date.toISOString()}|${t.amountCents}|${t.description.toLowerCase()}`;
    const n = (seen.get(base) ?? 0) + 1; seen.set(base, n);
    const ai = aiDirs.get(keyOf(t.description));
    const rd = ai ? (aiApplied++, { type: ai, uncertain: false, confidence: 'MEDIUM' as const, directionReason: 'IA' }) : learned[i];
    const s = suggest(t.description, rd.type, prefs);
    return { userId, bank, date: t.date, description: t.description, amountCents: t.amountCents, type: rd.type, category: s.category, necessity: s.necessity,
      status: (s.source === 'user' || s.source === 'rule') && !rd.uncertain ? 'CLASSIFIED' as const : 'PENDING' as const, page: t.page, uncertain: rd.uncertain, confidence: rd.confidence, directionReason: rd.directionReason, confirmed: false,
      fingerprint: crypto.createHash('sha256').update(`${userId}|${base}|${n}`).digest('hex') }; });
  return { rows, aiApplied }; }
api.post('/statements', up.array('files', 36), async (req, res, next) => { try {
  const files = (req.files as Express.Multer.File[]) ?? []; const results = [];
  if (uploadTotalExceeds(files)) return res.status(413).json({ error: 'Os arquivos somam mais de 30 MB. Importe em lotes menores.' });
  for (const f of files) { // nada vai ao dashboard: tudo entra como "em revisão" até o usuário confirmar
    let logError = true;
    try {
      const fileHash = crypto.createHash('sha256').update(f.buffer).digest('hex');
      if (await prisma.statement.findFirst({ where: { userId: uid(req), fileHash } })) { logError = false; throw new Error('Este arquivo já foi importado'); }
      const { bank, pages, txs, warnings } = await parsePdf(f.buffer);
      const { rows, aiApplied } = await prepareRows(uid(req), bank, txs);
      const st = await prisma.$transaction(async tx => { // tudo ou nada
        const s = await tx.statement.create({ data: { userId: uid(req), fileName: safeFileName(f.originalname), bank, pages, status: 'REVIEW', fileHash, error: warnings.join(' ') || null } });
        const r = await tx.transaction.createMany({ data: rows.map(r => ({ ...r, statementId: s.id })), skipDuplicates: true });
        return tx.statement.update({ where: { id: s.id }, data: { txCount: r.count, duplicates: rows.length - r.count } }); });
      results.push({ file: safeFileName(f.originalname), ok: true, statementId: st.id, imported: st.txCount, duplicatesSkipped: st.duplicates, warnings, aiDirection: aiApplied, aiEnabled: directionAiEnabled() });
    } catch (e: any) {
      if (logError) await prisma.statement.create({ data: { userId: uid(req), fileName: safeFileName(f.originalname), status: 'ERROR', error: e.message } });
      results.push({ file: safeFileName(f.originalname), ok: false, error: e.message }); } }
  res.json({ results }); } catch (e) { next(e); } });
api.get('/statements', async (req, res) => res.json(await prisma.statement.findMany({ where: { userId: uid(req) }, orderBy: { createdAt: 'desc' } })));
api.delete('/statements/:id', async (req, res) => { // cascade remove as transações
  const r = await prisma.statement.deleteMany({ where: { id: req.params.id, userId: uid(req) } }); res.status(r.count ? 204 : 404).end(); });
// Atualizar extrato: o PDF do mês fechado entra por cima do parcial sem
// excluir tudo e importar de novo. A prévia não grava nada e mostra só a
// diferença. Confirmar reenvia o arquivo, recalcula e aplica numa transação.
// O PDF fica só em memória nos dois passos, como na importação.
async function buildUpdate(userId: string, statementId: string, f: Express.Multer.File) {
  const st = await prisma.statement.findFirst({ where: { id: statementId, userId } });
  if (!st) throw Object.assign(new Error('Extrato não encontrado'), { status: 404 });
  if (st.status === 'ERROR') throw Object.assign(new Error('Este extrato falhou na importação. Exclua e importe o PDF de novo.'), { status: 409 });
  const fileHash = crypto.createHash('sha256').update(f.buffer).digest('hex');
  const other = await prisma.statement.findFirst({ where: { userId, fileHash, id: { not: st.id } } });
  if (other) throw Object.assign(new Error('Este arquivo já foi importado em outro extrato'), { status: 409 });
  const { bank, pages, txs, warnings } = await parsePdf(f.buffer);
  if (!txs.length) throw Object.assign(new Error('Nenhuma movimentação foi lida neste PDF, então nada foi atualizado.'), { status: 400 });
  const { rows, aiApplied } = await prepareRows(userId, bank, txs);
  const existing = await prisma.transaction.findMany({ where: { userId, statementId: st.id }, orderBy: [{ date: 'asc' }, { createdAt: 'asc' }] });
  const external = new Set<string>((await prisma.transaction.findMany({ where: { userId, fingerprint: { in: rows.map(r => r.fingerprint) }, NOT: { statementId: st.id } }, select: { fingerprint: true } })).map((t: any) => t.fingerprint));
  const diff = diffStatement(existing, rows, external);
  const notes = [...warnings];
  if (st.bank && bank && st.bank !== bank) notes.push(`O PDF parece ser de outro banco (${bank}) e este extrato é do ${st.bank}. Confira antes de confirmar.`);
  if (existing.length && diff.period && !existing.some(t => t.date >= diff.period!.from && t.date <= diff.period!.to))
    notes.push('O PDF novo não tem nenhum dia em comum com este extrato. Confira se é o mês certo antes de confirmar.');
  const lowCount = [...diff.added, ...diff.changed.map(c => c.incoming)].filter(t => t.confidence === 'LOW' && t.uncertain).length;
  return { st, bank, pages, fileHash, warnings: notes, aiApplied, existing, diff, lowCount }; }
const updateView = (u: Awaited<ReturnType<typeof buildUpdate>>, fileName: string) => ({
  statement: { id: u.st.id, fileName: u.st.fileName, status: u.st.status },
  file: { name: fileName, bank: u.bank, pages: u.pages, warnings: u.warnings },
  period: u.diff.period, lowCount: u.lowCount, aiDirection: u.aiApplied,
  counts: { added: u.diff.added.length, changed: u.diff.changed.length, removed: u.diff.removed.length,
    unchanged: u.diff.unchanged, keptOutside: u.diff.keptOutside.length, duplicates: u.diff.duplicates.length },
  added: u.diff.added, removed: u.diff.removed,
  changed: u.diff.changed.map(c => ({ id: c.existing.id, fields: c.fields, before: c.existing, after: c.incoming })) });
api.post('/statements/:id/update/preview', up.single('file'), async (req, res, next) => { try {
  if (!req.file) return res.status(400).json({ error: 'Envie o PDF do extrato atualizado' });
  res.json(updateView(await buildUpdate(uid(req), req.params.id, req.file), safeFileName(req.file.originalname)));
} catch (e: any) { if (e.status) return res.status(e.status).json({ error: e.message }); next(e); } });
api.post('/statements/:id/update/apply', up.single('file'), async (req, res, next) => { try {
  if (!req.file) return res.status(400).json({ error: 'Envie o PDF do extrato atualizado' });
  const u = await buildUpdate(uid(req), req.params.id, req.file);
  if (u.lowCount && req.body?.acceptLow !== 'true')
    return res.status(409).json({ error: `${u.lowCount} movimentação(ões) com direção incerta precisam de aceite explícito`, code: 'LOW_CONFIDENCE', lowCount: u.lowCount });
  const confirmed = u.st.status === 'PROCESSED'; // extrato já confirmado: a diferença entra confirmada, sem revisar o mês inteiro de novo
  const applied = await prisma.$transaction(async tx => {
    if (u.diff.removed.length) await tx.transaction.deleteMany({ where: { id: { in: u.diff.removed.map(t => t.id) }, userId: uid(req) } });
    for (const c of u.diff.changed) { // preserva categoria, classificação e edições já feitas; só o campo que o PDF corrigiu muda, com histórico
      const category = c.existing.category ?? c.incoming.category;
      const type = c.fields.includes('type') ? c.incoming.type : c.existing.type;
      const data = { date: c.fields.includes('date') ? c.incoming.date : c.existing.date,
        description: c.fields.includes('description') ? c.incoming.description : c.existing.description,
        amountCents: c.fields.includes('amountCents') ? c.incoming.amountCents : c.existing.amountCents, type,
        category, necessity: type === 'EXPENSE' ? (c.existing.necessity ?? c.incoming.necessity) : null,
        status: category ? 'CLASSIFIED' as const : 'PENDING' as const, page: c.incoming.page, bank: u.bank,
        uncertain: c.fields.includes('type') ? c.incoming.uncertain : (c.existing.uncertain ?? false),
        confidence: c.fields.includes('type') ? c.incoming.confidence : (c.existing.confidence as any),
        directionReason: c.fields.includes('type') ? c.incoming.directionReason : c.existing.directionReason,
        fingerprint: c.incoming.fingerprint };
      const changes = diffFields(snap(c.existing), data as Partial<Snapshot>);
      await tx.transaction.update({ where: { id: c.existing.id }, data });
      if (changes.length) await tx.transactionEdit.createMany({ data: changes.map(ch => ({ userId: uid(req), transactionId: c.existing.id, batchId: crypto.randomUUID(), ...ch })) }); }
    const created = u.diff.added.length
      ? await tx.transaction.createMany({ data: u.diff.added.map(r => ({ ...r, statementId: u.st.id, confirmed })), skipDuplicates: true }) : { count: 0 };
    const txCount = u.existing.length - u.diff.removed.length + created.count;
    await tx.statement.update({ where: { id: u.st.id }, data: { fileName: safeFileName(req.file!.originalname), bank: u.bank, pages: u.pages,
      fileHash: u.fileHash, error: u.warnings.join(' ') || null, txCount, duplicates: u.diff.duplicates.length } });
    return { added: created.count, changed: u.diff.changed.length, removed: u.diff.removed.length, txCount }; });
  res.json({ ok: true, statementId: u.st.id, status: u.st.status, ...applied,
    counts: { unchanged: u.diff.unchanged, keptOutside: u.diff.keptOutside.length, duplicates: u.diff.duplicates.length } });
} catch (e: any) { if (e.status) return res.status(e.status).json({ error: e.message }); next(e); } });
const csvCell = (v: unknown) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; }; // evita injeção de fórmula no Excel
const T_NAME = { INCOME: 'Receita', EXPENSE: 'Despesa', TRANSFER: 'Transferência', REFUND: 'Estorno' } as const, N_NAME = { ESSENTIAL: 'Essencial', NON_ESSENTIAL: 'Não essencial' } as const;
api.get('/transactions/export', async (req, res, next) => { try { // mesmos filtros da listagem; CSV com ; e vírgula decimal para abrir direto no Excel brasileiro
  const q = z.object({ from: z.coerce.date().optional(), to: z.coerce.date().optional(), category: z.string().max(40).optional(), type: z.enum(TYPES).optional(), q: z.string().max(100).optional(), bank: z.string().max(60).optional(), min: z.coerce.number().min(0).max(1e9).optional(), max: z.coerce.number().min(0).max(1e9).optional() }).parse(req.query);
  const rows = await prisma.transaction.findMany({ where: { userId: uid(req), confirmed: true, type: q.type, category: q.category === 'Pendente' ? null : q.category, bank: q.bank,
    amountCents: { gte: q.min !== undefined ? Math.round(q.min * 100) : undefined, lte: q.max !== undefined ? Math.round(q.max * 100) : undefined }, date: { gte: q.from, lte: q.to },
    description: q.q ? { contains: q.q, mode: 'insensitive' } : undefined }, orderBy: { date: 'asc' }, take: 20000 });
  const lines = [['Data', 'Descrição', 'Valor (R$)', 'Tipo', 'Categoria', 'Classificação', 'Banco', 'Página'].map(csvCell).join(';'),
    ...rows.map(t => [t.date.toISOString().slice(0, 10).split('-').reverse().join('/'), t.description, (t.amountCents / 100).toFixed(2).replace('.', ','), T_NAME[t.type], t.category ?? 'Pendente', t.necessity ? N_NAME[t.necessity] : '', t.bank ?? '', t.page ?? ''].map(csvCell).join(';'))];
  res.setHeader('Content-Type', 'text/csv; charset=utf-8'); res.setHeader('Content-Disposition', 'attachment; filename="finanly-movimentacoes.csv"'); res.send('\uFEFF' + lines.join('\r\n')); } catch (e) { next(e); } });
api.get('/transactions', async (req, res, next) => { try {
  const q = z.object({ from: z.coerce.date().optional(), to: z.coerce.date().optional(), category: z.string().max(40).optional(), type: z.enum(TYPES).optional(), q: z.string().max(100).optional(), bank: z.string().max(60).optional(), min: z.coerce.number().min(0).max(1e9).optional(), max: z.coerce.number().min(0).max(1e9).optional() }).parse(req.query);
  res.json(await prisma.transaction.findMany({ where: { userId: uid(req), confirmed: true, type: q.type, category: q.category === 'Pendente' ? null : q.category, bank: q.bank,
    amountCents: { gte: q.min !== undefined ? Math.round(q.min * 100) : undefined, lte: q.max !== undefined ? Math.round(q.max * 100) : undefined },
    date: { gte: q.from, lte: q.to }, description: q.q ? { contains: q.q, mode: 'insensitive' } : undefined }, orderBy: { date: 'desc' }, take: 500 }));
} catch (e) { next(e); } });
api.patch('/transactions/:id', async (req, res, next) => { try {
  const b = z.object({ ...changeShape, applyToSimilar: z.boolean().optional() }).parse(req.body);
  const cur = await prisma.transaction.findFirst({ where: { id: req.params.id, userId: uid(req) } }); if (!cur) return res.status(404).json({ error: 'Não encontrada' });
  const up = await applyChange(uid(req), cur, b); let similar = 0;
  if (b.applyToSimilar && up.type === 'EXPENSE' && up.necessity) { const key = keyOf(up.description); // "aplicar a todas iguais": também nas movimentações já confirmadas
    const rows = (await prisma.transaction.findMany({ where: { userId: uid(req), type: 'EXPENSE', id: { not: up.id } } })).filter((t: any) => keyOf(t.description) === key);
    for (const t of rows) await editTx(uid(req), t, { necessity: up.necessity, status: 'CLASSIFIED' }); similar = rows.length; }
  res.json({ ...up, similarUpdated: similar }); } catch (e) { next(e); } });
api.get('/transactions/:id/history', async (req, res, next) => { try {
  const own = await prisma.transaction.findFirst({ where: { id: req.params.id, userId: uid(req) }, select: { id: true } }); if (!own) return res.status(404).json({ error: 'Não encontrada' });
  res.json(await prisma.transactionEdit.findMany({ where: { transactionId: own.id, userId: uid(req) }, orderBy: { createdAt: 'desc' }, take: 100 })); } catch (e) { next(e); } });
api.post('/transactions/:id/undo', async (req, res, next) => { try { // desfaz a última edição ainda não desfeita; o extrato original continua como evidência
  const cur = await prisma.transaction.findFirst({ where: { id: req.params.id, userId: uid(req) } }); if (!cur) return res.status(404).json({ error: 'Não encontrada' });
  const last = await prisma.transactionEdit.findFirst({ where: { transactionId: cur.id, userId: uid(req), undone: false }, orderBy: { createdAt: 'desc' } }); if (!last) return res.status(409).json({ error: 'Não há edição para desfazer' });
  const batch = await prisma.transactionEdit.findMany({ where: { transactionId: cur.id, batchId: last.batchId, undone: false } }); const data: Record<string, any> = revertData(batch);
  if (data.type !== undefined && data.type !== 'EXPENSE') data.necessity = null; if ('category' in data) data.status = data.category ? 'CLASSIFIED' : 'PENDING';
  const [up] = await prisma.$transaction([prisma.transaction.update({ where: { id: cur.id }, data }), prisma.transactionEdit.updateMany({ where: { id: { in: batch.map((b: { id: string }) => b.id) } }, data: { undone: true } })]);
  res.json(up); } catch (e) { next(e); } });
api.post('/transactions', async (req, res, next) => { try { // cadastro manual: despesa exige Essencial ou Não essencial
  const b = z.object({ description: z.string().min(1).max(200), date: z.coerce.date(), amount: z.number().positive().max(1e9), type: z.enum(TYPES), category: z.string().min(1).max(40), necessity: NEC.optional() }).parse(req.body);
  if (b.type === 'EXPENSE' && !b.necessity) return res.status(400).json({ error: 'Classifique a despesa como Essencial ou Não essencial' });
  res.status(201).json(await prisma.transaction.create({ data: { userId: uid(req), source: 'MANUAL', bank: 'Manual', date: b.date, description: b.description, amountCents: Math.round(b.amount * 100),
    type: b.type, category: b.category, necessity: b.type === 'EXPENSE' ? b.necessity : null, status: 'CLASSIFIED', confirmed: true, fingerprint: `manual:${crypto.randomUUID()}` } })); } catch (e) { next(e); } });
api.post('/transactions/bulk', async (req, res, next) => { try {
  const b = z.object({ ids: z.array(z.string().min(1).max(64)).min(1).max(500), category: changeShape.category, type: changeShape.type, necessity: changeShape.necessity }).parse(req.body);
  const rows = await prisma.transaction.findMany({ where: { id: { in: b.ids }, userId: uid(req) } }); const out = [];
  for (const cur of rows) out.push(await applyChange(uid(req), cur, { category: b.category, type: b.type, necessity: b.necessity }));
  res.json(out); } catch (e) { next(e); } });
api.get('/statements/:id/review', async (req, res) => {
  const st = await prisma.statement.findFirst({ where: { id: req.params.id, userId: uid(req) } }); if (!st) return res.status(404).json({ error: 'Extrato não encontrado' });
  res.json({ statement: st, items: await prisma.transaction.findMany({ where: { statementId: st.id, userId: uid(req) }, orderBy: [{ date: 'asc' }, { createdAt: 'asc' }] }) }); });
api.post('/statements/:id/auto-fill', async (req, res, next) => { try { // resolver rápido: aplica uma classificação às despesas pequenas ainda sem classificação
  const b = z.object({ maxReais: z.number().min(0).max(1000), necessity: z.enum(['ESSENTIAL', 'NON_ESSENTIAL']) }).parse(req.body);
  const st = await prisma.statement.findFirst({ where: { id: req.params.id, userId: uid(req), status: 'REVIEW' } }); if (!st) return res.status(404).json({ error: 'Extrato não encontrado' });
  const r = await prisma.transaction.updateMany({ where: { statementId: st.id, userId: uid(req), type: 'EXPENSE', necessity: null, amountCents: { lte: Math.round(b.maxReais * 100) } }, data: { necessity: b.necessity } });
  res.json({ applied: r.count }); } catch (e) { next(e); } });
api.post('/statements/:id/confirm', async (req, res, next) => { try {
  const st = await prisma.statement.findFirst({ where: { id: req.params.id, userId: uid(req) } }); if (!st) return res.status(404).json({ error: 'Extrato não encontrado' });
  if (st.status !== 'REVIEW') return res.status(409).json({ error: 'Este extrato já foi confirmado' });
  const b = z.object({ acceptLow: z.boolean().optional() }).parse(req.body ?? {});
  const low = await prisma.transaction.findMany({ where: { statementId: st.id, userId: uid(req), confidence: 'LOW', uncertain: true }, select: { id: true } }); // direção que o Finanly não conseguiu confirmar
  if (low.length && !b.acceptLow) return res.status(409).json({ error: `${low.length} movimentação(ões) com direção incerta precisam de aceite explícito`, code: 'LOW_CONFIDENCE', lowCount: low.length });
  await prisma.$transaction([...(low.length ? [prisma.transaction.updateMany({ where: { id: { in: low.map((t: { id: string }) => t.id) }, userId: uid(req) }, data: { uncertain: false, directionReason: 'aceito pelo usuário' } })] : []),
    prisma.transaction.updateMany({ where: { statementId: st.id, userId: uid(req) }, data: { confirmed: true } }), prisma.statement.update({ where: { id: st.id }, data: { status: 'PROCESSED' } })]);
  res.json({ ok: true }); } catch (e) { next(e); } });
api.get('/summary', async (req, res) => {
  const qp = z.object({ from: z.coerce.date().optional(), to: z.coerce.date().optional() }).safeParse(req.query); const r = qp.success ? qp.data : {}; // filtro de período // só confirmadas; transferências fora; estornos somam nas entradas, igual ao resumo do extrato
  const tx = await prisma.transaction.findMany({ where: { userId: uid(req), confirmed: true, type: { not: 'TRANSFER' }, date: { gte: (r as any).from, lte: (r as any).to } }, select: { date: true, amountCents: true, type: true, category: true, necessity: true } });
  res.json(aggregateSummary(tx)); });
