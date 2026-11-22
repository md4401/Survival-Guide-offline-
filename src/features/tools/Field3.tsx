import { useEffect, useMemo, useState } from 'preact/hooks';
import { t } from '../../i18n';
import { getKV, setKV } from '../../db/dexie';
import { getSettings, useSettings } from '../../db/settings';
import { pick } from '../../lib/l10n';
import * as X from '../../lib/extras';

const Page = ({ title, children }: { title: string; children: any }) => <main class="stack"><h1>{title}</h1>{children}</main>;
const num = (v: string) => { const n = parseFloat(v.replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

/** Contraction timer: records start/end and shows averages. Informational only. */
export function Contractions() {
  const [list, setList] = useState<X.Contraction[]>([]); const [, tick] = useState(0);
  useEffect(() => { getKV<X.Contraction[]>('contractions', []).then(setList); }, []);
  useEffect(() => { const i = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(i); }, []);
  const save = (l: X.Contraction[]) => { setList(l); void setKV('contractions', l); };
  const open = list.length && list[list.length - 1].end == null ? list[list.length - 1] : null;
  const toggle = () => save(open ? list.map((c, i) => (i === list.length - 1 ? { ...c, end: Date.now() } : c)) : [...list, { start: Date.now() }]);
  const st = X.contractionStats(list);
  return (
    <Page title={t('contr.title')}>
      <p class="danger-box">{t('contr.note')}</p>
      <button class={`btn-block help-btn ${open ? 'btn-danger' : 'primary'}`} onClick={toggle}>{open ? t('contr.end') : t('contr.start')}</button>
      {open && <div class="big-num" role="timer">{mmss((Date.now() - open.start) / 1000)}</div>}
      <section class="card stack"><div>{t('contr.count', { n: st.count })}</div><div>{t('contr.avgdur', { t: mmss(st.avgDuration) })}</div><div>{t('contr.avgint', { t: mmss(st.avgInterval) })}</div><div>{t('contr.last', { t: mmss(st.lastInterval) })}</div></section>
      <button onClick={() => save([])}>{t('common.delete')}</button>
    </Page>
  );
}

/** Offline star map for the observer's position and time. */
export function StarMap() {
  const s = useSettings(); const [pos, setPos] = useState<{ lat: number; lon: number } | null>(s.loc ? { lat: s.loc.lat, lon: s.loc.lon } : null); const [now, setNow] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(i); }, []);
  useEffect(() => { if (pos || !navigator.geolocation) return; navigator.geolocation.getCurrentPosition((g) => setPos({ lat: g.coords.latitude, lon: g.coords.longitude }), () => {}, { timeout: 15000, maximumAge: 600000 }); }, [pos]);
  const vis = useMemo(() => (pos ? X.visibleStars(pos.lat, pos.lon, now) : []), [pos, now]);
  const R = 140; const xy = (alt: number, az: number) => { const r = R * (1 - alt / 90); const a = (az * Math.PI) / 180; return [160 + r * Math.sin(a), 160 - r * Math.cos(a)]; };
  return (
    <Page title={t('stars.title')}>
      {!pos && <p class="muted">{t('day.noloc')}</p>}
      <svg viewBox="0 0 320 320" role="img" aria-label={t('stars.title')} style="inline-size:100%;max-inline-size:26rem;margin-inline:auto;display:block;background:var(--surface-2);border-radius:50%">
        <circle cx="160" cy="160" r={R} fill="none" stroke="var(--border-strong)" /><circle cx="160" cy="160" r={R / 2} fill="none" stroke="var(--border)" stroke-dasharray="3 4" />
        {[['N', 160, 14], ['E', 306, 164], ['S', 160, 314], ['W', 14, 164]].map(([l, x, y]) => <text x={x as number} y={y as number} text-anchor="middle" fill="var(--muted)" font-size="12">{l}</text>)}
        {vis.map(({ s: st, alt, az }) => { const [x, y] = xy(alt, az); return <g><circle cx={x} cy={y} r={Math.max(1.6, 4.2 - st.mag * 0.9)} fill="var(--accent)" /><text x={x + 6} y={y + 3} fill="var(--text)" font-size="9">{st.name}</text></g>; })}
      </svg>
      <p class="muted">{t('stars.how')}</p><p class="muted">{t('stars.note')}</p>
      <ul class="list">{vis.sort((a, b) => a.s.mag - b.s.mag).slice(0, 8).map(({ s: st, alt, az }) => <li class="card">{st.name}: {Math.round(alt)}° / {Math.round(az)}°</li>)}</ul>
    </Page>
  );
}

