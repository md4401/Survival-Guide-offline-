import { rng, shuffle, type Level, type Rng } from './games';

/* =========================== Checkers (8x8, forced captures, flying-free kings) =========================== */
export interface Ck { b: number[]; turn: 1 | 2; quiet: number } // b: 0 empty, 1/2 men, 3/4 kings (3 = player 1 king)
export interface CkMove { path: number[]; caps: number[] }
export const ckNew = (): Ck => { const b = Array(64).fill(0); for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 1) { if (r < 3) b[r * 8 + c] = 2; else if (r > 4) b[r * 8 + c] = 1; } return { b, turn: 1, quiet: 0 }; };
const owner = (v: number) => (v === 1 || v === 3 ? 1 : v === 2 || v === 4 ? 2 : 0);
const isKing = (v: number) => v === 3 || v === 4;
export function ckMoves(s: Ck): CkMove[] {
  const caps: CkMove[] = [], steps: CkMove[] = [];
  const dirs = (v: number) => (isKing(v) ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : owner(v) === 1 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]]);
  const jump = (b: number[], from: number, piece: number, path: number[], taken: number[]) => {
    let any = false; const r = Math.floor(from / 8), c = from % 8;
    for (const [dr, dc] of dirs(piece)) {
      const mr = r + dr, mc = c + dc, lr = r + 2 * dr, lc = c + 2 * dc; if (lr < 0 || lr > 7 || lc < 0 || lc > 7) continue;
      const mid = mr * 8 + mc, land = lr * 8 + lc; if (owner(b[mid]) && owner(b[mid]) !== s.turn && !b[land] && !taken.includes(mid)) {
        any = true; const crown = !isKing(piece) && ((s.turn === 1 && lr === 0) || (s.turn === 2 && lr === 7));
        if (crown) caps.push({ path: [...path, land], caps: [...taken, mid] }); else jump(b, land, piece, [...path, land], [...taken, mid]);
      }
    }
    if (!any && taken.length) caps.push({ path, caps: taken });
  };
  for (let i = 0; i < 64; i++) {
    const v = s.b[i]; if (owner(v) !== s.turn) continue; const r = Math.floor(i / 8), c = i % 8;
    const b2 = s.b.slice(); b2[i] = 0; jump(b2, i, v, [i], []);
    for (const [dr, dc] of dirs(v)) { const nr = r + dr, nc = c + dc; if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && !s.b[nr * 8 + nc]) steps.push({ path: [i, nr * 8 + nc], caps: [] }); }
  }
  return caps.length ? caps : steps;
}
export function ckApply(s: Ck, m: CkMove): Ck {
  const b = s.b.slice(); const from = m.path[0], to = m.path[m.path.length - 1]; let v = b[from]; b[from] = 0; m.caps.forEach((i) => { b[i] = 0; });
  const lr = Math.floor(to / 8); if (!isKing(v) && ((s.turn === 1 && lr === 0) || (s.turn === 2 && lr === 7))) v = s.turn === 1 ? 3 : 4; b[to] = v;
  return { b, turn: s.turn === 1 ? 2 : 1, quiet: m.caps.length || !isKing(s.b[from]) ? 0 : s.quiet + 1 };
}
/** 0 = playing, 1/2 = winner, 3 = draw. */
export const ckResult = (s: Ck): 0 | 1 | 2 | 3 => (s.quiet >= 40 ? 3 : ckMoves(s).length ? 0 : s.turn === 1 ? 2 : 1);
const ckEval = (s: Ck, me: 1 | 2) => { let v = 0; s.b.forEach((x, i) => { if (!x) return; const o = owner(x); const adv = o === 1 ? 7 - Math.floor(i / 8) : Math.floor(i / 8); const val = isKing(x) ? 5 : 2 + adv * 0.1; v += o === me ? val : -val; }); return v; };
function ckSearch(s: Ck, d: number, a: number, beta: number, me: 1 | 2): number {
  const r = ckResult(s); if (r === me) return 1000 + d; if (r === 3) return 0; if (r) return -1000 - d; if (!d) return ckEval(s, me);
  const mv = ckMoves(s);
  if (s.turn === me) { let v = -1e9; for (const m of mv) { v = Math.max(v, ckSearch(ckApply(s, m), d - 1, a, beta, me)); a = Math.max(a, v); if (a >= beta) break; } return v; }
  let v = 1e9; for (const m of mv) { v = Math.min(v, ckSearch(ckApply(s, m), d - 1, a, beta, me)); beta = Math.min(beta, v); if (a >= beta) break; } return v;
}
export function ckBot(s: Ck, level: Level, r: Rng = rng): number {
  const mv = ckMoves(s); if (level === 'easy') return Math.floor(r() * mv.length);
  const depth = level === 'medium' ? 2 : 6; let best = -1e9, idx = 0;
  mv.forEach((m, i) => { const sc = ckSearch(ckApply(s, m), depth - 1, -1e9, 1e9, s.turn) + (level === 'medium' ? r() * 1.5 : r() * 0.01); if (sc > best) { best = sc; idx = i; } });
  return idx;
}

