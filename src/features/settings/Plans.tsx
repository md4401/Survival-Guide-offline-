import { t } from '../../i18n';
import { FEATURES, type Area } from '../../data/plans';

const AREAS: Area[] = ['emergency', 'scenarios', 'firstaid', 'water', 'food', 'shelter', 'prepare', 'family', 'navigation', 'comms', 'almanac', 'learn', 'ai', 'tools', 'system'];
/** Informational only: everything is free. */
export function Plans() {
  return (
    <main class="stack">
      <h1>{t('plans.title')}</h1>
      <p class="danger-box">{t('plans.intro')}</p>
      {AREAS.map((a) => {
        const rows = FEATURES.filter((f) => f.area === a);
        return rows.length === 0 ? null : (
          <section class="card" key={a}><h2>{t(`plan.area.${a}`)}</h2>
            <ul class="list">{rows.map((f) => (
              <li><div class="row"><span style="flex:1">{t(`plan.f.${f.id}`)}</span>
                <span class="badge">{t('plans.free')}</span></div>
                <div class="muted">{f.vital ? `${t('plans.vital')} · ` : ''}{f.built ? t('plans.built') : t('plans.planned')}</div></li>))}</ul></section>
        );
      })}
      <p class="muted">{t('plans.rules')}</p>
    </main>
  );
}
