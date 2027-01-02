import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from './db';
import { usernameTaken } from './auth';
import {
  USERNAME_HINT, USERNAME_TAKEN, uniqueViolationField, usernameLower, usernameSchema,
} from './username';
import { LEGAL_ACCEPTANCE_SELECT, LEGAL_VERSION, recordLegalAcceptance } from './legal';

export const accountApi = Router();
const uid = (r: any): string => r.userId;

accountApi.get('/me', async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: uid(req) },
      select: { id: true, email: true, username: true, name: true, createdAt: true, ...LEGAL_ACCEPTANCE_SELECT },
    });
    if (!user) return res.status(404).json({ error: 'Conta não encontrada.' });
    res.json({ ...user, currentTermsVersion: LEGAL_VERSION, isDemo: (req as any).demo === true });
  } catch (e) { next(e); }
});

// Conta antiga que ainda não tem nome de usuário escolhe o dela aqui, uma
// única vez e confirmando a senha. Depois de definido, o nome não muda:
// é a identidade de entrada da conta e ninguém mais pode usar o mesmo nome
// em nenhuma caixa.
accountApi.post('/me/username', async (req, res, next) => {
  try {
    if ((req as any).demo === true) return res.status(403).json({ error: 'A conta de demonstração não pode ser alterada.' });
    const p = z.object({ username: usernameSchema, password: z.string().min(1).max(100) }).safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: `Nome de usuário inválido. ${USERNAME_HINT}` });
    const u = await prisma.user.findUnique({ where: { id: uid(req) } });
    if (!u) return res.status(404).json({ error: 'Conta não encontrada.' });
    if (!(await bcrypt.compare(p.data.password, u.passwordHash))) return res.status(403).json({ error: 'Senha incorreta' });
    if (u.username) {
      if (usernameLower(u.username) === usernameLower(p.data.username)) return res.json({ username: u.username });
      return res.status(409).json({ error: `Seu nome de usuário já é ${u.username} e não pode ser trocado.` });
    }
    if (await usernameTaken(p.data.username, u.id)) return res.status(409).json({ error: USERNAME_TAKEN });
    const updated = await prisma.user.update({
      where: { id: u.id },
      data: { username: p.data.username, usernameLower: usernameLower(p.data.username) },
      select: { username: true },
    });
    res.json(updated);
  } catch (e) {
    if (uniqueViolationField(e) === 'username') return res.status(409).json({ error: USERNAME_TAKEN });
    next(e);
  }
});

// Conta criada antes do registro de aceite pode aceitar a versão atual aqui.
// A demo usa dados fictícios compartilhados e não registra aceite.
accountApi.post('/me/legal-acceptance', async (req, res, next) => {
  try {
    if ((req as any).demo === true) {
      return res.status(403).json({ error: 'A conta de demonstração usa dados fictícios e não precisa registrar aceite.' });
    }
    const result = await recordLegalAcceptance<{ termsAcceptedAt: Date | null; termsVersion: string | null }>(req.body, data => prisma.user.update({
      where: { id: uid(req) },
      data,
      select: { ...LEGAL_ACCEPTANCE_SELECT },
    }));
    if (!result.ok) return res.status(400).json({ error: result.error });
    res.json({ ...result.saved, currentTermsVersion: LEGAL_VERSION });
  } catch (e) { next(e); }
});

accountApi.get('/me/export', async (req, res, next) => { try { // LGPD: cópia de todos os dados do usuário
  const userId = uid(req);
  const [user, statements, transactions, goals, rules, edits, directionRules] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true, username: true, name: true, createdAt: true, ...LEGAL_ACCEPTANCE_SELECT } }),
    prisma.statement.findMany({ where: { userId }, select: { id: true, fileName: true, bank: true, pages: true, status: true, txCount: true, createdAt: true } }),
    prisma.transaction.findMany({ where: { userId }, orderBy: { date: 'asc' } }), prisma.goal.findMany({ where: { userId } }), prisma.preference.findMany({ where: { userId } }), prisma.transactionEdit.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }), prisma.directionPref.findMany({ where: { userId } })]);
  res.setHeader('Content-Disposition', 'attachment; filename="finanly-meus-dados.json"');
  res.json({ exportedAt: new Date().toISOString(), user, statements, transactions, goals, rules, edits, directionRules }); } catch (e) { next(e); } });
accountApi.delete('/me', async (req, res, next) => { try { // exclusão total: o banco apaga extratos, movimentações, metas e regras em cascata
  if ((req as any).demo === true) return res.status(403).json({ error: 'A conta de demonstração não pode ser excluída.' });
  const b = z.object({ password: z.string().min(1).max(100) }).parse(req.body);
  const u = await prisma.user.findUnique({ where: { id: uid(req) } });
  if (!u || !(await bcrypt.compare(b.password, u.passwordHash))) return res.status(403).json({ error: 'Senha incorreta' });
  await prisma.user.delete({ where: { id: u.id } }); res.status(204).end(); } catch (e) { next(e); } });