const ACTS: X.Activity[] = ['hike', 'camp', 'road', 'boat', 'winter'];
/** Checklist generator for a trip: activity, days, people, cold. */
export function TripList() {
  const st = useSettings(); const [act, setAct] = useState<X.Activity>('hike'); const [days, setDays] = useState('2'); const [people, setPeople] = useState(String(st.profile.people)); const [cold, setCold] = useState(false);
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => { getKV<string[]>('triplist.done', []).then(setDone); }, []);
  const list = X.tripList({ activity: act, days: num(days) || 1, people: num(people) || 1, cold });
  const toggle = (id: string) => { const d = done.includes(id) ? done.filter((x) => x !== id) : [...done, id]; setDone(d); void setKV('triplist.done', d); };
  const loc = getSettings().locale;
  return (
    <Page title={t('trip.title')}>
      <div class="chips row">{ACTS.map((a) => <button class={`chip ${act === a ? 'pill-on' : ''}`} onClick={() => setAct(a)}>{t(`trip.act.${a}`)}</button>)}</div>
      <label class="stack">{t('kit.days')}<input inputMode="numeric" value={days} onInput={(e) => setDays((e.target as HTMLInputElement).value)} /></label>
      <label class="stack">{t('kit.people')}<input inputMode="numeric" value={people} onInput={(e) => setPeople((e.target as HTMLInputElement).value)} /></label>
      <label class="row"><input type="checkbox" checked={cold} onChange={() => setCold(!cold)} /><span>{t('trip.cold')}</span></label>
      <ul class="list">{list.map((x) => <li><label class="row card"><input type="checkbox" checked={done.includes(x.id)} onChange={() => toggle(x.id)} /><span>{pick(x.label, loc)}{x.unit === 'pcs' ? (x.qty > 1 ? ` × ${x.qty}` : '') : ` ${x.qty} ${t(`trip.unit.${x.unit}`)}`}</span></label></li>)}</ul>
      <p class="muted">{t('trip.note')}</p>
    </Page>
  );
}

interface Cfg { water: string; kcal: string; people: string; log: X.Use[] }
/** Consumption log against your stock, plus a simple daily crisis menu split. */
export function Consumption() {
  const st = useSettings(); const [c, setC] = useState<Cfg>({ water: '', kcal: '', people: String(st.profile.people), log: [] }); const [w, setW] = useState(''); const [k, setK] = useState('');
  useEffect(() => { getKV<Cfg | null>('consumption', null).then((x) => x && setC(x)); }, []);
  const save = (n: Cfg) => { setC(n); void setKV('consumption', n); };
  const left = X.daysLeft(num(c.water), num(c.kcal), num(c.people) || 1, c.log);
  const menu = X.crisisMenu(2000 * (num(c.people) || 1));
  return (
    <Page title={t('cons.title')}>
      <label class="stack">{t('cons.water')}<input inputMode="decimal" value={c.water} onInput={(e) => save({ ...c, water: (e.target as HTMLInputElement).value })} /></label>
      <label class="stack">{t('cons.kcal')}<input inputMode="decimal" value={c.kcal} onInput={(e) => save({ ...c, kcal: (e.target as HTMLInputElement).value })} /></label>
      <label class="stack">{t('kit.people')}<input inputMode="numeric" value={c.people} onInput={(e) => save({ ...c, people: (e.target as HTMLInputElement).value })} /></label>
      <section class="card stack"><div class="big-num">{Math.min(left.water, left.food).toFixed(1)} {t('trip.unit.days')}</div><div>{t('cons.leftw', { n: left.waterLeft.toFixed(1), d: left.water.toFixed(1) })}</div><div>{t('cons.leftf', { n: Math.round(left.kcalLeft), d: left.food.toFixed(1) })}</div></section>
      <h2>{t('cons.log')}</h2>
      <div class="row"><input inputMode="decimal" placeholder={t('cons.w')} aria-label={t('cons.w')} value={w} onInput={(e) => setW((e.target as HTMLInputElement).value)} /><input inputMode="decimal" placeholder={t('cons.k')} aria-label={t('cons.k')} value={k} onInput={(e) => setK((e.target as HTMLInputElement).value)} />
        <button class="primary" onClick={() => { save({ ...c, log: [...c.log, { at: Date.now(), water: num(w), kcal: num(k) }] }); setW(''); setK(''); }}>{t('common.add')}</button></div>
      <ul class="list">{c.log.slice().reverse().slice(0, 10).map((u) => <li class="card">{new Date(u.at).toLocaleString(st.locale)}: {u.water} L · {u.kcal} kcal</li>)}</ul>
      <h2>{t('cons.menu')}</h2><p class="muted">{t('cons.menu.how')}</p>
      <ul class="list">{menu.map((m) => <li class="card">{t('cons.meal', { n: m.meal })}: {m.kcal} kcal</li>)}</ul>
      <p class="muted">{t('cons.note')}</p>
    </Page>
  );
}
