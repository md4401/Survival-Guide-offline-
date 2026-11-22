// A two-player link for games over WebRTC. Pairing by exchanging two short codes (QR or text), no server of ours.
// Nearby/offline: same Wi-Fi or hotspot, no internet, no STUN. Online: a public STUN server helps phones on different networks find each other.
import { acceptOffer, applyAnswer, createOffer, rtcSupported } from './mesh/rtc';

export type GPhase = 'idle' | 'host' | 'guest' | 'connected' | 'failed';
export const glink: { phase: GPhase; code: string; online: boolean } = { phase: 'idle', code: '', online: false };
const lsubs = new Set<() => void>(); const msubs = new Set<(m: any) => void>();
export const onGLink = (f: () => void) => { lsubs.add(f); return () => { lsubs.delete(f); }; };
export const onGameMsg = (f: (m: any) => void) => { msubs.add(f); return () => { msubs.delete(f); }; };
const set = (p: Partial<typeof glink>) => { Object.assign(glink, p); lsubs.forEach((f) => f()); };
let pcIsHost = false; let pc: RTCPeerConnection | null = null; let ch: RTCDataChannel | null = null;
export { rtcSupported };

function wire(dc: RTCDataChannel) {
  ch = dc;
  const open = () => set({ phase: 'connected' });
  if (dc.readyState === 'open') open(); else dc.addEventListener('open', open);
  dc.addEventListener('close', () => { if (ch === dc) set({ phase: 'idle', code: '' }); });
  dc.addEventListener('message', (e) => { if (typeof e.data !== 'string' || e.data.length > 4000) return; try { const m = JSON.parse(e.data); if (m && typeof m === 'object') msubs.forEach((f) => f(m)); } catch { /* ignore malformed */ } });
}
export function hangup() { try { ch?.close(); } catch { /* closed */ } try { pc?.close(); } catch { /* closed */ } pc = null; ch = null; set({ phase: 'idle', code: '' }); }
export async function startHost(online: boolean) { hangup(); pcIsHost = true; set({ phase: 'host', online }); try { const o = await createOffer({ online, label: 'game' }); pc = o.pc; set({ code: o.code }); wire(o.dc); } catch { set({ phase: 'failed' }); } }
export async function submitAnswer(code: string) { try { await applyAnswer(pc!, code.trim()); } catch { set({ phase: 'failed' }); } }
export function startGuest(online: boolean) { hangup(); pcIsHost = false; set({ phase: 'guest', online }); }
export async function submitOffer(code: string) { try { const a = await acceptOffer(code.trim(), glink.online); pc = a.pc; set({ code: a.answer }); wire(await a.opened); } catch { set({ phase: 'failed' }); } }
export const sendGame = (m: object) => { if (ch?.readyState === 'open') ch.send(JSON.stringify(m)); };
/** Seat 1 moves first. The host takes seat 1, the guest seat 2. */
export const seatOf = (): 1 | 2 => (pcIsHost ? 1 : 2);
