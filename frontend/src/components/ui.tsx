import { useEffect, useState, ReactNode } from 'react';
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

export const Logo = () => (
  <div className="flex items-center gap-2.5">
    <svg width="30" height="30" viewBox="0 0 64 64" aria-hidden>
      <defs><linearGradient id="finanly-logo" x1="0" y1="1" x2="1" y2="0"><stop stopColor="#3b82f6" /><stop offset="1" stopColor="#22d3ee" /></linearGradient></defs>
      <rect width="64" height="64" rx="14" fill="#050b1a" />
      <rect x="0.5" y="0.5" width="63" height="63" rx="13.5" fill="none" stroke="rgba(255,255,255,.12)" />
      <g fill="url(#finanly-logo)">
        <path d="M12 49V18a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v4.5a3 3 0 0 1-3 3H20v4h6a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3h-6v9.5a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3Z" />
        <rect x="32" y="28" width="8" height="24" rx="2.5" />
        <rect x="44" y="13" width="8" height="39" rx="2.5" />
      </g>
    </svg>
    <span className="display text-xl font-extrabold text-white">Finanly</span>
  </div>
);
