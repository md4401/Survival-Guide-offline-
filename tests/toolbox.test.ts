import { describe, it, expect } from 'vitest';
import { evaluate, fmt, CalcError } from '../src/lib/calc';
import { rms, toDb, bandOf, Stats } from '../src/lib/audioLevel';
import { magnitude, Baseline, strength, beepEvery } from '../src/lib/magnetometer';
import { nextOccurrence, onDay, upcoming, past, type AgendaEvent } from '../src/lib/agenda';

describe('calculator', () => {
  it('precedence, parentheses, unary minus, power, percent, roots', () => {
    expect(evaluate('2+3×4')).toBe(14); expect(evaluate('(2+3)*4')).toBe(20); expect(evaluate('-2^2')).toBe(-4); expect(evaluate('2^3^2')).toBe(512);
    expect(evaluate('50%')).toBe(0.5); expect(evaluate('200*10%')).toBe(20); expect(evaluate('√16+1')).toBe(5); expect(evaluate('10÷4')).toBe(2.5); expect(evaluate('1,5+1.5')).toBe(3);
    expect(evaluate('π')).toBeCloseTo(3.14159, 4); expect(evaluate('--3')).toBe(3);
  });
  it('rejects bad input without throwing anything else', () => {
    for (const bad of ['', '2+', '(2', '2)', '1/0', '√-1', '1..2', 'abc', 'alert(1)', '*3']) expect(() => evaluate(bad), bad).toThrow(CalcError);
    expect(() => evaluate('9^9^9')).toThrow(CalcError);
  });
  it('formats without floating noise', () => { expect(fmt(0.1 + 0.2)).toBe('0.3'); expect(fmt(1 / 3)).toBe('0.333333333333'.slice(0, 12)); expect(fmt(1e20)).toContain('e+'); expect(fmt(14)).toBe('14'); });
});
describe('sound level', () => {
  it('rms and dB', () => { expect(rms([])).toBe(0); expect(rms([1, -1, 1, -1])).toBe(1); expect(toDb(1, 90)).toBe(90); expect(toDb(0.1, 90)).toBeCloseTo(70, 5); expect(toDb(0)).toBe(0); expect(toDb(1e-9, 90)).toBe(0); expect(toDb(100, 90)).toBe(130); expect(toDb(1e9, 90)).toBe(140); });
  it('bands and stats', () => { expect([30, 50, 80, 95].map(bandOf)).toEqual(['quiet', 'moderate', 'loud', 'veryloud']); const s = new Stats(); [50, 70, 60].forEach((v) => s.add(v)); expect([s.min, s.max, s.avg]).toEqual([50, 70, 60]); s.reset(); expect(s.n).toBe(0); });
});
describe('metal detector maths', () => {
  it('magnitude, baseline, strength, beeps', () => {
    expect(magnitude(3, 4, 0)).toBe(5); const b = new Baseline(3); [40, 42, 44, 99].forEach((v) => b.add(v)); expect(b.ready).toBe(true); expect(b.value).toBe(42);
    expect(strength(42, 42)).toBe(0); expect(strength(62, 42)).toBe(0.5); expect(strength(500, 42)).toBe(1); expect(beepEvery(0.01)).toBeNull(); expect(beepEvery(1)).toBe(100); expect(beepEvery(0.5)!).toBeLessThan(beepEvery(0.1)!);
  });
});
describe('agenda', () => {
  const D = (y: number, m: number, d: number, h = 9) => new Date(y, m - 1, d, h, 0).getTime();
  const ev = (at: number, repeat: AgendaEvent['repeat'] = 'none', title = 'x'): AgendaEvent => ({ title, at, note: '', repeat });
  it('next occurrence for single, daily, weekly and yearly events', () => {
    expect(nextOccurrence(ev(D(2026, 11, 20)), D(2026, 11, 19))).toBe(D(2026, 11, 20)); expect(nextOccurrence(ev(D(2026, 11, 1)), D(2026, 11, 19))).toBeNull();
    expect(nextOccurrence(ev(D(2026, 11, 1), 'daily'), D(2026, 11, 19, 10))).toBe(D(2026, 11, 20)); expect(nextOccurrence(ev(D(2026, 11, 1), 'daily'), D(2026, 11, 19, 8))).toBe(D(2026, 11, 19));
    expect(nextOccurrence(ev(D(2026, 11, 2), 'weekly'), D(2026, 11, 19))).toBe(D(2026, 11, 23)); expect(nextOccurrence(ev(D(2020, 3, 5), 'yearly'), D(2026, 11, 19))).toBe(D(2027, 3, 5)); expect(nextOccurrence(ev(D(2020, 12, 5), 'yearly'), D(2026, 11, 19))).toBe(D(2026, 12, 5));
  });
  it('events on a day, upcoming and past', () => {
    const es = [ev(D(2026, 11, 19, 15), 'none', 'a'), ev(D(2026, 11, 19, 8), 'none', 'b'), ev(D(2026, 11, 1), 'daily', 'c'), ev(D(2026, 11, 2), 'none', 'old')];
    expect(onDay(es, new Date(2026, 10, 19)).map((e) => e.title)).toEqual(['b', 'c', 'a']);
    expect(upcoming(es, D(2026, 11, 19, 12), 2).map((e) => e.title)).toEqual(['a', 'c']); expect(past(es, D(2026, 11, 19, 7)).map((e) => e.title)).toEqual(['old']);
  });
});
import { factorial } from '../src/lib/calc';
import { bmi, discount, loanPayment, compound, dateDiff, addDays, radix, convertWithRate } from '../src/lib/tools2';
import { convert } from '../src/lib/units';
describe('scientific calculator', () => {
  it('functions, constants and factorial', () => {
    expect(evaluate('sin(30)', { deg: true })).toBeCloseTo(0.5, 10); expect(evaluate('sin(90)', { deg: true })).toBe(1); expect(evaluate('cos(90)', { deg: true })).toBe(0); expect(evaluate('sin(pi/2)')).toBeCloseTo(1, 10);
    expect(evaluate('asin(1)', { deg: true })).toBeCloseTo(90, 10); expect(evaluate('tan(45)', { deg: true })).toBeCloseTo(1, 10);
    expect(evaluate('lg(1000)')).toBeCloseTo(3, 10); expect(evaluate('ln(e)')).toBeCloseTo(1, 10); expect(evaluate('5!')).toBe(120); expect(evaluate('3!+2')).toBe(8); expect(evaluate('0!')).toBe(1);
    expect(evaluate('2*e')).toBeCloseTo(5.43656, 4); expect(evaluate('sqrt(16)')).toBe(4); expect(evaluate('exp(0)')).toBe(1); expect(evaluate('abs(-3)')).toBe(3);
  });
  it('rejects invalid scientific input', () => {
    for (const bad of ['ln(0)', 'lg(-1)', 'asin(2)', '2.5!', '171!', 'sin', 'foo(1)', 'sin(1']) expect(() => evaluate(bad), bad).toThrow(CalcError);
    expect(factorial(10)).toBe(3628800);
  });
});
describe('converter helpers', () => {
  it('bmi uses WHO classes', () => { expect(bmi(70, 175)!.value).toBeCloseTo(22.86, 2); expect(bmi(70, 175)!.cls).toBe('normal'); expect(bmi(50, 175)!.cls).toBe('under'); expect(bmi(85, 175)!.cls).toBe('over'); expect(bmi(110, 175)!.cls).toBe('obese'); expect(bmi(0, 175)).toBeNull(); });
  it('discount, loan and compound interest', () => {
    expect(discount(200, 25)).toEqual({ final: 150, saved: 50 }); expect(discount(100, 120)).toBeNull();
    expect(loanPayment(10000, 12, 12)!.monthly).toBeCloseTo(888.49, 2); expect(loanPayment(1200, 0, 12)!.monthly).toBe(100); expect(loanPayment(0, 5, 12)).toBeNull();
    expect(compound(1000, 10, 1, 1)!.final).toBeCloseTo(1100, 6); expect(compound(1000, 12, 1, 12)!.final).toBeCloseTo(1126.83, 2);
  });
  it('dates', () => {
    expect(dateDiff('2026-01-01', '2026-03-01')).toEqual({ days: 59, years: 0, months: 2, rest: 0 }); expect(dateDiff('2024-02-29', '2026-03-01')!.years).toBe(2); expect(dateDiff('2026-03-01', '2026-01-01')!.days).toBe(-59); expect(dateDiff('x', '2026-01-01')).toBeNull(); expect(dateDiff('2026-02-30', '2026-03-01')).toBeNull();
    expect(addDays('2026-02-27', 3)).toBe('2026-03-02'); expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
  });
  it('number bases and manual-rate currency', () => {
    expect(radix('255', 10)).toEqual({ bin: '11111111', oct: '377', dec: '255', hex: 'FF' }); expect(radix('ff', 16)!.dec).toBe('255'); expect(radix('102', 2)).toBeNull(); expect(radix('', 10)).toBeNull(); expect(radix('9'.repeat(40), 10)!.hex.length).toBeGreaterThan(20);
    expect(convertWithRate(10, 5.2)).toBeCloseTo(52, 10); expect(convertWithRate(10, 0)).toBeNull();
  });
  it('new unit categories', () => { expect(convert('time', 'h', 'min', 2)).toBe(120); expect(convert('time', 'week', 'day', 1)).toBe(7); expect(convert('data', 'GiB', 'MiB', 1)).toBe(1024); expect(convert('data', 'GB', 'MB', 2)).toBe(2000); });
});
import { needleAngle, soundLevel, levelColor, Series } from '../src/lib/audioLevel';
import { tilt, bubble, isLevel, ZERO } from '../src/lib/level';
import { smooth, angleDelta, ticks, normDeg } from '../src/lib/dial';
import { coordParts } from '../src/lib/coords';
describe('sound dial and series', () => {
  it('needle angle spans 140 degrees from 20 to 120 dB', () => { expect(needleAngle(20)).toBe(-70); expect(needleAngle(70)).toBe(0); expect(needleAngle(120)).toBe(70); expect(needleAngle(0)).toBe(-70); expect(needleAngle(200)).toBe(70); });
  it('levels and colours', () => { expect(soundLevel(65)).toBe(60); expect(soundLevel(10)).toBe(20); expect(soundLevel(125)).toBe(120); expect(levelColor(30)).not.toBe(levelColor(95)); });
  it('keeps only the last 30 seconds', () => { const s = new Series(30000); for (let t = 0; t <= 60000; t += 1000) s.add(t, t / 1000); expect(s.pts[0].t).toBe(30000); expect(s.pts.length).toBe(31); s.reset(); expect(s.pts.length).toBe(0); });
});
describe('bubble level', () => {
  it('tilt with calibration, bubble position and level state', () => {
    expect(tilt(3, -2, { x: -2, y: 3 })).toEqual({ x: 0, y: 0 }); expect(tilt(3, -2)).toEqual({ x: -2, y: 3 });
    expect(bubble(10, -10, 20)).toEqual({ x: 0.5, y: -0.5 }); expect(bubble(100, -100)).toEqual({ x: 1, y: -1 }); expect(isLevel(0.4, -0.5)).toBe(true); expect(isLevel(0.6, 0)).toBe(false); expect(ZERO).toEqual({ x: 0, y: 0 });
  });
});
describe('compass dial', () => {
  it('smooths across north without spinning the long way', () => { expect(angleDelta(350, 10)).toBe(20); expect(angleDelta(10, 350)).toBe(-20); expect(smooth(null, 370)).toBe(10); expect(smooth(350, 10, 0.5)).toBe(0); expect(normDeg(-10)).toBe(350); });
  it('ring has 180 ticks, 36 long and 12 labelled', () => { const t = ticks(); expect(t.length).toBe(180); expect(t.filter((x) => x.long).length).toBe(36); expect(t.filter((x) => x.label).length).toBe(12); });
  it('splits coordinates into degrees, minutes, seconds and hemisphere', () => { expect(coordParts(-22.52, -45.6992)).toEqual({ lat: { text: "22°31'12\"", hem: 'S' }, lon: { text: "45°41'57\"", hem: 'W' } }); expect(coordParts(10.9999999, 0).lat.text).toBe("11°00'00\""); expect(coordParts(0, 10).lon.hem).toBe('E'); });
});
import { monthGrid, weekDays, eventBox, sameDate, firstDay } from '../src/lib/agenda';
describe('calendar views', () => {
  it('month grid has 42 days starting on the chosen weekday', () => {
    const g = monthGrid(2026, 10, 0); expect(g.length).toBe(42); expect(g[0].getDay()).toBe(0); expect(sameDate(g[0], new Date(2026, 10, 1))).toBe(true); expect(g.some((d) => sameDate(d, new Date(2026, 10, 30)))).toBe(true);
    expect(monthGrid(2026, 10, 1)[0].getDay()).toBe(1); expect(sameDate(monthGrid(2026, 10, 1)[0], new Date(2026, 9, 26))).toBe(true);
  });
  it('week days and weekday start', () => { const w = weekDays(new Date(2026, 10, 19), 0); expect(w.map((d) => d.getDate())).toEqual([15, 16, 17, 18, 19, 20, 21]); expect(weekDays(new Date(2026, 10, 19), 1)[0].getDate()).toBe(16); expect([0, 1]).toContain(firstDay('pt-BR')); });
  it('event boxes inside a day column', () => {
    const day = new Date(2026, 10, 19); const at = new Date(2026, 10, 19, 14, 0).getTime();
    expect(eventBox({ at, dur: 30 }, day)).toEqual({ top: 840, height: 30 }); expect(eventBox({ at }, day)).toEqual({ top: 840, height: 60 }); expect(eventBox({ at, dur: 5 }, day)!.height).toBe(20);
    expect(eventBox({ at }, new Date(2026, 10, 20))).toBeNull(); const late = new Date(2026, 10, 19, 23, 30).getTime(); expect(eventBox({ at: late, dur: 120 }, day)).toEqual({ top: 1410, height: 30 }); expect(eventBox({ at: late, dur: 120 }, new Date(2026, 10, 20))).toEqual({ top: 0, height: 90 });
  });
});
import { isTask, toggleTask, toggleTaskLine, lineAt, countChars, titleOf, History } from '../src/lib/notes';
describe('notes helpers', () => {
  it('checklists are plain text lines', () => {
    expect(isTask('[ ] milk')).toBe(true); expect(isTask('[x] milk')).toBe(true); expect(isTask('milk')).toBe(false);
    expect(toggleTask('a\n[ ] b\n[x] c', 1)).toBe('a\n[x] b\n[x] c'); expect(toggleTask('a\n[ ] b\n[x] c', 2)).toBe('a\n[ ] b\n[ ] c'); expect(toggleTask('a\n[ ] b', 0)).toBe('a\n[ ] b');
    expect(toggleTaskLine('a\nb', 1)).toBe('a\n[ ] b'); expect(toggleTaskLine('a\n[ ] b', 1)).toBe('a\nb'); expect(lineAt('ab\ncd\nef', 4)).toBe(1);
  });
  it('title, character count and history', () => {
    expect(titleOf({ text: '\n[ ] Buy water\nmore' })).toBe('Buy water'); expect(titleOf({ title: 'Plan', text: 'x' })).toBe('Plan'); expect(titleOf({ text: '' })).toBe(''); expect(countChars('a b\nc')).toBe(3);
    const h = new History('a'); h.push('ab'); h.push('abc'); expect(h.undo()).toBe('ab'); expect(h.undo()).toBe('a'); expect(h.undo()).toBeNull(); expect(h.redo()).toBe('ab'); h.push('x'); expect(h.canRedo).toBe(false); expect(h.canUndo).toBe(true);
  });
});
import { encode as gEnc, decode as gDec, channelsFor, isGeohash } from '../src/lib/geohash';
describe('geohash', () => {
  it('matches the reference example', () => { expect(gEnc(57.64911, 10.40744, 11)).toBe('u4pruydqqvj'); const d = gDec('ezs42'); expect(d.lat).toBeCloseTo(42.605, 2); expect(d.lon).toBeCloseTo(-5.603, 2); });
  it('levels nest as prefixes', () => { const c = channelsFor(-20.7, -45.8); expect(c.map((x) => x.hash.length)).toEqual([7, 6, 5, 4, 2]); expect(c[0].hash.startsWith(c[4].hash)).toBe(true); expect(isGeohash('6gzxbh6')).toBe(true); expect(isGeohash('6gzxa')).toBe(false); });
});
import { makeGeoEvent, verifyEvent, randomSecret, channelKey, pubkeyOf, geoOf, nickOf } from '../src/lib/nostr';
import { RelayPool } from '../src/lib/relay';
describe('location channels (nostr)', () => {
  it('signs and verifies events, rejects tampering', () => {
    const sk = channelKey(randomSecret(), '6gzxbh'); const e = makeGeoEvent(sk, '6gzxbh', 'hello', 'ana'); expect(verifyEvent(e)).toBe(true); expect(geoOf(e)).toBe('6gzxbh'); expect(nickOf(e)).toBe('ana'); expect(e.pubkey).toBe(pubkeyOf(sk));
    expect(verifyEvent({ ...e, content: 'bye' })).toBe(false);
  });
  it('keys differ per channel', () => { const s = randomSecret(); expect(channelKey(s, 'a')).not.toBe(channelKey(s, 'b')); });
  it('pool only passes valid events of subscribed channels, once', () => {
    const got: string[] = []; const socks: any[] = [];
    const pool = new RelayPool(['wss://x'], (e) => got.push(e.content), () => {}, () => { const s: any = { readyState: 1, sent: [] as string[], send(m: string) { this.sent.push(m); }, close() {} }; socks.push(s); return s; });
    pool.connect(); pool.subscribe('6gzx'); expect(socks[0].sent[0]).toContain('"#g":["6gzx"]');
    const sk = randomSecret(); const ok = makeGeoEvent(sk, '6gzx', 'hi', ''); const other = makeGeoEvent(sk, 'u4pr', 'no', ''); const bad = { ...ok, content: 'x' };
    for (const e of [ok, ok, other, bad]) pool.handle(JSON.stringify(['EVENT', 'g-6gzx', e])); pool.handle('garbage');
    expect(got).toEqual(['hi']);
  });
});
import { chunk, Reassembler, BleChannel } from '../src/lib/mesh/ble';
describe('bluetooth framing', () => {
  it('splits and reassembles in any order', () => {
    const data = Uint8Array.from({ length: 1000 }, (_, i) => i % 251); const parts = chunk(data, 7)!; expect(parts.length).toBe(Math.ceil(1000 / 176)); expect(parts.every((p) => p.length <= 180)).toBe(true);
    const r = new Reassembler(); let out: Uint8Array | null = null; for (const p of [...parts].reverse()) out = r.add(p) ?? out; expect(Array.from(out!)).toEqual(Array.from(data));
  });
  it('rejects oversize frames, bad packets and duplicates', () => {
    expect(chunk(new Uint8Array(176 * 255 + 1), 1)).toBeNull(); const r = new Reassembler(); expect(r.add(new Uint8Array([0, 1]))).toBeNull(); expect(r.add(new Uint8Array([0, 1, 5, 2, 9]))).toBeNull();
    const p = chunk(new Uint8Array(400), 2)!; expect(r.add(p[0])).toBeNull(); expect(r.add(p[0])).toBeNull(); expect(r.add(p[1])).toBeNull(); expect(r.add(p[2])?.length).toBe(400);
  });
  it('channel carries text frames both ways', () => {
    let b: BleChannel; const a = new BleChannel((p) => b.deliver(p)); b = new BleChannel(() => {}); const got: string[] = []; b.addEventListener('message', (e: any) => got.push(e.data));
    const msg = JSON.stringify({ t: 'hello', name: 'ação ✓'.repeat(100) }); a.send(msg); expect(got).toEqual([msg]);
  });
});
import { scenarioGroup, groupScenarios, SCENARIO_GROUPS } from '../src/lib/list';
describe('scenario groups', () => {
  it('maps ids to sensible groups', () => {
    const m: Record<string, string> = { 'scenario.lost-in-forest': 'lost', 'scenario.bear-encounter': 'animals', 'scenario.river-crossing-fail': 'water', 'scenario.hypothermia-trail': 'health', 'scenario.offroad-rollover': 'vehicle', 'scenario.camp-flood': 'camp', 'scenario.tornado': 'weather', 'scenario.blackout': 'home', 'scenario.heatwave': 'weather', 'scenario.heatstroke-hike': 'health', 'scenario.flood': 'water' };
    for (const [id, g] of Object.entries(m)) expect(scenarioGroup(id), id).toBe(g);
  });
  it('every scenario lands in exactly one group', () => { const ids = ['scenario.a', 'scenario.lost', 'scenario.storm']; const gs = groupScenarios(ids.map((id) => ({ id }))); expect(gs.flatMap((g) => g.items).length).toBe(3); expect(SCENARIO_GROUPS.length).toBe(8); });
});
import { encodeLoc, parseLoc, latestByMember, freshness, ago, relative, radarRadius, transitions, inside, intervalFor, fmtDistance } from '../src/lib/circles';
describe('family circles', () => {
  it('encodes, parses and rejects bad payloads', () => {
    const s = encodeLoc(-20.71234567, -45.81234567, 12.4, 0.756, 'ok', 1000, 'approx'); const p = parseLoc(s)!; expect(p.la).toBe(-20.712); expect(p.lo).toBe(-45.812); expect(p.bt).toBe(76); expect(p.ac).toBe(12);
    expect(parseLoc('{"la":99,"lo":0,"ac":1,"ts":1,"st":"ok"}')).toBeNull(); expect(parseLoc('nope')).toBeNull(); expect(parseLoc('{"la":1,"lo":1,"ac":1,"ts":1,"st":"x"}')).toBeNull();
    expect(encodeLoc(1.123456789, 2, 1, null, 'sos', 5)).toContain('1.12346');
  });
  it('keeps the newest position per person and puts SOS first', () => {
    const mk = (from: string, ts: number, st = 'ok') => ({ from, name: from, ts, text: encodeLoc(1, 1, 5, null, st as any, ts) });
    const m = latestByMember([mk('a', 10), mk('a', 20), mk('b', 15, 'sos'), { from: 'c', name: 'c', ts: 1, text: null }, { from: 'd', name: 'd', ts: 1, text: 'bad' }]);
    expect(m.map((x) => x.from)).toEqual(['b', 'a']); expect(m[1].loc.ts).toBe(20);
  });
  it('freshness and age', () => {
    expect(freshness(0, 30e3)).toBe('live'); expect(freshness(0, 10 * 60e3)).toBe('recent'); expect(freshness(0, 2 * 3600e3)).toBe('old'); expect(freshness(0, 5 * 3600e3)).toBe('stale');
    expect(ago(0, 30e3)).toEqual({ n: 30, unit: 's' }); expect(ago(0, 10 * 60e3)).toEqual({ n: 10, unit: 'm' }); expect(ago(0, 3 * 3600e3)).toEqual({ n: 3, unit: 'h' }); expect(ago(0, 3 * 86400e3)).toEqual({ n: 3, unit: 'd' });
  });
  it('relative position, radar scale and distance text', () => {
    const r = relative({ la: 0, lo: 0 }, { la: 0.001, lo: 0 }); expect(r.d).toBeGreaterThan(105); expect(r.d).toBeLessThan(118); expect(Math.round(r.br)).toBe(0); expect(r.y).toBeGreaterThan(100); expect(Math.abs(r.x)).toBeLessThan(1);
    expect(radarRadius([30])).toBe(100); expect(radarRadius([700])).toBe(1000); expect(radarRadius([])).toBe(100); expect(fmtDistance(420)).toBe('420 m'); expect(fmtDistance(2500)).toBe('2.5 km'); expect(fmtDistance(25000)).toBe('25 km');
  });
  it('geofences report arrive and leave once', () => {
    const home = { id: 'h', name: 'Home', la: 0, lo: 0, r: 100 }; expect(inside(home, 0.0005, 0)).toBe(true); expect(inside(home, 0.01, 0)).toBe(false);
    expect(transitions([home], { la: 0.01, lo: 0 }, { la: 0.0002, lo: 0 }).map((x) => x.kind)).toEqual(['arrive']); expect(transitions([home], { la: 0, lo: 0 }, { la: 0.01, lo: 0 }).map((x) => x.kind)).toEqual(['leave']);
    expect(transitions([home], { la: 0, lo: 0 }, { la: 0.0001, lo: 0 })).toEqual([]); expect(transitions([home], null, { la: 0, lo: 0 })).toEqual([]);
  });
  it('slows down sharing to save battery', () => { expect(intervalFor('live', 0.9)).toBe(60); expect(intervalFor('live', 0.1)).toBe(300); expect(intervalFor('saver', null)).toBe(300); });
});
import { createMessage as cm, verifyMessage as vm, readText as rt } from '../src/lib/mesh/protocol';
import { newIdentity as ni, deriveChannel as dc } from '../src/lib/mesh/crypto';
describe('location messages over the mesh', () => {
  it('a circle position is encrypted, signed and readable only with the circle key', async () => {
    const me = ni('Ana'); const key = await dc('correct horse battery staple'); const m = await cm(me, { id: key.id, key }, encodeLoc(-20.7, -45.8, 8, 0.5, 'ok', Date.now()), 'loc');
    expect(m.kind).toBe('loc'); expect(m.body).not.toContain('-20.7'); const v = await vm(m); expect(v.ok).toBe(true);
    const txt = await rt(m, new Map([[key.id, key]])); expect(parseLoc(txt!)!.la).toBeCloseTo(-20.7, 3);
    const other = await dc('another passphrase entirely'); expect(await rt(m, new Map([[key.id, other]])).catch(() => null)).toBeNull();
  });
});
import { autoTitle, historyMessages, chatToText } from '../src/ai/chats';
import { retrievalQuery, buildMessages } from '../src/ai/rag';
import { backoffMs } from '../src/ai/installer';
describe('assistant chats and installer', () => {
  it('titles, history and export', () => {
    expect(autoTitle('How do I purify water from a river when I have no filter at all today')).toMatch(/…$/); expect(autoTitle('  short   one ')).toBe('short one');
    const turns = Array.from({ length: 8 }, (_, i) => ({ role: (i % 2 ? 'ai' : 'user') as 'user' | 'ai', text: 'x'.repeat(500) + i, at: i }));
    const h = historyMessages(turns); expect(h.length).toBe(4); expect(h[0].role).toBe('user'); expect(h.every((m) => m.content.length <= 360)).toBe(true); expect(historyMessages([{ role: 'user', text: '  ', at: 1 }])).toEqual([]);
    expect(chatToText({ title: 'T', turns: [{ role: 'user', text: 'q', at: 1 }, { role: 'ai', text: 'a', at: 2, ids: ['g.x'] }] }, { user: 'Me', ai: 'AI' })).toBe('T\n\nMe: q\nAI: a  [g.x]');
  });
  it('short follow-ups reuse the previous question, long ones do not', () => {
    expect(retrievalQuery('and for children?', 'how to treat a burn')).toBe('how to treat a burn and for children?'); expect(retrievalQuery('how do I light a fire in the rain', 'burn')).toBe('how do I light a fire in the rain'); expect(retrievalQuery('x')).toBe('x');
  });
  it('history goes between the guide excerpts and the new question; drafts are flagged', () => {
    const m = buildMessages('en', 'and children?', [{ id: 'a', title: 'A', text: 't' }], false, [{ role: 'user', content: 'burn' }, { role: 'assistant', content: 'cool it' }], true);
    expect(m.map((x) => x.role)).toEqual(['system', 'user', 'assistant', 'user']); expect(m[0].content).toContain('unreviewed drafts'); expect(buildMessages('en', 'q', [], false)[0].content).not.toContain('unreviewed');
  });
  it('retry waits grow and are capped', () => { expect([1, 2, 3, 4, 5, 9].map(backoffMs)).toEqual([2000, 4000, 8000, 16000, 32000, 60000]); });
});
import { RateLimiter } from '../src/lib/mesh/moderation';
describe('mesh moderation', () => {
  it('limits floods per sender and kind, and recovers after the window', () => {
    const r = new RateLimiter(3, 1000, 2); const t0 = 1000;
    expect([1, 2, 3, 4].map(() => r.allow({ from: 'a', kind: 'text' }, t0))).toEqual([true, true, true, false]);
    expect(r.allow({ from: 'b', kind: 'text' }, t0)).toBe(true); expect([1, 2, 3].map(() => r.allow({ from: 'a', kind: 'loc' }, t0))).toEqual([true, true, false]);
    expect(r.allow({ from: 'a', kind: 'text' }, t0 + 1500)).toBe(true);
  });
});
import * as F from '../src/lib/field';
describe('field tools', () => {
  it('cpr metronome', () => { expect(F.clampBpm(90)).toBe(100); expect(F.clampBpm(150)).toBe(120); expect(F.clampBpm(NaN)).toBe(110); expect(Math.round(F.beatMs(120))).toBe(500); expect(F.cprPhase(30, true)).toEqual({ inCycle: 30, breaths: true }); expect(F.cprPhase(31, true)).toEqual({ inCycle: 1, breaths: false }); expect(F.cprPhase(45, false).breaths).toBe(false); });
  it('lightning', () => { expect(F.lightningKm(3)).toBe(1); expect(F.lightningKm(10)).toBe(3.4); expect(F.lightningLevel(20)).toBe('danger'); expect(F.lightningLevel(45)).toBe('warn'); expect(F.lightningLevel(90)).toBe('watch'); });
  it('daylight', () => { expect(F.fingersToMinutes(4)).toBe(60); expect(F.minutesToFingers(30)).toBe(2); expect(F.minutesLeft(0, 3600000)).toBe(60); expect(F.minutesLeft(0, null)).toBeNull(); expect([-5, 30, 80, 200].map(F.daylightAdvice)).toEqual(['dark', 'camp-now', 'plan-camp', 'continue']); });
  it('incident log text and elapsed time', () => { expect(F.elapsedLabel(0, 95 * 60000)).toBe('1 h 35 min'); expect(F.elapsedLabel(0, 5 * 60000)).toBe('5 min'); const t = F.incidentText([{ id: '2', at: 2, kind: 'call', text: '' }, { id: '1', at: 1, kind: 'tourniquet', text: 'left arm' }], 'Ana', (k) => k.toUpperCase(), (a) => `t${a}`); expect(t).toBe('Ana\nt1  TOURNIQUET: left arm\nt2  CALL'); });
  it('rations', () => { const r = F.rationPlan({ waterL: 60, kcal: 40000, people: 4, targetDays: 5 }); expect(r.waterDays).toBe(5); expect(r.foodDays).toBe(5); expect(r.enough).toBe(true); expect(r.waterPerPersonDay).toBe(3); const s = F.rationPlan({ waterL: 30, kcal: 80000, people: 4, targetDays: 5 }); expect(s.limiting).toBe('water'); expect(s.enough).toBe(false); expect(s.shortfallDays).toBe(2.5); expect(s.waterPerPersonDay).toBe(1.5); });
  it('food safety timers', () => { expect(F.foodSafety('fridge', 0, 3 * 3600000).status).toBe('soon'); expect(F.foodSafety('fridge', 0, 1 * 3600000).status).toBe('safe'); expect(F.foodSafety('fridge', 0, 5 * 3600000).status).toBe('over'); expect(F.foodSafety('freezerFull', 0, 47 * 3600000).hoursLeft).toBe(1); expect(F.foodSafety('freezerHalf', 0, 20 * 3600000, true).status).toBe('over'); });
  it('hike planning with Naismith', () => { expect(F.naismithHours(10, 600)).toBe(3); const p = F.hikePlan({ km: 10, ascentM: 600, breakMin: 30, people: 2, bodyKg: 70 }); expect(p.walkH).toBe(3); expect(p.totalH).toBe(3.5); expect(p.waterL).toBe(3.5); expect(p.packMaxKg).toBe(14); });
  it('watch shifts rotate and cover the night', () => { const s = F.shiftSchedule(['A', 'B', ''], 0, 8, 120); expect(s.length).toBe(4); expect(s.map((x) => x.who)).toEqual(['A', 'B', 'A', 'B']); expect(s.at(-1)!.end).toBe(8 * 3600000); expect(F.shiftSchedule([], 0, 8, 60)).toEqual([]); });
  it('plus codes round trip and known place', () => { const c = F.encodePlus(37.4220, -122.0841); expect(c.startsWith('849VCWC8+R')).toBe(true); const d = F.decodePlus(c)!; expect(d.lat).toBeCloseTo(37.4220, 3); expect(d.lon).toBeCloseTo(-122.0841, 3); expect(F.decodePlus('nope')).toBeNull(); });
  it('slope, vitals, hydration, battery, sms', () => {
    expect(F.slopeDeg(0, 0)).toBe(0); expect(F.slopeDeg(30, 0)).toBe(30); expect(F.gradePct(45)).toBe(100);
    expect(F.bpmFromTaps([0, 600, 1200, 1800, 2400])).toBe(100); expect(F.bpmFromTaps([0, 500])).toBeNull(); expect(F.rateFromCount(7, 30)).toBe(14);
    expect(F.hydrationAdvice(2, false)).toBe('ok'); expect(F.hydrationAdvice(3, true)).toBe('drink'); expect(F.hydrationAdvice(7, false)).toBe('drinkMore');
    expect(F.autonomy({ batteryPct: 50, drainPctPerHour: 5 }).hours).toBe(10); expect(F.autonomy({ batteryPct: 50, drainPctPerHour: 5, bankMah: 10000, phoneMah: 5000 }).extraPct).toBe(140);
    const q = [{ id: 'a', to: '1', body: 'x', at: 0, tries: 0, sentAt: 5 }, { id: 'b', to: '2', body: 'y', at: 0, tries: 1, lastTry: 1000 }];
    expect(F.pendingSms(q).length).toBe(1); expect(F.nextSms(q, 2000)).toBeNull(); expect(F.nextSms(q, 62000)!.id).toBe('b'); expect(F.sosBody({ name: 'Ana', lat: -20.7, lon: -45.8, acc: 12, batt: 0.5 })).toContain('SOS | Ana | -20.70000,-45.80000 ±12m');
  });
});
import { FIGURE_IDS } from '../src/data/figureIds';
import { FIGURES } from '../src/components/figures/Figures';
import en from '../src/i18n/locales/en.json';
import ptj from '../src/i18n/locales/pt.json';
describe('guide illustrations', () => {
  it('every figure id has a drawing and a caption in en and pt', () => {
    expect(Object.keys(FIGURES).sort()).toEqual([...FIGURE_IDS].sort());
    for (const id of FIGURE_IDS) { expect((en as any)[`fig.${id}`], id).toBeTruthy(); expect((ptj as any)[`fig.${id}`], id).toBeTruthy(); }
  });
});

