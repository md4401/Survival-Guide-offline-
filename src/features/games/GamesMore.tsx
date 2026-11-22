import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../../i18n';
import { getKV, setKV } from '../../db/dexie';
import { useSettings } from '../../db/settings';
import { beep, buzz } from '../../lib/beep';
import { plain, rng } from '../../lib/games';
import * as H from '../../lib/games2';

const Page = ({ title, children }: { title: string; children: any }) => <main class="stack"><h1>{title}</h1>{children}</main>;
const Mode = ({ two, set }: { two: boolean; set: (b: boolean) => void }) => (
  <div class="chips row" role="group"><button class={`chip ${!two ? 'pill-on' : ''}`} aria-pressed={!two} onClick={() => set(false)}>{t('gm.vsphone')}</button><button class={`chip ${two ? 'pill-on' : ''}`} aria-pressed={two} onClick={() => set(true)}>{t('gm.vsfriend')}</button></div>
);

/* ---------- Sudoku ---------- */
const LEVELS: Array<[string, number]> = [['easy', 36], ['medium', 46], ['hard', 52]];
export function Sudoku() {
  const [lvl, setLvl] = useState('easy'); const [g, setG] = useState<{ puzzle: number[]; solution: number[] } | null>(null); const [cells, setCells] = useState<number[]>([]); const [sel, setSel] = useState(-1);
  const start = (l: string) => { setLvl(l); const p = H.sudokuPuzzle(LEVELS.find(([k]) => k === l)![1]); setG(p); setCells(p.puzzle.slice()); setSel(-1); };
  useEffect(() => { start('easy'); }, []);
  const set = (v: number) => { if (sel < 0 || !g || g.puzzle[sel]) return; const n = cells.slice(); n[sel] = v; setCells(n); };
  const bad = H.sudokuConflicts(cells); const won = g && cells.every(Boolean) && bad.size === 0;
  return (
    <Page title={t('gm.sudoku')}>
      <div class="chips row">{LEVELS.map(([k]) => <button class={`chip ${lvl === k ? 'pill-on' : ''}`} aria-pressed={lvl === k} onClick={() => start(k)}>{t(`gm.lvl.${k}`)}</button>)}</div>
      <div class="gm-grid tight sdk">{cells.map((v, i) => <button class={`gm-cell sm sdk-c ${g?.puzzle[i] ? 'given' : ''} ${bad.has(i) ? 'bad' : ''} ${sel === i ? 'sel' : ''}`} data-r={Math.floor(i / 9)} data-c={i % 9} aria-label={`${Math.floor(i / 9) + 1},${(i % 9) + 1}: ${v || t('gm.empty')}`} onClick={() => setSel(i)}>{v || ''}</button>)}</div>
      <div class="gm-keys">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <button onClick={() => set(n)}>{n}</button>)}<button aria-label={t('gm.erase')} onClick={() => set(0)}>⌫</button></div>
      {won && <p class="danger-box" role="status">{t('gm.won')}</p>}
      <button class="primary" onClick={() => start(lvl)}>{t('gm.again')}</button>
    </Page>
  );
}

/* ---------- Connect four ---------- */
export function ConnectFour() {
  const [b, setB] = useState(H.c4New); const [turn, setTurn] = useState<1 | 2>(1); const [two, setTwo] = useState(false); const w = H.c4Winner(b);
  const play = (col: number) => {
    if (w) return; const n = H.c4Drop(b, col, turn); if (!n) return; beep(300 + col * 40, 40, 0.2);
    if (two) { setB(n); setTurn(turn === 1 ? 2 : 1); return; }
    if (H.c4Winner(n)) { setB(n); return; }
    const ai = H.c4Drop(n, H.c4Best(n, 2, 5), 2)!; setB(ai);
  };
  return (
    <Page title={t('gm.four')}>
      <Mode two={two} set={(v) => { setTwo(v); setB(H.c4New()); setTurn(1); }} />
      <p class="muted">{t('gm.four.how')}</p>{two && !w && <p>{t('gm.turn', { n: turn })}</p>}
      <div class="gm-grid tight c7 c4board">{b.map((v, i) => <button class={`gm-cell disc d${v}`} aria-label={`${t('gm.col')} ${(i % 7) + 1}`} onClick={() => play(i % 7)} />)}</div>
      {w ? <p class="danger-box" role="status">{w === 3 ? t('gm.draw') : two ? t('gm.winner', { n: w }) : w === 1 ? t('gm.won') : t('gm.lost')}</p> : null}
      <button class="primary" onClick={() => { setB(H.c4New()); setTurn(1); }}>{t('gm.again')}</button>
    </Page>
  );
}

