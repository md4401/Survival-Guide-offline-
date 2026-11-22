import { useEffect, useMemo, useState } from 'preact/hooks';
import { t } from '../../i18n';
import { getKV, setKV } from '../../db/dexie';
import { useSettings } from '../../db/settings';
import { beep, buzz } from '../../lib/beep';
import { LEVELS_ALL, rng, shuffle, type Level } from '../../lib/games';
import * as M from '../../lib/games4';
import { GameShell, useLatest } from './GameShell';

const Page = ({ title, children }: { title: string; children: any }) => <main class="stack"><h1>{title}</h1>{children}</main>;
function useBest(key: string): [number, (n: number) => void] {
  const [b, setB] = useState(0); useEffect(() => { getKV<number>(`games.best.${key}`, 0).then(setB); }, [key]);
  return [b, (n) => { if (n > b) { setB(n); void setKV(`games.best.${key}`, n); } }];
}
const LevelChips = ({ level, set }: { level: Level; set: (l: Level) => void }) => <div class="chips row" role="group">{LEVELS_ALL.map((k) => <button class={`chip ${level === k ? 'pill-on' : ''}`} aria-pressed={level === k} onClick={() => set(k)}>{t(`gm.lvl.${k}`)}</button>)}</div>;

/* ---------- Word search ---------- */
const WN = 9;
export function WordSearch() {
  const lang = useSettings().locale === 'pt' ? 'pt' : 'en';
  const make = () => { const ws = shuffle(M.WS_WORDS(lang)).slice(0, 6); return { words: ws, ...M.wsGenerate(ws, WN) }; };
  const [g, setG] = useState(make); const [found, setFound] = useState<string[]>([]); const [first, setFirst] = useState(-1);
  const cells = new Set(g.placed.filter((p) => found.includes(p.word)).flatMap((p) => p.cells));
  const tap = (i: number) => { if (first < 0) { setFirst(i); return; } const line = M.wsLine(first, i, WN); setFirst(-1); if (!line) return; const w = M.wsMatch(g.grid, line, g.words); if (w && !found.includes(w)) { setFound([...found, w]); buzz(20); beep(660, 60, 0.2); } };
  return (
    <Page title={t('gm.wsearch')}>
      <p class="muted">{t('gm.wsearch.how')}</p>
      <div class="gm-grid tight ws" style={`grid-template-columns:repeat(${WN},minmax(0,1fr))`}>{g.grid.map((c, i) => <button class={`gm-cell sm ws-c ${cells.has(i) ? 'found' : ''} ${first === i ? 'sel' : ''}`} aria-label={c} onClick={() => tap(i)}>{c}</button>)}</div>
      <p class="ws-words">{g.words.map((w) => <span class={found.includes(w) ? 'done' : ''}>{w}</span>)}</p>
      {found.length === g.words.length && <p class="danger-box" role="status">{t('gm.won')}</p>}
      <button class="primary" onClick={() => { setG(make()); setFound([]); setFirst(-1); }}>{t('gm.again')}</button>
    </Page>
  );
}

