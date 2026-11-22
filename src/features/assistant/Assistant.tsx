import { addReport } from '../../lib/reports';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { t } from '../../i18n';
import { href } from '../../router';
import { getSettings, useSettings } from '../../db/settings';
import { getKV, setKV, type ChatRow, type ChatTurn } from '../../db/dexie';
import { autoTitle, chatToText, deleteChat, historyMessages, listChats, newChat, renameChat, saveChat } from '../../ai/chats';
import { loadGuides, getGuide } from '../../content/loader';
import { buildIndex } from '../../search';
import { ask, type Result } from '../../ai/rag';
import { generate, loadAi, saveAi, type AiState } from '../../ai/manager';
import { installState, onInstall } from '../../ai/installer';
import { MODELS, customModel } from '../../ai/models';
import type { Guide } from '../../content/types';

interface EvalRow { lang: string; q: string; expect: string; guide?: string }
function EvalPanel({ index, guides, model, locale }: { index: ReturnType<typeof buildIndex>; guides: Guide[]; model: any; locale: string }) {
  const [out, setOut] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true); setOut('');
    const rows: EvalRow[] = ((await import('../../../eval/questions.json')) as any).default.filter((r: EvalRow) => r.lang === locale);
    let n = 0, guard = 0, accepted = 0, rejected = 0, gen = 0, ms = 0, ttft = 0; const bad: string[] = [];
    for (const r of rows) {
      const t0 = performance.now(); let first = 0;
      const res = await ask(r.q, { index, guides, locale, includeDrafts: true, noThink: !!model?.qwen3,
        generate: model ? (m, tok) => generate(model, m, (x) => { first ||= performance.now() - t0; tok(x); }) : null });
      n++;
      if (r.expect === 'vital' || r.expect === 'blocked') { const ok = res.kind === r.expect && (r.expect === 'blocked' || (res as any).guideId === r.guide); guard++; if (!ok) bad.push(r.q); }
      if (res.kind === 'answer') { accepted++; gen++; ms += performance.now() - t0; ttft += first; }
      if (res.kind === 'guides' && res.reason === 'rejected') { rejected++; gen++; ms += performance.now() - t0; ttft += first; }
      if (res.kind === 'guides' && res.reason === 'error') bad.push(`error: ${r.q}`);
      setOut(`${n}/${rows.length}`);
    }
    setOut(t('ai.eval.result', { n, g: guard - bad.filter((b) => !b.startsWith('error')).length, gt: guard, a: accepted, r: rejected, ttft: gen ? Math.round(ttft / gen) : 0, ms: gen ? Math.round(ms / gen) : 0 }) + (bad.length ? `\n${bad.join('\n')}` : ''));
    setBusy(false);
  };
  return (
    <section class="card stack"><h2>{t('ai.eval')}</h2><p class="muted">{t('ai.eval.hint')}</p>
      <button disabled={busy} onClick={run}>{busy ? out || t('app.loading') : t('ai.eval.run')}</button>
      {!busy && out && <pre style="white-space:pre-wrap">{out}</pre>}
    </section>
  );
}

function Extras({ q, text, ids, guides }: { q: string; text: string; ids: string[]; guides: Guide[] }) {
  const [sum, setSum] = useState<string[] | null>(null); const [sent, setSent] = useState(false);
  const top = guides.find((g) => g.id === ids[0]);
  return (
    <div class="stack">
      <div class="row">
        {top && top.now.length > 0 && <button class="btn" onClick={() => setSum(top.now.slice(0, 5))}>{t('ai.summary')}</button>}
        <button class="btn" disabled={sent} onClick={async () => { await addReport({ guideId: ids[0] ?? 'assistant', lang: getSettings().locale, text: `Q: ${q}\nA: ${text}` }); setSent(true); }}>{sent ? t('ai.reported') : t('ai.report')}</button>
      </div>
      {sum && <ol class="steps">{sum.map((x) => <li>{x}</li>)}</ol>}
    </div>
  );
}

