import { useEffect, useState } from 'preact/hooks';
import { t } from '../../i18n';
import { getKV, setKV } from '../../db/dexie';
import { beep, buzz } from '../../lib/beep';
import { rng } from '../../lib/games';
import * as Z from '../../lib/games6';
import { GameShell, useLatest } from './GameShell';

const Page = ({ title, children }: { title: string; children: any }) => <main class="stack"><h1>{title}</h1>{children}</main>;
const SUIT = ['♠', '♥', '♦', '♣']; const RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const lbl = (c: Z.Cd) => `${RANK[c.r]}${SUIT[c.s]}`;
const Face = ({ c }: { c: Z.Cd }) => <span class={`kc s${c.s}`}>{lbl(c)}</span>;
function useBest(key: string): [number, (n: number) => void] { const [b, setB] = useState(0); useEffect(() => { getKV<number>(`games.best.${key}`, 0).then(setB); }, [key]); return [b, (n) => { if (n > b) { setB(n); void setKV(`games.best.${key}`, n); } }]; }

/* ---------- FreeCell ---------- */
export function FreeCell() {
  const [f, setF] = useState(Z.fcNew); const [sel, setSel] = useState<Z.FSrc | null>(null); const won = Z.fcWon(f);
  const go = (d: Z.FDst) => { if (sel && Z.fcCanMove(f, sel, d)) { setF(Z.fcMove(f, sel, d)); beep(420, 30, 0.2); } setSel(null); };
  const same = (a: Z.FSrc | null, b: Z.FSrc) => !!a && JSON.stringify(a) === JSON.stringify(b);
  const tap = (s: Z.FSrc) => {
    const cs = Z.fcCards(f, s); if (!cs.length) return;
    if (sel && !same(sel, s) && s.from === 'tab') { const d: Z.FDst = { to: 'tab', col: s.col }; if (Z.fcCanMove(f, sel, d)) { go(d); return; } }
    if (same(sel, s)) { if (Z.fcCanMove(f, s, { to: 'found' })) { go({ to: 'found' }); return; } const free = f.cells.findIndex((c) => !c); if (s.from === 'tab' && free >= 0 && Z.fcCanMove(f, s, { to: 'cell', i: free })) { go({ to: 'cell', i: free }); return; } setSel(null); return; }
    setSel(s);
  };
  const auto = () => { let n = f; for (let i = 0; i < 60; i++) { const s = Z.fcAuto(n); if (!s) break; n = Z.fcMove(n, s, { to: 'found' }); } setF(n); setSel(null); };
  return (
    <Page title={t('gm.freecell')}>
      <p class="muted">{t('gm.freecell.how')}</p>
      <div class="fc-top">
        {f.cells.map((c, i) => <button class={`kcard empty ${same(sel, { from: 'cell', i }) ? 'sel' : ''}`} aria-label={`${t('gm.cell')} ${i + 1}`} onClick={() => (c ? tap({ from: 'cell', i }) : go({ to: 'cell', i }))}>{c ? <Face c={c} /> : ''}</button>)}
        {[0, 1, 2, 3].map((s) => <button class="kcard empty" aria-label={`${t('gm.foundation')} ${SUIT[s]}`} onClick={() => go({ to: 'found' })}>{f.found[s] ? <Face c={{ s: s as 0, r: f.found[s] }} /> : <span class="muted">{SUIT[s]}</span>}</button>)}
      </div>
      <div class="kl-tab fc-tab">{f.tab.map((col, c) => <div class="kl-col" onClick={() => !col.length && go({ to: 'tab', col: c })}>{!col.length && <button class="kcard empty" aria-label={t('gm.emptycol')} onClick={() => go({ to: 'tab', col: c })} />}{col.map((cd, idx) => <button class={`kcard ${sel?.from === 'tab' && sel.col === c && idx >= sel.idx ? 'sel' : ''}`} aria-label={lbl(cd)} onClick={(e) => { e.stopPropagation(); tap({ from: 'tab', col: c, idx }); }}><Face c={cd} /></button>)}</div>)}</div>
      {won && <p class="danger-box" role="status">{t('gm.won')}</p>}
      <div class="row"><button onClick={auto}>{t('gm.auto')}</button><button class="primary" onClick={() => { setF(Z.fcNew()); setSel(null); }}>{t('gm.again')}</button></div>
    </Page>
  );
}

