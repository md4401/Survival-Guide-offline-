// Builds a tiny static site (privacy policy, terms, index) from docs/PRIVACY.md and docs/TERMS.md for GitHub Pages: node scripts/build-site.mjs
import fs from 'node:fs';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/`(.+?)`/g, '<code>$1</code>').replace(/\[(.+?)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>');
function md(src) {
  const out = []; let list = false;
  for (const raw of src.split('\n')) {
    const l = raw.trimEnd();
    const h = /^(#{1,3})\s+(.*)$/.exec(l); const li = /^[-*]\s+(.*)$/.exec(l);
    if (li) { if (!list) { out.push('<ul>'); list = true; } out.push(`<li>${inline(li[1])}</li>`); continue; }
    if (list) { out.push('</ul>'); list = false; }
    if (h) out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); else if (l.trim()) out.push(`<p>${inline(l)}</p>`);
  }
  if (list) out.push('</ul>'); return out.join('\n');
}
const page = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>:root{color-scheme:light dark}body{font:16px/1.6 system-ui,sans-serif;max-width:46rem;margin:0 auto;padding:1.2rem}h1,h2,h3{line-height:1.2}a{color:#2a6b3a}@media(prefers-color-scheme:dark){body{background:#0b130e;color:#eef5ee}a{color:#b6e24b}}</style></head><body>${body}</body></html>`;
fs.mkdirSync('site', { recursive: true });
fs.writeFileSync('site/privacy.html', page('Privacy Policy / Política de Privacidade', md(fs.readFileSync('docs/PRIVACY.md', 'utf8'))));
fs.writeFileSync('site/terms.html', page('Terms of Use / Termos de Uso', md(fs.readFileSync('docs/TERMS.md', 'utf8'))));
const REPO = 'https://github.com/md4401/Survival-Guide-offline-';
const APK = REPO + '/releases/download/latest/survival-guide.apk';
fs.mkdirSync('site/img', { recursive: true });
for (const f of ['qr-apk.svg', 'qr-web.svg', 'hero.png']) if (fs.existsSync('docs/img/' + f)) fs.copyFileSync('docs/img/' + f, 'site/img/' + f);
fs.copyFileSync('public/icon-512.png', 'site/img/icon.png');
const landing = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Survival Guide Offline</title><meta name="description" content="Free offline survival guide: first aid, water, shelter, navigation, 40+ games. No ads, no account, no tracking."><link rel="icon" href="img/icon.png"><style>
:root{color-scheme:dark;--bg:#0b130e;--card:#13201a;--fg:#eef5ee;--mut:#9db3a3;--neon:#b6e24b}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.55 system-ui,sans-serif}
main{max-width:52rem;margin:0 auto;padding:1.4rem 1rem 3rem;text-align:center}
img.logo{width:96px;height:96px;border-radius:22px}h1{font-size:2.2rem;margin:.6rem 0 .2rem;line-height:1.1}p.sub{color:var(--mut);margin:.2rem auto 1.4rem;max-width:34rem}
.btns{display:flex;flex-wrap:wrap;gap:.7rem;justify-content:center;margin:1rem 0}
a.b{display:inline-block;padding:.95rem 1.4rem;border-radius:14px;font-weight:700;text-decoration:none;min-height:48px}
a.p{background:var(--neon);color:#0b130e}a.s{border:2px solid var(--neon);color:var(--neon)}
.card{background:var(--card);border-radius:18px;padding:1.1rem;margin:1.2rem 0;text-align:start}.card h2{margin:.1rem 0 .5rem;font-size:1.15rem;color:var(--neon)}
.qr{display:flex;gap:1.4rem;flex-wrap:wrap;justify-content:center}.qr figure{margin:0;text-align:center}.qr img{width:150px;height:150px;border-radius:12px;background:#fff}.qr figcaption{font-size:.85rem;color:var(--mut);margin-top:.3rem}
ol,ul{padding-inline-start:1.3rem}a{color:var(--neon)}.note{color:var(--mut);font-size:.9rem}.hide{display:none}
</style></head><body><main>
<img class="logo" src="img/icon.png" alt="Survival Guide icon"><h1>Survival Guide Offline</h1>
<p class="sub">First aid, water, shelter, navigation, tools and 40+ games. Everything works without internet. Free, no ads, no account, no tracking.</p>
<div class="btns"><a class="b p" id="apk" href="${APK}">Download for Android (APK)</a><a class="b s" href="app/">Open in the browser (PC / iPhone)</a></div>
<p class="note hide" id="andNote">Open the downloaded file and allow “install unknown apps” once. Updates arrive by themselves inside the app.</p>
<div class="card"><h2>On your computer? Scan to install on your phone</h2><div class="qr"><figure><img src="img/qr-apk.svg" alt="QR code: download the Android APK"><figcaption>Android APK</figcaption></figure><figure><img src="img/qr-web.svg" alt="QR code: open the web app"><figcaption>Web app (iPhone, PC)</figcaption></figure></div></div>
<div class="card"><h2>Install it like an app</h2><ul><li><b>Android:</b> the APK above (best: works fully offline, background features).</li><li><b>iPhone / iPad:</b> open the web app in Safari, Share, “Add to Home Screen”.</li><li><b>PC / Mac / Chromium:</b> open the web app, then the install icon in the address bar. Open it once online; after that it works offline.</li></ul></div>
<div class="card"><h2>Important</h2><p>The guides are general information and are <b>not professionally reviewed yet</b>. Never replace emergency services: call your local emergency number first.</p></div>
<p><a href="${REPO}">Source code (open source)</a> · <a href="privacy.html">Privacy / Privacidade</a> · <a href="terms.html">Terms / Termos</a> · <a href="${REPO}/blob/main/README.pt-BR.md">Português</a></p>
</main><script>try{if(/Android/i.test(navigator.userAgent)){document.getElementById('andNote').classList.remove('hide')}}catch(e){}</script></body></html>`;
fs.writeFileSync('site/index.html', landing);
console.log('site/ written');
