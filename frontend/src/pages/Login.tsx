import { useEffect, useState, FormEvent } from 'react';
import { Eye, EyeOff, FileText, Brain, ShieldCheck, Loader2, Play } from 'lucide-react';
import { api, token } from '../api';
import { Logo, LogoMark } from '../components/ui';
import { LEGAL_VERSION } from './Legal';

// Painel vivo acima do formulário: a marca flutuando sobre a linha do gráfico
// se desenhando, para a tela não ficar estática no celular nem no computador.
function LoginArt() {
  return (
    <div aria-hidden className="relative mb-2 flex h-36 w-full max-w-sm items-center justify-center overflow-hidden rounded-[24px] border border-cyan-400/15 bg-gradient-to-br from-blue-500/[.12] via-transparent to-cyan-400/[.08] md:h-44">
      <span className="login-glow absolute h-40 w-40 rounded-full bg-cyan-400/20 blur-3xl" />
      <svg className="absolute inset-x-0 bottom-0 h-24 w-full" viewBox="0 0 320 96" preserveAspectRatio="none">
        <defs><linearGradient id="login-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#22d3ee" stopOpacity=".35" /><stop offset="100%" stopColor="#22d3ee" stopOpacity="0" /></linearGradient></defs>
        <path d="M0 84 L48 70 L96 76 L144 52 L192 58 L240 30 L288 36 L320 14 L320 96 L0 96 Z" fill="url(#login-area)" />
        <path className="login-line" d="M0 84 L48 70 L96 76 L144 52 L192 58 L240 30 L288 36 L320 14" fill="none" stroke="#22d3ee" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="240" cy="30" r="4" fill="#22d3ee" /><circle cx="320" cy="14" r="4" fill="#22d3ee" />
      </svg>
      <div className="relative flex flex-col items-center gap-2">
        <LogoMark size={64} animated />
        <span className="display text-lg font-extrabold text-white">Finanly</span>
      </div>
    </div>
  );
}

const FEATS: [typeof FileText, string, string][] = [
  [FileText, 'Importe vários extratos de uma vez', 'Arraste os PDFs e o Finanly lê cada movimentação.'],
  [Brain, 'Entenda para onde o dinheiro vai', 'Análises e respostas baseadas só nos seus dados.'],
  [ShieldCheck, 'Privacidade explicada', 'Veja o que fica guardado, o que a IA recebe e como apagar sua conta.'],
];