/* ---------- Block puzzle ---------- */
export function BlockPuzzle() {
  const [grid, setGrid] = useState<boolean[]>(Array(64).fill(false)); const [hand, setHand] = useState<Array<number | null>>(M.blockDeal); const [pick, setPick] = useState(-1); const [score, setScore] = useState(0); const [best, setBest] = useBest('blocks');
  const over = hand.some((x) => x !== null) && !hand.some((x) => x !== null && M.blockFits(grid, M.BLOCKS[x]));
  const tap = (i: number) => {
    if (pick < 0 || hand[pick] === null || over) return; const p = M.BLOCKS[hand[pick]!]; const r = Math.floor(i / 8), c = i % 8; if (!M.blockCanPlace(grid, p, r, c)) return;
    const res = M.blockPlace(grid, p, r, c); setGrid(res.grid); const h = hand.slice(); h[pick] = null; setHand(h.every((x) => x === null) ? M.blockDeal() : h); setPick(-1); const s = score + res.gained; setScore(s); setBest(s); beep(res.lines ? 700 : 400, 50, 0.2); if (res.lines) buzz(30);
  };
  return (
    <Page title={t('gm.blocks')}>
      <p class="muted">{t('gm.blocks.how')}</p><p>{t('gm.points', { n: score })} {best > 0 && <span class="muted">· {t('gm.best', { n: best })}</span>}</p>
      <div class="gm-grid tight c8 bp">{grid.map((on, i) => <button class={`gm-cell bp-c ${on ? 'on' : ''}`} aria-label={on ? t('gm.full') : t('gm.empty')} onClick={() => tap(i)} />)}</div>
      <div class="bp-hand">{hand.map((x, k) => <button class={`bp-piece ${pick === k ? 'sel' : ''}`} disabled={x === null} aria-pressed={pick === k} aria-label={`${t('gm.piece')} ${k + 1}`} onClick={() => setPick(k)}>{x !== null && <span class="bp-mini" style={`grid-template-columns:repeat(${Math.max(...M.BLOCKS[x].map((q) => q[1])) + 1},1fr)`}>{Array.from({ length: (Math.max(...M.BLOCKS[x].map((q) => q[0])) + 1) * (Math.max(...M.BLOCKS[x].map((q) => q[1])) + 1) }, (_, j) => { const w = Math.max(...M.BLOCKS[x].map((q) => q[1])) + 1; return <i class={M.BLOCKS[x].some(([a, b]) => a * w + b === j) ? 'on' : ''} />; })}</span>}</button>)}</div>
      {over && <p class="danger-box" role="status">{t('gm.over')}</p>}
      <button class="primary" onClick={() => { setGrid(Array(64).fill(false)); setHand(M.blockDeal()); setScore(0); setPick(-1); }}>{t('gm.again')}</button>
    </Page>
  );
}

/* ---------- Flow ---------- */
const FCOL = ['#e5503f', '#2f7be0', '#2fa84f', '#e8a13a', '#9b59d0'];
export function Flow() {
  const [size, setSize] = useState(5); const mk = (n: number) => M.flowGenerate(n, n === 5 ? 4 : 5);
  const [L, setL] = useState(() => mk(5)); const [st, setSt] = useState<M.FlowState>(() => L.ends.map(() => [])); const [active, setActive] = useState(-1); const won = M.flowDone(L, st);
  const reset = (n: number) => { const l = mk(n); setSize(n); setL(l); setSt(l.ends.map(() => [])); setActive(-1); };
  const owner = (c: number) => st.findIndex((p) => p.includes(c)); const endIdx = (c: number) => L.ends.findIndex((e) => e.includes(c));
  const tap = (c: number) => { const r = M.flowTap(L, st, active, c); setSt(r.state); setActive(r.active); buzz(8); };
  return (
    <Page title={t('gm.flow')}>
      <p class="muted">{t('gm.flow.how')}</p>
      <div class="chips row">{[5, 6].map((n) => <button class={`chip ${size === n ? 'pill-on' : ''}`} aria-pressed={size === n} onClick={() => reset(n)}>{n}×{n}</button>)}</div>
      <div class="gm-grid tight flow" style={`grid-template-columns:repeat(${L.n},minmax(0,1fr))`}>{Array.from({ length: L.n * L.n }, (_, c) => { const o = owner(c), e = endIdx(c); return <button class="gm-cell fl-c" style={o >= 0 ? `background:${FCOL[o]}55` : ''} aria-label={`${c + 1}${e >= 0 ? ` ${t('gm.end')} ${e + 1}` : ''}`} onClick={() => tap(c)}>{e >= 0 ? <span class="fl-dot" style={`background:${FCOL[e]}`} /> : o >= 0 ? <span class="fl-dot sm" style={`background:${FCOL[o]}`} /> : ''}</button>; })}</div>
      {won && <p class="danger-box" role="status">{t('gm.won')}</p>}
      <div class="row"><button onClick={() => { setSt(L.ends.map(() => [])); setActive(-1); }}>{t('gm.clear')}</button><button class="primary" onClick={() => reset(size)}>{t('gm.again')}</button></div>
    </Page>
  );
}

