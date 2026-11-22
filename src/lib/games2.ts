import { rng, shuffle, plain, type Rng } from './games';

/* ---------- Sudoku ---------- */
export type Sudoku = number[]; // 81 cells, 0 = empty
const ok = (g: number[], i: number, v: number) => {
  const r = Math.floor(i / 9), c = i % 9;
  for (let k = 0; k < 9; k++) if (g[r * 9 + k] === v || g[k * 9 + c] === v) return false;
  const br = r - (r % 3), bc = c - (c % 3);
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) if (g[(br + y) * 9 + bc + x] === v) return false;
  return true;
};
/** Counts solutions (stops at `limit`). Picks the cell with fewest candidates. */
export function countSolutions(g: number[], limit = 2): number {
  let best = -1, cand: number[] = [];
  for (let i = 0; i < 81; i++) if (!g[i]) { const c = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => ok(g, i, v)); if (best < 0 || c.length < cand.length) { best = i; cand = c; if (c.length <= 1) break; } }
  if (best < 0) return 1; let n = 0;
  for (const v of cand) { g[best] = v; n += countSolutions(g, limit - n); g[best] = 0; if (n >= limit) break; }
  return n;
}
function fill(g: number[], r: Rng): boolean {
  const i = g.indexOf(0); if (i < 0) return true;
  for (const v of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], r)) if (ok(g, i, v)) { g[i] = v; if (fill(g, r)) return true; g[i] = 0; }
  return false;
}
export function sudokuPuzzle(blanks: number, r: Rng = rng): { puzzle: Sudoku; solution: Sudoku } {
  const sol = Array(81).fill(0); fill(sol, r); const p = sol.slice(); let removed = 0;
  for (const i of shuffle([...Array(81).keys()], r)) { if (removed >= blanks) break; const v = p[i]; p[i] = 0; if (countSolutions(p.slice()) === 1) removed++; else p[i] = v; }
  return { puzzle: p, solution: sol };
}
export const sudokuConflicts = (g: number[]) => { const bad = new Set<number>(); g.forEach((v, i) => { if (!v) return; const t = g.slice(); t[i] = 0; if (!ok(t, i, v)) bad.add(i); }); return bad; };

/* ---------- Connect four ---------- */
export type C4 = (0 | 1 | 2)[]; // 6 rows x 7 cols, row 0 = top
export const C4W = 7, C4H = 6;
export const c4New = (): C4 => Array(42).fill(0);
export const c4Drop = (b: C4, col: number, p: 1 | 2): C4 | null => { for (let r = C4H - 1; r >= 0; r--) if (!b[r * C4W + col]) { const n = b.slice() as C4; n[r * C4W + col] = p; return n; } return null; };
export function c4Winner(b: C4): 0 | 1 | 2 | 3 { // 3 = draw
  const at = (r: number, c: number) => (r >= 0 && r < C4H && c >= 0 && c < C4W ? b[r * C4W + c] : -1);
  for (let r = 0; r < C4H; r++) for (let c = 0; c < C4W; c++) { const v = b[r * C4W + c]; if (!v) continue; for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) if ([1, 2, 3].every((k) => at(r + dr * k, c + dc * k) === v)) return v; }
  return b.every(Boolean) ? 3 : 0;
}
const c4Score = (b: C4, me: 1 | 2) => {
  let s = 0; const opp = me === 1 ? 2 : 1;
  for (let r = 0; r < C4H; r++) if (b[r * C4W + 3] === me) s += 3;
  const win = (cells: number[]) => { const m = cells.filter((x) => x === me).length, o = cells.filter((x) => x === opp).length, e = cells.filter((x) => !x).length; if (m === 3 && e === 1) s += 5; else if (m === 2 && e === 2) s += 2; if (o === 3 && e === 1) s -= 4; };
  for (let r = 0; r < C4H; r++) for (let c = 0; c < C4W; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const cells: number[] = []; for (let k = 0; k < 4; k++) { const rr = r + dr * k, cc = c + dc * k; if (rr < 0 || rr >= C4H || cc < 0 || cc >= C4W) break; cells.push(b[rr * C4W + cc]); } if (cells.length === 4) win(cells); }
  return s;
};
function c4Search(b: C4, depth: number, a: number, beta: number, turn: 1 | 2, me: 1 | 2): number {
  const w = c4Winner(b); if (w === me) return 1000 + depth; if (w === 3) return 0; if (w) return -1000 - depth; if (!depth) return c4Score(b, me);
  const next = turn === 1 ? 2 : 1; const order = [3, 2, 4, 1, 5, 0, 6];
  if (turn === me) { let v = -1e9; for (const c of order) { const n = c4Drop(b, c, turn); if (!n) continue; v = Math.max(v, c4Search(n, depth - 1, a, beta, next, me)); a = Math.max(a, v); if (a >= beta) break; } return v; }
  let v = 1e9; for (const c of order) { const n = c4Drop(b, c, turn); if (!n) continue; v = Math.min(v, c4Search(n, depth - 1, a, beta, next, me)); beta = Math.min(beta, v); if (a >= beta) break; } return v;
}
export function c4Best(b: C4, me: 1 | 2, depth = 5): number {
  let best = -1e9, mv = 3; for (const c of [3, 2, 4, 1, 5, 0, 6]) { const n = c4Drop(b, c, me); if (!n) continue; const s = c4Search(n, depth - 1, -1e9, 1e9, me === 1 ? 2 : 1, me); if (s > best) { best = s; mv = c; } } return mv;
}

