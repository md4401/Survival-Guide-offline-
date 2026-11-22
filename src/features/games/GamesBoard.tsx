import { useEffect, useState } from 'preact/hooks';
import { t } from '../../i18n';
import { beep, buzz } from '../../lib/beep';
import * as G from '../../lib/games';
import * as H from '../../lib/games2';
import { GameShell, useLatest, type Ctx } from './GameShell';

/** Listens for the friend's messages and resets when either side starts a new game. */
function useRemote(ctx: Ctx, onMove: (v: number) => void, onNew: () => void) {
  const mv = useLatest(onMove), nw = useLatest(onNew);
  useEffect(() => (ctx.mode === 'remote' ? ctx.on((m) => { if (m.k === 'mv' && Number.isInteger(m.v)) mv.current(m.v); else if (m.k === 'new') nw.current(); }) : () => {}), [ctx.mode]);
}
const Result = ({ ctx, winner }: { ctx: Ctx; winner: 0 | 1 | 2 | 3 }) => (winner ? <p class="danger-box" role="status">{winner === 3 ? t('gm.draw') : ctx.mode === 'local' ? t('gm.winner', { n: winner }) : winner === ctx.seat ? t('gm.won') : t('gm.lost')}</p> : null);
const Turn = ({ ctx, turn }: { ctx: Ctx; turn: 1 | 2 }) => <p>{ctx.mode === 'local' ? t('gm.turn', { n: turn }) : turn === ctx.seat ? t('gm.yourturn') : ctx.mode === 'bot' ? t('gm.thinking') : t('gm.theirturn')}</p>;
const canAct = (ctx: Ctx, turn: 1 | 2) => ctx.mode === 'local' || turn === ctx.seat;

/* ---------- Tic-tac-toe ---------- */
function TttGame({ ctx }: { ctx: Ctx }) {
  const [s, setS] = useState({ b: Array(9).fill(null) as G.Cell[], turn: 1 as 1 | 2 }); const st = useLatest(s);
  const w = G.tttWinner(s.b); const winner: 0 | 1 | 2 | 3 = w === 'X' ? 1 : w === 'O' ? 2 : w === 'draw' ? 3 : 0;
  const place = (i: number) => { const c = st.current; if (G.tttWinner(c.b) || c.b[i]) return; const b = c.b.slice(); b[i] = c.turn === 1 ? 'X' : 'O'; setS({ b, turn: c.turn === 1 ? 2 : 1 }); beep(c.turn === 1 ? 520 : 400, 40, 0.2); };
  useRemote(ctx, (v) => { if (st.current.turn !== ctx.seat) place(v); }, () => setS({ b: Array(9).fill(null), turn: 1 }));
  useEffect(() => { if (ctx.mode !== 'bot' || s.turn !== 2 || winner) return; const id = setTimeout(() => place(G.tttBot(s.b, 'O', ctx.level)), 450); return () => clearTimeout(id); }, [s]);
  const tap = (i: number) => { if (winner || s.b[i] || !canAct(ctx, s.turn) || (ctx.mode === 'bot' && s.turn === 2)) return; place(i); if (ctx.mode === 'remote') ctx.send({ k: 'mv', v: i }); };
  return (
    <>
      {!winner && <Turn ctx={ctx} turn={s.turn} />}
      <div class="gm-grid c3">{s.b.map((v, i) => <button class="gm-cell big" aria-label={v ?? t('gm.empty')} onClick={() => tap(i)}>{v ?? ''}</button>)}</div>
      <Result ctx={ctx} winner={winner} />
      <button class="primary" onClick={() => { setS({ b: Array(9).fill(null), turn: 1 }); if (ctx.mode === 'remote') ctx.send({ k: 'new' }); }}>{t('gm.again')}</button>
    </>
  );
}
export const Ttt = () => <GameShell title={t('gm.ttt')} how={t('gm.ttt.how2')} render={(ctx, e) => <TttGame key={e} ctx={ctx} />} />;

