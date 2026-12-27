#!/usr/bin/env python3
"""Idempotent SEO sweep: viewport, over-long titles, missing descriptions on indexable pages."""
import re, glob, os, sys, html
check = '--check' in sys.argv
SUF = ' | Friendly Calculator'
changed = 0
for f in glob.glob('**/*.html', recursive=True):
    if f.startswith(('tests/', 'node_modules/', '.git/')) or os.path.basename(f).startswith('google'):
        continue
    s = open(f, encoding='utf-8', errors='ignore').read()
    if 'http-equiv="refresh"' in s:
        continue
    m = re.search(r'name="robots"[^>]+content="([^"]*)"', s)
    if m and 'noindex' in m.group(1):
        continue
    o = s
    if '<meta name="viewport"' not in s and '<head' in s and '<title>' in s:
        s = re.sub(r'(<head[^>]*>)', r'\1\n<meta name="viewport" content="width=device-width, initial-scale=1">', s, count=1)
    t = re.search(r'<title>(.*?)</title>', s, re.S)
    if t and len(t.group(1)) > 65 and t.group(1).endswith(SUF):
        core = t.group(1)[:-len(SUF)]
        if len(core) >= 30:
            s = s.replace(t.group(0), '<title>%s</title>' % core, 1)
    if t and not re.search(r'<meta[^>]+name="description"', s):
        p = re.search(r'<p[^>]*>(.{60,}?)</p>', s, re.S)
        if p:
            txt = html.unescape(re.sub(r'<[^>]+>', '', p.group(1))).strip()
            txt = re.sub(r'\s+', ' ', txt)[:155]
            s = s.replace('</title>', '</title>\n<meta name="description" content="%s">' % html.escape(txt, quote=True), 1)
    if s != o:
        changed += 1
        if not check:
            open(f, 'w', encoding='utf-8').write(s)
print('pages needing/receiving fixes:', changed)
sys.exit(1 if (check and changed) else 0)
