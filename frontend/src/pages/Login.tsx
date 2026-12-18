import { useEffect, useState, FormEvent } from 'react';
import { Eye, EyeOff, FileText, Brain, ShieldCheck, Loader2 } from 'lucide-react';
import { api, token } from '../api';
import { Logo } from '../components/ui';

const FEATS: [typeof FileText, string, string][] = [
  [FileText, 'Importe vários extratos de uma vez', 'Arraste os PDFs e o Finanly lê cada movimentação.'],
  [Brain, 'Entenda para onde o dinheiro vai', 'Análises e respostas baseadas só nos seus dados.'],
  [ShieldCheck, 'Seus dados ficam só seus', 'Isolados por conta, com exclusão quando você quiser.'],
];

export default function Login({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [f, setF] = useState({ email: '', password: '', name: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [slow, setSlow] = useState(false);

  useEffect(() => { // o servidor gratuito dorme: avisa quando a resposta demora
    if (!busy) { setSlow(false); return; }
    const t = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(t);
  }, [busy]);

  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const body = mode === 'login' ? { email: f.email, password: f.password } : { email: f.email, password: f.password, name: f.name.trim() || undefined };
      const r = await api<{ token: string }>(`/auth/${mode}`, { method: 'POST', body: JSON.stringify(body) });
      token.set(r.token); onDone();
    } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  }
  const switchTo = (m: 'login' | 'register') => { setMode(m); setErr(''); };
  const noAccount = mode === 'login' && /incorretos/.test(err);
  const hasAccount = mode === 'register' && /já tem conta/.test(err);

  return (
    <div className="grid min-h-screen md:grid-cols-[1.1fr_1fr]">
      <section className="hidden flex-col justify-between p-12 md:flex">
        <Logo />
        <div className="rise max-w-lg">
          <h1 className="display text-5xl font-extrabold leading-[1.05] text-white">Suas finanças, <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">sem planilha.</span></h1>
          <ul className="mt-10 space-y-6">{FEATS.map(([I, t, d]) => (
            <li key={t} className="flex gap-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-cyan-400/20 bg-cyan-400/10"><I size={18} className="text-cyan-400" /></span>
              <div><p className="font-semibold text-white">{t}</p><p className="text-sm text-slate-400">{d}</p></div>
            </li>))}
          </ul>
        </div>
        <p className="text-xs text-slate-500">Feito para a LGPD: seus dados, suas regras.</p>
      </section>

      <section className="flex items-center justify-center p-5">
        <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-7" noValidate>
          <div className="md:hidden"><Logo /></div>
          <div>
            <h2 className="display text-2xl font-bold text-white">{mode === 'login' ? 'Bem-vindo de volta' : 'Crie sua conta'}</h2>
            <p className="mt-1 text-sm text-slate-400">{mode === 'login' ? 'Entre para ver suas finanças.' : 'Leva menos de um minuto.'}</p>
          </div>
          {mode === 'register' && <input className="input" placeholder="Seu nome (opcional)" aria-label="Nome" autoComplete="name" maxLength={80} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />}
          <input className="input" type="email" inputMode="email" autoCapitalize="none" placeholder="E-mail" aria-label="E-mail" autoComplete="email" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
          <div className="relative">
            <input className="input pr-11" type={show ? 'text' : 'password'} placeholder={mode === 'login' ? 'Senha' : 'Senha (mín. 8 caracteres)'} aria-label="Senha" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
            <button type="button" aria-label={show ? 'Ocultar senha' : 'Mostrar senha'} onClick={() => setShow(!show)} className="absolute right-3 top-3 text-slate-500 hover:text-slate-200">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
          {err && (
            <div role="alert" className="space-y-2 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">
              <p>{err}</p>
              {noAccount && <button type="button" onClick={() => switchTo('register')} className="font-semibold text-cyan-300 underline-offset-2 hover:underline">Ainda não tem conta? Criar conta</button>}
              {hasAccount && <button type="button" onClick={() => switchTo('login')} className="font-semibold text-cyan-300 underline-offset-2 hover:underline">Entrar com esta conta</button>}
            </div>
          )}
          <button className="btn w-full" disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />}{mode === 'login' ? 'Entrar' : 'Criar conta'}</button>
          {slow && <p className="text-center text-xs text-slate-400">Acordando o servidor, pode levar até 1 minuto na primeira vez…</p>}
          <button type="button" className="w-full text-sm text-slate-400 transition-colors hover:text-cyan-400" onClick={() => switchTo(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Ainda não tenho conta' : 'Já tenho conta'}</button>
        </form>
      </section>
    </div>
  );
}
