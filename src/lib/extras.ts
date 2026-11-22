import type { L } from './l10n';

/* ---------- Contraction timer (informational: no thresholds, no diagnosis) ---------- */
export interface Contraction { start: number; end?: number }
export function contractionStats(list: Contraction[]) {
  const done = list.filter((c) => c.end != null).sort((a, b) => a.start - b.start);
  const durations = done.map((c) => (c.end! - c.start) / 1000);
  const intervals = list.slice().sort((a, b) => a.start - b.start).slice(1).map((c, i, arr) => (c.start - (i === 0 ? list.slice().sort((a, b) => a.start - b.start)[0].start : arr[i - 1].start)) / 1000);
  const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  return { count: done.length, avgDuration: avg(durations), avgInterval: avg(intervals), lastInterval: intervals.length ? intervals[intervals.length - 1] : 0 };
}

/* ---------- Star map ---------- */
export interface Star { name: string; ra: number; dec: number; mag: number }
/** Brightest stars: right ascension in hours, declination in degrees (J2000), apparent magnitude. */
export const STARS: Star[] = [
  { name: 'Sirius', ra: 6.752, dec: -16.716, mag: -1.46 }, { name: 'Canopus', ra: 6.399, dec: -52.696, mag: -0.74 }, { name: 'Alpha Centauri', ra: 14.66, dec: -60.834, mag: -0.27 },
  { name: 'Arcturus', ra: 14.261, dec: 19.182, mag: -0.05 }, { name: 'Vega', ra: 18.616, dec: 38.784, mag: 0.03 }, { name: 'Capella', ra: 5.278, dec: 45.998, mag: 0.08 },
  { name: 'Rigel', ra: 5.242, dec: -8.202, mag: 0.13 }, { name: 'Procyon', ra: 7.655, dec: 5.225, mag: 0.34 }, { name: 'Achernar', ra: 1.629, dec: -57.237, mag: 0.46 },
  { name: 'Betelgeuse', ra: 5.919, dec: 7.407, mag: 0.5 }, { name: 'Altair', ra: 19.846, dec: 8.868, mag: 0.77 }, { name: 'Acrux', ra: 12.443, dec: -63.099, mag: 0.76 },
  { name: 'Aldebaran', ra: 4.599, dec: 16.509, mag: 0.85 }, { name: 'Spica', ra: 13.42, dec: -11.161, mag: 0.97 }, { name: 'Antares', ra: 16.49, dec: -26.432, mag: 1.09 },
  { name: 'Pollux', ra: 7.755, dec: 28.026, mag: 1.14 }, { name: 'Fomalhaut', ra: 22.961, dec: -29.622, mag: 1.16 }, { name: 'Deneb', ra: 20.691, dec: 45.28, mag: 1.25 },
  { name: 'Mimosa', ra: 12.795, dec: -59.689, mag: 1.25 }, { name: 'Regulus', ra: 10.14, dec: 11.967, mag: 1.35 }, { name: 'Gacrux', ra: 12.519, dec: -57.113, mag: 1.64 },
  { name: 'Alioth', ra: 12.9, dec: 55.96, mag: 1.77 }, { name: 'Dubhe', ra: 11.062, dec: 61.751, mag: 1.79 }, { name: 'Alkaid', ra: 13.792, dec: 49.313, mag: 1.86 },
  { name: 'Polaris', ra: 2.53, dec: 89.264, mag: 1.98 }, { name: 'Mizar', ra: 13.399, dec: 54.925, mag: 2.23 }, { name: 'Merak', ra: 11.031, dec: 56.382, mag: 2.37 },
  { name: 'Phecda', ra: 11.897, dec: 53.695, mag: 2.44 }, { name: 'Megrez', ra: 12.257, dec: 57.033, mag: 3.31 },
];
const rad = Math.PI / 180;
/** Greenwich mean sidereal time in degrees. */
export function gmst(ms: number): number {
  const jd = ms / 86400000 + 2440587.5;
  return (((280.46061837 + 360.98564736629 * (jd - 2451545.0)) % 360) + 360) % 360;
}
/** Altitude and azimuth (degrees; azimuth from north through east) of a star for an observer. */
export function altAz(s: Star, latDeg: number, lonDeg: number, ms: number): { alt: number; az: number } {
  const lst = gmst(ms) + lonDeg; const H = (lst - s.ra * 15) * rad; const d = s.dec * rad; const f = latDeg * rad;
  const sinAlt = Math.sin(d) * Math.sin(f) + Math.cos(d) * Math.cos(f) * Math.cos(H);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt))) / rad;
  const az = Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.sin(f) * Math.cos(H)) / rad;
  return { alt, az: (az + 360) % 360 };
}
export const visibleStars = (lat: number, lon: number, ms: number) => STARS.map((s) => ({ s, ...altAz(s, lat, lon, ms) })).filter((x) => x.alt > 0);

