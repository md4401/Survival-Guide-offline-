// Pure helpers for the field tools: CPR metronome, lightning distance, daylight left, incident log, rations, food safety
// without power, hike planning, watch shifts, Plus Codes, slope, vitals, battery and the SMS queue.

/* ---------- CPR metronome ---------- */
export const CPR_MIN = 100, CPR_MAX = 120, CPR_DEFAULT = 110;
export const clampBpm = (n: number) => Math.min(CPR_MAX, Math.max(CPR_MIN, Math.round(Number.isFinite(n) ? n : CPR_DEFAULT)));
export const beatMs = (bpm: number) => 60000 / clampBpm(bpm);
/** Position inside a 30:2 cycle. `count` is the number of compressions already given. */
export function cprPhase(count: number, cycles: boolean): { inCycle: number; breaths: boolean } {
  if (!cycles) return { inCycle: count, breaths: false };
  const c = count % 30; return { inCycle: c === 0 && count > 0 ? 30 : c, breaths: count > 0 && count % 30 === 0 };
}

/* ---------- lightning ---------- */
export const SOUND_M_PER_S = 340;
export const lightningKm = (seconds: number) => Math.round((Math.max(0, seconds) * SOUND_M_PER_S) / 100) / 10;
export type LightningLevel = 'danger' | 'warn' | 'watch';
/** 30 s ≈ 10 km. Under 30 s: shelter now. Wait 30 minutes after the last thunder before leaving shelter. */
export const lightningLevel = (seconds: number): LightningLevel => (seconds <= 30 ? 'danger' : seconds <= 60 ? 'warn' : 'watch');

/* ---------- daylight ---------- */
/** "Finger method": at arm's length one finger held under the sun is roughly 15 minutes (rough, varies with latitude). */
export const fingersToMinutes = (fingers: number) => Math.round(Math.max(0, fingers) * 15);
export const minutesToFingers = (min: number) => Math.round((Math.max(0, min) / 15) * 10) / 10;
export const minutesLeft = (now: number, sunset: number | null) => (sunset == null ? null : Math.round((sunset - now) / 60000));
export type DaylightAdvice = 'dark' | 'camp-now' | 'plan-camp' | 'continue';
export const daylightAdvice = (min: number): DaylightAdvice => (min <= 0 ? 'dark' : min <= 45 ? 'camp-now' : min <= 90 ? 'plan-camp' : 'continue');

/* ---------- incident log ---------- */
export type EntryKind = 'start' | 'tourniquet' | 'medication' | 'symptom' | 'bleeding' | 'call' | 'event';
export interface Entry { id: string; at: number; kind: EntryKind; text: string }
export const elapsedMin = (at: number, now: number) => Math.max(0, Math.floor((now - at) / 60000));
export function elapsedLabel(at: number, now: number): string { const m = elapsedMin(at, now); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; }
export function incidentText(entries: Entry[], who: string, kindLabel: (k: EntryKind) => string, fmt: (at: number) => string): string {
  const list = [...entries].sort((a, b) => a.at - b.at);
  return [who, ...list.map((e) => `${fmt(e.at)}  ${kindLabel(e.kind)}${e.text ? `: ${e.text}` : ''}`)].filter(Boolean).join('\n');
}

/* ---------- rations ---------- */
export interface RationIn { waterL: number; kcal: number; people: number; targetDays: number; waterPerDay?: number; kcalPerDay?: number }
export interface Ration { waterDays: number; foodDays: number; limiting: 'water' | 'food'; waterPerPersonDay: number; kcalPerPersonDay: number; enough: boolean; shortfallDays: number }
/** Planning values (3 L and 2,000 kcal per person per day) are placeholders that need review. */
export function rationPlan(i: RationIn): Ration {
  const p = Math.max(1, Math.floor(i.people)), d = Math.max(1, i.targetDays), w = i.waterPerDay ?? 3, k = i.kcalPerDay ?? 2000;
  const waterDays = Math.max(0, i.waterL) / (p * w), foodDays = Math.max(0, i.kcal) / (p * k);
  const days = Math.min(waterDays, foodDays);
  return { waterDays: Math.round(waterDays * 10) / 10, foodDays: Math.round(foodDays * 10) / 10, limiting: waterDays <= foodDays ? 'water' : 'food',
    waterPerPersonDay: Math.round((Math.max(0, i.waterL) / (p * d)) * 100) / 100, kcalPerPersonDay: Math.round(Math.max(0, i.kcal) / (p * d)),
    enough: days >= d, shortfallDays: Math.max(0, Math.round((d - days) * 10) / 10) };
}

