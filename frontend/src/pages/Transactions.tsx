import { useEffect, useState } from 'react'; import { Search, ArrowDownLeft, ArrowUpRight, Repeat2, Pencil, Sparkles, Loader2 } from 'lucide-react'; import { api, brl } from '../api'; import { Skeleton, toast } from '../components/ui';
const CATS = ['Alimentação', 'Transporte', 'Moradia', 'Saúde', 'Educação', 'Lazer', 'Compras', 'Assinaturas', 'Investimentos', 'Transferências', 'Salário', 'Outros'];
const TYPES = [['', 'Todos'], ['INCOME', 'Receitas'], ['EXPENSE', 'Despesas'], ['TRANSFER', 'Transferências'], ['REFUND', 'Estornos']];
export default function Transactions() {
  const [rows, setRows] = useState<any[] | null>(null); const [q, setQ] = useState(''); const [type, setType] = useState(''); const [bank, setBank] = useState(''); const [min, setMin] = useState(''); const [max, setMax] = useState('');
  const [busy, setBusy] = useState(false); const [edit, setEdit] = useState<{ id: string; v: string } | null>(null);
  const load = () => api(`/api/transactions?${new URLSearchParams({ ...(q && { q }), ...(type && { type }), ...(bank && { bank }), ...(min && { min }), ...(max && { max }) })}`).then(setRows);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [q, type, bank, min, max]);
  const patch = async (id: string, body: object, msg: string) => { await api(`/api/transactions/${id}`, { method: 'PATCH', body: JSON.stringify(body) }); toast(msg); load(); };
  async function ai() { setBusy(true); try { const r = await api('/api/ai/categorize', { method: 'POST' }); toast(`${r.classified} classificadas pela IA. ${r.remaining} seguem pendentes.`); load(); } catch (e: any) { toast(e.message, false); } finally { setBusy(false); } }
  const pending = rows?.filter(r => r.status === 'PENDING').length ?? 0;
  return (
    <div className="space-y-5"><div className="flex flex-wrap items-end justify-between gap-3"><header><h1 className="display text-2xl font-bold text-white sm:text-3xl">Movimentações</h1>
      <p className="mt-1 text-sm text-slate-400">{rows ? `${rows.length} encontradas${pending ? ` · ${pending} aguardando classificação` : ''}` : 'Carregando…'}</p></header>
      {pending > 0 && <button className="btn" onClick={ai} disabled={busy}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}Classificar pendentes com IA</button>}</div>
      <div className="card space-y-3"><div className="relative"><Search size={16} className="absolute left-3.5 top-3.5 text-slate-500" /><input className="input pl-10" placeholder="Buscar por descrição" aria-label="Buscar" value={q} onChange={e => setQ(e.target.value)} /></div>
        <div className="flex flex-wrap items-center gap-2">{TYPES.map(([k, l]) => <button key={k} onClick={() => setType(k)} className={`rounded-full border px-3 py-1 text-xs transition-colors ${type === k ? 'border-cyan-400 bg-cyan-400/10 text-cyan-300' : 'border-white/10 text-slate-400 hover:text-white'}`}>{l}</button>)}
          <span className="mx-1 hidden h-4 w-px bg-white/10 sm:block" /><input className="input w-28 py-1.5" placeholder="Banco" aria-label="Banco" value={bank} onChange={e => setBank(e.target.value)} />
          <input className="input w-24 py-1.5" type="number" placeholder="Mín. R$" aria-label="Valor mínimo" value={min} onChange={e => setMin(e.target.value)} /><input className="input w-24 py-1.5" type="number" placeholder="Máx. R$" aria-label="Valor máximo" value={max} onChange={e => setMax(e.target.value)} /></div></div>
      {!rows ? <div className="space-y-2">{[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-16" />)}</div> : rows.length === 0 ? <p className="py-10 text-center text-sm text-slate-500">Nada por aqui. Ajuste os filtros ou importe um extrato.</p> :
        <ul className="space-y-2">{rows.map(t => { const inc = t.type === 'INCOME' || t.type === 'REFUND'; const Ic = t.type === 'TRANSFER' ? Repeat2 : inc ? ArrowDownLeft : ArrowUpRight; return (
          <li key={t.id} className="card flex flex-wrap items-center gap-3 py-3"><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${inc ? 'bg-cyan-400/10 text-cyan-400' : 'bg-white/5 text-slate-400'}`}><Ic size={18} /></span>
            <div className="min-w-0 flex-1 basis-48">{edit?.id === t.id
              ? <input autoFocus className="input py-1" value={edit.v} maxLength={200} onChange={e => setEdit({ id: t.id, v: e.target.value })} onKeyDown={e => { if (e.key === 'Escape') setEdit(null); if (e.key === 'Enter' && edit.v.trim()) { patch(t.id, { description: edit.v.trim() }, 'Descrição atualizada.'); setEdit(null); } }} onBlur={() => setEdit(null)} />
              : <p className="group flex items-center gap-2 truncate text-sm font-medium text-white"><span className="truncate">{t.description}</span><button aria-label="Corrigir descrição" onClick={() => setEdit({ id: t.id, v: t.description })} className="text-slate-600 transition-colors hover:text-cyan-400"><Pencil size={13} /></button></p>}
              <p className="text-xs text-slate-500">{new Date(t.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })} · {t.bank} · página {t.page}</p></div>
            <select aria-label="Categoria" value={t.category ?? ''} onChange={e => patch(t.id, { category: e.target.value }, 'Categoria atualizada.')} className={`rounded-full border px-3 py-1 text-xs outline-none ${t.status === 'PENDING' ? 'border-amber-400/40 bg-amber-400/10 text-amber-300' : 'border-white/10 bg-white/5 text-slate-300'}`}>
              <option value="" disabled>Pendente</option>{CATS.map(c => <option key={c}>{c}</option>)}</select>
            <span className={`display w-28 text-right text-sm font-bold ${inc ? 'text-cyan-300' : 'text-slate-100'}`}>{t.type === 'EXPENSE' ? '−' : inc ? '+' : ''}{brl(t.amountCents)}</span></li>); })}</ul>}</div>);
}