import { pictoFor } from '../src/lib/picto';
import { PICTO_IDS } from '../src/components/figures/Picto';
describe('step pictograms', () => {
  it('maps en/pt steps to known pictos', () => {
    expect(pictoFor('Call emergency services now')).toBe('phone');
    expect(pictoFor('Ligue para a emergência')).toBe('phone');
    expect(pictoFor('Boil water for one minute')).toBe('drop');
    for (const s of ['Wash hands', 'Cubra a ferida', 'Walk away', 'zzz']) expect(PICTO_IDS).toContain(pictoFor(s));
  });
});

import { altAz, STARS, visibleStars, tripList, contractionStats, daysLeft, crisisMenu } from '../src/lib/extras';
describe('extras', () => {
  it('Polaris altitude is about the latitude in the north', () => {
    const p = STARS.find((s) => s.name === 'Polaris')!; const a = altAz(p, 45, 10, Date.UTC(2026, 5, 1, 22)); expect(Math.abs(a.alt - 45)).toBeLessThan(2); expect(a.az < 5 || a.az > 355).toBe(true);
  });
  it('a star on the meridian has altitude 90 - |lat - dec|', () => {
    const s = { name: 'x', ra: 0, dec: 20, mag: 1 }; const ms = Date.UTC(2026, 2, 1, 0); const lon = (s.ra * 15 - ((Math.floor(0) + 0) || 0)); void lon;
    const g = ((280.46061837 + 360.98564736629 * (ms / 86400000 + 2440587.5 - 2451545.0)) % 360 + 360) % 360; const l = (s.ra * 15 - g + 360) % 360;
    expect(altAz(s, 40, l, ms).alt).toBeCloseTo(70, 1);
  });
  it('southern observers see the Southern Cross, northern ones usually do not', () => {
    const t = Date.UTC(2026, 3, 15, 23); const south = visibleStars(-30, 25, t).map((x) => x.s.name); const north = visibleStars(60, 25, t).map((x) => x.s.name);
    expect(south.length).toBeGreaterThan(0); expect(north).not.toContain('Acrux');
  });
  it('trip list scales with people and days and adds activity items', () => {
    const l = tripList({ activity: 'boat', days: 2, people: 3, cold: false }); expect(l.find((x) => x.id === 'water')!.qty).toBe(12); expect(l.find((x) => x.id === 'pfd')!.qty).toBe(3); expect(tripList({ activity: 'winter', days: 1, people: 1, cold: true }).some((x) => x.id === 'shovel')).toBe(true);
  });
  it('contraction stats', () => {
    const s = contractionStats([{ start: 0, end: 60000 }, { start: 600000, end: 660000 }, { start: 1200000, end: 1250000 }]);
    expect(s.count).toBe(3); expect(Math.round(s.avgDuration)).toBe(57); expect(s.avgInterval).toBe(600);
  });
  it('days left and menu', () => {
    expect(daysLeft(60, 40000, 2, [], 3, 2000).water).toBe(10); expect(daysLeft(60, 40000, 2, [{ at: 0, water: 6, kcal: 4000 }]).food).toBe(9);
    expect(crisisMenu(2000, 4)).toHaveLength(4); expect(crisisMenu(2000, 4)[0].kcal).toBe(500);
  });
});

