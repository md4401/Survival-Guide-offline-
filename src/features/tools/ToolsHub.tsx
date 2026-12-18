import { useEffect, useState } from 'preact/hooks';
import { t } from '../../i18n';
import { PLAY } from '../../lib/store';
import { getKV, setKV } from '../../db/dexie';
import { href } from '../../router';

type Item = [icon: string, key: string, route: string[], id?: string];
const SECTIONS0: Array<[string, Item[]]> = [
  ['tools.sec.rescue', [['❤️', 'cpr.title', ['tools', 'cpr']], ['⚡', 'light.title', ['tools', 'lightning']], ['🌅', 'day.title', ['tools', 'daylight']], ['📋', 'inc.title', ['tools', 'incident']], ['✉️', 'sms.title', ['tools', 'sms']], ['⏱', 'evac.title', ['tools', 'evac']], ['👥', 'head.title', ['tools', 'headcount']], ['🛡', 'shift.title', ['tools', 'shifts']]]],
  ['tools.sec.supplies', [['⚖️', 'ration.title', ['tools', 'ration']], ['🧊', 'food.title', ['tools', 'foodsafe']], ['🧪', 'chl.title', ['tools', 'chlorine']], ['🔋', 'auto.title', ['tools', 'autonomy']], ['🏠', 'house.title', ['tools', 'housemap']], ['🌡️', 'hyd.title', ['tools', 'hydration']], ['📒', 'cons.title', ['tools', 'consumption']], ['🎒', 'trip.title', ['tools', 'trip']]]],
  ['tools.sec.nav', [['🥾', 'hike.title', ['tools', 'hike']], ['📐', 'incl.title', ['tools', 'inclinometer']], ['🗺️', 'cc.title', ['tools', 'coords']], ['☁️', 'key.clouds', ['learn', 'trees', 'clouds']], ['🐾', 'key.tracks', ['learn', 'trees', 'tracks']], ['✨', 'stars.title', ['tools', 'stars']]]],
  ['tools.sec.health', [['💓', 'vit.title', ['tools', 'vitals']], ['💊', 'meds.title', ['tools', 'meds']], ['⏱', 'contr.title', ['tools', 'contractions']], ['🔥', 'daily.title', ['tools', 'daily']], ['🌡️', 'lib.scales', ['library', 'scales']]]],
  ['tools.sec.emergency', [['🔦', 'home.torch', ['torch']], ['📣', 'home.whistle', ['whistle']], ['🆘', 'home.sos', ['signal']], ['📞', 'home.numbers', ['numbers']], ['📍', 'home.gps', ['gps']], ['🧭', 'compass.title', ['compass'], 'compass'], ['🥾', 'trail.title', ['trail']], ['🪪', 'medcard.title', ['medcard']], ['🤫', 'silent.title', ['silent']]]],
  ['tools.sec.measure', [['📐', 'level.title', ['tools', 'level'], 'level'], ['🔊', 'spl.title', ['tools', 'decibel'], 'decibel'], ['🧲', 'metal.title', ['tools', 'metal'], 'metal'], ['👣', 'dist.title', ['tools', 'distance'], 'distance'], ['⏱', 'timer.title', ['tools', 'timer'], 'timer'], ['🕒', 'world.clock', ['world', 'clock'], 'clock']]],
  ['tools.sec.write', [['🧮', 'calc.title', ['tools', 'calculator'], 'calc'], ['🔄', 'converter.title', ['tools', 'converter'], 'converter'], ['📝', 'notes.title', ['tools', 'notes'], 'notes'], ['🗓', 'agenda.title', ['tools', 'agenda'], 'agenda'], ['📅', 'world.calendar', ['world', 'calendar'], 'calendar'], ['🎙', 'rec.title', ['tools', 'recorder'], 'recorder'], ['📷', 'qrscan.title', ['tools', 'qrscan'], 'qrscan'], ['📡', 'morse.title', ['tools', 'morse'], 'morse']]],
];
const SECTIONS1 = SECTIONS0.map(([k, items]) => [k, items.filter((x) => !(PLAY && x[2][1] === 'sms'))] as [string, Item[]]); // the SMS SOS tool is left out of the Google Play build
const SECTIONS = [...SECTIONS1.filter(([k]) => k === 'tools.sec.emergency'), ...SECTIONS1.filter(([k]) => k !== 'tools.sec.emergency')];
const SEC_COLOR: Record<string, string> = { 'tools.sec.rescue': 'var(--danger)', 'tools.sec.emergency': 'var(--danger)', 'tools.sec.supplies': 'var(--teal)', 'tools.sec.health': 'var(--teal)', 'tools.sec.nav': 'var(--sky)', 'tools.sec.measure': 'var(--sky)', 'tools.sec.write': 'var(--neon)' };
const norm = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const rid = (r: string[]) => r.join('/');
const ALL: Array<{ sec: string; item: Item }> = SECTIONS.flatMap(([sec, items]) => items.map((item) => ({ sec, item })));
const byId = new Map(ALL.map((x) => [rid(x.item[2]), x]));

