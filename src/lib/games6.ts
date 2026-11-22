import { rng, shuffle, type Level, type Rng } from './games';

type Suit = 0 | 1 | 2 | 3;
export interface Cd { s: Suit; r: number; up?: boolean }
const redS = (s: number) => s === 1 || s === 2;
const deck52 = (): Cd[] => { const d: Cd[] = []; for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) d.push({ s: s as Suit, r }); return d; };

/* =========================== FreeCell =========================== */
export interface Free { tab: Cd[][]; cells: Array<Cd | null>; found: number[] }
export function fcNew(r: Rng = rng): Free { const d = shuffle(deck52(), r); const tab: Cd[][] = Array.from({ length: 8 }, () => []); d.forEach((c, i) => tab[i % 8].push(c)); return { tab, cells: [null, null, null, null], found: [0, 0, 0, 0] }; }
export type FSrc = { from: 'tab'; col: number; idx: number } | { from: 'cell'; i: number };
export type FDst = { to: 'tab'; col: number } | { to: 'cell'; i: number } | { to: 'found' };
export const fcMax = (f: Free, toEmptyCol: boolean) => (f.cells.filter((c) => !c).length + 1) * 2 ** (f.tab.filter((c) => !c.length).length - (toEmptyCol ? 1 : 0));
export function fcCards(f: Free, s: FSrc): Cd[] { return s.from === 'cell' ? (f.cells[s.i] ? [f.cells[s.i]!] : []) : f.tab[s.col].slice(s.idx); }
const seq = (cs: Cd[]) => cs.every((c, i) => i === 0 || (cs[i - 1].r === c.r + 1 && redS(cs[i - 1].s) !== redS(c.s)));
export function fcCanMove(f: Free, s: FSrc, d: FDst): boolean {
  const cs = fcCards(f, s); if (!cs.length || !seq(cs)) return false;
  if (d.to === 'found') return cs.length === 1 && f.found[cs[0].s] === cs[0].r - 1;
  if (d.to === 'cell') return cs.length === 1 && !f.cells[d.i] && s.from !== 'cell';
  if (s.from === 'tab' && s.col === d.col) return false; const tgt = f.tab[d.col]; const top = tgt[tgt.length - 1];
  if (cs.length > fcMax(f, !tgt.length)) return false; if (!top) return true; return top.r === cs[0].r + 1 && redS(top.s) !== redS(cs[0].s);
}
export function fcMove(f: Free, s: FSrc, d: FDst): Free {
  if (!fcCanMove(f, s, d)) return f; const cs = fcCards(f, s); const n: Free = { tab: f.tab.map((c) => c.slice()), cells: f.cells.slice(), found: f.found.slice() };
  if (s.from === 'cell') n.cells[s.i] = null; else n.tab[s.col] = n.tab[s.col].slice(0, s.idx);
  if (d.to === 'found') n.found[cs[0].s]++; else if (d.to === 'cell') n.cells[d.i] = cs[0]; else n.tab[d.col] = [...n.tab[d.col], ...cs]; return n;
}
export const fcWon = (f: Free) => f.found.every((x) => x === 13);
export function fcAuto(f: Free): FSrc | null { for (let i = 0; i < 4; i++) if (f.cells[i] && fcCanMove(f, { from: 'cell', i }, { to: 'found' })) return { from: 'cell', i }; for (let c = 0; c < 8; c++) if (f.tab[c].length && fcCanMove(f, { from: 'tab', col: c, idx: f.tab[c].length - 1 }, { to: 'found' })) return { from: 'tab', col: c, idx: f.tab[c].length - 1 }; return null; }

