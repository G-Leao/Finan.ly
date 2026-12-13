import 'dotenv/config'; import express from 'express'; import cors from 'cors'; import helmet from 'helmet'; import { ZodError } from 'zod';
import { router as auth, requireAuth } from './auth'; import { api } from './routes'; import { aiApi } from './aiRoutes'; import { goalsApi } from './goals'; import { rulesApi } from './rules';
const app = express(); app.use(helmet()); app.use(cors({ origin: process.env.CORS_ORIGIN })); app.use(express.json({ limit: '1mb' }));
app.use('/auth', auth); app.use('/api', requireAuth, api); app.use('/api/ai', requireAuth, aiApi); app.use('/api', requireAuth, goalsApi); app.use('/api', requireAuth, rulesApi);
app.use((e: any, _q: any, res: any, _n: any) => { // nunca loga dados financeiros
  if (e instanceof ZodError) return res.status(400).json({ error: 'Dados inválidos' });
  console.error(e?.name); res.status(e?.status ?? 500).json({ error: e?.status ? e.message : 'Erro interno' }); });
app.listen(process.env.PORT ?? 3333, () => console.log('Finanly API no ar'));
