import { Router } from 'express'; import { z } from 'zod'; import { analysis, chat, categorizePending } from './ai';
export const aiApi = Router(); const uid = (req: any): string => req.userId;
aiApi.post('/analysis', async (req, res, next) => { try {
  const b = z.object({ from: z.coerce.date().optional(), to: z.coerce.date().optional() }).parse(req.body ?? {}); res.json(await analysis(uid(req), b)); } catch (e) { next(e); } });
aiApi.post('/chat', async (req, res, next) => { try {
  const b = z.object({ message: z.string().min(1).max(500), history: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(4000) })).max(20).default([]) }).parse(req.body);
  res.json({ reply: await chat(uid(req), b.message, b.history) }); } catch (e) { next(e); } });
aiApi.post('/categorize', async (req, res, next) => { try { res.json(await categorizePending(uid(req))); } catch (e) { next(e); } });
