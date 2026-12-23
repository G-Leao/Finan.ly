import { Router } from 'express'; import bcrypt from 'bcryptjs'; import { z } from 'zod'; import { prisma } from './db';
export const accountApi = Router(); const uid = (r: any): string => r.userId;
accountApi.get('/me/export', async (req, res, next) => { try { // LGPD: cópia de todos os dados do usuário
  const userId = uid(req);
  const [user, statements, transactions, goals, rules, edits, directionRules] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true, name: true, createdAt: true } }),
    prisma.statement.findMany({ where: { userId }, select: { id: true, fileName: true, bank: true, pages: true, status: true, txCount: true, createdAt: true } }),
    prisma.transaction.findMany({ where: { userId }, orderBy: { date: 'asc' } }), prisma.goal.findMany({ where: { userId } }), prisma.preference.findMany({ where: { userId } }), prisma.transactionEdit.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }), prisma.directionPref.findMany({ where: { userId } })]);
  res.setHeader('Content-Disposition', 'attachment; filename="finanly-meus-dados.json"');
  res.json({ exportedAt: new Date().toISOString(), user, statements, transactions, goals, rules, edits, directionRules }); } catch (e) { next(e); } });
accountApi.delete('/me', async (req, res, next) => { try { // exclusão total: o banco apaga extratos, movimentações, metas e regras em cascata
  const b = z.object({ password: z.string().min(1).max(100) }).parse(req.body);
  const u = await prisma.user.findUnique({ where: { id: uid(req) } });
  if (!u || !(await bcrypt.compare(b.password, u.passwordHash))) return res.status(403).json({ error: 'Senha incorreta' });
  await prisma.user.delete({ where: { id: u.id } }); res.status(204).end(); } catch (e) { next(e); } });
