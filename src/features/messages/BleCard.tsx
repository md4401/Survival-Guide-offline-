import { useEffect, useState } from 'preact/hooks';
import { t } from '../../i18n';
import { bleSupported } from '../../lib/mesh/ble';
import { bleState, disableBle, enableBle, onBleState } from '../../lib/mesh/bleRuntime';

/** Bluetooth mesh switch (Android app only). Off by default; once on, it keeps running in the background until you turn it off. */
export function BleCard() {
  const [ok, setOk] = useState(false); const [st, setSt] = useState(bleState()); const [err, setErr] = useState('');
  useEffect(() => { void bleSupported().then(setOk); return onBleState(() => setSt(bleState())); }, []);
  if (!ok) return null;
  const toggle = async () => {
    setErr('');
    if (st.on) { await disableBle(); return; }
    try { await enableBle(); } catch (e) { const m = String((e as Error).message); setErr(t(m === 'denied' ? 'ble.denied' : m === 'off' ? 'ble.off' : 'ble.unavailable')); }
  };
  return (
    <section class="card stack"><h2>📡 {t('ble.title')}</h2><p class="muted">{t('ble.hint')}</p>
      <button class="btn primary" aria-pressed={st.on} onClick={toggle}>{st.on ? t('ble.stop') : t('ble.start')}</button>
      {st.on && <p aria-live="polite">{t('ble.peers', { n: st.peers })}</p>}{err && <p class="danger-box" role="alert">{err}</p>}
      <p class="muted">{t('ble.warn')}</p></section>
  );
}
