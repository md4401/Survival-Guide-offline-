import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../../i18n';
import { getKV, setKV } from '../../db/dexie';
import { beep, buzz } from '../../lib/beep';

export interface GameMeta { id: string; icon: string; title: string; cat: string; from: string; to: string }
const HOW: Record<string, string> = { ttt: 'gm.ttt.how2' };
const MODES = new Set(['ttt', 'four', 'reversi', 'mancala', 'checkers', 'chess', 'dots']);
const BOT_ONLY = new Set(['dominoes', 'ships', 'cards', 'hearts']);
const calm = () => document.documentElement.dataset.battery === '1' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const PAL = ['#ffd23f', '#ff6b6b', '#4ecdc4', '#7bd7ff', '#c77dff', '#9bf06a', '#ff9f43'];

export async function recordWin(id: string) { const w = await getKV<Record<string, number>>('games.wins', {}); w[id] = (w[id] ?? 0) + 1; await setKV('games.wins', w); }
export async function tutorialsOn() { return !(await getKV<boolean>('games.tut.off', false)); }

function Confetti({ n = 46 }: { n?: number }) {
  return <div class="confetti" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i style={`--x:${Math.random() * 100}%;--dx:${(Math.random() - 0.5) * 40}vw;--d:${1.3 + Math.random() * 1.2}s;--s:${6 + Math.random() * 8}px;--r:${Math.random() * 720}deg;background:${PAL[i % PAL.length]};animation-delay:${Math.random() * 0.3}s`} />)}</div>;
}

/** Wraps a game: banner, a how-to-play dialog before the first game, and a celebration when a result appears. */
export function GameFrame({ meta, children }: { meta: GameMeta; children: any }) {
  const [open, setOpen] = useState(false); const [dont, setDont] = useState(false); const [fx, setFx] = useState<'win' | 'lose' | 'done' | ''>(''); const ref = useRef<HTMLDivElement>(null); const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => { let on = true; (async () => { const off = !(await tutorialsOn()); const seen = await getKV<boolean>(`games.tut.${meta.id}`, false); if (on && !off && !seen) setOpen(true); })(); return () => { on = false; }; }, [meta.id]);
  useEffect(() => { if (open) btn.current?.focus(); }, [open]);
  useEffect(() => {
    const el = ref.current; if (!el) return; let fired = false; let timer: any;
    const check = () => {
      const box = el.querySelector('.danger-box[role=status]'); if (!box) { fired = false; return; } if (fired) return; fired = true; const txt = box.textContent?.trim() ?? '';
      const won = txt === t('gm.won') || txt === t('gm.winner', { n: 1 }) || txt === t('gm.winner', { n: 2 }); const lost = txt === t('gm.lost') || txt === t('gm.over') || /^(The word was|A palavra era)/.test(txt);
      const kind = won ? 'win' : lost ? 'lose' : txt === t('gm.draw') ? '' : 'done'; if (!kind) return; setFx(kind); clearTimeout(timer); timer = setTimeout(() => setFx(''), 2600);
      if (kind === 'lose') { beep(300, 160, 0.25); setTimeout(() => beep(200, 260, 0.25), 170); buzz([60, 40, 60]); } else { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 130, 0.25), i * 110)); buzz([40, 30, 40, 30, 90]); if (kind === 'win') void recordWin(meta.id); }
    };
    const mo = new MutationObserver(check); mo.observe(el, { childList: true, subtree: true, characterData: true }); check(); return () => { mo.disconnect(); clearTimeout(timer); };
  }, [meta.id]);
  const close = () => { setOpen(false); void setKV(`games.tut.${meta.id}`, true); if (dont) void setKV('games.tut.off', true); };
  const how = t(HOW[meta.id] ?? `gm.${meta.id}.how`);
  return (
    <div ref={ref} class={`game-frame ${fx ? `fx-${fx}` : ''}`} style={`--g1:${meta.from};--g2:${meta.to}`}>
      <div class="game-banner" role="region" aria-label={t(meta.title)}><span class="gb-ico" aria-hidden="true">{meta.icon}</span><b>{t(meta.title)}</b><button class="gb-help" aria-label={t('gm.help')} onClick={() => setOpen(true)}>?</button></div>
      {children}
      {fx && !calm() && fx !== 'lose' && <Confetti n={fx === 'win' ? 56 : 24} />}
      {open && (
        <div class="modal-back" onClick={(e) => e.target === e.currentTarget && close()} onKeyDown={(e) => e.key === 'Escape' && close()}>
          <div class="modal tut" role="dialog" aria-modal="true" aria-labelledby="tut-t" style={`--g1:${meta.from};--g2:${meta.to}`}>
            <div class="tut-hero" aria-hidden="true"><span>{meta.icon}</span></div>
            <h2 id="tut-t" class="tut-title">{t(meta.title)}</h2>
            <h3>{t('gm.tut.how')}</h3><p>{how}</p>
            {MODES.has(meta.id) && <p class="tut-tip">💡 {t('gm.tip.modes')}</p>}
            {BOT_ONLY.has(meta.id) && <p class="tut-tip">💡 {t('gm.tip.levels')}</p>}
            <label class="row"><input type="checkbox" checked={dont} onChange={() => setDont(!dont)} /><span>{t('gm.tut.dont')}</span></label>
            <button ref={btn} class="primary btn-block" onClick={close}>{t('gm.tut.go')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