/* ---------- Reversi ---------- */
export type Rv = (0 | 1 | 2)[]; // 8x8, 1 = black (moves first), 2 = white
export const rvNew = (): Rv => { const b = Array(64).fill(0) as Rv; b[27] = 2; b[36] = 2; b[28] = 1; b[35] = 1; return b; };
const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
export function rvFlips(b: Rv, i: number, p: 1 | 2): number[] {
  if (b[i]) return []; const o = p === 1 ? 2 : 1; const y = Math.floor(i / 8), x = i % 8; const out: number[] = [];
  for (const [dy, dx] of DIRS) { const line: number[] = []; let ny = y + dy, nx = x + dx; while (ny >= 0 && ny < 8 && nx >= 0 && nx < 8 && b[ny * 8 + nx] === o) { line.push(ny * 8 + nx); ny += dy; nx += dx; } if (line.length && ny >= 0 && ny < 8 && nx >= 0 && nx < 8 && b[ny * 8 + nx] === p) out.push(...line); }
  return out;
}
export const rvMoves = (b: Rv, p: 1 | 2) => b.map((_, i) => i).filter((i) => rvFlips(b, i, p).length > 0);
export const rvPlay = (b: Rv, i: number, p: 1 | 2): Rv => { const f = rvFlips(b, i, p); const n = b.slice() as Rv; n[i] = p; f.forEach((k) => { n[k] = p; }); return n; };
export const rvCount = (b: Rv) => ({ black: b.filter((v) => v === 1).length, white: b.filter((v) => v === 2).length });
const RW = [100, -20, 10, 5, 5, 10, -20, 100, -20, -50, -2, -2, -2, -2, -50, -20, 10, -2, -1, -1, -1, -1, -2, 10, 5, -2, -1, -1, -1, -1, -2, 5, 5, -2, -1, -1, -1, -1, -2, 5, 10, -2, -1, -1, -1, -1, -2, 10, -20, -50, -2, -2, -2, -2, -50, -20, 100, -20, 10, 5, 5, 10, -20, 100];
export function rvBest(b: Rv, p: 1 | 2): number {
  let best = -1e9, mv = -1; for (const i of rvMoves(b, p)) { const f = rvFlips(b, i, p).length; const s = RW[i] * 2 + f; if (s > best) { best = s; mv = i; } } return mv;
}

/* ---------- Sliding puzzle (8-puzzle) ---------- */
export const slideSolved = (b: number[]) => b.every((v, i) => v === (i + 1) % 9);
export const slideMoves = (b: number[]) => { const z = b.indexOf(0), y = Math.floor(z / 3), x = z % 3; const m: number[] = []; if (y > 0) m.push(z - 3); if (y < 2) m.push(z + 3); if (x > 0) m.push(z - 1); if (x < 2) m.push(z + 1); return m; };
export const slideMove = (b: number[], i: number) => { if (!slideMoves(b).includes(i)) return b; const n = b.slice(); const z = n.indexOf(0); [n[z], n[i]] = [n[i], n[z]]; return n; };
export function slideShuffle(r: Rng = rng, steps = 60): number[] { let b = [1, 2, 3, 4, 5, 6, 7, 8, 0]; let last = -1; for (let k = 0; k < steps; k++) { const m = slideMoves(b).filter((i) => i !== last); const z = b.indexOf(0); const pick = m[Math.floor(r() * m.length)]; last = z; b = slideMove(b, pick); } return slideSolved(b) ? slideShuffle(r, steps) : b; }