/* ---------- Spider ---------- */
export function Spider() {
  const [suits, setSuits] = useState<1 | 2 | 4>(1); const [s, setS] = useState(() => Z.spNew(1)); const [sel, setSel] = useState<{ col: number; idx: number } | null>(null); const won = Z.spWon(s);
  const reset = (n: 1 | 2 | 4) => { setSuits(n); setS(Z.spNew(n)); setSel(null); };
  const dst = (col: number) => { if (sel && Z.spCanMove(s, sel.col, sel.idx, col)) { setS(Z.spMove(s, sel.col, sel.idx, col)); beep(420, 30, 0.2); } setSel(null); };
  const tapCard = (col: number, idx: number) => { const c = s.tab[col][idx]; if (!c.up) { if (sel) dst(col); return; } if (sel && !(sel.col === col && sel.idx === idx)) { if (Z.spCanMove(s, sel.col, sel.idx, col)) { dst(col); return; } } setSel(sel && sel.col === col && sel.idx === idx ? null : { col, idx }); };
  return (
    <Page title={t('gm.spider')}>
      <p class="muted">{t('gm.spider.how')}</p>
      <div class="chips row">{([1, 2, 4] as const).map((n) => <button class={`chip ${suits === n ? 'pill-on' : ''}`} aria-pressed={suits === n} onClick={() => reset(n)}>{t('gm.suits', { n })}</button>)}</div>
      <p>{t('gm.spider.info', { a: s.done, b: Math.floor(s.stock.length / 10) })}</p>
      <div class="kl-tab sp-tab">{s.tab.map((col, c) => <div class="kl-col" onClick={() => !col.length && dst(c)}>{!col.length && <button class="kcard empty" aria-label={t('gm.emptycol')} onClick={() => dst(c)} />}{col.map((cd, idx) => <button class={`kcard ${cd.up ? '' : 'back'} ${sel && sel.col === c && idx >= sel.idx ? 'sel' : ''}`} aria-label={cd.up ? lbl(cd) : t('gm.hidden')} onClick={(e) => { e.stopPropagation(); tapCard(c, idx); }}>{cd.up && <Face c={cd} />}</button>)}</div>)}</div>
      {won && <p class="danger-box" role="status">{t('gm.won')}</p>}
      <div class="row"><button disabled={s.stock.length < 10 || s.tab.some((c) => !c.length)} onClick={() => { setS(Z.spDeal(s)); setSel(null); }}>{t('gm.spider.deal')}</button><button class="primary" onClick={() => reset(suits)}>{t('gm.again')}</button></div>
    </Page>
  );
}

/* ---------- Hearts ---------- */
export function Hearts() { return <GameShell title={t('gm.hearts')} how={t('gm.hearts.how')} modes={['bot']} render={(ctx, e) => <HeartsGame key={e} level={ctx.level} />} />; }
function HeartsGame({ level }: { level: 'easy' | 'medium' | 'hard' }) {
  const [h, setH] = useState(Z.hNew); const [total, setTotal] = useState([0, 0, 0, 0]); const [done, setDone] = useState(false); const st = useLatest(h);
  const legal = h.turn === 0 && !Z.hOver(h) ? Z.hLegal(h, 0) : []; const over = Z.hOver(h);
  useEffect(() => {
    if (over || h.turn === 0) return; const id = setTimeout(() => { const c = st.current; setH(Z.hPlay(c, c.turn, Z.hBot(c, c.turn, level))); }, h.trick.length === 0 ? 900 : 650); return () => clearTimeout(id);
  }, [h]);
  useEffect(() => { if (over && !done) { setDone(true); setTotal((x) => x.map((v, i) => v + Z.hScores(h)[i])); } }, [over]);
  const play = (c: Z.Cd) => { if (h.turn !== 0 || over || !legal.some((x) => x.s === c.s && x.r === c.r)) return; setH(Z.hPlay(h, 0, c)); beep(480, 30, 0.2); };
  const names = [t('gm.you'), t('gm.bot', { n: 1 }), t('gm.bot', { n: 2 }), t('gm.bot', { n: 3 })]; const ended = total.some((x) => x >= 50);
  const best = Math.min(...total);
  return (
    <>
      <p>{names.map((n, i) => <span class="badge" style="margin-inline-end:.3rem">{n}: {total[i]}{over ? ` (+${Z.hScores(h)[i]})` : ''}</span>)}</p>
      <div class="hr-trick" aria-live="polite">{[0, 1, 2, 3].map((p) => { const t0 = h.trick.find((x) => x.p === p); return <div class="hr-slot"><small>{names[p]}</small>{t0 ? <span class="kcard"><Face c={t0.c} /></span> : <span class="kcard empty" />}</div>; })}</div>
      <p>{over ? t('gm.hearts.end') : h.turn === 0 ? t('gm.yourturn') : t('gm.thinking')}</p>
      <div class="hr-hand">{h.hands[0].map((c) => <button class={`kcard hc ${legal.some((x) => x.s === c.s && x.r === c.r) ? 'ok' : ''}`} aria-label={lbl(c)} onClick={() => play(c)}><Face c={c} /></button>)}</div>
      {over && (ended ? <p class="danger-box" role="status">{total[0] === best ? t('gm.won') : t('gm.lost')}</p> : <button class="primary" onClick={() => { setH(Z.hNew()); setDone(false); }}>{t('gm.hearts.next')}</button>)}
      {(over || ended) && <button onClick={() => { setH(Z.hNew()); setTotal([0, 0, 0, 0]); setDone(false); }}>{t('gm.again')}</button>}
    </>
  );
}

