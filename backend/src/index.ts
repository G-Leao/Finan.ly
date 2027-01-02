import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { ZodError } from 'zod';
import { router as auth, requireAuth } from './auth';
import { api } from './routes';
import { aiApi } from './aiRoutes';
import { aiStatus } from './aiProvider';
import { goalsApi } from './goals';
import { rulesApi } from './rules';
import { accountApi } from './account';
import { isSensitivePath } from './security';

const app = express();
app.set('trust proxy', process.env.TRUST_PROXY === '1' ? 1 : false); // TRUST_PROXY=1 atrás de proxy (Render)
app.use(helmet());

const limit = (windowMs: number, max: number | ((r: any) => number), error: string, keyGenerator?: (r: any) => string, skip?: (r: any) => boolean) =>
  rateLimit({ windowMs, max, standardHeaders: true, legacyHeaders: false, message: { error }, ...(keyGenerator ? { keyGenerator } : {}), ...(skip ? { skip } : {}) });

const origins = (process.env.CORS_ORIGIN ?? '').split(',').map(o => o.trim()).filter(Boolean);
if (!origins.length && process.env.NODE_ENV === 'production') throw new Error('CORS_ORIGIN é obrigatório em produção');
app.use(cors({ origin: origins.length ? origins : false }));
app.use(express.json({ limit: '1mb' }));
app.use((req, res, next) => { // dado financeiro e token nunca ficam em cache
  if (isSensitivePath(req.path)) res.setHeader('Cache-Control', 'no-store');
  next();
});

app.get('/health', (_q, res) => {
  // Mostra só se a IA está configurada, sem provedor, modelo ou chave.
  res.json({ ok: true, ai: { configured: aiStatus().configured } });
});

app.use('/auth', limit(15 * 60e3, 20, 'Muitas tentativas. Aguarde alguns minutos.'), auth);
const byUser = (r: any) => r.userId;
app.use('/api', requireAuth, limit(15 * 60e3, 900, 'Muitas requisições. Aguarde alguns minutos.', byUser));
app.use('/api/statements', requireAuth, limit(60 * 60e3, r => (r.demo ? 10 : 30), 'Limite de importações atingido. Tente mais tarde.', byUser, r => r.method !== 'POST'));
app.use('/api/transactions/export', requireAuth, limit(60 * 60e3, 20, 'Limite de exportações atingido. Tente mais tarde.', byUser));
app.use('/api/me', requireAuth, limit(60 * 60e3, 20, 'Muitas tentativas nesta conta. Aguarde alguns minutos.', byUser, r => r.method === 'GET'));
app.use('/api', requireAuth, api);
app.use('/api/ai', requireAuth, limit(60 * 60e3, r => (r.demo ? 10 : 60), 'Limite de uso da IA atingido. Tente mais tarde.', r => r.userId), aiApi); // demo compartilha teto menor, para proteger o custo da IA
app.use('/api', requireAuth, accountApi);
app.use('/api', requireAuth, goalsApi);
app.use('/api', requireAuth, rulesApi);

app.use((e: any, _q: any, res: any, _n: any) => {
  if (e instanceof ZodError) return res.status(400).json({ error: `Dados inválidos (campos: ${e.issues.map(x => x.path.join('.') || 'corpo').join(', ')})` });
  console.error(e?.name); // nunca loga dados financeiros
  res.status(e?.status ?? 500).json({ error: e?.status ? e.message : 'Erro interno' });
});

const port = Number(process.env.PORT ?? 3333);
app.listen(port, '0.0.0.0', () => console.log(`Finanly API no ar na porta ${port}`));