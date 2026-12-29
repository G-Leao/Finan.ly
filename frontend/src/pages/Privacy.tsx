import { useEffect, useState } from 'react';
import { AtSign, Download, FileText, Loader2, ShieldCheck, Trash2 } from 'lucide-react';
import { api, token, API } from '../api';
import { toast } from '../components/ui';
import { LEGAL_VERSION, LegalDocument } from './Legal';

interface Me { email: string; username: string | null; name: string; termsAcceptedAt: string | null; termsVersion: string | null; currentTermsVersion: string; isDemo: boolean }

export default function Privacy({ onDeleted }: { onDeleted: () => void }) {
  const [pw, setPw] = useState(''); const [ok, setOk] = useState(false); const [busy, setBusy] = useState(false);
  const [me, setMe] = useState<Me | null>(null); const [loadingMe, setLoadingMe] = useState(true);
  const [username, setUsername] = useState(''); const [usernamePw, setUsernamePw] = useState(''); const [savingUsername, setSavingUsername] = useState(false);
  const [accepted, setAccepted] = useState(false); const [savingAcceptance, setSavingAcceptance] = useState(false);

  useEffect(() => {
    api<Me>('/api/me').then(setMe).catch(() => setMe(null)).finally(() => setLoadingMe(false));
  }, []);

  async function exportar() { const r = await fetch(API + '/api/me/export', { headers: { Authorization: `Bearer ${token.get()}` } });
    if (!r.ok) return toast('Não foi possível exportar seus dados.', false);
    const url = URL.createObjectURL(await r.blob()); const a = document.createElement('a'); a.href = url; a.download = 'finanly-meus-dados.json'; a.click(); URL.revokeObjectURL(url); }
  async function apagar() { setBusy(true); try { await api('/api/me', { method: 'DELETE', body: JSON.stringify({ password: pw }) }); toast('Conta e dados apagados.'); onDeleted(); } catch (e: any) { toast(e.message, false); } finally { setBusy(false); } }
  async function salvarUsername() {
    setSavingUsername(true);
    try {
      const r = await api<{ username: string }>('/api/me/username', { method: 'POST', body: JSON.stringify({ username: username.trim(), password: usernamePw }) });
      setMe(prev => prev ? { ...prev, username: r.username } : prev);
      setUsername(''); setUsernamePw('');
      toast(`Nome de usuário ${r.username} definido. Agora você entra com ele e sua senha.`);
    } catch (e: any) { toast(e.message, false); } finally { setSavingUsername(false); }
  }

  async function registrarAceite() {
    setSavingAcceptance(true);
    try {
      const r = await api<{ termsAcceptedAt: string; termsVersion: string }>('/api/me/legal-acceptance', {
        method: 'POST',
        body: JSON.stringify({ acceptedTerms: accepted, termsVersion: LEGAL_VERSION }),
      });
      setMe(prev => prev ? { ...prev, termsAcceptedAt: r.termsAcceptedAt, termsVersion: r.termsVersion } : prev);
      setAccepted(false);
      toast('Aceite registrado. Obrigado por ler com calma.');
    } catch (e: any) { toast(e.message, false); } finally { setSavingAcceptance(false); }
  }
  const aceiteAtual = Boolean(me?.termsAcceptedAt) && me?.termsVersion === (me?.currentTermsVersion ?? LEGAL_VERSION);
  const aceiteData = me?.termsAcceptedAt
    ? new Date(me.termsAcceptedAt).toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' })
    : null;

  return (
    <div className="space-y-5"><header><h1 className="display text-2xl font-bold text-white sm:text-3xl">Privacidade</h1><p className="mt-1 text-sm text-slate-400">Seus dados financeiros são seus.</p></header>
      <section className="card space-y-2 text-sm"><h2 className="display flex items-center gap-2 font-semibold text-white"><ShieldCheck size={18} className="text-cyan-400" />Como tratamos seus dados</h2>
        <ul className="list-disc space-y-1.5 pl-5 leading-6 text-slate-300">
          <li>O arquivo PDF fica só na memória durante a leitura e não é guardado. As movimentações lidas e os metadados do extrato, incluindo nome do arquivo e hash dele, ficam guardados na sua conta até você excluir o extrato ou a conta.</li>
          <li>Cada conta enxerga apenas os próprios dados. Para operar, eu uso Vercel na interface, Render na API e Neon no banco de dados.</li>
          <li>A IA é opcional, com Gemini primeiro e OpenAI como reserva. Conforme o recurso, ela pode receber descrições curtas, totais, categorias, maiores despesas com data e valor, recorrentes, lançamentos resumidos, a sua pergunta e o histórico recente do chat. Nunca recebe o PDF nem a sua senha, e pode errar.</li>
          <li>Hoje não há cobrança, publicidade, venda de dados nem analytics no código. O texto completo está no fim desta página e também na página pública, antes do login.</li>
        </ul></section>
      <section className="card space-y-3">
        <h2 className="display flex items-center gap-2 font-semibold text-white"><FileText size={18} className="text-cyan-400" />Aceite de privacidade e termos</h2>
        {loadingMe ? <p className="flex items-center gap-2 text-sm text-slate-400"><Loader2 size={16} className="animate-spin" />Carregando sua conta…</p>
          : me?.isDemo ? <p className="text-sm leading-6 text-slate-400">Você está na conta de demonstração, com dados fictícios. Ela não registra aceite. A <a className="font-medium text-cyan-300 underline-offset-2 hover:underline" href="/privacidade" target="_blank" rel="noreferrer">Política de Privacidade</a> e os <a className="font-medium text-cyan-300 underline-offset-2 hover:underline" href="/termos" target="_blank" rel="noreferrer">Termos de Uso</a> ficam públicos para leitura antes do cadastro.</p>
          : aceiteAtual ? <p className="text-sm leading-6 text-slate-400">Você aceitou a versão <strong className="text-white">{me?.termsVersion}</strong> da Política de Privacidade e dos Termos de Uso em <strong className="text-white">{aceiteData}</strong>. Esse registro entra na exportação dos seus dados.</p>
          : <>
              <p className="text-sm leading-6 text-slate-400">{me?.termsVersion
                ? `O seu aceite registrado é da versão ${me.termsVersion}. A versão atual é ${LEGAL_VERSION}. Leia o texto completo no fim desta página e registre o aceite da versão atual quando estiver de acordo.`
                : `A sua conta foi criada antes do registro de aceite. A versão atual dos textos é ${LEGAL_VERSION}. Leia o texto completo no fim desta página e registre o aceite quando estiver de acordo. A sua conta continua funcionando enquanto isso.`}</p>
              <div className="flex items-start gap-2.5 text-sm leading-6 text-slate-300">
                <input id="aceite-legal-conta" type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-cyan-400" disabled={savingAcceptance} checked={accepted} onChange={e => setAccepted(e.target.checked)} />
                <p>
                  <label htmlFor="aceite-legal-conta">Li e aceito a </label>
                  <a className="font-medium text-cyan-300 underline-offset-2 hover:underline" href="/privacidade" target="_blank" rel="noreferrer">Política de Privacidade</a>
                  {' e os '}
                  <a className="font-medium text-cyan-300 underline-offset-2 hover:underline" href="/termos" target="_blank" rel="noreferrer">Termos de Uso</a>
                  <label htmlFor="aceite-legal-conta"> do Finanly, versão {LEGAL_VERSION}.</label>
                </p>
              </div>
              <button className="btn" disabled={savingAcceptance || !accepted} onClick={registrarAceite}>{savingAcceptance && <Loader2 size={16} className="animate-spin" />}Registrar aceite</button>
            </>}
      </section>
      <section className="card space-y-3">
        <h2 className="display flex items-center gap-2 font-semibold text-white"><AtSign size={18} className="text-cyan-400" />Nome de usuário</h2>
        {loadingMe ? <p className="flex items-center gap-2 text-sm text-slate-400"><Loader2 size={16} className="animate-spin" />Carregando sua conta…</p>
          : me?.username ? <p className="text-sm text-slate-400">Você entra com o nome de usuário <strong className="text-white">{me.username}</strong> e sua senha. Ele é único no Finanly, sem diferenciar maiúsculas de minúsculas, e não pode ser trocado.</p>
          : <>
              <p className="text-sm text-slate-400">Escolha um nome para entrar sem o e-mail. Ele é único no Finanly, sem diferenciar maiúsculas de minúsculas: se o seu nome é Gustavo, ninguém mais consegue registrar gustavo nem GUSTAVO. Depois de definido, não pode ser trocado.</p>
              <input className="input" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="Nome de usuário" aria-label="Nome de usuário" autoComplete="username" maxLength={30} disabled={savingUsername} value={username} onChange={e => setUsername(e.target.value)} />
              <input className="input" type="password" placeholder="Confirme sua senha" aria-label="Senha para confirmar o nome de usuário" autoComplete="current-password" disabled={savingUsername} value={usernamePw} onChange={e => setUsernamePw(e.target.value)} />
              <button className="btn" disabled={savingUsername || !username.trim() || !usernamePw} onClick={salvarUsername}>{savingUsername && <Loader2 size={16} className="animate-spin" />}Definir nome de usuário</button>
            </>}
      </section>
      <section className="card space-y-3"><h2 className="display font-semibold text-white">Exportar meus dados</h2><p className="text-sm text-slate-400">Baixe uma cópia completa em JSON: conta, registro de aceite, extratos, movimentações, metas, regras e histórico de edições. Em Movimentações, você também exporta as movimentações em CSV.</p>
        <button className="btn" onClick={exportar}><Download size={16} />Baixar meus dados</button></section>
      <section className="card space-y-3 border-red-400/20"><h2 className="display font-semibold text-red-300">Excluir minha conta</h2>
        <p className="text-sm text-slate-400">Apaga definitivamente sua conta, extratos, movimentações, metas e regras. Não dá para desfazer.</p>
        <input className="input" type="password" placeholder="Digite sua senha" aria-label="Senha" value={pw} onChange={e => setPw(e.target.value)} />
        <label className="flex items-center gap-2 text-sm text-slate-300"><input type="checkbox" className="h-4 w-4 accent-red-400" checked={ok} onChange={e => setOk(e.target.checked)} />Entendo que isso é permanente</label>
        <button className="inline-flex items-center gap-2 rounded-xl bg-red-500/90 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500 disabled:pointer-events-none disabled:opacity-40" disabled={!ok || !pw || busy} onClick={apagar}><Trash2 size={16} />Excluir tudo</button></section>
      <section className="card">
        <details>
          <summary className="display cursor-pointer font-semibold text-white">Ler a Política de Privacidade e os Termos de Uso completos</summary>
          <div className="mt-5 border-t border-white/[.07] pt-5"><LegalDocument /></div>
        </details>
      </section></div>);
}
