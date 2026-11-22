import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../../i18n';
import { LEVELS_ALL, type Level } from '../../lib/games';
import { MultiQr, QrScanner } from '../../components/Qr';
import { FrameAssembler } from '../../lib/mesh/bundle';
import { glink, hangup, onGameMsg, onGLink, rtcSupported, seatOf, sendGame, startGuest, startHost, submitAnswer, submitOffer } from '../../lib/gamelink';

export interface Ctx { mode: 'bot' | 'local' | 'remote'; level: Level; seat: 1 | 2; send: (m: object) => void; on: (f: (m: any) => void) => () => void }
type Choice = { mode: 'bot' | 'local' | 'remote'; level: Level } | null;

function useLink() { const [, f] = useState(0); useEffect(() => onGLink(() => f((x) => x + 1)), []); return glink; }
export function useLatest<T>(v: T) { const r = useRef(v); r.current = v; return r; }

/** Pairing screen for a game against a friend on another phone. */
function LinkPanel({ online, onBack }: { online: boolean; onBack: () => void }) {
  const l = useLink(); const [input, setInput] = useState(''); const [scan, setScan] = useState(false); const asm = useRef(new FrameAssembler()); const [copied, setCopied] = useState(false);
  const copy = async (s: string) => { try { await navigator.clipboard.writeText(s); setCopied(true); } catch { /* ignore */ } };
  const share = async (s: string) => { try { await (navigator as any).share?.({ text: s }); } catch { /* cancelled */ } };
  const onScan = (s: string) => { const r = asm.current.add(s); if (r.done && r.text) { setInput(r.text); setScan(false); } };
  if (!rtcSupported()) return <p class="danger-box">{t('msg.link.unsupported')}</p>;
  const codeBox = (c: string, label: string) => <><p>{label}</p><MultiQr text={c} /><textarea readOnly rows={3} value={c} style="inline-size:100%" aria-label={label} onClick={(e) => (e.target as HTMLTextAreaElement).select()} /><div class="row"><button onClick={() => void copy(c)}>{copied ? t('gm.copied') : t('msg.bundle.copy')}</button>{typeof (navigator as any).share === 'function' && <button onClick={() => void share(c)}>{t('gm.share')}</button>}</div></>;
  const paste = (label: string, go: () => void) => <><textarea rows={3} value={input} onInput={(e) => setInput((e.target as HTMLTextAreaElement).value)} placeholder={t('msg.link.paste')} aria-label={label} style="inline-size:100%" /><div class="row"><button class="primary" disabled={!input.trim()} onClick={() => { go(); setInput(''); }}>{t('msg.link.apply')}</button><button onClick={() => { asm.current = new FrameAssembler(); setScan(!scan); }}>{scan ? t('msg.scan.stop') : t('msg.bundle.scan')}</button></div>{scan && <QrScanner onText={onScan} onError={() => setScan(false)} />}</>;
  return (
    <section class="card stack">
      <p class="muted">{online ? t('gm.net.online.note') : t('gm.net.near.note')}</p>
      {l.phase === 'idle' && <div class="row"><button class="primary" onClick={() => void startHost(online)}>{t('gm.net.host')}</button><button onClick={() => startGuest(online)}>{t('gm.net.join')}</button></div>}
      {l.phase === 'host' && <>{l.code ? codeBox(l.code, t('msg.link.step1')) : <p class="muted">{t('app.loading')}</p>}<p>{t('msg.link.step2')}</p>{paste(t('msg.link.step2'), () => void submitAnswer(input))}<p class="muted">{t('msg.link.waiting')}</p></>}
      {l.phase === 'guest' && (l.code ? <>{codeBox(l.code, t('msg.link.answer'))}<p class="muted">{t('msg.link.waiting')}</p></> : <><p>{t('gm.net.paste.host')}</p>{paste(t('gm.net.paste.host'), () => void submitOffer(input))}</>)}
      {l.phase === 'failed' && <p class="danger-box" role="alert">{t('msg.link.fail')}</p>}
      <button onClick={() => { hangup(); onBack(); }}>{t('common.back')}</button>
    </section>
  );
}

/** Mode picker (bot / same phone / other phone) in front of a turn-based game. */
export function GameShell({ title, how, render, modes = ['bot', 'local', 'remote'] }: { title: string; how?: string; render: (ctx: Ctx, restart: number) => any; modes?: Array<'bot' | 'local' | 'remote'> }) {
  const [choice, setChoice] = useState<Choice>(null); const [level, setLevel] = useState<Level>('medium'); const [net, setNet] = useState<null | 'near' | 'online'>(null); const [epoch, setEpoch] = useState(0);
  const l = useLink();
  const ctx: Ctx | null = choice ? { mode: choice.mode, level: choice.level, seat: choice.mode === 'remote' ? seatOf() : 1, send: sendGame, on: onGameMsg } : null;
  if (ctx && choice) return (
    <main class="stack"><h1>{title}</h1>
      <div class="row"><span class="badge">{choice.mode === 'bot' ? `${t('gm.vsphone')} · ${t(`gm.lvl.${choice.level}`)}` : choice.mode === 'local' ? t('gm.vsfriend.same') : t('gm.vsfriend.other')}</span><button onClick={() => { hangup(); setChoice(null); setNet(null); }}>{t('gm.changemode')}</button></div>
      {choice.mode === 'remote' && l.phase !== 'connected' ? <p class="danger-box" role="alert">{t('gm.link.lost')}</p> : render(ctx, epoch)}
    </main>
  );
  const start = (mode: 'bot' | 'local' | 'remote', lv: Level = level) => { setEpoch((e) => e + 1); setChoice({ mode, level: lv }); };
  if (net) return (
    <main class="stack"><h1>{title}</h1><h2>{t(net === 'near' ? 'gm.net.near' : 'gm.net.online')}</h2>
      <LinkPanel online={net === 'online'} onBack={() => setNet(null)} />
      {l.phase === 'connected' && <button class="primary btn-block" onClick={() => start('remote')}>{t('gm.net.play', { n: seatOf() })}</button>}
    </main>
  );
  return (
    <main class="stack"><h1>{title}</h1>{how && <p class="muted">{how}</p>}
      <section class="card stack"><h2>{t('gm.vsphone')}</h2><div class="chips row">{LEVELS_ALL.map((k) => <button class={`chip ${level === k ? 'pill-on' : ''}`} aria-pressed={level === k} onClick={() => setLevel(k)}>{t(`gm.lvl.${k}`)}</button>)}</div><button class="primary" onClick={() => start('bot')}>{t('gm.start')}</button></section>
      {modes.includes('local') && <section class="card stack"><h2>{t('gm.vsfriend.same')}</h2><p class="muted">{t('gm.vsfriend.same.sub')}</p><button onClick={() => start('local')}>{t('gm.start')}</button></section>}
      {modes.includes('remote') && <section class="card stack"><h2>{t('gm.vsfriend.other')}</h2><p class="muted">{t('gm.vsfriend.other.sub')}</p><div class="row"><button onClick={() => setNet('near')}>{t('gm.net.near')}</button><button onClick={() => setNet('online')}>{t('gm.net.online')}</button></div></section>}
    </main>
  );
}
