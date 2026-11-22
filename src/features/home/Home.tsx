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
import { Picto } from '../../components/figures/Picto';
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
      <a class="hero" href={href('triage')}><b>{t('home.help')}</b><span>{t('home.hero.sub')}</span><Picto id="sos" size={120} /></a>
      <div class="status-row">
        <span class="status"><span class="dot" aria-hidden="true" />{t('home.offline')}</span>
        <a class="status" href={href('crisis')}>{crisis ? `${t('crisis.active')}: ${t('counter.day', { n: dayNumber(crisis.start, Date.now()) })}` : t('crisis.living')}</a>
        {today > 0 && <a class="status" href={href('tools', 'agenda')}>🗓 {t('home.agenda', { n: today })}</a>}
        {due > 0 && <a class="status" href={href('inventory')}>⏰ {t('home.due', { n: due })}</a>}
      </div>
      <a class="btn search-bar" href={href('search')}><Picto id="search" /> <span>{t('explore.search')}</span></a>
      {!st.onboarded && <a class="btn card" href={href('onboarding')}>{t('onb.banner')}</a>}
      <div class="section-head"><h2>{t('home.quick')}</h2><a href={href('tools')}>{t('home.seeall')} <span class="flip">›</span></a></div>
      <div class="quick-row">
        <a class="btn tool" style="--c:var(--neon)" href={href('torch')}><span class="ico" aria-hidden="true">🔦</span><span>{t('home.torch')}</span></a>
        <a class="btn tool" style="--c:var(--neon)" href={href('whistle')}><span class="ico" aria-hidden="true">📣</span><span>{t('home.whistle')}</span></a>
        <a class="btn tool" style="--c:var(--danger)" href={href('numbers')}><span class="ico" aria-hidden="true">📞</span><span>{t('home.numbers')}</span></a>
        <a class="btn tool" style="--c:var(--sky)" href={href('gps')}><span class="ico" aria-hidden="true">📍</span><span>{t('home.gps')}</span></a>
        <a class="btn tool" style="--c:var(--sky)" href={href('compass')}><span class="ico" aria-hidden="true">🧭</span><span>{t('compass.title')}</span></a>
        <a class="btn tool" style="--c:var(--danger)" href={href('signal')}><span class="ico" aria-hidden="true">🆘</span><span>{t('home.sos')}</span></a>
        <a class="btn tool" style="--c:var(--teal)" href={href('circles')}><span class="ico" aria-hidden="true">👪</span><span>{t('circ.title')}</span></a>
        {hasAi ? <a class="btn tool" style="--c:var(--teal)" href={href('assistant')}><span class="ico" aria-hidden="true">🤖</span><span>{t('ai.title')}</span></a> : <a class="btn tool" style="--c:var(--teal)" href={href('prepare', 'kit', '72h')}><span class="ico" aria-hidden="true">🎒</span><span>{t('nav.prepare')}</span></a>}
      </div>
      <div class="grid2">
        <a class="btn hub-card hub-danger" href={href('scenarios')}><span class="ico" aria-hidden="true">⚠️</span><b>{t('nav.scenarios')}</b><span class="muted">{t('explore.scenarios.sub')}</span></a>
        <a class="btn hub-card" style="--c:var(--teal)" href={href('guides')}><span class="ico" aria-hidden="true">📖</span><b>{t('nav.guides')}</b><span class="muted">{t('explore.guides.sub')}</span></a>
      </div>
      {(st.onboarded || st.loc) && <><h2>{t('suggest.title')}</h2><ul class="list">{sug.map((x) => <li><a class="btn row-link" href={href('guide', SCENARIO_GUIDE[x.scenario as ScenarioKey])}><span class="grow"><b>{t(`scenario.${x.scenario}`)}</b><span class="muted">{t('suggest.why')}: {t(x.reason)}</span></span><span class="chev flip" aria-hidden="true">›</span></a></li>)}</ul></>}
      {pinned.length > 0 && <><h2>{t('fav.title')}</h2><ul class="list">{pinned.map((g) => <li><a class="btn" href={href('guide', g.id)}>⭐ {g.title}</a></li>)}</ul></>}
      <h2>{t('home.fact')}</h2>
      <a class="btn poster" href={href('library')}><span class="ico" aria-hidden="true">💡</span><span>{pick(factOfDay().text, getSettings().locale)}</span></a>
    </main>
  );
}
