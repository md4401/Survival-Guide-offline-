import type { L } from './l10n';

export type Rng = () => number;
/** Cryptographically seeded random in [0, 1). Tests pass their own. */
export const rng: Rng = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; };
export function shuffle<T>(a: T[], r: Rng = rng): T[] { const o = a.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }
export const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

/* Memory */
export const MEMORY_SYMBOLS = ['🔥', '💧', '🧭', '🔦', '⛺', '🩹', '📻', '🔔'];
export const memoryDeck = (r: Rng = rng) => shuffle([...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS].map((s, i) => ({ id: i, sym: s })), r);

/* Tic-tac-toe */
export type Cell = 'X' | 'O' | null;
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export function tttWinner(b: Cell[]): Cell | 'draw' | null { for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a]; return b.every(Boolean) ? 'draw' : null; }
function minimax(b: Cell[], turn: 'X' | 'O', me: 'X' | 'O'): number {
  const w = tttWinner(b); if (w === me) return 1; if (w === 'draw') return 0; if (w) return -1;
  const sc = b.map((v, i) => (v ? null : i)).filter((i): i is number => i !== null).map((i) => { const n = b.slice(); n[i] = turn; return minimax(n, turn === 'X' ? 'O' : 'X', me); });
  return turn === me ? Math.max(...sc) : Math.min(...sc);
}
/** Best move for `me` (never loses). */
export function tttBest(b: Cell[], me: 'X' | 'O'): number {
  let best = -2, mv = -1; const other = me === 'X' ? 'O' : 'X';
  b.forEach((v, i) => { if (v) return; const n = b.slice(); n[i] = me; const s = minimax(n, other, me); if (s > best) { best = s; mv = i; } });
  return mv;
}

/* Hangman and word scramble */
export const WORDS: L[] = [
  { en: 'COMPASS', pt: 'BUSSOLA' }, { en: 'SHELTER', pt: 'ABRIGO' }, { en: 'WHISTLE', pt: 'APITO' }, { en: 'CAMPFIRE', pt: 'FOGUEIRA' }, { en: 'FLASHLIGHT', pt: 'LANTERNA' },
  { en: 'BANDAGE', pt: 'CURATIVO' }, { en: 'BLANKET', pt: 'COBERTOR' }, { en: 'RESCUE', pt: 'RESGATE' }, { en: 'MATCHES', pt: 'FOSFOROS' }, { en: 'BACKPACK', pt: 'MOCHILA' },
  { en: 'RAINFALL', pt: 'CHUVA' }, { en: 'MOUNTAIN', pt: 'MONTANHA' }, { en: 'RIVER', pt: 'RIO' }, { en: 'LANTERN', pt: 'LAMPIAO' }, { en: 'SIGNAL', pt: 'SINAL' },
  { en: 'EARTHQUAKE', pt: 'TERREMOTO' }, { en: 'FLOOD', pt: 'ENCHENTE' }, { en: 'BATTERY', pt: 'BATERIA' }, { en: 'CANTEEN', pt: 'CANTIL' }, { en: 'TRAIL', pt: 'TRILHA' },
];
export const wordFor = (w: L, lang: string) => (lang === 'pt' ? w.pt! : w.en);
export const hangMask = (word: string, guessed: string[]) => word.split('').map((c) => (guessed.includes(plain(c)) ? c : '_'));
export const hangWrong = (word: string, guessed: string[]) => guessed.filter((g) => !plain(word).includes(g)).length;
export function scramble(word: string, r: Rng = rng): string { if (new Set(word).size < 2) return word; let s = word; for (let i = 0; i < 20 && s === word; i++) s = shuffle(word.split(''), r).join(''); return s; }

/* Minesweeper */
export interface MCell { mine: boolean; n: number; open: boolean; flag: boolean }
export function mineBoard(w: number, h: number, mines: number, safe: number, r: Rng = rng): MCell[] {
  const b: MCell[] = Array.from({ length: w * h }, () => ({ mine: false, n: 0, open: false, flag: false }));
  const spots = shuffle(b.map((_, i) => i).filter((i) => i !== safe), r).slice(0, mines); spots.forEach((i) => { b[i].mine = true; });
  b.forEach((c, i) => { const x = i % w, y = Math.floor(i / w); let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if ((dx || dy) && nx >= 0 && ny >= 0 && nx < w && ny < h && b[ny * w + nx].mine) n++; } c.n = n; });
  return b;
}
export function mineReveal(b: MCell[], w: number, i: number): MCell[] {
  const o = b.map((c) => ({ ...c })); const h = o.length / w; const stack = [i];
  while (stack.length) { const k = stack.pop()!; const c = o[k]; if (c.open || c.flag) continue; c.open = true; if (c.n === 0 && !c.mine) { const x = k % w, y = Math.floor(k / w); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if ((dx || dy) && nx >= 0 && ny >= 0 && nx < w && ny < h) stack.push(ny * w + nx); } } }
  return o;
}
export const mineWon = (b: MCell[]) => b.every((c) => c.mine || c.open);

