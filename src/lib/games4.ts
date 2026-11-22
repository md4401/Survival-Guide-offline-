import { rng, shuffle, plain, WORDS, type Level, type Rng } from './games';

/* =========================== Word search =========================== */
export interface Placed { word: string; cells: number[] }
export function wsGenerate(words: string[], n = 9, r: Rng = rng): { grid: string[]; placed: Placed[] } {
  const grid: string[] = Array(n * n).fill(''); const placed: Placed[] = [];
  const dirs = [[0, 1], [1, 0], [1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1], [-1, 1]];
  for (const w of words.map(plain)) {
    for (let tries = 0; tries < 200; tries++) {
      const [dr, dc] = dirs[Math.floor(r() * dirs.length)]; const r0 = Math.floor(r() * n), c0 = Math.floor(r() * n); const re = r0 + dr * (w.length - 1), ce = c0 + dc * (w.length - 1);
      if (re < 0 || re >= n || ce < 0 || ce >= n) continue; const cells = w.split('').map((_, k) => (r0 + dr * k) * n + c0 + dc * k);
      if (cells.every((c, k) => !grid[c] || grid[c] === w[k])) { cells.forEach((c, k) => { grid[c] = w[k]; }); placed.push({ word: w, cells }); break; }
    }
  }
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; for (let i = 0; i < grid.length; i++) if (!grid[i]) grid[i] = A[Math.floor(r() * 26)];
  return { grid, placed };
}
/** Cells of the straight line from a to b (any of 8 directions), or null. */
export function wsLine(a: number, b: number, n: number): number[] | null {
  const ar = Math.floor(a / n), ac = a % n, br = Math.floor(b / n), bc = b % n; const dr = br - ar, dc = bc - ac;
  if (!(dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc))) return null; const len = Math.max(Math.abs(dr), Math.abs(dc)); const sr = Math.sign(dr), sc = Math.sign(dc);
  return Array.from({ length: len + 1 }, (_, k) => (ar + sr * k) * n + ac + sc * k);
}
export const wsMatch = (grid: string[], cells: number[], words: string[]) => { const s = cells.map((c) => grid[c]).join(''); const rev = [...s].reverse().join(''); return words.find((w) => w === s || w === rev) ?? null; };
export const WS_WORDS = (lang: string) => WORDS.map((w) => plain(lang === 'pt' ? w.pt! : w.en)).filter((w) => w.length >= 4 && w.length <= 8);

/* =========================== Block puzzle =========================== */
export const BLOCKS: Array<Array<[number, number]>> = [
  [[0, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [1, 0], [1, 1]],
  [[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 0]], [[0, 1], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 1]], [[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 0], [1, 0], [2, 0], [3, 0]],
  [[0, 0], [1, 0], [2, 0], [2, 1]], [[0, 0], [0, 1], [0, 2], [1, 0]], [[0, 0], [0, 1], [0, 2], [1, 1]], [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]],
];
export const BN = 8;
export const blockCanPlace = (g: boolean[], p: Array<[number, number]>, r: number, c: number) => p.every(([dr, dc]) => r + dr >= 0 && r + dr < BN && c + dc >= 0 && c + dc < BN && !g[(r + dr) * BN + c + dc]);
export function blockPlace(g: boolean[], p: Array<[number, number]>, r: number, c: number): { grid: boolean[]; lines: number; gained: number } {
  const n = g.slice(); p.forEach(([dr, dc]) => { n[(r + dr) * BN + c + dc] = true; }); const rows: number[] = [], cols: number[] = [];
  for (let i = 0; i < BN; i++) { if ([...Array(BN).keys()].every((k) => n[i * BN + k])) rows.push(i); if ([...Array(BN).keys()].every((k) => n[k * BN + i])) cols.push(i); }
  rows.forEach((i) => { for (let k = 0; k < BN; k++) n[i * BN + k] = false; }); cols.forEach((i) => { for (let k = 0; k < BN; k++) n[k * BN + i] = false; });
  const lines = rows.length + cols.length; return { grid: n, lines, gained: p.length + lines * 10 };
}
export const blockFits = (g: boolean[], p: Array<[number, number]>) => { for (let r = 0; r < BN; r++) for (let c = 0; c < BN; c++) if (blockCanPlace(g, p, r, c)) return true; return false; };
export const blockDeal = (r: Rng = rng) => Array.from({ length: 3 }, () => Math.floor(r() * BLOCKS.length));

