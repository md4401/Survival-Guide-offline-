import { rng, type Level, type Rng } from './games';

/* =========================== Pong (vertical, 100 x 150) =========================== */
export const PW = 100, PH = 150, PAD = 22, BR = 2.2;
export interface Pong { x: number; y: number; vx: number; vy: number; a: number; b: number; sa: number; sb: number; serve: 1 | 2 } // a = bottom paddle centre x, b = top paddle centre x
export const pongNew = (serve: 1 | 2 = 1): Pong => ({ x: PW / 2, y: PH / 2, vx: 18, vy: serve === 1 ? -55 : 55, a: PW / 2, b: PW / 2, sa: 0, sb: 0, serve });
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export function pongStep(s: Pong, dt: number): Pong {
  let { x, y, vx, vy } = s; x += vx * dt; y += vy * dt;
  if (x < BR) { x = BR; vx = Math.abs(vx); } if (x > PW - BR) { x = PW - BR; vx = -Math.abs(vx); }
  const hitY = (py: number, px: number, down: boolean) => (down ? vy > 0 && y >= py - BR && y <= py + 3 : vy < 0 && y <= py + BR && y >= py - 3) && Math.abs(x - px) <= PAD / 2 + BR;
  const n = { ...s, x, y, vx, vy };
  if (hitY(PH - 6, s.a, true)) { const off = (x - s.a) / (PAD / 2); n.vy = -Math.min(Math.abs(vy) * 1.06, 120); n.vx = clamp(off * 40, -60, 60); n.y = PH - 6 - BR; }
  else if (hitY(6, s.b, false)) { const off = (x - s.b) / (PAD / 2); n.vy = Math.min(Math.abs(vy) * 1.06, 120); n.vx = clamp(off * 40, -60, 60); n.y = 6 + BR; }
  else if (y > PH + 4) return { ...pongNew(1), a: s.a, b: s.b, sa: s.sa, sb: s.sb + 1 };
  else if (y < -4) return { ...pongNew(2), a: s.a, b: s.b, sa: s.sa + 1, sb: s.sb };
  return n;
}
/** The top paddle follows the ball with a speed and a mistake that depend on the level. */
export function pongBot(s: Pong, dt: number, level: Level): number {
  const speed = { easy: 24, medium: 40, hard: 70 }[level]; const lead = level === 'hard' ? s.vx * 0.12 : 0; const target = s.vy < 0 || level !== 'easy' ? s.x + lead : PW / 2; const d = target - s.b;
  return clamp(s.b + clamp(d, -speed * dt, speed * dt), PAD / 2, PW - PAD / 2);
}
export const pongWinner = (s: Pong) => (s.sa >= 5 ? 1 : s.sb >= 5 ? 2 : 0);

/* =========================== Tower (stack the blocks) =========================== */
export interface Tower { layers: Array<{ x: number; w: number }>; x: number; dir: 1 | -1; w: number; speed: number; alive: boolean }
export const TW = 100;
export const towerNew = (): Tower => ({ layers: [{ x: 25, w: 50 }], x: 0, dir: 1, w: 50, speed: 40, alive: true });
export function towerMove(s: Tower, dt: number): Tower { if (!s.alive) return s; let x = s.x + s.dir * s.speed * dt, dir = s.dir; if (x < 0) { x = 0; dir = 1; } if (x + s.w > TW) { x = TW - s.w; dir = -1; } return { ...s, x, dir }; }
export function towerDrop(s: Tower): Tower {
  if (!s.alive) return s; const top = s.layers[s.layers.length - 1]; const l = Math.max(s.x, top.x), r = Math.min(s.x + s.w, top.x + top.w); let w = r - l;
  if (w <= 0.5) return { ...s, alive: false }; if (Math.abs(s.x - top.x) < 1.5) { w = top.w; return { ...s, layers: [...s.layers, { x: top.x, w }], w, x: top.x, speed: Math.min(s.speed + 2, 95) }; }
  return { ...s, layers: [...s.layers, { x: l, w }], w, x: s.dir === 1 ? 0 : TW - w, speed: Math.min(s.speed + 2, 95) };
}

/* =========================== Flappy (jump through gaps) =========================== */
export interface Flap { y: number; v: number; pipes: Array<{ x: number; gap: number; passed: boolean }>; score: number; alive: boolean; t: number }
export const FW = 100, FH = 150, GAP = 40, BX = 25;
export const flapNew = (): Flap => ({ y: FH / 2, v: 0, pipes: [], score: 0, alive: true, t: 0 });
export const flapJump = (s: Flap): Flap => (s.alive ? { ...s, v: -52 } : s);
export function flapStep(s: Flap, dt: number, r: Rng = rng): Flap {
  if (!s.alive) return s; const v = s.v + 150 * dt; const y = s.y + v * dt; let pipes = s.pipes.map((p) => ({ ...p, x: p.x - 32 * dt })).filter((p) => p.x > -14); let score = s.score; const t = s.t + dt;
  if (!pipes.length || pipes[pipes.length - 1].x < FW - 58) pipes = [...pipes, { x: FW + 6, gap: 30 + r() * (FH - 60 - GAP + 10), passed: false }];
  pipes = pipes.map((p) => { if (!p.passed && p.x + 7 < BX) { score++; return { ...p, passed: true }; } return p; });
  const hit = y < 2 || y > FH - 2 || pipes.some((p) => BX + 3 > p.x && BX - 3 < p.x + 7 && (y - 3 < p.gap || y + 3 > p.gap + GAP));
  return { ...s, y, v, pipes, score, t, alive: !hit };
}

/* =========================== Darts =========================== */
export const DART_ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
/** Dart at (x, y) in board units, radius 1 = the outer edge of the double ring. */
export function dartScore(x: number, y: number): { points: number; label: string } {
  const r = Math.hypot(x, y); if (r > 1) return { points: 0, label: 'miss' }; if (r <= 0.04) return { points: 50, label: 'bull' }; if (r <= 0.1) return { points: 25, label: 'outer' };
  const ang = (Math.atan2(x, -y) * 180) / Math.PI; const sector = DART_ORDER[Math.floor((((ang + 360 + 9) % 360)) / 18) % 20];
  if (r >= 0.92) return { points: sector * 2, label: `D${sector}` }; if (r >= 0.56 && r <= 0.64) return { points: sector * 3, label: `T${sector}` }; return { points: sector, label: String(sector) };
}
