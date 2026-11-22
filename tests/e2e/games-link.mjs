// Two isolated "devices" playing a game over the WebRTC game link (nearby mode: no STUN, no server).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH ?? 'playwright');
const PORT = 4176; const BASE = `http://localhost:${PORT}/`;
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = true; const check = (n, c, x = '') => { console.log(`${c ? '✓' : '✗'} ${n} ${x}`); if (!c) ok = false; };
try {
  await wait(2500);
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const device = async () => { const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } }); const p = await ctx.newPage(); await p.goto(BASE); await p.waitForSelector('main'); return p; };
  const go = async (p, h, sel = 'main') => { await p.goto(`${BASE}#/${h}`); await p.waitForSelector(sel); };
  const C = await device(), D = await device();
  await go(C, 'games/ttt', '[role=dialog]'); await go(D, 'games/ttt', '[role=dialog]'); await C.click('[role=dialog] button.primary'); await D.click('[role=dialog] button.primary');
  await C.click('button:has-text("Nearby (no internet)")'); await C.click('button:has-text("I create the game")');
  await C.waitForFunction(() => document.querySelector('textarea[aria-label="1. Show this code to the other device."]')?.value?.startsWith('SGMR'), null, { timeout: 15000 });
  const offer = await C.inputValue('textarea[aria-label="1. Show this code to the other device."]');
  await D.click('button:has-text("Nearby (no internet)")'); await D.click('button:has-text("I join a game")');
  await D.fill('textarea[aria-label="Paste or scan the code your friend created."]', offer); await D.click('button:has-text("Connect")');
  await D.waitForFunction(() => document.querySelector('textarea[aria-label="Show this answer code to the first device."]')?.value?.startsWith('SGMR'), null, { timeout: 15000 });
  const answer = await D.inputValue('textarea[aria-label="Show this answer code to the first device."]');
  await C.fill('textarea[aria-label="2. Paste the answer from the other device here."]', answer); await C.click('button:has-text("Connect")');
  await C.waitForSelector('button:has-text("Connected! Play")', { timeout: 20000 }); await D.waitForSelector('button:has-text("Connected! Play")', { timeout: 20000 });
  check('two phones paired over the game link', true);
  await C.click('button:has-text("Connected! Play")'); await D.click('button:has-text("Connected! Play")');
  await C.waitForSelector('.gm-cell'); await D.waitForSelector('.gm-cell');
  check('host is player 1 and moves first', (await C.textContent('main')).includes('Your turn') && (await D.textContent('main')).includes("Friend's turn"));
  await C.click('.gm-cell >> nth=4');
  await D.waitForFunction(() => document.querySelectorAll('.gm-cell')[4].textContent === 'X', null, { timeout: 8000 });
  check('the move arrived on the other phone', true);
  await D.click('.gm-cell >> nth=0');
  await C.waitForFunction(() => document.querySelectorAll('.gm-cell')[0].textContent === 'O', null, { timeout: 8000 });
  check('the reply arrived back', true);
  await D.click('.gm-cell >> nth=8'); // not D's turn any more? it is C's: must be ignored
  await wait(400); check('moving out of turn is ignored', (await C.$$eval('.gm-cell', (e) => e[8].textContent)) === '');
  await C.click('button:has-text("New game")');
  await D.waitForFunction(() => [...document.querySelectorAll('.gm-cell')].every((c) => !c.textContent), null, { timeout: 8000 });
  check('new game resets both phones', true);
  await browser.close();
} catch (e) { console.error(e); ok = false; } finally { srv.kill(); }
process.exit(ok ? 0 : 1);