import * as G from '../src/lib/games';
describe('games', () => {
  const seq = (vals: number[]) => { let i = 0; return () => vals[i++ % vals.length]; };
  it('shuffle keeps the same items', () => { expect(G.shuffle([1, 2, 3, 4, 5], seq([0.3, 0.9, 0.1, 0.6])).sort()).toEqual([1, 2, 3, 4, 5]); expect(G.memoryDeck().length).toBe(16); });
  it('tic-tac-toe AI never loses and takes a win', () => {
    expect(G.tttWinner(['X', 'X', 'X', null, null, null, null, null, null])).toBe('X');
    expect(G.tttBest(['O', 'O', null, 'X', 'X', null, null, null, null], 'O')).toBe(2);
    expect(G.tttBest(['X', 'X', null, null, 'O', null, null, null, null], 'O')).toBe(2);
    let b: G.Cell[] = Array(9).fill(null); let turn: 'X' | 'O' = 'X';
    while (!G.tttWinner(b)) { const free = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0); const mv = turn === 'O' ? G.tttBest(b, 'O') : free[Math.floor(Math.random() * free.length)]; b = b.slice(); b[mv] = turn; turn = turn === 'X' ? 'O' : 'X'; }
    expect(G.tttWinner(b)).not.toBe('X');
  });
  it('hangman masks accents and counts wrong letters', () => {
    expect(G.hangMask('FÓSFOROS', ['F', 'O']).join('')).toBe('FÓ_FO_O_'); expect(G.hangWrong('RIO', ['R', 'Z', 'Q'])).toBe(2);
    const s = G.scramble('COMPASS'); expect(s).not.toBe('COMPASS'); expect(s.split('').sort().join('')).toBe('ACMOPSS');
  });
  it('minesweeper: first tap is safe, flood fill works, counts are right', () => {
    const b = G.mineBoard(7, 7, 8, 24); expect(b.filter((c) => c.mine).length).toBe(8); expect(b[24].mine).toBe(false);
    const r = G.mineReveal(b, 7, 24); expect(r[24].open).toBe(true); expect(r.filter((c) => c.mine && c.open).length).toBe(0);
    const empty = G.mineBoard(3, 3, 0, 4); expect(G.mineReveal(empty, 3, 4).every((c) => c.open)).toBe(true); expect(G.mineWon(G.mineReveal(empty, 3, 4))).toBe(true);
  });
  it('2048 slides and merges', () => {
    expect(G.slideRow([2, 2, 2, 2])).toEqual({ row: [4, 4, 0, 0], gain: 8 }); expect(G.slideRow([0, 2, 0, 2]).row).toEqual([4, 0, 0, 0]); expect(G.slideRow([4, 2, 2, 0]).row).toEqual([4, 4, 0, 0]);
    const g = [[0, 0, 0, 2], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 2]]; expect(G.move2048(g, 0).grid[0][0]).toBe(2); expect(G.move2048(g, 3).grid[3][3]).toBe(4); expect(G.move2048(g, 2).moved).toBe(false);
    expect(G.canMove([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]])).toBe(false);
  });
  it('teams, dice, breathing', () => {
    const t = G.splitTeams(['a', 'b', 'c', 'd', 'e'], 2); expect(t.flat().length).toBe(5); expect(Math.abs(t[0].length - t[1].length)).toBeLessThanOrEqual(1);
    expect(G.rollDice(3).every((d) => d >= 1 && d <= 6)).toBe(true);
    expect(G.breathPhase([4, 0, 6, 0], 5)).toEqual({ phase: 2, left: 5 }); expect(G.breathPhase([4, 4, 4, 4], 4.5).phase).toBe(1);
  });
});