/* ---------- Reversi ---------- */
export function Reversi() {
  const [b, setB] = useState(H.rvNew); const [turn, setTurn] = useState<1 | 2>(1); const [two, setTwo] = useState(false);
  const moves = H.rvMoves(b, turn); const other = turn === 1 ? 2 : 1; const over = !moves.length && !H.rvMoves(b, other).length; const c = H.rvCount(b);
  useEffect(() => { // pass if no moves
    if (over || moves.length) return; setTurn(other);
  }, [b, turn]);
  useEffect(() => {
    if (two || turn !== 2 || over || !moves.length) return; const id = setTimeout(() => { const mv = H.rvBest(b, 2); if (mv >= 0) { setB(H.rvPlay(b, mv, 2)); setTurn(1); } }, 450); return () => clearTimeout(id);
  }, [turn, b, two]);
  const tap = (i: number) => { if (over || !moves.includes(i) || (!two && turn === 2)) return; setB(H.rvPlay(b, i, turn)); setTurn(other); buzz(15); };
  return (
    <Page title={t('gm.reversi')}>
      <Mode two={two} set={(v) => { setTwo(v); setB(H.rvNew()); setTurn(1); }} />
      <p class="muted">{t('gm.reversi.how')}</p><p>{t('gm.rv.score', { b: c.black, w: c.white })} {!over && <span>· {t('gm.turn', { n: turn })}</span>}</p>
      <div class="gm-grid tight c8 rv">{b.map((v, i) => <button class={`gm-cell rv-c ${moves.includes(i) && (two || turn === 1) ? 'hint' : ''}`} aria-label={`${v === 1 ? t('gm.black') : v === 2 ? t('gm.white') : t('gm.empty')}`} onClick={() => tap(i)}>{v ? <span class={`stone s${v}`} /> : ''}</button>)}</div>
      {over && <p class="danger-box" role="status">{c.black === c.white ? t('gm.draw') : (c.black > c.white) === !two ? t('gm.won') : two ? t('gm.winner', { n: c.black > c.white ? 1 : 2 }) : t('gm.lost')}</p>}
      <button class="primary" onClick={() => { setB(H.rvNew()); setTurn(1); }}>{t('gm.again')}</button>
    </Page>
  );
}

/* ---------- Sliding puzzle ---------- */
export function SlidePuzzle() {
  const [b, setB] = useState(() => H.slideShuffle()); const [moves, setMoves] = useState(0); const won = H.slideSolved(b);
  return (
    <Page title={t('gm.slide')}>
      <p class="muted">{t('gm.slide.how')}</p><p>{t('gm.moves', { n: moves })}</p>
      <div class="gm-grid c3">{b.map((v, i) => <button class={`gm-cell big ${v ? '' : 'blank'}`} disabled={!v} aria-label={v ? String(v) : t('gm.empty')} onClick={() => { const n = H.slideMove(b, i); if (n !== b) { setB(n); setMoves(moves + 1); buzz(10); } }}>{v || ''}</button>)}</div>
      {won && <p class="danger-box" role="status">{t('gm.won')}</p>}
      <button class="primary" onClick={() => { setB(H.slideShuffle()); setMoves(0); }}>{t('gm.again')}</button>
    </Page>
  );
}

