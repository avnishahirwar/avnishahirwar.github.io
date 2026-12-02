#!/usr/bin/env python3
"""Generate /rss.xml: newest indexable English calculator pages (RSS 2.0 + Atom self link)."""
import re, subprocess, html, email.utils, pathlib, datetime
root = pathlib.Path(__file__).resolve().parent.parent
N = 50
out = subprocess.run(['git','log','--diff-filter=A','--format=@%at','--name-only','--','calculators/*.html'],cwd=root,capture_output=True,text=True).stdout
first = {}; ts = None
for line in out.splitlines():
    if line.startswith('@'): ts = int(line[1:])
    elif line.strip() and line not in first: first[line.strip()] = ts
items = []
for f, t in first.items():
    p = root / f
    if not p.exists(): continue
    s = p.read_text(encoding='utf-8', errors='ignore')
    head = s[:12000]
    if re.search(r'<meta[^>]+name=["\']robots["\'][^>]+noindex', head, re.I): continue
    m = re.search(r'<title>(.*?)</title>', head, re.S); d = re.search(r'<meta name="description" content="(.*?)"', head, re.S)
    if not m or not d: continue
    title = re.sub(r'\s*\|\s*Friendly Calculator\s*$', '', re.sub(r'\s+', ' ', html.unescape(m.group(1))).strip())
    items.append((t, title, re.sub(r'\s+', ' ', html.unescape(d.group(1))).strip(), 'https://friendlycalculator.in/' + f))
items.sort(key=lambda x: -x[0]); items = items[:N]
rfc = lambda t: email.utils.formatdate(t, usegmt=True)
x = ['<?xml version="1.0" encoding="UTF-8"?>','<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">','<channel>',
 '<title>Friendly Calculator: New Calculators</title>','<link>https://friendlycalculator.in/</link>',
 '<description>Newly added free online calculators from Friendly Calculator: finance, tax, loans, education and more, with formulas and worked examples.</description>',
 '<language>en</language>','<atom:link href="https://friendlycalculator.in/rss.xml" rel="self" type="application/rss+xml"/>',
 '<lastBuildDate>%s</lastBuildDate>' % rfc(items[0][0])]
for t, title, d, link in items:
    x += ['<item>','<title>%s</title>' % html.escape(title), '<link>%s</link>' % link, '<guid isPermaLink="true">%s</guid>' % link,
          '<pubDate>%s</pubDate>' % rfc(t), '<description>%s</description>' % html.escape(d), '</item>']
x += ['</channel>','</rss>']
(root / 'rss.xml').write_text('\n'.join(x) + '\n', encoding='utf-8')
print('rss.xml with', len(items), 'items')
