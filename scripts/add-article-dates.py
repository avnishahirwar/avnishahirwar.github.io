#!/usr/bin/env python3
"""Adds datePublished and dateModified (from git history) to Article JSON-LD that lacks them."""
import os, re, json, subprocess
hist = subprocess.run(['git','log','--format=@@%cs','--name-only','--no-renames','--','*.html'],capture_output=True,text=True).stdout
first, last = {}, {}
cur = ''
for line in hist.split('\n'):
    if line.startswith('@@'): cur = line[2:]
    elif line and cur:
        last.setdefault(line, cur); first[line] = cur   # log is newest first -> first[] ends at oldest
n = 0
for d, ds, fs in os.walk('.'):
    ds[:] = [x for x in ds if x not in ('.git','node_modules','tests','extension')]
    for f in fs:
        if not f.endswith('.html'): continue
        p = os.path.join(d, f); rel = os.path.relpath(p, '.').replace(os.sep, '/')
        s = open(p, encoding='utf8', errors='ignore').read()
        if '"@type":"Article"' not in s or 'datePublished' in s: continue
        pub, mod = first.get(rel), last.get(rel)
        if not pub: continue
        s2 = s.replace('"@type":"Article",', '"@type":"Article","datePublished":"%s","dateModified":"%s",' % (pub, mod), 1)
        if s2 != s: open(p, 'w', encoding='utf8').write(s2); n += 1
print('Article dates added to', n, 'pages')
