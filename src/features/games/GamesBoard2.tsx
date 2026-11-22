import { useEffect, useMemo, useState } from 'preact/hooks';
import { t } from '../../i18n';
import { beep, buzz } from '../../lib/beep';
import * as K from '../../lib/games3';
import { GameShell, useLatest, type Ctx } from './GameShell';

function useRemote(ctx: Ctx, onMove: (v: number) => void, onNew: () => void) {
  const mv = useLatest(onMove), nw = useLatest(onNew);
  useEffect(() => (ctx.mode === 'remote' ? ctx.on((m) => { if (m.k === 'mv' && Number.isInteger(m.v)) mv.current(m.v); else if (m.k === 'new') nw.current(); }) : () => {}), [ctx.mode]);
}
const Result = ({ ctx, winner }: { ctx: Ctx; winner: 0 | 1 | 2 | 3 }) => (winner ? <p class="danger-box" role="status">{winner === 3 ? t('gm.draw') : ctx.mode === 'local' ? t('gm.winner', { n: winner }) : winner === ctx.seat ? t('gm.won') : t('gm.lost')}</p> : null);
const Turn = ({ ctx, turn }: { ctx: Ctx; turn: 1 | 2 }) => <p>{ctx.mode === 'local' ? t('gm.turn', { n: turn }) : turn === ctx.seat ? t('gm.yourturn') : ctx.mode === 'bot' ? t('gm.thinking') : t('gm.theirturn')}</p>;
const canAct = (ctx: Ctx, turn: 1 | 2) => (ctx.mode === 'local' || turn === ctx.seat) && !(ctx.mode === 'bot' && turn === 2);
const flipOf = (ctx: Ctx) => ctx.mode === 'remote' && ctx.seat === 2;
const order = (flip: boolean) => (flip ? [...Array(64).keys()].reverse() : [...Array(64).keys()]);

/* ---------- Checkers ---------- */
function CheckersGame({ ctx }: { ctx: Ctx }) {
  const [s, setS] = useState(K.ckNew); const [sel, setSel] = useState(-1); const st = useLatest(s);
  const moves = useMemo(() => K.ckMoves(s), [s]); const res = K.ckResult(s);
  const play = (idx: number) => { const c = st.current; const m = K.ckMoves(c)[idx]; if (!m) return; setS(K.ckApply(c, m)); setSel(-1); beep(380, 40, 0.2); };
  useRemote(ctx, (v) => { if (st.current.turn !== ctx.seat) play(v); }, () => { setS(K.ckNew()); setSel(-1); });
  useEffect(() => { if (ctx.mode !== 'bot' || s.turn !== 2 || res) return; const id = setTimeout(() => play(K.ckBot(s, ctx.level)), 600); return () => clearTimeout(id); }, [s]);
  const mine = canAct(ctx, s.turn); const targets = sel < 0 ? [] : moves.filter((m) => m.path[0] === sel).map((m) => m.path[m.path.length - 1]);
  const tap = (i: number) => {
    if (res || !mine) return; const v = s.b[i]; const own = (v === 1 || v === 3 ? 1 : v === 2 || v === 4 ? 2 : 0) === s.turn;
    if (own && moves.some((m) => m.path[0] === i)) { setSel(i); return; }
    const idx = moves.findIndex((m) => m.path[0] === sel && m.path[m.path.length - 1] === i); if (idx < 0) return; play(idx); if (ctx.mode === 'remote') ctx.send({ k: 'mv', v: idx });
  };
  return (
    <>
      <p class="muted">{t('gm.checkers.how')}</p>{!res && <Turn ctx={ctx} turn={s.turn} />}
      <div class="gm-grid tight c8 board">{order(flipOf(ctx)).map((i) => { const r = Math.floor(i / 8), c = i % 8; const dark = (r + c) % 2 === 1; const v = s.b[i]; return <button class={`gm-cell bd ${dark ? 'dk' : 'lt'} ${sel === i ? 'sel' : ''} ${targets.includes(i) ? 'tg' : ''}`} disabled={!dark} aria-label={`${v ? (v < 3 ? t('gm.man') : t('gm.king')) + ' ' + (v === 1 || v === 3 ? t('gm.black') : t('gm.white')) : t('gm.empty')}`} onClick={() => tap(i)}>{v ? <span class={`ck p${v === 1 || v === 3 ? 1 : 2} ${v > 2 ? 'k' : ''}`} /> : ''}</button>; })}</div>
      <Result ctx={ctx} winner={res} />
      <button class="primary" onClick={() => { setS(K.ckNew()); setSel(-1); if (ctx.mode === 'remote') ctx.send({ k: 'new' }); }}>{t('gm.again')}</button>
    </>
  );
}
export const Checkers = () => <GameShell title={t('gm.checkers')} render={(ctx, e) => <CheckersGame key={e} ctx={ctx} />} />;

