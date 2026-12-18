// Google Play assets: phone screenshots (1080x2160) and the feature graphic (1024x500), in English and Portuguese.
// Run: npm run build && node scripts/play-assets.mjs   (writes store/play/<lang>/)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH ?? 'playwright');
const PORT = 4191; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const SHOTS = [['home', ''], ['explore', 'explore'], ['guide-cpr', 'guide/firstaid.cpr'], ['scenarios', 'scenarios'], ['tools', 'tools'], ['games', 'games'], ['game-four', 'games/four'], ['prepare', 'prepare']];
const TEXT = { en: ['Survival Guide Offline', 'Works with no internet'], pt: ['Guia de Sobrevivência Offline', 'Funciona sem internet'] };
const icon = fs.readFileSync('public/icon.svg', 'utf8').replace('<svg ', '<svg width="260" height="260" ');
try {
  await wait(2500); const b = await chromium.launch();
  for (const lang of ['en', 'pt']) {
    const dir = `store/play/${lang}`; fs.mkdirSync(dir, { recursive: true });
    const ctx = await b.newContext({ viewport: { width: 360, height: 720 }, deviceScaleFactor: 3, locale: lang, isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    await p.goto(`http://localhost:${PORT}/#/settings`); await p.waitForSelector('select'); await p.selectOption('select', lang);
    await p.goto(`http://localhost:${PORT}/#/games`); await p.waitForSelector('.game-card'); await p.uncheck('input[type=checkbox]'); // no tutorial dialog in the shots
    let n = 1;
    for (const [name, route] of SHOTS) {
      await p.goto(`http://localhost:${PORT}/#/${route}`); await p.waitForSelector('main'); await wait(900);
      if (name === 'game-four') { await p.click('button.primary >> nth=0'); await wait(500); await p.click('.disc >> nth=3'); await wait(900); }
      await p.screenshot({ path: `${dir}/phone-${n++}-${name}.png` });
    }
    await ctx.close();
    const f = await b.newPage({ viewport: { width: 1024, height: 500 } });
    await f.setContent(`<body style="margin:0;width:1024px;height:500px;display:flex;align-items:center;gap:48px;padding:0 70px;box-sizing:border-box;background:radial-gradient(60% 120% at 90% 0%,#1d3b24,transparent 60%),linear-gradient(135deg,#0b130e,#13221a);font-family:system-ui,sans-serif;color:#eef5ee"><div style="flex:none;filter:drop-shadow(0 16px 30px rgba(0,0,0,.5))">${icon.replace('width="260" height="260"', 'width="300" height="300"')}</div><div><div style="font-size:64px;font-weight:800;line-height:1.05;color:#fff">${TEXT[lang][0]}</div><div style="margin-top:18px;font-size:34px;color:#b6e24b;font-weight:700">${TEXT[lang][1]}</div><div style="margin-top:26px;font-size:24px;color:#a6b9aa">${lang === 'en' ? 'First aid · Water · Shelter · Navigation · Tools · Games' : 'Primeiros socorros · Água · Abrigo · Navegação · Ferramentas · Jogos'}</div></div></body>`);
    await f.screenshot({ path: `${dir}/feature-graphic.png` }); await f.close();
  }
  await b.close(); console.log('Play assets written to store/play/');
} finally { srv.kill(); }