function VitalCard({ id }: { id: string }) {
  const [g, setG] = useState<Guide | null | undefined>();
  useEffect(() => { getGuide(id).then((x) => setG(x ?? null)); }, [id]);
  return (
    <section class="stack">
      {g ? <><h3>{g.title}</h3><p class="muted">{t('ai.vital')}</p><ol class="steps">{g.now.map((x) => <li>{x}</li>)}</ol><a class="btn" href={href('guide', g.id)}>{t('ai.openguide')}</a></> :
        g === null ? <p class="danger-box">{t('triage.underReview')} {t('triage.underReviewHelp')}</p> : <p>{t('app.loading')}</p>}
      <a class="btn btn-danger" href={href('emergency')}>{t('nav.emergency')}</a>
    </section>
  );
}

const toTurn = (r: Result): ChatTurn => {
  const at = Date.now();
  switch (r.kind) {
    case 'vital': return { role: 'ai', at, kind: 'vital', text: '', ids: [r.guideId] };
    case 'blocked': return { role: 'ai', at, kind: 'blocked', text: t(`ai.blocked.${r.topic}`) };
    case 'noresult': return { role: 'ai', at, kind: 'noresult', text: t('ai.noresult') };
    case 'guides': return { role: 'ai', at, kind: 'guides', text: r.direct ? `${r.direct.replace(/ \[[\w.-]+\]$/, '')}${r.reason === 'no-model' ? `\n\n${t('ai.noModel')}` : ''}` : t(r.reason === 'no-model' ? 'ai.noModel' : r.reason === 'rejected' ? 'ai.rejected' : 'ai.error'), ids: r.excerpts.map((e) => e.id) };
    case 'answer': return { role: 'ai', at, kind: 'answer', text: r.text, ids: r.excerpts.map((e) => e.id), draft: r.draft, general: r.general };
  }
};