/* ---------- Chess ---------- */
const GLYPH: Record<string, string> = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙', k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
function ChessGame({ ctx }: { ctx: Ctx }) {
  const [s, setS] = useState(K.chNew); const [sel, setSel] = useState(-1); const st = useLatest(s);
  const moves = useMemo(() => K.chMoves(s), [s]); const res = K.chResult(s); const check = !res && K.chInCheck(s, s.turn);
  const play = (idx: number) => { const c = st.current; const m = K.chMoves(c)[idx]; if (!m) return; setS(K.chApplyRaw(c, m)); setSel(-1); beep(330, 40, 0.2); };
  useRemote(ctx, (v) => { if (st.current.turn !== ctx.seat) play(v); }, () => { setS(K.chNew()); setSel(-1); });
  useEffect(() => { if (ctx.mode !== 'bot' || s.turn !== 2 || res) return; const id = setTimeout(() => play(K.chBot(s, ctx.level)), 300); return () => clearTimeout(id); }, [s]);
  const mine = canAct(ctx, s.turn); const targets = sel < 0 ? [] : moves.filter((m) => m.from === sel).map((m) => m.to);
  const tap = (i: number) => {
    if (res || !mine) return; const own = (s.b[i] !== '.' && (s.b[i] === s.b[i].toUpperCase() ? 1 : 2) === s.turn);
    if (own && moves.some((m) => m.from === i)) { setSel(i); return; }
    const idx = moves.findIndex((m) => m.from === sel && m.to === i); if (idx < 0) return; play(idx); if (ctx.mode === 'remote') ctx.send({ k: 'mv', v: idx });
  };
  return (
    <>
      <p class="muted">{t('gm.chess.how')}</p>{!res && <Turn ctx={ctx} turn={s.turn} />}{check && <p class="badge badge-warn" role="status">{t('gm.check.on')}</p>}
      <div class="gm-grid tight c8 board">{order(flipOf(ctx)).map((i) => { const r = Math.floor(i / 8), c = i % 8; const p = s.b[i]; return <button class={`gm-cell bd ${(r + c) % 2 ? 'dk' : 'lt'} ${sel === i ? 'sel' : ''} ${targets.includes(i) ? 'tg' : ''}`} aria-label={p === '.' ? t('gm.empty') : `${GLYPH[p]} ${String.fromCharCode(97 + c)}${8 - r}`} onClick={() => tap(i)}><span class={`cp ${p === p.toUpperCase() ? 'w' : 'b'}`}>{p === '.' ? '' : GLYPH[p === p.toUpperCase() ? p : p]}</span></button>; })}</div>
      <Result ctx={ctx} winner={res} />
      <button class="primary" onClick={() => { setS(K.chNew()); setSel(-1); if (ctx.mode === 'remote') ctx.send({ k: 'new' }); }}>{t('gm.again')}</button>
    </>
  );
}
export const Chess = () => <GameShell title={t('gm.chess')} render={(ctx, e) => <ChessGame key={e} ctx={ctx} />} />;

