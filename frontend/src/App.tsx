import { useEffect, useState } from 'react';
import { LayoutDashboard, FileText, ListOrdered, LogOut, Brain, MessageSquare, Target, GitCompare, SlidersHorizontal, ShieldCheck, Menu } from 'lucide-react';
import { token } from './api';
import { ErrorBoundary, Logo, ToastHost } from './components/ui';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Statements from './pages/Statements';
import Transactions from './pages/Transactions';
import Analysis from './pages/Analysis';
import Chat from './pages/Chat';
import Goals from './pages/Goals';
import Compare from './pages/Compare';
import Review from './pages/Review';
import Rules from './pages/Rules';
import Privacy from './pages/Privacy';
import LegalPage from './pages/Legal';

const NAV = [
  { k: 'dash', label: 'Visão geral', short: 'Início', Icon: LayoutDashboard },
  { k: 'ext', label: 'Meus extratos', short: 'Extratos', Icon: FileText },
  { k: 'mov', label: 'Movimentações', short: 'Movimentos', Icon: ListOrdered },
  { k: 'chat', label: 'Chat', short: 'Chat', Icon: MessageSquare },
  { k: 'ia', label: 'Análise', short: 'Análise', Icon: Brain },
  { k: 'goals', label: 'Metas', short: 'Metas', Icon: Target },
  { k: 'cmp', label: 'Comparar', short: 'Comparar', Icon: GitCompare },
  { k: 'rules', label: 'Regras', short: 'Regras', Icon: SlidersHorizontal },
  { k: 'priv', label: 'Privacidade', short: 'Privacidade', Icon: ShieldCheck },
] as const;
type Page = typeof NAV[number]['k'];
const PRIMARY: readonly Page[] = ['dash', 'ext', 'mov', 'chat']; // o resto fica em "Mais" no celular

export default function App() {
  const [authed, setAuthed] = useState(!!token.get());
  const [page, setPage] = useState<Page>('dash');
  const [review, setReview] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const out = () => { token.clear(); setMore(false); setAuthed(false); };
  const go = (k: Page) => { setPage(k); setReview(null); setMore(false); window.scrollTo({ top: 0 }); };

  useEffect(() => {
    if (!more) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') setMore(false); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [more]);

  // Página pública de privacidade e termos, acessível antes do login e
  // também com a sessão aberta, para o link poder ser compartilhado.
  const legalSection = window.location.pathname === '/termos' ? 'termos'
    : window.location.pathname === '/privacidade' ? 'privacidade' : null;
  if (legalSection) return <LegalPage section={legalSection} />;
  if (!authed) return <><ToastHost /><Login onDone={() => setAuthed(true)} /></>;
  const inMore = !PRIMARY.includes(page);

  return (
    <div className="min-h-screen md:flex">
      <ToastHost />

      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/5 bg-navy-950/70 p-5 backdrop-blur-xl md:flex">
        <div className="mb-8 px-2"><Logo /></div>
        <nav className="flex flex-col gap-1" aria-label="Principal">
          {NAV.map(({ k, label, Icon }) => (
            <button key={k} onClick={() => go(k)} aria-current={page === k ? 'page' : undefined}
              className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${page === k ? 'bg-white/[.06] text-white' : 'text-slate-400 hover:bg-white/[.03] hover:text-slate-200'}`}>
              {page === k && <span className="absolute -left-5 h-5 w-1 rounded-r-full bg-cyan-400" />}
              <Icon size={18} className={page === k ? 'text-cyan-400' : ''} />{label}
            </button>
          ))}
        </nav>
        <button onClick={out} className="mt-auto flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-500 transition-colors hover:text-slate-200"><LogOut size={18} />Sair</button>
      </aside>

      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/5 bg-navy-950/85 px-4 py-3 backdrop-blur-xl md:hidden"><Logo /></header>

      <main className="mx-auto w-full max-w-6xl flex-1 p-4 pb-28 md:p-10 md:pb-10">
        <ErrorBoundary key={page + (review ?? '')}><div key={page} className="fade">
          {page === 'dash' && <Dashboard goImport={() => go('ext')} />}
          {page === 'ext' && (review ? <Review id={review} onClose={() => setReview(null)} /> : <Statements onReview={setReview} />)}
          {page === 'mov' && <Transactions />}
          {page === 'ia' && <Analysis />}
          {page === 'chat' && <Chat />}
          {page === 'goals' && <Goals />}
          {page === 'cmp' && <Compare />}
          {page === 'rules' && <Rules />}
          {page === 'priv' && <Privacy onDeleted={out} />}
        </div></ErrorBoundary>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-white/5 bg-navy-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden" aria-label="Principal">
        {NAV.filter(n => PRIMARY.includes(n.k)).map(({ k, short, Icon }) => (
          <button key={k} onClick={() => go(k)} aria-current={page === k ? 'page' : undefined}
            className={`flex min-h-[3.75rem] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${page === k ? 'text-cyan-400' : 'text-slate-500'}`}>
            <Icon size={22} />{short}
          </button>
        ))}
        <button onClick={() => setMore(true)} aria-haspopup="dialog" aria-expanded={more}
          className={`flex min-h-[3.75rem] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${inMore ? 'text-cyan-400' : 'text-slate-500'}`}>
          <Menu size={22} />Mais
        </button>
      </nav>

      {more && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Mais opções">
          <button className="absolute inset-0 bg-black/60" aria-label="Fechar" onClick={() => setMore(false)} />
          <div className="rise absolute inset-x-0 bottom-0 rounded-t-3xl border-t border-white/10 bg-navy-900 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/20" />
            <ul className="grid grid-cols-3 gap-2">
              {NAV.filter(n => !PRIMARY.includes(n.k)).map(({ k, label, Icon }) => (
                <li key={k}>
                  <button onClick={() => go(k)} className={`flex w-full flex-col items-center gap-2 rounded-2xl px-2 py-4 text-xs font-medium transition-colors ${page === k ? 'bg-white/[.06] text-cyan-300' : 'text-slate-300 hover:bg-white/[.04]'}`}>
                    <Icon size={22} />{label}
                  </button>
                </li>
              ))}
            </ul>
            <button onClick={out} className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-white/10 py-3 text-sm text-slate-300"><LogOut size={18} />Sair</button>
          </div>
        </div>
      )}
    </div>
  );
}
