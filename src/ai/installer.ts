// Installs a model in the background: the download keeps running while you use the rest of the app, retries on network
// errors, resumes after the app is reopened (finished files are already cached) and notifies when it is done.
import { getKV, setKV } from '../db/dexie';
import { download, loadAi, errText, Cancelled, type Progress } from './manager';
import { MODELS, customModel, type ModelInfo } from './models';
import { notifyNow } from '../lib/notify';
import { holdBackground } from '../lib/background';
import { t } from '../i18n';

export type InstallStatus = 'idle' | 'running' | 'retrying' | 'done' | 'error' | 'cancelled';
export interface InstallState { status: InstallStatus; id: string; label: string; progress: Progress | null; attempt: number; error: string; detail: string }
const IDLE: InstallState = { status: 'idle', id: '', label: '', progress: null, attempt: 0, error: '', detail: '' };
let state: InstallState = IDLE; let cancelled = false; let wake: any = null;
const subs = new Set<() => void>();
export const installState = () => state;
export const onInstall = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const set = (p: Partial<InstallState>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };
export const MAX_ATTEMPTS = 5;
export const backoffMs = (attempt: number) => Math.min(60000, 2000 * 2 ** (attempt - 1));
const find = (id: string): ModelInfo | null => MODELS.find((m) => m.id === id) ?? (id.startsWith('custom:') ? customModel(id.slice(7)) : null);

async function keepAwake(on: boolean) {
  try { if (on) { if (!wake && (navigator as any).wakeLock) wake = await (navigator as any).wakeLock.request('screen'); } else { await wake?.release?.(); wake = null; } } catch { wake = null; }
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export interface StartOpts { keepScreenOn?: boolean }

/** Starts (or resumes) an install. Returns when it finishes, fails for good or is cancelled. */
export async function startInstall(m: ModelInfo, opts: StartOpts = {}): Promise<void> {
  if (state.status === 'running' || state.status === 'retrying') return;
  cancelled = false; await setKV('ai.pending', { id: m.id }); const release = holdBackground('ai-install', t('ai.title'), t('ai.installing', { name: m.label }));
  set({ ...IDLE, status: 'running', id: m.id, label: m.label });
  if (opts.keepScreenOn) await keepAwake(true);
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    set({ attempt, status: attempt === 1 ? 'running' : 'retrying' });
    try {
      await download(m, (p) => set({ progress: p, status: 'running' }), () => cancelled);
      await setKV('ai.pending', null); set({ status: 'done', error: '', detail: '' }); await keepAwake(false);
      release(); void notifyNow(t('ai.title'), t('ai.install.done', { name: m.label })); return;
    } catch (e) {
      if (e instanceof Cancelled || cancelled) { release(); await setKV('ai.pending', null); set({ status: 'cancelled' }); await keepAwake(false); return; }
      set({ detail: errText(e) });
      if (attempt === MAX_ATTEMPTS) break;
      const wait = backoffMs(attempt); set({ status: 'retrying' });
      for (let i = 0; i < wait / 500 && !cancelled; i++) await sleep(500); // wait, but stay cancellable
      if (typeof navigator !== 'undefined' && !navigator.onLine) await new Promise<void>((r) => { const h = () => { removeEventListener('online', h); r(); }; addEventListener('online', h); setTimeout(h, 30000); });
    }
  }
  release(); set({ status: 'error', error: t('ai.err.failed') }); await keepAwake(false);
}
export function cancelInstall() { cancelled = true; }
export const dismissInstall = () => { if (state.status !== 'running' && state.status !== 'retrying') set(IDLE); };
/** Called when the app starts: finishes an install that was interrupted by closing the app. */
export async function resumePending(allowMobile = false): Promise<boolean> {
  const pend = await getKV<{ id: string } | null>('ai.pending', null); if (!pend) return false;
  const m = find(pend.id); if (!m || (await loadAi()).installed[m.id]) { await setKV('ai.pending', null); return false; }
  const c = (navigator as any).connection as { type?: string; saveData?: boolean } | undefined;
  if (!navigator.onLine || (!allowMobile && (c?.type === 'cellular' || c?.saveData))) return false;
  void startInstall(m); return true;
}
