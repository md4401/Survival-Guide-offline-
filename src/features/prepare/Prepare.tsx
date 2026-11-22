import { t } from '../../i18n';
import { href } from '../../router';

type Item = [icon: string, key: string, route: string[]];
const SECTIONS: Array<[string, string, Item[]]> = [
  ['prep.sec.kits', 'var(--neon)', [['🎒', 'kit.title.72h', ['prepare', 'kit', '72h']], ['🚗', 'kit.title.car', ['prepare', 'kit', 'car']], ['✅', 'score.title', ['prepare', 'score']], ['🗓', 'prepare.plan72', ['prepare', 'plan72']]]],
  ['prep.sec.supplies', 'var(--teal)', [['🍚', 'prepare.stock', ['prepare', 'stock']], ['💧', 'water.title', ['prepare', 'water']], ['🔋', 'prepare.energy', ['prepare', 'energy']], ['📦', 'prepare.inventory', ['inventory']]]],
  ['prep.sec.people', 'var(--sky)', [['👪', 'prepare.family', ['prepare', 'family']], ['🩺', 'medcard.title', ['medcard']], ['🗂', 'prepare.docs', ['prepare', 'docs']], ['📝', 'notes.title', ['tools', 'notes']]]],
  ['prep.sec.learn', 'var(--teal)', [['🎓', 'learn.title', ['learn']], ['📚', 'lib.title', ['library']], ['🧰', 'tools.title', ['tools']], ['🥾', 'trail.title', ['trail']]]],
];
export function Prepare() {
  return (
    <main class="stack">
      <h1>{t('prepare.title')}</h1><p class="muted">{t('prep.intro')}</p>
      {SECTIONS.map(([title, c, items]) => (
        <section class="stack" style={`--c:${c}`}><h2>{t(title)}</h2>
          <div class="grid2">{items.map(([i, k, r]) => <a class="btn tool" href={href(...r)}><span class="ico" aria-hidden="true">{i}</span><span>{t(k)}</span></a>)}</div>
        </section>
      ))}
    </main>
  );
}
