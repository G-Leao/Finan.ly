import { Router } from 'express'; import { z } from 'zod'; import { prisma } from './db'; import { summary, topExpenses, recurring } from './ai';
export const goalsApi = Router(); const uid = (r: any): string => r.userId;
const monthStart = () => { const n = new Date(); return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), 1)); };
goalsApi.get('/goals', async (req, res, next) => { try { // progresso sempre calculado a partir das movimentações reais
  const goals = await prisma.goal.findMany({ where: { userId: uid(req) }, orderBy: { createdAt: 'desc' } }); const out = [];
  for (const g of goals) {
    if (g.kind === 'SAVINGS') { const s = await summary(uid(req), { from: g.startDate ?? undefined }); out.push({ ...g, currentCents: Math.max(Math.round(s.saldo * 100), 0) }); }
    else { const s = await summary(uid(req), { from: monthStart() }); out.push({ ...g, currentCents: Math.round((s.porCategoria[g.category ?? ''] ?? 0) * 100) }); } }
  res.json(out); } catch (e) { next(e); } });
goalsApi.post('/goals', async (req, res, next) => { try {
  const b = z.object({ name: z.string().min(1).max(80), kind: z.enum(['SAVINGS', 'CATEGORY_LIMIT']), category: z.string().max(40).optional(), target: z.number().positive().max(1e9), startDate: z.coerce.date().optional() }).parse(req.body);
  if (b.kind === 'CATEGORY_LIMIT' && !b.category) return res.status(400).json({ error: 'Informe a categoria' });
  res.status(201).json(await prisma.goal.create({ data: { userId: uid(req), name: b.name, kind: b.kind, category: b.category, targetCents: Math.round(b.target * 100), startDate: b.startDate } }));
} catch (e) { next(e); } });
goalsApi.delete('/goals/:id', async (req, res) => { const r = await prisma.goal.deleteMany({ where: { id: req.params.id, userId: uid(req) } }); res.status(r.count ? 204 : 404).end(); });
goalsApi.get('/compare', async (req, res, next) => { try {
  const q = z.object({ aFrom: z.coerce.date(), aTo: z.coerce.date(), bFrom: z.coerce.date(), bTo: z.coerce.date() }).parse(req.query);
  const [a, b] = await Promise.all([summary(uid(req), { from: q.aFrom, to: q.aTo }), summary(uid(req), { from: q.bFrom, to: q.bTo })]); res.json({ a, b }); } catch (e) { next(e); } });
goalsApi.get('/insights', async (req, res, next) => { try { res.json({ top: await topExpenses(uid(req), {}, 5), recurring: await recurring(uid(req), {}) }); } catch (e) { next(e); } });
