import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { t } from '../../i18n';
import { href, go } from '../../router';
import { getKV, setKV } from '../../db/dexie';
import { useSettings } from '../../db/settings';
import { MultiQr } from '../../components/Qr';
import { packText, unpackText } from '../../lib/mesh/bundle';
import { randomPassphrase } from '../../lib/mesh/crypto';
import { createMessage, readText } from '../../lib/mesh/protocol';
import { addChannel, dbStore, ensureIdentity, keyMap, loadChannels, loadCircleIds, markCircle, removeChannel, type Channel } from '../../lib/mesh/store';
import { getNode, onMeshChange } from '../../lib/mesh/hub';
import { encodeLoc, latestByMember, freshness, ago, relative, radarRadius, fmtDistance, transitions, intervalFor, type Member, type Place, type SharePrecision, type LocState } from '../../lib/circles';
import { notifyNow } from '../../lib/notify';
import type { Identity } from '../../lib/mesh/crypto';

const JOIN = { raw: 'SGMJ0.', zip: 'SGMJ1.' };
const MAX_CIRCLES = 5;

/** My circles: create, join or open one. */
export function CirclesHub() {
  useSettings();
  const [ids, setIds] = useState<string[]>([]); const [chs, setChs] = useState<Channel[]>([]); const [name, setName] = useState(''); const [joinTxt, setJoinTxt] = useState(''); const [err, setErr] = useState('');
  const [made, setMade] = useState<{ pass: string; code: string } | null>(null);
  const load = async () => { setIds(await loadCircleIds()); setChs(await loadChannels()); };
  useEffect(() => { void load(); }, []);
  const mine = chs.filter((c) => ids.includes(c.id));
  const create = async () => {
    setErr(''); if (mine.length >= MAX_CIRCLES) { setErr(t('circ.limit', { n: MAX_CIRCLES })); return; }
    const pass = randomPassphrase(); const ch = await addChannel(name || t('circ.default'), pass); await markCircle(ch.id); await setKV(`circle.pass.${ch.id}`, pass);
    setMade({ pass, code: await packText({ n: ch.name, p: pass }, JOIN) }); setName(''); await load();
  };
  const join = async () => {
    setErr(''); if (mine.length >= MAX_CIRCLES) { setErr(t('circ.limit', { n: MAX_CIRCLES })); return; }
    let nm = '', pass = joinTxt.trim();
    if (pass.startsWith('SGMJ')) { try { const j: any = await unpackText(pass, JOIN); pass = String(j.p ?? ''); nm = String(j.n ?? ''); } catch { setErr(t('msg.invalid')); return; } }
    if (pass.length < 8) { setErr(t('msg.invalid')); return; }
    const ch = await addChannel(nm || t('circ.default'), pass); await markCircle(ch.id); await setKV(`circle.pass.${ch.id}`, pass); setJoinTxt(''); await load(); go('circles', ch.id);
  };
  return (
    <main class="stack"><h1>{t('circ.title')}</h1>
      <p>{t('circ.intro')}</p><p class="danger-box">{t('circ.privacy')}</p>
      {mine.length === 0 ? <p class="muted">{t('circ.none')}</p> : <ul class="list">{mine.map((c) => <li><a class="btn row-link" href={href('circles', c.id)}><span class="ico" aria-hidden="true">👪</span><span class="grow"><b>{c.name}</b></span><span class="flip" aria-hidden="true">›</span></a></li>)}</ul>}
      {err && <p class="danger-box" role="alert">{err}</p>}
      <section class="card stack"><h2>{t('circ.new')}</h2>
        <input value={name} onInput={(e) => setName((e.target as HTMLInputElement).value)} placeholder={t('circ.name')} aria-label={t('circ.name')} />
        <button class="btn primary" onClick={create}>{t('circ.create')}</button>
        {made && <div class="stack"><p class="danger-box">{t('msg.share')}</p><p>{t('msg.passphrase')}: <strong dir="ltr">{made.pass}</strong></p><MultiQr text={made.code} />
          <textarea readOnly rows={3} value={made.code} style="inline-size:100%" onClick={(e) => (e.target as HTMLTextAreaElement).select()} aria-label={t('msg.joincode')} /></div>}
      </section>
      <section class="card stack"><h2>{t('circ.join')}</h2><p class="muted">{t('circ.joinhint')}</p>
        <textarea rows={2} value={joinTxt} onInput={(e) => setJoinTxt((e.target as HTMLTextAreaElement).value)} placeholder={t('msg.passphrase')} aria-label={t('msg.passphrase')} style="inline-size:100%" />
        <button class="btn" disabled={!joinTxt.trim()} onClick={join}>{t('msg.joinbtn')}</button></section>
      <a class="btn btn-block" href={href('messages')}>💬 {t('home.messages')}</a>
    </main>
  );
}

