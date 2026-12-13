import { useEffect, useState } from 'react'; import { Trash2 } from 'lucide-react'; import { api } from '../api'; import { Skeleton, toast } from '../components/ui';
const CATS = ['Alimentação', 'Transporte', 'Moradia', 'Saúde', 'Educação', 'Lazer', 'Compras', 'Assinaturas', 'Investimentos', 'Outros'];
export default function Rules() {
  const [list, setList] = useState<any[] | null>(null); const [f, setF] = useState({ pattern: '', category: 'Alimentação', necessity: '', apply: true });
  const load = () => api('/api/rules').then(setList); useEffect(() => { load(); }, []);
  async function add() { try { const r = await api('/api/rules', { method: 'POST', body: JSON.stringify({ pattern: f.pattern, category: f.category, necessity: f.necessity, applyToExisting: f.apply }) });
    toast(r.applied ? `Regra salva. ${r.applied} despesas antigas foram classificadas.` : 'Regra salva.'); setF({ ...f, pattern: '' }); load(); } catch (e: any) { toast(e.message, false); } }
  return (
    <div className="space-y-5"><header><h1 className="display text-2xl font-bold text-white sm:text-3xl">Regras</h1><p className="mt-1 text-sm text-slate-400">O Finanly sugere categorias com base nelas. Quando você corrige uma despesa na revisão, uma regra nova aparece aqui sozinha.</p></header>
      <div className="card grid gap-3 sm:grid-cols-2"><input className="input sm:col-span-2" placeholder='Quando a descrição contiver… (ex.: "padaria do zé")' aria-label="Texto da regra" maxLength={60} value={f.pattern} onChange={e => setF({ ...f, pattern: e.target.value })} />
        <select className="input" aria-label="Categoria" value={f.category} onChange={e => setF({ ...f, category: e.target.value })}>{CATS.map(c => <option key={c}>{c}</option>)}</select>
        <select className="input" aria-label="Classificação" value={f.necessity} onChange={e => setF({ ...f, necessity: e.target.value })}><option value="" disabled>Essencial ou não essencial</option><option value="ESSENTIAL">Essencial</option><option value="NON_ESSENTIAL">Não essencial</option></select>
        <label className="flex items-center gap-2 text-sm text-slate-300 sm:col-span-2"><input type="checkbox" className="h-4 w-4 accent-cyan-400" checked={f.apply} onChange={e => setF({ ...f, apply: e.target.checked })} />Aplicar também às despesas antigas ainda sem classificação</label>
        <button className="btn sm:col-span-2" disabled={f.pattern.trim().length < 3 || !f.necessity} onClick={add}>Salvar regra</button></div>
      {!list ? <Skeleton className="h-24" /> : list.length === 0 ? <p className="text-sm text-slate-500">Nenhuma regra ainda.</p> :
        <ul className="space-y-2">{list.map(r => <li key={r.id} className="card flex items-center gap-3 py-3"><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-white">{r.key}</p>
          <p className="text-xs text-slate-400">{r.category} · {r.necessity === 'ESSENTIAL' ? 'Essencial' : r.necessity === 'NON_ESSENTIAL' ? 'Não essencial' : 'sem classificação'}</p></div>
          <button aria-label={`Apagar regra ${r.key}`} className="rounded-lg p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-300" onClick={async () => { await api(`/api/rules/${r.id}`, { method: 'DELETE' }); toast('Regra apagada.'); load(); }}><Trash2 size={18} /></button></li>)}</ul>}</div>);
}
