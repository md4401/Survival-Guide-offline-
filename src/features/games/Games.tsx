import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../../i18n';
import { href } from '../../router';
import { getKV, setKV } from '../../db/dexie';
import { getSettings, useSettings } from '../../db/settings';
import { beep, buzz } from '../../lib/beep';
import * as G from '../../lib/games';
import { Sudoku, SlidePuzzle, SnakeGame, WordGuess, ColourSort, PopIt } from './GamesMore';
import { Ttt, ConnectFour, Reversi, Mancala } from './GamesBoard';
import { Checkers, Chess, DotsBoxes } from './GamesBoard2';
import { FreeCell, Spider, Hearts, Ludo, Archery } from './GamesCards2';
import { GameFrame, tutorialsOn, recordWin } from './GameFrame';
import { Pong, Tower, Flappy, Darts } from './GamesArcade';
import { WordSearch, BlockPuzzle, Flow, Yatzy, Dominoes, Battleship, ColourCards, Solitaire } from './GamesSolo';

const Page = ({ title, children }: { title: string; children: any }) => <main class="stack"><h1>{title}</h1>{children}</main>;
const num = (v: string) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : 0; };
/** Best scores live on the device only. */
function useBest(key: string): [number, (n: number, lowerIsBetter?: boolean) => void] {
  const [b, setB] = useState(0);
  useEffect(() => { getKV<number>(`games.best.${key}`, 0).then(setB); }, [key]);
  return [b, (n, low) => { if (n > 0 && (b === 0 || (low ? n < b : n > b))) { setB(n); void setKV(`games.best.${key}`, n); } }];
}

