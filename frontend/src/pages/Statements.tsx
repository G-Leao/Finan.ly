import { useEffect, useRef, useState, DragEvent } from 'react'; import { UploadCloud, Trash2, FileText, X, Loader2, AlertCircle, CheckCircle2, AlertTriangle, RefreshCw, Plus, Minus, PencilLine } from 'lucide-react'; import { api, brl } from '../api'; import { toast, Skeleton } from '../components/ui';
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
const lineLabel = (t: any) => `${fmtDate(t.date)} · ${t.description} · ${t.type === 'EXPENSE' ? 'Saída −' : t.type === 'TRANSFER' ? 'Transferência ' : 'Entrada +'}${brl(t.amountCents)}`;
export default function Statements({ onReview }: { onReview: (id: string) => void }) {
  const [list, setList] = useState<any[] | null>(null); const [sel, setSel] = useState<File[]>([]); const [busy, setBusy] = useState(false); const [over, setOver] = useState(false);
  const [report, setReport] = useState<any[] | null>(null); const [notice, setNotice] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null); const [preview, setPreview] = useState<any>(null);
  const [previewFile, setPreviewFile] = useState<File | null>(null); const [applying, setApplying] = useState(false); const [acceptLow, setAcceptLow] = useState(false);
  const updateInput = useRef<HTMLInputElement>(null); const updateTarget = useRef<any>(null);
  const load = () => api('/api/statements').then(setList); useEffect(() => { load(); }, []);
  const add = (fs: FileList | null) => { const pdfs = Array.from(fs ?? []).filter(f => f.type === 'application/pdf'); setNotice((fs?.length ?? 0) > pdfs.length ? 'Só aceitamos arquivos PDF. Os outros foram ignorados.' : ''); if (pdfs.length) setReport(null); setSel(p => [...p, ...pdfs]); };
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); };
  async function send() { setBusy(true); setNotice(''); const fd = new FormData(); sel.forEach(f => fd.append('files', f));
    try { const { results } = await api('/api/statements', { method: 'POST', body: fd }); setSel([]); setReport(results); await load();
    } catch (e: any) { setNotice(e.message); } finally { setBusy(false); } }
  // Atualizar extrato: manda o PDF do mês fechado, confere só a diferença na
  // prévia e confirma. Nada é excluído nem reimportado por inteiro.
  function startUpdate(s: any) { updateTarget.current = s; updateInput.current?.click(); }
  async function previewUpdate(file: File) { const s = updateTarget.current; if (!s) return;
    setUpdatingId(s.id); setNotice(''); setAcceptLow(false);
    const fd = new FormData(); fd.append('file', file);
    try { setPreview(await api(`/api/statements/${s.id}/update/preview`, { method: 'POST', body: fd })); setPreviewFile(file); }
    catch (e: any) { setPreview(null); setPreviewFile(null); setNotice(e.message); } finally { setUpdatingId(null); } }
  async function applyUpdate() { if (!preview || !previewFile) return; setApplying(true);
    const fd = new FormData(); fd.append('file', previewFile); fd.append('acceptLow', String(acceptLow));
    try { const r = await api(`/api/statements/${preview.statement.id}/update/apply`, { method: 'POST', body: fd });
      toast(`Extrato atualizado: ${r.added} novas, ${r.changed} alteradas e ${r.removed} removidas.${r.status === 'REVIEW' ? ' Revise e confirme a importação para entrar nos cálculos.' : ''}`);
      setPreview(null); setPreviewFile(null); await load();
    } catch (e: any) { setNotice(e.message); } finally { setApplying(false); } }
  const diffCount = preview ? preview.counts.added + preview.counts.changed + preview.counts.removed : 0;
  return (
    <div className="space-y-5"><header><h1 className="display text-2xl font-bold text-white sm:text-3xl">Meus extratos</h1><p className="mt-1 text-sm text-slate-400">Importe o extrato em PDF do seu banco e confira cada leitura na revisão. Envie quantos PDFs quiser. Se um falhar, os outros seguem normalmente. Importou o mês ainda aberto? Quando fechar, use Atualizar no extrato e confira só o que mudou, sem excluir e importar tudo de novo.</p></header>
      <input ref={updateInput} type="file" accept="application/pdf" hidden aria-label="PDF do extrato atualizado"
        onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) previewUpdate(f); }} />
      <label onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}
        className={`flex cursor-pointer flex-col items-center gap-3 rounded-[24px] border-2 border-dashed px-6 py-12 text-center transition-all duration-200 ${over ? 'scale-[1.01] border-cyan-400 bg-cyan-400/10' : 'border-white/10 bg-white/[.02] hover:border-cyan-400/40'}`}>
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-cyan-400/10"><UploadCloud className="text-cyan-400" size={28} /></span>
        <span className="font-semibold text-white">{over ? 'Solte para adicionar' : 'Arraste os PDFs aqui'}</span><span className="text-sm text-slate-400">ou toque para escolher no dispositivo (até 15 MB cada)</span>
        <input type="file" accept="application/pdf" multiple hidden onChange={e => { add(e.target.files); e.target.value = ''; }} /></label>
      {notice && <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-500/[.07] px-4 py-3 text-sm text-red-200"><AlertCircle size={16} className="mt-0.5 shrink-0 text-red-300" />{notice}</p>}
      {sel.length > 0 && <div className="card space-y-3"><ul className="space-y-2">{sel.map((f, i) => <li key={i} className="flex items-center gap-3 rounded-xl bg-white/[.04] px-3 py-2 text-sm"><FileText size={16} className="text-cyan-400" />
        <span className="min-w-0 flex-1 truncate">{f.name}</span><span className="text-xs text-slate-500">{(f.size / 1e6).toFixed(1)} MB</span>
        <button aria-label={`Remover ${f.name}`} disabled={busy} onClick={() => setSel(sel.filter((_, j) => j !== i))} className="text-slate-500 hover:text-red-300"><X size={16} /></button></li>)}</ul>
        <button className="btn w-full sm:w-auto" onClick={send} disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />}{busy ? 'Lendo seus extratos…' : `Importar ${sel.length} ${sel.length === 1 ? 'arquivo' : 'arquivos'}`}</button></div>}
      {report && <section aria-live="polite" className="card space-y-3">
        <div className="flex items-center gap-2"><h2 className="display flex-1 font-semibold text-white">Resumo da importação</h2>
          <button aria-label="Fechar resumo da importação" onClick={() => setReport(null)} className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-white/5 hover:text-white"><X size={16} /></button></div>
        <ul className="space-y-2">{report.map((r: any, i: number) => (
          <li key={i} className={`rounded-xl border px-4 py-3 ${r.ok ? 'border-white/[.07] bg-white/[.03]' : 'border-red-400/40 bg-red-500/[.07]'}`}>
            <div className="flex flex-wrap items-center gap-3">
              {r.ok ? <CheckCircle2 size={18} className="shrink-0 text-cyan-400" /> : <AlertCircle size={18} className="shrink-0 text-red-300" />}
              <div className="min-w-0 flex-1 basis-48"><p className="truncate text-sm font-medium text-white">{r.file}</p>
                <p className={`text-xs ${r.ok ? 'text-slate-400' : 'text-red-200'}`}>{r.ok
                  ? `${r.imported} ${r.imported === 1 ? 'movimentação lida' : 'movimentações lidas'}, aguardando sua revisão${r.duplicatesSkipped ? `. ${r.duplicatesSkipped} repetidas foram ignoradas` : ''}${r.aiDirection ? `. A IA sugeriu a direção de ${r.aiDirection} ${r.aiDirection === 1 ? 'linha ambígua' : 'linhas ambíguas'}, marcada${r.aiDirection === 1 ? '' : 's'} como a verificar na revisão` : ''}.`
                  : r.error}</p></div>
              {r.ok && <button className="btn px-3 py-1.5" onClick={() => onReview(r.statementId)}>Revisar agora</button>}</div>
            {r.ok && r.warnings?.length > 0 && <ul className="mt-2 space-y-1 border-t border-red-400/20 pt-2">{r.warnings.map((w: string, j: number) => (
              <li key={j} className="flex items-start gap-2 text-xs text-red-200"><AlertTriangle size={14} className="mt-0.5 shrink-0 text-red-300" />{w}</li>))}</ul>}
          </li>))}</ul>
        <p className="text-xs text-slate-500">Nada entra nos cálculos antes de você confirmar a revisão. As linhas em dúvida aparecem destacadas em vermelho, com o selo a verificar.</p></section>}
      {preview && <section aria-live="polite" className="card space-y-3">
        <div className="flex items-center gap-2"><RefreshCw size={18} className="shrink-0 text-cyan-400" />
          <h2 className="display min-w-0 flex-1 truncate font-semibold text-white">Atualizar extrato</h2>
          <button aria-label="Cancelar atualização" disabled={applying} onClick={() => { setPreview(null); setPreviewFile(null); }} className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-white/5 hover:text-white disabled:opacity-50"><X size={16} /></button></div>
        <p className="text-sm text-slate-400">Comparando <span className="text-slate-200">{preview.file.name}</span> com <span className="text-slate-200">{preview.statement.fileName}</span>. Nada foi gravado ainda: confira só a diferença e confirme.</p>
        {preview.file.warnings?.length > 0 && <ul className="space-y-1">{preview.file.warnings.map((w: string, j: number) => (
          <li key={j} className="flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-500/[.07] px-3 py-2 text-xs text-red-200"><AlertTriangle size={14} className="mt-0.5 shrink-0 text-red-300" />{w}</li>))}</ul>}
        {diffCount === 0 ? <p className="flex items-center gap-2 text-sm text-cyan-300"><CheckCircle2 size={16} />Nada mudou: o PDF novo tem as mesmas {preview.counts.unchanged} movimentações deste extrato.</p> : <>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-full border border-cyan-400/40 bg-cyan-400/10 px-2.5 py-1 font-semibold text-cyan-200">{preview.counts.added} novas</span>
            <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 font-semibold text-amber-200">{preview.counts.changed} alteradas</span>
            <span className="rounded-full border border-red-400/40 bg-red-500/10 px-2.5 py-1 font-semibold text-red-200">{preview.counts.removed} removidas</span>
            <span className="rounded-full border border-white/10 px-2.5 py-1 text-slate-400">{preview.counts.unchanged} sem mudança</span>
            {preview.counts.keptOutside > 0 && <span className="rounded-full border border-white/10 px-2.5 py-1 text-slate-400">{preview.counts.keptOutside} de outro mês ficam</span>}
            {preview.counts.duplicates > 0 && <span className="rounded-full border border-white/10 px-2.5 py-1 text-slate-400">{preview.counts.duplicates} repetidas de outro extrato ignoradas</span>}
          </div>
          <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
            {preview.added.length > 0 && <div><h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-cyan-200"><Plus size={14} />Entram agora</h3>
              <ul className="space-y-1">{preview.added.map((t: any, i: number) => <li key={i} className={`rounded-lg px-3 py-2 text-xs ${t.confidence === 'LOW' && t.uncertain ? 'border border-red-400/50 bg-red-500/[.07] text-red-100' : 'bg-white/[.03] text-slate-200'}`}>{lineLabel(t)}{t.category ? ` · ${t.category}` : ''}{t.confidence === 'LOW' && t.uncertain ? ' · direção a verificar' : ''}</li>)}</ul></div>}
            {preview.changed.length > 0 && <div><h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-amber-200"><PencilLine size={14} />Foram corrigidas no PDF novo</h3>
              <ul className="space-y-1">{preview.changed.map((c: any) => <li key={c.id} className="rounded-lg bg-white/[.03] px-3 py-2 text-xs text-slate-400"><span className="line-through">{lineLabel(c.before)}</span><br /><span className="text-slate-100">{lineLabel(c.after)}</span><span className="text-slate-500"> · categoria e classificação atuais ficam</span></li>)}</ul></div>}
            {preview.removed.length > 0 && <div><h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-red-200"><Minus size={14} />Saem, porque não estão no PDF novo</h3>
              <ul className="space-y-1">{preview.removed.map((t: any) => <li key={t.id} className="rounded-lg border border-red-400/20 bg-red-500/[.04] px-3 py-2 text-xs text-red-100">{lineLabel(t)}</li>)}</ul></div>}
          </div>
          {preview.lowCount > 0 && <label className="flex items-start gap-2 rounded-xl border border-red-400/40 bg-red-500/[.06] px-3 py-2.5 text-xs text-red-100">
            <input type="checkbox" disabled={applying} checked={acceptLow} onChange={e => setAcceptLow(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-red-400" />
            <span>{preview.lowCount} {preview.lowCount === 1 ? 'linha nova está' : 'linhas novas estão'} com entrada ou saída incerta, destacada{preview.lowCount === 1 ? '' : 's'} em vermelho. Aceito entrar do jeito que está e corrijo depois em Movimentações, se precisar.</span></label>}
        </>}
        <div className="flex flex-wrap gap-2">
          {diffCount > 0 && <button className="btn" disabled={applying || (preview.lowCount > 0 && !acceptLow)} onClick={applyUpdate}>{applying && <Loader2 size={16} className="animate-spin" />}{applying ? 'Atualizando…' : 'Confirmar atualização'}</button>}
          <button className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300 hover:text-white disabled:opacity-50" disabled={applying} onClick={() => { setPreview(null); setPreviewFile(null); }}>{diffCount > 0 ? 'Cancelar' : 'Fechar'}</button>
        </div>
        <p className="text-xs text-slate-500">O PDF é lido só na memória e não fica guardado. {preview.statement.status === 'PROCESSED' ? 'Este extrato já estava confirmado, então a diferença entra nos cálculos ao confirmar, sem revisar o mês inteiro de novo.' : 'Este extrato ainda está em revisão: depois de atualizar, revise e confirme a importação.'}</p>
      </section>}
      <section><h2 className="display mb-3 font-semibold text-white">Histórico de importações</h2>
        {!list ? <Skeleton className="h-20" /> : list.length === 0 ? <p className="text-sm text-slate-500">Nenhum extrato importado ainda.</p> :
          <ul className="space-y-2">{list.map(s => (
            <li key={s.id} className="card flex items-center gap-3 py-3.5"><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${s.status === 'ERROR' ? 'bg-red-500/10' : 'bg-cyan-400/10'}`}>{s.status === 'ERROR' ? <AlertCircle size={18} className="text-red-300" /> : <FileText size={18} className="text-cyan-400" />}</span>
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-white">{s.fileName}</p><p className={`text-xs ${s.status === 'ERROR' ? 'text-red-300' : 'text-slate-400'}`}>
                {s.status === 'ERROR' ? s.error : `${s.bank} · ${s.txCount} movimentações · ${s.pages} ${s.pages === 1 ? 'página' : 'páginas'}${s.duplicates ? ` · ${s.duplicates} repetidas ignoradas` : ''}${s.error ? ` · Atenção: ${s.error}` : ''}`}</p></div>
              {s.status === 'REVIEW' && <button className="btn px-3 py-1.5" disabled={updatingId === s.id || applying} onClick={() => onReview(s.id)}>Revisar</button>}
              {s.status !== 'ERROR' && <button className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-1.5 text-sm text-slate-200 transition-colors hover:border-cyan-400/40 hover:text-white disabled:opacity-50"
                disabled={busy || updatingId !== null || applying} onClick={() => startUpdate(s)} title="Enviar o PDF mais recente deste extrato e conferir só o que mudou">
                {updatingId === s.id ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}{updatingId === s.id ? 'Comparando…' : 'Atualizar'}</button>}
              <button aria-label={`Excluir ${s.fileName}`} className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-red-500/10 hover:text-red-300"
                disabled={busy || updatingId === s.id || applying} onClick={async () => { if (confirm('Excluir este extrato e todas as movimentações dele?')) { await api(`/api/statements/${s.id}`, { method: 'DELETE' }); toast('Extrato excluído.'); load(); } }}><Trash2 size={18} /></button></li>))}</ul>}</section></div>);
}