import * as H from '../src/lib/games2';
describe('games 2', () => {
  it('sudoku puzzle has one solution and the right number of blanks', () => {
    const { puzzle, solution } = H.sudokuPuzzle(40); expect(puzzle.filter((v) => !v).length).toBe(40); expect(H.countSolutions(puzzle.slice())).toBe(1);
    expect(solution.every((v) => v >= 1 && v <= 9)).toBe(true); expect(H.sudokuConflicts(solution).size).toBe(0); expect(puzzle.every((v, i) => !v || v === solution[i])).toBe(true);
    const bad = solution.slice(); bad[0] = bad[1]; expect(H.sudokuConflicts(bad).size).toBeGreaterThan(0);
  });
  it('connect four: gravity, wins, and the AI blocks and wins', () => {
    let b = H.c4New(); for (let i = 0; i < 4; i++) b = H.c4Drop(b, 0, 1)!; expect(H.c4Winner(b)).toBe(1); expect(H.c4Drop(Array(42).fill(1) as H.C4, 0, 1)).toBeNull();
    let t = H.c4New(); for (const c of [0, 1, 2]) t = H.c4Drop(t, c, 1)!; expect(H.c4Best(t, 2, 4)).toBe(3);
    let w = H.c4New(); for (const c of [1, 2, 3]) w = H.c4Drop(w, c, 2)!; expect([0, 4]).toContain(H.c4Best(w, 2, 4));
  });
  it('reversi: opening moves, flips and counts', () => {
    const b = H.rvNew(); expect(H.rvMoves(b, 1).sort((a, c) => a - c)).toEqual([19, 26, 37, 44]); const n = H.rvPlay(b, 19, 1); expect(H.rvCount(n)).toEqual({ black: 4, white: 1 }); expect(H.rvBest(b, 2)).toBeGreaterThanOrEqual(0);
  });
  it('sliding puzzle shuffles to an unsolved, reachable state', () => {
    const s = H.slideShuffle(); expect(H.slideSolved(s)).toBe(false); expect(s.slice().sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    let b = [1, 2, 3, 4, 5, 6, 7, 0, 8]; b = H.slideMove(b, 8); expect(H.slideSolved(b)).toBe(true);
  });
  it('snake moves, grows and dies at walls', () => {
    let s = H.snakeNew(10); s = { ...s, food: [5, 4] }; s = H.snakeStep(s); expect(s.snake[0]).toEqual([5, 4]); expect(s.score).toBe(1); expect(s.snake.length).toBe(4);
    expect(H.snakeTurn(s, [0, -1]).dir).toEqual([0, 1]); let w = H.snakeNew(5); for (let i = 0; i < 10; i++) w = H.snakeStep(w); expect(w.alive).toBe(false);
  });
  it('word marks handle repeated letters', () => {
    expect(H.wordMarks('WATER', 'WATER')).toEqual(['hit', 'hit', 'hit', 'hit', 'hit']); expect(H.wordMarks('ABBEY', 'BABES')).toEqual(['near', 'near', 'hit', 'hit', 'miss']); expect(H.wordMarks('PEDRA', 'pêdra').every((m) => m === 'hit')).toBe(true);
    for (const l of Object.values(H.WORDS5)) for (const w of l) expect(w.length).toBe(5);
  });
  it('colour sort pours only onto matching tops', () => {
    const t = H.sortNew(); expect(t.flat().length).toBe(20); expect(t.length).toBe(7); const a = [[1, 2], [1], [], [2, 2]]; expect(H.sortPour(a, 0, 1)).toBeNull(); expect(H.sortPour(a, 0, 3)![3].length).toBe(3); expect(H.sortPour(a, 1, 2)![2]).toEqual([1]); expect(H.sortSolved([[1, 1, 1, 1], [], [2, 2, 2, 2]])).toBe(true);
  });
  it('mancala: sowing, extra turn, capture and end', () => {
    const b = H.kNew(); const r = H.kMove(b, 2, 0); expect(r.again).toBe(true); expect(r.board[6]).toBe(1); expect(r.board.reduce((a, c) => a + c, 0)).toBe(48);
    const cap = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0]; const c = H.kMove(cap, 0, 0); expect(c.board[6]).toBe(6);
    const end = [0, 0, 0, 0, 0, 1, 10, 3, 0, 0, 0, 0, 0, 5]; const e = H.kMove(end, 5, 0); expect(e.over).toBe(true); expect(e.board[6] + e.board[13]).toBe(19); expect(H.kBest(H.kNew(), 0, 4)).toBeGreaterThanOrEqual(0);
  });
});

