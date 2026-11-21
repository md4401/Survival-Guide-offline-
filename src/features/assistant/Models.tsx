import { useEffect, useState } from 'preact/hooks';
import { t } from '../../i18n';
import { href } from '../../router';
import { MODELS, customModel, isValidRepo, recommendedTier, type ModelInfo } from '../../ai/models';
import { loadAi, precheck, remove, saveAi, testConnection, type AiState, type HostCheck } from '../../ai/manager';
import { startInstall, cancelInstall, dismissInstall, installState, onInstall, MAX_ATTEMPTS } from '../../ai/installer';

const mb = (n: number) => (n >= 1024 * 1048576 ? `${(n / 1073741824).toFixed(1)} GB` : `${Math.round(n / 1048576)} MB`);
const conn = () => (navigator as any).connection as { type?: string; saveData?: boolean } | undefined;

export function Models() {
  const [st, setSt] = useState<AiState | null>(null);
  const [inst, setInst] = useState(installState()); const [awake, setAwake] = useState(false);
  const active = inst.status === 'running' || inst.status === 'retrying';
  const busy = active ? { id: inst.id, p: inst.progress } : null;
  const [confirm, setConfirm] = useState<{ m: ModelInfo; bytes: number; gated: boolean } | null>(null);
  const [err, setErr] = useState(''); const [detail, setDetail] = useState(''); const [checks, setChecks] = useState<HostCheck[] | null>(null); const [testing, setTesting] = useState(false);
  const [mobileOk, setMobileOk] = useState(false);
  const [repo, setRepo] = useState('');
  useEffect(() => { loadAi().then(setSt); return onInstall(() => { setInst(installState()); if (installState().status === 'done') void loadAi().then(setSt); }); }, []);
  const ram = (navigator as any).deviceMemory as number | undefined;
  const rec = recommendedTier(ram);
  const metered = conn()?.type === 'cellular' || !!conn()?.saveData;

  const start = async (m: ModelInfo) => {
    setErr(''); setDetail('');
    if (metered && !mobileOk) { setErr(t('ai.err.mobile')); return; }
    const pre = await precheck(m);
    if (!pre.ok) { setErr(t(`ai.err.${pre.reason}`)); return; }
    setConfirm({ m, bytes: pre.bytes ?? m.approxMB * 1048576, gated: !!pre.gated });
  };
  const go = (m: ModelInfo) => { setConfirm(null); setErr(''); setDetail(''); void startInstall(m, { keepScreenOn: awake }); };
  const del = async (m: { id: string; repo: string }) => { await remove(m); setSt(await loadAi()); };
  const use = async (id: string) => { if (!st) return; const n = { ...st, active: id }; await saveAi(n); setSt(n); };
  const all = [...MODELS, ...Object.entries(st?.installed ?? {}).filter(([id]) => id.startsWith('custom:')).map(([, v]) => customModel(v.repo))];

  return (
    <main class="stack">
      <h1>{t('ai.models.title')}</h1>
      <p>{t('ai.models.intro')}</p>
      <p class="danger-box">{t('ai.privacy')}</p>
      <p class="muted">{ram ? t('ai.ram', { n: ram }) : t('ai.ram.unknown')} · {t('ai.recommended')}: {t(`tier.${rec}`)}</p>
      {metered && <label class="row"><input type="checkbox" checked={mobileOk} onChange={(e) => setMobileOk((e.target as HTMLInputElement).checked)} /><span>{t('ai.mobile')}</span></label>}
      {inst.status === 'retrying' && <p class="muted" role="status">{t('ai.retrying', { n: inst.attempt, max: MAX_ATTEMPTS })}</p>}
      {inst.status === 'error' && <p class="danger-box" role="alert">{inst.error}</p>}
      {inst.status === 'cancelled' && <p class="muted">{t('ai.cancelled')}</p>}
      {inst.status === 'done' && <p class="muted" role="status">✔ {t('ai.install.done', { name: inst.label })}</p>}
      {(inst.status === 'error' || inst.status === 'done' || inst.status === 'cancelled') && <button class="btn" onClick={dismissInstall}>{t('common.close')}</button>}
      {inst.detail && inst.status === 'error' && <p class="muted" dir="ltr" style="word-break:break-word">{t('ai.err.detail')}: {inst.detail}</p>}
      <label class="row"><input type="checkbox" checked={awake} disabled={active} onChange={(e) => setAwake((e.target as HTMLInputElement).checked)} /><span>{t('ai.keepawake')}</span></label>
      <p class="muted">{t('ai.background.hint')}</p>
      {err && <p class="danger-box" role="alert">{err}</p>}
      {detail && <p class="muted" dir="ltr" style="word-break:break-word">{t('ai.err.detail')}: {detail}</p>}
      <button class="btn" disabled={testing || !!busy} onClick={async () => { setTesting(true); setChecks(await testConnection()); setTesting(false); }}>{testing ? t('app.loading') : t('ai.test')}</button>
      {checks && <ul class="list">{checks.map((c) => <li class="row" dir="ltr"><span>{c.ok ? '✔' : '✖'}</span><span style="flex:1">{c.host}</span><span class="muted">{c.detail}</span></li>)}</ul>}
      {confirm && (
        <div class="card stack" role="alertdialog">
          <strong>{t('ai.confirm', { name: confirm.m.label, size: mb(confirm.bytes) })}</strong>
          {confirm.gated && <p class="muted">{t('ai.gated')}</p>}
          <div class="row"><button class="btn-danger" onClick={() => go(confirm.m)}>{t('ai.download')}</button><button onClick={() => setConfirm(null)}>{t('common.close')}</button></div>
        </div>
      )}
      {all.map((m) => {
        const inst = st?.installed[m.id]; const active = st?.active === m.id; const b = busy?.id === m.id ? busy : null;
        return (
          <section class="card stack" key={m.id}>
            <div class="row"><strong style="flex:1">{m.label}</strong>
              {m.tier === rec && <span class="badge badge-warn">{t('ai.recommended')}</span>}{active && <span class="badge">{t('ai.active')}</span>}</div>
            <div class="muted">{t(`tier.${m.tier}`)}{m.approxMB ? ` · ≈ ${mb(m.approxMB * 1048576)}` : ''}{m.minRamGB ? ` · ${t('ai.minram', { n: m.minRamGB })}` : ''}</div>
            {b && <div><progress max={b.p?.total || 1} value={b.p?.loaded || 0} style="inline-size:100%" aria-label={t('ai.downloading')} /><div class="muted">{b.p ? `${mb(b.p.loaded)} / ${mb(b.p.total)}` : t('app.loading')}</div>
              <button onClick={cancelInstall}>{t('ai.cancel')}</button></div>}
            {!b && (inst ? (
              <div class="row">{!active && <button onClick={() => use(m.id)}>{t('ai.use')}</button>}<button onClick={() => del(m)}>{t('ai.delete')}</button></div>
            ) : <button disabled={!!busy} onClick={() => start(m)}>{t('ai.download')}</button>)}
          </section>
        );
      })}
      <section class="card stack">
        <h2>{t('ai.custom')}</h2>
        <p class="muted">{t('ai.custom.hint')}</p>
        <input value={repo} onInput={(e) => setRepo((e.target as HTMLInputElement).value)} placeholder="owner/model-name" aria-label={t('ai.custom')} />
        <button disabled={!isValidRepo(repo) || !!busy} onClick={() => start(customModel(repo.trim()))}>{t('ai.download')}</button>
      </section>
      <a class="btn btn-block" href={href('assistant')}>{t('ai.title')}</a>
      <p class="muted">{t('ai.note')}</p>
    </main>
  );
}
