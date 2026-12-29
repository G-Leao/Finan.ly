import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from './db';
import { resetDemoUser } from './demo';
import {
  USERNAME_HINT, USERNAME_TAKEN, loginKind, uniqueViolationField,
  usernameLower, usernameSchema,
} from './username';
import { parseLegalAcceptance } from './legal';

const secret = process.env.JWT_SECRET ?? '';
if (secret.length < 32) throw new Error('JWT_SECRET ausente ou curto (mín. 32 caracteres)');
const sign = (id: string, demo = false) => jwt.sign({ sub: id, demo }, secret, { expiresIn: demo ? '2h' : '12h', algorithm: 'HS256' });
const DUMMY = bcrypt.hashSync('dummy-password', 12); // iguala o tempo de resposta quando a conta não existe

export const router = Router();
const email = z.string().trim().email().toLowerCase();
const reg = z.object({
  username: usernameSchema,
  email,
  password: z.string().min(8).max(100),
  name: z.string().trim().max(80).optional(),
});
// Login aceita nome de usuário ou e-mail no mesmo campo. O campo email
// continua aceito para não quebrar clientes antigos.
const log = z.object({
  identifier: z.string().trim().min(1).max(254).optional(),
  email: z.string().trim().min(1).max(254).optional(),
  password: z.string().min(1).max(100),
}).refine(b => Boolean(b.identifier || b.email), { message: 'identificador ausente' });

const friendly = (e: z.ZodError, mode: 'login' | 'register') => {
  const f = e.issues[0]?.path[0];
  if (f === 'username') return `Nome de usuário inválido. ${USERNAME_HINT}`;
  if (f === 'email') return 'Digite um e-mail válido.';
  if (f === 'password') return mode === 'login' ? 'Digite sua senha.' : 'A senha deve ter pelo menos 8 caracteres.';
  if (mode === 'login') return 'Digite seu nome de usuário ou e-mail.';
  return 'Confira os dados informados.';
};

// Um nome só pode pertencer a uma conta, em qualquer caixa. Também não
// deixo registrar um nome igual ao nome que uma conta antiga já usa no
// aplicativo e ainda não virou nome de usuário, para ninguém tomar o nome
// de quem já estava aqui.
export async function usernameTaken(username: string, exceptUserId?: string): Promise<boolean> {
  const lower = usernameLower(username);
  const byUsername = await prisma.user.findUnique({ where: { usernameLower: lower }, select: { id: true } });
  if (byUsername && byUsername.id !== exceptUserId) return true;
  const byName = await prisma.user.findFirst({
    where: { name: { equals: username, mode: 'insensitive' }, usernameLower: null },
    select: { id: true },
  });
  return Boolean(byName && byName.id !== exceptUserId);
}

router.post('/register', async (req, res, next) => {
  try {
    const p = reg.safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: friendly(p.error, 'register') });
    const b = p.data;
    const acceptance = parseLegalAcceptance(req.body);
    if (!acceptance.ok) return res.status(400).json({ error: acceptance.error });
    if (await usernameTaken(b.username)) return res.status(409).json({ error: USERNAME_TAKEN });
    if (await prisma.user.findUnique({ where: { email: b.email } })) return res.status(409).json({ error: 'Este e-mail já tem conta. Use "Entrar".' });
    const u = await prisma.user.create({
      data: {
        username: b.username,
        usernameLower: usernameLower(b.username),
        email: b.email,
        name: b.name || b.username,
        passwordHash: await bcrypt.hash(b.password, 12),
        ...acceptance.data,
      },
    });
    res.status(201).json({ token: sign(u.id) });
  } catch (e) {
    // Cadastro simultâneo com o mesmo nome ou e-mail: quem perde a corrida
    // recebe o mesmo aviso da conferência prévia, nunca um erro genérico.
    const field = uniqueViolationField(e);
    if (field === 'username') return res.status(409).json({ error: USERNAME_TAKEN });
    if (field === 'email') return res.status(409).json({ error: 'Este e-mail já tem conta. Use "Entrar".' });
    next(e);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const p = log.safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: friendly(p.error, 'login') });
    const b = p.data;
    const identifier = (b.identifier || b.email || '').trim();
    const u = loginKind(identifier) === 'email'
      ? await prisma.user.findUnique({ where: { email: identifier.toLowerCase() } })
      : await prisma.user.findUnique({ where: { usernameLower: usernameLower(identifier) } });
    const ok = await bcrypt.compare(b.password, u?.passwordHash ?? DUMMY);
    if (!u || !ok) return res.status(401).json({ error: 'Usuário ou senha incorretos.' });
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