export default function Login({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [f, setF] = useState({ identifier: '', username: '', email: '', password: '', name: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [slow, setSlow] = useState(false);
  const [accepted, setAccepted] = useState(false);

  useEffect(() => { // o servidor gratuito dorme: avisa quando a resposta demora
    if (!busy) { setSlow(false); return; }
    const t = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(t);
  }, [busy]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (mode === 'register' && !accepted) {
      setErr('Leia e aceite a Política de Privacidade e os Termos de Uso para criar a conta.');
      return;
    }
    setBusy(true); setErr('');
    try {
      const body = mode === 'login'
        ? { identifier: f.identifier.trim(), password: f.password }
        : { username: f.username.trim(), email: f.email, password: f.password, name: f.name.trim() || undefined, acceptedTerms: accepted, termsVersion: LEGAL_VERSION };
      const r = await api<{ token: string }>(`/auth/${mode}`, { method: 'POST', body: JSON.stringify(body) });
      token.set(r.token); onDone();
    } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  }
  const switchTo = (m: 'login' | 'register') => {
    // Aproveita o que a pessoa já digitou ao trocar de tela: nome de usuário
    // vai para o cadastro, e-mail vai para o campo de e-mail.
    setF(prev => m === 'register'
      ? { ...prev, username: prev.username || (prev.identifier.includes('@') ? '' : prev.identifier), email: prev.email || (prev.identifier.includes('@') ? prev.identifier : '') }
      : { ...prev, identifier: prev.identifier || prev.username || prev.email });
    setMode(m); setErr('');
  };
  async function demo() {
    setBusy(true); setErr('');
    try {
      const r = await api<{ token: string }>('/auth/demo', { method: 'POST' });
      token.set(r.token); onDone();
    } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  }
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
        <p className="text-xs text-slate-500">Privacidade e termos explicados antes do cadastro, sem promessa falsa.</p>
      </section>

      <section className="flex flex-col items-center justify-center p-5">
        <LoginArt />
        <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-7" noValidate>
          <div className="flex items-center gap-3">
            <LogoMark size={40} animated />
            <div>
              <h2 className="display text-2xl font-bold text-white">{mode === 'login' ? 'Bem-vindo de volta' : 'Crie sua conta'}</h2>
              <p className="mt-0.5 text-sm text-slate-400">{mode === 'login' ? 'Entre para ver suas finanças.' : 'Leva menos de um minuto.'}</p>
            </div>
          </div>
          {mode === 'login' ? (
            <input className="input" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="Nome de usuário ou e-mail" aria-label="Nome de usuário ou e-mail" autoComplete="username" required value={f.identifier} onChange={e => setF({ ...f, identifier: e.target.value })} />
          ) : (
            <>
              <div>
                <input className="input" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="Nome de usuário" aria-label="Nome de usuário" autoComplete="username" maxLength={30} required value={f.username} onChange={e => setF({ ...f, username: e.target.value })} />
                <p className="mt-1.5 text-xs text-slate-500">Único no Finanly, sem diferenciar maiúsculas de minúsculas. Letras, números, ponto, hífen ou sublinhado, sem espaços.</p>
              </div>
              <input className="input" placeholder="Seu nome (opcional)" aria-label="Nome" autoComplete="name" maxLength={80} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
              <input className="input" type="email" inputMode="email" autoCapitalize="none" placeholder="E-mail" aria-label="E-mail" autoComplete="email" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
            </>
          )}
          <div className="relative">
            <input className="input pr-11" type={show ? 'text' : 'password'} placeholder={mode === 'login' ? 'Senha' : 'Senha (mín. 8 caracteres)'} aria-label="Senha" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
            <button type="button" aria-label={show ? 'Ocultar senha' : 'Mostrar senha'} onClick={() => setShow(!show)} className="absolute right-3 top-3 text-slate-500 hover:text-slate-200">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
          {mode === 'register' && (
            <div className="flex items-start gap-2.5 text-sm leading-6 text-slate-300">
              <input id="aceite-legal" type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-cyan-400" checked={accepted} onChange={e => setAccepted(e.target.checked)} />
              <p>
                <label htmlFor="aceite-legal">Li e aceito a </label>
                <a className="font-medium text-cyan-300 underline-offset-2 hover:underline" href="/privacidade" target="_blank" rel="noreferrer">Política de Privacidade</a>
                {' e os '}
                <a className="font-medium text-cyan-300 underline-offset-2 hover:underline" href="/termos" target="_blank" rel="noreferrer">Termos de Uso</a>
                <label htmlFor="aceite-legal"> do Finanly, versão {LEGAL_VERSION}.</label>
              </p>
            </div>
          )}
          {err && (
            <div role="alert" className="space-y-2 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">
              <p>{err}</p>
              {noAccount && <button type="button" onClick={() => switchTo('register')} className="font-semibold text-cyan-300 underline-offset-2 hover:underline">Ainda não tem conta? Criar conta</button>}
              {hasAccount && <button type="button" onClick={() => switchTo('login')} className="font-semibold text-cyan-300 underline-offset-2 hover:underline">Entrar com esta conta</button>}
            </div>
          )}
          <button className="btn w-full" disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />}{mode === 'login' ? 'Entrar' : 'Criar conta'}</button>
          <button type="button" className="flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/30 px-4 py-2.5 text-sm font-semibold text-cyan-300 transition-colors hover:bg-cyan-400/10 disabled:opacity-50" disabled={busy} onClick={demo}><Play size={16} />Ver demonstração</button>
          <p className="text-center text-xs text-slate-500">Conta demo com dados fictícios, isolada dos dados reais.</p>
          {slow && <p className="text-center text-xs text-slate-400">Acordando o servidor, pode levar até 1 minuto na primeira vez…</p>}
          <button type="button" className="w-full text-sm text-slate-400 transition-colors hover:text-cyan-400" onClick={() => switchTo(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Ainda não tenho conta' : 'Já tenho conta'}</button>
          <p className="text-center text-xs leading-5 text-slate-500">
            <a className="text-slate-400 underline-offset-2 hover:text-cyan-300 hover:underline" href="/privacidade" target="_blank" rel="noreferrer">Política de Privacidade</a>
            {' · '}
            <a className="text-slate-400 underline-offset-2 hover:text-cyan-300 hover:underline" href="/termos" target="_blank" rel="noreferrer">Termos de Uso</a>
          </p>
        </form>
      </section>
    </div>
  );
}
