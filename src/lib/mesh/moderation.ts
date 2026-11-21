// Flooding protection and a personal block/verify list for the mesh. Everything is local: nothing is reported anywhere.
import { getKV, setKV } from '../../db/dexie';
import type { Msg } from './protocol';

/** Sliding window per sender: at most `max` messages in `windowMs`. Location updates have their own, higher allowance. */
export class RateLimiter {
  private hits = new Map<string, number[]>();
  constructor(private max = 20, private windowMs = 60_000, private maxLoc = 12) {}
  allow(m: Pick<Msg, 'from' | 'kind'>, now = Date.now()): boolean {
    const key = `${m.from}:${m.kind === 'loc' ? 'loc' : 'msg'}`; const cap = m.kind === 'loc' ? this.maxLoc : this.max;
    const list = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    if (list.length >= cap) { this.hits.set(key, list); return false; }
    list.push(now); this.hits.set(key, list);
    if (this.hits.size > 2000) this.hits.clear();
    return true;
  }
}
export interface Lists { muted: string[]; verified: string[] }
export const loadLists = async (): Promise<Lists> => ({ muted: await getKV<string[]>('mesh.muted', []), verified: await getKV<string[]>('mesh.verified', []) });
const toggle = (xs: string[], id: string, on: boolean) => (on ? [...new Set([...xs, id])] : xs.filter((x) => x !== id));
export async function setMuted(pub: string, on: boolean) { const l = await loadLists(); await setKV('mesh.muted', toggle(l.muted, pub, on)); policy.muted = new Set(toggle(l.muted, pub, on)); }
export async function setVerified(pub: string, on: boolean) { const l = await loadLists(); await setKV('mesh.verified', toggle(l.verified, pub, on)); }

/** The rules the node applies to every incoming message. */
export const policy = { muted: new Set<string>(), limiter: new RateLimiter(), loaded: false };
export async function loadPolicy() { policy.muted = new Set((await loadLists()).muted); policy.loaded = true; }
export const blocked = (m: Pick<Msg, 'from' | 'kind'>, now = Date.now()): boolean => policy.muted.has(m.from) || !policy.limiter.allow(m, now);