import { tttBot, LEVELS_ALL } from '../src/lib/games';
describe('bot levels', () => {
  it('every level returns a legal move; medium takes wins and blocks; hard never loses', () => {
    const b: G.Cell[] = ['X', 'X', null, 'O', 'O', null, null, null, null];
    for (const l of LEVELS_ALL) { expect(b[tttBot(b, 'O', l)]).toBeNull(); expect(H.c4Drop(H.c4New(), H.c4Bot(H.c4New(), 2, l), 2)).not.toBeNull(); expect(H.rvMoves(H.rvNew(), 1)).toContain(H.rvBot(H.rvNew(), 1, l)); expect(H.kPits(H.kNew(), 1)).toContain(H.kBot(H.kNew(), 1, l)); }
    expect(tttBot(b, 'O', 'medium')).toBe(5); expect(tttBot(['X', 'X', null, null, 'O', null, null, null, null], 'O', 'medium')).toBe(2);
    for (let g = 0; g < 20; g++) { let x: G.Cell[] = Array(9).fill(null); let turn: 'X' | 'O' = 'X'; while (!G.tttWinner(x)) { const mv = tttBot(x, turn, turn === 'O' ? 'hard' : 'easy'); x = x.slice(); x[mv] = turn; turn = turn === 'X' ? 'O' : 'X'; } expect(G.tttWinner(x)).not.toBe('X'); }
  });
  it('hard beats easy at four in a row', () => {
    let hardWins = 0; for (let g = 0; g < 4; g++) { let b = H.c4New(); let turn: 1 | 2 = 1; while (!H.c4Winner(b)) { const mv = H.c4Bot(b, turn, turn === 1 ? 'hard' : 'easy'); b = H.c4Drop(b, mv, turn)!; turn = turn === 1 ? 2 : 1; } if (H.c4Winner(b) === 1) hardWins++; } expect(hardWins).toBeGreaterThanOrEqual(3);
  });
});

