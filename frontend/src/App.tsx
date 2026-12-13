import { useState } from 'react'; import { LayoutDashboard, FileText, ListOrdered, LogOut, Brain, MessageSquare, Target, GitCompare, SlidersHorizontal, ShieldCheck } from 'lucide-react';
import { token } from './api'; import { Logo, ToastHost } from './components/ui'; import Login from './pages/Login'; import Dashboard from './pages/Dashboard';
import Statements from './pages/Statements'; import Transactions from './pages/Transactions'; import Analysis from './pages/Analysis'; import Chat from './pages/Chat'; import Goals from './pages/Goals'; import Compare from './pages/Compare'; import Review from './pages/Review'; import Rules from './pages/Rules'; import Privacy from './pages/Privacy';
const NAV = [['dash', 'Visão geral', LayoutDashboard], ['ext', 'Meus extratos', FileText], ['mov', 'Movimentações', ListOrdered], ['ia', 'Análise', Brain], ['chat', 'Chat', MessageSquare], ['goals', 'Metas', Target], ['cmp', 'Comparar', GitCompare], ['rules', 'Regras', SlidersHorizontal], ['priv', 'Privacidade', ShieldCheck]] as const;
type Page = typeof NAV[number][0];
export default function App() {
  const [authed, setAuthed] = useState(!!token.get()); const [page, setPage] = useState<Page>('dash'); const [review, setReview] = useState<string | null>(null);
  const out = () => { token.clear(); setAuthed(false); };
  if (!authed) return <><ToastHost /><Login onDone={() => setAuthed(true)} /></>;
  return (
    <div className="min-h-screen md:flex"><ToastHost />
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/5 bg-navy-950/70 p-5 backdrop-blur-xl md:flex">
        <div className="mb-8 px-2"><Logo /></div>
        <nav className="flex flex-col gap-1" aria-label="Principal">{NAV.map(([k, label, Icon]) => (
          <button key={k} onClick={() => setPage(k)} aria-current={page === k ? 'page' : undefined}
            className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${page === k ? 'bg-white/[.06] text-white' : 'text-slate-400 hover:bg-white/[.03] hover:text-slate-200'}`}>
            {page === k && <span className="absolute -left-5 h-5 w-1 rounded-r-full bg-cyan-400" />}
            <Icon size={18} className={page === k ? 'text-cyan-400' : ''} />{label}</button>))}</nav>
        <button onClick={out} className="mt-auto flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-500 transition-colors hover:text-slate-200"><LogOut size={18} />Sair</button>
      </aside>
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/5 bg-navy-950/85 px-4 py-3 backdrop-blur-xl md:hidden"><Logo />
        <button onClick={out} aria-label="Sair" className="text-slate-400"><LogOut size={20} /></button></header>
      <main key={page} className="fade mx-auto w-full max-w-6xl flex-1 p-4 pb-28 md:p-10">
        {page === 'dash' && <Dashboard goImport={() => setPage('ext')} />}{page === 'ext' && (review ? <Review id={review} onClose={() => setReview(null)} /> : <Statements onReview={setReview} />)}{page === 'mov' && <Transactions />}
        {page === 'ia' && <Analysis />}{page === 'chat' && <Chat />}{page === 'goals' && <Goals />}{page === 'cmp' && <Compare />}{page === 'rules' && <Rules />}{page === 'priv' && <Privacy onDeleted={out} />}</main>
      <nav className="fixed inset-x-0 bottom-0 z-20 flex overflow-x-auto border-t border-white/5 bg-navy-950/90 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden" aria-label="Principal">
        {NAV.map(([k, label, Icon]) => (<button key={k} onClick={() => setPage(k)} aria-current={page === k ? 'page' : undefined}
          className={`flex min-w-[4.5rem] flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${page === k ? 'text-cyan-400' : 'text-slate-500'}`}><Icon size={20} />{label}</button>))}</nav>
    </div>);
}