interface Share { on: boolean; mode: 'live' | 'saver'; precision: SharePrecision }
const DEF: Share = { on: false, mode: 'live', precision: 'exact' };
type Ev = { at: number; text: string };

function Radar({ me, members, now }: { me: { la: number; lo: number }; members: Member[]; now: number }) {
  const rel = members.map((m) => ({ m, ...relative(me, m.loc) })); const R = radarRadius(rel.map((r) => r.d)); const S = 150;
  return (
    <svg viewBox={`${-S - 10} ${-S - 10} ${2 * S + 20} ${2 * S + 20}`} role="img" aria-label={t('circ.radar')} style="inline-size:100%;max-inline-size:360px;margin-inline:auto;display:block" dir="ltr">
      {[1, 0.5].map((k) => <circle r={S * k} fill="none" stroke="var(--border-strong)" stroke-dasharray="4 4" />)}
      <line x1={-S} x2={S} y1={0} y2={0} stroke="var(--border)" /><line y1={-S} y2={S} x1={0} x2={0} stroke="var(--border)" />
      <text y={-S - 2} text-anchor="middle" fill="var(--accent)" font-size="12">N</text>
      <text x={S - 4} y={S - 4} text-anchor="end" fill="var(--muted)" font-size="11">{fmtDistance(R)}</text>
      <circle r={7} fill="var(--neon)" stroke="var(--on-neon)" />
      {rel.map((r) => { const x = (r.x / R) * S, y = (-r.y / R) * S; const c = r.m.loc.st === 'sos' ? 'var(--danger)' : freshness(r.m.loc.ts, now) === 'stale' ? 'var(--muted)' : 'var(--ok)';
        return <g transform={`translate(${x} ${y})`}><circle r={11} fill={c} stroke="var(--bg)" stroke-width="2" /><text text-anchor="middle" y={4} font-size="11" font-weight="700" fill="var(--on-neon)">{(r.m.name || '?').slice(0, 1).toUpperCase()}</text></g>; })}
    </svg>
  );
}

