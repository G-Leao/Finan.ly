import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from './db';
import { resetDemoUser } from './demo';

const secret = process.env.JWT_SECRET ?? '';
if (secret.length < 32) throw new Error('JWT_SECRET ausente ou curto (mín. 32 caracteres)');
const sign = (id: string, demo = false) => jwt.sign({ sub: id, demo }, secret, { expiresIn: demo ? '2h' : '12h', algorithm: 'HS256' });
const DUMMY = bcrypt.hashSync('dummy-password', 12); // iguala o tempo de resposta quando o e-mail não existe

export const router = Router();
const email = z.string().trim().email().toLowerCase();
const reg = z.object({ email, password: z.string().min(8).max(100), name: z.string().trim().max(80).optional() });
const log = z.object({ email, password: z.string().min(1).max(100) });
const friendly = (e: z.ZodError, mode: 'login' | 'register') => {
  const f = e.issues[0]?.path[0];
  if (f === 'email') return 'Digite um e-mail válido.';
  if (f === 'password') return mode === 'login' ? 'Digite sua senha.' : 'A senha deve ter pelo menos 8 caracteres.';
  return 'Confira os dados informados.';
};

router.post('/register', async (req, res, next) => {
  try {
    const p = reg.safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: friendly(p.error, 'register') });
    const b = p.data;
    if (await prisma.user.findUnique({ where: { email: b.email } })) return res.status(409).json({ error: 'Este e-mail já tem conta. Use "Entrar".' });
    const u = await prisma.user.create({ data: { email: b.email, name: b.name || b.email, passwordHash: await bcrypt.hash(b.password, 12) } });
    res.status(201).json({ token: sign(u.id) });
  } catch (e) { next(e); }
});

router.post('/login', async (req, res, next) => {
  try {
    const p = log.safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: friendly(p.error, 'login') });
    const b = p.data;
    const u = await prisma.user.findUnique({ where: { email: b.email } });
    const ok = await bcrypt.compare(b.password, u?.passwordHash ?? DUMMY);
    if (!u || !ok) return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
    res.json({ token: sign(u.id) });
  } catch (e) { next(e); }
});

router.post('/demo', async (_req, res, next) => {
  try {
    if (process.env.DEMO_ENABLED !== '1') return res.status(404).json({ error: 'Demonstração indisponível.' });
    res.json({ token: sign(await resetDemoUser(), true) });
  } catch (e) { next(e); }
});

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const t = (req.headers.authorization ?? '').replace('Bearer ', '');
    const claims = jwt.verify(t, secret, { algorithms: ['HS256'] }) as any;
    (req as any).userId = claims.sub;
    (req as any).demo = claims.demo === true;
    next();
  } catch { res.status(401).json({ error: 'Não autenticado' }); }
}