/* ---------- food safety without power ---------- */
export type FoodArea = 'fridge' | 'freezerFull' | 'freezerHalf';
export const SAFE_HOURS: Record<FoodArea, number> = { fridge: 4, freezerFull: 48, freezerHalf: 24 };
export type FoodStatus = 'safe' | 'soon' | 'over';
export function foodSafety(area: FoodArea, outageStart: number, now: number, doorOpened = false) {
  const limit = SAFE_HOURS[area] * (doorOpened ? 0.5 : 1); const elapsedH = Math.max(0, (now - outageStart) / 3600000);
  const left = Math.max(0, limit - elapsedH);
  return { elapsedH: Math.round(elapsedH * 10) / 10, hoursLeft: Math.round(left * 10) / 10, status: (elapsedH >= limit ? 'over' : left <= limit * 0.25 ? 'soon' : 'safe') as FoodStatus };
}

/* ---------- hike planning ---------- */
/** Naismith's rule: 5 km per hour plus one hour for every 600 m of ascent. */
export const naismithHours = (km: number, ascentM: number) => Math.max(0, km) / 5 + Math.max(0, ascentM) / 600;
export function hikePlan(i: { km: number; ascentM: number; breakMin?: number; waterPerHourL?: number; people?: number; bodyKg?: number }) {
  const walk = naismithHours(i.km, i.ascentM), total = walk + (i.breakMin ?? 0) / 60, wph = i.waterPerHourL ?? 0.5, p = Math.max(1, i.people ?? 1);
  return { walkH: Math.round(walk * 10) / 10, totalH: Math.round(total * 10) / 10, waterL: Math.round(total * wph * p * 10) / 10,
    packMaxKg: i.bodyKg ? Math.round(i.bodyKg * 0.2 * 10) / 10 : null };
}
export const addHours = (t: number, h: number) => t + h * 3600000;

/* ---------- watch shifts ---------- */
export interface Shift { who: string; start: number; end: number }
export function shiftSchedule(names: string[], start: number, totalHours: number, shiftMin: number): Shift[] {
  const n = names.filter((x) => x.trim()); if (!n.length || shiftMin <= 0 || totalHours <= 0) return [];
  const out: Shift[] = []; const end = start + totalHours * 3600000; const len = shiftMin * 60000;
  for (let t = start, i = 0; t < end; t += len, i++) out.push({ who: n[i % n.length], start: t, end: Math.min(end, t + len) });
  return out;
}

/* ---------- Plus Codes (Open Location Code, 10 digits) ---------- */
const OLC = '23456789CFGHJMPQRVWX';
export function encodePlus(lat: number, lon: number): string {
  const la = Math.min(89.999999, Math.max(-90, lat)); const lo = ((((lon + 180) % 360) + 360) % 360) - 180;
  let a = Math.floor((la + 90) * 8000 + 1e-7), b = Math.floor((lo + 180) * 8000 + 1e-7); const la5: number[] = [], lo5: number[] = [];
  for (let i = 0; i < 5; i++) { la5.unshift(a % 20); lo5.unshift(b % 20); a = Math.floor(a / 20); b = Math.floor(b / 20); }
  const chars = la5.flatMap((x, i) => [OLC[x], OLC[lo5[i]]]); return `${chars.slice(0, 8).join('')}+${chars.slice(8).join('')}`;
}
export function decodePlus(code: string): { lat: number; lon: number } | null {
  const c = code.trim().toUpperCase().replace('+', ''); if (c.length !== 10 || [...c].some((x) => !OLC.includes(x))) return null;
  let a = 0, b = 0; for (let i = 0; i < 10; i += 2) { a = a * 20 + OLC.indexOf(c[i]); b = b * 20 + OLC.indexOf(c[i + 1]); }
  return { lat: a / 8000 - 90 + 1 / 16000, lon: b / 8000 - 180 + 1 / 16000 };
}

