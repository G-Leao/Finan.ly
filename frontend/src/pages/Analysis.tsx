import { useState } from 'react'; import { Brain, FileText, ShoppingBag, Activity, ThumbsUp, AlertTriangle, PiggyBank, Lightbulb, Loader2 } from 'lucide-react'; import { api } from '../api'; import { Skeleton } from '../components/ui';
const S: [string, string, typeof Brain, string][] = [['resumo_financeiro', 'Resumo financeiro', FileText, 'text-cyan-400'], ['principais_despesas', 'Principais despesas', ShoppingBag, 'text-blue-400'], ['comportamentos_identificados', 'Comportamentos identificados', Activity, 'text-indigo-300'],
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
export default function Analysis() {
  const [r, setR] = useState<any>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [rg, setRg] = useState({ from: '', to: '' });
  async function run() { setBusy(true); setErr(''); try { const report = (await api('/api/ai/analysis', { method: 'POST', body: JSON.stringify({ from: rg.from || undefined, to: rg.to || undefined }) }))?.report; if (!hasReportText(report)) { setR(null); setErr('A IA devolveu uma resposta vazia. Tente gerar a análise de novo.'); return; } setR(report); } catch (e: any) { setErr(e?.message ?? 'Não consegui gerar a análise. Tente de novo.'); } finally { setBusy(false); } }
  const Preset = ({ l, f }: { l: string; f: string }) => <button onClick={() => setRg({ from: f, to: '' })} className={`rounded-full border px-3 py-1 text-xs transition-colors ${rg.from === f ? 'border-cyan-400 text-cyan-300' : 'border-white/10 text-slate-400 hover:text-white'}`}>{l}</button>;
  return (
    <div className="space-y-5"><header><h1 className="display text-2xl font-bold text-white sm:text-3xl">Análise inteligente</h1><p className="mt-1 text-sm text-slate-400">Um diagnóstico baseado apenas nos seus dados já validados.</p></header>
      <div className="card flex flex-wrap items-end gap-3"><div className="flex flex-wrap gap-2"><Preset l="Tudo" f="" /><Preset l="Últimos 3 meses" f={back(3)} /><Preset l="Último mês" f={back(1)} /></div>
        <label className="text-xs text-slate-400">De<input type="date" className="input mt-1" value={rg.from} onChange={e => setRg({ ...rg, from: e.target.value })} /></label>
        <label className="text-xs text-slate-400">Até<input type="date" className="input mt-1" value={rg.to} onChange={e => setRg({ ...rg, to: e.target.value })} /></label>
        <button className="btn ml-auto" onClick={run} disabled={busy}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Brain size={16} />}{busy ? 'Analisando…' : 'Gerar análise'}</button></div>
      {err && <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{err}</p>}
      {busy && <div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-32 md:col-span-2" /><Skeleton className="h-40" /><Skeleton className="h-40" /></div>}
      {r && !busy && <div className="grid gap-4 md:grid-cols-2">{S.map(([k, t, I, c], i) => { const items = lines(r[k]); return items.length ? <section key={k} className={`card ${i === 0 ? 'border-cyan-400/20 md:col-span-2' : ''}`}>
        <h2 className="display mb-3 flex items-center gap-2 font-semibold text-white"><I size={18} className={c} />{t}</h2><ul className="space-y-2 text-sm leading-relaxed">{items.map((x, j) => <li key={j} className="flex gap-2"><span className={`mt-2 h-1 w-1 shrink-0 rounded-full bg-current ${c}`} /><span>{x}</span></li>)}</ul></section> : null; })}</div>}
      {r && <p className="text-xs text-slate-500">A IA recebe apenas totais e descrições resumidas, nunca o PDF. Revise as conclusões antes de decidir.</p>}</div>);
}