/* =========================== Flow (connect the colours) =========================== */
export interface FlowLevel { n: number; ends: Array<[number, number]>; solution: number[][] }
export function flowGenerate(n = 5, k = 4, r: Rng = rng): FlowLevel {
  for (let attempt = 0; attempt < 500; attempt++) {
    const owner = Array(n * n).fill(-1); const paths: number[][] = []; const seeds = shuffle([...Array(n * n).keys()], r).slice(0, k); seeds.forEach((s, i) => { owner[s] = i; paths.push([s]); });
    const nb = (c: number) => { const y = Math.floor(c / n), x = c % n; return [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]].filter(([a, b]) => a >= 0 && a < n && b >= 0 && b < n).map(([a, b]) => a * n + b); };
    let grew = true; while (grew) { grew = false; for (const i of shuffle([...paths.keys()], r)) { const tail = paths[i][paths[i].length - 1]; const opts = nb(tail).filter((c) => owner[c] < 0); if (opts.length) { const c = opts[Math.floor(r() * opts.length)]; owner[c] = i; paths[i].push(c); grew = true; } } }
    if (owner.every((o) => o >= 0) && paths.every((p) => p.length >= 3)) return { n, ends: paths.map((p) => [p[0], p[p.length - 1]] as [number, number]), solution: paths };
  }
  return { n: 3, ends: [[0, 2], [3, 5], [6, 8]], solution: [[0, 1, 2], [3, 4, 5], [6, 7, 8]] };
}
export type FlowState = number[][]; // per colour: cells from one endpoint on
const adj = (a: number, b: number, n: number) => Math.abs(Math.floor(a / n) - Math.floor(b / n)) + Math.abs((a % n) - (b % n)) === 1;
export function flowTap(L: FlowLevel, s: FlowState, active: number, cell: number): { state: FlowState; active: number } {
  const st = s.map((p) => p.slice()); const endOf = L.ends.findIndex(([a, b]) => a === cell || b === cell);
  if (endOf >= 0 && (active < 0 || endOf !== active || !st[active].length || (st[active][0] !== cell && st[active][st[active].length - 1] !== cell))) {
    if (endOf !== active) { st[endOf] = [cell]; return { state: st, active: endOf }; }
  }
  if (active < 0) return { state: st, active };
  const p = st[active]; if (!p.length) return { state: st, active };
  const idx = p.indexOf(cell); if (idx >= 0) { st[active] = p.slice(0, idx + 1); return { state: st, active }; }
  if (!adj(p[p.length - 1], cell, L.n)) return { state: st, active };
  if (L.ends[active].includes(p[0]) && p.length > 1 && L.ends[active].includes(p[p.length - 1]) && p[p.length - 1] !== p[0]) return { state: st, active }; // already complete
  const other = L.ends.findIndex(([a, b], i) => i !== active && (a === cell || b === cell)); if (other >= 0) return { state: st, active };
  st.forEach((q, i) => { if (i !== active) { const k = q.indexOf(cell); if (k >= 0) st[i] = q.slice(0, k); } }); st[active] = [...p, cell]; return { state: st, active };
}
export const flowDone = (L: FlowLevel, s: FlowState) => L.ends.every(([a, b], i) => s[i].length > 1 && s[i].includes(a) && s[i].includes(b)) && new Set(s.flat()).size === L.n * L.n;