/* ---------- Trip checklist generator ---------- */
export type Activity = 'hike' | 'camp' | 'road' | 'boat' | 'winter';
export interface Need { id: string; label: L; qty: number; unit: 'pcs' | 'L' | 'days' }
const n = (id: string, en: string, pt: string, qty: number, unit: Need['unit'] = 'pcs'): Need => ({ id, label: { en, pt }, qty, unit });
export function tripList(o: { activity: Activity; days: number; people: number; cold: boolean }): Need[] {
  const { activity, days, people, cold } = o; const pd = Math.max(1, days) * Math.max(1, people);
  const out: Need[] = [
    n('water', 'Drinking water (carry or plan to treat)', 'Água potável (leve ou planeje tratar)', pd * 2, 'L'),
    n('food', 'Ready-to-eat food', 'Comida pronta para comer', pd, 'days'),
    n('firstaid', 'First-aid kit', 'Kit de primeiros socorros', 1), n('torch', 'Torch or headlamp per person + spare batteries', 'Lanterna ou lanterna de cabeça por pessoa + pilhas extras', people),
    n('whistle', 'Whistle per person', 'Apito por pessoa', people), n('phone', 'Charged phone + power bank', 'Celular carregado + carregador portátil', people),
    n('map', 'Map or offline route and a printed trip plan left with someone', 'Mapa ou rota offline e plano de viagem impresso deixado com alguém', 1),
    n('knife', 'Knife or multi-tool', 'Faca ou canivete multiuso', 1), n('lighter', 'Lighter or matches in a waterproof bag', 'Isqueiro ou fósforos em saco à prova d’água', 2),
    n('blanket', 'Emergency blanket', 'Manta de emergência', people), n('sun', 'Sun protection and hat', 'Proteção solar e chapéu', people),
    n('meds', 'Personal medicines (taken as prescribed)', 'Remédios pessoais (usados conforme a prescrição)', people),
    n('docs', 'ID and emergency contacts', 'Documento e contatos de emergência', people),
  ];
  if (activity === 'hike') out.push(n('boots', 'Sturdy footwear and spare socks', 'Calçado firme e meias extras', people), n('rain', 'Rain jacket', 'Capa de chuva', people));
  if (activity === 'camp') out.push(n('tent', 'Tent or tarp with cord', 'Barraca ou lona com corda', 1), n('sleep', 'Sleeping bag and ground mat', 'Saco de dormir e isolante', people), n('stove', 'Stove and fuel (used outdoors only)', 'Fogareiro e combustível (usar só ao ar livre)', 1), n('pot', 'Pot and cup', 'Panela e caneca', 1));
  if (activity === 'road') out.push(n('triangle', 'Warning triangle and reflective vest', 'Triângulo e colete refletivo', 1), n('jump', 'Jump leads or jump starter', 'Cabos de bateria ou auxiliar de partida', 1), n('tools', 'Spare tyre and tools', 'Estepe e ferramentas', 1), n('charger', 'Car phone charger', 'Carregador de celular para carro', 1));
  if (activity === 'boat') out.push(n('pfd', 'Life jacket per person', 'Colete salva-vidas por pessoa', people), n('flares', 'Signalling device (flares, mirror or horn)', 'Sinalizador (foguete de mão, espelho ou buzina)', 1), n('radio', 'Waterproof radio or phone case', 'Rádio ou capa de celular à prova d’água', 1), n('bail', 'Bailer or pump', 'Balde ou bomba de esgotar', 1));
  if (activity === 'winter' || cold) out.push(n('layers', 'Warm layers, hat and gloves', 'Camadas quentes, gorro e luvas', people), n('spareclothes', 'Dry spare clothes', 'Roupas secas extras', people), n('hot', 'Insulated bottle for hot drinks', 'Garrafa térmica para bebidas quentes', 1));
  if (activity === 'winter') out.push(n('shovel', 'Small shovel', 'Pá pequena', 1), n('goggles', 'Eye protection for snow glare', 'Proteção para os olhos contra o brilho da neve', people));
  return out;
}

/* ---------- Consumption log and crisis menu ---------- */
export interface Use { at: number; water: number; kcal: number }
export function daysLeft(stockWaterL: number, stockKcal: number, people: number, log: Use[], needWaterL = 3, needKcal = 2000) {
  const perDayWater = needWaterL * people, perDayKcal = needKcal * people;
  const usedWater = log.reduce((s, x) => s + x.water, 0), usedKcal = log.reduce((s, x) => s + x.kcal, 0);
  const w = Math.max(0, stockWaterL - usedWater), k = Math.max(0, stockKcal - usedKcal);
  return { water: perDayWater ? w / perDayWater : 0, food: perDayKcal ? k / perDayKcal : 0, waterLeft: w, kcalLeft: k };
}
/** Splits the daily kcal into meals; the user fills in what is actually eaten (no invented nutrition tables). */
export function crisisMenu(kcalPerDay: number, meals = 3) { const each = Math.round(kcalPerDay / meals); return Array.from({ length: meals }, (_, i) => ({ meal: i + 1, kcal: each })); }
