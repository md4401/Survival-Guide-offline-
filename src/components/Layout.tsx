import type { ComponentChildren } from 'preact';
import { t } from '../i18n';
import { useEffect, useState } from 'preact/hooks';
import { href, back } from '../router';
import { applyUpdate, onUpdateChange, updateAllowed } from '../pwa';
import { installState, onInstall } from '../ai/installer';
import { Picto } from './figures/Picto';

const TABS: Array<[string, string, string]> = [
  ['home', '', 'home'], ['explore', 'explore', 'explore'], ['tools', 'tools', 'wrench'], ['prepare', 'prepare', 'bag'], ['more', 'more', 'menu'],
];
/** Which tab stays highlighted for each route. */
const TAB_OF: Record<string, string> = {
  guide: 'explore', guides: 'explore', games: 'explore', scenarios: 'explore', search: 'explore', library: 'explore', learn: 'explore', assistant: 'explore',
  compass: 'tools', gps: 'tools', torch: 'tools', whistle: 'tools', numbers: 'tools', signal: 'tools', trail: 'tools', medcard: 'tools', silent: 'tools',
  inventory: 'prepare', crisis: 'prepare',
  world: 'more', circles: 'more', messages: 'more', settings: 'more', system: 'more', plans: 'more', about: 'more', legal: 'more',
};
export const tabOf = (route: string) => (TABS.some(([, r]) => r === route) ? route : TAB_OF[route] ?? '');

export function Layout({ route, children }: { route: string; children: ComponentChildren }) {
  const [bat, setBat] = useState<{ p: number; charging: boolean } | null>(null); const [dismissed, setDismissed] = useState(0);
  useEffect(() => { let b: any; const on = () => setBat({ p: Math.round(b.level * 100), charging: !!b.charging }); (navigator as any).getBattery?.().then((x: any) => { b = x; on(); x.addEventListener('levelchange', on); x.addEventListener('chargingchange', on); }).catch(() => {}); return () => { b?.removeEventListener?.('levelchange', on); b?.removeEventListener?.('chargingchange', on); }; }, []);
  const [upd, setUpd] = useState(false); const [inst, setInst] = useState(installState());
  useEffect(() => onInstall(() => setInst(installState())), []);
  useEffect(() => { const check = () => updateAllowed().then(setUpd); check(); return onUpdateChange(check); }, [route]);
  const quiet = ['emergency', 'triage', 'crisis', 'torch', 'whistle', 'gps', 'numbers'].includes(route);
  return (
    <>
      <header class="topbar">
        {route !== '' && <button onClick={back} aria-label={t('common.back')}><span class="flip">‹</span></button>}
        <a class="brand" href={href()} aria-label={t('app.name')}><span class="logo" aria-hidden="true"><Picto id="tent" size={18} /></span><span class={route === '' ? '' : 'brand-text'}>{t('app.name')}</span></a>
        <a class="btn" href={href('search')} aria-label={t('common.search')}><Picto id="search" /></a>
        <a class="btn" href={href('settings')} aria-label={t('settings.title')}><Picto id="gear" /></a>
        <a class="btn btn-danger" href={href('emergency')}>{t('nav.emergency')}</a>
      </header>
      {bat && !bat.charging && bat.p <= 20 && bat.p < dismissed - 0 + 100 && dismissed !== bat.p && <div class="card danger-box row" role="status"><span style="flex:1">🔋 {t(bat.p <= 10 ? 'bat.critical' : 'bat.low', { p: bat.p })} <a href={href('tools', 'autonomy')}>{t('bat.more')}</a></span><button class="btn" aria-label={t('common.close')} onClick={() => setDismissed(bat.p)}>✕</button></div>}
      {upd && !quiet && <div class="card row" role="status"><span style="flex:1">{t('update.available')}</span><button onClick={() => applyUpdate()}>{t('update.apply')}</button></div>}
      {(inst.status === 'running' || inst.status === 'retrying') && route !== 'assistant' && !quiet && <a class="btn card install-bar" href={href('assistant', 'models')}>⬇ {t('ai.installing', { name: inst.label })}{inst.progress && inst.progress.total ? ` ${Math.round((inst.progress.loaded / inst.progress.total) * 100)}%` : ''}</a>}
      {children}
      <nav class="tabbar" aria-label={t('nav.main')}>
        {TABS.map(([k, r, icon]) => (
          <a href={href(...(r ? [r] : []))} aria-current={tabOf(route) === r ? 'page' : undefined}>
            <span class="tab-ico" aria-hidden="true"><Picto id={icon} /></span>
            <span>{t(`nav.${k}`)}</span>
          </a>
        ))}
      </nav>
    </>
  );
}
