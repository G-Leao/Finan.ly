import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs'; import jwt from 'jsonwebtoken'; import { z } from 'zod';
import { prisma } from './db';
const secret = process.env.JWT_SECRET ?? '';
if (secret.length < 32) throw new Error('JWT_SECRET ausente ou curto (mín. 32 caracteres)');
const sign = (id: string) => jwt.sign({ sub: id }, secret, { expiresIn: '12h', algorithm: 'HS256' });
export const router = Router();
const creds = z.object({ email: z.string().email().toLowerCase(), password: z.string().min(8).max(100), name: z.string().min(1).max(80).optional() });
router.post('/register', async (req, res, next) => { try {
  const b = creds.parse(req.body);
  if (await prisma.user.findUnique({ where: { email: b.email } })) return res.status(409).json({ error: 'E-mail já cadastrado' });
  const u = await prisma.user.create({ data: { email: b.email, name: b.name ?? b.email, passwordHash: await bcrypt.hash(b.password, 12) } });
  res.status(201).json({ token: sign(u.id) }); } catch (e) { next(e); } });
router.post('/login', async (req, res, next) => { try {
  const b = creds.parse(req.body);
  const u = await prisma.user.findUnique({ where: { email: b.email } });
  if (!u || !(await bcrypt.compare(b.password, u.passwordHash))) return res.status(401).json({ error: 'Credenciais inválidas' });
  res.json({ token: sign(u.id) }); } catch (e) { next(e); } });
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  try { const t = (req.headers.authorization ?? '').replace('Bearer ', '');
    (req as any).userId = (jwt.verify(t, secret, { algorithms: ['HS256'] }) as any).sub; next();
  } catch { res.status(401).json({ error: 'Não autenticado' }); } }
