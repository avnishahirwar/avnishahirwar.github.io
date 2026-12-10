#!/usr/bin/env python3
"""Regenerates llms-full.txt: every indexable English calculator page with title and description."""
import re, glob, os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rows=[]
for p in sorted(glob.glob(os.path.join(ROOT,'calculators','*.html'))):
    s=open(p,encoding='utf8').read()
    if 'data-quality-pass="thin"' in s or 'noindex' in s[:6000]: continue
    t=re.search(r'<title>(.*?)</title>',s,re.S); d=re.search(r'<meta name="description" content="([^"]*)"',s)
    if not t: continue
    rows.append((t.group(1).split('|')[0].strip(),(d.group(1) if d else '').strip(),os.path.basename(p)))
out=['# Friendly Calculator — full calculator index','',
'> Free, browser-based calculators for finance, tax, salary, business, health and everyday maths, focused on India. Calculator pages explain their inputs and calculation methods, with examples and assumptions where relevant.','',
'Machine-readable summary: https://friendlycalculator.in/llms.txt','Integration guide (MCP, REST/OpenAPI, embeds): https://friendlycalculator.in/calculator/ai-integration.html','','## Calculators','']
for t,d,f in rows:
    out.append('- [%s](https://friendlycalculator.in/calculators/%s)%s'%(t.replace(']',')').replace('[','('),f,(': '+d[:160]) if d else ''))
open(os.path.join(ROOT,'llms-full.txt'),'w',encoding='utf8').write('\n'.join(out)+'\n')
print(len(rows),'pages')
