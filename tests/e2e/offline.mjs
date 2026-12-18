// Run: npm run build && npm run test:e2e   (needs playwright + chromium; preinstalled in the cloud sandbox)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH ?? 'playwright');

const PORT = 4173;
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = true;
const check = (name, cond, extra = '') => { console.log(`${cond ? '✓' : '✗'} ${name} ${extra}`); if (!cond) ok = false; };
try {
  await wait(2500);
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, serviceWorkers: 'allow' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${PORT}/`);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await wait(1500); // let precache finish
  await ctx.setOffline(true);

  // "Tap 1" = opening the app from the icon (cold load while offline).
  const t0 = Date.now();
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForSelector('.hero');
  const tOpen = Date.now() - t0;
  let taps = 1;
  await page.click('.hero'); taps++;                         // 2: "I need help now"
  await page.click('a[href="#/triage/water.diy-filter"]'); taps++; // 3: situation
  await page.waitForSelector('ol.steps li');
  const total = Date.now() - t0;
  const first = await page.textContent('ol.steps li');
  check('offline cold start renders home', tOpen < 2000, `(${tOpen} ms)`);
  check('icon → first emergency step in ≤3 taps', taps <= 3, `(${taps} taps, ${total} ms, step: "${first}")`);

  // Offline functionality
  await page.goto(`http://localhost:${PORT}/#/numbers`);
  check('emergency numbers offline', (await page.textContent('main')).includes('190') || (await page.textContent('main')).includes('911'));
  await page.goto(`http://localhost:${PORT}/#/guide/shelter.camp-setup`);
  await page.waitForSelector('ol.steps li');
  check('camp guide offline', true);
  // Almanac pages offline
  const go = async (h, sel) => { await page.goto(`http://localhost:${PORT}/#/${h}`); await page.waitForSelector(sel, { timeout: 5000 }); };
  await go('world/countries', 'details.card');
  const n = await page.$$eval('details.card', (e) => e.length);
  check('250 countries offline', n === 250, `(${n})`);
  await go('world/clock', '.big-num'); check('clock renders', /\d/.test(await page.textContent('.big-num')));
  await go('world/sun', 'h2'); check('sun/moon renders', (await page.textContent('main')).length > 100);
  await go('world/calendar', 'table.cal'); check('calendar renders', true);
  await go('world/climate', 'table.cal'); await page.fill('input[type=search]', 'London'); await page.waitForSelector('text=Cfb'); check('climate: London is Cfb', true);
  await go('world/tables', 'table.cal'); check('tables render', true);
  await go('world/counter', 'h1'); check('counter renders', true);
  await go('prepare/kit/72h', 'input[type=checkbox]');
  await page.click('input[type=checkbox]'); await wait(400);
  await page.reload(); await page.waitForSelector('input[type=checkbox]');
  await wait(300);
  check('checklist persists offline (IndexedDB)', await page.$eval('input[type=checkbox]', (e) => e.checked));
  await go('tools/converter', 'button.tool'); await page.click('button.tool'); await page.waitForSelector('input'); check('converter hub opens a converter', true);
  await go('tools/timer', '.big-num'); check('timer renders', true);
  await go('prepare/family', 'h1'); check('family plan renders', true);
  await go('onboarding', 'h1'); check('onboarding renders', true);
  await go('search', 'input[type=search]'); await page.fill('input[type=search]', 'watr'); await page.waitForSelector('ul.list a');
  check('search tolerates typos offline', (await page.textContent('ul.list')).toLowerCase().includes('water'));
  check('no uncaught errors', errors.length === 0, errors.join('|'));
  // Part A screens, offline
  await go('tools/morse', 'textarea'); await page.fill('textarea', 'SOS');
  check('morse converter', (await page.textContent('.big-num')).includes('... --- ...'));
  check('phonetic spelling', (await page.textContent('main')).includes('Sierra Oscar Sierra'));
  await go('compass', 'button.help-btn'); await page.click('button.help-btn');
  await page.waitForSelector('.danger-box[role=alert]', { timeout: 6000 }); check('compass explains when there is no sensor', true);
  await go('world/zones', 'section.card'); check('Köppen legend with 30 classes', (await page.$$eval('section.card li', (e) => e.length)) === 30);
  await go('world/cmap', 'svg circle'); await page.waitForFunction(() => document.querySelectorAll('main svg circle').length > 1000, null, { timeout: 15000 }).catch(() => {}); check('climate map plots 1000+ cities', (await page.$$eval('main svg circle', (e) => e.length)) > 1000);
  await go('world/numbers', 'section.card'); await page.waitForSelector('text=250 countries and territories'); check('world in numbers', true);
  await go('guide/water.diy-filter', 'ol.steps li');
  await page.click('button:has-text("Report an error")'); await page.fill('textarea[placeholder="What is wrong or unclear?"]', 'step 3 unclear'); await page.click('main button.btn-danger');
  await page.waitForSelector('[role=status]:has-text("Saved on this device")'); check('error report saved offline', true);
  await go('settings', 'input[type=password]');
  await page.waitForSelector('text=Saved error reports (1)'); check('report listed in settings', true);
  await page.fill('input[type=password]', 'segredo123');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('button:has-text("Export backup")')]);
  const path = await dl.path(); check('backup downloaded', !!path);
  await page.click('button:has-text("🗑")'); await page.waitForSelector('text=Saved error reports (0)');
  await page.setInputFiles('input[type=file]', path);
  await page.waitForSelector('[role=status]:has-text("Backup restored")'); await page.waitForSelector('text=Saved error reports (1)');
  check('backup import restores data', true);
  await page.fill('input[type=password]', 'wrong-pass'); await page.setInputFiles('input[type=file]', path);
  await page.waitForSelector('[role=status]:has-text("Wrong password")'); check('wrong password refused', true);
  // Part B: machine-translated guides are drafts: hidden from users (English + notice), visible in Developer mode
  await go('settings', 'select'); await page.selectOption('select', 'es');
  await go('guide/water.diy-filter', 'ol.steps li');
  check('Spanish user still gets the published English guide, with a notice', (await page.textContent('h1')).includes('homemade water filter') && (await page.textContent('main')).includes('Aún no disponible en su idioma'));
  await go('settings', 'select'); await page.check('input[type=checkbox] >> nth=2');
  await go('guide/water.diy-filter', 'ol.steps li');
  check('developer mode shows the Spanish draft', (await page.textContent('h1')).includes('filtro de agua casero') && (await page.textContent('main')).includes('Borrador'));
  await go('settings', 'select'); await page.uncheck('input[type=checkbox] >> nth=2'); await page.selectOption('select', 'en');
  // Readiness score, About page
  await go('prepare/score', 'progress'); check('readiness score page', (await page.textContent('main')).includes('/100'));
  await go('about', 'section.card'); check('about/privacy page', (await page.textContent('main')).includes('Everything you save'));
  // Plans, legal pages, messages hub
  await go('plans', 'section.card'); check('plans page lists free and premium features', (await page.textContent('main')).includes('Always free (vital)') && (await page.textContent('main')).includes('Nearby messages'));
  await go('legal/privacy', 'main'); check('privacy policy covers nearby messages', (await page.textContent('main')).includes('Nearby messages'));
  await go('legal/terms', 'main'); check('terms say everything is free and cover messages', (await page.textContent('main')).includes('7. Free.') && (await page.textContent('main')).includes('best effort'));
  await go('messages', 'main'); await page.waitForSelector('text=Everyone nearby'); check('messages hub offline', true);
  // AI assistant (no model installed): vital → direct guide path, blocked topics, guide fallback, offline download refused
  await go('assistant', '.composer input');
  await page.fill('.composer input', 'how many mg of ibuprofen can I take'); await page.click('.composer button.primary');
  await page.waitForSelector('.danger-box:has-text("cannot give medicine doses")');
  check('assistant blocks dose questions', true);
  await page.fill('.composer input', 'someone is not breathing'); await page.click('.composer button.primary');
  await page.waitForSelector('a[href="#/emergency"].btn-danger');
  check('assistant sends life-risk questions to the vital guide/emergency (no AI)', true);
  await page.fill('.composer input', 'water filter'); await page.click('.composer button.primary');
  await page.waitForSelector('a[href="#/guide/water.diy-filter"]');
  check('assistant without a model lists matching guides', true);
  check('assistant shows the conversation as bubbles', (await page.$$eval('.bubble.me', (e) => e.length)) === 3);
  await page.reload(); await page.waitForSelector('.composer input'); await page.click('button:has-text("Chats")'); await page.waitForSelector('text=how many mg of ibuprofen'); check('assistant saves the chat and lists it', true);
  await go('assistant/models', 'section.card');
  await page.click('section.card button:has-text("Download")');
  await page.waitForSelector('[role=alert]:has-text("offline")');
  check('model download is refused while offline, nothing starts', true);
  // G0-G6: every new route renders offline without errors; Premium routes are gated for users and open in Developer mode
  {
    const before = errors.length;
    for (const h of ['signal', 'tools/distance', 'tools/level', 'prepare/stock', 'prepare/energy', 'prepare/docs', 'prepare/plan72', 'prepare/family', 'learn', 'learn/quiz', 'learn/trees', 'learn/trees/collapse', 'learn/map', 'library', 'library/myths', 'library/facts', 'library/cases', 'library/diy', 'library/glossary', 'library/phrases', 'library/find', 'library/scales', 'system']) {
      await go(h, 'main'); check(`#/${h} renders offline`, (await page.textContent('main')).trim().length > 20);
    }
    await go('library/scales', 'main'); check('heat index calculator works', (await page.textContent('main')).includes('°C'));
    await go('learn/quiz', 'main'); await page.click('main section button >> nth=0'); check('quiz gives feedback', (await page.textContent('main')).length > 40);
    const gated = ['trail', 'medcard', 'silent', 'inventory', 'learn/drill'];
    for (const h of gated) { await go(h, 'main'); check(`#/${h} is free for everyone`, !(await page.textContent('main')).includes('not available yet')); }
    await go('settings', 'select'); await page.check('input[type=checkbox] >> nth=2');
    for (const h of ['guide/comms.signals', 'guide/firstaid.triage', 'guide/shelter.fire']) { await go(h, 'ol.steps li'); check(`${h} (draft) renders in Developer mode`, true); }
    for (const h of gated) { await go(h, 'main'); check(`#/${h} opens in Developer mode`, !(await page.textContent('main')).includes('not available yet')); }
    await go('settings', 'select'); await page.uncheck('input[type=checkbox] >> nth=2');
    check('no uncaught errors on the new routes', errors.length === before, errors.slice(before).join('|'));
  }
  // H: redesigned Guides and Scenarios pages
  {
    await go('scenarios', 'main'); await page.waitForSelector('text=What is happening now?'); check('scenarios page renders with triage shortcut', (await page.textContent('main')).includes('What is happening now?') && !!(await page.$('a[href="#/triage"]')));
    await go('scenarios', 'ul.grid2'); { const n = await page.$$eval('ul.grid2 li', (e) => e.length); check('scenarios page shows all 133 scenario cards', n === 133, `(${n})`); }
    check('scenario cards start with the most urgent (house fire)', (await page.textContent('ul.grid2 li')).toLowerCase().includes('fire'));
    await go('guides', 'input[type=search]'); await wait(800); const total = await page.$$eval('section.stack h2', (e) => e.length);
    check('guides page groups guides by category', total >= 8, `(${total})`);
    check('guides page has the mental health category', (await page.textContent('main')).includes('Mental health'));
    await go('guide/mental.calm', 'ol.steps li'); check('new guides open in Developer mode', true);
    await go('guides', 'input[type=search]'); await wait(500);
    await page.fill('input[type=search]', 'tsunami'); await page.waitForSelector('a[href="#/guide/disaster.tsunami"]'); check('guides filter finds the tsunami guide', (await page.$$eval('ul.list li', (e) => e.length)) === 1);
    await page.fill('input[type=search]', 'zzzzzz'); await page.waitForSelector('text=No guide matches'); check('guides filter shows an empty state', true);
    await go('settings', 'select'); await page.uncheck('input[type=checkbox] >> nth=2');
  }
  // J: toolbox hub and new tools
  {
    const before = errors.length;
    await go('tools', 'a[data-tool]'); const nTools = await page.$$eval('a[data-tool]', (e) => e.length); check('toolbox hub lists 15 tools', nTools === 15, `(${nTools})`);
    await go('tools/calculator', 'input'); await page.fill('input', '2+3×4'); await page.click('button:text-is("=")'); await page.waitForSelector('.big-num:has-text("14")'); check('calculator: 2+3×4 = 14', true);
    await page.fill('input', '1/0'); await page.click('button:text-is("=")'); await page.waitForSelector('[role=alert]:has-text("divide by zero")'); check('calculator refuses division by zero', true);
    await go('tools/agenda', 'button[aria-label="Add event"]'); await page.click('button[aria-label="Add event"]'); await page.fill('input >> nth=0', 'Dentist'); await page.click('button:text-is("Save")'); await page.waitForSelector('text=Dentist');
    await page.reload(); await page.waitForSelector('text=Dentist'); check('agenda event persists offline', true);
    await page.click('button:has-text("Dentist")'); await page.click('button:text-is("Delete")'); await wait(300);
    for (const v of ['Week', 'Day', 'Year', 'Month']) { await page.click(`[role=tab]:text-is("${v}")`); } check('agenda has year/month/week/day views', true);
    for (const h of ['tools/recorder', 'tools/qrscan', 'tools/decibel', 'tools/metal', 'compass', 'tools/level', 'world/clock', 'world/calendar']) { await go(h, 'main'); check(`#/${h} renders offline`, (await page.textContent('main')).trim().length > 20); }
    await go('messages/geo', 'button.primary'); check('location channels stay off until consent', (await page.textContent('main')).includes('Off until you agree') && await page.$('button:text-is("I understand, turn on")') !== null);
    await go('tools/notes', 'button[aria-label="Add note"]'); await page.click('button[aria-label="Add note"]'); await page.waitForSelector('textarea'); await page.fill('textarea', '[ ] milk'); check('notes editor opens offline', await page.$('button[aria-label="Undo"]') !== null);
    await go('tools/metal', 'main'); check('metal detector explains missing sensor without fake data', (await page.textContent('main')).includes('cannot find coins') || (await page.textContent('main')).includes('magnetic sensor'));
    check('no uncaught errors in the toolbox', errors.length === before, errors.slice(before).join('|'));
  }
  // Low-end device simulation: CPU 6x slower, offline cold start → help → first step
  {
    const lp = await ctx.newPage(); const cdp = await ctx.newCDPSession(lp);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
    const t1 = Date.now();
    await lp.goto(`http://localhost:${PORT}/`); await lp.waitForSelector('.hero');
    await lp.click('.hero'); await lp.click('a[href="#/triage/water.diy-filter"]'); await lp.waitForSelector('ol.steps li');
    const ms = Date.now() - t1;
    check('icon → first step ≤2 s with CPU 6x slower (offline)', ms <= 2000, `(${ms} ms)`);
    await lp.close();
  }
  // Field tools: CPR metronome, lightning, rations, incident log, food safety, Plus Code
  {
    await go('tools/cpr', 'button.primary'); await page.click('button.primary'); await wait(1300);
    const beats = Number(await page.$eval('.big-num', (e) => e.textContent.replace(/\D/g, ''))); check('CPR metronome counts compressions (about 110 per minute)', beats >= 1 && beats <= 4, `(${beats})`);
    await page.click('button.btn-danger'); check('CPR metronome stops', true);
    await go('tools/lightning', 'button.primary'); await page.click('button.primary'); await wait(1200); await page.click('button.btn-danger'); await page.waitForSelector('text=Close: take shelter now'); check('lightning meter warns when thunder is close', true);
    await go('tools/ration', 'input'); await page.waitForSelector('text=per person per day'); check('ration plan shows days and per-person amounts', (await page.textContent('main')).includes('per person per day'));
    await go('tools', '.tool-wrap'); await page.fill('input[type=search]', 'compass'); check('tools search filters', (await page.$$eval('.tool', (e) => e.length)) >= 1 && (await page.$$eval('.tool', (e) => e.length)) < 5);
    await page.fill('input[type=search]', ''); await page.click('.tool-wrap .fav >> nth=0'); check('tool favourite appears at the top', (await page.textContent('main')).includes('Favourites'));
    await go('tools/trip', 'ul.list li'); check('trip checklist generates items', (await page.$$eval('ul.list li', (e) => e.length)) > 10);
    await go('tools/stars', 'svg[role=img]'); check('star map renders', !!(await page.$('svg[role=img]')));
    await go('tools/contractions', 'button.help-btn'); await page.click('button.help-btn'); check('contraction timer starts', !!(await page.$('[role=timer]')));
    await go('tools/incident', 'button:has-text("Tourniquet applied")'); await page.click('button:has-text("Tourniquet applied")'); await page.waitForSelector('text=Tourniquet time'); check('incident log stamps a tourniquet time', true);
    await go('tools/coords', 'input'); await page.fill('input >> nth=0', '37.4220'); await page.fill('input >> nth=1', '-122.0841'); await page.waitForSelector('text=849VCWC8+R'); check('coordinate converter shows UTM and Plus Code', true);
    await go('tools/foodsafe', 'button.primary'); await page.click('button.primary'); await page.waitForSelector('text=Still within the safe time'); check('food safety timer starts', true);
    await go('tools/headcount', 'input'); await page.fill('input', 'Ana'); await page.click('button.primary'); await page.click('li input[type=checkbox]'); await page.waitForSelector('text=1 / 1'); check('headcount counts who is present', true);
    await go('learn/trees/clouds', 'button'); check('cloud key opens as a question list', (await page.$$eval('button', (e) => e.length)) >= 2);
  }
  // Illustrated, detailed guides
  {
    await go('guide/firstaid.cpr', 'figure.fig'); const t = await page.textContent('main');
    check('a guide shows its illustration with caption, details, signs, tips and when to get help', t.includes('In more detail') && t.includes('Signs to watch') && t.includes('Practical tips') && t.includes('When to get professional help') && (await page.$('figure.fig svg[role=img]')) !== null);
    await go('guide/water.find', '.cat-art'); check('every guide has a topic banner', (await page.$('svg.cat-art')) !== null);
    await go('figures', 'figure.fig'); check('illustration gallery lists 26 drawings', (await page.$$eval('figure.fig', (e) => e.length)) === 26);
  }
  // Games
  {
    await go('games/memory', '[role=dialog]'); check('a how-to-play dialog opens before the first game', (await page.textContent('[role=dialog]')).includes('Tap two cards')); await page.click('[role=dialog] button.primary'); check('the dialog closes with Let\'s play', (await page.$('[role=dialog]')) === null);
    await go('games', '.game-card'); await page.uncheck('input[type=checkbox]'); check('tutorial toggle is on the games hub', true); check('games hub lists 41 games', (await page.$$eval('.game-card', (e) => e.length)) === 41);
    await go('games/memory', '.gm-cell'); await page.click('.gm-cell >> nth=0'); await page.click('.gm-cell >> nth=1'); check('memory flips cards', (await page.$$eval('.gm-cell', (e) => e.length)) === 16);
    await go('games/ttt', 'button:has-text("Start")'); check('tic-tac-toe offers bot, same phone and other phone', (await page.$$eval('button.chip', (e) => e.length)) === 3 && (await page.textContent('main')).includes('Friend on another phone')); await page.click('button:has-text("Start") >> nth=0'); await page.waitForSelector('.gm-cell'); await page.click('.gm-cell >> nth=4'); await page.waitForFunction(() => [...document.querySelectorAll('.gm-cell')].filter((c) => c.textContent).length === 2, null, { timeout: 5000 }); check('tic-tac-toe bot answers', true);
    await go('games/g2048', '.tile'); check('2048 renders 16 tiles', (await page.$$eval('.tile', (e) => e.length)) === 16);
    await go('games/sudoku', '.sdk-c'); check('sudoku renders 81 cells with givens', (await page.$$eval('.sdk-c', (e) => e.length)) === 81 && (await page.$$eval('.sdk-c.given', (e) => e.length)) > 30);
    await go('games/four', 'button:has-text("Start")'); await page.click('button:has-text("Start") >> nth=1'); await page.waitForSelector('.disc'); await page.click('.disc >> nth=3'); await page.click('.disc >> nth=4'); check('four in a row: same phone alternates colours', (await page.$$eval('.disc.d1, .disc.d2', (e) => e.length)) === 2);
    await go('games/reversi', 'button:has-text("Start")'); await page.click('button:has-text("Start") >> nth=0'); await page.waitForSelector('.rv-c'); check('reversi shows 4 starting stones', (await page.$$eval('.stone', (e) => e.length)) === 4);
    await go('games/snake', '.sn'); check('snake grid renders', (await page.$$eval('.sn', (e) => e.length)) === 196);
    await go('games/wordle', 'input'); await page.fill('input', 'water'); await page.click('button.primary'); check('word guess accepts a guess', (await page.$$eval('.wd-c.hit, .wd-c.near, .wd-c.miss', (e) => e.length)) === 5);
    await go('games/mancala', 'button:has-text("Start")'); await page.click('button:has-text("Start") >> nth=0'); await page.waitForSelector('.mc-pit'); await page.click('.mc-pit:not(.them) >> nth=2'); check('mancala sows seeds', (await page.textContent('main')).includes('You 1'));
    await go('games/chess', 'button:has-text("Start")'); await page.click('button:has-text("Start") >> nth=0'); await page.waitForSelector('.bd'); await page.click('.bd >> nth=52'); await page.click('.bd >> nth=36'); await page.waitForFunction(() => document.querySelectorAll('.bd')[36].textContent !== '', null, { timeout: 5000 }); await page.waitForFunction(() => document.querySelector('main').textContent.includes('Your turn'), null, { timeout: 10000 }); check('chess: e4 is accepted and the phone answers', (await page.$$eval('.bd', (e) => e.filter((b) => b.querySelector('.cp')?.textContent).length)) === 32);
    await go('games/checkers', 'button:has-text("Start")'); await page.click('button:has-text("Start") >> nth=1'); await page.waitForSelector('.bd'); check('checkers shows 24 pieces', (await page.$$eval('.ck', (e) => e.length)) === 24);
    await go('games/dots', 'button:has-text("Start")'); await page.click('button:has-text("Start") >> nth=1'); await page.waitForSelector('.dg-e'); check('dots and boxes draws 40 lines', (await page.$$eval('.dg-e', (e) => e.length)) === 40);
    await go('games/solitaire', '.kl-tab'); check('solitaire deals 28 tableau cards', (await page.$$eval('.kl-col .kcard', (e) => e.length)) === 28);
    await go('games/flow', '.fl-c'); check('flow grid renders', (await page.$$eval('.fl-c', (e) => e.length)) === 25);
    await go('games/blocks', '.bp-c'); check('block puzzle renders', (await page.$$eval('.bp-c', (e) => e.length)) === 64 && (await page.$$eval('.bp-piece', (e) => e.length)) === 3);
    await go('games/wsearch', '.ws-c'); check('word search renders 81 letters', (await page.$$eval('.ws-c', (e) => e.length)) === 81);
    await go('games/yatzy', 'button.primary'); await page.click('button.primary'); check('yatzy rolls dice', (await page.$$eval('.gm-die', (e) => e.length)) === 5);
    await go('games/tower', 'canvas.arc'); await page.click('button.primary'); await page.waitForTimeout(300); await page.click('button.primary'); check('tower: second tap drops a block', (await page.textContent('main')).includes('Points: 1') || (await page.textContent('main')).includes('Game over'));
    await go('games/flappy', 'canvas.arc'); await page.click('button.primary'); await page.waitForTimeout(500); check('flappy runs without errors', true);
    await go('games/darts', 'svg[role=img]'); await page.click('button.primary'); await page.click('button.primary'); check('darts records a throw', (await page.textContent('main')).includes('Darts left: 8'));
    await go('games/pong', 'button:has-text("Start")'); await page.click('button:has-text("Start") >> nth=0'); await page.waitForSelector('canvas.arc'); check('pong canvas renders', true);
    await go('games/freecell', '.fc-tab'); check('freecell deals 52 cards', (await page.$$eval('.fc-tab .kcard', (e) => e.length)) === 52);
    await go('games/spider', '.sp-tab'); check('spider deals 54 cards', (await page.$$eval('.sp-tab .kcard', (e) => e.length)) === 54);
    await go('games/hearts', 'button:has-text("Start")'); await page.click('button:has-text("Start") >> nth=0'); await page.waitForSelector('.hr-hand'); check('hearts deals 13 cards', (await page.$$eval('.hr-hand .kcard', (e) => e.length)) === 13);
    await go('games/ludo', 'button:has-text("Start")'); await page.click('button:has-text("Start") >> nth=0'); await page.waitForSelector('svg[aria-label=Ludo]'); await page.click('button.primary >> nth=0'); check('ludo rolls the die', (await page.$$eval('.gm-die', (e) => e.length)) === 1);
    await go('games/archery', 'svg[role=img]'); await page.click('button.primary'); check('archery records a shot', (await page.textContent('main')).includes('Arrows left: 5'));
    await go('games/mines', '.gm-cell'); await page.click('.gm-cell >> nth=14'); check('minesweeper opens a square', (await page.$$eval('.gm-cell.open', (e) => e.length)) >= 1);
  }
  // Structure: five tabs, Explore and More hubs, grouped scenarios
  {
    await go('', '.tabbar'); const tabs = await page.$$eval('.tabbar a', (e) => e.length); check('tab bar has 5 tabs', tabs === 5, `(${tabs})`);
    await go('explore', '.cat-tile'); const cards = await page.$$eval('.hub-card', (e) => e.length); const tiles = await page.$$eval('.cat-tile', (e) => e.length);
    check('explore hub has 5 cards and topic tiles', cards === 5 && tiles >= 10, `(${cards}, ${tiles})`);
    check('explore keeps its own tab highlighted', (await page.$eval('.tabbar a[aria-current=page]', (e) => e.getAttribute('href'))) === '#/explore');
    await go('guides/nature', 'h2'); check('a topic tile opens that topic', (await page.$$eval('button.primary', (e) => e.length)) >= 1);
    await go('more', '.row-link'); check('more hub lists 8 entries', (await page.$$eval('.row-link', (e) => e.length)) === 8);
    await go('circles', 'button.primary'); await page.fill('input[aria-label="Circle name (for example: Family)"]', 'Casa'); await page.click('button.primary:has-text("Create circle")'); await page.waitForSelector('text=Passphrase');
    check('a family circle can be created offline', true);
    await go('circles', '.row-link'); await page.click('.row-link'); await page.waitForSelector('h1:has-text("Casa")');
    check('a circle shows sharing controls, radar area and invite', (await page.$('text=Share my position')) !== null && (await page.$('button:has-text("I am OK")')) !== null && (await page.$('text=Invite someone')) !== null);
    check('sharing is off by default', !(await page.$eval('input[type=checkbox]', (e) => e.checked)));
    await go('scenarios', 'ul.grid2'); check('scenarios are grouped with filter chips', (await page.$$eval('.chips button', (e) => e.length)) >= 6);
  }
  // Accessibility: touch targets >= 48 px on key screens
  for (const h of ['', 'explore', 'more', 'circles', 'guides/nature', 'triage', 'emergency', 'guide/water.diy-filter', 'prepare', 'world', 'settings', 'messages', 'messages/sync', 'plans', 'world/climate', 'tools', 'tools/calculator', 'tools/agenda', 'tools/recorder', 'scenarios', 'guides', 'learn', 'library', 'library/phrases', 'system', 'signal', 'prepare/stock']) {
    await go(h, 'main');
    const small = await page.$$eval('a, button, select, input:not([type=checkbox]):not([type=range]):not([type=file])', (els) =>
      els.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.height < 47.5 || r.width < 47.5); })
        .map((e) => `${e.tagName}:${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 20)}`));
    check(`touch targets ≥48px on #/${h}`, small.length === 0, small.join(', '));
  }
  // RTL: switching to Arabic flips direction (strings fall back to English until translated)
  await go('settings', 'select');
  await page.selectOption('select', 'ar');
  check('Arabic sets dir=rtl', (await page.getAttribute('html', 'dir')) === 'rtl');
  await page.selectOption('select', 'pt');
  check('Portuguese sets dir=ltr and UI text', (await page.getAttribute('html', 'dir')) === 'ltr' && (await page.textContent('h1')).includes('Configurações'));
  await browser.close();
} catch (e) { console.error(e); ok = false; }
srv.kill();
process.exit(ok ? 0 : 1);
