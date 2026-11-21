// Tiny sound and vibration helpers for timers and the CPR metronome. Everything is optional and fails quietly.
let ctx: AudioContext | null = null;
const audio = () => { try { ctx ??= new (window.AudioContext || (window as any).webkitAudioContext)(); if (ctx.state === 'suspended') void ctx.resume(); return ctx; } catch { return null; } };
export function beep(freq = 880, ms = 80, volume = 0.5) {
  const c = audio(); if (!c) return;
  try { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = freq; g.gain.value = volume; o.connect(g); g.connect(c.destination); o.start(); g.gain.setTargetAtTime(0, c.currentTime + ms / 1000 - 0.02, 0.01); o.stop(c.currentTime + ms / 1000); } catch { /* sound unavailable */ }
}
export const buzz = (ms: number | number[] = 40) => { try { navigator.vibrate?.(ms); } catch { /* no vibration */ } };
/** Keeps the screen awake while a screen needs it (metronome, timers). Returns a release function. */
export async function keepAwake(): Promise<() => void> {
  try { const l = await (navigator as any).wakeLock?.request('screen'); return () => { void l?.release?.(); }; } catch { return () => {}; }
}
