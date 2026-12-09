import { prisma } from './db';
const MODEL = process.env.OPENAI_MODEL ?? 'gpt-4o-mini';
export interface Range { from?: Date; to?: Date }
async function openai(body: object) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw Object.assign(new Error('OPENAI_API_KEY não configurada no servidor'), { status: 503 });
  const r = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` }, body: JSON.stringify({ model: MODEL, temperature: 0.2, ...body }) });
  if (!r.ok) throw Object.assign(new Error('Falha no serviço de IA'), { status: 502 });
  return r.json() as Promise<any>;
}
const R = (c: number) => Math.round(c) / 100;
const load = (userId: string, r: Range) => prisma.transaction.findMany({ // sempre filtrado por usuário; transferências ficam fora
  where: { userId, confirmed: true, type: { not: 'TRANSFER' }, date: { gte: r.from, lte: r.to } }, select: { date: true, amountCents: true, type: true, category: true, description: true } });
const exp = (t: { type: string; amountCents: number }) => t.type === 'REFUND' ? -t.amountCents : t.amountCents;
const month = (d: Date) => d.toISOString().slice(0, 7);
export async function summary(userId: string, r: Range) {
  const tx = await load(userId, r); let inc = 0, out = 0; const cat: Record<string, number> = {}, mon: Record<string, { receitas: number; despesas: number }> = {};
  for (const t of tx) { const b = (mon[month(t.date)] ??= { receitas: 0, despesas: 0 });
    if (t.type === 'INCOME') { inc += t.amountCents; b.receitas += R(t.amountCents); } else { const v = exp(t); out += v; b.despesas += R(v); cat[t.category ?? 'Pendente'] = (cat[t.category ?? 'Pendente'] ?? 0) + v; } }
  return { transacoes: tx.length, receitas: R(inc), despesas: R(out), saldo: R(inc - out), taxaEconomia: inc ? +((inc - out) / inc).toFixed(3) : null,
    porCategoria: Object.fromEntries(Object.entries(cat).map(([k, v]) => [k, R(v)])), porMes: mon, pendentesDeClassificacao: tx.filter(t => !t.category).length };
}
export async function topExpenses(userId: string, r: Range, limit = 10) {
  const tx = await load(userId, r);
  return tx.filter(t => t.type === 'EXPENSE').sort((a, b) => b.amountCents - a.amountCents).slice(0, Math.min(limit, 20))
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
  const tx = (await load(userId, r)).filter(t => t.type !== 'INCOME' && (t.category ?? 'Pendente') === category);
  const total = tx.reduce((s, t) => s + exp(t), 0); const months = new Set(tx.map(t => month(t.date))).size || 1; const p = Math.min(Math.max(percent, 0), 100);
  return { categoria: category, totalNoPeriodo: R(total), mediaMensal: R(total / months), reducaoPercentual: p, economiaMensalEstimada: R((total / months) * p / 100) };
}
const RULES = 'Responda em português do Brasil. Use SOMENTE os dados fornecidos; nunca invente valores, datas ou transações. Não faça julgamentos pessoais; deixe claro quando algo for hipótese. Valores em reais.';
export async function analysis(userId: string, r: Range) {
  const data = { periodo: { de: r.from?.toISOString().slice(0, 10) ?? 'início', ate: r.to?.toISOString().slice(0, 10) ?? 'hoje' },
    resumo: await summary(userId, r), maioresDespesas: await topExpenses(userId, r, 10), recorrentes: await recurring(userId, r) };
  if (!data.resumo.transacoes) throw Object.assign(new Error('Sem movimentações no período'), { status: 400 });
  const res = await openai({ response_format: { type: 'json_object' }, messages: [
    { role: 'system', content: `${RULES} Retorne JSON com as chaves (cada uma um array de frases curtas): resumo_financeiro, principais_despesas, comportamentos_identificados, pontos_positivos, pontos_atencao, oportunidades_economia, recomendacoes_praticas.` },
    { role: 'user', content: JSON.stringify(data) }] });
  return { data, report: JSON.parse(res.choices[0].message.content) };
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
export async function chat(userId: string, message: string, history: { role: 'user' | 'assistant'; content: string }[]) {
  const msgs: any[] = [{ role: 'system', content: `${RULES} Hoje é ${new Date().toISOString().slice(0, 10)}. Para QUALQUER número, consulte as ferramentas; se os dados não existirem, diga isso. Interprete "últimos N meses" como datas from/to.` },
    ...history.slice(-10), { role: 'user', content: message }];
  for (let i = 0; i < 5; i++) {
    const m = (await openai({ messages: msgs, tools: TOOLS })).choices[0].message; msgs.push(m);
    if (!m.tool_calls?.length) return m.content as string;
    for (const c of m.tool_calls) { let out: any; try { out = await runTool(userId, c.function.name, JSON.parse(c.function.arguments || '{}')); } catch { out = { erro: 'falha ao consultar' }; }
      msgs.push({ role: 'tool', tool_call_id: c.id, content: JSON.stringify(out) }); } }
  return 'Não consegui concluir a consulta. Tente reformular a pergunta.';
}
export const CATEGORIES = ['Alimentação','Transporte','Moradia','Saúde','Educação','Lazer','Compras','Assinaturas','Investimentos','Transferências','Salário','Outros'];
export async function categorizePending(userId: string) { // envia só id + descrição; a IA nunca toca em valores ou datas
  const rows = await prisma.transaction.findMany({ where: { userId, status: 'PENDING' }, select: { id: true, description: true }, take: 100 });
  if (!rows.length) return { classified: 0, remaining: 0 };
  const res = await openai({ response_format: { type: 'json_object' }, messages: [
    { role: 'system', content: `Classifique cada descrição de transação bancária em UMA categoria: ${CATEGORIES.join(', ')}. Se não tiver certeza, use null. Retorne JSON {"items":[{"id":"...","category":"..."|null}]}. Não invente ids.` },
    { role: 'user', content: JSON.stringify(rows.map(r => ({ id: r.id, descricao: r.description.slice(0, 60) }))) }] });
  let items: any[] = []; try { items = JSON.parse(res.choices[0].message.content).items ?? []; } catch { /* mantém pendentes */ }
  const ids = new Set(rows.map(r => r.id)); let n = 0;
  for (const it of items) if (ids.has(it?.id) && CATEGORIES.includes(it?.category)) { // valida resposta antes de gravar
    await prisma.transaction.updateMany({ where: { id: it.id, userId }, data: { category: it.category, status: 'CLASSIFIED' } }); n++; }
  return { classified: n, remaining: rows.length - n };
}