export function ToolsHub() {
  const [q, setQ] = useState(''); const [sec, setSec] = useState('all'); const [favs, setFavs] = useState<string[]>([]); const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => { getKV<string[]>('tools.favs', []).then(setFavs); getKV<string[]>('tools.recent', []).then(setRecent); }, []);
  const toggleFav = (id: string) => { const n = favs.includes(id) ? favs.filter((x) => x !== id) : [id, ...favs]; setFavs(n); void setKV('tools.favs', n); };
  const used = (id: string) => { const n = [id, ...recent.filter((x) => x !== id)].slice(0, 6); void setKV('tools.recent', n); };
  const tile = ({ sec: sc, item: [i, k, r, id] }: { sec: string; item: Item }) => {
    const key = rid(r); const on = favs.includes(key);
    return (
      <div class="tool-wrap" style={`--c:${SEC_COLOR[sc]}`} key={key}>
        <a class="btn tool" data-tool={id} href={href(...r)} onClick={() => used(key)}><span class="ico" aria-hidden="true">{i}</span><span>{t(k)}</span></a>
        <button class="fav" aria-pressed={on} aria-label={t('tools.fav')} onClick={() => toggleFav(key)}>{on ? '★' : '☆'}</button>
      </div>
    );
  };
  const searching = q.trim().length > 0; const nq = norm(q);
  const hits = ALL.filter((x) => (sec === 'all' || x.sec === sec) && (!searching || norm(t(x.item[1])).includes(nq)));
  const favItems = favs.map((f) => byId.get(f)).filter(Boolean) as typeof ALL; const recItems = recent.map((f) => byId.get(f)).filter((x) => x && !favs.includes(rid(x.item[2]))) as typeof ALL;
  const sections = SECTIONS.filter(([k]) => sec === 'all' || k === sec);
  return (
    <main class="stack"><h1>{t('tools.title')}</h1><p class="muted">{t('tools.intro')}</p>
      <label class="search-box"><span class="sr-only">{t('tools.search')}</span><input type="search" value={q} placeholder={t('tools.search')} onInput={(e) => setQ((e.target as HTMLInputElement).value)} /></label>
      <div class="chips row" role="group" aria-label={t('tools.filter')}>
        <button class={`chip ${sec === 'all' ? 'pill-on' : ''}`} aria-pressed={sec === 'all'} onClick={() => setSec('all')}>{t('tools.all')} <span class="muted">{ALL.length}</span></button>
        {SECTIONS.map(([k, items]) => <button class={`chip ${sec === k ? 'pill-on' : ''}`} aria-pressed={sec === k} style={`--c:${SEC_COLOR[k]}`} onClick={() => setSec(k)}>{t(k)} <span class="muted">{items.length}</span></button>)}
      </div>
      {searching ? (
        <section class="stack"><h2>{t('tools.results', { n: hits.length })}</h2>
          {hits.length ? <div class="grid3">{hits.map(tile)}</div> : <p class="muted">{t('tools.none')}</p>}</section>
      ) : (
        <>
          {sec === 'all' && favItems.length > 0 && <section class="stack"><h2>{t('tools.favs')}</h2><div class="grid3">{favItems.map(tile)}</div></section>}
          {sec === 'all' && recItems.length > 0 && <section class="stack"><h2>{t('tools.recent')}</h2><div class="grid3">{recItems.map(tile)}</div></section>}
          {sections.map(([title, items]) => (
            <section class="stack" style={`--c:${SEC_COLOR[title]}`}><h2>{t(title)}</h2>
              <div class="grid3">{items.map((item) => tile({ sec: title, item }))}</div>
            </section>
          ))}
          {sec === 'all' && favItems.length === 0 && <p class="muted">{t('tools.favhint')}</p>}
        </>
      )}
    </main>
  );
}