/* =========================== Spider =========================== */
export interface Spd { tab: Cd[][]; stock: Cd[]; done: number }
export function spNew(suits: 1 | 2 | 4, r: Rng = rng): Spd {
  const d: Cd[] = []; for (let k = 0; k < 8; k++) for (let rk = 1; rk <= 13; rk++) d.push({ s: (suits === 1 ? 0 : suits === 2 ? k % 2 : k % 4) as Suit, r: rk }); const s = shuffle(d, r);
  const tab: Cd[][] = Array.from({ length: 10 }, () => []); for (let i = 0; i < 54; i++) tab[i % 10].push({ ...s[i], up: false }); tab.forEach((c) => { c[c.length - 1].up = true; });
  return { tab, stock: s.slice(54), done: 0 };
}
export function spCanMove(x: Spd, col: number, idx: number, dst: number): boolean {
  const cs = x.tab[col].slice(idx); if (!cs.length || !cs[0].up || col === dst) return false; if (!cs.every((c, i) => c.up && (i === 0 || (cs[i - 1].r === c.r + 1 && cs[i - 1].s === c.s)))) return false;
  const t = x.tab[dst]; const top = t[t.length - 1]; return !top || top.r === cs[0].r + 1;
}
function clearRuns(x: Spd): Spd {
  let n = x; for (let c = 0; c < 10; c++) { const col = n.tab[c]; if (col.length >= 13) { const run = col.slice(-13); if (run.every((k, i) => k.up && k.r === 13 - i && k.s === run[0].s)) { const tab = n.tab.map((q) => q.slice()); tab[c] = col.slice(0, -13); const t = tab[c]; if (t.length && !t[t.length - 1].up) t[t.length - 1] = { ...t[t.length - 1], up: true }; n = { ...n, tab, done: n.done + 1 }; } } } return n;
}
export function spMove(x: Spd, col: number, idx: number, dst: number): Spd {
  if (!spCanMove(x, col, idx, dst)) return x; const tab = x.tab.map((q) => q.slice()); const cs = tab[col].slice(idx); tab[col] = tab[col].slice(0, idx); const t = tab[col]; if (t.length && !t[t.length - 1].up) t[t.length - 1] = { ...t[t.length - 1], up: true }; tab[dst] = [...tab[dst], ...cs];
  return clearRuns({ ...x, tab });
}
export const spDeal = (x: Spd): Spd => (x.stock.length < 10 || x.tab.some((c) => !c.length) ? x : clearRuns({ ...x, tab: x.tab.map((c, i) => [...c, { ...x.stock[i], up: true }]), stock: x.stock.slice(10) }));
export const spWon = (x: Spd) => x.done === 8;

/* =========================== Hearts =========================== */
export interface Hearts { hands: Cd[][]; trick: Array<{ p: number; c: Cd }>; lead: number; turn: number; broken: boolean; pts: number[]; taken: number[]; tricks: number }
export const hSort = (h: Cd[]) => h.slice().sort((a, b) => a.s - b.s || a.r - b.r);
export function hNew(r: Rng = rng): Hearts { const d = shuffle(deck52(), r); const hands = [0, 1, 2, 3].map((i) => hSort(d.slice(i * 13, i * 13 + 13))); const start = hands.findIndex((h) => h.some((c) => c.s === 3 && c.r === 2)); return { hands, trick: [], lead: start, turn: start, broken: false, pts: [0, 0, 0, 0], taken: [0, 0, 0, 0], tricks: 0 }; }
const val = (c: Cd) => (c.s === 1 ? 1 : c.s === 0 && c.r === 12 ? 13 : 0);
export function hLegal(h: Hearts, p: number): Cd[] {
  const hand = h.hands[p]; if (!h.trick.length) { if (h.tricks === 0) return hand.filter((c) => c.s === 3 && c.r === 2); const nh = hand.filter((c) => c.s !== 1); return h.broken || !nh.length ? hand : nh; }
  const ls = h.trick[0].c.s; const follow = hand.filter((c) => c.s === ls); if (follow.length) return follow;
  if (h.tricks === 0) { const safe = hand.filter((c) => val(c) === 0); return safe.length ? safe : hand; } return hand;
}
export function hPlay(h: Hearts, p: number, c: Cd): Hearts {
  const hands = h.hands.map((x, i) => (i === p ? x.filter((k) => !(k.s === c.s && k.r === c.r)) : x)); let n: Hearts = { ...h, hands, trick: [...h.trick, { p, c }], broken: h.broken || c.s === 1, turn: (p + 1) % 4 };
  if (n.trick.length === 4) { const ls = n.trick[0].c.s; const win = n.trick.filter((t) => t.c.s === ls).reduce((a, b) => (b.c.r > a.c.r ? b : a)); const pts = n.trick.reduce((a, t) => a + val(t.c), 0); const taken = n.taken.slice(); taken[win.p] += pts; n = { ...n, trick: [], lead: win.p, turn: win.p, taken, tricks: n.tricks + 1 }; }
  return n;
}
export const hOver = (h: Hearts) => h.tricks === 13;
/** Hand scores; shooting the moon (all 26 by one player) gives everyone else 26. */
export function hScores(h: Hearts): number[] { const m = h.taken.indexOf(26); return m >= 0 ? h.taken.map((_, i) => (i === m ? 0 : 26)) : h.taken.slice(); }
export function hBot(h: Hearts, p: number, level: Level, r: Rng = rng): Cd {
  const legal = hLegal(h, p); if (level === 'easy') return legal[Math.floor(r() * legal.length)];
  const hand = h.hands[p]; const ls = h.trick.length ? h.trick[0].c.s : -1; const cur = h.trick.filter((t) => t.c.s === ls).reduce<{ r: number } | null>((a, t) => (!a || t.c.r > a.r ? t.c : a), null);
  if (h.trick.length && legal[0].s === ls) { // following suit: stay under the winner if possible, otherwise take the trick with the highest card only when it is safe (last to play)
    const under = legal.filter((c) => cur && c.r < cur.r); if (under.length) return under.reduce((a, b) => (b.r > a.r ? b : a)); const last = h.trick.length === 3; const pointsIn = h.trick.reduce((a, t) => a + val(t.c), 0);
    if (last && pointsIn === 0) return legal.reduce((a, b) => (b.r > a.r ? b : a)); return legal.reduce((a, b) => (b.r < a.r ? b : a));
  }
  if (h.trick.length) { // void in the lead suit: dump points
    const q = legal.find((c) => c.s === 0 && c.r === 12); if (q) return q; const hs = legal.filter((c) => c.s === 1); if (hs.length) return hs.reduce((a, b) => (b.r > a.r ? b : a)); return legal.reduce((a, b) => (b.r > a.r ? b : a));
  }
  const safe = legal.filter((c) => val(c) === 0); const pool = safe.length ? safe : legal; void hand; return level === 'hard' ? pool.reduce((a, b) => (b.r < a.r ? b : a)) : pool[Math.floor(r() * pool.length)];
}

