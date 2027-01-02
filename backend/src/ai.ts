import { prisma } from './db';
import { aggregateSummary } from './summary';
import { parseAnalysis } from './aiReport';
import { itemPayload, mergeReviews, prepareItems } from './aiItems';
import { isTimeout, providerError, timeoutError, withTransientRetry } from './aiProvider';
import { AI_DATA_GUARD, clampLimit } from './security';
const MODEL = process.env.OPENAI_MODEL ?? 'gpt-4o-mini';
export interface Range { from?: Date; to?: Date }
async function openai(body: object) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw Object.assign(new Error('IA não configurada no servidor: defina GEMINI_API_KEY ou OPENAI_API_KEY'), { status: 503 });
  let r: Response;
  try {
    r = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', signal: AbortSignal.timeout(45000),
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` }, body: JSON.stringify({ model: MODEL, temperature: 0.2, ...body }) });
  } catch (e) { throw isTimeout(e) ? timeoutError() : providerError(502); }
  if (!r.ok) throw providerError(r.status);
  return r.json() as Promise<any>;
}
// Gemini é o provedor que já uso na direção dos extratos. Com a chave dele
// configurada, análise, chat e classificação funcionam sem precisar de outra.
async function gemini(system: string, user: string, json: boolean, maxTokens?: number): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw Object.assign(new Error('IA não configurada no servidor: defina GEMINI_API_KEY ou OPENAI_API_KEY'), { status: 503 });
  const model = process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite';
  let r: Response;
  try {
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST', signal: AbortSignal.timeout(45000),
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { temperature: 0.2, ...(maxTokens ? { maxOutputTokens: maxTokens } : {}), ...(json ? { responseMimeType: 'application/json' } : {}) },
      }),
    });
  } catch (e) {
    throw isTimeout(e) ? timeoutError() : providerError(502);
  }
  if (!r.ok) throw providerError(r.status);
  const data: any = await r.json().catch(() => null);
  const text = data?.candidates?.[0]?.content?.parts?.map((part: any) => part?.text ?? '').join('') ?? '';
  if (!text.trim()) throw Object.assign(new Error('A IA não devolveu resposta. Tente de novo.'), { status: 502, transient: true });
  return text;
}
// Texto da IA pelo provedor configurado: Gemini primeiro, que é a chave que
// eu uso, e OpenAI como reserva. Se um provedor falhar e o outro estiver
// configurado, tento o outro antes de desistir.
async function aiText(system: string, user: string, json = false, maxTokens?: number): Promise<string> {
  const attempts: (() => Promise<string>)[] = [];
  if (process.env.GEMINI_API_KEY) attempts.push(() => withTransientRetry(() => gemini(system, user, json, maxTokens)));
  if (process.env.OPENAI_API_KEY) attempts.push(() => withTransientRetry(async () => {
    const res = await openai({ ...(json ? { response_format: { type: 'json_object' } } : {}), ...(maxTokens ? { max_tokens: maxTokens } : {}),
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }] });
    const text = res?.choices?.[0]?.message?.content;
    if (typeof text !== 'string' || !text.trim()) throw Object.assign(new Error('A IA não devolveu resposta. Tente de novo.'), { status: 502, transient: true });
    return text;
  }));
  if (!attempts.length) throw Object.assign(new Error('IA não configurada no servidor: defina GEMINI_API_KEY ou OPENAI_API_KEY'), { status: 503 });
  let last: any;
  for (const attempt of attempts) {
    try { return await attempt(); } catch (e) { last = e; }
  }
  throw last;
}
const R = (c: number) => Math.round(c) / 100;
const load = (userId: string, r: Range) => prisma.transaction.findMany({ // sempre filtrado por usuário; transferências ficam fora
  where: { userId, confirmed: true, type: { not: 'TRANSFER' }, date: { gte: r.from, lte: r.to } }, select: { date: true, amountCents: true, type: true, category: true, description: true, necessity: true } });
const month = (d: Date) => d.toISOString().slice(0, 7);
export async function summary(userId: string, r: Range) {
  // Mesma regra do dashboard e do resumo do extrato: estorno soma nas
  // receitas e as despesas ficam brutas.
  const tx = await load(userId, r); const s = aggregateSummary(tx);
  const mon = Object.fromEntries(Object.entries(s.byMonth).map(([m, v]) => [m, { receitas: R(v.income), despesas: R(v.expense) }]));
  return { transacoes: tx.length, receitas: R(s.income), despesas: R(s.expense), saldo: R(s.net), taxaEconomia: s.savingsRate === null ? null : +s.savingsRate.toFixed(3),
    porCategoria: Object.fromEntries(Object.entries(s.byCat).map(([k, v]) => [k, R(v)])), porMes: mon,
    essencial: R(s.nec.essential), naoEssencial: R(s.nec.nonEssential), semEssencialidade: R(s.nec.unclassified),
    pendentesDeClassificacao: tx.filter(t => !t.category).length };
}
export async function topExpenses(userId: string, r: Range, limit = 10) {
  const tx = await load(userId, r);
  return tx.filter(t => t.type === 'EXPENSE').sort((a, b) => b.amountCents - a.amountCents).slice(0, clampLimit(limit, 20))
    .map(t => ({ data: t.date.toISOString().slice(0, 10), descricao: t.description.slice(0, 40), categoria: t.category ?? 'Pendente', valor: R(t.amountCents) }));
}
export async function recurring(userId: string, r: Range) { // mesma descrição normalizada em 2+ meses distintos
  const g = new Map<string, { months: Set<string>; total: number; n: number }>();
  for (const t of (await load(userId, r)).filter(t => t.type === 'EXPENSE')) {
    const k = t.description.toLowerCase().replace(/[\d./-]+/g, '').trim().slice(0, 40); const e = g.get(k) ?? { months: new Set(), total: 0, n: 0 };
    e.months.add(month(t.date)); e.total += t.amountCents; e.n++; g.set(k, e); }
  return [...g].filter(([, e]) => e.months.size >= 2).map(([k, e]) => ({ descricao: k, meses: e.months.size, valorMedio: R(e.total / e.n) })).sort((a, b) => b.valorMedio - a.valorMedio).slice(0, 15);
}
export async function simulate(userId: string, category: string, percent: number, r: Range) {
  const tx = (await load(userId, r)).filter(t => t.type === 'EXPENSE' && (t.category ?? 'Pendente') === category);
  const total = tx.reduce((s, t) => s + t.amountCents, 0); const months = new Set(tx.map(t => month(t.date))).size || 1; const p = Math.min(Math.max(percent, 0), 100);
  return { categoria: category, totalNoPeriodo: R(total), mediaMensal: R(total / months), reducaoPercentual: p, economiaMensalEstimada: R((total / months) * p / 100) };
}
const RULES = `Responda em português do Brasil. Use SOMENTE os dados fornecidos; nunca invente valores, datas ou transações. Não faça julgamentos pessoais; deixe claro quando algo for hipótese. Valores em reais. ${AI_DATA_GUARD}`;
export async function analysis(userId: string, r: Range) {
  const tx = await load(userId, r);
  if (!tx.length) throw Object.assign(new Error('Sem movimentações no período'), { status: 400 });
  // Cada entrada e saída entra na avaliação com os sinais que o backend já
  // calcula dos padrões do app. A IA devolve veredito e nota por índice, e
  // quem ela omitir recebe a avaliação padrão, sem lançamento ficar de fora.
  const { items, total } = prepareItems(tx);
  const data = { periodo: { de: r.from?.toISOString().slice(0, 10) ?? 'início', ate: r.to?.toISOString().slice(0, 10) ?? 'hoje' },
    resumo: await summary(userId, r), maioresDespesas: await topExpenses(userId, r, 10), recorrentes: await recurring(userId, r),
    avaliacao: { avaliados: items.length, total } };
  const payload = { ...data, lancamentos: itemPayload(items) };
  // A tela sempre recebe listas de frases, mesmo se o modelo fugir do
  // formato. Se a resposta vier ilegível, tento gerar uma vez mais antes
  // de mostrar erro. Uma chamada só, para respeitar o limite de uso da IA.
  const parsed = await withTransientRetry(async () => parseAnalysis(await aiText(
    `${RULES} Retorne JSON com as chaves (cada uma um array de frases curtas, no máximo 3 por seção): avaliacao_geral, resumo_financeiro, principais_despesas, comportamentos_identificados, pontos_positivos, pontos_atencao, oportunidades_economia, recomendacoes_praticas. ` +
    'Em avaliacao_geral, feche o conjunto: como as entradas e saídas se comportam juntas, considerando recorrência, essencialidade, categorias e evolução mensal dos dados. ' +
    'Retorne também a chave itens, um array avaliando CADA lançamento de lancamentos, no formato {"i": índice, "veredito": "positivo" ou "neutro" ou "atencao", "nota": frase de no máximo 12 palavras}. ' +
    'Use os sinais de cada lançamento: entrada recorrente tende a positivo, estorno é positivo, gasto essencial tende a neutro, gasto não essencial com peso alto nas entradas ou acima da média da categoria tende a atencao. Não repita valor nem descrição na nota e não invente índice.',
    JSON.stringify(payload), true, 8192)));
  return { data, report: parsed.report, itens: mergeReviews(items, parsed.itens) };
}
const dateArgs = { from: { type: 'string', description: 'YYYY-MM-DD, opcional' }, to: { type: 'string', description: 'YYYY-MM-DD, opcional' } };
const TOOLS = [
  ['get_summary', 'Receitas, despesas, saldo, por categoria e por mês no período', dateArgs],
  ['top_expenses', 'Maiores despesas individuais', { ...dateArgs, limit: { type: 'number' } }],
  ['list_recurring', 'Despesas recorrentes (assinaturas etc.)', dateArgs],
  ['simulate_reduction', 'Economia estimada ao reduzir uma categoria', { ...dateArgs, category: { type: 'string' }, percent: { type: 'number' } }]]
  .map(([name, description, properties]: any) => ({ type: 'function', function: { name, description, parameters: { type: 'object', properties } } }));
const d = (s?: string) => { const x = s ? new Date(s) : undefined; return x && !isNaN(+x) ? x : undefined; };
async function runTool(userId: string, name: string, a: any) {
  const r = { from: d(a.from), to: d(a.to) };
  if (name === 'get_summary') return summary(userId, r); if (name === 'top_expenses') return topExpenses(userId, r, Number(a.limit) || 10);
  if (name === 'list_recurring') return recurring(userId, r); if (name === 'simulate_reduction') return simulate(userId, String(a.category), Number(a.percent) || 0, r);
  return { erro: 'ferramenta desconhecida' };
}
async function geminiChat(userId: string, message: string, history: { role: 'user' | 'assistant'; content: string }[]) {
    // O Gemini responde a partir do contexto resumido que o backend calcula:
    // totais, maiores despesas e recorrentes. Nenhum número vem da cabeça
    // do modelo.
    const r: Range = {};
    const context = { hoje: new Date().toISOString().slice(0, 10), resumo: await summary(userId, r),
      maioresDespesas: await topExpenses(userId, r, 10), recorrentes: await recurring(userId, r) };
    const transcript = history.slice(-10).map(h => `${h.role === 'user' ? 'Usuário' : 'Assistente'}: ${h.content}`).join('\n');
    return aiText(
      `${RULES} Hoje é ${context.hoje}. Responda usando somente os dados fornecidos em JSON. Se a pergunta pedir um período ou um cálculo que os dados não cobrem, diga isso em vez de estimar.`,
      `Dados: ${JSON.stringify(context)}${transcript ? `\n\nConversa até aqui:\n${transcript}` : ''}\n\nPergunta: ${message}`);
}
export async function chat(userId: string, message: string, history: { role: 'user' | 'assistant'; content: string }[]) {
  if (!process.env.OPENAI_API_KEY) return geminiChat(userId, message, history);
  try {
  const msgs: any[] = [{ role: 'system', content: `${RULES} Hoje é ${new Date().toISOString().slice(0, 10)}. Para QUALQUER número, consulte as ferramentas; se os dados não existirem, diga isso. Interprete "últimos N meses" como datas from/to.` },
    ...history.slice(-10), { role: 'user', content: message }];
  for (let i = 0; i < 5; i++) {
    const m = (await openai({ messages: msgs, tools: TOOLS })).choices[0].message; msgs.push(m);
    if (!m.tool_calls?.length) return typeof m.content === 'string' && m.content.trim() ? m.content : 'Não consegui concluir a consulta. Tente reformular a pergunta.';
    for (const c of m.tool_calls) { let out: any; try { out = await runTool(userId, c.function.name, JSON.parse(c.function.arguments || '{}')); } catch { out = { erro: 'falha ao consultar' }; }
      msgs.push({ role: 'tool', tool_call_id: c.id, content: JSON.stringify(out) }); } }
  return 'Não consegui concluir a consulta. Tente reformular a pergunta.';
  } catch (e) {
    // OpenAI fora do ar ou sem crédito não pode calar o chat se o Gemini
    // estiver configurado.
    if (process.env.GEMINI_API_KEY) return geminiChat(userId, message, history);
    throw e;
  }
}
export const CATEGORIES = ['Alimentação','Transporte','Moradia','Saúde','Educação','Lazer','Compras','Assinaturas','Investimentos','Transferências','Salário','Outros'];
export async function categorizePending(userId: string) { // envia só id + descrição; a IA nunca toca em valores ou datas
  const rows = await prisma.transaction.findMany({ where: { userId, status: 'PENDING' }, select: { id: true, description: true }, take: 100 });
  if (!rows.length) return { classified: 0, remaining: 0 };
  const text = await aiText(
    `Classifique cada descrição de transação bancária em UMA categoria: ${CATEGORIES.join(', ')}. Se não tiver certeza, use null. Retorne JSON {"items":[{"id":"...","category":"..."|null}]}. Não invente ids. ${AI_DATA_GUARD}`,
    JSON.stringify(rows.map(r => ({ id: r.id, descricao: r.description.slice(0, 60) }))), true);
  let items: any[] = []; try { items = JSON.parse(text).items ?? []; } catch { /* mantém pendentes */ }
  const ids = new Set(rows.map(r => r.id)); let n = 0;
  for (const it of items) if (ids.has(it?.id) && CATEGORIES.includes(it?.category)) { // valida resposta antes de gravar
    await prisma.transaction.updateMany({ where: { id: it.id, userId }, data: { category: it.category, status: 'CLASSIFIED' } }); n++; }
  return { classified: n, remaining: rows.length - n };
}
