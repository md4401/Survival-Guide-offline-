import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { t } from '../../i18n';
import { href } from '../../router';
import { getKV, setKV } from '../../db/dexie';
import { getSettings, useSettings } from '../../db/settings';
import { sunTimes } from '../../lib/astro';
import { beep, buzz, keepAwake } from '../../lib/beep';
import * as F from '../../lib/field';

const Page = ({ title, children }: { title: string; children: any }) => <main class="stack"><h1>{title}</h1>{children}</main>;
const num = (v: string) => { const n = parseFloat(v.replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const Field = ({ label, v, set, step = 'any' }: { label: string; v: string; set: (s: string) => void; step?: string }) => <label class="stack">{label}<input inputMode="decimal" type="text" value={v} onInput={(e) => set((e.target as HTMLInputElement).value)} /></label>;

/** CPR metronome: 100 to 120 beats per minute with sound, vibration and a flashing screen. */
export function CprMetronome() {
  const [bpm, setBpm] = useState(F.CPR_DEFAULT); const [on, setOn] = useState(false); const [count, setCount] = useState(0); const [flash, setFlash] = useState(false);
  const [snd, setSnd] = useState(true); const [vib, setVib] = useState(true); const [fl, setFl] = useState(true); const [cyc, setCyc] = useState(false);
  const st = useRef({ bpm, snd, vib, fl, cyc, count: 0, next: 0, id: 0 }); st.current.bpm = bpm; st.current.snd = snd; st.current.vib = vib; st.current.fl = fl; st.current.cyc = cyc;
  useEffect(() => {
    if (!on) return; let release: (() => void) | null = null; void keepAwake().then((r) => (release = r));
    const s = st.current; s.count = 0; s.next = performance.now();
    const tick = () => {
      const now = performance.now();
      if (now >= s.next) {
        s.count++; const ph = F.cprPhase(s.count, s.cyc); setCount(s.count);
        if (s.snd) beep(ph.inCycle === 1 || !s.cyc ? 880 : 660, 60); if (s.vib) buzz(35); if (s.fl) { setFlash(true); setTimeout(() => setFlash(false), 110); }
        s.next += F.beatMs(s.bpm) + (ph.breaths ? 4500 : 0); // a 4.5 s pause for the two breaths after every 30
      }
      s.id = window.setTimeout(tick, Math.max(5, Math.min(30, s.next - performance.now())));
    };
    tick(); return () => { clearTimeout(s.id); release?.(); };
  }, [on]);
  const ph = F.cprPhase(count, cyc);
  return (
    <main class="stack cpr" style={flash ? 'background:var(--neon)' : ''}>
      <h1>{t('cpr.title')}</h1>
      <p class="danger-box" role="note">{t('cpr.first')}</p>
      <button class={`btn ${on ? 'btn-danger' : 'primary'}`} style="min-block-size:9rem;font-size:2rem;border-radius:999px" onClick={() => { setOn(!on); if (on) setCount(0); }} aria-pressed={on}>{on ? `■ ${t('cpr.stop')}` : `♥ ${t('cpr.start')}`}</button>
      <div class="big-num" aria-live="off" style="text-align:center">{on ? (ph.breaths ? t('cpr.breaths') : `${cyc ? ph.inCycle : count}`) : `${bpm}`}<small class="muted"> {on ? '' : t('cpr.bpm')}</small></div>
      <label class="stack">{t('cpr.rate')}: {bpm} {t('cpr.bpm')}<input type="range" min={F.CPR_MIN} max={F.CPR_MAX} value={bpm} onInput={(e) => setBpm(F.clampBpm(Number((e.target as HTMLInputElement).value)))} aria-label={t('cpr.rate')} /></label>
      <div class="row chips">
        <label class="row"><input type="checkbox" checked={snd} onChange={(e) => setSnd((e.target as HTMLInputElement).checked)} />{t('cpr.sound')}</label>
        <label class="row"><input type="checkbox" checked={vib} onChange={(e) => setVib((e.target as HTMLInputElement).checked)} />{t('cpr.vibrate')}</label>
        <label class="row"><input type="checkbox" checked={fl} onChange={(e) => setFl((e.target as HTMLInputElement).checked)} />{t('cpr.flash')}</label>
        <label class="row"><input type="checkbox" checked={cyc} onChange={(e) => setCyc((e.target as HTMLInputElement).checked)} />{t('cpr.cycles')}</label>
      </div>
      <p class="muted">{t('cpr.note')}</p>
      <a class="btn" href={href('guide', 'firstaid.cpr')}>{t('cpr.guide')}</a><a class="btn btn-danger" href={href('numbers')}>{t('home.numbers')}</a>
    </main>
  );
}

/** Lightning distance: tap on the flash, tap again on the thunder. */
export function Lightning() {
  const [t0, setT0] = useState<number | null>(null); const [sec, setSec] = useState<number | null>(null); const [last, setLast] = useState<number | null>(null);
  const tap = () => { const now = Date.now(); if (t0 == null) { setT0(now); setSec(null); } else { const s = Math.round((now - t0) / 100) / 10; setSec(s); setT0(null); setLast(now); } };
  const lvl = sec != null ? F.lightningLevel(sec) : null; const wait = last ? Math.max(0, 30 - Math.floor((Date.now() - last) / 60000)) : null;
  return (
    <Page title={t('light.title')}>
      <p>{t('light.how')}</p>
      <button class={`btn ${t0 == null ? 'primary' : 'btn-danger'}`} style="min-block-size:8rem;font-size:1.6rem" onClick={tap}>{t0 == null ? `⚡ ${t('light.flash')}` : `🔊 ${t('light.thunder')}`}</button>
      {sec != null && <section class={`card stack ${lvl === 'danger' ? 'danger-box' : ''}`} role="status">
        <div class="big-num">{F.lightningKm(sec)} km</div><p>{t('light.result', { s: sec, mi: (F.lightningKm(sec) * 0.621).toFixed(1) })}</p>
        <b>{t(`light.advice.${lvl}`)}</b></section>}
      {last && <p class="muted">{t('light.wait', { m: wait ?? 0 })}</p>}
      <p class="muted">{t('light.rule')}</p><a class="btn" href={href('guide', 'disaster.lightning-safety')}>{t('light.guide')}</a>
    </Page>
  );
}

/** How much daylight is left: sunset calculation plus the finger method. */
export function Daylight() {
  const s = useSettings(); const [pos, setPos] = useState<{ lat: number; lon: number } | null>(s.loc ? { lat: s.loc.lat, lon: s.loc.lon } : null); const [fingers, setFingers] = useState('0'); const [now, setNow] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(i); }, []);
  useEffect(() => { if (pos || !navigator.geolocation) return; navigator.geolocation.getCurrentPosition((g) => setPos({ lat: g.coords.latitude, lon: g.coords.longitude }), () => {}, { timeout: 15000, maximumAge: 600000 }); }, []);
  const sun = useMemo(() => { if (!pos) return null; const d = new Date(now); const tries = [-1, 0, 1].map((o) => { const x = new Date(now + o * 86400000); return sunTimes(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate(), pos.lat, pos.lon); }); const sets = tries.map((x) => x.sunset?.getTime() ?? null).filter((x): x is number => x != null && x > now - 3600000).sort((a, b) => a - b); return { sunset: sets[0] ?? null, dusk: tries.map((x) => x.civilDusk?.getTime() ?? null).filter((x): x is number => x != null && x > now - 3600000).sort((a, b) => a - b)[0] ?? null, d }; }, [pos?.lat, pos?.lon, Math.floor(now / 60000)]);
  const left = F.minutesLeft(now, sun?.sunset ?? null); const adv = left != null ? F.daylightAdvice(left) : null; const fm = F.fingersToMinutes(num(fingers));
  const fmt = (n: number) => `${Math.floor(Math.abs(n) / 60)} h ${String(Math.abs(n) % 60).padStart(2, '0')} min`;
  return (
    <Page title={t('day.title')}>
      {!pos && <p class="muted">{t('day.noloc')}</p>}
      {left != null && <section class="card stack"><div class="big-num">{left > 0 ? fmt(left) : t('day.dark')}</div><p class="muted">{t('day.sunset', { time: new Date(sun!.sunset!).toLocaleTimeString(s.locale, { timeStyle: 'short' }) })}{sun?.dusk ? ` · ${t('day.dusk', { time: new Date(sun.dusk).toLocaleTimeString(s.locale, { timeStyle: 'short' }) })}` : ''}</p>
        <b>{t(`day.advice.${adv}`)}</b></section>}
      <section class="card stack"><h2>{t('day.fingers')}</h2><p class="muted">{t('day.fingers.how')}</p>
        <Field label={t('day.fingers.n')} v={fingers} set={setFingers} /><p>{t('day.fingers.res', { m: fm })}{fm ? ` (${t(`day.advice.${F.daylightAdvice(fm)}`)})` : ''}</p></section>
      <p class="muted">{t('day.note')}</p>
    </Page>
  );
}

