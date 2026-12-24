import { useEffect, useRef, useState } from 'react'; import { ArrowLeft, CheckCircle2, Circle, Loader2 } from 'lucide-react'; import { api, brl } from '../api'; import { Skeleton, toast } from '../components/ui';
const CATS = ['Alimentação', 'Transporte', 'Moradia', 'Saúde', 'Educação', 'Lazer', 'Compras', 'Assinaturas', 'Investimentos', 'Transferências', 'Salário', 'Outros'];
const TYPES = [['INCOME', 'Receita'], ['EXPENSE', 'Despesa'], ['TRANSFER', 'Transferência'], ['REFUND', 'Estorno']];
const FILTERS = [['all', 'Todas'], ['pending', 'Pendentes'], ['doubt', 'Conferir direção'], ['EXPENSE', 'Despesas'], ['INCOME', 'Receitas'], ['TRANSFER', 'Transferências'], ['REFUND', 'Estornos']];
const resolved = (t: any) => t.type !== 'EXPENSE' || !!t.necessity; // direção incerta não bloqueia: aparece como "Conferir"
const WHY: Record<string, string> = { 'palavra-chave': 'pela descrição', fatura: 'pela regra da fatura', indefinido: 'sem indicação no extrato' };
const sel_ = 'rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-200 outline-none';
export default function Review({ id, onClose }: { id: string; onClose: () => void }) {
  const [st, setSt] = useState<any>(null); const [items, setItems] = useState<any[]>([]); const [f, setF] = useState('all'); const [sel, setSel] = useState<Set<string>>(new Set()); const [busy, setBusy] = useState(false); const [askLow, setAskLow] = useState(false); const [saving, setSaving] = useState<Set<string>>(new Set()); const savingRef = useRef<Set<string>>(new Set());
  useEffect(() => { api(`/api/statements/${id}/review`).then(r => { setSt(r.statement); setItems(r.items); }).catch(e => toast(e.message, false)); }, [id]);
  const reload = () => api(`/api/statements/${id}/review`).then(r => { setSt(r.statement); setItems(r.items); });
  // Otimista: a linha muda na hora espelhando applyChange do servidor; o PATCH confirma atrás.
  const patch = async (tid: string, body: any) => {
    if (savingRef.current.has(tid)) return; // clique seguido na mesma linha: ignora até confirmar
    const prev = items.find(t => t.id === tid); if (!prev) return;
    const type = body.type ?? prev.type, category = body.category ?? prev.category;
    const optimistic = { ...prev, type, category,
      necessity: type === 'EXPENSE' ? (body.necessity !== undefined ? body.necessity : prev.necessity) : null,
      status: category ? 'CLASSIFIED' : 'PENDING', uncertain: body.type ? false : prev.uncertain,
      ...(body.type && body.type !== prev.type ? { confidence: 'HIGH', directionReason: 'usuário' } : {}) };
    savingRef.current.add(tid); setSaving(new Set(savingRef.current));
    setItems(p => p.map(t => t.id === tid ? optimistic : t));
    try { const up = await api(`/api/transactions/${tid}`, { method: 'PATCH', body: JSON.stringify(body) });
      setItems(p => p.map(t => t.id === tid ? { ...t, ...up } : t)); // só esta linha, sem recarregar a lista
    } catch (e: any) { setItems(p => p.map(t => t.id === tid ? prev : t)); toast(e.message, false); }
    finally { savingRef.current.delete(tid); setSaving(new Set(savingRef.current)); } };
  const bulk = async (body: object) => { try { await api('/api/transactions/bulk', { method: 'POST', body: JSON.stringify({ ids: [...sel], ...body }) }); setSel(new Set()); await reload(); } catch (e: any) { toast(e.message, false); } };
  async function quick(maxReais: number, necessity: string) { try { const r = await api(`/api/statements/${id}/auto-fill`, { method: 'POST', body: JSON.stringify({ maxReais, necessity }) }); toast(`${r.applied} despesas classificadas.`); await reload(); } catch (e: any) { toast(e.message, false); } }
  const done = items.filter(resolved).length, pending = items.length - done; const doubt = (t: any) => t.confidence === 'LOW' || t.confidence === 'MEDIUM';
  const shown = items.filter(t => f === 'all' || (f === 'pending' ? !resolved(t) : f === 'doubt' ? doubt(t) : t.type === f));
  const toggle = (i: string) => setSel(p => { const n = new Set(p); n.has(i) ? n.delete(i) : n.add(i); return n; });
  const lowRows = items.filter(t => t.confidence === 'LOW' && t.uncertain); // direção que o Finanly não conseguiu confirmar
  const tryConfirm = () => (lowRows.length ? setAskLow(true) : confirm(false));
  async function confirm(acceptLow: boolean) { setBusy(true); try { await api(`/api/statements/${id}/confirm`, { method: 'POST', body: JSON.stringify({ acceptLow }) }); setAskLow(false); toast('Importação confirmada. Os valores já estão no dashboard.'); onClose(); } catch (e: any) { toast(e.message, false); } finally { setBusy(false); } }
  if (!st) return <Skeleton className="h-64" />;
  return (
    <div className="space-y-4"><button onClick={onClose} className="flex items-center gap-1 text-sm text-slate-400 hover:text-white"><ArrowLeft size={16} />Voltar aos extratos</button>
      <header><h1 className="display text-2xl font-bold text-white sm:text-3xl">Revisar importação</h1><p className="mt-1 truncate text-sm text-slate-400">{st.fileName}. O Finanly já classificou o que conseguiu. Confira se quiser: você também pode mudar depois, em Movimentações. Em valores a partir de R$ 20, confira se é entrada ou saída.</p></header>
      {pending > 0 && <div className="card flex flex-wrap items-center gap-2 py-3 text-sm"><span className="text-slate-300">Faltam {pending}. Resolver rápido:</span>
        <button className={sel_} onClick={() => quick(20, 'NON_ESSENTIAL')}>Gastos até R$ 20: não essencial</button><button className={sel_} onClick={() => quick(20, 'ESSENTIAL')}>Gastos até R$ 20: essencial</button></div>}
      <div className="sticky top-14 z-10 -mx-1 space-y-3 rounded-2xl border border-white/10 bg-navy-950/90 p-4 backdrop-blur-xl md:top-2">
        <div className="flex items-center gap-4"><div className="flex-1"><div className="mb-1.5 flex justify-between text-xs text-slate-400"><span>{done} de {items.length} classificadas</span><span className={pending ? 'text-amber-300' : 'text-cyan-300'}>{pending ? `${pending} sem classificação (dá para ajustar depois)` : 'Tudo classificado'}</span></div>
          <div className="h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-500" style={{ width: `${items.length ? (done / items.length) * 100 : 0}%` }} /></div></div>
          <button className="btn" disabled={busy || !items.length} onClick={tryConfirm}>{busy && <Loader2 size={16} className="animate-spin" />}Confirmar importação</button></div>
        {sel.size > 0 && <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3 text-xs"><span className="text-slate-300">{sel.size} selecionadas</span>
          <button className={sel_} onClick={() => bulk({ necessity: 'ESSENTIAL' })}>Essencial</button><button className={sel_} onClick={() => bulk({ necessity: 'NON_ESSENTIAL' })}>Não essencial</button>
          <select aria-label="Categoria em lote" className={sel_} value="" onChange={e => bulk({ category: e.target.value })}><option value="" disabled>Categoria…</option>{CATS.map(c => <option key={c}>{c}</option>)}</select>
          <select aria-label="Tipo em lote" className={sel_} value="" onChange={e => bulk({ type: e.target.value })}><option value="" disabled>Tipo…</option>{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          <button className="ml-auto text-slate-500 hover:text-white" onClick={() => setSel(new Set())}>Limpar</button></div>}</div>
      {askLow && <div className="card space-y-3 border-amber-400/40" role="dialog" aria-label="Confirmar linhas incertas"><p className="text-sm font-semibold text-amber-300">{lowRows.length} {lowRows.length === 1 ? 'movimentação' : 'movimentações'} com entrada ou saída incerta</p>
        <p className="text-xs text-slate-400">O extrato não deixou claro se cada linha é entrada ou saída. Ao aceitar, elas entram nos cálculos do jeito que estão abaixo. Você pode corrigir depois em Movimentações.</p>
        <ul className="max-h-60 space-y-1 overflow-y-auto text-xs">{lowRows.map(t => <li key={t.id} className="flex justify-between gap-3 border-b border-white/5 py-1"><span className="min-w-0 truncate text-slate-200">{t.description} <span className="text-slate-500">· pág. {t.page}</span></span><span className="shrink-0 text-slate-300">{t.type === 'EXPENSE' ? 'Saída −' : t.type === 'TRANSFER' ? 'Transferência ' : 'Entrada +'}{brl(t.amountCents)}</span></li>)}</ul>
        <div className="flex flex-wrap gap-2"><button className="btn" disabled={busy} onClick={() => confirm(true)}>{busy && <Loader2 size={16} className="animate-spin" />}Aceitar {lowRows.length} e confirmar</button>
          <button className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300 hover:text-white" onClick={() => { setAskLow(false); setF('doubt'); }}>Revisar antes</button></div></div>}
      <div className="flex flex-wrap items-center gap-2">{FILTERS.map(([k, l]) => <button key={k} onClick={() => setF(k)} className={`rounded-full border px-3 py-1 text-xs ${f === k ? 'border-cyan-400 bg-cyan-400/10 text-cyan-300' : 'border-white/10 text-slate-400 hover:text-white'}`}>{l}</button>)}
        <button className="ml-auto text-xs text-slate-400 hover:text-white" onClick={() => setSel(new Set(shown.map(t => t.id)))}>Selecionar exibidas</button></div>
      <ul className="space-y-2">{shown.map(t => { const inc = t.type === 'INCOME' || t.type === 'REFUND'; return (
        <li key={t.id} className={`card flex flex-wrap items-center gap-3 py-3 ${resolved(t) ? '' : 'border-amber-400/30'}`}>
          <input type="checkbox" aria-label="Selecionar" disabled={saving.has(t.id)} className="h-4 w-4 accent-cyan-400 disabled:opacity-50" checked={sel.has(t.id)} onChange={() => toggle(t.id)} />
          {resolved(t) ? <CheckCircle2 size={18} className="text-cyan-400" /> : <Circle size={18} className="text-amber-300" />}
          <div className="min-w-0 flex-1 basis-40"><p className="flex items-center gap-2 text-sm font-medium text-white"><span className="truncate">{t.description}</span>{t.status === 'PENDING' && t.necessity && <span className="shrink-0 rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-slate-400">Estimado</span>}</p><p className="text-xs text-slate-500">{new Date(t.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })} · página {t.page}</p></div>
          <>{doubt(t) && <span className={`rounded-full px-2 py-0.5 text-xs ${t.confidence === 'LOW' ? 'bg-amber-400/10 text-amber-300' : 'bg-white/5 text-slate-400'}`}>{t.confidence === 'LOW' ? 'Confiança baixa' : 'Confiança média'}{WHY[t.directionReason] ? `: ${WHY[t.directionReason]}` : ''}</span>}
            {t.amountCents >= 2000 ? <div className="flex overflow-hidden rounded-full border border-white/10 text-xs" role="group" aria-label="Entrada ou saída">{[['INCOME', 'Entrada'], ['EXPENSE', 'Saída'], ['TRANSFER', 'Transferência']].map(([k, l]) => { const on = t.type === k || (k === 'INCOME' && t.type === 'REFUND');
              return <button key={k} disabled={saving.has(t.id)} onClick={() => !on && patch(t.id, { type: k })} className={`flex items-center gap-1 px-3 py-1 transition-colors disabled:opacity-70 ${on ? 'bg-blue-500 font-semibold text-white' : 'text-slate-300 hover:bg-white/5'}`}>{on && saving.has(t.id) && <Loader2 size={12} className="animate-spin" />}{l}</button>; })}</div>
              : <span className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-slate-400">{t.type === 'EXPENSE' ? 'Saída' : t.type === 'TRANSFER' ? 'Transferência' : 'Entrada'}</span>}
            <select aria-label="Categoria" disabled={saving.has(t.id)} className={sel_} value={t.category ?? ''} onChange={e => patch(t.id, { category: e.target.value })}><option value="" disabled>Categoria</option>{CATS.map(c => <option key={c}>{c}</option>)}</select>
            {t.type === 'EXPENSE' && <div className="flex overflow-hidden rounded-full border border-white/10 text-xs" role="group" aria-label="Classificação">{[['ESSENTIAL', 'Essencial'], ['NON_ESSENTIAL', 'Não essencial']].map(([k, l]) =>
              <button key={k} disabled={saving.has(t.id)} onClick={() => patch(t.id, { necessity: k })} className={`px-3 py-1 transition-colors disabled:opacity-70 ${t.necessity === k ? 'bg-cyan-400 font-semibold text-navy-950' : 'text-slate-300 hover:bg-white/5'}`}>{l}</button>)}</div>}</>
          <span className={`display w-28 text-right text-sm font-bold ${inc ? 'text-cyan-300' : 'text-slate-100'}`}>{t.type === 'EXPENSE' ? '−' : inc ? '+' : ''}{brl(t.amountCents)}</span></li>); })}
        {shown.length === 0 && <p className="py-8 text-center text-sm text-slate-500">Nada neste filtro.</p>}</ul></div>);
}
