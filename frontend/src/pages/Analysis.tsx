import { useState } from 'react'; import { Brain, Scale, FileText, ShoppingBag, Activity, ThumbsUp, AlertTriangle, PiggyBank, Lightbulb, Loader2, ListChecks, ArrowDownCircle, ArrowUpCircle, RotateCcw, CheckCircle2, MinusCircle } from 'lucide-react'; import { api } from '../api'; import { Skeleton } from '../components/ui';
const S: [string, string, typeof Brain, string][] = [['avaliacao_geral', 'Avaliação geral', Scale, 'text-cyan-300'], ['resumo_financeiro', 'Resumo financeiro', FileText, 'text-cyan-400'], ['principais_despesas', 'Principais despesas', ShoppingBag, 'text-blue-400'], ['comportamentos_identificados', 'Comportamentos identificados', Activity, 'text-indigo-300'],
  ['pontos_positivos', 'Pontos positivos', ThumbsUp, 'text-emerald-400'], ['pontos_atencao', 'Pontos de atenção', AlertTriangle, 'text-amber-400'], ['oportunidades_economia', 'Oportunidades de economia', PiggyBank, 'text-cyan-400'], ['recomendacoes_praticas', 'Recomendações práticas', Lightbulb, 'text-blue-400']];
// A IA pode devolver uma seção como texto solto ou itens como objeto.
// Normalizar aqui evita que um formato inesperado derrube a tela inteira.
const itemText = (x: any): string => {
  if (typeof x === 'string') return x.trim();
  if (typeof x === 'number' || typeof x === 'boolean') return String(x);
  if (Array.isArray(x)) return x.map(itemText).filter(Boolean).join(' · ');
  if (x && typeof x === 'object') return Object.values(x).map(itemText).filter(Boolean).join(' · ');
  return '';
};
const lines = (v: any): string[] => (Array.isArray(v) ? v.map(itemText) : [itemText(v)]).map(x => x.trim()).filter(Boolean);
const hasReportText = (report: any) => !!report && typeof report === 'object' && S.some(([k]) => lines(report[k]).length > 0);
const iso = (d: Date) => d.toISOString().slice(0, 10); const back = (m: number) => { const d = new Date(); d.setUTCMonth(d.getUTCMonth() - m, 1); return iso(d); };
const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const day = (s: string) => { const [y, m, d] = String(s).split('-'); return d && m && y ? `${d}/${m}/${y}` : String(s); };
type Review = { data: string; descricao: string; tipo: string; categoria: string; necessidade: string | null; valor: number; sinais: string[]; veredito: string; nota: string; fonte: string };
const reviewsOf = (v: any): Review[] => (Array.isArray(v) ? v : []).filter(x => x && typeof x === 'object' && typeof x.descricao === 'string' && typeof x.nota === 'string')
  .map(x => ({ data: String(x.data ?? ''), descricao: x.descricao, tipo: String(x.tipo ?? ''), categoria: String(x.categoria ?? 'Pendente'),
    necessidade: typeof x.necessidade === 'string' ? x.necessidade : null, valor: Number(x.valor) || 0,
    sinais: lines(x.sinais), veredito: ['positivo', 'neutro', 'atencao'].includes(x.veredito) ? x.veredito : 'neutro',
    nota: x.nota, fonte: x.fonte === 'ia' ? 'ia' : 'padrao' }));
