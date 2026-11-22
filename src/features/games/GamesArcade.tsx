import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../../i18n';
import { getKV, setKV } from '../../db/dexie';
import { beep, buzz } from '../../lib/beep';
import * as A from '../../lib/games5';
import { GameShell } from './GameShell';

const Page = ({ title, children }: { title: string; children: any }) => <main class="stack"><h1>{title}</h1>{children}</main>;
const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || '#fff';
function useBest(key: string): [number, (n: number) => void] { const [b, setB] = useState(0); useEffect(() => { getKV<number>(`games.best.${key}`, 0).then(setB); }, [key]); return [b, (n) => { if (n > b) { setB(n); void setKV(`games.best.${key}`, n); } }]; }
/** requestAnimationFrame loop with a capped step. Stops when `on` is false (and in reduced-motion / battery mode the games still work, only without smoothing). */
function useLoop(on: boolean, step: (dt: number) => void) {
  const f = useRef(step); f.current = step;
  useEffect(() => { if (!on) return; let last = performance.now(); let id = 0; const tick = (now: number) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; f.current(dt); id = requestAnimationFrame(tick); }; id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id); }, [on]);
}
function Canvas({ w, h, draw, onPointer, label }: { w: number; h: number; draw: (g: CanvasRenderingContext2D) => void; onPointer?: (x: number, y: number, kind: 'down' | 'move') => void; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null); const d = useRef(draw); d.current = draw;
  useEffect(() => { const g = ref.current!.getContext('2d')!; g.clearRect(0, 0, w, h); d.current(g); });
  const pos = (e: PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100] as const; };
  return <canvas ref={ref} width={w} height={h} role="img" aria-label={label} class="arc" onPointerDown={(e) => { const [x, y] = pos(e); onPointer?.(x, y, 'down'); }} onPointerMove={(e) => { if (e.buttons || e.pointerType === 'touch') { const [x, y] = pos(e); onPointer?.(x, y, 'move'); } }} />;
}

/* ---------- Pong ---------- */
export function Pong() { return <GameShell title={t('gm.pong')} how={t('gm.pong.how')} modes={['bot', 'local']} render={(ctx, e) => <PongGame key={e} two={ctx.mode === 'local'} level={ctx.level} />} />; }
function PongGame({ two, level }: { two: boolean; level: 'easy' | 'medium' | 'hard' }) {
  const [s, setS] = useState(A.pongNew(1)); const [run, setRun] = useState(false); const win = A.pongWinner(s);
  const key = useRef({ l: false, r: false });
  useEffect(() => { const k = (down: boolean) => (e: KeyboardEvent) => { if (e.key === 'ArrowLeft') key.current.l = down; if (e.key === 'ArrowRight') key.current.r = down; }; const a = k(true), b = k(false); window.addEventListener('keydown', a); window.addEventListener('keyup', b); return () => { window.removeEventListener('keydown', a); window.removeEventListener('keyup', b); }; }, []);
  useLoop(run && !win, (dt) => setS((p) => { let a = p.a + ((key.current.r ? 1 : 0) - (key.current.l ? 1 : 0)) * 90 * dt; a = Math.max(A.PAD / 2, Math.min(A.PW - A.PAD / 2, a)); const q = { ...p, a, b: two ? p.b : A.pongBot(p, dt, level) }; const n = A.pongStep(q, dt); if (n.sa !== p.sa || n.sb !== p.sb) { buzz(40); beep(200, 120, 0.3); } return n; }));
  const draw = (g: CanvasRenderingContext2D) => { const k = 3; g.fillStyle = css('--surface'); g.fillRect(0, 0, 300, 450); g.strokeStyle = css('--border-strong'); g.setLineDash([8, 8]); g.beginPath(); g.moveTo(0, 225); g.lineTo(300, 225); g.stroke(); g.setLineDash([]); g.fillStyle = css('--neon'); g.fillRect((s.a - A.PAD / 2) * k, (A.PH - 6) * k, A.PAD * k, 8); g.fillStyle = css('--teal'); g.fillRect((s.b - A.PAD / 2) * k, 6 * k - 8, A.PAD * k, 8); g.fillStyle = css('--text'); g.beginPath(); g.arc(s.x * k, s.y * k, A.BR * k, 0, 7); g.fill(); };
  const move = (x: number, y: number) => { setRun(true); if (two && y < 50) setS((p) => ({ ...p, b: Math.max(A.PAD / 2, Math.min(A.PW - A.PAD / 2, x)) })); else setS((p) => ({ ...p, a: Math.max(A.PAD / 2, Math.min(A.PW - A.PAD / 2, x)) })); };
  return (
    <>
      <p class="muted">{two ? t('gm.pong.two') : t('gm.pong.drag')}</p><p>{t('gm.pong.score', { a: s.sa, b: s.sb })}</p>
      <Canvas w={300} h={450} draw={draw} onPointer={move} label={t('gm.pong')} />
      <div class="row"><button onClick={() => { setS((p) => ({ ...p, a: Math.max(A.PAD / 2, p.a - 12) })); setRun(true); }}>←</button><button onClick={() => setRun(!run)}>{run ? t('gm.pause') : t('gm.start')}</button><button onClick={() => { setS((p) => ({ ...p, a: Math.min(A.PW - A.PAD / 2, p.a + 12) })); setRun(true); }}>→</button></div>
      {win > 0 && <p class="danger-box" role="status">{two ? t('gm.winner', { n: win }) : win === 1 ? t('gm.won') : t('gm.lost')}</p>}
      <button class="primary" onClick={() => { setS(A.pongNew(1)); setRun(false); }}>{t('gm.again')}</button>
    </>
  );
}