/** [id, icon, title key, sub key, category, gradient from, gradient to]. Dark gradients so the white label keeps its contrast. */
export const GAMES: Array<[string, string, string, string, string, string, string]> = [
  ['sudoku', '🔢', 'gm.sudoku', 'gm.sudoku.sub', 'puzzle', '#14507a', '#0b2a44'], ['slide', '🧩', 'gm.slide', 'gm.slide.sub', 'puzzle', '#6a2d83', '#33153f'], ['sort', '🧪', 'gm.sort', 'gm.sort.sub', 'puzzle', '#7a3b6a', '#3a1a33'],
  ['g2048', '🔟', 'gm.g2048', 'gm.g2048.sub', 'puzzle', '#8a4a14', '#40220a'], ['mines', '💣', 'gm.mines', 'gm.mines.sub', 'puzzle', '#364049', '#171c21'], ['memory', '🃏', 'gm.memory', 'gm.memory.sub', 'puzzle', '#5c3a2a', '#2a1a12'],
  ['ttt', '❌', 'gm.ttt', 'gm.ttt.sub', 'board', '#1b5a8a', '#0c2b44'], ['four', '🔴', 'gm.four', 'gm.four.sub', 'board', '#1f4d7a', '#0e2640'], ['reversi', '⚫', 'gm.reversi', 'gm.reversi.sub', 'board', '#1f6b3a', '#0d331c'], ['mancala', '🪨', 'gm.mancala', 'gm.mancala.sub', 'board', '#8a4a1c', '#3f200c'],
  ['checkers', '⚪', 'gm.checkers', 'gm.checkers.sub', 'board', '#5a3a2a', '#2a1a12'], ['chess', '♞', 'gm.chess', 'gm.chess.sub', 'board', '#3a3f4a', '#171a21'], ['dots', '🔲', 'gm.dots', 'gm.dots.sub', 'board', '#4a2a6b', '#22123a'],
  ['blocks', '🟫', 'gm.blocks', 'gm.blocks.sub', 'puzzle', '#7a4a2a', '#3a2212'], ['flow', '🌈', 'gm.flow', 'gm.flow.sub', 'puzzle', '#2a4a8a', '#12224a'],
  ['solitaire', '🂡', 'gm.solitaire', 'gm.solitaire.sub', 'cards', '#1f6b3a', '#0d331c'], ['freecell', '🂱', 'gm.freecell', 'gm.freecell.sub', 'cards', '#1b4f7a', '#0b2640'], ['spider', '🕷️', 'gm.spider', 'gm.spider.sub', 'cards', '#3a2a5a', '#1a1230'], ['hearts', '♥️', 'gm.hearts', 'gm.hearts.sub', 'cards', '#8a2a3a', '#40121c'], ['ludo', '🎲', 'gm.ludo', 'gm.ludo.sub', 'board', '#2a6b3a', '#123318'],
  ['cards', '🃏', 'gm.cards', 'gm.cards.sub', 'cards', '#8a2a2a', '#401212'], ['yatzy', '🎲', 'gm.yatzy', 'gm.yatzy.sub', 'cards', '#6b4a14', '#33240a'], ['dominoes', '🁣', 'gm.dominoes', 'gm.dominoes.sub', 'cards', '#2a2a2a', '#111'], ['ships', '🚢', 'gm.ships', 'gm.ships.sub', 'board', '#1b4f7a', '#0b2640'],
  ['wsearch', '🔎', 'gm.wsearch', 'gm.wsearch.sub', 'words', '#5a2a7a', '#2a123a'], ['wordle', '🔠', 'gm.wordle', 'gm.wordle.sub', 'words', '#4a5a1b', '#222b0c'], ['hangman', '🔤', 'gm.hangman', 'gm.hangman.sub', 'words', '#8a3a1b', '#401a0c'], ['scramble', '🔀', 'gm.scramble', 'gm.scramble.sub', 'words', '#5a3a8a', '#2a1a44'],
  ['pong', '🏓', 'gm.pong', 'gm.pong.sub', 'arcade', '#8a6a14', '#3a2d08'], ['tower', '🏗️', 'gm.tower', 'gm.tower.sub', 'arcade', '#5a2a8a', '#2a1244'], ['flappy', '🐦', 'gm.flappy', 'gm.flappy.sub', 'arcade', '#2a6b8a', '#0e2f3f'], ['archery', '🏹', 'gm.archery', 'gm.archery.sub', 'arcade', '#2a6b2a', '#123312'], ['darts', '🎯', 'gm.darts', 'gm.darts.sub', 'arcade', '#7a2a2a', '#3a1212'],
  ['snake', '🐍', 'gm.snake', 'gm.snake.sub', 'arcade', '#2a6b2a', '#123312'], ['simon', '🎵', 'gm.simon', 'gm.simon.sub', 'arcade', '#1b5a6b', '#0c2b33'], ['popit', '🫧', 'gm.popit', 'gm.popit.sub', 'arcade', '#7a5a14', '#3a2a0a'],
  ['dice', '🎲', 'gm.dice', 'gm.dice.sub', 'tools', '#6b2a2a', '#331212'], ['picker', '🎯', 'gm.picker', 'gm.picker.sub', 'tools', '#2a4a6b', '#122233'], ['teams', '👥', 'gm.teams', 'gm.teams.sub', 'tools', '#2a6b5a', '#12332b'],
  ['breathe', '🫁', 'gm.breathe', 'gm.breathe.sub', 'tools', '#1b6a6b', '#0c3233'], ['tally', '➕', 'gm.tally', 'gm.tally.sub', 'tools', '#4a4a4a', '#222'],
];
const CATS = ['puzzle', 'board', 'cards', 'words', 'arcade', 'tools'];

export function GamesHub() {
  const [wins, setWins] = useState<Record<string, number>>({}); const [tut, setTut] = useState(true);
  useEffect(() => { getKV<Record<string, number>>('games.wins', {}).then(setWins); void tutorialsOn().then(setTut); }, []);
  const total = Object.values(wins).reduce((a, b) => a + b, 0);
  return (
    <Page title={t('gm.title')}>
      <p class="muted">{t('gm.intro')}</p>
      <div class="gm-stats"><span class="badge">🏆 {t('gm.wins', { n: total })}</span><span class="badge">🎮 {t('gm.played', { n: Object.keys(wins).length, m: GAMES.length })}</span></div>
      <label class="row"><input type="checkbox" checked={tut} onChange={() => { const v = !tut; setTut(v); void setKV('games.tut.off', !v); }} /><span>{t('gm.tut.show')}</span></label>
      {CATS.map((c) => <section class="stack"><h2>{t(`gm.cat.${c}`)}</h2>
        <div class="grid2">{GAMES.filter((g) => g[4] === c).map(([id, i, k, sub, , a, b]) => <a class="btn game-card" style={`--g1:${a};--g2:${b}`} href={href('games', id)}><span class="gc-ico" aria-hidden="true">{i}</span>{wins[id] ? <span class="gc-star" aria-label={t('gm.wins', { n: wins[id] })}>★ {wins[id]}</span> : null}<b>{t(k)}</b><span>{t(sub)}</span></a>)}</div></section>)}
    </Page>
  );
}

