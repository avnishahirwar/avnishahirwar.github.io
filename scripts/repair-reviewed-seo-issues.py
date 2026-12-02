#!/usr/bin/env python3
"""Apply reviewed, additive schema and JSON-LD syntax fixes."""
# Version 3: repair remaining JSON-LD and extension privacy structured data.
from __future__ import annotations
import html, json, re, sys
from html.parser import HTMLParser
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
ORIGIN='https://friendlycalculator.in'
SCHEMA_PATHS={
 'books/the-one-thing-hindi.html':'WebPage',
 'calculator/discover-calculators.html':'CollectionPage',
 'calculator/ethics-policy.html':'WebPage',
 'calculator/finance-calculators.html':'CollectionPage',
 'calculator/india-property-education-solar-calculators.html':'CollectionPage',
 'calculator/loan-eligibility.html':'CollectionPage',
 'calculator/technology-calculators.html':'CollectionPage',
 'extension/index.html':'WebPage',
 'extension/privacy.html':'WebPage',
}
class Page(HTMLParser):
 def __init__(self):
  super().__init__(convert_charrefs=True); self.canonical=''
 def handle_starttag(self,tag,attrs):
  if tag=='link':
   a=dict(attrs)
   if 'canonical' in (a.get('rel') or '').lower().split(): self.canonical=(a.get('href') or '').strip()

def main(write=False):
 changed=0; schema_added=0; json_fixed=0
 fixes={
  'calculators/implied-volatility-calculator.html': [('friendlycalculato\nr.in','friendlycalculator.in')],
  'calculators/option-greeks-calculator.html': [('Th\neta','Theta'), ('{\n@type','{@type'), ('{\"\n@type','{\"@type')],
  'partners/index.html': [('commercial.\"}}]}]', 'commercial.\"}}]}]}')],
 }
 for rel,replacements in fixes.items():
  path=ROOT/rel; text=path.read_text(encoding='utf-8'); updated=text
  for old,new in replacements: updated=updated.replace(old,new)
  if updated!=text:
   json_fixed += 1
   if write: path.write_text(updated,encoding='utf-8'); changed += 1
 for rel,kind in SCHEMA_PATHS.items():
  path=ROOT/rel; text=path.read_text(encoding='utf-8')
  if re.search(r'<script\b[^>]*type=["\']application/ld\+json["\']',text,re.I): continue
  title_m=re.search(r'<title\b[^>]*>(.*?)</title>',text,re.I|re.S)
  desc_m=re.search(r'<meta\b(?=[^>]*\bname=["\']description["\'])(?=[^>]*\bcontent=["\']([^"\']*)["\'])[^>]*>',text,re.I|re.S)
  title=html.unescape(re.sub(r'\s+',' ',title_m.group(1))).strip() if title_m else ''
  description=html.unescape(desc_m.group(1)).strip() if desc_m else ''
  page=Page(); page.feed(text); url=page.canonical
  if not title or not description or not url.startswith(ORIGIN+'/'): raise RuntimeError(f'Metadata not suitable for schema: {rel}')
  data={'@context':'https://schema.org','@type':kind,'name':title,'description':description,'url':url,'isPartOf':{'@type':'WebSite','name':'Friendly Calculator','url':ORIGIN+'/'}}
  block='\n<script type="application/ld+json">'+json.dumps(data,ensure_ascii=False,separators=(',',':'))+'</script>\n'
  updated=re.sub(r'</head>',lambda m:block+m.group(0),text,count=1,flags=re.I)
  if updated==text: raise RuntimeError(f'Could not insert schema block: {rel}')
  schema_added += 1
  if write: path.write_text(updated,encoding='utf-8'); changed += 1
 print(json.dumps({'mode':'write' if write else 'dry-run','files_changed':changed,'schema_blocks_added':schema_added,'known_json_wrap_fixes':json_fixed},ensure_ascii=False))
if __name__=='__main__':
 main('--write' in sys.argv)