/* ---------- Tower ---------- */
export function Tower() {
  const [s, setS] = useState(A.towerNew); const [run, setRun] = useState(false); const [best, setBest] = useBest('tower'); const score = s.layers.length - 1;
  useLoop(run && s.alive, (dt) => setS((p) => A.towerMove(p, dt)));
  const drop = () => { if (!run) { setRun(true); return; } if (!s.alive) return; const n = A.towerDrop(s); setS(n); beep(n.alive ? 440 + n.layers.length * 12 : 160, 80, 0.25); buzz(n.alive ? 15 : 120); if (!n.alive) { setBest(score); setRun(false); } else setBest(n.layers.length - 1); };
  const draw = (g: CanvasRenderingContext2D) => { g.fillStyle = css('--surface'); g.fillRect(0, 0, 300, 450); const view = 14; const base = Math.max(0, s.layers.length - view); const lh = 450 / (view + 2); s.layers.forEach((l, i) => { if (i < base) return; g.fillStyle = `hsl(${(i * 24) % 360} 60% 55%)`; g.fillRect(l.x * 3, 450 - (i - base + 1) * lh, l.w * 3, lh - 2); }); if (s.alive) { g.fillStyle = css('--neon'); g.fillRect(s.x * 3, 450 - (s.layers.length - base + 1) * lh, s.w * 3, lh - 2); } };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); drop(); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); });
  return (
    <Page title={t('gm.tower')}>
      <p class="muted">{t('gm.tower.how')}</p><p>{t('gm.points', { n: score })} {best > 0 && <span class="muted">· {t('gm.best', { n: best })}</span>}</p>
      <Canvas w={300} h={450} draw={draw} onPointer={(_x, _y, k) => k === 'down' && drop()} label={t('gm.tower')} />
      <button class="primary btn-block" onClick={drop}>{run ? t('gm.drop') : t('gm.start')}</button>
      {!s.alive && <p class="danger-box" role="status">{t('gm.over')}</p>}
      <button onClick={() => { setS(A.towerNew()); setRun(false); }}>{t('gm.again')}</button>
    </Page>
  );
}

/* ---------- Flappy ---------- */
export function Flappy() {
  const [s, setS] = useState(A.flapNew); const [run, setRun] = useState(false); const [best, setBest] = useBest('flappy');
  useLoop(run && s.alive, (dt) => setS((p) => { const n = A.flapStep(p, dt); if (!n.alive) { buzz(150); setBest(n.score); setRun(false); } else if (n.score !== p.score) beep(700, 50, 0.2); return n; }));
  const flap = () => { if (!s.alive) return; if (!run) setRun(true); setS((p) => A.flapJump(p)); beep(520, 30, 0.15); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); flap(); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); });
  const draw = (g: CanvasRenderingContext2D) => { g.fillStyle = css('--surface-2'); g.fillRect(0, 0, 300, 450); g.fillStyle = css('--teal'); s.pipes.forEach((p) => { g.fillRect(p.x * 3, 0, 21, p.gap * 3); g.fillRect(p.x * 3, (p.gap + A.GAP) * 3, 21, 450); }); g.fillStyle = css('--neon'); g.beginPath(); g.arc(A.BX * 3, s.y * 3, 10, 0, 7); g.fill(); };
  return (
    <Page title={t('gm.flappy')}>
      <p class="muted">{t('gm.flappy.how')}</p><p>{t('gm.points', { n: s.score })} {best > 0 && <span class="muted">· {t('gm.best', { n: best })}</span>}</p>
      <Canvas w={300} h={450} draw={draw} onPointer={(_x, _y, k) => k === 'down' && flap()} label={t('gm.flappy')} />
      <button class="primary btn-block" onClick={flap}>{t('gm.jump')}</button>
      {!s.alive && <p class="danger-box" role="status">{t('gm.over')}</p>}
      <button onClick={() => { setS(A.flapNew()); setRun(false); }}>{t('gm.again')}</button>
    </Page>
  );
}