function Memory() {
  const [deck, setDeck] = useState(G.memoryDeck); const [open, setOpen] = useState<number[]>([]); const [done, setDone] = useState<number[]>([]); const [moves, setMoves] = useState(0); const [best, setBest] = useBest('memory');
  const flip = (i: number) => {
    if (open.length >= 2 || open.includes(i) || done.includes(i)) return; const o = [...open, i]; setOpen(o); beep(520, 40, 0.2);
    if (o.length === 2) { setMoves(moves + 1); setTimeout(() => { if (deck[o[0]].sym === deck[o[1]].sym) { const d = [...done, ...o]; setDone(d); buzz(30); if (d.length === deck.length) setBest(moves + 1, true); } setOpen([]); }, 650); }
  };
  const won = done.length === deck.length;
  return (
    <Page title={t('gm.memory')}>
      <p>{t('gm.moves', { n: moves })} {best > 0 && <span class="muted">· {t('gm.best', { n: best })}</span>}</p>
      <div class="gm-grid c4">{deck.map((c, i) => { const show = open.includes(i) || done.includes(i); return <button class={`gm-cell ${done.includes(i) ? 'ok' : ''}`} aria-label={show ? c.sym : t('gm.hidden')} onClick={() => flip(i)}>{show ? c.sym : '?'}</button>; })}</div>
      {won && <p class="danger-box" role="status">{t('gm.won')}</p>}
      <button class="primary" onClick={() => { setDeck(G.memoryDeck()); setOpen([]); setDone([]); setMoves(0); }}>{t('gm.again')}</button>
    </Page>
  );
}

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
function Hangman() {
  const lang = useSettings().locale; const pick = () => G.wordFor(G.WORDS[Math.floor(G.rng() * G.WORDS.length)], lang);
  const [word, setWord] = useState(pick); const [g, setG] = useState<string[]>([]);
  const wrong = G.hangWrong(word, g); const mask = G.hangMask(word, g); const won = !mask.includes('_'); const lost = wrong >= 6;
  return (
    <Page title={t('gm.hangman')}>
      <p class="muted">{t('gm.hangman.how')}</p>
      <div class="big-num gm-word" aria-live="polite">{mask.join(' ')}</div>
      <p>{t('gm.lives', { n: 6 - wrong })} {'❤️'.repeat(Math.max(0, 6 - wrong))}</p>
      <div class="gm-keys">{ABC.map((l) => <button disabled={g.includes(l) || won || lost} aria-label={l} onClick={() => setG([...g, l])}>{l}</button>)}</div>
      {(won || lost) && <p class="danger-box" role="status">{won ? t('gm.won') : t('gm.word', { w: word })}</p>}
      <button class="primary" onClick={() => { setWord(pick()); setG([]); }}>{t('gm.again')}</button>
    </Page>
  );
}

function Scramble() {
  const lang = useSettings().locale; const next = () => { const w = G.wordFor(G.WORDS[Math.floor(G.rng() * G.WORDS.length)], lang); return { w, s: G.scramble(w) }; };
  const [cur, setCur] = useState(next); const [ans, setAns] = useState(''); const [score, setScore] = useState(0); const [msg, setMsg] = useState('');
  const check = () => { if (G.plain(ans.trim()) === G.plain(cur.w)) { setScore(score + 1); setMsg('ok'); setCur(next()); setAns(''); } else setMsg('no'); };
  return (
    <Page title={t('gm.scramble')}>
      <p class="muted">{t('gm.scramble.how')}</p><p>{t('gm.points', { n: score })}</p>
      <div class="big-num gm-word">{cur.s.split('').join(' ')}</div>
      <input value={ans} aria-label={t('gm.answer')} placeholder={t('gm.answer')} onInput={(e) => setAns((e.target as HTMLInputElement).value)} onKeyDown={(e) => e.key === 'Enter' && check()} />
      <div class="row"><button class="primary" onClick={check}>{t('gm.check')}</button><button onClick={() => { setMsg('hint:' + cur.w[0]); }}>{t('gm.hint')}</button><button onClick={() => { setCur(next()); setAns(''); setMsg(''); }}>{t('gm.skip')}</button></div>
      {msg === 'ok' && <p role="status">{t('gm.right')}</p>}{msg === 'no' && <p role="status">{t('gm.wrong')}</p>}{msg.startsWith('hint:') && <p role="status">{t('gm.starts', { l: msg.slice(5) })}</p>}
    </Page>
  );
}