const VERDICT: Record<string, [string, typeof CheckCircle2, string]> = {
  positivo: ['Positivo', CheckCircle2, 'bg-emerald-500/10 text-emerald-300'],
  neutro: ['Neutro', MinusCircle, 'bg-slate-500/10 text-slate-300'],
  atencao: ['Atenção', AlertTriangle, 'bg-amber-500/10 text-amber-300'],
};
const FILTERS: [string, string][] = [['todas', 'Todas'], ['entrada', 'Entradas'], ['saida', 'Saídas'], ['atencao', 'Atenção']];
export default function Analysis() {
  const [r, setR] = useState<any>(null); const [items, setItems] = useState<Review[]>([]); const [counts, setCounts] = useState<any>(null);
  const [filter, setFilter] = useState('todas'); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [rg, setRg] = useState({ from: '', to: '' });
  async function run() { setBusy(true); setErr(''); try { const res = await api('/api/ai/analysis', { method: 'POST', body: JSON.stringify({ from: rg.from || undefined, to: rg.to || undefined }) }); const report = res?.report; if (!hasReportText(report)) { setR(null); setItems([]); setErr('A IA devolveu uma resposta vazia. Tente gerar a análise de novo.'); return; } setR(report); setItems(reviewsOf(res?.itens)); setCounts(res?.data?.avaliacao ?? null); setFilter('todas'); } catch (e: any) { setErr(e?.message ?? 'Não consegui gerar a análise. Tente de novo.'); } finally { setBusy(false); } }
  const Preset = ({ l, f }: { l: string; f: string }) => <button onClick={() => setRg({ from: f, to: '' })} className={`rounded-full border px-3 py-1 text-xs transition-colors ${rg.from === f ? 'border-cyan-400 text-cyan-300' : 'border-white/10 text-slate-400 hover:text-white'}`}>{l}</button>;
  const visible = items.filter(x => filter === 'todas' ? true : filter === 'atencao' ? x.veredito === 'atencao' : filter === 'entrada' ? x.tipo !== 'saida' : x.tipo === 'saida');
  const countOf = (f: string) => f === 'todas' ? items.length : f === 'atencao' ? items.filter(x => x.veredito === 'atencao').length : f === 'entrada' ? items.filter(x => x.tipo !== 'saida').length : items.filter(x => x.tipo === 'saida').length;
  return (
    <div className="space-y-5"><header><h1 className="display text-2xl font-bold text-white sm:text-3xl">Análise inteligente</h1><p className="mt-1 text-sm text-slate-400">Um diagnóstico baseado apenas nos seus dados já validados, com avaliação de cada entrada e saída.</p></header>
      <div className="card flex flex-wrap items-end gap-3"><div className="flex flex-wrap gap-2"><Preset l="Tudo" f="" /><Preset l="Últimos 3 meses" f={back(3)} /><Preset l="Último mês" f={back(1)} /></div>
        <label className="text-xs text-slate-400">De<input type="date" className="input mt-1" value={rg.from} onChange={e => setRg({ ...rg, from: e.target.value })} /></label>
        <label className="text-xs text-slate-400">Até<input type="date" className="input mt-1" value={rg.to} onChange={e => setRg({ ...rg, to: e.target.value })} /></label>
        <button className="btn ml-auto" onClick={run} disabled={busy}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Brain size={16} />}{busy ? 'Analisando…' : 'Gerar análise'}</button></div>
      {err && <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{err}</p>}
      {busy && <div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-32 md:col-span-2" /><Skeleton className="h-40" /><Skeleton className="h-40" /></div>}
      {r && !busy && <div className="grid gap-4 md:grid-cols-2">{S.map(([k, t, I, c], i) => { const sectionItems = lines(r[k]); return sectionItems.length ? <section key={k} className={`card ${i === 0 ? 'border-cyan-400/30 md:col-span-2' : ''}`}>
        <h2 className="display mb-3 flex items-center gap-2 font-semibold text-white"><I size={18} className={c} />{t}</h2><ul className="space-y-2 text-sm leading-relaxed">{sectionItems.map((x, j) => <li key={j} className="flex gap-2"><span className={`mt-2 h-1 w-1 shrink-0 rounded-full bg-current ${c}`} /><span>{x}</span></li>)}</ul></section> : null; })}</div>}
      {r && !busy && items.length > 0 && <section className="card">
        <h2 className="display mb-1 flex items-center gap-2 font-semibold text-white"><ListChecks size={18} className="text-cyan-300" />Avaliação lançamento a lançamento</h2>
        <p className="mb-3 text-xs text-slate-400">Cada entrada e saída avaliada com os padrões do app: recorrência, essencialidade, categoria e peso nas entradas.{counts && counts.total > counts.avaliados ? ` Mostrando os ${counts.avaliados} maiores de ${counts.total} lançamentos do período.` : ''}</p>
        <div className="mb-4 flex flex-wrap gap-2">{FILTERS.map(([f, l]) => <button key={f} onClick={() => setFilter(f)} className={`rounded-full border px-3 py-1 text-xs transition-colors ${filter === f ? 'border-cyan-400 text-cyan-300' : 'border-white/10 text-slate-400 hover:text-white'}`}>{l} · {countOf(f)}</button>)}</div>
        {visible.length === 0 ? <p className="text-sm text-slate-400">Nenhum lançamento neste filtro.</p> : <ul className="divide-y divide-white/5">{visible.map((x, j) => { const [label, Icon, badge] = VERDICT[x.veredito]; const entrada = x.tipo !== 'saida'; return (
          <li key={j} className="flex gap-3 py-3">
            {x.tipo === 'estorno' ? <RotateCcw size={18} className="mt-0.5 shrink-0 text-cyan-300" /> : entrada ? <ArrowDownCircle size={18} className="mt-0.5 shrink-0 text-emerald-400" /> : <ArrowUpCircle size={18} className="mt-0.5 shrink-0 text-blue-400" />}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className="min-w-0 truncate text-sm font-medium text-white">{x.descricao}</p>
                <p className={`text-sm font-semibold ${entrada ? 'text-emerald-300' : 'text-slate-200'}`}>{entrada ? '+' : '−'} {brl(x.valor)}</p>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">{day(x.data)} · {x.tipo === 'estorno' ? 'Estorno' : entrada ? 'Entrada' : 'Saída'} · {x.categoria}{x.necessidade ? ` · ${x.necessidade}` : ''}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{x.nota}</p>
              {x.sinais.length > 0 && <p className="mt-1 text-xs text-slate-500">{x.sinais.join(' · ')}</p>}
            </div>
            <span className={`flex h-fit shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${badge}`}><Icon size={13} />{label}</span>
          </li>); })}</ul>}
      </section>}
      {r && <p className="text-xs text-slate-500">A IA recebe totais, padrões calculados e cada lançamento de forma resumida, sem data exata e nunca o PDF. Revise as conclusões antes de decidir.</p>}</div>);
}
