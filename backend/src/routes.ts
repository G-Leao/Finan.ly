import { Router } from 'express'; import multer from 'multer'; import crypto from 'crypto'; import { z } from 'zod';
import { prisma } from './db'; import { parsePdf } from './pdf/parser'; import { categorize } from './categorize';
export const api = Router();
const up = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15e6, files: 36 },
  fileFilter: (_r, f, cb) => cb(null, f.mimetype === 'application/pdf') });
const uid = (req: any): string => req.userId;
const TYPES = ['INCOME','EXPENSE','TRANSFER','REFUND'] as const;
api.post('/statements', up.array('files', 36), async (req, res, next) => { try {
  const files = (req.files as Express.Multer.File[]) ?? []; const results = [];
  for (const f of files) { // falha em um arquivo não bloqueia os demais
    try {
      const { bank, pages, txs } = await parsePdf(f.buffer);
      const seen = new Map<string, number>();
      const st = await prisma.statement.create({ data: { userId: uid(req), fileName: f.originalname, bank, pages, status: 'PROCESSED' } });
      const rows = txs.map(t => { const base = `${t.date.toISOString()}|${t.amountCents}|${t.description.toLowerCase()}`;
        const n = (seen.get(base) ?? 0) + 1; seen.set(base, n); const cat = categorize(t.description, t.type);
        return { userId: uid(req), statementId: st.id, bank, date: t.date, description: t.description, amountCents: t.amountCents, type: t.type,
          category: cat, status: cat ? 'CLASSIFIED' as const : 'PENDING' as const, page: t.page,
          fingerprint: crypto.createHash('sha256').update(`${uid(req)}|${base}|${n}`).digest('hex') }; });
      const r = await prisma.transaction.createMany({ data: rows, skipDuplicates: true });
      const dup = rows.length - r.count;
      await prisma.statement.update({ where: { id: st.id }, data: { duplicates: dup, txCount: r.count } });
      results.push({ file: f.originalname, ok: true, imported: r.count, duplicatesSkipped: dup });
    } catch (e: any) {
      await prisma.statement.create({ data: { userId: uid(req), fileName: f.originalname, status: 'ERROR', error: e.message } });
      results.push({ file: f.originalname, ok: false, error: e.message }); } }
  res.json({ results }); } catch (e) { next(e); } });
api.get('/statements', async (req, res) => res.json(await prisma.statement.findMany({ where: { userId: uid(req) }, orderBy: { createdAt: 'desc' } })));
api.delete('/statements/:id', async (req, res) => { // cascade remove as transações
  const r = await prisma.statement.deleteMany({ where: { id: req.params.id, userId: uid(req) } }); res.status(r.count ? 204 : 404).end(); });
api.get('/transactions', async (req, res, next) => { try {
  const q = z.object({ from: z.coerce.date().optional(), to: z.coerce.date().optional(), category: z.string().optional(), type: z.enum(TYPES).optional(), q: z.string().optional(), bank: z.string().optional(), min: z.coerce.number().optional(), max: z.coerce.number().optional() }).parse(req.query);
  res.json(await prisma.transaction.findMany({ where: { userId: uid(req), type: q.type, category: q.category, bank: q.bank,
    amountCents: { gte: q.min !== undefined ? Math.round(q.min * 100) : undefined, lte: q.max !== undefined ? Math.round(q.max * 100) : undefined },
    date: { gte: q.from, lte: q.to }, description: q.q ? { contains: q.q, mode: 'insensitive' } : undefined }, orderBy: { date: 'desc' }, take: 500 }));
} catch (e) { next(e); } });
api.patch('/transactions/:id', async (req, res, next) => { try {
  const b = z.object({ category: z.string().max(40).optional(), description: z.string().max(200).optional(), type: z.enum(TYPES).optional() }).parse(req.body);
  const r = await prisma.transaction.updateMany({ where: { id: req.params.id, userId: uid(req) }, data: { ...b, ...(b.category ? { status: 'CLASSIFIED' } : {}) } });
  res.status(r.count ? 200 : 404).json({ updated: r.count }); } catch (e) { next(e); } });
api.get('/summary', async (req, res) => { // transferências ficam fora; estornos abatem despesas
  const tx = await prisma.transaction.findMany({ where: { userId: uid(req), type: { not: 'TRANSFER' } }, select: { date: true, amountCents: true, type: true, category: true } });
  let income = 0, expense = 0; const byCat: Record<string, number> = {}, byMonth: Record<string, { income: number; expense: number }> = {};
  for (const t of tx) { const m = t.date.toISOString().slice(0, 7); const b = (byMonth[m] ??= { income: 0, expense: 0 });
    if (t.type === 'INCOME') { income += t.amountCents; b.income += t.amountCents; }
    else { const v = t.type === 'REFUND' ? -t.amountCents : t.amountCents; expense += v; b.expense += v; const c = t.category ?? 'Pendente'; byCat[c] = (byCat[c] ?? 0) + v; } }
  res.json({ income, expense, net: income - expense, savingsRate: income ? (income - expense) / income : null, byCat, byMonth, empty: tx.length === 0 }); });
