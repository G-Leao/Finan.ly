import { Component, ReactNode, useEffect, useId, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';

export const toast = (msg: string, ok = true) => window.dispatchEvent(new CustomEvent('finanly:toast', { detail: { msg, ok, id: Math.random() } }));

export function ToastHost() {
  const [l, setL] = useState<any[]>([]);
  useEffect(() => {
    const h = (e: any) => { setL(p => [...p, e.detail]); setTimeout(() => setL(p => p.filter(x => x.id !== e.detail.id)), 4500); };
    window.addEventListener('finanly:toast', h);
    return () => window.removeEventListener('finanly:toast', h);
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-3 top-16 z-50 flex flex-col items-center gap-2 md:inset-x-auto md:right-4 md:top-4 md:items-end" role="status" aria-live="polite">
      {l.map(t => (
        <div key={t.id} className="rise pointer-events-auto flex w-full max-w-sm items-start gap-2 rounded-xl border border-white/10 bg-navy-900/95 px-4 py-3 text-sm shadow-2xl backdrop-blur">
          {t.ok ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-cyan-400" /> : <XCircle size={16} className="mt-0.5 shrink-0 text-red-400" />}{t.msg}
        </div>
      ))}
    </div>
  );
}

export function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0; const s = performance.now();
    const step = (t: number) => { const p = Math.min((t - s) / 1000, 1); setV(value * (1 - Math.pow(1 - p, 3))); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{format(v)}</>;
}

export const Skeleton = ({ className = '' }: { className?: string }) => <div className={`skeleton ${className}`} />;

// Cada instância ganha o próprio gradiente: com id repetido, o navegador
// apontava todas as logos para a primeira do documento, que no celular fica
// na seção escondida do login, e a marca caía no preto.
export const LogoMark = ({ size = 30, animated = false }: { size?: number; animated?: boolean }) => {
  const gid = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className={animated ? 'logo-float shrink-0' : 'shrink-0'}>
      <defs>
        <linearGradient id={gid} x1="0" y1="1" x2="1" y2="0">
          <stop stopColor="#3b82f6" /><stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill="#0a1428" />
      <rect x="0.5" y="0.5" width="63" height="63" rx="13.5" fill="none" stroke="rgba(255,255,255,.14)" />
      <g fill={`url(#${gid})`}>
        <path className={animated ? 'logo-bar' : undefined} style={animated ? { animationDelay: '0s' } : undefined} d="M12 49V18a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v4.5a3 3 0 0 1-3 3H20v4h6a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3h-6v9.5a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3Z" />
        <rect className={animated ? 'logo-bar' : undefined} style={animated ? { animationDelay: '.18s' } : undefined} x="32" y="28" width="8" height="24" rx="2.5" />
        <rect className={animated ? 'logo-bar' : undefined} style={animated ? { animationDelay: '.36s' } : undefined} x="44" y="13" width="8" height="39" rx="2.5" />
      </g>
      {animated && (
        <>
          <path className="logo-draw" d="M14 44 L26 34 L36 38 L48 20" fill="none" stroke="#e0f7ff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle className="logo-dot" cx="48" cy="20" r="3" fill="#e0f7ff" />
        </>
      )}
    </svg>
  );
};

export const Logo = () => (
  <div className="flex items-center gap-2.5">
    <LogoMark />
    <span className="display text-xl font-extrabold text-white">Finanly</span>
  </div>
);

// Se uma tela quebrar na renderização, mostro um aviso recuperável em vez de
// deixar o app inteiro em branco. A navegação continua de pé, o erro aparece
// para a causa não ficar escondida e dá para tentar a tela de novo no lugar.
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error) { console.error('Tela quebrou na renderização', error); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="card space-y-3" role="alert">
        <h2 className="display text-lg font-semibold text-white">Algo quebrou nesta tela</h2>
        <p className="text-sm text-slate-400">Seus dados continuam intactos. Tente abrir a tela de novo ou recarregue a página.</p>
        <p className="break-words rounded-xl bg-red-500/10 px-3 py-2 text-xs text-red-300">{this.state.error.message || 'Erro inesperado de renderização.'}</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn" onClick={() => this.setState({ error: null })}>Tentar de novo</button>
          <button className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300 transition-colors hover:text-white" onClick={() => location.reload()}>Recarregar página</button>
        </div>
      </div>
    );
  }
}