/* ---------- Darts ---------- */
export function Darts() {
  const [phase, setPhase] = useState<'x' | 'y' | 'done'>('x'); const [t0, setT] = useState(0); const [aim, setAim] = useState({ x: 0, y: 0 }); const [throws, setThrows] = useState<Array<{ points: number; label: string; x: number; y: number }>>([]); const [best, setBest] = useBest('darts');
  const over = throws.length >= 9; const total = throws.reduce((a, b) => a + b.points, 0);
  useLoop(!over && phase !== 'done', (dt) => setT((v) => v + dt));
  const sweep = (k: number) => Math.sin(t0 * k) * 1.1; const live = phase === 'x' ? { x: sweep(2.1), y: aim.y } : { x: aim.x, y: sweep(2.7) };
  const tap = () => { if (over) return; if (phase === 'x') { setAim({ x: live.x, y: 0 }); setPhase('y'); } else { const d = { x: aim.x, y: live.y }; const sc = A.dartScore(d.x, d.y); const n = [...throws, { ...sc, ...d }]; setThrows(n); setPhase('x'); setAim({ x: 0, y: 0 }); beep(sc.points ? 600 : 200, 80, 0.3); buzz(30); if (n.length >= 9) setBest(n.reduce((a, b) => a + b.points, 0)); } };
  const R = 100; const ring = (r: number, f: string) => <circle cx="110" cy="110" r={r * R} fill={f} />;
  return (
    <Page title={t('gm.darts')}>
      <p class="muted">{t('gm.darts.how')}</p><p>{t('gm.points', { n: total })} · {t('gm.darts.left', { n: 9 - throws.length })} {best > 0 && <span class="muted">· {t('gm.best', { n: best })}</span>}</p>
      <svg viewBox="0 0 220 220" role="img" aria-label={t('gm.darts')} style="inline-size:100%;max-inline-size:22rem;margin-inline:auto;display:block;touch-action:manipulation" onPointerDown={tap}>
        {ring(1, '#1d1d1d')}{ring(0.92, '#2f6a3a')}{ring(0.64, '#222')}{ring(0.56, '#a32a22')}{ring(0.1, '#2f6a3a')}{ring(0.04, '#d6342a')}
        {A.DART_ORDER.map((n, i) => { const a = (i * 18 * Math.PI) / 180; return <text x={110 + Math.sin(a) * 106} y={113 - Math.cos(a) * 106 + 0} text-anchor="middle" font-size="9" fill="var(--text)">{n}</text>; })}
        {throws.map((d) => <circle cx={110 + d.x * R} cy={110 + d.y * R} r="3.5" fill="var(--neon)" stroke="#000" />)}
        {!over && <g stroke="var(--neon)" stroke-width="2"><line x1={110 + live.x * R - 9} x2={110 + live.x * R + 9} y1={110 + live.y * R} y2={110 + live.y * R} /><line y1={110 + live.y * R - 9} y2={110 + live.y * R + 9} x1={110 + live.x * R} x2={110 + live.x * R} /></g>}
      </svg>
      <button class="primary btn-block" disabled={over} onClick={tap}>{phase === 'x' ? t('gm.darts.stopx') : t('gm.darts.stopy')}</button>
      {throws.length > 0 && <p>{throws.map((d) => d.label).join(' · ')}</p>}
      {over && <p class="danger-box" role="status">{t('gm.points', { n: total })}</p>}
      <button onClick={() => { setThrows([]); setPhase('x'); setAim({ x: 0, y: 0 }); }}>{t('gm.again')}</button>
    </Page>
  );
}