/* 2048 */
export type Grid = number[][];
export function slideRow(row: number[]): { row: number[]; gain: number } {
  const v = row.filter(Boolean); const out: number[] = []; let gain = 0;
  for (let i = 0; i < v.length; i++) { if (v[i] === v[i + 1]) { out.push(v[i] * 2); gain += v[i] * 2; i++; } else out.push(v[i]); }
  while (out.length < row.length) out.push(0); return { row: out, gain };
}
const rot = (g: Grid): Grid => g[0].map((_, i) => g.map((r) => r[i]).reverse());
/** dir: 0 left, 1 up, 2 right, 3 down */
export function move2048(g: Grid, dir: 0 | 1 | 2 | 3): { grid: Grid; gain: number; moved: boolean } {
  let x = g.map((r) => r.slice()); const turns = [0, 3, 2, 1][dir]; for (let i = 0; i < turns; i++) x = rot(x);
  let gain = 0; x = x.map((r) => { const s = slideRow(r); gain += s.gain; return s.row; });
  for (let i = 0; i < (4 - turns) % 4; i++) x = rot(x);
  return { grid: x, gain, moved: JSON.stringify(x) !== JSON.stringify(g) };
}
export function addTile(g: Grid, r: Rng = rng): Grid { const e: Array<[number, number]> = []; g.forEach((row, y) => row.forEach((v, x) => { if (!v) e.push([y, x]); })); if (!e.length) return g; const [y, x] = e[Math.floor(r() * e.length)]; const o = g.map((row) => row.slice()); o[y][x] = r() < 0.9 ? 2 : 4; return o; }
export const newGrid = (r: Rng = rng): Grid => addTile(addTile(Array.from({ length: 4 }, () => [0, 0, 0, 0]), r), r);
export const canMove = (g: Grid) => ([0, 1, 2, 3] as const).some((d) => move2048(g, d).moved);

/* Misc */
export function splitTeams(names: string[], teams: number, r: Rng = rng): string[][] { const out: string[][] = Array.from({ length: Math.max(1, teams) }, () => []); shuffle(names.filter((n) => n.trim()), r).forEach((n, i) => out[i % out.length].push(n.trim())); return out; }
export const rollDice = (n: number, sides = 6, r: Rng = rng) => Array.from({ length: n }, () => 1 + Math.floor(r() * sides));
/** Breathing patterns (seconds per phase): a relaxation aid, not medical advice. */
export const BREATH: Record<string, number[]> = { calm: [4, 0, 6, 0], box: [4, 4, 4, 4] };
export const breathPhase = (pattern: number[], t: number): { phase: 0 | 1 | 2 | 3; left: number } => {
  const total = pattern.reduce((a, b) => a + b, 0); let x = t % total;
  for (let i = 0; i < 4; i++) { if (x < pattern[i]) return { phase: i as 0 | 1 | 2 | 3, left: Math.ceil(pattern[i] - x) }; x -= pattern[i]; }
  return { phase: 0, left: pattern[0] };
};

/* ---------- Bot levels ---------- */
export type Level = 'easy' | 'medium' | 'hard';
export const LEVELS_ALL: Level[] = ['easy', 'medium', 'hard'];
export function tttBot(b: Cell[], me: 'X' | 'O', level: Level, r: Rng = rng): number {
  const free = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0); const other = me === 'X' ? 'O' : 'X';
  if (level === 'hard') return tttBest(b, me);
  if (level === 'medium') {
    for (const p of [me, other] as Cell[]) for (const i of free) { const n = b.slice(); n[i] = p; if (tttWinner(n) === p) return i; }
    return r() < 0.3 ? tttBest(b, me) : free[Math.floor(r() * free.length)];
  }
  return free[Math.floor(r() * free.length)];
}