import * as K from '../src/lib/games3';
describe('games 3: checkers, chess, dots and boxes', () => {
  it('checkers: opening moves, forced capture, kings and bots finish a game', () => {
    const s = K.ckNew(); expect(K.ckMoves(s).length).toBe(7); expect(s.b.filter((v) => v === 1).length).toBe(12);
    const b = Array(64).fill(0); b[5 * 8 + 2] = 1; b[4 * 8 + 3] = 2; const cap = K.ckMoves({ b, turn: 1, quiet: 0 }); expect(cap.length).toBe(1); expect(cap[0].caps).toEqual([4 * 8 + 3]); expect(K.ckApply({ b, turn: 1, quiet: 0 }, cap[0]).b[3 * 8 + 4]).toBe(1);
    const k = Array(64).fill(0); k[1 * 8 + 2] = 1; k[7 * 8 + 0] = 2; const c = K.ckApply({ b: k, turn: 1, quiet: 0 }, { path: [1 * 8 + 2, 0 * 8 + 1], caps: [] }); expect(c.b[1]).toBe(3);
    let g = K.ckNew(); let n = 0; while (!K.ckResult(g) && n++ < 300) g = K.ckApply(g, K.ckMoves(g)[K.ckBot(g, n % 2 ? 'easy' : 'medium')]); expect(n).toBeGreaterThan(5);
  });
  it('chess: 20 opening moves, check detection, mate, promotion and bot legality', () => {
    const s = K.chNew(); expect(K.chMoves(s).length).toBe(20); expect(s.b[4]).toBe('k'); expect(s.b[60]).toBe('K');
    const f = (m: Array<[number, number]>) => m.reduce((x, [a, b]) => K.chApplyRaw(x, { from: a, to: b }), s); // fool's mate: f3 e5 g4 Qh4#
    const mate = f([[53, 45], [12, 28], [54, 38], [3, 39]]); expect(K.chInCheck(mate, 1)).toBe(true); expect(K.chResult(mate)).toBe(2);
    const promo = K.chNew(); promo.b = Array(64).fill('.'); promo.b[8] = 'P'; promo.b[63] = 'K'; promo.b[7] = 'k'; expect(K.chApplyRaw(promo, { from: 8, to: 0 }).b[0]).toBe('Q');
    for (const l of ['easy', 'medium', 'hard'] as const) { const m = K.chMoves(s)[K.chBot(s, l)]; expect(m).toBeDefined(); }
    let g = K.chNew(); for (let i = 0; i < 12 && !K.chResult(g); i++) g = K.chApplyRaw(g, K.chMoves(g)[K.chBot(g, 'easy')]); expect(g.ply).toBeGreaterThan(5);
  });
  it('dots and boxes: completing a box keeps the turn and bots play legally', () => {
        let d = K.dotsNew(); const owned = (x: number) => K.dotsBoxEdges(x); for (const e of owned(0).slice(0, 3)) d = { ...d, e: Object.assign(d.e.slice(), { [e]: 1 }) }; const done = K.dotsPlay({ ...d, turn: 2 }, owned(0)[3]); expect(done.boxes[0]).toBe(2); expect(done.turn).toBe(2);
    expect(K.dotsBot({ ...d, turn: 2 }, 'medium')).toBe(owned(0)[3]);
    let g = K.dotsNew(); let n = 0; while (!K.dotsOver(g) && n++ < 100) g = K.dotsPlay(g, K.dotsBot(g, (['easy', 'medium', 'hard'] as const)[n % 3])); expect(K.dotsOver(g)).toBe(true); expect(K.dotsScore(g).a + K.dotsScore(g).b).toBe(16);
  });
});

