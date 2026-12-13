import { Router } from 'express'; import { z } from 'zod'; import { prisma } from './db'; import { norm } from './categorize';
export const rulesApi = Router(); const uid = (r: any): string => r.userId;
rulesApi.get('/rules', async (req, res) => res.json(await prisma.preference.findMany({ where: { userId: uid(req) }, orderBy: { key: 'asc' } })));
rulesApi.post('/rules', async (req, res, next) => { try { // "sempre classificar X como Y"; as correções do usuário também viram regras aqui
  const b = z.object({ pattern: z.string().min(3).max(60), category: z.string().min(1).max(40), necessity: z.enum(['ESSENTIAL', 'NON_ESSENTIAL']), applyToExisting: z.boolean().default(false) }).parse(req.body);
  const key = norm(b.pattern).slice(0, 40); if (key.length < 3) return res.status(400).json({ error: 'Use pelo menos 3 letras no texto da regra' });
  const rule = await prisma.preference.upsert({ where: { userId_key: { userId: uid(req), key } }, update: { category: b.category, necessity: b.necessity }, create: { userId: uid(req), key, category: b.category, necessity: b.necessity } });
  const applied = b.applyToExisting ? (await prisma.transaction.updateMany({ where: { userId: uid(req), type: 'EXPENSE', necessity: null, description: { contains: key, mode: 'insensitive' } },
    data: { category: b.category, necessity: b.necessity, status: 'CLASSIFIED' } })).count : 0; // só despesas ainda sem classificação
  res.status(201).json({ rule, applied }); } catch (e) { next(e); } });
rulesApi.delete('/rules/:id', async (req, res) => { const r = await prisma.preference.deleteMany({ where: { id: req.params.id, userId: uid(req) } }); res.status(r.count ? 204 : 404).end(); });