/* ---------- Snake ---------- */
export interface Snake { snake: Array<[number, number]>; dir: [number, number]; food: [number, number]; alive: boolean; score: number; n: number }
export function snakeNew(n = 14, r: Rng = rng): Snake { const s: Snake = { snake: [[Math.floor(n / 2), 3], [Math.floor(n / 2), 2], [Math.floor(n / 2), 1]], dir: [0, 1], food: [0, 0], alive: true, score: 0, n }; s.food = snakeFood(s, r); return s; }
function snakeFood(s: Snake, r: Rng): [number, number] { const free: Array<[number, number]> = []; for (let y = 0; y < s.n; y++) for (let x = 0; x < s.n; x++) if (!s.snake.some(([a, b]) => a === y && b === x)) free.push([y, x]); return free[Math.floor(r() * free.length)] ?? [0, 0]; }
export const snakeTurn = (s: Snake, d: [number, number]): Snake => (s.snake.length > 1 && s.snake[0][0] + d[0] === s.snake[1][0] && s.snake[0][1] + d[1] === s.snake[1][1] ? s : { ...s, dir: d });
export function snakeStep(s: Snake, r: Rng = rng): Snake {
  if (!s.alive) return s; const [y, x] = [s.snake[0][0] + s.dir[0], s.snake[0][1] + s.dir[1]];
  if (y < 0 || x < 0 || y >= s.n || x >= s.n) return { ...s, alive: false };
  const eat = y === s.food[0] && x === s.food[1]; const body = eat ? s.snake : s.snake.slice(0, -1);
  if (body.some(([a, b]) => a === y && b === x)) return { ...s, alive: false };
  const n: Snake = { ...s, snake: [[y, x], ...body], score: s.score + (eat ? 1 : 0) }; if (eat) n.food = snakeFood(n, r); return n;
}

/* ---------- Word guess (5 letters) ---------- */
export const WORDS5: Record<string, string[]> = {
  en: ['WATER', 'FLAME', 'TRAIL', 'CABIN', 'STONE', 'FIELD', 'RIVER', 'STORM', 'SHORE', 'CLOUD', 'FROST', 'SLEEP', 'SMOKE', 'TORCH', 'PLANT', 'BEACH', 'RANGE', 'SHADE', 'CAMEL', 'FERNS'],
  pt: ['PEDRA', 'NUVEM', 'TERRA', 'CHUVA', 'VENTO', 'LENHA', 'BARCO', 'CAMPO', 'LAGOA', 'MORRO', 'TOCHA', 'CORDA', 'PRAIA', 'FOGAO', 'NEVOA', 'ONDAS', 'PLANO', 'ROCHA', 'FAROL', 'SERRA'],
};
export type Mark = 'hit' | 'near' | 'miss';
export function wordMarks(secret: string, guess: string): Mark[] {
  const s = plain(secret).split(''), g = plain(guess).split(''); const out: Mark[] = g.map(() => 'miss'); const left: Record<string, number> = {};
  g.forEach((c, i) => { if (c === s[i]) out[i] = 'hit'; else left[s[i]] = (left[s[i]] ?? 0) + 1; });
  g.forEach((c, i) => { if (out[i] === 'miss' && left[c] > 0) { out[i] = 'near'; left[c]--; } });
  return out;
}

/* ---------- Colour sort (water sort) ---------- */
export type Tubes = number[][]; // bottom -> top
export function sortNew(colors = 5, cap = 4, r: Rng = rng): Tubes {
  const units = shuffle(Array.from({ length: colors * cap }, (_, i) => i % colors), r); const t: Tubes = Array.from({ length: colors + 2 }, () => []);
  units.forEach((u, i) => t[Math.floor(i / cap)].push(u)); return t;
}
export function sortPour(t: Tubes, a: number, b: number, cap = 4): Tubes | null {
  if (a === b || !t[a].length || t[b].length >= cap) return null; const c = t[a][t[a].length - 1]; if (t[b].length && t[b][t[b].length - 1] !== c) return null;
  const n = t.map((x) => x.slice()); while (n[a].length && n[a][n[a].length - 1] === c && n[b].length < cap) n[b].push(n[a].pop()!); return n;
}
export const sortSolved = (t: Tubes, cap = 4) => t.every((x) => !x.length || (x.length === cap && x.every((v) => v === x[0])));

