import { useState, useRef, useEffect, FormEvent } from 'react'; import { Send, Sparkles } from 'lucide-react'; import { api } from '../api';
type M = { role: 'user' | 'assistant'; content: string };
const IDEAS = ['Quanto gastei nos últimos 3 meses?', 'Qual foi minha maior despesa?', 'Quais assinaturas você identificou?', 'Quanto economizo reduzindo 20% de Alimentação?'];
export default function Chat() {
  const [m, setM] = useState<M[]>([]); const [t, setT] = useState(''); const [busy, setBusy] = useState(false); const end = useRef<HTMLDivElement>(null);
  // Chaves no efeito de propósito: no Chrome atual o scrollIntoView devolve
  // uma Promise, e o React chamaria esse retorno como limpeza do efeito na
  // próxima renderização, quebrando a tela com "n is not a function".
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [m, busy]);
  async function ask(q: string) { q = q.trim(); if (!q || busy) return; setT(''); setBusy(true); const hist = m; setM([...hist, { role: 'user', content: q }]);
    try { const r = await api('/api/ai/chat', { method: 'POST', body: JSON.stringify({ message: q, history: hist }) }); setM(p => [...p, { role: 'assistant', content: typeof r?.reply === 'string' && r.reply.trim() ? r.reply : 'Não consegui concluir a consulta. Tente reformular a pergunta.' }]); }
    catch (x: any) { setM(p => [...p, { role: 'assistant', content: `Não consegui responder: ${x?.message ?? 'erro inesperado'}` }]); } finally { setBusy(false); } }
  const send = (e: FormEvent) => { e.preventDefault(); ask(t); };
  return (
    <div className="flex h-[calc(100dvh-9.5rem)] flex-col md:h-[calc(100dvh-5rem)]">
      <header className="mb-4"><h1 className="display text-2xl font-bold text-white sm:text-3xl">Chat financeiro</h1><p className="mt-1 text-sm text-slate-400">Cada número vem de uma consulta aos seus dados, nunca de estimativa.</p></header>
      <div className="flex-1 space-y-4 overflow-y-auto pr-1">
        {m.length === 0 && <div className="grid gap-2 sm:grid-cols-2">{IDEAS.map(i => <button key={i} onClick={() => ask(i)} className="card text-left text-sm text-slate-300 hover:text-white">{i}</button>)}</div>}
        {m.map((x, i) => x.role === 'user'
          ? <div key={i} className="ml-auto max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-gradient-to-br from-blue-500 to-blue-600 px-4 py-2.5 text-sm text-white">{x.content}</div>
          : <div key={i} className="flex max-w-[92%] gap-3"><span className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-blue-500 to-cyan-400"><Sparkles size={14} className="text-navy-950" /></span>
              <div className="whitespace-pre-wrap rounded-2xl rounded-tl-md border border-white/[.07] bg-white/[.03] px-4 py-2.5 text-sm leading-relaxed text-slate-200">{x.content}</div></div>)}
        {busy && <div className="flex items-center gap-1.5 pl-10" aria-label="Consultando seus dados">{[0, 1, 2].map(i => <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-cyan-400/70" style={{ animationDelay: `${i * 120}ms` }} />)}</div>}
        <div ref={end} /></div>
      <form onSubmit={send} className="mt-3 flex gap-2"><input className="input" maxLength={500} placeholder="Pergunte sobre suas finanças" aria-label="Mensagem" value={t} onChange={e => setT(e.target.value)} />
        <button className="btn px-4" aria-label="Enviar" disabled={busy || !t.trim()}><Send size={18} /></button></form></div>);
}
