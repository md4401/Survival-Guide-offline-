// Background-capable sharing of my position with family circles. Runs from app start, independent of which screen is open;
// on Android a foreground service keeps it going when the app is in the background.
import { getKV } from '../db/dexie';
import { createMessage } from './mesh/protocol';
import { dbStore, ensureIdentity, keyMap, loadChannels, loadCircleIds } from './mesh/store';
import { getNode } from './mesh/hub';
import { encodeLoc, intervalFor, type LocState, type SharePrecision } from './circles';
import { holdBackground } from './background';
import { t } from '../i18n';

export interface Share { on: boolean; mode: 'live' | 'saver'; precision: SharePrecision }
export const DEF_SHARE: Share = { on: false, mode: 'live', precision: 'exact' };
export const loadShare = async (id: string): Promise<Share> => ({ ...DEF_SHARE, ...(await getKV<Partial<Share>>(`circle.share.${id}`, {})) });
export type Fix = { la: number; lo: number; ac: number };
const lastSent = new Map<string, number>(); let watchId: number | null = null; let timer: ReturnType<typeof setInterval> | null = null; let fix: Fix | null = null; let release: (() => void) | null = null;
export const battery = async (): Promise<number | null> => { try { const b = await (navigator as any).getBattery?.(); return b ? b.level : null; } catch { return null; } };

/** Sends one position to a circle now. */
export async function sendLoc(circleId: string, st: LocState, p: Fix, precision: SharePrecision): Promise<number | null> {
  const me = await ensureIdentity(''); const chs = await loadChannels(); const ch = chs.find((c) => c.id === circleId); if (!ch) return null;
  const m = await createMessage(me, { id: ch.id, key: keyMap([ch]).get(ch.id) }, encodeLoc(p.la, p.lo, p.ac, await battery(), st, Date.now(), precision), 'loc');
  await getNode().publish(m); await dbStore.markMine(m.id); lastSent.set(circleId, Date.now()); return Date.now();
}
const tick = async () => {
  if (!fix) return; const ids = await loadCircleIds(); const bt = await battery();
  for (const id of ids) { const s = await loadShare(id); if (!s.on) continue; if (Date.now() - (lastSent.get(id) ?? 0) >= intervalFor(s.mode, bt) * 1000) await sendLoc(id, 'ok', fix, s.precision).catch(() => {}); }
};
/** Starts or stops the background sharing depending on what the circles are set to. Call after any change. */
export async function syncSharing(): Promise<boolean> {
  const ids = await loadCircleIds(); let any = false; for (const id of ids) if ((await loadShare(id)).on) any = true;
  if (!any || !navigator.geolocation) { stopAll(); return false; }
  if (watchId == null) watchId = navigator.geolocation.watchPosition((g) => { fix = { la: g.coords.latitude, lo: g.coords.longitude, ac: g.coords.accuracy }; }, () => {}, { enableHighAccuracy: true, maximumAge: 20000, timeout: 30000 });
  if (!timer) timer = setInterval(() => void tick(), 15000);
  release ??= holdBackground('circles', t('circ.title'), t('circ.bg.text', { name: '' }));
  return true;
}
function stopAll() { if (watchId != null) navigator.geolocation.clearWatch(watchId); watchId = null; if (timer) clearInterval(timer); timer = null; release?.(); release = null; }
export const lastFix = () => fix;