const W = 6, H = 6, MINES = 6;
function Mines() {
  const [b, setB] = useState<G.MCell[] | null>(null); const [flag, setFlag] = useState(false); const [over, setOver] = useState<'' | 'win' | 'lose'>('');
  const tap = (i: number) => {
    if (over) return; const cur = b ?? G.mineBoard(W, H, MINES, i);
    if (flag) { const n = cur.map((c, k) => (k === i && !c.open ? { ...c, flag: !c.flag } : c)); setB(n); return; }
    if (cur[i].flag) return;
    if (cur[i].mine) { setB(cur.map((c) => (c.mine ? { ...c, open: true } : c))); setOver('lose'); buzz(200); return; }
    const n = G.mineReveal(cur, W, i); setB(n); if (G.mineWon(n)) setOver('win');
  };
  const cells = b ?? Array.from({ length: W * H }, () => ({ mine: false, n: 0, open: false, flag: false }));
  return (
    <Page title={t('gm.mines')}>
      <p class="muted">{t('gm.mines.how', { n: MINES })}</p>
      <label class="row"><input type="checkbox" checked={flag} onChange={() => setFlag(!flag)} /><span>{t('gm.flagmode')}</span></label>
      <div class="gm-grid c6">{cells.map((c, i) => <button class={`gm-cell sm ${c.open ? 'open' : ''}`} aria-label={c.open ? (c.mine ? t('gm.mine') : String(c.n)) : c.flag ? t('gm.flag') : t('gm.hidden')} onClick={() => tap(i)}>{c.open ? (c.mine ? '💣' : c.n || '') : c.flag ? '🚩' : ''}</button>)}</div>
      {over && <p class="danger-box" role="status">{over === 'win' ? t('gm.won') : t('gm.lost')}</p>}
      <button class="primary" onClick={() => { setB(null); setOver(''); }}>{t('gm.again')}</button>
    </Page>
  );
}

function G2048() {
  const [g, setG] = useState(G.newGrid); const [score, setScore] = useState(0); const [best, setBest] = useBest('2048'); const start = useRef<[number, number] | null>(null);
  const go = (d: 0 | 1 | 2 | 3) => { const r = G.move2048(g, d); if (!r.moved) return; const n = G.addTile(r.grid); setG(n); const s = score + r.gain; setScore(s); setBest(s); };
  const over = !G.canMove(g);
  return (
    <Page title={t('gm.g2048')}>
      <p class="muted">{t('gm.g2048.how')}</p><p>{t('gm.points', { n: score })} {best > 0 && <span class="muted">· {t('gm.best', { n: best })}</span>}</p>
      <div class="gm-grid c4 t2048" onTouchStart={(e) => { const p = e.touches[0]; start.current = [p.clientX, p.clientY]; }} onTouchEnd={(e) => { const s = start.current; if (!s) return; const p = e.changedTouches[0]; const dx = p.clientX - s[0], dy = p.clientY - s[1]; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return; go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 0) : (dy > 0 ? 3 : 1)); }}>
        {g.flat().map((v) => <div class={`gm-cell tile v${Math.min(v, 2048)}`} role="img" aria-label={String(v)}>{v || ''}</div>)}
      </div>
      <div class="row"><button aria-label={t('gm.left')} onClick={() => go(0)}>←</button><button aria-label={t('gm.up')} onClick={() => go(1)}>↑</button><button aria-label={t('gm.down')} onClick={() => go(3)}>↓</button><button aria-label={t('gm.dirright')} onClick={() => go(2)}>→</button></div>
      {over && <p class="danger-box" role="status">{t('gm.over')}</p>}
      <button class="primary" onClick={() => { setG(G.newGrid()); setScore(0); }}>{t('gm.again')}</button>
    </Page>
  );
}

