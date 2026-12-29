import { useEffect, useMemo, useState } from 'react'; import { Upload, ChevronLeft, ChevronRight } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, Legend, XAxis, Tooltip, CartesianGrid } from 'recharts'; import { api } from '../api'; import { CountUp, Skeleton } from '../components/ui';
const money = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const mlabel = (m: string) => new Date(m + '-01T00:00:00Z').toLocaleDateString('pt-BR', { month: 'short', year: '2-digit', timeZone: 'UTC' }).replace('.', '');
const mlong = (m: string) => new Date(m + '-01T00:00:00Z').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const thisMonth = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const monthRange = (m: string) => { const [y, mo] = m.split('-').map(Number); const last = new Date(Date.UTC(y, mo, 0)).getUTCDate(); return `from=${m}-01&to=${m}-${String(last).padStart(2, '0')}`; };

export default function Dashboard({ goImport }: { goImport: () => void }) {
  // O principal é o mês atual. Todos os períodos é a opção secundária.
  const [month, setMonth] = useState<string>(thisMonth()); // '' = todos os períodos
  const [s, setS] = useState<any>(null); const [all, setAll] = useState<any>(null);
  const [ins, setIns] = useState<any>(null); const [err, setErr] = useState('');
  useEffect(() => { api('/api/summary').then(setAll).catch(e => setErr(e.message)); }, []);
  useEffect(() => { setS(null); api(`/api/summary${month ? `?${monthRange(month)}` : ''}`).then(setS).catch(e => setErr(e.message)); }, [month]);
  useEffect(() => { api('/api/insights').then(setIns).catch(() => {}); }, []);

  const monthsAvail = useMemo(() => {
    const keys = new Set<string>([...Object.keys(all?.byMonth ?? {}), thisMonth()]);
    return [...keys].sort();
  }, [all]);
  const idx = monthsAvail.indexOf(month);

  if (err) return <p role="alert" className="text-red-300">{err}</p>;
  if (!all) return <div className="space-y-4"><Skeleton className="h-64" /><div className="grid gap-4 lg:grid-cols-5"><Skeleton className="h-72 lg:col-span-2" /><Skeleton className="h-72 lg:col-span-3" /></div></div>;
  if (all.empty) return (
    <div className="rise mx-auto mt-12 max-w-md text-center"><div className="relative mx-auto mb-7 grid h-20 w-20 place-items-center"><span className="absolute inset-0 animate-ping rounded-full bg-cyan-400/10" />
      <span className="relative grid h-20 w-20 place-items-center rounded-full border border-cyan-400/30 bg-navy-900"><Upload className="text-cyan-400" /></span></div>
      <h2 className="display text-2xl font-bold text-white">Comece pelo seu extrato</h2><p className="mt-2 text-slate-400">Importe o extrato em PDF do seu banco, confira a leitura na revisão e veja em segundos para onde seu dinheiro vai.</p>
      <button className="btn mt-7" onClick={goImport}>Importar extrato</button></div>);

  const months = Object.entries(all.byMonth).sort().map(([m, v]: any) => ({ m: mlabel(m), key: m, Receitas: v.income / 100, Despesas: v.expense / 100 }));
  const cats = s ? Object.entries(s.byCat).map(([name, v]: any) => ({ name, v: v / 100 })).filter(c => c.v > 0).sort((a, b) => b.v - a.v) : []; const max = cats[0]?.v || 1;
  const good = (s?.net ?? 0) >= 0;
  const periodLabel = month ? mlong(month) : 'todos os períodos';
  const navBtn = 'grid h-9 w-9 place-items-center rounded-full border border-white/10 text-slate-300 transition-colors hover:text-white disabled:pointer-events-none disabled:opacity-30';

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="display text-2xl font-bold text-white sm:text-3xl">Visão geral</h1>
          <p className="mt-1 text-sm capitalize text-slate-400">{periodLabel}, sem contar transferências entre suas contas.</p></div>
        <div className="flex items-center gap-2" role="group" aria-label="Mês exibido">
          <button className={navBtn} aria-label="Mês anterior" disabled={!month || idx <= 0} onClick={() => setMonth(monthsAvail[idx - 1])}><ChevronLeft size={16} /></button>
          <select className="input w-48 py-2 capitalize" aria-label="Filtrar por mês" value={month} onChange={e => setMonth(e.target.value)}>
            {[...monthsAvail].reverse().map(m => <option key={m} value={m} className="capitalize">{mlong(m)}{m === thisMonth() ? ' (atual)' : ''}</option>)}
            <option value="">Todos os períodos</option>
          </select>
          <button className={navBtn} aria-label="Próximo mês" disabled={!month || idx >= monthsAvail.length - 1} onClick={() => setMonth(monthsAvail[idx + 1])}><ChevronRight size={16} /></button>
        </div>
      </header>

      {!s ? <Skeleton className="h-72" /> : s.empty ? (
        <section className="card rise py-10 text-center">
          <h2 className="display text-xl font-bold text-white">Sem movimentações em <span className="capitalize">{periodLabel}</span></h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">Importe o extrato deste mês ou veja um período com movimentações.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button className="btn" onClick={goImport}>Importar extrato</button>
            <button className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300 transition-colors hover:text-white" onClick={() => setMonth(monthsAvail[monthsAvail.length - 1] === thisMonth() && monthsAvail.length > 1 ? monthsAvail[monthsAvail.length - 2] : monthsAvail[monthsAvail.length - 1])}>Ver mês com movimentações</button>
            <button className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300 transition-colors hover:text-white" onClick={() => setMonth('')}>Todos os períodos</button>
          </div>
        </section>
      ) : (<>
      <section className="rise grid gap-6 overflow-hidden rounded-[28px] border border-cyan-400/15 bg-gradient-to-br from-blue-500/[.09] to-transparent p-6 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.4fr)] lg:p-8">
        <div className="flex flex-col justify-between gap-6"><div><p className="text-sm text-slate-400">Sobra {month ? 'do mês' : 'geral'}</p>
          <p className={`display mt-1 text-4xl font-extrabold sm:text-5xl ${good ? 'text-white' : 'text-red-300'}`}><CountUp value={s.net / 100} format={money} /></p>
          {s.savingsRate !== null && <p className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ${good ? 'bg-cyan-400/15 text-cyan-300' : 'bg-red-500/15 text-red-300'}`}>{good ? `Você guardou ${(s.savingsRate * 100).toFixed(0)}% do que entrou` : 'Gastos acima das entradas'}</p>}</div>
          <dl className="grid grid-cols-2 gap-4 text-sm"><div><dt className="flex items-center gap-2 text-slate-400"><i className="h-2 w-2 rounded-full bg-cyan-400" />Entradas + estornos</dt><dd className="display mt-1 text-lg font-bold text-white"><CountUp value={s.income / 100} format={money} /></dd></div>
            <div><dt className="flex items-center gap-2 text-slate-400"><i className="h-2 w-2 rounded-full bg-blue-500" />Gastos</dt><dd className="display mt-1 text-lg font-bold text-white"><CountUp value={s.expense / 100} format={money} /></dd></div></dl></div>
        <div className="h-60"><ResponsiveContainer><AreaChart data={months} margin={{ left: 0, right: 8, top: 8 }}>
          <defs><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#22d3ee" stopOpacity={.35} /><stop offset="100%" stopColor="#22d3ee" stopOpacity={0} /></linearGradient>
            <linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3b82f6" stopOpacity={.35} /><stop offset="100%" stopColor="#3b82f6" stopOpacity={0} /></linearGradient></defs>
          <CartesianGrid stroke="rgba(255,255,255,.05)" vertical={false} /><XAxis dataKey="m" stroke="#64748b" tickLine={false} axisLine={false} fontSize={12} />
          <Tooltip contentStyle={{ background: 'rgba(10,20,40,.96)', border: '1px solid rgba(255,255,255,.08)', borderRadius: 12, fontSize: 12 }} formatter={(v: number) => money(v)} />
          <Area type="monotone" dataKey="Receitas" stroke="#22d3ee" strokeWidth={2.5} fill="url(#gr)" /><Area type="monotone" dataKey="Despesas" stroke="#3b82f6" strokeWidth={2.5} fill="url(#gd)" /></AreaChart></ResponsiveContainer>
          <p className="mt-1 text-right text-[11px] text-slate-500">Evolução de todos os meses importados</p></div>
      </section>
      <Necessity s={s} all={all} month={month} />
      <div className="grid gap-5 lg:grid-cols-5">
        <section className="card lg:col-span-2"><h2 className="display mb-4 font-semibold text-white">Para onde foi o dinheiro</h2>
          {cats.length === 0 ? <p className="text-sm text-slate-500">Sem gastos neste período.</p> :
          <ul className="space-y-4">{cats.map(c => <li key={c.name}><div className="mb-1.5 flex justify-between text-sm"><span className={c.name === 'Pendente' ? 'text-amber-300' : 'text-slate-200'}>{c.name}</span>
            <span className="text-slate-400">{money(c.v)} <span className="text-slate-500">· {s.expense ? ((c.v / (s.expense / 100)) * 100).toFixed(0) : 0}%</span></span></div>
            <div className="h-1.5 rounded-full bg-white/5"><div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-1000" style={{ width: `${(c.v / max) * 100}%` }} /></div></li>)}</ul>}</section>
        <section className="card lg:col-span-3 grid gap-6 sm:grid-cols-2">
          <div><h2 className="display mb-3 font-semibold text-white">Maiores gastos</h2>{!ins ? <Skeleton className="h-40" /> : <ol className="divide-y divide-white/5">{ins.top.map((t: any, i: number) => (
            <li key={i} className="flex items-center gap-3 py-2.5 text-sm"><span className="w-4 text-slate-500">{i + 1}</span><span className="min-w-0 flex-1 truncate">{t.descricao}</span><span className="font-medium text-white">{money(t.valor)}</span></li>))}</ol>}</div>
          <div><h2 className="display mb-3 font-semibold text-white">Despesas recorrentes</h2>{!ins ? <Skeleton className="h-40" /> : ins.recurring.length === 0
            ? <p className="text-sm text-slate-500">Nada recorrente ainda. Importe mais meses para o Finanly reconhecer padrões.</p>
            : <ul className="divide-y divide-white/5">{ins.recurring.slice(0, 6).map((t: any, i: number) => <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-sm"><span className="min-w-0 flex-1 truncate">{t.descricao}</span><span className="text-slate-400">{money(t.valorMedio)}<span className="text-slate-600"> em {t.meses} meses</span></span></li>)}</ul>}</div></section>
      </div></>)}
    </div>);
}

function Necessity({ s, all, month }: { s: any; all: any; month: string }) {
  const { essential: e, nonEssential: n, unclassified: u } = s.nec; const base = e + n + u; if (!base) return null;
  const mm = Object.entries(all.byMonth).sort().map(([m, v]: any) => ({ m: mlabel(m), Essenciais: v.essential / 100, 'Não essenciais': v.nonEssential / 100 }));
  const curIdx = month ? Object.keys(all.byMonth).sort().indexOf(month) : mm.length - 1;
  const last: any = mm[curIdx] ?? mm[mm.length - 1], prev: any = mm[(curIdx >= 0 ? curIdx : mm.length - 1) - 1];
  const vr = (a: number, b?: number) => (b ? `${a >= b ? '+' : ''}${(((a - b) / b) * 100).toFixed(0)}%` : 'sem base');
  const items = [['Essenciais', e, 'bg-blue-500', 'Moradia, saúde, transporte e o que sustenta a rotina'], ['Não essenciais', n, 'bg-cyan-400', 'Conforto, lazer e escolhas pessoais'], ['Sem classificação', u, 'bg-slate-500', 'Despesas antigas aguardando revisão']].filter(i => i[1] > 0 || i[0] !== 'Sem classificação');
  return (
    <section className="card"><h2 className="display mb-4 font-semibold text-white">Como você usa o dinheiro</h2>
      <div className="flex h-3 overflow-hidden rounded-full bg-white/5">{items.map(([l, v, c]: any) => <div key={l} className={`${c} transition-all duration-1000`} style={{ width: `${(v / base) * 100}%` }} />)}</div>
      <dl className="mt-5 grid gap-4 sm:grid-cols-3">{items.map(([l, v, c, d]: any) => <div key={l}><dt className="flex items-center gap-2 text-sm text-slate-400"><i className={`h-2 w-2 rounded-full ${c}`} />{l}</dt>
        <dd className="display mt-1 text-lg font-bold text-white">{money(v / 100)} <span className="text-sm font-medium text-slate-500">{((v / base) * 100).toFixed(0)}%</span></dd>
        <p className="text-xs text-slate-500">{d}{s.income && l === 'Essenciais' ? `. Compromete ${((v / s.income) * 100).toFixed(0)}% das entradas` : ''}{s.income && l === 'Não essenciais' ? `. Equivale a ${((v / s.income) * 100).toFixed(0)}% das entradas` : ''}</p></div>)}</dl>{mm.length > 1 && last && <div className="mt-6"><p className="mb-2 text-xs text-slate-500">Evolução mensal. {month ? 'Mês exibido' : 'Último mês'} contra o anterior: essenciais {vr(last.Essenciais, prev?.Essenciais)}, não essenciais {vr(last['Não essenciais'], prev?.['Não essenciais'])}.</p>
        <div className="h-52"><ResponsiveContainer><BarChart data={mm}><CartesianGrid stroke="rgba(255,255,255,.05)" vertical={false} /><XAxis dataKey="m" stroke="#64748b" tickLine={false} axisLine={false} fontSize={12} />
          <Tooltip contentStyle={{ background: 'rgba(10,20,40,.96)', border: '1px solid rgba(255,255,255,.08)', borderRadius: 12, fontSize: 12 }} formatter={(v: number) => money(v)} /><Legend iconType="circle" />
          <Bar dataKey="Essenciais" stackId="a" fill="#3b82f6" /><Bar dataKey="Não essenciais" stackId="a" fill="#22d3ee" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></div>}</section>);
}