/* ---------- Snake ---------- */
const DIR: Record<string, [number, number]> = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
export function SnakeGame() {
  const [s, setS] = useState(() => H.snakeNew()); const [run, setRun] = useState(false); const [best, setBest] = useState(0); const sw = useRef<[number, number] | null>(null);
  useEffect(() => { getKV<number>('games.best.snake', 0).then(setBest); }, []);
  useEffect(() => { if (!run) return; const id = setInterval(() => setS((x) => H.snakeStep(x)), 170); return () => clearInterval(id); }, [run]);
  useEffect(() => { if (!s.alive) { setRun(false); if (s.score > best) { setBest(s.score); void setKV('games.best.snake', s.score); } } }, [s.alive]);
  useEffect(() => { const k = (e: KeyboardEvent) => { const m: Record<string, string> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }; if (m[e.key]) { e.preventDefault(); setS((x) => H.snakeTurn(x, DIR[m[e.key]])); setRun(true); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  const go = (d: string) => { setS((x) => H.snakeTurn(x, DIR[d])); setRun(true); };
  const cells = Array.from({ length: s.n * s.n }, (_, i) => { const y = Math.floor(i / s.n), x = i % s.n; return s.snake.some(([a, b]) => a === y && b === x) ? (s.snake[0][0] === y && s.snake[0][1] === x ? 'head' : 'body') : s.food[0] === y && s.food[1] === x ? 'food' : ''; });
  return (
    <Page title={t('gm.snake')}>
      <p class="muted">{t('gm.snake.how')}</p><p>{t('gm.points', { n: s.score })} {best > 0 && <span class="muted">· {t('gm.best', { n: best })}</span>}</p>
      <div class="snake" style={`grid-template-columns:repeat(${s.n},1fr)`} onTouchStart={(e) => { const p = e.touches[0]; sw.current = [p.clientX, p.clientY]; }} onTouchEnd={(e) => { const a = sw.current; if (!a) return; const p = e.changedTouches[0]; const dx = p.clientX - a[0], dy = p.clientY - a[1]; if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return; go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); }}>
        {cells.map((c) => <div class={`sn ${c}`} />)}
      </div>
      <div class="row"><button aria-label={t('gm.left')} onClick={() => go('left')}>←</button><button aria-label={t('gm.up')} onClick={() => go('up')}>↑</button><button aria-label={t('gm.down')} onClick={() => go('down')}>↓</button><button aria-label={t('gm.dirright')} onClick={() => go('right')}>→</button><button onClick={() => setRun(!run)}>{run ? t('gm.pause') : t('gm.start')}</button></div>
      {!s.alive && <p class="danger-box" role="status">{t('gm.over')}</p>}
      <button class="primary" onClick={() => { setS(H.snakeNew()); setRun(false); }}>{t('gm.again')}</button>
    </Page>
  );
}

/* ---------- Word guess ---------- */
export function WordGuess() {
  const lang = useSettings().locale === 'pt' ? 'pt' : 'en'; const pick = () => H.WORDS5[lang][Math.floor(rng() * H.WORDS5[lang].length)];
  const [secret, setSecret] = useState(pick); const [rows, setRows] = useState<string[]>([]); const [cur, setCur] = useState('');
  const won = rows.length > 0 && plain(rows[rows.length - 1]) === secret; const lost = !won && rows.length >= 6;
  const submit = () => { const g = plain(cur).replace(/[^A-Z]/g, ''); if (g.length !== 5 || won || lost) return; setRows([...rows, g]); setCur(''); };
  return (
    <Page title={t('gm.wordle')}>
      <p class="muted">{t('gm.wordle.how')}</p>
      <div class="wd">{Array.from({ length: 6 }, (_, r) => { const g = rows[r]; const m = g ? H.wordMarks(secret, g) : null; return <div class="wd-row">{Array.from({ length: 5 }, (_, c) => <span class={`wd-c ${m ? m[c] : ''}`} aria-label={g ? `${g[c]} ${t(`gm.m.${m![c]}`)}` : undefined}>{g ? g[c] : ''}</span>)}</div>; })}</div>
      <input value={cur} maxLength={5} autocapitalize="characters" aria-label={t('gm.answer')} placeholder={t('gm.wordle.type')} onInput={(e) => setCur((e.target as HTMLInputElement).value.toUpperCase())} onKeyDown={(e) => e.key === 'Enter' && submit()} />
      <button class="primary" disabled={cur.length !== 5} onClick={submit}>{t('gm.check')}</button>
      {(won || lost) && <p class="danger-box" role="status">{won ? t('gm.won') : t('gm.word', { w: secret })}</p>}
      <button onClick={() => { setSecret(pick()); setRows([]); setCur(''); }}>{t('gm.again')}</button>
    </Page>
  );
}

/* ---------- Colour sort ---------- */
const TCOL = ['#e5503f', '#2f7be0', '#2fa84f', '#e8a13a', '#9b59d0', '#14b8a6', '#ec4899'];
const TSYM = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
export function ColourSort() {
  const [t0, setT] = useState(() => H.sortNew()); const [sel, setSel] = useState(-1); const [moves, setMoves] = useState(0); const won = H.sortSolved(t0);
  const tap = (i: number) => { if (won) return; if (sel < 0) { if (t0[i].length) setSel(i); return; } const n = H.sortPour(t0, sel, i); if (n) { setT(n); setMoves(moves + 1); beep(440, 40, 0.2); } setSel(-1); };
  return (
    <Page title={t('gm.sort')}>
      <p class="muted">{t('gm.sort.how')}</p><p>{t('gm.moves', { n: moves })}</p>
      <div class="tubes">{t0.map((tube, i) => <button class={`tube ${sel === i ? 'sel' : ''}`} aria-label={`${t('gm.tube')} ${i + 1}: ${tube.map((c) => TSYM[c]).join(' ') || t('gm.empty')}`} onClick={() => tap(i)}>{Array.from({ length: 4 }, (_, k) => { const c = tube[3 - k]; return <span class="blk" style={c === undefined ? '' : `background:${TCOL[c]}`}>{c === undefined ? '' : TSYM[c]}</span>; })}</button>)}</div>
      {won && <p class="danger-box" role="status">{t('gm.won')}</p>}
      <button class="primary" onClick={() => { setT(H.sortNew()); setSel(-1); setMoves(0); }}>{t('gm.again')}</button>
    </Page>
  );
}

/* ---------- Pop-it ---------- */
export function PopIt() {
  const [pop, setPop] = useState<boolean[]>(Array(36).fill(false)); const n = pop.filter(Boolean).length;
  return (
    <Page title={t('gm.popit')}>
      <p class="muted">{t('gm.popit.how')}</p><p>{t('gm.points', { n })}</p>
      <div class="gm-grid c6 tight">{pop.map((p, i) => <button class={`gm-cell bubble-b ${p ? 'popped' : ''}`} aria-pressed={p} aria-label={`${i + 1}`} onClick={() => { const x = pop.slice(); x[i] = !x[i]; setPop(x); beep(x[i] ? 260 : 520, 40, 0.2); buzz(12); }} />)}</div>
      <button class="primary" onClick={() => setPop(Array(36).fill(false))}>{t('gm.again')}</button>
    </Page>
  );
}

/* ---------- Mancala ---------- */
export function Mancala() {
  const [b, setB] = useState(H.kNew); const [turn, setTurn] = useState<0 | 1>(0); const [over, setOver] = useState(false);
  const apply = (pit: number, p: 0 | 1) => { const r = H.kMove(b, pit, p); setB(r.board); if (r.over) setOver(true); else setTurn(r.again ? p : ((1 - p) as 0 | 1)); buzz(15); };
  useEffect(() => { if (turn !== 1 || over) return; const id = setTimeout(() => apply(H.kBest(b, 1, 6), 1), 700); return () => clearTimeout(id); }, [turn, b, over]);
  const mine = b[6], theirs = b[13];
  return (
    <Page title={t('gm.mancala')}>
      <p class="muted">{t('gm.mancala.how')}</p><p>{t('gm.mc.score', { a: mine, b: theirs })} {!over && <span>· {turn === 0 ? t('gm.yourturn') : t('gm.thinking')}</span>}</p>
      <div class="mc"><div class="mc-store">{theirs}</div>
        <div class="mc-pits">
          <div class="mc-row">{[12, 11, 10, 9, 8, 7].map((i) => <span class="mc-pit them" aria-label={String(b[i])}>{b[i]}</span>)}</div>
          <div class="mc-row">{[0, 1, 2, 3, 4, 5].map((i) => <button class="mc-pit" disabled={turn !== 0 || over || !b[i]} aria-label={`${t('gm.pit')} ${i + 1}: ${b[i]}`} onClick={() => apply(i, 0)}>{b[i]}</button>)}</div>
        </div><div class="mc-store me">{mine}</div></div>
      {over && <p class="danger-box" role="status">{mine === theirs ? t('gm.draw') : mine > theirs ? t('gm.won') : t('gm.lost')}</p>}
      <button class="primary" onClick={() => { setB(H.kNew()); setTurn(0); setOver(false); }}>{t('gm.again')}</button>
    </Page>
  );
}
