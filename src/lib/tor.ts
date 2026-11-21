// Optional Tor routing (Android app). When on, all web view traffic of the app goes through Tor, so relays see a Tor exit
// address instead of the phone's. Slower, and the first start takes a minute or two.
import { Capacitor, registerPlugin } from '@capacitor/core';

export type TorState = 'off' | 'starting' | 'on';
interface Native {
  isAvailable(): Promise<{ available: boolean; state: TorState }>; start(): Promise<void>; stop(): Promise<void>;
  addListener(ev: 'state', cb: (d: { state: TorState }) => void): Promise<{ remove(): Promise<void> }>;
}
const Native = registerPlugin<Native>('Tor');
export const torSupported = async (): Promise<boolean> => { if (!Capacitor.isNativePlatform()) return false; try { return (await Native.isAvailable()).available; } catch { return false; } };
export type TorError = 'unsupported' | 'timeout' | 'cancelled' | 'error';
export async function startTor(): Promise<void> { try { await Native.start(); } catch (e) { throw new Error(String((e as { message?: string })?.message ?? 'error')); } }
export const stopTor = async (): Promise<void> => { try { await Native.stop(); } catch { /* already off */ } };
export async function onTorState(cb: (s: TorState) => void): Promise<() => void> { try { const h = await Native.addListener('state', (d) => cb(d.state)); return () => void h.remove(); } catch { return () => {}; } }