const KINDS: F.EntryKind[] = ['tourniquet', 'medication', 'symptom', 'bleeding', 'call', 'event'];
/** Incident log: time stamps to hand over to the rescuers. */
export function Incident() {
  const s = useSettings(); const [who, setWho] = useState(''); const [list, setList] = useState<F.Entry[]>([]); const [text, setText] = useState(''); const [kind, setKind] = useState<F.EntryKind>('event'); const [now, setNow] = useState(Date.now());
  useEffect(() => { void getKV<{ who: string; list: F.Entry[] }>('incident', { who: '', list: [] }).then((r) => { setWho(r.who); setList(r.list); }); const i = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(i); }, []);
  const save = async (w: string, l: F.Entry[]) => { setWho(w); setList(l); await setKV('incident', { who: w, list: l }); };
  const add = (k: F.EntryKind, tx = '') => void save(who, [...list, { id: `${Date.now()}`, at: Date.now(), kind: k, text: tx }]);
  const label = (k: F.EntryKind) => t(`inc.k.${k}`);
  const out = F.incidentText(list, who, label, (a) => new Date(a).toLocaleString(s.locale, { dateStyle: 'short', timeStyle: 'medium' }));
  const first = list.find((e) => e.kind === 'tourniquet');
  return (
    <Page title={t('inc.title')}>
      <p class="muted">{t('inc.hint')}</p>
      <label class="stack">{t('inc.who')}<input value={who} onInput={(e) => void save((e.target as HTMLInputElement).value, list)} /></label>
      {first && <p class="danger-box" role="status">⏱ {t('inc.tq', { t: F.elapsedLabel(first.at, now) })}</p>}
      <div class="grid2">{KINDS.slice(0, 5).map((k) => <button class="btn" onClick={() => add(k)}>＋ {label(k)}</button>)}</div>
      <div class="row"><select value={kind} onChange={(e) => setKind((e.target as HTMLSelectElement).value as F.EntryKind)} aria-label={t('inc.type')}>{KINDS.map((k) => <option value={k}>{label(k)}</option>)}</select>
        <input style="flex:1" value={text} onInput={(e) => setText((e.target as HTMLInputElement).value)} placeholder={t('inc.note')} aria-label={t('inc.note')} /><button class="btn primary" onClick={() => { add(kind, text.trim()); setText(''); }}>{t('inc.add')}</button></div>
      <ul class="list">{[...list].reverse().map((e) => <li class="card"><b>{label(e.kind)}</b>{e.text ? `: ${e.text}` : ''}<br /><span class="muted">{new Date(e.at).toLocaleTimeString(s.locale, { timeStyle: 'medium' })} · {F.elapsedLabel(e.at, now)}</span> <button class="btn" aria-label={t('common.delete')} onClick={() => void save(who, list.filter((x) => x.id !== e.id))}>✕</button></li>)}</ul>
      {list.length === 0 && <p class="muted">{t('inc.none')}</p>}
      <div class="row"><button class="btn" disabled={!list.length} onClick={() => void navigator.clipboard?.writeText(out)}>⧉ {t('ai.copy')}</button>
        <button class="btn" disabled={!list.length} onClick={() => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([out], { type: 'text/plain' })); a.download = 'incident.txt'; a.click(); }}>⤓ {t('ai.export')}</button>
        <button class="btn btn-danger" disabled={!list.length} onClick={() => void save(who, [])}>{t('inc.clear')}</button></div>
    </Page>
  );
}

