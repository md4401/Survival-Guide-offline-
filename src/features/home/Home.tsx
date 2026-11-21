import { t } from '../../i18n';
import { href } from '../../router';
import { useEffect, useState } from 'preact/hooks';
import { loadGuides } from '../../content/loader';
import { useUserLists } from '../guides/Search';
import { useSettings, getSettings } from '../../db/settings';
import { pick } from '../../lib/l10n';
import { onDay } from '../../lib/agenda';
import { factOfDay } from '../../lib/library';
import type { Guide } from '../../content/types';
import { getKV, db } from '../../db/dexie';
import { usePremium } from '../../components/PremiumGate';
import { dueSoon, isDue } from '../../lib/inventory';
import { loadReminders } from '../prepare/Inventory';
import { loadAi } from '../../ai/manager';
import { dayNumber } from '../../lib/clock';
import { season } from '../../lib/astro';
import { suggest } from '../../lib/suggest';
import { SCENARIO_GUIDE, type CrisisState, type ScenarioKey } from '../../lib/crisis';

export function Home() {
  const st = useSettings();
  const { favs } = useUserLists();
  const [guides, setGuides] = useState<Guide[]>([]);
  useEffect(() => { loadGuides().then((r) => setGuides(r.guides)); }, [st.locale, st.dev]);
  const [crisis, setCrisis] = useState<CrisisState | null>(null);
  useEffect(() => { getKV<CrisisState | null>('crisis', null).then(setCrisis); }, []);
  const premium = usePremium(); const [due, setDue] = useState(0);
  const [today, setToday] = useState(0);
  useEffect(() => { db.events.toArray().then((r) => setToday(onDay(r, new Date()).length)).catch(() => {}); }, []);
  useEffect(() => { if (!premium) { setDue(0); return; } (async () => setDue(dueSoon(await db.inventory.toArray()).length + (await loadReminders()).filter((r) => isDue(r)).length))().catch(() => {}); }, [premium]);
  const [hasAi, setHasAi] = useState(false);
  useEffect(() => { loadAi().then((a) => setHasAi(!!a.active)); }, []);
  const sug = suggest({ season: st.loc ? season(new Date(), st.loc.lat) : null, home: st.profile.home, kids: st.profile.kids, elderly: st.profile.elderly, pets: st.profile.pets });
  const pinned = favs.slice(0, 6).map((id) => guides.find((g) => g.id === id)).filter(Boolean) as Guide[];
  return (
    <main class="stack">
      <h1 class="sr-only">{t('app.name')}</h1>
      <a class="btn search-bar" href={href('search')}>🔍 <span>{t('explore.search')}</span></a>
      <a class="btn btn-danger btn-block help-btn" href={href('triage')}>{t('home.help')}</a>
      <a class="btn btn-block" href={href('crisis')}>{crisis ? `${t('crisis.active')}: ${t('counter.day', { n: dayNumber(crisis.start, Date.now()) })}` : t('crisis.living')}</a>
      {!st.onboarded && <a class="btn card" href={href('onboarding')}>{t('onb.banner')}</a>}
      {(today > 0 || due > 0) && <div class="grid2">
        {today > 0 && <a class="btn card" href={href('tools', 'agenda')}>🗓 {t('home.agenda', { n: today })}</a>}
        {due > 0 && <a class="btn card" href={href('inventory')}>⏰ {t('home.due', { n: due })}</a>}
      </div>}
      <div class="section-head"><h2>{t('home.quick')}</h2><a href={href('tools')}>{t('home.seeall')} ›</a></div>
      <div class="quick-row">
        <a class="btn tool" href={href('torch')}><span class="ico" aria-hidden="true">🔦</span><span>{t('home.torch')}</span></a>
        <a class="btn tool" href={href('whistle')}><span class="ico" aria-hidden="true">📣</span><span>{t('home.whistle')}</span></a>
        <a class="btn tool" href={href('numbers')}><span class="ico" aria-hidden="true">📞</span><span>{t('home.numbers')}</span></a>
        <a class="btn tool" href={href('gps')}><span class="ico" aria-hidden="true">📍</span><span>{t('home.gps')}</span></a>
        <a class="btn tool" href={href('compass')}><span class="ico" aria-hidden="true">🧭</span><span>{t('compass.title')}</span></a>
        <a class="btn tool" href={href('signal')}><span class="ico" aria-hidden="true">🆘</span><span>{t('home.sos')}</span></a>
        <a class="btn tool" href={href('circles')}><span class="ico" aria-hidden="true">👪</span><span>{t('circ.title')}</span></a>
        {hasAi ? <a class="btn tool" href={href('assistant')}><span class="ico" aria-hidden="true">🤖</span><span>{t('ai.title')}</span></a> : <a class="btn tool" href={href('prepare', 'kit', '72h')}><span class="ico" aria-hidden="true">🎒</span><span>{t('nav.prepare')}</span></a>}
      </div>
      <a class="btn card hub-card" href={href('explore')}><span class="ico" aria-hidden="true">🧭</span><b>{t('home.explore')}</b><span class="muted">{t('home.tagline')}</span></a>
      {(st.onboarded || st.loc) && <><h2>{t('suggest.title')}</h2><ul class="list">{sug.map((x) => <li><a class="btn" href={href('guide', SCENARIO_GUIDE[x.scenario as ScenarioKey])}><span style="flex:1">{t(`scenario.${x.scenario}`)}</span><span class="muted">{t('suggest.why')}: {t(x.reason)}</span></a></li>)}</ul></>}
      {pinned.length > 0 && <><h2>{t('fav.title')}</h2><ul class="list">{pinned.map((g) => <li><a class="btn" href={href('guide', g.id)}>{g.title}</a></li>)}</ul></>}
      <a class="btn poster" href={href('library')}>💡 {pick(factOfDay().text, getSettings().locale)}</a>
    </main>
  );
}