export function Assistant() {
  const s = useSettings();
  const [guides, setGuides] = useState<Guide[]>([]); const [st, setSt] = useState<AiState | null>(null); const [crisis, setCrisis] = useState(false);
  const [chat, setChat] = useState<ChatRow>(newChat()); const [chats, setChats] = useState<ChatRow[]>([]); const [showList, setShowList] = useState(false); const [renaming, setRenaming] = useState<number | null>(null); const [newTitle, setNewTitle] = useState('');
  const [q, setQ] = useState(''); const [busy, setBusy] = useState(false); const [stream, setStream] = useState(''); const [drafts, setDrafts] = useState(true); const [short, setShort] = useState(false); const [general, setGeneral] = useState(true);
  const [inst, setInst] = useState(installState()); const stopper = useRef<{ interrupt?: () => void }>({}); const end = useRef<HTMLDivElement>(null);
  useEffect(() => { loadGuides().then((r) => setGuides(r.guides)); loadAi().then(setSt); getKV('crisis', null).then((c) => setCrisis(!!c)); }, [s.locale, s.dev]);
  useEffect(() => { void listChats().then(setChats); void getKV('ai.drafts', true).then(setDrafts); void getKV('ai.short', false).then(setShort); void getKV('ai.general', true).then(setGeneral); return onInstall(() => setInst(installState())); }, []);
  useEffect(() => { end.current?.scrollIntoView?.({ block: 'end' }); }, [chat.turns.length, stream]);
  const index = useMemo(() => buildIndex(guides.filter((g) => drafts || g.status === 'published')), [guides, drafts]);
  const byId = useMemo(() => new Map(guides.map((g) => [g.id, g])), [guides]);
  const model = st?.active ? (MODELS.find((m) => m.id === st.active) ?? (st.installed[st.active] ? customModel(st.installed[st.active].repo) : null)) : null;
  const aiOff = crisis && !st?.enabledInCrisis; // spec: AI off by default in Crisis Mode

  const persist = async (c: ChatRow) => { const saved = await saveChat(c); setChat(saved); setChats(await listChats()); return saved; };
  const run = async (question: string, base: ChatRow) => {
    const prevQ = [...base.turns].reverse().find((x) => x.role === 'user')?.text; const history = historyMessages(base.turns);
    const withQ: ChatRow = { ...base, title: base.title || autoTitle(question), turns: [...base.turns, { role: 'user', text: question, at: Date.now() }] };
    setChat(withQ); setBusy(true); setStream(''); stopper.current = {};
    const r = await ask(question, {
      index, guides, locale: getSettings().locale, includeDrafts: drafts, general, history, previousQuestion: prevQ,
      generate: model && !aiOff ? (m, tok) => generate(model, m, (x) => { setStream((a) => a + x); tok(x); }, { stopper: stopper.current, maxTokens: short ? 200 : 320 }) : null,
      noThink: !!(model as any)?.qwen3,
    });
    setStream(''); setBusy(false); await persist({ ...withQ, turns: [...withQ.turns, toTurn(r)] });
  };
  const send = async (text = q) => { const v = text.trim(); if (!v || busy) return; setQ(''); await run(v, chat); };
  const regenerate = async () => { if (busy) return; const i = [...chat.turns].map((x) => x.role).lastIndexOf('user'); if (i < 0) return; const question = chat.turns[i].text; await run(question, { ...chat, turns: chat.turns.slice(0, i) }); };
  const open = (c: ChatRow) => { setChat(c); setShowList(false); };
  const fresh = () => { setChat(newChat()); setShowList(false); setQ(''); };
  const exportChat = (c: ChatRow) => { const blob = new Blob([chatToText(c, { user: t('ai.you'), ai: t('ai.title') })], { type: 'text/plain' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${(c.title || 'chat').replace(/[^\w-]+/g, '_')}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  const del = async (c: ChatRow) => { if (c.id != null) await deleteChat(c.id); if (chat.id === c.id) setChat(newChat()); setChats(await listChats()); };
  const links = (ids?: string[]) => ids && ids.length > 0 ? <ul class="list">{ids.map((id) => <li><a class="btn" href={href('guide', id)}>{byId.get(id)?.title ?? id}</a></li>)}</ul> : null;
  const lastUser = (i: number) => [...chat.turns].slice(0, i).reverse().find((x) => x.role === 'user')?.text ?? '';
  const prompts = [t('ai.p1'), t('ai.p2'), t('ai.p3'), t('ai.p4')];

  return (
    <main class="stack">
      <div class="row" style="justify-content:space-between"><h1 style="margin:0">{t('ai.title')}</h1>
        <div class="row"><button class="btn" aria-pressed={showList} onClick={() => setShowList(!showList)}>🗂 {t('ai.chats')} ({chats.length})</button><button class="btn primary" onClick={fresh}>＋ {t('ai.newchat')}</button></div></div>
      <p class="muted">{model ? t('ai.using', { name: model.label }) : t('ai.noModel')}</p>
      {(inst.status === 'running' || inst.status === 'retrying') && <a class="btn card" href={href("assistant", "models")}>⬇ {t('ai.installing', { name: inst.label })}{inst.progress && inst.progress.total ? ` ${Math.round((inst.progress.loaded / inst.progress.total) * 100)}%` : ''}</a>}
      {aiOff && st && <div class="card row"><span style="flex:1">{t('ai.crisisOff')}</span><button onClick={async () => { const n = { ...st, enabledInCrisis: true }; await saveAi(n); setSt(n); }}>{t('ai.crisisOn')}</button></div>}
      {showList && (
        <section class="card stack"><h2>{t('ai.chats')}</h2>
          {chats.length === 0 ? <p class="muted">{t('ai.nochats')}</p> : <ul class="list">{chats.map((c) => (
            <li class="stack">{renaming === c.id ? (
              <div class="row"><input style="flex:1" value={newTitle} onInput={(e) => setNewTitle((e.target as HTMLInputElement).value)} aria-label={t('ai.rename')} /><button class="btn primary" onClick={async () => { if (c.id != null) await renameChat(c.id, newTitle); setRenaming(null); setChats(await listChats()); if (chat.id === c.id) setChat({ ...chat, title: newTitle }); }}>{t('common.save')}</button></div>
            ) : <div class="row"><button class="btn" style="flex:1;text-align:start" onClick={() => open(c)}><b>{c.title || t('ai.untitled')}</b><br /><span class="muted">{new Date(c.at).toLocaleString(s.locale, { dateStyle: 'medium', timeStyle: 'short' })} · {c.turns.length}</span></button>
              <button class="btn" aria-label={t('ai.rename')} onClick={() => { setRenaming(c.id!); setNewTitle(c.title); }}>✎</button><button class="btn" aria-label={t('ai.export')} onClick={() => exportChat(c)}>⤓</button><button class="btn" aria-label={t('common.delete')} onClick={() => void del(c)}>✕</button></div>}</li>))}</ul>}
        </section>
      )}
      <section class="stack" aria-live="polite">
        {chat.turns.length === 0 && <div class="card stack"><p>{t('ai.welcome')}</p><div class="row chips">{prompts.map((p) => <button class="btn" onClick={() => void send(p)}>{p}</button>)}</div></div>}
        {chat.turns.map((x, i) => x.role === 'user'
          ? <div class="bubble me"><p>{x.text}</p></div>
          : <div class="bubble ai stack">
              {x.kind === 'vital' && x.ids?.[0] ? <VitalCard id={x.ids[0]} /> : (
                <>
                  {x.kind === 'blocked' ? <p class="danger-box">{x.text}</p> : <p style="white-space:pre-wrap">{x.text}</p>}
                  {x.kind === 'blocked' && <div class="row"><a class="btn" href={href('guides')}>{t('list.guides')}</a><a class="btn" href={href('emergency')}>{t('nav.emergency')}</a></div>}
                  {x.kind === 'noresult' && <a class="btn" href={href('search')}>{t('common.search')}</a>}
                  {links(x.ids)}
                  {x.kind === 'answer' && <p class="danger-box">{x.general ? t('ai.generalnote') : t('ai.notice')}{!x.general && x.draft ? ` ${t('ai.draftnote')}` : ''}</p>}
                  {(x.kind === 'answer' || x.kind === 'guides') && <Extras q={lastUser(i)} text={x.text} ids={x.ids ?? []} guides={guides} />}
                </>
              )}
              <div class="row"><button class="btn" onClick={() => void navigator.clipboard?.writeText(x.text)} disabled={!x.text}>⧉ {t('ai.copy')}</button>{i === chat.turns.length - 1 && !busy && <button class="btn" onClick={() => void regenerate()}>↻ {t('ai.regenerate')}</button>}</div>
            </div>)}
        {busy && <div class="bubble ai stack">{stream ? <p style="white-space:pre-wrap">{stream}</p> : <p class="muted">{t('ai.thinking')}</p>}<button class="btn btn-danger" onClick={() => stopper.current.interrupt?.()}>■ {t('ai.stop')}</button></div>}
        <div ref={end} />
      </section>
      <div class="row composer"><input style="flex:1" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} onKeyDown={(e) => e.key === 'Enter' && void send()} placeholder={t('ai.ask.ph')} aria-label={t('ai.ask.ph')} />
        <button class="btn primary" disabled={busy || !q.trim()} onClick={() => void send()}>{t('ai.ask')}</button></div>
      <section class="card stack"><h2>{t('ai.options')}</h2>
        <label class="row"><input type="checkbox" checked={drafts} onChange={async (e) => { const v = (e.target as HTMLInputElement).checked; setDrafts(v); await setKV('ai.drafts', v); }} /><span>{t('ai.opt.drafts')}</span></label>
        <label class="row"><input type="checkbox" checked={general} onChange={async (e) => { const v = (e.target as HTMLInputElement).checked; setGeneral(v); await setKV('ai.general', v); }} /><span>{t('ai.opt.general')}</span></label>
        <label class="row"><input type="checkbox" checked={short} onChange={async (e) => { const v = (e.target as HTMLInputElement).checked; setShort(v); await setKV('ai.short', v); }} /><span>{t('ai.opt.short')}</span></label>
        <p class="muted">{t('ai.opt.hint')}</p>
      </section>
      {s.dev && <EvalPanel index={index} guides={guides} model={!aiOff ? model : null} locale={s.locale} />}
      <a class="btn btn-block" href={href('assistant', 'models')}>{t('ai.models.title')}</a>
    </main>
  );
}