/** Ration plan from the water and food stock. */
export function Ration() {
  const [water, setWater] = useState('40'); const [kcal, setKcal] = useState('30000'); const [people, setPeople] = useState('2'); const [days, setDays] = useState('7');
  const r = F.rationPlan({ waterL: num(water), kcal: num(kcal), people: num(people), targetDays: num(days) });
  return (
    <Page title={t('ration.title')}>
      <p class="muted">{t('ration.hint')}</p>
      <Field label={t('ration.water')} v={water} set={setWater} /><Field label={t('ration.kcal')} v={kcal} set={setKcal} /><Field label={t('ration.people')} v={people} set={setPeople} /><Field label={t('ration.days')} v={days} set={setDays} />
      <section class="card stack" role="status"><h2>{t('ration.result')}</h2>
        <p>💧 {t('ration.waterdays', { n: r.waterDays })} · 🍲 {t('ration.fooddays', { n: r.foodDays })}</p>
        <p class={r.enough ? '' : 'danger-box'}>{r.enough ? t('ration.enough') : t('ration.short', { n: r.shortfallDays, what: t(`ration.lim.${r.limiting}`) })}</p>
        <b>{t('ration.perday', { w: r.waterPerPersonDay, k: r.kcalPerPersonDay })}</b></section>
      <p class="muted">{t('ration.review')}</p><a class="btn" href={href('prepare', 'stock')}>{t('ration.stock')}</a>
    </Page>
  );
}