/* ---------- Yatzy ---------- */
export function Yatzy() {
  const [dice, setDice] = useState([1, 1, 1, 1, 1]); const [hold, setHold] = useState<boolean[]>(Array(5).fill(false)); const [rolls, setRolls] = useState(0); const [sc, setSc] = useState<Partial<Record<M.YCat, number>>>({}); const [best, setBest] = useBest('yatzy');
  const done = Object.keys(sc).length === 13; const total = M.yTotal(sc);
  const roll = () => { if (rolls >= 3 || done) return; setDice(dice.map((d, i) => (hold[i] && rolls > 0 ? d : 1 + Math.floor(rng() * 6)))); setRolls(rolls + 1); buzz(25); beep(300, 30, 0.2); };
  const take = (c: M.YCat) => { if (sc[c] !== undefined || rolls === 0) return; const n = { ...sc, [c]: M.yScore(c, dice) }; setSc(n); setRolls(0); setHold(Array(5).fill(false)); if (Object.keys(n).length === 13) setBest(M.yTotal(n)); };
  return (
    <Page title={t('gm.yatzy')}>
      <p class="muted">{t('gm.yatzy.how')}</p><p>{t('gm.points', { n: total })} {best > 0 && <span class="muted">· {t('gm.best', { n: best })}</span>} · {t('gm.rolls', { n: 3 - rolls })}</p>
      <div class="row">{dice.map((d, i) => <button class={`gm-die ${hold[i] && rolls > 0 ? 'held' : ''}`} aria-pressed={hold[i]} aria-label={`${d}`} onClick={() => rolls > 0 && setHold(hold.map((h, k) => (k === i ? !h : h)))}>{rolls ? d : '·'}</button>)}</div>
      <button class="primary" disabled={rolls >= 3 || done} onClick={roll}>{t('gm.roll')}</button>
      <ul class="list">{M.YCATS.map((c) => <li><button class="btn row-link" disabled={sc[c] !== undefined || rolls === 0} onClick={() => take(c)}><span class="grow">{t(`gm.y.${c}`)}</span><b>{sc[c] !== undefined ? sc[c] : rolls ? <span class="muted">{M.yScore(c, dice)}</span> : ''}</b></button></li>)}</ul>
      {done && <p class="danger-box" role="status">{t('gm.points', { n: total })}</p>}
      <button onClick={() => { setSc({}); setRolls(0); setHold(Array(5).fill(false)); }}>{t('gm.again')}</button>
    </Page>
  );
}

