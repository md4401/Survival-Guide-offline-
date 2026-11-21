import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../../i18n';
import { href } from '../../router';
import { db, getKV, setKV } from '../../db/dexie';
import { useSettings } from '../../db/settings';
import { beep, buzz, keepAwake } from '../../lib/beep';
import { notifyNow, scheduleAgenda } from '../../lib/notify';
import { toUtm, formatUtm, formatDms, formatDecimal } from '../../lib/coords';
import { shrinkImage } from '../../components/SketchPad';
import { CHLORINE_WAIT_MIN } from '../../lib/water';
import { QUIZ } from '../../data/quiz';
import { pick } from '../../lib/l10n';
import { enqueue, loadSms, loadNumbers, parseNumbers, saveNumbers, smsLink, smsNative, clearSms, processQueue } from '../../lib/sms';
import { lastFix } from '../../lib/circleShare';
import * as F from '../../lib/field';

const Page = ({ title, children }: { title: string; children: any }) => <main class="stack"><h1>{title}</h1>{children}</main>;
const num = (v: string) => { const n = parseFloat(v.replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const Field = ({ label, v, set }: { label: string; v: string; set: (s: string) => void }) => <label class="stack">{label}<input inputMode="decimal" type="text" value={v} onInput={(e) => set((e.target as HTMLInputElement).value)} /></label>;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const fmtT = (ms: number, loc: string) => new Date(ms).toLocaleString(loc, { dateStyle: 'short', timeStyle: 'short' });

/** A countdown that survives leaving the screen (the end time is stored) and beeps at the end. */
function useCountdown(key: string, onTick?: (remaining: number) => void) {
  const [end, setEnd] = useState<number | null>(null); const [now, setNow] = useState(Date.now());
  useEffect(() => { void getKV<number | null>(`cd.${key}`, null).then(setEnd); }, []);
  useEffect(() => { if (end == null) return; const i = setInterval(() => { const n = Date.now(); setNow(n); onTick?.(Math.max(0, Math.round((end - n) / 1000))); }, 500); return () => clearInterval(i); }, [end]);
  const start = async (sec: number) => { const e = Date.now() + sec * 1000; setEnd(e); setNow(Date.now()); await setKV(`cd.${key}`, e); };
  const stop = async () => { setEnd(null); await setKV(`cd.${key}`, null); };
  return { remaining: end == null ? null : Math.max(0, Math.round((end - now) / 1000)), start, stop };
}

export function Chlorine() {
  const [done, setDone] = useState(false);
  const c = useCountdown('chlorine', (r) => { if (r === 0 && !done) { setDone(true); beep(880, 400); buzz([300, 100, 300]); void notifyNow(t('chl.title'), t('chl.done')); } });
  return (
    <Page title={t('chl.title')}>
      <p>{t('chl.hint', { m: CHLORINE_WAIT_MIN })}</p>
      <div class="big-num" role="timer" style="text-align:center">{c.remaining == null ? mmss(CHLORINE_WAIT_MIN * 60) : c.remaining === 0 ? t('chl.done') : mmss(c.remaining)}</div>
      {c.remaining == null || c.remaining === 0 ? <button class="btn primary" onClick={() => { setDone(false); void c.start(CHLORINE_WAIT_MIN * 60); }}>▶ {t('chl.start')}</button> : <button class="btn btn-danger" onClick={() => void c.stop()}>■ {t('cpr.stop')}</button>}
      <p class="muted">{t('chl.note')}</p><a class="btn" href={href('prepare', 'water')}>{t('chl.dose')}</a><a class="btn" href={href('guide', 'water.chlorine-home')}>{t('chl.guide')}</a>
    </Page>
  );
}

const EVAC_ITEMS = ['docs', 'meds', 'water', 'phone', 'keys', 'people', 'pets', 'shoes'];
export function EvacTimer() {
  const [checked, setChecked] = useState<string[]>([]); const [mins, setMins] = useState('10');
  const c = useCountdown('evac', (r) => { if (F.evacBeep(r)) { beep(r <= 5 ? 1200 : 700, 120); buzz(80); } });
  useEffect(() => { void getKV<string[]>('evac.checked', []).then(setChecked); }, []);
  const flip = async (k: string) => { const n = checked.includes(k) ? checked.filter((x) => x !== k) : [...checked, k]; setChecked(n); await setKV('evac.checked', n); };
  return (
    <Page title={t('evac.title')}>
      <p>{t('evac.hint')}</p>
      <div class="big-num" role="timer" style="text-align:center">{c.remaining == null ? mmss(num(mins) * 60) : c.remaining === 0 ? t('evac.go') : mmss(c.remaining)}</div>
      {c.remaining == null ? <div class="stack"><Field label={t('evac.minutes')} v={mins} set={setMins} /><button class="btn btn-danger" onClick={() => void c.start(Math.max(1, num(mins)) * 60)}>▶ {t('evac.start')}</button></div> : <button class="btn" onClick={() => void c.stop()}>■ {t('cpr.stop')}</button>}
      <ul class="list">{EVAC_ITEMS.map((k) => <li><label class="row card"><input type="checkbox" checked={checked.includes(k)} onChange={() => void flip(k)} /><span>{t(`evac.i.${k}`)}</span></label></li>)}</ul>
      <button class="btn" onClick={async () => { setChecked([]); await setKV('evac.checked', []); }}>{t('evac.reset')}</button><a class="btn" href={href('prepare', 'kit', '72h')}>{t('evac.kit')}</a>
    </Page>
  );
}

export function HikePlan() {
  const s = useSettings(); const [km, setKm] = useState('12'); const [up, setUp] = useState('600'); const [brk, setBrk] = useState('45'); const [ppl, setPpl] = useState('2'); const [kg, setKg] = useState('70'); const [wph, setWph] = useState('0.5'); const [start, setStart] = useState('08:00');
  const p = F.hikePlan({ km: num(km), ascentM: num(up), breakMin: num(brk), waterPerHourL: num(wph), people: num(ppl), bodyKg: num(kg) || undefined });
  const [h, m] = start.split(':').map(Number); const st = new Date(); st.setHours(h || 0, m || 0, 0, 0); const end = F.addHours(st.getTime(), p.totalH);
  return (
    <Page title={t('hike.title')}>
      <p class="muted">{t('hike.hint')}</p>
      <Field label={t('hike.km')} v={km} set={setKm} /><Field label={t('hike.up')} v={up} set={setUp} /><Field label={t('hike.break')} v={brk} set={setBrk} /><Field label={t('hike.people')} v={ppl} set={setPpl} /><Field label={t('hike.kg')} v={kg} set={setKg} /><Field label={t('hike.wph')} v={wph} set={setWph} />
      <label class="stack">{t('hike.start')}<input type="time" value={start} onInput={(e) => setStart((e.target as HTMLInputElement).value)} /></label>
      <section class="card stack" role="status"><h2>{t('hike.result')}</h2><p>{t('hike.time', { w: p.walkH, t: p.totalH })}</p><p>{t('hike.arrive', { time: new Date(end).toLocaleTimeString(s.locale, { timeStyle: 'short' }) })}</p><p>💧 {t('hike.water', { l: p.waterL })}</p>{p.packMaxKg != null && <p>🎒 {t('hike.pack', { kg: p.packMaxKg })}</p>}</section>
      <p class="muted">{t('hike.note')}</p><a class="btn" href={href('tools', 'daylight')}>{t('day.title')}</a>
    </Page>
  );
}

export function Headcount() {
  const [names, setNames] = useState<Array<{ n: string; here: boolean }>>([]); const [add, setAdd] = useState('');
  useEffect(() => { void getKV('headcount', []).then(setNames as any); }, []);
  const save = (n: Array<{ n: string; here: boolean }>) => { setNames(n); void setKV('headcount', n); };
  const here = names.filter((x) => x.here).length;
  return (
    <Page title={t('head.title')}>
      <p class={here === names.length && names.length ? '' : 'danger-box'} role="status" style="font-size:1.4em"><b>{here} / {names.length}</b> {t('head.present')}</p>
      <ul class="list">{names.map((x, i) => <li class="row card"><label class="row" style="flex:1"><input type="checkbox" checked={x.here} onChange={() => save(names.map((y, j) => (j === i ? { ...y, here: !y.here } : y)))} /><span>{x.n}</span></label><button class="btn" aria-label={t('common.delete')} onClick={() => save(names.filter((_, j) => j !== i))}>✕</button></li>)}</ul>
      <div class="row"><input style="flex:1" value={add} onInput={(e) => setAdd((e.target as HTMLInputElement).value)} placeholder={t('head.name')} aria-label={t('head.name')} onKeyDown={(e) => { if (e.key === 'Enter' && add.trim()) { save([...names, { n: add.trim(), here: false }]); setAdd(''); } }} /><button class="btn primary" disabled={!add.trim()} onClick={() => { save([...names, { n: add.trim(), here: false }]); setAdd(''); }}>{t('inc.add')}</button></div>
      <button class="btn" onClick={() => save(names.map((x) => ({ ...x, here: false })))}>{t('head.reset')}</button><a class="btn" href={href('tools', 'shifts')}>{t('shift.title')}</a>
    </Page>
  );
}

export function Shifts() {
  const s = useSettings(); const [names, setNames] = useState('Ana, Bruno, Carla'); const [hours, setHours] = useState('8'); const [len, setLen] = useState('120'); const [start, setStart] = useState('22:00'); const [done, setDone] = useState(false);
  const [h, m] = start.split(':').map(Number); const st = new Date(); st.setHours(h || 0, m || 0, 0, 0); if (st.getTime() < Date.now() - 3600000) st.setDate(st.getDate() + 1);
  const list = F.shiftSchedule(names.split(/[,;\n]/), st.getTime(), num(hours), num(len));
  const toAgenda = async () => { for (const x of list) await db.events.add({ title: `${t('shift.watch')}: ${x.who}`, at: x.start, note: '', repeat: 'none', dur: Math.round((x.end - x.start) / 60000) }); void scheduleAgenda(await db.events.toArray()); setDone(true); };
  return (
    <Page title={t('shift.title')}>
      <p class="muted">{t('shift.hint')}</p>
      <label class="stack">{t('shift.names')}<input value={names} onInput={(e) => setNames((e.target as HTMLInputElement).value)} /></label>
      <label class="stack">{t('shift.start')}<input type="time" value={start} onInput={(e) => setStart((e.target as HTMLInputElement).value)} /></label>
      <Field label={t('shift.hours')} v={hours} set={setHours} /><Field label={t('shift.len')} v={len} set={setLen} />
      <ul class="list">{list.map((x) => <li class="card"><b>{x.who}</b> · {new Date(x.start).toLocaleTimeString(s.locale, { timeStyle: 'short' })} – {new Date(x.end).toLocaleTimeString(s.locale, { timeStyle: 'short' })}</li>)}</ul>
      <button class="btn primary" disabled={!list.length || done} onClick={() => void toAgenda()}>{done ? t('shift.added') : t('shift.toagenda')}</button>
    </Page>
  );
}

export function Inclinometer() {
  const [a, setA] = useState<{ b: number; g: number } | null>(null); const [err, setErr] = useState(''); const [lock, setLock] = useState<number | null>(null); const ref = useRef(a); ref.current = a;
  const start = async () => {
    setErr(''); try { const D = (window as any).DeviceOrientationEvent; if (D?.requestPermission && (await D.requestPermission()) !== 'granted') { setErr(t('incl.denied')); return; } } catch { setErr(t('incl.denied')); return; }
    const h = (e: DeviceOrientationEvent) => { if (e.beta != null && e.gamma != null) setA({ b: e.beta, g: e.gamma }); }; window.addEventListener('deviceorientation', h);
    setTimeout(() => { if (!ref.current) setErr(t('incl.nosensor')); }, 2500); (start as any).off = () => window.removeEventListener('deviceorientation', h);
  };
  useEffect(() => { void start(); return () => (start as any).off?.(); }, []);
  const deg = a ? F.slopeDeg(a.b, a.g) : null;
  return (
    <Page title={t('incl.title')}>
      <p>{t('incl.hint')}</p>{err && <p class="danger-box" role="alert">{err}</p>}
      <div class="big-num" style="text-align:center" role="status">{deg != null ? `${lock ?? deg}°` : '—'}</div>
      {deg != null && <p style="text-align:center">{F.gradePct(lock ?? deg)} %</p>}
      <div class="row"><button class="btn primary" disabled={deg == null} onClick={() => setLock(lock == null ? deg : null)}>{lock == null ? t('level.lock') : t('level.reset')}</button></div>
      <p class="danger-box">{t('incl.warn')}</p><a class="btn" href={href('guide', 'disaster.landslide')}>{t('incl.guide')}</a>
    </Page>
  );
}

export function CoordConv() {
  const [la, setLa] = useState(''); const [lo, setLo] = useState(''); const [plus, setPlus] = useState('');
  const useMe = () => navigator.geolocation?.getCurrentPosition((g) => { setLa(g.coords.latitude.toFixed(6)); setLo(g.coords.longitude.toFixed(6)); }, () => {}, { timeout: 15000 });
  const fromPlus = () => { const d = F.decodePlus(plus); if (d) { setLa(d.lat.toFixed(6)); setLo(d.lon.toFixed(6)); } };
  const a = num(la), b = num(lo); const ok = !!la && !!lo && Math.abs(a) <= 90 && Math.abs(b) <= 180; const fix = { lat: a, lon: b, time: 0 };
  return (
    <Page title={t('cc.title')}>
      <p class="muted">{t('cc.hint')}</p>
      <Field label={t('cc.lat')} v={la} set={setLa} /><Field label={t('cc.lon')} v={lo} set={setLo} /><button class="btn" onClick={useMe}>📍 {t('cc.me')}</button>
      <div class="row"><input style="flex:1" value={plus} onInput={(e) => setPlus((e.target as HTMLInputElement).value)} placeholder="849VCWC8+R9" aria-label="Plus Code" dir="ltr" /><button class="btn" onClick={fromPlus}>{t('cc.fromplus')}</button></div>
      {ok && <section class="card stack" dir="ltr"><p>{t('cc.dec')}: <b>{formatDecimal(fix)}</b></p><p>DMS: <b>{formatDms(fix)}</b></p><p>UTM: <b>{formatUtm(toUtm(a, b))}</b></p><p>Plus Code: <b>{F.encodePlus(a, b)}</b></p></section>}
    </Page>
  );
}

export function Autonomy() {
  const [pct, setPct] = useState('60'); const [drain, setDrain] = useState('8'); const [bank, setBank] = useState('10000'); const [cap, setCap] = useState('4500');
  useEffect(() => { void (navigator as any).getBattery?.().then((b: any) => setPct(String(Math.round(b.level * 100)))).catch(() => {}); }, []);
  const r = F.autonomy({ batteryPct: num(pct), drainPctPerHour: num(drain), bankMah: num(bank), phoneMah: num(cap) });
  return (
    <Page title={t('auto.title')}>
      <p class="muted">{t('auto.hint')}</p>
      <Field label={t('auto.pct')} v={pct} set={setPct} /><Field label={t('auto.drain')} v={drain} set={setDrain} /><Field label={t('auto.bank')} v={bank} set={setBank} /><Field label={t('auto.cap')} v={cap} set={setCap} />
      <section class="card stack" role="status"><p>{t('auto.now', { h: r.hours })}</p><p>{t('auto.bankres', { h: r.withBankHours, p: r.extraPct })}</p></section>
      <section class="card stack"><h2>{t('auto.order')}</h2><ol class="steps">{['1', '2', '3', '4'].map((n) => <li>{t(`auto.o.${n}`)}</li>)}</ol></section>
      <p class="muted">{t('auto.note')}</p><a class="btn" href={href('guide', 'comms.low-battery')}>{t('auto.guide')}</a>
    </Page>
  );
}

export function Vitals() {
  const [taps, setTaps] = useState<number[]>([]); const [b, setB] = useState(0); const [run, setRun] = useState(false); const [left, setLeft] = useState(30);
  useEffect(() => { if (!run) return; setLeft(30); const e = Date.now() + 30000; const i = setInterval(() => { const l = Math.max(0, Math.ceil((e - Date.now()) / 1000)); setLeft(l); if (l === 0) { setRun(false); beep(660, 300); buzz(200); } }, 250); return () => clearInterval(i); }, [run]);
  const bpm = F.bpmFromTaps(taps);
  return (
    <Page title={t('vit.title')}>
      <p class="danger-box">{t('vit.warn')}</p>
      <section class="card stack"><h2>{t('vit.pulse')}</h2><p class="muted">{t('vit.pulse.how')}</p>
        <button class="btn primary" style="min-block-size:6rem;font-size:1.4rem" onClick={() => { setTaps([...taps, Date.now()].slice(-14)); buzz(20); }}>♥ {t('vit.tap')}</button>
        <div class="big-num" style="text-align:center">{bpm ?? '—'} <small class="muted">{t('cpr.bpm')}</small></div><button class="btn" onClick={() => setTaps([])}>{t('level.reset')}</button></section>
      <section class="card stack"><h2>{t('vit.breath')}</h2><p class="muted">{t('vit.breath.how')}</p>
        {!run ? <button class="btn primary" onClick={() => { setB(0); setRun(true); }}>▶ {t('vit.start30')}</button> : <button class="btn primary" style="min-block-size:6rem;font-size:1.4rem" onClick={() => { setB(b + 1); buzz(15); }}>{t('vit.breaths')}: {b} · {left}s</button>}
        {!run && b > 0 && <div class="big-num" style="text-align:center">{F.rateFromCount(b, 30)} <small class="muted">{t('vit.perMin')}</small></div>}</section>
      <p class="muted">{t('vit.ref')}</p>
    </Page>
  );
}

export function Hydration() {
  const [c, setC] = useState(2); const [hot, setHot] = useState(false); const adv = F.hydrationAdvice(c, hot); const cols = ['#f6f3c8', '#efe79a', '#e6d86a', '#d9bf3c', '#c79a20', '#a8741a', '#85521a', '#5f3a18'];
  return (
    <Page title={t('hyd.title')}>
      <p>{t('hyd.hint')}</p>
      <div class="row" role="radiogroup" aria-label={t('hyd.title')}>{cols.map((col, i) => <button class="btn" role="radio" aria-checked={c === i + 1} aria-label={`${i + 1}`} style={`background:${col};color:#000;min-inline-size:40px;flex:1;${c === i + 1 ? 'outline:3px solid var(--neon)' : ''}`} onClick={() => setC(i + 1)}>{i + 1}</button>)}</div>
      <label class="row"><input type="checkbox" checked={hot} onChange={(e) => setHot((e.target as HTMLInputElement).checked)} />{t('hyd.hot')}</label>
      <section class={`card stack ${adv === 'drinkMore' ? 'danger-box' : ''}`} role="status"><b>{t(`hyd.a.${adv}`)}</b></section>
      <p class="muted">{t('hyd.note')}</p><a class="btn" href={href('guide', 'firstaid.dehydration')}>{t('hyd.guide')}</a>
    </Page>
  );
}

export function Meds() {
  const s = useSettings(); const [name, setName] = useState(''); const [time, setTime] = useState('08:00'); const [done, setDone] = useState(0);
  const add = async () => { const [h, m] = time.split(':').map(Number); const at = new Date(); at.setHours(h || 0, m || 0, 0, 0); if (at.getTime() < Date.now()) at.setDate(at.getDate() + 1); await db.events.add({ title: `💊 ${name.trim()}`, at: at.getTime(), note: t('meds.note'), repeat: 'daily', dur: 15 }); void scheduleAgenda(await db.events.toArray()); setName(''); setDone(done + 1); };
  return (
    <Page title={t('meds.title')}>
      <p>{t('meds.hint')}</p><p class="muted">{t('meds.native')}</p>
      <label class="stack">{t('meds.name')}<input value={name} onInput={(e) => setName((e.target as HTMLInputElement).value)} /></label>
      <label class="stack">{t('meds.time')}<input type="time" value={time} onInput={(e) => setTime((e.target as HTMLInputElement).value)} /></label>
      <button class="btn primary" disabled={!name.trim()} onClick={() => void add()}>{t('meds.add')}</button>{done > 0 && <p role="status">✔ {t('meds.added', { n: done })}</p>}
      <p class="danger-box">{t('meds.warn')}</p><a class="btn" href={href('tools', 'agenda')}>{t('agenda.title')}</a><a class="btn" href={href('medcard')}>{t('medcard.title')}</a>
    </Page>
  );
}

const HOUSE = ['water', 'gas', 'power', 'extinguisher', 'firstaid', 'exit', 'other'];
export function HouseMap() {
  const [items, setItems] = useState<Array<{ k: string; where: string; img?: string }>>([]);
  useEffect(() => { void getKV('housemap', []).then(setItems as any); }, []);
  const save = (n: typeof items) => { setItems(n); void setKV('housemap', n); };
  const get = (k: string) => items.find((x) => x.k === k);
  const upd = (k: string, p: { where?: string; img?: string }) => save(get(k) ? items.map((x) => (x.k === k ? { ...x, ...p } : x)) : [...items, { k, where: '', ...p }]);
  return (
    <Page title={t('house.title')}>
      <p class="muted">{t('house.hint')}</p>
      {HOUSE.map((k) => <section class="card stack"><h2>{t(`house.k.${k}`)}</h2>
        <input value={get(k)?.where ?? ''} onInput={(e) => upd(k, { where: (e.target as HTMLInputElement).value })} placeholder={t('house.where')} aria-label={t(`house.k.${k}`)} />
        {get(k)?.img && <img src={get(k)!.img} alt={t(`house.k.${k}`)} style="max-inline-size:100%;border-radius:8px" />}
        <label class="btn">📷 {t('notes.image')}<input type="file" accept="image/*" hidden onChange={async (e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) try { upd(k, { img: await shrinkImage(f, 900) }); } catch { /* unreadable */ } }} /></label></section>)}
    </Page>
  );
}

export function Daily() {
  const day = Math.floor(Date.now() / 86400000); const q = QUIZ[day % QUIZ.length]; const loc = useSettings().locale; const [sel, setSel] = useState<number | null>(null); const [streak, setStreak] = useState(0);
  useEffect(() => { void getKV<{ day: number; n: number }>('daily', { day: 0, n: 0 }).then((r) => setStreak(r.day >= day - 1 ? r.n : 0)); }, []);
  const answer = async (i: number) => { setSel(i); if (i === q.answer) { const r = await getKV<{ day: number; n: number }>('daily', { day: 0, n: 0 }); const n = r.day === day ? r.n : r.day === day - 1 ? r.n + 1 : 1; await setKV('daily', { day, n }); setStreak(n); } };
  return (
    <Page title={t('daily.title')}>
      <p class="muted">{t('daily.hint')}</p><p><b>{pick(q.q, loc)}</b></p>
      <ul class="list">{q.options.map((o, i) => <li><button class={`btn btn-block${sel != null && i === q.answer ? ' primary' : ''}`} disabled={sel != null} onClick={() => void answer(i)}>{pick(o, loc)}</button></li>)}</ul>
      {sel != null && <section class="card stack" role="status"><b>{sel === q.answer ? t('quiz.right') : t('quiz.wrong')}</b><p>{pick(q.explain, loc)}</p>{q.guide && <a class="btn" href={href('guide', q.guide)}>{t('tree.open')}</a>}</section>}
      {streak > 0 && <p>🔥 {t('daily.streak', { n: streak })}</p>}<p class="muted">{t('daily.note')}</p><a class="btn" href={href('learn')}>{t('learn.title')}</a>
    </Page>
  );
}

export function SosSms() {
  const s = useSettings(); const [nums, setNums] = useState(''); const [note, setNote] = useState(''); const [q, setQ] = useState<Awaited<ReturnType<typeof loadSms>>>([]); const [native, setNative] = useState(false); const [msg, setMsg] = useState('');
  const refresh = async () => setQ(await loadSms());
  useEffect(() => { void loadNumbers().then(setNums); void smsNative().then(setNative); void refresh(); const i = setInterval(() => void refresh(), 5000); return () => clearInterval(i); }, []);
  const queue = async () => {
    const list = parseNumbers(nums); if (!list.length) { setMsg(t('sms.nonum')); return; } await saveNumbers(nums); setMsg('');
    const withPos = async () => { const f = lastFix(); if (f) return f; return new Promise<{ la: number; lo: number; ac: number } | null>((r) => navigator.geolocation?.getCurrentPosition((g) => r({ la: g.coords.latitude, lo: g.coords.longitude, ac: g.coords.accuracy }), () => r(null), { timeout: 12000, maximumAge: 300000 }) ?? r(null)); };
    const p = await withPos(); let batt: number | null = null; try { batt = (await (navigator as any).getBattery?.())?.level ?? null; } catch { /* no battery api */ }
    await enqueue(list, { lat: p?.la, lon: p?.lo, acc: p?.ac, batt, note: note.trim() }); await refresh(); void processQueue();
  };
  return (
    <Page title={t('sms.title')}>
      <p>{t('sms.hint')}</p><p class={native ? 'muted' : 'danger-box'}>{native ? t('sms.native') : t('sms.web')}</p>
      <label class="stack">{t('sms.numbers')}<textarea rows={2} value={nums} onInput={(e) => setNums((e.target as HTMLTextAreaElement).value)} placeholder="+55 11 99999-9999, 190" dir="ltr" /></label>
      <label class="stack">{t('sms.note')}<input value={note} onInput={(e) => setNote((e.target as HTMLInputElement).value)} /></label>
      {msg && <p class="danger-box" role="alert">{msg}</p>}
      <button class="btn btn-danger" style="min-block-size:5rem;font-size:1.3rem" onClick={() => void queue()}>🆘 {t('sms.queue')}</button>
      <section class="stack"><h2>{t('sms.queue.title')}</h2>{q.length === 0 ? <p class="muted">{t('sms.empty')}</p> : <ul class="list">{[...q].reverse().map((x) => <li class="card stack"><b dir="ltr">{x.to}</b><span class="muted">{x.sentAt ? `✔ ${t('sms.sent', { to: fmtT(x.sentAt, s.locale) })}` : `⏳ ${t('sms.waiting', { n: x.tries })}`}</span><span dir="ltr" style="word-break:break-word">{x.body}</span>{!x.sentAt && <a class="btn" href={smsLink(x.to, x.body)}>✉ {t('sms.manual')}</a>}</li>)}</ul>}
        {q.length > 0 && <button class="btn" onClick={async () => { await clearSms(); await refresh(); }}>{t('inc.clear')}</button>}</section>
      <p class="muted">{t('sms.note2')}</p>
    </Page>
  );
}