/* =========================== Chess (simplified: no castling, no en passant, promotion to queen) =========================== */
export interface Chess { b: string[]; turn: 1 | 2; ply: number } // 64 cells, row 0 = rank 8; white = uppercase = player 1
export interface ChMove { from: number; to: number }
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
export const chNew = (): Chess => ({ b: START.replace(/\d/g, (d) => '.'.repeat(+d)).split('/').join('').split(''), turn: 1, ply: 0 });
const white = (p: string) => p !== '.' && p === p.toUpperCase();
const side = (p: string): 0 | 1 | 2 => (p === '.' ? 0 : white(p) ? 1 : 2);
function pseudo(s: Chess, turn: 1 | 2): ChMove[] {
  const out: ChMove[] = []; const b = s.b;
  const add = (f: number, r: number, c: number, cap: boolean | null) => { if (r < 0 || r > 7 || c < 0 || c > 7) return false; const t = b[r * 8 + c]; if (side(t) === turn) return false; if (cap === true && !t.trim().replace('.', '')) return false; if (cap === false && t !== '.') return false; out.push({ from: f, to: r * 8 + c }); return t === '.'; };
  for (let i = 0; i < 64; i++) {
    const p = b[i]; if (side(p) !== turn) continue; const r = Math.floor(i / 8), c = i % 8; const k = p.toLowerCase();
    if (k === 'p') { const d = turn === 1 ? -1 : 1; const start = turn === 1 ? 6 : 1; if (b[(r + d) * 8 + c] === '.' && r + d >= 0 && r + d < 8) { add(i, r + d, c, false); if (r === start && b[(r + 2 * d) * 8 + c] === '.') add(i, r + 2 * d, c, false); } for (const dc of [-1, 1]) if (c + dc >= 0 && c + dc < 8 && r + d >= 0 && r + d < 8 && side(b[(r + d) * 8 + c + dc]) === (turn === 1 ? 2 : 1)) add(i, r + d, c + dc, true); }
    else if (k === 'n') { for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) add(i, r + dr, c + dc, null); }
    else if (k === 'k') { for (const dr of [-1, 0, 1]) for (const dc of [-1, 0, 1]) { if (dr || dc) add(i, r + dr, c + dc, null); } }
    else { const dirs = k === 'b' ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : k === 'r' ? [[-1, 0], [1, 0], [0, -1], [0, 1]] : [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]]; for (const [dr, dc] of dirs) for (let n = 1; n < 8; n++) if (!add(i, r + dr * n, c + dc * n, null)) break; }
  }
  return out;
}
export function chApplyRaw(s: Chess, m: ChMove): Chess { const b = s.b.slice(); let p = b[m.from]; b[m.from] = '.'; const row = Math.floor(m.to / 8); if (p === 'P' && row === 0) p = 'Q'; if (p === 'p' && row === 7) p = 'q'; b[m.to] = p; return { b, turn: s.turn === 1 ? 2 : 1, ply: s.ply + 1 }; }
export function chInCheck(s: Chess, turn: 1 | 2): boolean { const k = turn === 1 ? 'K' : 'k'; const ki = s.b.indexOf(k); if (ki < 0) return true; return pseudo(s, turn === 1 ? 2 : 1).some((m) => m.to === ki); }
export function chMoves(s: Chess): ChMove[] { return pseudo(s, s.turn).filter((m) => !chInCheck(chApplyRaw(s, m), s.turn)); }
/** 0 playing, 1/2 winner by checkmate, 3 draw (stalemate or long game). */
export function chResult(s: Chess): 0 | 1 | 2 | 3 { if (s.ply >= 300) return 3; if (chMoves(s).length) return 0; return chInCheck(s, s.turn) ? (s.turn === 1 ? 2 : 1) : 3; }
const PV: Record<string, number> = { p: 1, n: 3, b: 3.2, r: 5, q: 9, k: 0 };
function chEval(s: Chess, me: 1 | 2) { let v = 0; s.b.forEach((p, i) => { if (p === '.') return; const o = side(p); const r = Math.floor(i / 8), c = i % 8; const centre = 0.08 * (3.5 - Math.abs(c - 3.5) + 3.5 - Math.abs(r - 3.5)); const adv = p.toLowerCase() === 'p' ? 0.05 * (o === 1 ? 6 - r : r - 1) : 0; const x = PV[p.toLowerCase()] + centre + adv; v += o === me ? x : -x; }); return v; }
function chSearch(s: Chess, d: number, a: number, beta: number, me: 1 | 2): number {
  const mv = chMoves(s); if (!mv.length) { const r = chResult(s); return r === me ? 500 + d : r === 3 ? 0 : -500 - d; } if (!d) return chEval(s, me);
  if (s.turn === me) { let v = -1e9; for (const m of mv) { v = Math.max(v, chSearch(chApplyRaw(s, m), d - 1, a, beta, me)); a = Math.max(a, v); if (a >= beta) break; } return v; }
  let v = 1e9; for (const m of mv) { v = Math.min(v, chSearch(chApplyRaw(s, m), d - 1, a, beta, me)); beta = Math.min(beta, v); if (a >= beta) break; } return v;
}
export function chBot(s: Chess, level: Level, r: Rng = rng): number {
  const mv = chMoves(s); if (level === 'easy') { // captures a bit more often than random
    const caps = mv.map((m, i) => (s.b[m.to] !== '.' ? i : -1)).filter((i) => i >= 0); return caps.length && r() < 0.5 ? caps[Math.floor(r() * caps.length)] : Math.floor(r() * mv.length); }
  const depth = level === 'medium' ? 2 : 3; let best = -1e9, idx = 0;
  mv.forEach((m, i) => { const sc = chSearch(chApplyRaw(s, m), depth - 1, -1e9, 1e9, s.turn) + r() * (level === 'medium' ? 0.6 : 0.02); if (sc > best) { best = sc; idx = i; } });
  return idx;
}