/* ---------- Ludo ---------- */
const LC = ['#d6342a', '#2f7be0'];
function ringXY(a: number) { const ang = (a / 52) * 2 * Math.PI - Math.PI / 2; return [120 + 100 * Math.cos(ang), 120 + 100 * Math.sin(ang)] as const; }
function tokXY(p: number, pos: number, i: number) {
  if (pos === -1) { const bx = p === 0 ? 120 + 100 * Math.cos(-Math.PI / 2) : 120 - 100 * Math.cos(-Math.PI / 2); const by = p === 0 ? 120 - 100 * Math.sin(Math.PI / 2) * 0 : 120; void bx; void by; const base = p === 0 ? [20, 20] : [200, 200]; return [base[0] + (i % 2) * 18, base[1] + Math.floor(i / 2) * 18] as const; }
  if (pos <= 50) return ringXY(Z.ludoAbs(p, pos));
  const [sx, sy] = ringXY(Z.LUDO_START[p]); const k = Math.min(pos - 50, 6) / 7; return [sx + (120 - sx) * k, sy + (120 - sy) * k] as const;
}
export function Ludo() { return <GameShell title={t('gm.ludo')} how={t('gm.ludo.how')} modes={['bot', 'local']} render={(ctx, e) => <LudoGame key={e} level={ctx.level} two={ctx.mode === 'local'} />} />; }
function LudoGame({ level, two }: { level: 'easy' | 'medium' | 'hard'; two: boolean }) {
  const [l, setL] = useState(Z.ludoNew); const [die, setDie] = useState(0); const st = useLatest({ l, die }); const win = Z.ludoWinner(l); const human = two || l.turn === 0; const mv = die ? Z.ludoMovable(l, die) : [];
  const roll = () => { if (die || win >= 0 || !human) return; const d = 1 + Math.floor(rng() * 6); setDie(d); buzz(20); beep(300, 40, 0.2); if (!Z.ludoMovable(l, d).length) setTimeout(() => { setL((x) => Z.ludoPass(x)); setDie(0); }, 900); };
  const move = (i: number) => { if (!die || !mv.includes(i)) return; setL(Z.ludoMove(l, i, die)); setDie(0); beep(520, 30, 0.2); };
  useEffect(() => { if (two || l.turn !== 1 || win >= 0) return; let id: any; if (!die) id = setTimeout(() => { const d = 1 + Math.floor(rng() * 6); setDie(d); if (!Z.ludoMovable(st.current.l, d).length) setTimeout(() => { setL((x) => Z.ludoPass(x)); setDie(0); }, 800); }, 800); else if (Z.ludoMovable(l, die).length) id = setTimeout(() => { const c = st.current; setL(Z.ludoMove(c.l, Z.ludoBot(c.l, c.die, level), c.die)); setDie(0); }, 800); return () => clearTimeout(id); }, [l, die]);
  return (
    <>
      <p>{win >= 0 ? '' : two ? t('gm.turn', { n: l.turn + 1 }) : l.turn === 0 ? t('gm.yourturn') : t('gm.thinking')}</p>
      <svg viewBox="0 0 240 240" role="img" aria-label={t('gm.ludo')} style="inline-size:100%;max-inline-size:24rem;margin-inline:auto;display:block;background:var(--surface);border-radius:14px">
        {Array.from({ length: 52 }, (_, a) => { const [x, y] = ringXY(a); return <circle cx={x} cy={y} r={Z.LUDO_SAFE.includes(a) ? 6 : 4} fill={Z.LUDO_SAFE.includes(a) ? 'var(--accent)' : 'var(--border-strong)'} />; })}
        {[0, 1].map((p) => Array.from({ length: 6 }, (_, k) => { const [sx, sy] = ringXY(Z.LUDO_START[p]); const f = (k + 1) / 7; return <circle cx={sx + (120 - sx) * f} cy={sy + (120 - sy) * f} r="4" fill={LC[p]} opacity=".5" />; }))}
        {[0, 1].map((p) => l.tok[p].map((pos, i) => { const [x, y] = tokXY(p, pos, i); return <circle cx={x} cy={y} r="8" fill={LC[p]} stroke={l.turn === p && mv.includes(i) ? '#fff' : '#000'} stroke-width={l.turn === p && mv.includes(i) ? 3 : 1} onClick={() => l.turn === p && move(i)} />; }))}
      </svg>
      <div class="row"><button class="primary" disabled={!!die || win >= 0 || !human} onClick={roll}>{t('gm.roll')}</button>{die > 0 && <span class="gm-die" role="status" aria-label={String(die)}>{die}</span>}</div>
      <div class="row">{l.tok[l.turn].map((pos, i) => <button disabled={!mv.includes(i) || !human} onClick={() => move(i)} aria-label={`${t('gm.token')} ${i + 1}`}>{pos === -1 ? t('gm.ludo.yard') : pos === 57 ? t('gm.ludo.home') : pos}</button>)}</div>
      {win >= 0 && <p class="danger-box" role="status">{two ? t('gm.winner', { n: win + 1 }) : win === 0 ? t('gm.won') : t('gm.lost')}</p>}
      <button class="primary" onClick={() => { setL(Z.ludoNew()); setDie(0); }}>{t('gm.again')}</button>
    </>
  );
}

