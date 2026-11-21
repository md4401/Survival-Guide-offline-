// Keeps the Android app alive in the background (foreground service with one ongoing notification) while something
// needs it: sharing a position, Bluetooth mesh, an AI model install. Reference counted. Does nothing on the web.
import { Capacitor, registerPlugin } from '@capacitor/core';

interface Native { start(o: { title: string; text: string }): Promise<void>; stop(): Promise<void> }
const Native = registerPlugin<Native>('Background');
const holders = new Map<string, { title: string; text: string }>();
const sync = async () => {
  if (!Capacitor.isNativePlatform()) return;
  try {
    if (holders.size === 0) { await Native.stop(); return; }
    const last = [...holders.values()].at(-1)!; await Native.start(last);
  } catch { /* service refused: the app still works while it is open */ }
};
/** Returns a function that releases this hold. Use a stable `reason` per feature. */
export function holdBackground(reason: string, title: string, text: string): () => void {
  holders.set(reason, { title, text }); void sync();
  return () => { if (holders.delete(reason)) void sync(); };
}
export const backgroundHolders = () => [...holders.keys()];
