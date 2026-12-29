import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { prisma } from './db';
import { DEMO_EMAIL, demoTransactions } from './demoData';

// Conta demo de um clique: isolada dos dados reais, só com dados fictícios.
// A cada acesso os dados dela são apagados e recriados, então o que um
// visitante muda não fica para o próximo. Só liga com DEMO_ENABLED=1.
export async function resetDemoUser(): Promise<string> {
  const passwordHash = await bcrypt.hash(crypto.randomUUID(), 12); // senha inutilizável: a demo só entra pelo botão
  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: { name: 'Conta demo', username: 'demo', usernameLower: 'demo', passwordHash },
    create: { email: DEMO_EMAIL, name: 'Conta demo', username: 'demo', usernameLower: 'demo', passwordHash },
  });
  const now = new Date();
  const dateOf = (day: number) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), Math.min(day, now.getUTCDate())));
  await prisma.$transaction(async (tx: any) => {
    await tx.transactionEdit.deleteMany({ where: { userId: user.id } });
    await tx.transaction.deleteMany({ where: { userId: user.id } });
    await tx.statement.deleteMany({ where: { userId: user.id } });
    await tx.goal.deleteMany({ where: { userId: user.id } });
    await tx.preference.deleteMany({ where: { userId: user.id } });
    await tx.directionPref.deleteMany({ where: { userId: user.id } });
    const statement = await tx.statement.create({
      data: { userId: user.id, fileName: 'extrato-ficticio-demo.pdf', bank: 'Banco Fictício', pages: 1, status: 'CONFIRMED', txCount: demoTransactions().length },
    });
    await tx.transaction.createMany({
      data: demoTransactions().map((t, i) => ({
        userId: user.id, statementId: statement.id, source: 'MANUAL' as const, bank: 'Banco Fictício',
        date: dateOf(t.day), description: t.description, amountCents: t.amountCents, type: t.type,
        category: t.category, necessity: t.necessity, status: 'CLASSIFIED' as const,
        confirmed: true, uncertain: false, confidence: 'HIGH' as const,
        fingerprint: `demo-${i}`,
      })),
    });
    await tx.goal.create({
      data: { userId: user.id, name: 'Reserva fictícia', kind: 'SAVINGS', targetCents: 300000 },
    });
  });
  return user.id;
}