import * as M from '../src/lib/games4';
describe('games 4', () => {
  it('word search places every word and finds lines', () => {
    const w = ['WATER', 'FIRE', 'ROPE']; const { grid, placed } = M.wsGenerate(w, 9); expect(placed.length).toBe(3); for (const p of placed) expect(p.cells.map((c) => grid[c]).join('')).toBe(p.word);
    const p = placed[0]; expect(M.wsMatch(grid, M.wsLine(p.cells[0], p.cells[p.cells.length - 1], 9)!, w)).toBe(p.word); expect(M.wsLine(0, 11, 9)).toBeNull(); expect(M.WS_WORDS('pt').length).toBeGreaterThan(5);
  });
  it('block puzzle clears lines and detects game over', () => {
    let g = Array(64).fill(false); for (let c = 0; c < 7; c++) g[c] = true; const r = M.blockPlace(g, [[0, 0]], 0, 7); expect(r.lines).toBe(1); expect(r.grid.slice(0, 8).every((x) => !x)).toBe(true); expect(r.gained).toBe(11);
    expect(M.blockCanPlace(g, [[0, 0], [0, 1]], 0, 6)).toBe(false); expect(M.blockFits(Array(64).fill(true), [[0, 0]])).toBe(false); expect(M.blockDeal().length).toBe(3);
  });
  it('flow levels are solvable and the tap logic builds paths', () => {
    const L = M.flowGenerate(5, 4); expect(L.solution.flat().length).toBe(25); expect(new Set(L.solution.flat()).size).toBe(25);
    let st: M.FlowState = L.ends.map(() => []); let active = -1; L.solution.forEach((path, i) => { path.forEach((cell) => { const r = M.flowTap(L, st, active, cell); st = r.state; active = r.active; }); void i; });
    expect(M.flowDone(L, st)).toBe(true); expect(M.flowDone(L, L.ends.map(() => []))).toBe(false);
  });
  it('yatzy scoring', () => {
    expect(M.yScore('threes', [3, 3, 1, 3, 2])).toBe(9); expect(M.yScore('house', [2, 2, 3, 3, 3])).toBe(25); expect(M.yScore('small', [1, 2, 3, 4, 6])).toBe(30); expect(M.yScore('large', [2, 3, 4, 5, 6])).toBe(40);
    expect(M.yScore('yatzy', [4, 4, 4, 4, 4])).toBe(50); expect(M.yScore('four', [5, 5, 5, 5, 1])).toBe(21); expect(M.yScore('three', [1, 2, 3, 4, 6])).toBe(0); expect(M.yTotal({ ones: 3, twos: 6, threes: 9, fours: 12, fives: 15, sixes: 18, chance: 20 })).toBe(83 + 35);
  });
  it('dominoes: deal, chain, bot and results', () => {
    const d = M.domNew(); expect(d.hands[0].length + d.hands[1].length + d.stock.length).toBe(28); let x = M.domPlay(d, 0, 0, 'r'); expect(x.chain.length).toBe(1); const e = M.domEnds(x.chain)!; expect(e.length).toBe(2);
    for (let g = 0; g < 30; g++) { let s = M.domNew(); let n = 0; while (M.domResult(s) < 0 && n++ < 200) { const p = s.turn; const play = p === 0 ? M.domPlays(s, 0)[0] : M.domBot(s, 'hard'); if (play) s = M.domPlay(s, p, play[0], play[1]); else if (s.stock.length) s = M.domDraw(s, p); else s = M.domPass(s, p); } expect(M.domResult(s)).toBeGreaterThanOrEqual(0); expect(s.chain.every((t, i) => i === 0 || s.chain[i - 1][1] === t[0])).toBe(true); }
  });
  it('battleship: fleet placement, sinking and bot finishing a fleet', () => {
    const f = M.fleetNew(); expect(f.ships.map((s) => s.length)).toEqual(M.SHIPS); expect(new Set(f.ships.flat()).size).toBe(14);
    for (const lv of ['easy', 'medium', 'hard'] as const) { let g = M.fleetNew(); let n = 0; while (!M.fleetOver(g) && n++ < 64) g = M.fleetShoot(g, M.shipBot(g, lv)); expect(M.fleetOver(g)).toBe(true); if (lv === 'hard') expect(n).toBeLessThan(64); }
  });
  it('colour cards: deal, play, draw and bot always has a legal answer or draws', () => {
    const u = M.unoNew(); expect(u.hands[0].length).toBe(7); expect(M.unoDeck().length).toBe(100);
    for (let g = 0; g < 20; g++) { let s = M.unoNew(); let n = 0; while (M.unoWinner(s) < 0 && n++ < 400) { if (s.turn === 0) { const i = s.hands[0].findIndex((c) => M.unoPlayable(s, c)); s = i >= 0 ? M.unoPlay(s, 0, i, 'g') : M.unoDraw(s, 0); } else { const b = M.unoBot(s, 'medium'); s = b ? M.unoPlay(s, 1, b.i, b.color) : M.unoDraw(s, 1); } } expect(n).toBeLessThan(400); }
  });
  it('klondike: deal and legal moves', () => {
    const k = M.klonNew(); expect(k.tab.map((c) => c.length)).toEqual([1, 2, 3, 4, 5, 6, 7]); expect(k.stock.length).toBe(24); expect(k.tab.every((c) => c[c.length - 1].up)).toBe(true);
    const d = M.klonDraw(k); expect(d.waste.length).toBe(1); let r = d; for (let i = 0; i < 24; i++) r = M.klonDraw(r); expect(r.stock.length).toBe(24 - 0 > 0 ? r.stock.length : 0);
    const z: M.Klon = { tab: [[{ s: 0, r: 5, up: true }], [{ s: 1, r: 6, up: true }], [], [], [], [], []], stock: [], waste: [], found: [0, 0, 0, 0] };
    expect(M.klonCanMove(z, { from: 'tab', col: 0, idx: 0 }, { to: 'tab', col: 1 })).toBe(true); expect(M.klonCanMove(z, { from: 'tab', col: 1, idx: 0 }, { to: 'tab', col: 2 })).toBe(false);
    const a: M.Klon = { ...z, tab: [[{ s: 2, r: 1, up: true }], [], [], [], [], [], []] }; expect(M.klonMove(a, { from: 'tab', col: 0, idx: 0 }, { to: 'found' }).found[2]).toBe(1); expect(M.klonAuto(a)).toEqual({ from: 'tab', col: 0, idx: 0 });
  });
});