/* =========================== Yatzy =========================== */
export const YCATS = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes', 'three', 'four', 'house', 'small', 'large', 'yatzy', 'chance'] as const;
export type YCat = (typeof YCATS)[number];
export function yScore(cat: YCat, d: number[]): number {
  const cnt = [0, 0, 0, 0, 0, 0, 0]; d.forEach((v) => cnt[v]++); const sum = d.reduce((a, b) => a + b, 0); const sorted = [...new Set(d)].sort().join('');
  const i = YCATS.indexOf(cat); if (i < 6) return cnt[i + 1] * (i + 1);
  switch (cat) {
    case 'three': return cnt.some((c) => c >= 3) ? sum : 0; case 'four': return cnt.some((c) => c >= 4) ? sum : 0;
    case 'house': return cnt.includes(3) && cnt.includes(2) ? 25 : 0; case 'small': return /1234|2345|3456/.test(sorted) ? 30 : 0;
    case 'large': return sorted === '12345' || sorted === '23456' ? 40 : 0; case 'yatzy': return cnt.some((c) => c === 5) ? 50 : 0; default: return sum;
  }
}
export const yTotal = (sc: Partial<Record<YCat, number>>) => { const up = YCATS.slice(0, 6).reduce((a, c) => a + (sc[c] ?? 0), 0); return Object.values(sc).reduce((a, b) => a + (b ?? 0), 0) + (up >= 63 ? 35 : 0); };

/* =========================== Dominoes (vs bot) =========================== */
export type Tile = [number, number];
export interface Dom { hands: [Tile[], Tile[]]; stock: Tile[]; chain: Tile[]; turn: 0 | 1; passes: number }
export function domNew(r: Rng = rng): Dom {
  const all: Tile[] = []; for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) all.push([a, b]); const s = shuffle(all, r);
  return { hands: [s.slice(0, 7), s.slice(7, 14)], stock: s.slice(14), chain: [], turn: 0, passes: 0 };
}
export const domEnds = (c: Tile[]): [number, number] | null => (c.length ? [c[0][0], c[c.length - 1][1]] : null);
/** Legal plays for a hand: [tile index, which end ('l'|'r')]. */
export function domPlays(d: Dom, p: 0 | 1): Array<[number, 'l' | 'r']> {
  const e = domEnds(d.chain); const out: Array<[number, 'l' | 'r']> = []; d.hands[p].forEach((t, i) => { if (!e) { out.push([i, 'r']); return; } if (t[0] === e[0] || t[1] === e[0]) out.push([i, 'l']); if (t[0] === e[1] || t[1] === e[1]) out.push([i, 'r']); });
  return out;
}
export function domPlay(d: Dom, p: 0 | 1, i: number, end: 'l' | 'r'): Dom {
  const hands: [Tile[], Tile[]] = [d.hands[0].slice(), d.hands[1].slice()]; const t = hands[p].splice(i, 1)[0]; let chain = d.chain.slice(); const e = domEnds(chain);
  if (!e) chain = [t]; else if (end === 'l') chain = [t[1] === e[0] ? t : [t[1], t[0]] as Tile, ...chain]; else chain = [...chain, t[0] === e[1] ? t : [t[1], t[0]] as Tile];
  return { ...d, hands, chain, turn: p === 0 ? 1 : 0, passes: 0 };
}
export function domDraw(d: Dom, p: 0 | 1): Dom { if (!d.stock.length) return d; const hands: [Tile[], Tile[]] = [d.hands[0].slice(), d.hands[1].slice()]; hands[p].push(d.stock[0]); return { ...d, hands, stock: d.stock.slice(1) }; }
export const domPass = (d: Dom, p: 0 | 1): Dom => ({ ...d, turn: p === 0 ? 1 : 0, passes: d.passes + 1 });
const pips = (h: Tile[]) => h.reduce((a, t) => a + t[0] + t[1], 0);
/** 0/1 = that player won, 2 = tie, -1 = playing. */
export function domResult(d: Dom): -1 | 0 | 1 | 2 { if (!d.hands[0].length) return 0; if (!d.hands[1].length) return 1; if (d.passes >= 2 && !d.stock.length) { const a = pips(d.hands[0]), b = pips(d.hands[1]); return a === b ? 2 : a < b ? 0 : 1; } return -1; }
export function domBot(d: Dom, level: Level, r: Rng = rng): [number, 'l' | 'r'] | null {
  const pl = domPlays(d, 1); if (!pl.length) return null; if (level === 'easy') return pl[Math.floor(r() * pl.length)];
  const h = d.hands[1]; const weight = (i: number) => h[i][0] + h[i][1] + (h[i][0] === h[i][1] ? 2 : 0);
  if (level === 'medium') return pl.reduce((a, b) => (weight(b[0]) > weight(a[0]) ? b : a), pl[0]);
  const kinds = (i: number) => { const rest = h.filter((_, k) => k !== i); return new Set(rest.flat()).size; };
  return pl.reduce((a, b) => (weight(b[0]) + kinds(b[0]) * 0.8 > weight(a[0]) + kinds(a[0]) * 0.8 ? b : a), pl[0]);
}