/* ---------- Archery ---------- */
export function Archery() {
  const [tm, setT] = useState(0); const [wind, setWind] = useState(Z.archeryWind); const [shots, setShots] = useState<Array<{ x: number; y: number; p: number }>>([]); const [best, setBest] = useBest('archery'); const over = shots.length >= 6; const total = shots.reduce((a, b) => a + b.p, 0);
  useEffect(() => { if (over) return; let id = 0; let last = performance.now(); const tick = (n: number) => { setT((v) => v + (n - last) / 1000); last = n; id = requestAnimationFrame(tick); }; id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id); }, [over]);
  const aim = { x: Math.sin(tm * 1.7) * 0.7, y: Math.cos(tm * 2.3) * 0.7 };
  const shoot = () => { if (over) return; const x = aim.x + wind.x, y = aim.y + wind.y; const p = Z.archeryScore(x, y); const n = [...shots, { x, y, p }]; setShots(n); setWind(Z.archeryWind()); beep(p ? 520 : 200, 80, 0.3); buzz(30); if (n.length >= 6) setBest(n.reduce((a, b) => a + b.p, 0)); };
  const R = 100;
  return (
    <Page title={t('gm.archery')}>
      <p class="muted">{t('gm.archery.how')}</p><p>{t('gm.points', { n: total })} · {t('gm.archery.left', { n: 6 - shots.length })} {best > 0 && <span class="muted">· {t('gm.best', { n: best })}</span>}</p>
      <p>{t('gm.archery.wind')}: {wind.x > 0.02 ? '→' : wind.x < -0.02 ? '←' : '·'} {wind.y > 0.02 ? '↓' : wind.y < -0.02 ? '↑' : ''} ({Math.round(Math.hypot(wind.x, wind.y) * 20)})</p>
      <svg viewBox="0 0 220 220" role="img" aria-label={t('gm.archery')} style="inline-size:100%;max-inline-size:22rem;margin-inline:auto;display:block" onPointerDown={shoot}>
        {Array.from({ length: 10 }, (_, k) => <circle cx="110" cy="110" r={R * (1 - k / 10)} fill={['#f4f4f0', '#f4f4f0', '#222', '#222', '#2f7be0', '#2f7be0', '#d6342a', '#d6342a', '#e8c23a', '#e8c23a'][k]} stroke="#555" stroke-width=".5" />)}
        {shots.map((s) => <circle cx={110 + s.x * R} cy={110 + s.y * R} r="3" fill="#fff" stroke="#000" />)}
        {!over && <g stroke="#fff" stroke-width="2"><line x1={110 + aim.x * R - 8} x2={110 + aim.x * R + 8} y1={110 + aim.y * R} y2={110 + aim.y * R} /><line y1={110 + aim.y * R - 8} y2={110 + aim.y * R + 8} x1={110 + aim.x * R} x2={110 + aim.x * R} /></g>}
      </svg>
      <button class="primary btn-block" disabled={over} onClick={shoot}>{t('gm.archery.shoot')}</button>
      {shots.length > 0 && <p>{shots.map((s) => s.p).join(' · ')}</p>}
      {over && <p class="danger-box" role="status">{t('gm.points', { n: total })}</p>}
      <button onClick={() => { setShots([]); setWind(Z.archeryWind()); }}>{t('gm.again')}</button>
    </Page>
  );
}
