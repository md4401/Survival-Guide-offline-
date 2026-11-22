// Run: npm run build && npm run test:a11y   Sweeps the main screens in English, Portuguese and Arabic at phone width:
// automated accessibility rules (axe-core), no horizontal page scroll, and no uncaught errors.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH ?? 'playwright');
const axeSrc = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const PORT = 4174;
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ROUTES = ['', 'explore', 'more', 'tools', 'prepare', 'scenarios', 'guides', 'guides/nature', 'guide/water.diy-filter', 'guide/firstaid.cpr', 'guide/nav.shadow-stick', 'figures', 'guide/scenario.lost-in-forest', 'triage', 'emergency', 'search', 'settings', 'circles', 'messages', 'messages/geo', 'assistant', 'assistant/models', 'tools/calculator', 'tools/cpr', 'tools/lightning', 'tools/daylight', 'tools/incident', 'tools/ration', 'tools/foodsafe', 'tools/chlorine', 'tools/evac', 'tools/hike', 'tools/headcount', 'tools/shifts', 'tools/inclinometer', 'tools/coords', 'tools/autonomy', 'tools/vitals', 'tools/hydration', 'tools/meds', 'tools/housemap', 'tools/daily', 'tools/sms', 'tools/stars', 'games/memory', 'games', 'games/memory', 'games/ttt', 'games/hangman', 'games/scramble', 'games/mines', 'games/g2048', 'games/simon', 'games/dice', 'games/picker', 'games/teams', 'games/breathe', 'games/tally', 'games/sudoku', 'games/four', 'games/reversi', 'games/slide', 'games/snake', 'games/wordle', 'games/sort', 'games/popit', 'games/mancala', 'games/checkers', 'games/chess', 'games/dots', 'games/solitaire', 'games/flow', 'games/blocks', 'games/wsearch', 'games/yatzy', 'games/ships', 'games/cards', 'games/dominoes', 'games/pong', 'games/tower', 'games/flappy', 'games/darts', 'games/freecell', 'games/spider', 'games/hearts', 'games/ludo', 'games/archery', 'tools/trip', 'tools/contractions', 'tools/consumption', 'learn/trees/clouds', 'tools/converter', 'tools/notes', 'tools/agenda', 'tools/level', 'tools/decibel', 'tools/metal', 'compass', 'torch', 'whistle', 'numbers', 'signal', 'world', 'learn', 'library', 'plans', 'about', 'system', 'crisis'];
const SKIP = new Set(['color-contrast']); // contrast is checked on the design tokens in tests/contrast.test.ts
let bad = 0; const report = (m) => { console.log(m); bad++; };
try {
  await wait(2500);
  const browser = await chromium.launch();
  for (const lang of ['en', 'pt', 'ar']) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } }); const page = await ctx.newPage(); const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`http://localhost:${PORT}/#/settings`); await page.waitForSelector('select'); await page.selectOption('select', lang); await wait(300);
    for (const r of ROUTES) {
      await page.goto(`http://localhost:${PORT}/#/${r}`); await wait(450);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (over > 1) report(`✗ [${lang}] #/${r}: page is ${over}px wider than the screen`);
      await page.evaluate(axeSrc);
      const res = await page.evaluate(async (skip) => (await window.axe.run(document, { resultTypes: ['violations'], rules: Object.fromEntries(skip.map((s) => [s, { enabled: false }])) })).violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0].html.slice(0, 90)}`), [...SKIP]);
      for (const v of res) report(`✗ [${lang}] #/${r}: ${v}`);
      if (r === 'games') await page.uncheck('input[type=checkbox]'); // later game screens are swept without the tutorial dialog
    }
    if (errors.length) report(`✗ [${lang}] uncaught errors: ${errors.slice(0, 3).join(' | ')}`);
    await ctx.close();
  }
  await browser.close();
} finally { srv.kill(); }
console.log(bad ? `\n${bad} problem(s)` : '✓ accessibility and layout sweep clean');
process.exit(bad ? 1 : 0);