/* ---------- slope ---------- */
/** Angle between a phone lying on the slope and the horizontal plane, from beta/gamma tilt (degrees). */
export function slopeDeg(beta: number, gamma: number): number {
  const r = Math.PI / 180; return Math.round((Math.acos(Math.min(1, Math.max(-1, Math.cos(beta * r) * Math.cos(gamma * r)))) / r) * 10) / 10;
}
export const gradePct = (deg: number) => Math.round(Math.tan((deg * Math.PI) / 180) * 1000) / 10;

/* ---------- vitals by tapping ---------- */
/** Beats per minute from tap timestamps (ms): the average gap of the last taps. */
export function bpmFromTaps(taps: number[]): number | null {
  const t = taps.slice(-12); if (t.length < 4) return null; const gaps = t.slice(1).map((x, i) => x - t[i]).filter((g) => g > 200 && g < 2500);
  if (gaps.length < 3) return null; return Math.round(60000 / (gaps.reduce((s, g) => s + g, 0) / gaps.length));
}
export const rateFromCount = (count: number, seconds: number) => (seconds > 0 ? Math.round((count * 60) / seconds) : 0);

/* ---------- hydration by urine colour ---------- */
export type Hydration = 'ok' | 'drink' | 'drinkMore';
/** Colour scale 1 (pale) to 8 (dark brown). Hot weather or hard work moves the thresholds down by one. */
export const hydrationAdvice = (color: number, hot: boolean): Hydration => { const c = color + (hot ? 1 : 0); return c <= 3 ? 'ok' : c <= 5 ? 'drink' : 'drinkMore'; };

/* ---------- phone battery ---------- */
export function autonomy(i: { batteryPct: number; drainPctPerHour: number; bankMah?: number; phoneMah?: number }) {
  const d = Math.max(0.1, i.drainPctPerHour); const now = Math.max(0, i.batteryPct) / d;
  const extraPct = i.bankMah && i.phoneMah ? ((i.bankMah * 0.7) / i.phoneMah) * 100 : 0;
  return { hours: Math.round(now * 10) / 10, withBankHours: Math.round(((Math.max(0, i.batteryPct) + extraPct) / d) * 10) / 10, extraPct: Math.round(extraPct) };
}
/** Seconds at which the evacuation timer beeps. */
export const evacBeep = (remaining: number) => [300, 120, 60, 30, 10, 5, 4, 3, 2, 1].includes(remaining);

/* ---------- SOS by SMS queue ---------- */
export interface SmsItem { id: string; to: string; body: string; at: number; tries: number; lastTry?: number; sentAt?: number }
export const pendingSms = (q: SmsItem[]) => q.filter((x) => !x.sentAt);
export const nextSms = (q: SmsItem[], now: number, gapMs = 60000): SmsItem | null => pendingSms(q).find((x) => !x.lastTry || now - x.lastTry >= gapMs) ?? null;
export const sosBody = (opts: { name?: string; lat?: number; lon?: number; acc?: number; batt?: number | null; note?: string }): string => {
  const pos = opts.lat != null && opts.lon != null ? `${opts.lat.toFixed(5)},${opts.lon.toFixed(5)}${opts.acc ? ` ±${Math.round(opts.acc)}m` : ''} https://maps.google.com/?q=${opts.lat.toFixed(5)},${opts.lon.toFixed(5)}` : '';
  return ['SOS', opts.name, pos, opts.batt != null ? `Bat ${Math.round(opts.batt * 100)}%` : '', opts.note].filter(Boolean).join(' | ').slice(0, 300);
};