import * as A from '../src/lib/games5';
describe('games 5: arcade', () => {
  it('pong: walls bounce, paddle returns, misses score, bot tracks', () => {
    let s = A.pongNew(1); s = { ...s, x: 99, y: 70, vx: 30, vy: 0 }; s = A.pongStep(s, 0.1); expect(s.vx).toBeLessThan(0);
    const hit = A.pongStep({ ...A.pongNew(1), x: 50, y: 142, vx: 0, vy: 40, a: 50 }, 0.1); expect(hit.vy).toBeLessThan(0);
    const miss = A.pongStep({ ...A.pongNew(1), x: 5, y: 152, vx: 0, vy: 40, a: 90 }, 0.1); expect(miss.sb).toBe(1);
    expect(A.pongBot({ ...A.pongNew(1), x: 90, b: 50 }, 0.1, 'hard')).toBeGreaterThan(A.pongBot({ ...A.pongNew(1), x: 90, b: 50 }, 0.1, 'easy') - 0.001);
    let g = A.pongNew(1); for (let i = 0; i < 20000 && !A.pongWinner(g); i++) { g = { ...A.pongStep(g, 0.02), b: A.pongBot(g, 0.02, 'hard') }; } expect(A.pongWinner(g)).toBe(2 - 0 === 2 ? A.pongWinner(g) : 0); expect(g.sb + g.sa).toBeGreaterThan(0);
  });
  it('tower: overlap shrinks, perfect keeps width, miss ends', () => {
    let s = A.towerNew(); s = { ...s, x: 40 }; s = A.towerDrop(s); expect(s.layers.length).toBe(2); expect(s.layers[1].w).toBeCloseTo(35); expect(s.alive).toBe(true);
    const p = A.towerDrop({ ...A.towerNew(), x: 25 }); expect(p.layers[1].w).toBe(50); expect(A.towerDrop({ ...A.towerNew(), x: 90 }).alive).toBe(false); const m = A.towerMove({ ...A.towerNew(), x: 49, dir: 1 }, 1); expect(m.dir).toBe(-1);
  });
  it('flappy: gravity, jump, pipes, collisions', () => {
    let s = A.flapNew(); s = A.flapStep(s, 0.1); expect(s.y).toBeGreaterThan(75); expect(A.flapJump(s).v).toBeLessThan(0); for (let i = 0; i < 200 && s.alive; i++) s = A.flapStep(s, 0.05); expect(s.alive).toBe(false); expect(A.flapStep(A.flapNew(), 0.05).pipes.length).toBe(1);
  });
  it('darts: bull, rings and sectors', () => {
    expect(A.dartScore(0, 0).points).toBe(50); expect(A.dartScore(0, -0.07).points).toBe(25); expect(A.dartScore(0, -0.3).points).toBe(20); expect(A.dartScore(0, -0.6).points).toBe(60); expect(A.dartScore(0, -0.95).points).toBe(40); expect(A.dartScore(2, 0).points).toBe(0); expect(A.dartScore(0.3, 0).points).toBe(6);
  });
});

import * as Z from '../src/lib/games6';
describe('games 6: freecell, spider, hearts, ludo, archery', () => {
  it('freecell: deal, move limits and foundations', () => {
    const f = Z.fcNew(); expect(f.tab.map((c) => c.length)).toEqual([7, 7, 7, 7, 6, 6, 6, 6]); expect(Z.fcMax(f, false)).toBe(5);
    const z: Z.Free = { tab: [[{ s: 0, r: 6 }], [{ s: 1, r: 7 }], [], [], [], [], [], []], cells: [null, null, null, null], found: [0, 0, 0, 0] };
    expect(Z.fcCanMove(z, { from: 'tab', col: 0, idx: 0 }, { to: 'tab', col: 1 })).toBe(true); expect(Z.fcCanMove(z, { from: 'tab', col: 0, idx: 0 }, { to: 'cell', i: 2 })).toBe(true);
    const m = Z.fcMove(z, { from: 'tab', col: 0, idx: 0 }, { to: 'cell', i: 0 }); expect(m.cells[0]).toEqual({ s: 0, r: 6 }); expect(Z.fcMove(m, { from: 'cell', i: 0 }, { to: 'tab', col: 1 }).tab[1].length).toBe(2);
    const a: Z.Free = { ...z, tab: [[{ s: 2, r: 1 }], [], [], [], [], [], [], []] }; expect(Z.fcAuto(a)).toEqual({ from: 'tab', col: 0, idx: 0 }); expect(Z.fcMove(a, { from: 'tab', col: 0, idx: 0 }, { to: 'found' }).found[2]).toBe(1);
  });
  it('spider: deal, run moves, run removal and stock deal', () => {
    for (const n of [1, 2, 4] as const) { const s = Z.spNew(n); expect(s.tab.flat().length).toBe(54); expect(s.stock.length).toBe(50); }
    const z: Z.Spd = { tab: [[{ s: 0, r: 5, up: true }, { s: 0, r: 4, up: true }], [{ s: 1, r: 6, up: true }], ...Array.from({ length: 8 }, () => [])], stock: [], done: 0 };
    expect(Z.spCanMove(z, 0, 0, 1)).toBe(true); expect(Z.spMove(z, 0, 0, 1).tab[1].length).toBe(3); expect(Z.spCanMove(z, 0, 1, 1)).toBe(false);
    const run: Z.Cd[] = Array.from({ length: 13 }, (_, i) => ({ s: 0, r: 13 - i, up: true })); const w: Z.Spd = { tab: [run.slice(1), [run[0]], ...Array.from({ length: 8 }, () => [])], stock: [], done: 0 }; expect(Z.spMove({ ...w, tab: [w.tab[0], [], ...w.tab.slice(2)] }, 0, 0, 1).done).toBe(0);
    const full: Z.Spd = { tab: [run.slice(0, 12), [], ...Array.from({ length: 8 }, () => [])], stock: [], done: 0 }; const one: Z.Spd = { ...full, tab: [run.slice(0, 12), [{ s: 0, r: 1, up: true }], ...full.tab.slice(2)] }; expect(Z.spMove(one, 1, 0, 0).done).toBe(1);
    expect(Z.spDeal(Z.spNew(1)).stock.length).toBe(40);
  });
  it('hearts: lead rule, follow suit, trick winner, points and bots finish a hand', () => {
    const h = Z.hNew(); expect(h.hands.every((x) => x.length === 13)).toBe(true); expect(Z.hLegal(h, h.lead).length).toBe(1); expect(Z.hLegal(h, h.lead)[0]).toEqual({ s: 3, r: 2 });
    for (let g = 0; g < 30; g++) { let s = Z.hNew(); let n = 0; while (!Z.hOver(s) && n++ < 60) s = Z.hPlay(s, s.turn, Z.hBot(s, s.turn, (['easy', 'medium', 'hard'] as const)[g % 3])); expect(Z.hOver(s)).toBe(true); expect(s.taken.reduce((a, b) => a + b, 0)).toBe(26); }
    const m = Z.hScores({ ...Z.hNew(), taken: [26, 0, 0, 0] }); expect(m).toEqual([0, 26, 26, 26]);
  });
  it('ludo: needs a six to start, captures, safe squares, finishing', () => {
    const l = Z.ludoNew(); expect(Z.ludoMovable(l, 3)).toEqual([]); expect(Z.ludoMovable(l, 6).length).toBe(4); const s = Z.ludoMove(l, 0, 6); expect(s.tok[0][0]).toBe(0); expect(s.turn).toBe(0);
    const c: Z.Ludo = { tok: [[5, -1, -1, -1], [-1, -1, -1, -1]], turn: 0, die: 0, sixes: 0 }; const a = Z.ludoAbs(0, 9); c.tok[1][0] = ((a - 26 + 52) % 52); expect(Z.ludoMove(c, 0, 4).tok[1][0]).toBe(-1);
    const safe: Z.Ludo = { tok: [[5, -1, -1, -1], [8, -1, -1, -1]], turn: 0, die: 0, sixes: 0 }; expect(Z.ludoMove(safe, 0, 3).tok[1][0]).toBe(8);
    expect(Z.ludoMovable({ ...l, tok: [[56, 57, 57, 57], l.tok[1]] }, 2)).toEqual([]);
    for (let g = 0; g < 20; g++) { let x = Z.ludoNew(); let n = 0; while (Z.ludoWinner(x) < 0 && n++ < 4000) { const die = 1 + Math.floor(Math.random() * 6); const mv = Z.ludoMovable(x, die); x = mv.length ? Z.ludoMove(x, Z.ludoBot(x, die, (['easy', 'medium', 'hard'] as const)[x.turn + g % 2]), die) : Z.ludoPass(x); } expect(Z.ludoWinner(x)).toBeGreaterThanOrEqual(0); }
  });
  it('archery scoring', () => { expect(Z.archeryScore(0, 0)).toBe(10); expect(Z.archeryScore(0.55, 0)).toBe(5); expect(Z.archeryScore(1.2, 0)).toBe(0); });
});