/* =========================== Battleship (vs bot) =========================== */
export const SN = 8; export const SHIPS = [4, 3, 3, 2, 2];
export interface Fleet { ships: number[][]; shots: number[] } // ships: cell lists; shots: cells already fired at
export function fleetNew(r: Rng = rng): Fleet {
  for (;;) { const taken = new Set<number>(); const ships: number[][] = []; let ok = true;
    for (const len of SHIPS) { let placed = false; for (let t = 0; t < 100 && !placed; t++) { const h = r() < 0.5; const r0 = Math.floor(r() * SN), c0 = Math.floor(r() * SN); const cells = Array.from({ length: len }, (_, k) => (h ? r0 * SN + c0 + k : (r0 + k) * SN + c0)); if ((h ? c0 + len : r0 + len) > SN || cells.some((c) => taken.has(c))) continue; cells.forEach((c) => taken.add(c)); ships.push(cells); placed = true; } if (!placed) { ok = false; break; } }
    if (ok) return { ships, shots: [] }; }
}
export const fleetHit = (f: Fleet, c: number) => f.ships.some((s) => s.includes(c));
export const fleetSunk = (f: Fleet, ship: number[]) => ship.every((c) => f.shots.includes(c));
export const fleetOver = (f: Fleet) => f.ships.every((s) => fleetSunk(f, s));
export const fleetShoot = (f: Fleet, c: number): Fleet => (f.shots.includes(c) ? f : { ...f, shots: [...f.shots, c] });
export function shipBot(f: Fleet, level: Level, r: Rng = rng): number {
  const free = [...Array(SN * SN).keys()].filter((c) => !f.shots.includes(c)); if (level === 'easy') return free[Math.floor(r() * free.length)];
  const hits = f.shots.filter((c) => fleetHit(f, c) && !f.ships.some((s) => s.includes(c) && fleetSunk(f, s)));
  const nb = (c: number) => { const y = Math.floor(c / SN), x = c % SN; return [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]].filter(([a, b]) => a >= 0 && a < SN && b >= 0 && b < SN).map(([a, b]) => a * SN + b); };
  const targets = [...new Set(hits.flatMap(nb))].filter((c) => !f.shots.includes(c)); if (targets.length) return targets[Math.floor(r() * targets.length)];
  if (level === 'medium') return free[Math.floor(r() * free.length)];
  // hard: probability density of the remaining ships on unknown cells
  const left = f.ships.filter((s) => !fleetSunk(f, s)).map((s) => s.length); const score = Array(SN * SN).fill(0);
  for (const len of left) for (let y = 0; y < SN; y++) for (let x = 0; x < SN; x++) for (const [dy, dx] of [[0, 1], [1, 0]]) { const cells = Array.from({ length: len }, (_, k) => [y + dy * k, x + dx * k]); if (cells.some(([a, b]) => a >= SN || b >= SN)) continue; const idx = cells.map(([a, b]) => a * SN + b); if (idx.some((c) => f.shots.includes(c) && !fleetHit(f, c))) continue; idx.forEach((c) => { if (!f.shots.includes(c)) score[c]++; }); }
  return free.reduce((a, b) => (score[b] + r() * 0.1 > score[a] ? b : a), free[0]);
}