/* =========================== Dots and boxes (4x4 boxes) =========================== */
export interface Dots { e: number[]; boxes: number[]; turn: 1 | 2 } // e: 0 free, 1/2 owner of the edge; 40 edges, 16 boxes
const BW = 4;
export const dotsNew = (): Dots => ({ e: Array(40).fill(0), boxes: Array(16).fill(0), turn: 1 });
/** Edge ids: 0..19 horizontal (row*4+col), 20..39 vertical (20+row*5+col). */
const boxEdges = (b: number) => { const r = Math.floor(b / BW), c = b % BW; return [r * 4 + c, (r + 1) * 4 + c, 20 + r * 5 + c, 20 + r * 5 + c + 1]; };
export const dotsFree = (s: Dots) => s.e.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
export function dotsPlay(s: Dots, edge: number): Dots {
  if (s.e[edge]) return s; const e = s.e.slice(); e[edge] = s.turn; const boxes = s.boxes.slice(); let got = 0;
  for (let b = 0; b < 16; b++) if (!boxes[b] && boxEdges(b).every((x) => e[x])) { boxes[b] = s.turn; got++; }
  return { e, boxes, turn: got ? s.turn : s.turn === 1 ? 2 : 1 };
}
export const dotsScore = (s: Dots) => ({ a: s.boxes.filter((x) => x === 1).length, b: s.boxes.filter((x) => x === 2).length });
export const dotsOver = (s: Dots) => s.boxes.every(Boolean);
const sides = (s: Dots, b: number) => boxEdges(b).filter((x) => s.e[x]).length;
export function dotsBot(s: Dots, level: Level, r: Rng = rng): number {
  const free = dotsFree(s); if (level === 'easy') return free[Math.floor(r() * free.length)];
  const takes = free.filter((x) => dotsPlay(s, x).turn === s.turn); if (takes.length) return takes[Math.floor(r() * takes.length)];
  const safe = free.filter((x) => { const n = { ...s, e: s.e.slice() }; n.e[x] = s.turn; return [...Array(16).keys()].every((b) => sides(n, b) !== 3 || sides(s, b) === 3); });
  if (safe.length) return safe[Math.floor(r() * safe.length)];
  if (level === 'medium') return free[Math.floor(r() * free.length)];
  let best = free[0], bg = 99; for (const x of free) { const n = { ...s, e: s.e.slice() }; n.e[x] = s.turn; const gift = [...Array(16).keys()].filter((b) => !s.boxes[b] && sides(n, b) === 3).length; if (gift < bg) { bg = gift; best = x; } } return best;
}
export const dotsEdgeBoxes = (edge: number): number[] => [...Array(16).keys()].filter((b) => boxEdges(b).includes(edge));
export { boxEdges as dotsBoxEdges, shuffle };