/* ---------- Four in a row ---------- */
function FourGame({ ctx }: { ctx: Ctx }) {
  const [s, setS] = useState({ b: H.c4New(), turn: 1 as 1 | 2 }); const st = useLatest(s); const w = H.c4Winner(s.b);
  const drop = (col: number) => { const c = st.current; if (H.c4Winner(c.b)) return; const n = H.c4Drop(c.b, col, c.turn); if (!n) return; setS({ b: n, turn: c.turn === 1 ? 2 : 1 }); beep(300 + col * 40, 40, 0.2); };
  useRemote(ctx, (v) => { if (st.current.turn !== ctx.seat) drop(v); }, () => setS({ b: H.c4New(), turn: 1 }));
  useEffect(() => { if (ctx.mode !== 'bot' || s.turn !== 2 || w) return; const id = setTimeout(() => drop(H.c4Bot(s.b, 2, ctx.level)), 500); return () => clearTimeout(id); }, [s]);
  const tap = (col: number) => { if (w || !canAct(ctx, s.turn) || (ctx.mode === 'bot' && s.turn === 2) || !H.c4Drop(s.b, col, s.turn)) return; drop(col); if (ctx.mode === 'remote') ctx.send({ k: 'mv', v: col }); };
  return (
    <>
      <p class="muted">{t('gm.four.how')}</p>{!w && <Turn ctx={ctx} turn={s.turn} />}
      <div class="gm-grid tight c7 c4board">{s.b.map((v, i) => <button class={`gm-cell disc d${v}`} aria-label={`${t('gm.col')} ${(i % 7) + 1}`} onClick={() => tap(i % 7)} />)}</div>
      <Result ctx={ctx} winner={w} />
      <button class="primary" onClick={() => { setS({ b: H.c4New(), turn: 1 }); if (ctx.mode === 'remote') ctx.send({ k: 'new' }); }}>{t('gm.again')}</button>
    </>
  );
}
export const ConnectFour = () => <GameShell title={t('gm.four')} render={(ctx, e) => <FourGame key={e} ctx={ctx} />} />;

/* ---------- Reversi ---------- */
function ReversiGame({ ctx }: { ctx: Ctx }) {
  const [s, setS] = useState({ b: H.rvNew(), turn: 1 as 1 | 2 }); const st = useLatest(s);
  const moves = H.rvMoves(s.b, s.turn); const other = s.turn === 1 ? 2 : 1; const over = !moves.length && !H.rvMoves(s.b, other).length; const c = H.rvCount(s.b);
  const winner: 0 | 1 | 2 | 3 = !over ? 0 : c.black === c.white ? 3 : c.black > c.white ? 1 : 2;
  useEffect(() => { if (!over && !moves.length) setS({ b: s.b, turn: other }); }, [s]); // pass
  const play = (i: number) => { const x = st.current; if (!H.rvFlips(x.b, i, x.turn).length) return; setS({ b: H.rvPlay(x.b, i, x.turn), turn: x.turn === 1 ? 2 : 1 }); buzz(15); };
  useRemote(ctx, (v) => { if (st.current.turn !== ctx.seat) play(v); }, () => setS({ b: H.rvNew(), turn: 1 }));
  useEffect(() => { if (ctx.mode !== 'bot' || s.turn !== 2 || over || !moves.length) return; const id = setTimeout(() => { const mv = H.rvBot(s.b, 2, ctx.level); if (mv >= 0) play(mv); }, 500); return () => clearTimeout(id); }, [s]);
  const tap = (i: number) => { if (over || !moves.includes(i) || !canAct(ctx, s.turn) || (ctx.mode === 'bot' && s.turn === 2)) return; play(i); if (ctx.mode === 'remote') ctx.send({ k: 'mv', v: i }); };
  const mine = canAct(ctx, s.turn) && !(ctx.mode === 'bot' && s.turn === 2);
  return (
    <>
      <p class="muted">{t('gm.reversi.how')}</p><p>{t('gm.rv.score', { b: c.black, w: c.white })}</p>{!over && <Turn ctx={ctx} turn={s.turn} />}
      <div class="gm-grid tight c8 rv">{s.b.map((v, i) => <button class={`gm-cell rv-c ${mine && moves.includes(i) ? 'hint' : ''}`} aria-label={v === 1 ? t('gm.black') : v === 2 ? t('gm.white') : t('gm.empty')} onClick={() => tap(i)}>{v ? <span class={`stone s${v}`} /> : ''}</button>)}</div>
      <Result ctx={ctx} winner={winner} />
      <button class="primary" onClick={() => { setS({ b: H.rvNew(), turn: 1 }); if (ctx.mode === 'remote') ctx.send({ k: 'new' }); }}>{t('gm.again')}</button>
    </>
  );
}
export const Reversi = () => <GameShell title={t('gm.reversi')} render={(ctx, e) => <ReversiGame key={e} ctx={ctx} />} />;