/** One circle: share my position, see everyone on a radar and list, set places and get arrive/leave alerts. */
export function CircleView({ id }: { id: string }) {
  useSettings();
  const [me, setMe] = useState<Identity | null>(null); const [ch, setCh] = useState<Channel | null>(null); const [members, setMembers] = useState<Member[]>([]); const [share, setShare] = useState<Share>(DEF);
  const [pos, setPos] = useState<{ la: number; lo: number; ac: number } | null>(null); const [places, setPlaces] = useState<Place[]>([]); const [events, setEvents] = useState<Ev[]>([]); const [pname, setPname] = useState('');
  const [err, setErr] = useState(''); const [now, setNow] = useState(Date.now()); const [invite, setInvite] = useState<string | null>(null); const [sent, setSent] = useState(0);
  const last = useRef(0); const prev = useRef(new Map<string, { la: number; lo: number }>()); const seen = useRef(false);
  useEffect(() => { (async () => { setMe(await ensureIdentity('')); setCh((await loadChannels()).find((c) => c.id === id) ?? null); setShare({ ...DEF, ...(await getKV<Partial<Share>>(`circle.share.${id}`, {})) }); setPlaces(await getKV<Place[]>(`circle.places.${id}`, [])); setEvents(await getKV<Ev[]>(`circle.events.${id}`, [])); })(); }, [id]);
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(i); }, []);
  const refresh = async () => {
    const chs = await loadChannels(); const c = chs.find((x) => x.id === id); if (!c) return; const keys = keyMap(chs); const list = (await dbStore.list(id, 400)).filter((m) => m.kind === 'loc');
    const rows = await Promise.all(list.map(async (m) => ({ from: m.from, name: m.name, ts: m.ts, text: await readText(m, keys) }))); const mem = latestByMember(rows); setMembers(mem);
    const evs: Ev[] = []; for (const m of mem) { const p = prev.current.get(m.from); if (seen.current) for (const tr of transitions(places, p ?? null, m.loc)) evs.push({ at: Date.now(), text: t(tr.kind === 'arrive' ? 'circ.arrived' : 'circ.left', { name: m.name || '?', place: tr.place.name }) }); prev.current.set(m.from, { la: m.loc.la, lo: m.loc.lo }); }
    seen.current = true;
    if (evs.length) { const all = [...evs, ...events].slice(0, 30); setEvents(all); void setKV(`circle.events.${id}`, all); for (const e of evs) void notifyNow(t('circ.title'), e.text); }
  };
  useEffect(() => { void refresh(); return onMeshChange(() => void refresh()); }, [id, places]);
  const update = async (s: Partial<Share>) => { const n = { ...share, ...s }; setShare(n); await setKV(`circle.share.${id}`, n); };
  const battery = async (): Promise<number | null> => { try { const b = await (navigator as any).getBattery?.(); return b ? b.level : null; } catch { return null; } };
  const send = async (st: LocState, p = pos) => {
    if (!me || !ch || !p) return; const bt = await battery();
    const m = await createMessage(me, { id: ch.id, key: keyMap([ch]).get(ch.id) }, encodeLoc(p.la, p.lo, p.ac, bt, st, Date.now(), share.precision), 'loc');
    await getNode().publish(m); await dbStore.markMine(m.id); setSent(Date.now()); last.current = Date.now(); void refresh();
  };
  useEffect(() => {
    if (!navigator.geolocation) return; setErr('');
    const w = navigator.geolocation.watchPosition((g) => { const p = { la: g.coords.latitude, lo: g.coords.longitude, ac: g.coords.accuracy }; setPos(p); }, () => setErr(t('circ.nogps')), { enableHighAccuracy: true, maximumAge: 20000, timeout: 30000 });
    return () => navigator.geolocation.clearWatch(w);
  }, []);
  useEffect(() => { // share on a timer while the app is open
    if (!share.on || !pos) return; let dead = false;
    const tick = async () => { if (dead) return; const every = intervalFor(share.mode, await battery()) * 1000; if (Date.now() - last.current >= every) await send('ok'); };
    void tick(); const i = setInterval(() => void tick(), 15000); return () => { dead = true; clearInterval(i); };
  }, [share.on, share.mode, share.precision, !!pos, ch?.id]);
  const mePlain = useMemo(() => pos, [pos?.la, pos?.lo]);
  const addPlace = async () => { if (!pos || !pname.trim()) return; const n = [...places, { id: String(Date.now()), name: pname.trim().slice(0, 32), la: pos.la, lo: pos.lo, r: 150 }]; setPlaces(n); setPname(''); await setKV(`circle.places.${id}`, n); };
  const delPlace = async (pid: string) => { const n = places.filter((p) => p.id !== pid); setPlaces(n); await setKV(`circle.places.${id}`, n); };
  const leave = async () => { await removeChannel(id); await setKV('circles.ids', (await loadCircleIds()).filter((x) => x !== id)); go('circles'); };
  const showInvite = async () => { const pass = await getKV<string>(`circle.pass.${id}`, ''); if (pass && ch) setInvite(await packText({ n: ch.name, p: pass }, JOIN)); };
  if (!me || !ch) return <main class="stack"><p>{t('app.loading')}</p><a class="btn" href={href('circles')}>{t('circ.title')}</a></main>;
  const FR = { live: 'circ.f.live', recent: 'circ.f.recent', old: 'circ.f.old', stale: 'circ.f.stale' } as const;
  const age = (ts: number) => { const a = ago(ts, now); return t(`circ.ago.${a.unit}`, { n: a.n }); };
  const others = members.filter((m) => m.from !== me.pub); const mine = members.find((m) => m.from === me.pub);
  return (
    <main class="stack"><h1>{ch.name}</h1>
      <p class="muted">{t('circ.members', { n: members.length })} · {t('circ.link')}</p>
      {members.some((m) => m.loc.st === 'sos') && <p class="danger-box" role="alert">🆘 {t('circ.sos.alert', { name: members.find((m) => m.loc.st === 'sos')!.name })}</p>}
      {err && <p class="danger-box" role="alert">{err}</p>}
      <section class="card stack"><h2>{t('circ.share')}</h2>
        <label class="row"><input type="checkbox" checked={share.on} onChange={(e) => void update({ on: (e.target as HTMLInputElement).checked })} /><span>{share.on ? t('circ.share.on') : t('circ.share.off')}</span></label>
        <label class="row">{t('circ.mode')}<select value={share.mode} onChange={(e) => void update({ mode: (e.target as HTMLSelectElement).value as Share['mode'] })}><option value="live">{t('circ.mode.live')}</option><option value="saver">{t('circ.mode.saver')}</option></select></label>
        <label class="row">{t('circ.precision')}<select value={share.precision} onChange={(e) => void update({ precision: (e.target as HTMLSelectElement).value as SharePrecision })}><option value="exact">{t('circ.precision.exact')}</option><option value="approx">{t('circ.precision.approx')}</option></select></label>
        <div class="grid2"><button class="btn primary" disabled={!pos} onClick={() => void send('checkin')}>✅ {t('circ.checkin')}</button><button class="btn btn-danger" disabled={!pos} onClick={() => void send('sos')}>🆘 {t('circ.sos')}</button></div>
        <p class="muted" role="status">{pos ? t('circ.mypos', { acc: Math.round(pos.ac) }) : t('circ.locating')}{sent ? ` · ${t('circ.sent', { when: age(sent) })}` : ''}</p>
        <p class="muted">{t('circ.foreground')}</p>
      </section>
      {mePlain && <section class="card stack"><h2>{t('circ.radar')}</h2><Radar me={mePlain} members={others} now={now} /></section>}
      <section class="stack"><h2>{t('circ.people')}</h2>
        {others.length === 0 ? <p class="muted">{t('circ.nobody')}</p> : <ul class="list">{others.map((m) => { const r = pos ? relative(pos, m.loc) : null; const f = freshness(m.loc.ts, now);
          return <li class="card stack"><div class="row"><b style="flex:1">{m.loc.st === 'sos' ? '🆘 ' : ''}{m.name || '?'}</b><span class="badge">{t(FR[f])}</span></div>
            <div class="muted">{age(m.loc.ts)}{m.loc.bt != null ? ` · 🔋 ${m.loc.bt}%` : ''} · ±{m.loc.ac} m{r ? ` · ${fmtDistance(r.d)} ` : ''}{r ? <span style={`display:inline-block;transform:rotate(${r.br}deg)`} aria-label={`${Math.round(r.br)}°`}>↑</span> : null}{r ? ` ${Math.round(r.br)}°` : ''}</div>
            <div class="muted" dir="ltr">{m.loc.la.toFixed(5)}, {m.loc.lo.toFixed(5)}</div>
            {places.filter((p) => relative({ la: p.la, lo: p.lo }, m.loc).d <= p.r).map((p) => <span class="badge">📍 {p.name}</span>)}</li>; })}</ul>}
        {mine && <p class="muted">{t('circ.me')}: {age(mine.loc.ts)}</p>}
      </section>
      <section class="card stack"><h2>{t('circ.places')}</h2><p class="muted">{t('circ.places.hint')}</p>
        {places.length > 0 && <ul class="list">{places.map((p) => <li class="row"><span style="flex:1">📍 {p.name} · {p.r} m</span><button class="btn" aria-label={t('common.delete')} onClick={() => void delPlace(p.id)}>✕</button></li>)}</ul>}
        <div class="row"><input style="flex:1" value={pname} onInput={(e) => setPname((e.target as HTMLInputElement).value)} placeholder={t('circ.places.name')} aria-label={t('circ.places.name')} /><button class="btn" disabled={!pos || !pname.trim()} onClick={() => void addPlace()}>{t('circ.places.add')}</button></div>
      </section>
      {events.length > 0 && <section class="card stack"><h2>{t('circ.events')}</h2><ul class="list">{events.slice(0, 10).map((e) => <li class="muted">{age(e.at)} · {e.text}</li>)}</ul></section>}
      <section class="card stack"><h2>{t('circ.invite')}</h2>
        {invite ? <><MultiQr text={invite} /><textarea readOnly rows={3} value={invite} style="inline-size:100%" onClick={(e) => (e.target as HTMLTextAreaElement).select()} aria-label={t('msg.joincode')} /></> : <button class="btn" onClick={() => void showInvite()}>{t('circ.invite.show')}</button>}
      </section>
      <div class="grid2"><a class="btn" href={href('messages', 'c', ch.id)}>💬 {t('circ.chat')}</a><button class="btn btn-danger" onClick={() => void leave()}>{t('circ.leave')}</button></div>
      <a class="btn btn-block" href={href('circles')}>{t('circ.title')}</a>
    </main>
  );
}