const PADS = [['var(--danger)', 262], ['var(--sky)', 330], ['var(--neon)', 392], ['var(--teal)', 523]] as const;
function Simon() {
  const [seq, setSeq] = useState<number[]>([]); const [step, setStep] = useState(0); const [lit, setLit] = useState(-1); const [busy, setBusy] = useState(false); const [over, setOver] = useState(false); const [best, setBest] = useBest('simon');
  const play = (s: number[]) => { setBusy(true); s.forEach((p, k) => { setTimeout(() => { setLit(p); beep(PADS[p][1], 300, 0.3); setTimeout(() => setLit(-1), 350); }, 600 + k * 700); }); setTimeout(() => setBusy(false), 600 + s.length * 700); };
  const next = (s: number[]) => { const n = [...s, Math.floor(G.rng() * 4)]; setSeq(n); setStep(0); setOver(false); play(n); };
  const press = (p: number) => {
    if (busy || !seq.length || over) return; setLit(p); beep(PADS[p][1], 200, 0.3); setTimeout(() => setLit(-1), 200);
    if (seq[step] !== p) { setOver(true); setBest(seq.length - 1); buzz(300); return; }
    if (step + 1 === seq.length) { setTimeout(() => next(seq), 500); } else setStep(step + 1);
  };
  return (
    <Page title={t('gm.simon')}>
      <p class="muted">{t('gm.simon.how')}</p><p>{t('gm.level', { n: seq.length })} {best > 0 && <span class="muted">· {t('gm.best', { n: best })}</span>}</p>
      <div class="gm-grid c2">{PADS.map(([c], p) => <button class="gm-cell pad" style={`background:${c};opacity:${lit === p ? 1 : .45}`} aria-label={`${t('gm.pad')} ${p + 1}`} onClick={() => press(p)} />)}</div>
      {over && <p class="danger-box" role="status">{t('gm.over')}</p>}
      <button class="primary" onClick={() => next([])}>{seq.length && !over ? t('gm.again') : t('gm.start')}</button>
    </Page>
  );
}

function Dice() {
  const [n, setN] = useState(2); const [d, setD] = useState<number[]>([]); const [coin, setCoin] = useState('');
  return (
    <Page title={t('gm.dice')}>
      <div class="row"><button aria-label="-" onClick={() => setN(Math.max(1, n - 1))}>−</button><strong>{n}</strong><button aria-label="+" onClick={() => setN(Math.min(6, n + 1))}>+</button><button class="primary" onClick={() => { setD(G.rollDice(n)); buzz(30); }}>{t('gm.roll')}</button></div>
      <div class="row">{d.map((v) => <span class="gm-die">{v}</span>)}</div>{d.length > 0 && <p>{t('gm.total', { n: d.reduce((a, b) => a + b, 0) })}</p>}
      <h2>{t('gm.coin')}</h2><button class="primary" onClick={() => { setCoin(G.rng() < 0.5 ? 'gm.heads' : 'gm.tails'); buzz(30); }}>{t('gm.flip')}</button>{coin && <div class="big-num" role="status">{t(coin)}</div>}
    </Page>
  );
}

function Picker() {
  const [txt, setTxt] = useState(''); const [shown, setShown] = useState(''); const opts = txt.split(/[\n,;]/).map((x) => x.trim()).filter(Boolean);
  const spin = () => { if (opts.length < 2) return; let i = 0; const total = 14 + Math.floor(G.rng() * 6); const tick = () => { setShown(opts[Math.floor(G.rng() * opts.length)]); beep(400 + i * 20, 30, 0.15); if (++i < total) setTimeout(tick, 60 + i * 12); else buzz(40); }; tick(); };
  return (
    <Page title={t('gm.picker')}>
      <p class="muted">{t('gm.picker.how')}</p>
      <textarea rows={4} value={txt} aria-label={t('gm.picker.how')} onInput={(e) => setTxt((e.target as HTMLTextAreaElement).value)} style="inline-size:100%" />
      <button class="primary" disabled={opts.length < 2} onClick={spin}>{t('gm.spin')}</button>{shown && <div class="big-num" role="status">{shown}</div>}
    </Page>
  );
}

function Teams() {
  const [txt, setTxt] = useState(''); const [n, setN] = useState(2); const [out, setOut] = useState<string[][]>([]);
  return (
    <Page title={t('gm.teams')}>
      <p class="muted">{t('gm.teams.how')}</p>
      <textarea rows={5} value={txt} aria-label={t('gm.teams.how')} onInput={(e) => setTxt((e.target as HTMLTextAreaElement).value)} style="inline-size:100%" />
      <div class="row"><span>{t('gm.nteams')}</span><button aria-label="-" onClick={() => setN(Math.max(2, n - 1))}>−</button><strong>{n}</strong><button aria-label="+" onClick={() => setN(Math.min(8, n + 1))}>+</button><button class="primary" onClick={() => setOut(G.splitTeams(txt.split('\n'), n))}>{t('gm.split')}</button></div>
      {out.map((tm, i) => <section class="card"><b>{t('gm.team', { n: i + 1 })}</b><ul>{tm.map((x) => <li>{x}</li>)}</ul></section>)}
    </Page>
  );
}