/* ---------- Mancala ---------- */
function MancalaGame({ ctx }: { ctx: Ctx }) {
  const [s, setS] = useState({ b: H.kNew(), turn: 0 as 0 | 1, over: false }); const st = useLatest(s);
  const seatTurn = (s.turn + 1) as 1 | 2; const meIdx: 0 | 1 = ctx.mode === 'remote' ? ((ctx.seat - 1) as 0 | 1) : 0;
  const apply = (pit: number) => { const x = st.current; if (x.over) return; if (!H.kPits(x.b, x.turn).includes(pit)) return; const r = H.kMove(x.b, pit, x.turn); setS({ b: r.board, over: r.over, turn: r.over || r.again ? x.turn : ((1 - x.turn) as 0 | 1) }); buzz(15); };
  useRemote(ctx, (v) => { if (st.current.turn !== meIdx) apply(v); }, () => setS({ b: H.kNew(), turn: 0, over: false }));
  useEffect(() => { if (ctx.mode !== 'bot' || s.turn !== 1 || s.over) return; const id = setTimeout(() => apply(H.kBot(s.b, 1, ctx.level)), 700); return () => clearTimeout(id); }, [s]);
  const tap = (pit: number, owner: 0 | 1) => { if (s.over || s.turn !== owner) return; if (ctx.mode === 'remote' && owner !== meIdx) return; if (ctx.mode === 'bot' && owner === 1) return; apply(pit); if (ctx.mode === 'remote') ctx.send({ k: 'mv', v: pit }); };
  // Bottom row = the viewer's own pits. In remote play the second player sees their pits at the bottom.
  const bottom = meIdx === 0 ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12]; const top = (meIdx === 0 ? [12, 11, 10, 9, 8, 7] : [5, 4, 3, 2, 1, 0]);
  const myStore = s.b[meIdx === 0 ? 6 : 13], theirStore = s.b[meIdx === 0 ? 13 : 6];
  const owner = (i: number): 0 | 1 => (i < 6 ? 0 : 1); const winner: 0 | 1 | 2 | 3 = !s.over ? 0 : myStore === theirStore ? 3 : (myStore > theirStore ? (meIdx + 1) : (2 - meIdx)) as 1 | 2;
  const lbl = (i: number) => `${t('gm.pit')} ${(i % 7) + 1}: ${s.b[i]}`;
  return (
    <>
      <p class="muted">{t('gm.mancala.how')}</p><p>{t('gm.mc.score', { a: myStore, b: theirStore })}</p>{!s.over && <Turn ctx={ctx} turn={seatTurn} />}
      <div class="mc"><div class="mc-store">{theirStore}</div>
        <div class="mc-pits">
          <div class="mc-row">{top.map((i) => ctx.mode === 'local' ? <button class="mc-pit them" disabled={s.over || s.turn !== owner(i) || !s.b[i]} aria-label={lbl(i)} onClick={() => tap(i, owner(i))}>{s.b[i]}</button> : <span class="mc-pit them" aria-label={lbl(i)}>{s.b[i]}</span>)}</div>
          <div class="mc-row">{bottom.map((i) => <button class="mc-pit" disabled={s.over || s.turn !== owner(i) || !s.b[i] || (ctx.mode === 'bot' && s.turn === 1)} aria-label={lbl(i)} onClick={() => tap(i, owner(i))}>{s.b[i]}</button>)}</div>
        </div><div class="mc-store me">{myStore}</div></div>
      <Result ctx={ctx.mode === 'local' ? ctx : { ...ctx, seat: (meIdx + 1) as 1 | 2 }} winner={winner} />
      <button class="primary" onClick={() => { setS({ b: H.kNew(), turn: 0, over: false }); if (ctx.mode === 'remote') ctx.send({ k: 'new' }); }}>{t('gm.again')}</button>
    </>
  );
}
export const Mancala = () => <GameShell title={t('gm.mancala')} render={(ctx, e) => <MancalaGame key={e} ctx={ctx} />} />;
