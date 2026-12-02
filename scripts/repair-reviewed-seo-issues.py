#!/usr/bin/env python3
"""Apply reviewed, additive SEO fixes without removing existing page content."""
from __future__ import annotations
import argparse, collections, html, json, re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlparse

ROOT=Path(__file__).resolve().parents[1]
ORIGIN='https://friendlycalculator.in'
LANG_PREFIXES=set('am ar arz bho bn de es fa fil fr gu ha he hi id it ja jv kn ko ml mr my ne nl or pa pcm pl ps pt ro ru sd si so sw ta te th tr ur uz vi wuu yo yue zh'.split())
SCHEMA_PATHS={
 'books/the-one-thing-hindi.html':'WebPage',
 'calculator/discover-calculators.html':'CollectionPage',
 'calculator/ethics-policy.html':'WebPage',
 'calculator/finance-calculators.html':'CollectionPage',
 'calculator/india-property-education-solar-calculators.html':'CollectionPage',
 'calculator/loan-eligibility.html':'CollectionPage',
 'calculator/technology-calculators.html':'CollectionPage',
 'extension/index.html':'WebPage',
}

class Page(HTMLParser):
 def __init__(self):
  super().__init__(convert_charrefs=True); self.lang=''; self.robots=''; self.canonical=''; self.alternates=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='html': self.lang=(a.get('lang') or '').strip().lower()
  if tag=='meta' and (a.get('name') or '').lower() in ('robots','googlebot'): self.robots += ' '+(a.get('content') or '').lower()
  if tag=='link':
   rel=(a.get('rel') or '').lower().split()
   if 'canonical' in rel: self.canonical=(a.get('href') or '').strip()
   if 'alternate' in rel and a.get('hreflang') and a.get('href'): self.alternates.append((a['hreflang'].lower(),a['href'].strip()))

def rel_url(rel):
 p='/'+rel.replace('\\\\','/')
 if p.endswith('/index.html'): p=p[:-len('index.html')]
 return ORIGIN+p
def norm(url):
 p=urlparse(urljoin(ORIGIN,url)); path=p.path
 if path.endswith('/index.html'): path=path[:-len('index.html')]
 return p._replace(path=path.rstrip('/') or '/',query='',fragment='').geturl().rstrip('/')
def get_page(path):
 p=Page(); p.feed(path.read_text(encoding='utf-8',errors='replace')); return p
def attr(html_text,name):
 m=re.search(r'\\b'+re.escape(name)+r'\\s*=\\s*([\"\\\'])(.*?)\\1',html_text,re.I|re.S)
 return html.unescape(m.group(2)).strip() if m else ''
def main(write=False):
 changed=0; schema_added=0; json_fixed=0; reciprocal_added=0; reciprocal_ambiguous=0
 # Fix known literal line-wrap corruption in JSON-LD and title text.
 fixes={
  'calculators/implied-volatility-calculator.html': [('friendlycalculato\\nr.in','friendlycalculator.in')],
  'calculators/option-greeks-calculator.html': [('Th\\neta','Theta'), ('{\\n@type','{@type')],
 }
 for rel,replacements in fixes.items():
  path=ROOT/rel; text=path.read_text(encoding='utf-8'); updated=text
  for old,new in replacements: updated=updated.replace(old,new)
  if updated!=text:
   json_fixed += 1
   if write: path.write_text(updated,encoding='utf-8'); changed += 1
 # Add semantically appropriate WebPage/CollectionPage JSON-LD from existing page metadata.
 for rel,kind in SCHEMA_PATHS.items():
  path=ROOT/rel; text=path.read_text(encoding='utf-8')
  if re.search(r'<script\\b[^>]*type=[\"\\\']application/ld\\+json[\"\\\']',text,re.I): continue
  title_m=re.search(r'<title\\b[^>]*>(.*?)</title>',text,re.I|re.S)
  desc_m=re.search(r'<meta\\b(?=[^>]*\\bname=[\"\\\']description[\"\\\'])(?=[^>]*\\bcontent=[\"\\\']([^\"\\\']*)[\"\\\'])[^>]*>',text,re.I|re.S)
  title=html.unescape(re.sub(r'\\s+',' ',title_m.group(1))).strip() if title_m else ''
  description=html.unescape(desc_m.group(1)).strip() if desc_m else ''
  page= get_page(path); url=page.canonical or rel_url(rel)
  if not title or not description or not re.match(r'^https://friendlycalculator\\.in/',url): raise RuntimeError(f'Metadata not suitable for schema: {rel}')
  data={'@context':'https://schema.org','@type':kind,'name':title,'description':description,'url':url,'isPartOf':{'@type':'WebSite','name':'Friendly Calculator','url':ORIGIN+'/'}}
  block='\\n<script type="application/ld+json">'+json.dumps(data,ensure_ascii=False,separators=(',',':'))+'</script>\\n'
  if re.search(r'</head>',text,re.I):
   updated=re.sub(r'</head>',lambda m:block+m.group(0),text,count=1,flags=re.I)
   schema_added += 1
   if write: path.write_text(updated,encoding='utf-8'); changed += 1
 # Build inventory of public indexable pages.
 pages={}; url_to_rel={}
 for path in ROOT.rglob('*.html'):
  rel=path.relative_to(ROOT).as_posix()
  if rel in ('extension/popup.html','hi/schema/_homepage.html'): continue
  page=get_page(path)
  if 'noindex' in page.robots: continue
  url=page.canonical or rel_url(rel)
  pages[rel]=(path,page,url); url_to_rel[norm(rel_url(rel))]=rel; url_to_rel[norm(url)]=rel
 # Add reciprocal links only when one unambiguous existing indexable target points to a source page.
 proposals=collections.defaultdict(lambda: collections.defaultdict(set))
 for rel,(path,page,url) in pages.items():
  source_lang=page.lang or (rel.split('/')[0] if '/' in rel and rel.split('/')[0] in LANG_PREFIXES else 'en')
  for code,href in page.alternates:
   if code=='x-default': continue
   target=url_to_rel.get(norm(href))
   if not target or target==rel: continue
   target_page=pages[target][1]
   existing=[h for c,h in target_page.alternates if c==source_lang]
   if existing:
    if not any(norm(h)==norm(url) for h in existing): reciprocal_ambiguous += 1
    continue
   proposals[target][source_lang].add(url)
 for target,by_lang in proposals.items():
  path,page,url=pages[target]; additions=[]
  for code,urls in sorted(by_lang.items()):
   if len(urls)!=1: reciprocal_ambiguous += 1; continue
   href=next(iter(urls))
   additions.append(f'<link rel="alternate" hreflang="{html.escape(code,quote=True)}" href="{html.escape(href,quote=True)}">')
  if additions:
   text=path.read_text(encoding='utf-8')
   if re.search(r'</head>',text,re.I):
    updated=re.sub(r'</head>',lambda m:'\\n'+'\\n'.join(additions)+'\\n'+m.group(0),text,count=1,flags=re.I)
    reciprocal_added += len(additions)
    if write: path.write_text(updated,encoding='utf-8'); changed += 1
 print(json.dumps({'mode':'write' if write else 'dry-run','files_changed':changed,'schema_blocks_added':schema_added,'known_json_wrap_fixes':json_fixed,'reciprocal_hreflang_links_added':reciprocal_added,'ambiguous_reciprocals_skipped':reciprocal_ambiguous},ensure_ascii=False))
if __name__=='__main__':
 import sys; main('--write' in sys.argv)