/** Food safety after a power cut. */
export function FoodSafe() {
  const s = useSettings(); const [start, setStart] = useState<number | null>(null); const [area, setArea] = useState<F.FoodArea>('fridge'); const [door, setDoor] = useState(false); const [now, setNow] = useState(Date.now());
  useEffect(() => { void getKV<number | null>('foodsafe.start', null).then(setStart); const i = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(i); }, []);
  const r = start != null ? F.foodSafety(area, start, now, door) : null; const AREAS: F.FoodArea[] = ['fridge', 'freezerFull', 'freezerHalf'];
  return (
    <Page title={t('food.title')}>
      <p>{t('food.hint')}</p>
      {start == null ? <button class="btn primary" onClick={async () => { const n = Date.now(); setStart(n); await setKV('foodsafe.start', n); }}>⚡ {t('food.began')}</button>
        : <p class="muted">{t('food.since', { time: new Date(start).toLocaleString(s.locale, { dateStyle: 'short', timeStyle: 'short' }) })} <button class="btn" onClick={async () => { setStart(null); await setKV('foodsafe.start', null); }}>{t('food.reset')}</button></p>}
      <div class="row chips">{AREAS.map((a) => <button class={`btn${area === a ? ' primary' : ''}`} onClick={() => setArea(a)}>{t(`food.a.${a}`)}</button>)}</div>
      <label class="row"><input type="checkbox" checked={door} onChange={(e) => setDoor((e.target as HTMLInputElement).checked)} />{t('food.door')}</label>
      {r && <section class={`card stack ${r.status === 'over' ? 'danger-box' : ''}`} role="status"><b>{t(`food.s.${r.status}`)}</b><p>{t('food.elapsed', { h: r.elapsedH })} · {t('food.left', { h: r.hoursLeft })}</p></section>}
      <section class="card stack"><h2>{t('food.order')}</h2><ol class="steps">{['1', '2', '3', '4'].map((n) => <li>{t(`food.o.${n}`)}</li>)}</ol></section>
      <p class="danger-box">{t('food.doubt')}</p><p class="muted">{t('food.note')}</p><a class="btn" href={href('guide', 'food.food-safety-temps')}>{t('food.guide')}</a>
    </Page>
  );
}