/* ---------- Dominoes ---------- */
const PIP = ['⠀', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
export function Dominoes() {
  return <GameShell title={t('gm.dominoes')} modes={['bot']} render={(ctx, e) => <DominoGame key={e} level={ctx.level} />} />;
}
function DominoGame({ level }: { level: Level }) {
  const [d, setD] = useState(M.domNew); const [choose, setChoose] = useState(-1); const st = useLatest(d); const res = M.domResult(d); const plays = M.domPlays(d, 0);
  const doPlay = (i: number, end: 'l' | 'r') => { setD(M.domPlay(st.current, 0, i, end)); setChoose(-1); beep(450, 40, 0.2); };
  useEffect(() => {
    if (d.turn !== 1 || M.domResult(d) >= 0) return; const id = setTimeout(() => { const c = st.current; const mv = M.domBot(c, level); if (mv) setD(M.domPlay(c, 1, mv[0], mv[1])); else if (c.stock.length) setD(M.domDraw(c, 1)); else setD(M.domPass(c, 1)); }, 700); return () => clearTimeout(id);
  }, [d]);
  const tapTile = (i: number) => { if (d.turn !== 0 || res >= 0) return; const ends = plays.filter((p) => p[0] === i); if (!ends.length) return; if (!d.chain.length || ends.length === 1) doPlay(i, ends[0][1]); else setChoose(i); };
  const mustDraw = d.turn === 0 && res < 0 && !plays.length;
  return (
    <>
      <p class="muted">{t('gm.dominoes.how')}</p><p>{t('gm.dom.info', { n: d.hands[1].length, s: d.stock.length })}</p>
      <div class="dom-chain" aria-label={t('gm.dom.chain')}>{d.chain.length ? d.chain.map((tl) => <span class="dom">{PIP[tl[0]]}{PIP[tl[1]]}<i class="sr-only">{tl[0]}-{tl[1]}</i></span>) : <span class="muted">{t('gm.dom.empty')}</span>}</div>
      <div class="dom-hand">{d.hands[0].map((tl, i) => <button class={`dom big ${plays.some((p) => p[0] === i) && d.turn === 0 ? 'ok' : ''}`} aria-label={`${tl[0]}-${tl[1]}`} onClick={() => tapTile(i)}>{PIP[tl[0]]}{PIP[tl[1]]}</button>)}</div>
      {choose >= 0 && <div class="row"><span>{t('gm.dom.which')}</span><button onClick={() => doPlay(choose, 'l')}>{t('gm.left')}</button><button onClick={() => doPlay(choose, 'r')}>{t('gm.dirright')}</button></div>}
      {mustDraw && (d.stock.length ? <button class="primary" onClick={() => setD(M.domDraw(d, 0))}>{t('gm.dom.draw')}</button> : <button class="primary" onClick={() => setD(M.domPass(d, 0))}>{t('gm.dom.pass')}</button>)}
      {res >= 0 && <p class="danger-box" role="status">{res === 2 ? t('gm.draw') : res === 0 ? t('gm.won') : t('gm.lost')}</p>}
      <button class="primary" onClick={() => { setD(M.domNew()); setChoose(-1); }}>{t('gm.again')}</button>
    </>
  );
}

/* ---------- Battleship ---------- */
export function Battleship() { return <GameShell title={t('gm.ships')} modes={['bot']} render={(ctx, e) => <ShipsGame key={e} level={ctx.level} />} />; }
function ShipsGame({ level }: { level: Level }) {
  const [me, setMe] = useState(M.fleetNew); const [foe, setFoe] = useState(M.fleetNew); const [turn, setTurn] = useState<0 | 1>(0); const st = useLatest({ me, foe });
  const won = M.fleetOver(foe), lost = M.fleetOver(me);
  const fire = (c: number) => { if (turn !== 0 || won || lost || foe.shots.includes(c)) return; const f = M.fleetShoot(foe, c); setFoe(f); beep(M.fleetHit(f, c) ? 220 : 520, 60, 0.25); if (!M.fleetOver(f)) setTurn(M.fleetHit(f, c) ? 0 : 1); };
  useEffect(() => { if (turn !== 1 || won || lost) return; const id = setTimeout(() => { const f = st.current.me; const c = M.shipBot(f, level); const n = M.fleetShoot(f, c); setMe(n); if (!M.fleetOver(n) && !M.fleetHit(n, c)) setTurn(0); else if (!M.fleetOver(n)) setTurn(1); }, 600); return () => clearTimeout(id); }, [turn, me]);
  const cell = (f: M.Fleet, c: number, show: boolean) => { const shot = f.shots.includes(c); const hit = M.fleetHit(f, c); return shot ? (hit ? 'hit' : 'miss') : show && hit ? 'ship' : ''; };
  const sunkCount = (f: M.Fleet) => f.ships.filter((s) => M.fleetSunk(f, s)).length;
  return (
    <>
      <p class="muted">{t('gm.ships.how')}</p><p>{turn === 0 ? t('gm.yourturn') : t('gm.thinking')} · {t('gm.ships.sunk', { a: sunkCount(foe), b: sunkCount(me) })}</p>
      <h2>{t('gm.ships.enemy')}</h2>
      <div class="gm-grid tight c8 sea">{Array.from({ length: 64 }, (_, c) => <button class={`gm-cell sea-c ${cell(foe, c, false)}`} aria-label={`${String.fromCharCode(65 + (c % 8))}${Math.floor(c / 8) + 1} ${foe.shots.includes(c) ? (M.fleetHit(foe, c) ? t('gm.hit') : t('gm.miss')) : ''}`} onClick={() => fire(c)} />)}</div>
      <h2>{t('gm.ships.mine')}</h2>
      <div class="gm-grid tight c8 sea small">{Array.from({ length: 64 }, (_, c) => <span class={`gm-cell sea-c ${cell(me, c, true)}`} />)}</div>
      {(won || lost) && <p class="danger-box" role="status">{won ? t('gm.won') : t('gm.lost')}</p>}
      <button class="primary" onClick={() => { setMe(M.fleetNew()); setFoe(M.fleetNew()); setTurn(0); }}>{t('gm.again')}</button>
    </>
  );
}

/* ---------- Colour cards ---------- */
const CC: Record<string, string> = { r: '#d6342a', y: '#e0b020', g: '#2f8a3a', b: '#2f6bd0', w: '#333' };
const cardText = (c: M.Card) => (c.v === 's' ? '⊘' : c.v === 'd' ? '+2' : c.v === 'w' ? '★' : c.v === 'f' ? '+4' : c.v);
export function ColourCards() { return <GameShell title={t('gm.cards')} modes={['bot']} render={(ctx, e) => <CardsGame key={e} level={ctx.level} />} />; }
function CardsGame({ level }: { level: Level }) {
  const [u, setU] = useState(M.unoNew); const [pick, setPick] = useState(-1); const st = useLatest(u); const win = M.unoWinner(u); const top = M.unoTop(u);
  const play = (i: number, col: M.CardC) => { setU(M.unoPlay(st.current, 0, i, col)); setPick(-1); beep(480, 40, 0.2); };
  useEffect(() => { if (u.turn !== 1 || M.unoWinner(u) >= 0) return; const id = setTimeout(() => { const c = st.current; const b = M.unoBot(c, level); setU(b ? M.unoPlay(c, 1, b.i, b.color) : M.unoDraw(c, 1)); }, 800); return () => clearTimeout(id); }, [u]);
  const tap = (i: number) => { if (u.turn !== 0 || win >= 0 || !M.unoPlayable(u, u.hands[0][i])) return; if (u.hands[0][i].c === 'w') setPick(i); else play(i, 'r'); };
  const canPlay = u.hands[0].some((c) => M.unoPlayable(u, c));
  return (
    <>
      <p class="muted">{t('gm.cards.how')}</p><p>{t('gm.cards.info', { n: u.hands[1].length })} · {u.turn === 0 ? t('gm.yourturn') : t('gm.thinking')}</p>
      <div class="row"><span class="ucard top" style={`background:${CC[top.c]}`} aria-label={`${t('gm.cards.top')} ${cardText(top)}`}>{cardText(top)}</span><span class="ucolor" style={`background:${CC[u.color]}`} aria-label={t(`gm.col.${u.color}`)} /></div>
      <div class="uhand">{u.hands[0].map((c, i) => <button class={`ucard ${M.unoPlayable(u, c) && u.turn === 0 ? 'ok' : ''}`} style={`background:${CC[c.c]}`} aria-label={`${t(`gm.col.${c.c}`)} ${cardText(c)}`} onClick={() => tap(i)}>{cardText(c)}</button>)}</div>
      {pick >= 0 && <div class="row"><span>{t('gm.cards.color')}</span>{(['r', 'y', 'g', 'b'] as const).map((k) => <button class="ucolor" style={`background:${CC[k]}`} aria-label={t(`gm.col.${k}`)} onClick={() => play(pick, k)} />)}</div>}
      {u.turn === 0 && win < 0 && !canPlay && <button class="primary" onClick={() => setU(M.unoDraw(u, 0))}>{t('gm.dom.draw')}</button>}
      {win >= 0 && <p class="danger-box" role="status">{win === 0 ? t('gm.won') : t('gm.lost')}</p>}
      <button class="primary" onClick={() => { setU(M.unoNew()); setPick(-1); }}>{t('gm.again')}</button>
    </>
  );
}

/* ---------- Klondike ---------- */
const SUIT = ['♠', '♥', '♦', '♣']; const RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export function Solitaire() {
  const [k, setK] = useState(M.klonNew); const [sel, setSel] = useState<M.KSrc | null>(null); const [best, setBest] = useBest('klondike'); const won = M.klonWon(k);
  const same = (a: M.KSrc | null, b: M.KSrc) => !!a && a.from === b.from && (a.from === 'waste' || (b.from === 'tab' && a.col === b.col && a.idx === b.idx));
  const move = (dst: M.KDst) => { if (!sel) return; if (M.klonCanMove(k, sel, dst)) { const n = M.klonMove(k, sel, dst); setK(n); if (M.klonWon(n)) setBest(1); beep(420, 30, 0.2); } setSel(null); };
  const tapCard = (src: M.KSrc) => { const cards = M.klonCards(k, src); if (!cards.length || !cards[0].up) { if (sel && src.from === 'tab') move({ to: 'tab', col: src.col }); return; } if (sel && !same(sel, src)) { if (src.from === 'tab') { const dst: M.KDst = { to: 'tab', col: src.col }; if (M.klonCanMove(k, sel, dst)) { move(dst); return; } } } if (same(sel, src)) { if (M.klonCanMove(k, src, { to: 'found' })) { move({ to: 'found' }); return; } setSel(null); return; } setSel(src); };
  const auto = () => { let n = k; for (let i = 0; i < 60; i++) { const s = M.klonAuto(n); if (!s) break; n = M.klonMove(n, s, { to: 'found' }); } setK(n); setSel(null); if (M.klonWon(n)) setBest(1); };
  return (
    <Page title={t('gm.solitaire')}>
      <p class="muted">{t('gm.solitaire.how')}</p>
      <div class="kl-top">
        <button class="kcard back" aria-label={t('gm.deck')} onClick={() => { setK(M.klonDraw(k)); setSel(null); }}>{k.stock.length ? k.stock.length : '↺'}</button>
        <button class={`kcard ${sel?.from === 'waste' ? 'sel' : ''} ${k.waste.length ? '' : 'empty'}`} aria-label={t('gm.waste')} onClick={() => tapCard({ from: 'waste' })}>{k.waste.length ? <span class={`kc s${M.klonCards(k, { from: 'waste' })[0].s}`}>{RANK[M.klonCards(k, { from: 'waste' })[0].r]}{SUIT[M.klonCards(k, { from: 'waste' })[0].s]}</span> : ''}</button>
        <span class="kl-gap" />
        {[0, 1, 2, 3].map((s) => <button class="kcard empty" aria-label={`${t('gm.foundation')} ${SUIT[s]}`} onClick={() => move({ to: 'found' })}>{k.found[s] ? <span class={`kc s${s}`}>{RANK[k.found[s]]}{SUIT[s]}</span> : <span class="muted">{SUIT[s]}</span>}</button>)}
      </div>
      <div class="kl-tab">{k.tab.map((col, c) => <div class="kl-col" onClick={() => !col.length && move({ to: 'tab', col: c })}>{col.length === 0 && <button class="kcard empty" aria-label={t('gm.emptycol')} onClick={() => move({ to: 'tab', col: c })} />}{col.map((cd, idx) => <button class={`kcard ${cd.up ? '' : 'back'} ${sel?.from === 'tab' && sel.col === c && idx >= sel.idx ? 'sel' : ''}`} aria-label={cd.up ? `${RANK[cd.r]} ${SUIT[cd.s]}` : t('gm.hidden')} onClick={(e) => { e.stopPropagation(); tapCard({ from: 'tab', col: c, idx }); }}>{cd.up && <span class={`kc s${cd.s}`}>{RANK[cd.r]}{SUIT[cd.s]}</span>}</button>)}</div>)}</div>
      {won && <p class="danger-box" role="status">{t('gm.won')}</p>}
      <div class="row"><button onClick={auto}>{t('gm.auto')}</button><button class="primary" onClick={() => { setK(M.klonNew()); setSel(null); }}>{t('gm.again')}</button></div>
    </Page>
  );
}
