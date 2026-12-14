import re,os,sys
root=sys.argv[1] if len(sys.argv)>1 else '_site'
sm=os.path.join(root,'sitemap.xml')
if not os.path.exists(sm): print('no sitemap, skip'); raise SystemExit
s=open(sm,encoding='utf-8',errors='ignore').read(); before=s.count('<loc>')
DOM='https://friendlycalculator.in'
def local(u):
    p=u.replace(DOM,'').split('?')[0].split('#')[0]
    if p in ('','/'): return 'index.html'
    if p.endswith('/'): p+='index.html'
    return p.lstrip('/')
def bad(m):
    blk=m.group(0)
    loc=re.search(r'<loc>\s*(.*?)\s*</loc>',blk)
    if not loc: return blk
    f=os.path.join(root,local(loc.group(1).strip()))
    if not os.path.exists(f): return ''            # dead URL -> drop
    try: head=open(f,encoding='utf-8',errors='ignore').read(9000).lower()
    except Exception: return blk
    if 'noindex' in head: return ''                 # noindex -> drop
    if 'has moved' in head and 'http-equiv="refresh"' in head: return ''  # redirect stub -> drop
    return blk
s=re.sub(r'<url>(?:(?!</url>).)*?</url>',bad,s,flags=re.S)
open(sm,'w',encoding='utf-8').write(s)
import xml.etree.ElementTree as ET; ET.parse(sm)
print(f'sitemap pruned: {before} -> {s.count("<loc>")} URLs (valid XML)')
