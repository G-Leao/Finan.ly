import { useEffect, useState, FormEvent } from 'react'; import { Trash2 } from 'lucide-react'; import { api, brl } from '../api';
const CATS = ['Alimentação','Transporte','Moradia','Saúde','Educação','Lazer','Compras','Assinaturas','Investimentos','Outros'];
export default function Goals() {
  const [list, setList] = useState<any[]>([]); const [err, setErr] = useState('');
  const [f, setF] = useState({ name: '', kind: 'SAVINGS', category: 'Alimentação', target: '', startDate: '' });
  const load = () => api('/api/goals').then(setList); useEffect(() => { load(); }, []);
  async function add(e: FormEvent) { e.preventDefault(); setErr('');
    try { await api('/api/goals', { method: 'POST', body: JSON.stringify({ name: f.name, kind: f.kind, target: Number(f.target), category: f.kind === 'CATEGORY_LIMIT' ? f.category : undefined, startDate: f.startDate || undefined }) });
      setF({ ...f, name: '', target: '' }); load(); } catch (x: any) { setErr(x.message); } }
  return (
    <div className="fade space-y-4"><h1 className="display mb-1 text-2xl font-bold text-white sm:text-3xl">Metas</h1>
      <form onSubmit={add} className="card grid gap-3 sm:grid-cols-2">
        <input className="input" placeholder="Nome da meta" required value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
        <select className="input" value={f.kind} onChange={e => setF({ ...f, kind: e.target.value })}><option value="SAVINGS">Meta de economia</option><option value="CATEGORY_LIMIT">Limite mensal por categoria</option></select>
        {f.kind === 'CATEGORY_LIMIT' && <select className="input" value={f.category} onChange={e => setF({ ...f, category: e.target.value })}>{CATS.map(c => <option key={c}>{c}</option>)}</select>}
        <input className="input" type="number" min="1" step="0.01" placeholder="Valor (R$)" required value={f.target} onChange={e => setF({ ...f, target: e.target.value })} />
        {f.kind === 'SAVINGS' && <label className="text-xs text-slate-400">Contar a partir de (opcional)<input type="date" className="input mt-1" value={f.startDate} onChange={e => setF({ ...f, startDate: e.target.value })} /></label>}
        {err && <p className="text-sm text-red-400">{err}</p>}<button className="btn sm:col-span-2">Criar meta</button></form>
      {list.length === 0 && <p className="text-sm text-slate-400">Nenhuma meta criada ainda.</p>}
      {list.map(g => { const pct = Math.min((g.currentCents / g.targetCents) * 100, 100); const lim = g.kind === 'CATEGORY_LIMIT'; const over = lim && g.currentCents > g.targetCents;
        return (<div key={g.id} className="card space-y-2"><div className="flex justify-between"><div><p className="font-medium text-white">{g.name}</p>
          <p className="text-xs text-slate-400">{lim ? `Limite mensal · ${g.category}` : 'Economia acumulada'}</p></div>
          <button aria-label="Excluir" className="text-slate-400 hover:text-red-400" onClick={async () => { await api(`/api/goals/${g.id}`, { method: 'DELETE' }); load(); }}><Trash2 size={18} /></button></div>
          <div className="h-2 overflow-hidden rounded-full bg-navy-800"><div className={`h-full rounded-full transition-all duration-700 ${over ? 'bg-red-500' : 'bg-gradient-to-r from-blue-500 to-cyan-400'}`} style={{ width: `${pct}%` }} /></div>
          <p className="text-sm">{brl(g.currentCents)} de {brl(g.targetCents)} · {over ? `excedeu em ${brl(g.currentCents - g.targetCents)}` : `${lim ? 'resta' : 'faltam'} ${brl(g.targetCents - g.currentCents)}`}</p></div>); })}
    </div>);
}
