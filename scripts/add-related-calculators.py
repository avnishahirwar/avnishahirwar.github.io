#!/usr/bin/env python3
"""Idempotently add a 'Related calculators' internal-link block and BreadcrumbList JSON-LD
to indexable English calculator pages. Related links come from the page's own directory category."""
import re, os, html as H, json, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
NX = re.compile(r'<meta\b[^>]*name="robots"[^>]*noindex', re.I)
d = open('calculator/site-directory.html', encoding='utf8').read()
cats = {}  # slug -> (cat id, cat title)
for m in re.finditer(r'<section class="section calculator-category" id="([^"]+)"><div class="section-head"><div><h2>([^<]+)</h2>([\s\S]*?)(?=<section class="section calculator-category"|</main>)', d):
    for s in re.findall(r'href="/calculators/([^"/]+)\.html"', m.group(3)):
        cats.setdefault(s, (m.group(1), H.unescape(m.group(2))))
members = {}
for s, (cid, _) in cats.items(): members.setdefault(cid, []).append(s)
def read(s):
    p = f'calculators/{s}.html'
    return open(p, encoding='utf8', errors='ignore').read() if os.path.isfile(p) else None
info = {}
for s in cats:
    t = read(s)
    if t is None: continue
    h = t[:t.lower().find('</head>')]
    if NX.search(h): continue
    m = re.search(r'<h1[^>]*>([^<]+)', t)
    if m: info[s] = H.unescape(m.group(1)).strip()
for cid in members: members[cid] = sorted(x for x in members[cid] if x in info)
added = crumbs = 0
for s in sorted(info):
    p = f'calculators/{s}.html'; t = open(p, encoding='utf8').read()
    cid, ctitle = cats[s]; changed = False
    if 'id="related-calculators"' not in t and '</main>' in t:
        links = len(re.findall(r'<a\b[^>]*href="(?:/|https://friendlycalculator\.in)', t))
        if links < 8:
            mem = members[cid]; i = mem.index(s)
            stop = {'calculator','converter','the','of','to','and','for','free','online','a','in','from'}
            tok = lambda x: set(re.findall(r'[a-z0-9]+', x.lower())) - stop
            mine = tok(s.replace('-', ' '))
            order = [mem[(i + k) % len(mem)] for k in range(1, len(mem))]
            rel = sorted(order, key=lambda r: -len(mine & tok(r.replace('-', ' '))))[:6]
            if len(rel) >= 3:
                li = ''.join(f'<li><a href="/calculators/{r}.html">{H.escape(info[r])}</a></li>' for r in rel)
                blk = (f'<section class="content" id="related-calculators"><h2>Related calculators</h2>'
                       f'<p>More free tools from the {H.escape(ctitle)} collection:</p><ul>{li}</ul>'
                       f'<p><a href="/calculator/site-directory.html">Browse all calculators</a></p></section>\n')
                t = t.replace('</main>', blk + '</main>', 1); added += 1; changed = True
    if '"BreadcrumbList"' not in t:
        bc = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": "https://friendlycalculator.in/"},
            {"@type": "ListItem", "position": 2, "name": "All calculators", "item": "https://friendlycalculator.in/calculator/site-directory.html"},
            {"@type": "ListItem", "position": 3, "name": info[s], "item": f"https://friendlycalculator.in/calculators/{s}.html"}]}
        tag = '<script type="application/ld+json" id="breadcrumb-jsonld">' + json.dumps(bc, ensure_ascii=False, separators=(',', ':')) + '</script>'
        t = t.replace('</head>', tag + '</head>', 1); crumbs += 1; changed = True
    if changed: open(p, 'w', encoding='utf8').write(t)
print('related blocks', added, 'breadcrumbs', crumbs)
