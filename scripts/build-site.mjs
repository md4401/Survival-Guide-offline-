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
fs.writeFileSync('site/index.html', page('Survival Guide Offline', '<h1>Survival Guide Offline</h1><p>Offline survival guide for Android. Free, no ads, no account, no tracking.</p><ul><li><a href="privacy.html">Privacy Policy / Política de Privacidade</a></li><li><a href="terms.html">Terms of Use / Termos de Uso</a></li><li><a href="https://github.com/md4401/Survival-Guide-offline-">Source code</a></li></ul>'));
console.log('site/ written');