/* ---------- Mancala (Kalah) ---------- */
export type Kalah = number[]; // 0-5 player0 pits, 6 store0, 7-12 player1 pits, 13 store1
export const kNew = (): Kalah => [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0];
export function kMove(b: Kalah, pit: number, p: 0 | 1): { board: Kalah; again: boolean; over: boolean } {
  const n = b.slice(); let s = n[pit]; n[pit] = 0; let i = pit; const skip = p === 0 ? 13 : 6;
  while (s > 0) { i = (i + 1) % 14; if (i === skip) continue; n[i]++; s--; }
  const mine = p === 0 ? i >= 0 && i <= 5 : i >= 7 && i <= 12; const store = p === 0 ? 6 : 13;
  if (mine && n[i] === 1 && n[12 - i] > 0) { n[store] += n[12 - i] + 1; n[i] = 0; n[12 - i] = 0; }
  const side0 = n.slice(0, 6).every((x) => !x), side1 = n.slice(7, 13).every((x) => !x); const over = side0 || side1;
  if (over) { for (let k = 0; k < 6; k++) { n[6] += n[k]; n[k] = 0; n[13] += n[7 + k]; n[7 + k] = 0; } }
  return { board: n, again: !over && i === store, over };
}
export const kPits = (b: Kalah, p: 0 | 1) => (p === 0 ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12]).filter((i) => b[i] > 0);
function kSearch(b: Kalah, turn: 0 | 1, depth: number, a: number, beta: number, me: 0 | 1): number {
  const diff = me === 0 ? b[6] - b[13] : b[13] - b[6]; const pits = kPits(b, turn); if (!depth || !pits.length) return diff;
  if (turn === me) { let v = -1e9; for (const p of pits) { const r = kMove(b, p, turn); v = Math.max(v, r.over ? (me === 0 ? r.board[6] - r.board[13] : r.board[13] - r.board[6]) : kSearch(r.board, r.again ? turn : ((1 - turn) as 0 | 1), depth - 1, a, beta, me)); a = Math.max(a, v); if (a >= beta) break; } return v; }
  let v = 1e9; for (const p of pits) { const r = kMove(b, p, turn); v = Math.min(v, r.over ? (me === 0 ? r.board[6] - r.board[13] : r.board[13] - r.board[6]) : kSearch(r.board, r.again ? turn : ((1 - turn) as 0 | 1), depth - 1, a, beta, me)); beta = Math.min(beta, v); if (a >= beta) break; } return v;
}
export function kBest(b: Kalah, me: 0 | 1, depth = 6): number {
  let best = -1e9, mv = kPits(b, me)[0]; for (const p of kPits(b, me)) { const r = kMove(b, p, me); const s = r.over ? (me === 0 ? r.board[6] - r.board[13] : r.board[13] - r.board[6]) : kSearch(r.board, r.again ? me : ((1 - me) as 0 | 1), depth - 1, -1e9, 1e9, me); if (s > best) { best = s; mv = p; } } return mv;
}

/* ---------- Bot levels ---------- */
import type { Level } from './games';
export function c4Bot(b: C4, me: 1 | 2, level: Level, r: Rng = rng): number {
  const cols = [0, 1, 2, 3, 4, 5, 6].filter((c) => c4Drop(b, c, me));
  if (level === 'easy') return cols[Math.floor(r() * cols.length)];
  if (level === 'medium') { // takes a win, blocks a loss, otherwise leans on a shallow search and some randomness
    const opp = me === 1 ? 2 : 1;
    for (const c of cols) if (c4Winner(c4Drop(b, c, me)!) === me) return c;
    for (const c of cols) { const n = c4Drop(b, c, opp); if (n && c4Winner(n) === opp) return c; }
    return r() < 0.4 ? cols[Math.floor(r() * cols.length)] : c4Best(b, me, 2);
  }
  return c4Best(b, me, 5);
}
export function rvBot(b: Rv, me: 1 | 2, level: Level, r: Rng = rng): number {
  const mv = rvMoves(b, me); if (!mv.length) return -1;
  if (level === 'easy') return mv[Math.floor(r() * mv.length)];
  if (level === 'medium') return mv.reduce((a, i) => (rvFlips(b, i, me).length > rvFlips(b, a, me).length ? i : a), mv[0]);
  return rvBest(b, me);
}
export function kBot(b: Kalah, me: 0 | 1, level: Level, r: Rng = rng): number {
  const pits = kPits(b, me); if (level === 'easy') return pits[Math.floor(r() * pits.length)];
  if (level === 'medium') return r() < 0.3 ? pits[Math.floor(r() * pits.length)] : kBest(b, me, 2);
  return kBest(b, me, 6);
}
