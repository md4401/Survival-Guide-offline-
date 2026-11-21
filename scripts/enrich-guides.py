#!/usr/bin/env python3
"""Adds illustration and detail sections to guides (en + pt) from scripts/enrich/*.txt.
Format: '## guide.id | figure-id' then lines 'D:', 'S:', 'H:', 'P:' = details, signs, help, tips, each 'English | Portuguese'.
Idempotent: existing figure/details/signs/help/tips blocks are replaced. Other languages are left as they are."""
import re, glob, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEYS = {'D': 'details', 'S': 'signs', 'H': 'help', 'P': 'tips'}
q = lambda s: s.replace('\\', '\\\\').replace('"', '\\"')
def parse(text):
    out, cur = [], None
    for line in text.splitlines():
        if not line.strip(): continue
        if line.startswith('## '):
            f = [x.strip() for x in line[3:].split('|')]; cur = {'id': f[0], 'fig': f[1] if len(f) > 1 else '', 'D': [], 'S': [], 'H': [], 'P': []}; out.append(cur)
        else:
            k, _, v = line.partition(':'); en, _, pt = v.strip().partition(' | '); cur[k.strip()].append((en.strip(), pt.strip()))
    return out
def find(lang, gid):
    for p in glob.glob(f'{ROOT}/content/{lang}/**/*.md', recursive=True):
        t = open(p, encoding='utf8').read()
        if re.search(r'^id: ' + re.escape(gid) + r'\s*$', t, re.M): return p, t
    return None, None
def patch(text, e, li):
    head, sep, rest = text.partition('\n---\n')[0], '\n---\n', text.partition('\n---\n')[2]
    m = re.match(r'^---\n(.*?)\n---\n(.*)$', text, re.S); fm, body = m.group(1), m.group(2)
    for k in ['figure', 'details', 'signs', 'help', 'tips']:
        fm = re.sub(r'^' + k + r':.*(?:\n(?:  - .*|  -.*))*', '', fm, flags=re.M); fm = re.sub(r'\n{2,}', '\n', fm).strip('\n')
    add = ''
    if e['fig']: add += f"figure: {e['fig']}\n"
    for c, name in KEYS.items():
        if e[c]: add += f"{name}:\n" + ''.join(f'  - "{q(x[li])}"\n' for x in e[c])
    if re.search(r'^review:', fm, re.M): fm = re.sub(r'^review:', add + 'review:', fm, count=1, flags=re.M)
    else: fm += '\n' + add.rstrip('\n')
    return f'---\n{fm}\n---\n{body}'
n = 0
for f in sorted(glob.glob(f'{ROOT}/scripts/enrich/*.txt')):
    for e in parse(open(f, encoding='utf8').read()):
        for li, lang in enumerate(('en', 'pt')):
            p, t = find(lang, e['id'])
            if not p: print('missing', lang, e['id']); continue
            open(p, 'w', encoding='utf8').write(patch(t, e, li))
        n += 1
print(n, 'guides enriched')
