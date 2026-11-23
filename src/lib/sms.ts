// SOS by text message with a queue: the message is written now (with the position) and sent by itself when there is service.
// Android app only (SMS through the SIM, no internet). On the web the queue can open the phone's messaging app instead.
import { PLAY } from './store';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { getKV, setKV } from '../db/dexie';
import { nextSms, pendingSms, sosBody, type SmsItem } from './field';
import { notifyNow } from './notify';
import { t } from '../i18n';

interface Native { isAvailable(): Promise<{ available: boolean; granted: boolean }>; send(o: { to: string; body: string }): Promise<void> }
const Native = registerPlugin<Native>('Sms');
export const smsNative = async (): Promise<boolean> => { if (PLAY || !Capacitor.isNativePlatform()) return false; try { return (await Native.isAvailable()).available; } catch { return false; } };
export const loadSms = () => getKV<SmsItem[]>('sms.queue', []);
const save = (q: SmsItem[]) => setKV('sms.queue', q.slice(-50));
export const loadNumbers = () => getKV<string>('sms.numbers', '');
export const saveNumbers = (s: string) => setKV('sms.numbers', s);
export const parseNumbers = (s: string) => s.split(/[,;\n]/).map((x) => x.replace(/[^\d+]/g, '')).filter((x) => x.length >= 3).slice(0, 5);
export async function enqueue(numbers: string[], opts: Parameters<typeof sosBody>[0]): Promise<SmsItem[]> {
  const body = sosBody(opts); const q = await loadSms(); const add = numbers.map((to, i) => ({ id: `${Date.now()}-${i}`, to, body, at: Date.now(), tries: 0 }));
  const all = [...q, ...add]; await save(all); void processQueue(); return all;
}
export const clearSms = () => save([]);
let busy = false;
/** Tries to send the next waiting message. Called every 30 seconds by the app and after each new message. */
export async function processQueue(): Promise<boolean> {
  if (busy || !(await smsNative())) return false; busy = true;
  try {
    const q = await loadSms(); const it = nextSms(q, Date.now()); if (!it) return false;
    it.lastTry = Date.now(); it.tries++;
    try { await Native.send({ to: it.to, body: it.body }); it.sentAt = Date.now(); void notifyNow(t('sms.title'), t('sms.sent', { to: it.to })); } catch { /* no service or no permission: stays queued */ }
    await save(q); return !!it.sentAt;
  } finally { busy = false; }
}
export const hasPending = async () => pendingSms(await loadSms()).length > 0;
export const smsLink = (to: string, body: string) => `sms:${to}?body=${encodeURIComponent(body)}`;