function Breathe() {
  const [pat, setPat] = useState<'calm' | 'box'>('calm'); const [on, setOn] = useState(false); const [sec, setSec] = useState(0);
  useEffect(() => { if (!on) return; const i = setInterval(() => setSec((s) => s + 0.25), 250); return () => clearInterval(i); }, [on]);
  const p = G.breathPhase(G.BREATH[pat], sec); const grow = p.phase === 0 || p.phase === 1;
  return (
    <Page title={t('gm.breathe')}>
      <p class="muted">{t('gm.breathe.how')}</p>
      <div class="chips row">{(['calm', 'box'] as const).map((k) => <button class={`chip ${pat === k ? 'pill-on' : ''}`} aria-pressed={pat === k} onClick={() => { setPat(k); setSec(0); }}>{t(`gm.pat.${k}`)}</button>)}</div>
      <div class="gm-breath" aria-hidden="true"><div class="gm-orb" style={`transform:scale(${on ? (grow ? 1 : .55) : .55});transition-duration:${G.BREATH[pat][p.phase] || 1}s`} /></div>
      <div class="big-num" role="status" aria-live="polite">{on ? `${t(`gm.ph.${p.phase}`)} ${p.left}` : t('gm.ready')}</div>
      <button class="primary" onClick={() => { setOn(!on); setSec(0); }}>{on ? t('gm.stop') : t('gm.start')}</button>
      <p class="muted">{t('gm.breathe.note')}</p>
    </Page>
  );
}

function Tally() {
  const [list, setList] = useState<Array<{ n: string; c: number }>>([]); const [name, setName] = useState('');
  useEffect(() => { getKV<Array<{ n: string; c: number }>>('games.tally', []).then(setList); }, []);
  const save = (l: typeof list) => { setList(l); void setKV('games.tally', l); };
  return (
    <Page title={t('gm.tally')}>
      <div class="row"><input value={name} placeholder={t('gm.tally.name')} aria-label={t('gm.tally.name')} onInput={(e) => setName((e.target as HTMLInputElement).value)} /><button class="primary" onClick={() => { if (name.trim()) { save([...list, { n: name.trim(), c: 0 }]); setName(''); } }}>{t('common.add')}</button></div>
      <ul class="list">{list.map((x, i) => <li class="card row"><span style="flex:1">{x.n}</span><button aria-label="-" onClick={() => save(list.map((y, k) => (k === i ? { ...y, c: Math.max(0, y.c - 1) } : y)))}>−</button><strong class="big-num" style="font-size:1.6em">{x.c}</strong><button class="primary" aria-label="+" onClick={() => { save(list.map((y, k) => (k === i ? { ...y, c: y.c + 1 } : y))); buzz(15); }}>+</button><button aria-label={t('common.delete')} onClick={() => save(list.filter((_, k) => k !== i))}>✕</button></li>)}</ul>
    </Page>
  );
}

const VIEWS: Record<string, any> = { freecell: FreeCell, spider: Spider, hearts: Hearts, ludo: Ludo, archery: Archery, pong: Pong, tower: Tower, flappy: Flappy, darts: Darts, wsearch: WordSearch, blocks: BlockPuzzle, flow: Flow, yatzy: Yatzy, dominoes: Dominoes, ships: Battleship, cards: ColourCards, solitaire: Solitaire, checkers: Checkers, chess: Chess, dots: DotsBoxes, sudoku: Sudoku, four: ConnectFour, reversi: Reversi, slide: SlidePuzzle, snake: SnakeGame, wordle: WordGuess, sort: ColourSort, popit: PopIt, mancala: Mancala, memory: Memory, ttt: Ttt, hangman: Hangman, scramble: Scramble, mines: Mines, g2048: G2048, simon: Simon, dice: Dice, picker: Picker, teams: Teams, breathe: Breathe, tally: Tally };
export function Games({ id }: { id?: string }) {
  const V = id ? VIEWS[id] : null; void getSettings; const g = id ? GAMES.find((x) => x[0] === id) : undefined;
  return V && g ? <GameFrame meta={{ id: g[0], icon: g[1], title: g[2], cat: g[4], from: g[5], to: g[6] }}><V /></GameFrame> : <GamesHub />;
}