/* =========================== Colour cards (vs bot) =========================== */
export type CardC = 'r' | 'y' | 'g' | 'b' | 'w';
export interface Card { c: CardC; v: string } // v: 0-9, s (skip), d (draw 2), w (wild), f (wild draw 4)
export interface Uno { hands: [Card[], Card[]]; deck: Card[]; pile: Card[]; color: CardC; turn: 0 | 1; msg: string }
export function unoDeck(r: Rng = rng): Card[] {
  const d: Card[] = []; for (const c of ['r', 'y', 'g', 'b'] as const) { for (let v = 0; v <= 9; v++) { d.push({ c, v: String(v) }); if (v) d.push({ c, v: String(v) }); } for (const v of ['s', 'd']) { d.push({ c, v }); d.push({ c, v }); } }
  for (let i = 0; i < 4; i++) { d.push({ c: 'w', v: 'w' }); d.push({ c: 'w', v: 'f' }); } return shuffle(d, r);
}
export function unoNew(r: Rng = rng): Uno {
  const deck = unoDeck(r); const hands: [Card[], Card[]] = [deck.splice(0, 7), deck.splice(0, 7)]; let top = deck.shift()!; while (top.c === 'w') { deck.push(top); top = deck.shift()!; }
  return { hands, deck, pile: [top], color: top.c, turn: 0, msg: '' };
}
export const unoTop = (u: Uno) => u.pile[u.pile.length - 1];
export const unoPlayable = (u: Uno, c: Card) => c.c === 'w' || c.c === u.color || c.v === unoTop(u).v;
function refill(u: Uno): Uno { if (u.deck.length > 3) return u; const keep = u.pile[u.pile.length - 1]; return { ...u, deck: [...u.deck, ...shuffle(u.pile.slice(0, -1))], pile: [keep] }; }
function drawN(u: Uno, p: 0 | 1, n: number): Uno { let x = u; const hands: [Card[], Card[]] = [x.hands[0].slice(), x.hands[1].slice()]; for (let i = 0; i < n; i++) { x = refill({ ...x, hands }); if (!x.deck.length) break; hands[p].push(x.deck[0]); x = { ...x, deck: x.deck.slice(1), hands }; } return { ...x, hands }; }
export const unoDraw = (u: Uno, p: 0 | 1): Uno => ({ ...drawN(u, p, 1), turn: p === 0 ? 1 : 0 });
/** Plays card index i; `color` is the chosen colour for wild cards. */
export function unoPlay(u: Uno, p: 0 | 1, i: number, color: CardC = 'r'): Uno {
  const hands: [Card[], Card[]] = [u.hands[0].slice(), u.hands[1].slice()]; const card = hands[p].splice(i, 1)[0]; const opp = p === 0 ? 1 : 0; let n: Uno = { ...u, hands, pile: [...u.pile, card], color: card.c === 'w' ? color : card.c, turn: opp };
  if (card.v === 's') n = { ...n, turn: p }; if (card.v === 'd') n = { ...drawN(n, opp, 2), turn: p }; if (card.v === 'f') n = { ...drawN(n, opp, 4), turn: p };
  return n;
}
export const unoWinner = (u: Uno): -1 | 0 | 1 => (!u.hands[0].length ? 0 : !u.hands[1].length ? 1 : -1);
export function unoBot(u: Uno, level: Level, r: Rng = rng): { i: number; color: CardC } | null {
  const h = u.hands[1]; const ok = h.map((c, i) => (unoPlayable(u, c) ? i : -1)).filter((i) => i >= 0); if (!ok.length) return null;
  const best = (cs: Card[]) => { const cnt: Record<string, number> = { r: 0, y: 0, g: 0, b: 0 }; cs.forEach((c) => { if (c.c !== 'w') cnt[c.c]++; }); return (Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0]) as CardC; };
  let i = ok[Math.floor(r() * ok.length)];
  if (level !== 'easy') { const nonWild = ok.filter((k) => h[k].c !== 'w'); const action = nonWild.filter((k) => 'sd'.includes(h[k].v)); i = action.length ? action[0] : nonWild.length ? nonWild.reduce((a, b) => (Number(h[b].v) > Number(h[a].v) ? b : a), nonWild[0]) : ok[0]; if (level === 'medium' && r() < 0.25) i = ok[Math.floor(r() * ok.length)]; }
  return { i, color: best(h.filter((_, k) => k !== i)) };
}

