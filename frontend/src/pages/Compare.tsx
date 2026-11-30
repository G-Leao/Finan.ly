import { useState } from 'react'; import { api } from '../api';
const iso = (d: Date) => d.toISOString().slice(0, 10); const n = new Date();
const range = (off: number) => [iso(new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() + off, 1))), iso(new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() + off + 1, 0)))];
const money = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export default function Compare() {
  const [a, setA] = useState(range(-1)); const [b, setB] = useState(range(0)); const [r, setR] = useState<any>(null); const [err, setErr] = useState('');
  async function go() { setErr(''); try { setR(await api(`/api/compare?${new URLSearchParams({ aFrom: a[0], aTo: a[1], bFrom: b[0], bTo: b[1] })}`)); } catch (e: any) { setErr(e.message); } }
  const Pick = ({ t, v, set }: { t: string; v: string[]; set: (x: string[]) => void }) => (
    <div className="card space-y-2"><p className="text-sm text-cyan-400">{t}</p><div className="flex gap-2"><input type="date" className="input" value={v[0]} onChange={e => set([e.target.value, v[1]])} /><input type="date" className="input" value={v[1]} onChange={e => set([v[0], e.target.value])} /></div></div>);
  const rows = r ? [['Receitas', r.a.receitas, r.b.receitas], ['Despesas', r.a.despesas, r.b.despesas], ['Saldo', r.a.saldo, r.b.saldo]] : [];
  const cats = r ? [...new Set([...Object.keys(r.a.porCategoria), ...Object.keys(r.b.porCategoria)])].map(c => [c, r.a.porCategoria[c] ?? 0, r.b.porCategoria[c] ?? 0]).sort((x: any, y: any) => y[2] - x[2]) : [];
  const Row = ({ l, x, y }: { l: string; x: number; y: number }) => { const d = y - x; return (
    <tr className="border-t border-white/5"><td className="py-2">{l}</td><td>{money(x)}</td><td>{money(y)}</td><td className={d > 0 ? 'text-cyan-400' : 'text-slate-400'}>{d > 0 ? '+' : ''}{money(d)}{x ? ` (${((d / x) * 100).toFixed(0)}%)` : ''}</td></tr>); };
  return (
    <div className="fade space-y-4"><h1 className="display mb-1 text-2xl font-bold text-white sm:text-3xl">Comparar períodos</h1>
      <div className="grid gap-3 sm:grid-cols-2"><Pick t="Período A" v={a} set={setA} /><Pick t="Período B" v={b} set={setB} /></div>
      <button className="btn" onClick={go}>Comparar</button>{err && <p className="text-red-400">{err}</p>}
      {r && <div className="card overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs text-slate-400"><tr><th>Item</th><th>A</th><th>B</th><th>Variação</th></tr></thead>
        <tbody>{rows.map(([l, x, y]: any) => <Row key={l} l={l} x={x} y={y} />)}{cats.map(([l, x, y]: any) => <Row key={l} l={`· ${l}`} x={x} y={y} />)}</tbody></table></div>}
    </div>);
}
