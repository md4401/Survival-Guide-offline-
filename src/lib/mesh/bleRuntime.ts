// Bluetooth mesh as an app-wide switch: it keeps running when you leave the screen and (on Android) in the background.
import { getKV, setKV } from '../../db/dexie';
import { bleSupported, startBle } from './ble';
import { holdBackground } from '../background';
import { t } from '../../i18n';

let stopFn: (() => void) | null = null; let peers = 0; let on = false;
const subs = new Set<() => void>();
export const bleState = () => ({ on, peers });
export const onBleState = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const emit = () => subs.forEach((f) => f());
/** Turns the mesh on. Throws 'denied' | 'off' | 'unavailable' like startBle. */
export async function enableBle(): Promise<void> {
  if (on) return;
  const s = await startBle((n) => { peers = n; emit(); }); const rel = holdBackground('ble', t('ble.title'), t('ble.bg.text'));
  stopFn = () => { s(); rel(); }; on = true; await setKV('ble.on', true); emit();
}
export async function disableBle(): Promise<void> { stopFn?.(); stopFn = null; on = false; peers = 0; await setKV('ble.on', false); emit(); }
/** On app start: turn it on again if it was on before (silently ignores a missing permission or Bluetooth being off). */
export async function resumeBle(): Promise<void> { if (!(await bleSupported()) || !(await getKV('ble.on', false))) return; try { await enableBle(); } catch { /* not allowed right now */ } }