/* =========================== Klondike solitaire =========================== */
export interface KCard { s: 0 | 1 | 2 | 3; r: number; up: boolean } // suit 0 spade 1 heart 2 diamond 3 club, rank 1..13
export interface Klon { tab: KCard[][]; stock: KCard[]; waste: KCard[]; found: number[] } // found: top rank per suit
const red = (s: number) => s === 1 || s === 2;
export function klonNew(r: Rng = rng): Klon {
  const deck: KCard[] = []; for (let s = 0; s < 4; s++) for (let k = 1; k <= 13; k++) deck.push({ s: s as 0 | 1 | 2 | 3, r: k, up: false }); const d = shuffle(deck, r);
  const tab: KCard[][] = []; for (let c = 0; c < 7; c++) { const col = d.splice(0, c + 1); col[col.length - 1] = { ...col[col.length - 1], up: true }; tab.push(col); }
  return { tab, stock: d, waste: [], found: [0, 0, 0, 0] };
}
export const klonDraw = (k: Klon): Klon => k.stock.length ? { ...k, stock: k.stock.slice(1), waste: [...k.waste, { ...k.stock[0], up: true }] } : { ...k, stock: k.waste.slice().reverse().map((c) => ({ ...c, up: false })), waste: [] };
export type KSrc = { from: 'waste' } | { from: 'tab'; col: number; idx: number };
export type KDst = { to: 'tab'; col: number } | { to: 'found' };
export function klonCards(k: Klon, src: KSrc): KCard[] { return src.from === 'waste' ? (k.waste.length ? [k.waste[k.waste.length - 1]] : []) : k.tab[src.col].slice(src.idx); }
export function klonCanMove(k: Klon, src: KSrc, dst: KDst): boolean {
  const cards = klonCards(k, src); if (!cards.length || !cards[0].up) return false;
  if (dst.to === 'found') return cards.length === 1 && k.found[cards[0].s] === cards[0].r - 1;
  if (src.from === 'tab' && src.col === dst.col) return false; const target = k.tab[dst.col]; const top = target[target.length - 1];
  if (!top) return cards[0].r === 13; return top.up && top.r === cards[0].r + 1 && red(top.s) !== red(cards[0].s);
}
export function klonMove(k: Klon, src: KSrc, dst: KDst): Klon {
  if (!klonCanMove(k, src, dst)) return k; const cards = klonCards(k, src); const n: Klon = { tab: k.tab.map((c) => c.slice()), stock: k.stock, waste: k.waste.slice(), found: k.found.slice() };
  if (src.from === 'waste') n.waste.pop(); else { n.tab[src.col] = n.tab[src.col].slice(0, src.idx); const t = n.tab[src.col]; if (t.length && !t[t.length - 1].up) t[t.length - 1] = { ...t[t.length - 1], up: true }; }
  if (dst.to === 'found') n.found[cards[0].s]++; else n.tab[dst.col] = [...n.tab[dst.col], ...cards]; return n;
}
export const klonWon = (k: Klon) => k.found.every((f) => f === 13);
export function klonAuto(k: Klon): KSrc | null { // a card that can go to a foundation now
  if (k.waste.length && klonCanMove(k, { from: 'waste' }, { to: 'found' })) return { from: 'waste' };
  for (let c = 0; c < 7; c++) if (k.tab[c].length && klonCanMove(k, { from: 'tab', col: c, idx: k.tab[c].length - 1 }, { to: 'found' })) return { from: 'tab', col: c, idx: k.tab[c].length - 1 }; return null;
}