/* =========================== Ludo (2 players, 4 tokens each) =========================== */
export const LUDO_SAFE = [0, 8, 13, 21, 26, 34, 39, 47]; export const LUDO_START = [0, 26];
/** Token progress: -1 in the yard, 0..50 on the ring (relative to the player's start), 51..56 home column, 57 finished. */
export interface Ludo { tok: number[][]; turn: 0 | 1; die: number; sixes: number }
export const ludoNew = (): Ludo => ({ tok: [[-1, -1, -1, -1], [-1, -1, -1, -1]], turn: 0, die: 0, sixes: 0 });
export const ludoAbs = (p: number, pos: number) => (LUDO_START[p] + pos) % 52;
export function ludoMovable(l: Ludo, die: number): number[] { const out: number[] = []; l.tok[l.turn].forEach((pos, i) => { if (pos === -1) { if (die === 6) out.push(i); } else if (pos + die <= 57) out.push(i); }); return out; }
export function ludoMove(l: Ludo, i: number, die: number): Ludo {
  const p = l.turn; const tok = l.tok.map((x) => x.slice()); const pos = tok[p][i]; const np = pos === -1 ? 0 : pos + die; tok[p][i] = np;
  if (np <= 50) { const a = ludoAbs(p, np); if (!LUDO_SAFE.includes(a)) tok[1 - p] = tok[1 - p].map((q) => (q >= 0 && q <= 50 && ludoAbs(1 - p, q) === a ? -1 : q)); }
  const again = die === 6 || np === 57; return { tok, turn: again ? p : ((1 - p) as 0 | 1), die: 0, sixes: die === 6 ? l.sixes + 1 : 0 };
}
export const ludoPass = (l: Ludo): Ludo => ({ ...l, turn: (1 - l.turn) as 0 | 1, die: 0, sixes: 0 });
export const ludoWinner = (l: Ludo): -1 | 0 | 1 => (l.tok[0].every((x) => x === 57) ? 0 : l.tok[1].every((x) => x === 57) ? 1 : -1);
export function ludoBot(l: Ludo, die: number, level: Level, r: Rng = rng): number {
  const mv = ludoMovable(l, die); if (level === 'easy') return mv[Math.floor(r() * mv.length)]; const p = l.turn;
  const score = (i: number) => { const pos = l.tok[p][i]; const np = pos === -1 ? 0 : pos + die; let s = np * 0.1; if (pos === -1) s += 6; if (np === 57) s += 10; if (np >= 51) s += 3; if (np <= 50) { const a = ludoAbs(p, np); if (!LUDO_SAFE.includes(a) && l.tok[1 - p].some((q) => q >= 0 && q <= 50 && ludoAbs(1 - p, q) === a)) s += 9; if (level === 'hard') { const threat = l.tok[1 - p].some((q) => q >= 0 && q <= 50 && ((a - ludoAbs(1 - p, q) + 52) % 52) >= 1 && ((a - ludoAbs(1 - p, q) + 52) % 52) <= 6); if (threat && !LUDO_SAFE.includes(a)) s -= 4; if (LUDO_SAFE.includes(a)) s += 2; } } return s + r() * (level === 'medium' ? 3 : 0.01); };
  return mv.reduce((a, b) => (score(b) > score(a) ? b : a), mv[0]);
}

/* =========================== Archery =========================== */
export const archeryScore = (x: number, y: number) => { const r = Math.hypot(x, y); return r > 1 ? 0 : 10 - Math.floor(r * 10); };
export const archeryWind = (r: Rng = rng) => ({ x: (r() - 0.5) * 0.5, y: (r() - 0.5) * 0.2 });
