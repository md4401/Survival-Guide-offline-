// Family circles: location sharing with no server. A circle is a private (encrypted) mesh channel; every
// member sends small encrypted "loc" messages that travel phone to phone (Bluetooth, direct link, QR bundles).
import { distance, bearing } from './track';

export type LocState = 'ok' | 'sos' | 'checkin';
export interface LocPayload { la: number; lo: number; ac: number; bt: number | null; st: LocState; ts: number }
export interface Place { id: string; name: string; la: number; lo: number; r: number }
export type SharePrecision = 'exact' | 'approx';

/** Rounds to roughly 100 m when the person chose approximate sharing. */
export const fuzz = (v: number, p: SharePrecision) => (p === 'approx' ? Math.round(v * 1000) / 1000 : Math.round(v * 1e5) / 1e5);
export function encodeLoc(la: number, lo: number, ac: number, bt: number | null, st: LocState, ts: number, p: SharePrecision = 'exact'): string {
  return JSON.stringify({ la: fuzz(la, p), lo: fuzz(lo, p), ac: Math.round(Math.max(0, ac)), bt: bt == null ? null : Math.round(Math.min(1, Math.max(0, bt)) * 100), st, ts } satisfies Omit<LocPayload, never> & { bt: number | null });
}
export function parseLoc(s: string): LocPayload | null {
  try {
    const o = JSON.parse(s);
    if (![o.la, o.lo, o.ac, o.ts].every((n) => typeof n === 'number' && Number.isFinite(n))) return null;
    if (Math.abs(o.la) > 90 || Math.abs(o.lo) > 180) return null;
    if (o.st !== 'ok' && o.st !== 'sos' && o.st !== 'checkin') return null;
    return { la: o.la, lo: o.lo, ac: o.ac, bt: typeof o.bt === 'number' ? o.bt : null, st: o.st, ts: o.ts };
  } catch { return null; }
}

export interface Member { from: string; name: string; loc: LocPayload }
/** Latest position per person (the newest message wins). */
export function latestByMember(rows: Array<{ from: string; name: string; ts: number; text: string | null }>): Member[] {
  const best = new Map<string, Member>();
  for (const r of rows) {
    if (r.text == null) continue; const loc = parseLoc(r.text); if (!loc) continue;
    const cur = best.get(r.from); if (!cur || loc.ts > cur.loc.ts) best.set(r.from, { from: r.from, name: r.name, loc });
  }
  return [...best.values()].sort((a, b) => Number(b.loc.st === 'sos') - Number(a.loc.st === 'sos') || b.loc.ts - a.loc.ts);
}

export type Fresh = 'live' | 'recent' | 'old' | 'stale';
/** How fresh a position is. Phones relay messages hop by hop, so old positions are normal; the screen always shows the age. */
export const freshness = (ts: number, now: number): Fresh => { const m = (now - ts) / 60000; return m < 2 ? 'live' : m < 15 ? 'recent' : m < 180 ? 'old' : 'stale'; };
export function ago(ts: number, now: number): { n: number; unit: 's' | 'm' | 'h' | 'd' } {
  const s = Math.max(0, Math.round((now - ts) / 1000));
  return s < 90 ? { n: s, unit: 's' } : s < 5400 ? { n: Math.round(s / 60), unit: 'm' } : s < 129600 ? { n: Math.round(s / 3600), unit: 'h' } : { n: Math.round(s / 86400), unit: 'd' };
}
/** Where a member is relative to me: metres, bearing and x/y metres east/north, for the radar plot. */
export function relative(me: { la: number; lo: number }, m: { la: number; lo: number }) {
  const a = { lat: me.la, lon: me.lo, t: 0 }, b = { lat: m.la, lon: m.lo, t: 0 };
  const d = distance(a, b), br = bearing(a, b), r = (br * Math.PI) / 180;
  return { d, br, x: d * Math.sin(r), y: d * Math.cos(r) };
}
export const fmtDistance = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10 || Math.round(m)} m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km`);

/** Radar scale: the smallest "nice" radius (50 m … 500 km) that fits everyone. */
export function radarRadius(dists: number[]): number {
  const need = Math.max(50, ...dists) * 1.15; const nice = [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000];
  return nice.find((n) => n >= need) ?? 500000;
}

export const inside = (p: Place, la: number, lo: number) => distance({ lat: p.la, lon: p.lo, t: 0 }, { lat: la, lon: lo, t: 0 }) <= p.r;
export type Transition = { place: Place; kind: 'arrive' | 'leave' };
/** Arrive/leave events between two positions of the same person. */
export function transitions(places: Place[], prev: { la: number; lo: number } | null, next: { la: number; lo: number }): Transition[] {
  if (!prev) return [];
  return places.flatMap((place) => { const a = inside(place, prev.la, prev.lo), b = inside(place, next.la, next.lo); return a === b ? [] : [{ place, kind: b ? 'arrive' as const : 'leave' as const }]; });
}
/** Sharing cadence in seconds for each mode; lower battery use when the battery is low. */
export const intervalFor = (mode: 'live' | 'saver', battery: number | null): number => (mode === 'saver' || (battery != null && battery < 0.2) ? 300 : 60);