/* ---------- Dots and boxes ---------- */
const X = (c: number) => 20 + c * 50;
function DotsGame({ ctx }: { ctx: Ctx }) {
  const [s, setS] = useState(K.dotsNew); const st = useLatest(s); const over = K.dotsOver(s); const sc = K.dotsScore(s);
  const play = (e: number) => { const c = st.current; if (c.e[e] || K.dotsOver(c)) return; setS(K.dotsPlay(c, e)); beep(300, 30, 0.2); buzz(10); };
  useRemote(ctx, (v) => { if (st.current.turn !== ctx.seat) play(v); }, () => setS(K.dotsNew()));
  useEffect(() => { if (ctx.mode !== 'bot' || s.turn !== 2 || over) return; const id = setTimeout(() => play(K.dotsBot(s, ctx.level)), 450); return () => clearTimeout(id); }, [s]);
  const tap = (e: number) => { if (over || s.e[e] || !canAct(ctx, s.turn)) return; play(e); if (ctx.mode === 'remote') ctx.send({ k: 'mv', v: e }); };
  const col = (o: number) => (o === 1 ? 'var(--accent)' : o === 2 ? 'var(--teal)' : 'var(--border-strong)');
  const edge = (e: number, x1: number, y1: number, x2: number, y2: number) => <g class="dg-e"><line x1={x1} y1={y1} x2={x2} y2={y2} stroke={col(s.e[e])} stroke-width={s.e[e] ? 7 : 3} stroke-linecap="round" opacity={s.e[e] ? 1 : 0.5} /><rect x={Math.min(x1, x2) - 10} y={Math.min(y1, y2) - 10} width={Math.abs(x2 - x1) + 20} height={Math.abs(y2 - y1) + 20} fill="transparent" role="button" tabIndex={0} aria-label={`${t('gm.edge')} ${e + 1}`} onClick={() => tap(e)} onKeyDown={(ev) => (ev.key === 'Enter' || ev.key === ' ') && tap(e)} /></g>;
  const winner: 0 | 1 | 2 | 3 = !over ? 0 : sc.a === sc.b ? 3 : sc.a > sc.b ? 1 : 2;
  return (
    <>
      <p class="muted">{t('gm.dots.how')}</p><p>{t('gm.dots.score', { a: sc.a, b: sc.b })}</p>{!over && <Turn ctx={ctx} turn={s.turn} />}
      <svg viewBox="0 0 240 240" role="group" aria-label={t('gm.dots')} style="inline-size:100%;max-inline-size:24rem;margin-inline:auto;display:block;background:var(--surface);border-radius:14px">
        {s.boxes.map((o, b) => o ? <rect x={X(b % 4) + 4} y={X(Math.floor(b / 4)) + 4} width="42" height="42" rx="6" fill={col(o)} opacity=".35" /> : null)}
        {Array.from({ length: 20 }, (_, e) => edge(e, X(e % 4), X(Math.floor(e / 4)), X(e % 4) + 50, X(Math.floor(e / 4))))}
        {Array.from({ length: 20 }, (_, k) => { const e = 20 + k; return edge(e, X(k % 5), X(Math.floor(k / 5)), X(k % 5), X(Math.floor(k / 5)) + 50); })}
        {Array.from({ length: 25 }, (_, d) => <circle cx={X(d % 5)} cy={X(Math.floor(d / 5))} r="5" fill="var(--text)" />)}
      </svg>
      <Result ctx={ctx} winner={winner} />
      <button class="primary" onClick={() => { setS(K.dotsNew()); if (ctx.mode === 'remote') ctx.send({ k: 'new' }); }}>{t('gm.again')}</button>
    </>
  );
}
export const DotsBoxes = () => <GameShell title={t('gm.dots')} render={(ctx, e) => <DotsGame key={e} ctx={ctx} />} />;
