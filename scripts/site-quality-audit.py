#!/usr/bin/env python3
"""Read-only sitewide quality audit of indexable pages. Writes JSON to the path given as argv[1]."""
import os, re, sys, json, html as ihtml, collections

ROOT = os.getcwd()
REGIONS = set('uk us au ca in ae sa'.split())
LOCALES = set('zh hi es ar fr bn pt id ur ru de ja pcm arz mr vi te sw ha tr pa fil ta yue wuu fa ko am th jv it gu kn yo bho nl pl ml or ne si uz ps so he my ro sd'.split())
SKIP_DIRS = {'.git', '.github', 'node_modules', 'tests', 'admin', 'avnish-ai', 'artifacts', 'extension', 'reports'}
ORIGIN = 'https://friendlycalculator.in'

def walk():
    for d, ds, fs in os.walk(ROOT):
        ds[:] = [x for x in ds if x not in SKIP_DIRS and not x.startswith('.')]
        for f in fs:
            if f.endswith('.html'):
                yield os.path.relpath(os.path.join(d, f), ROOT).replace(os.sep, '/')

def first(rx, h, flags=re.I | re.S):
    m = re.search(rx, h, flags)
    return ihtml.unescape(re.sub(r'\s+', ' ', m.group(1)).strip()) if m else ''

def attrs(tag):
    out = {}
    for m in re.finditer(r'\s+([^\s=/>]+)\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s>]+))', tag):
        out[m.group(1).lower()] = ihtml.unescape(m.group(2) or m.group(3) or m.group(4) or '')
    return out

def text_of(h):
    h = re.sub(r'<(script|style|noscript)[\s\S]*?</\1>', ' ', h, flags=re.I)
    return re.sub(r'\s+', ' ', ihtml.unescape(re.sub(r'<[^>]+>', ' ', h))).strip()

pages = {}
for rel in walk():
    h = open(os.path.join(ROOT, rel), encoding='utf8', errors='ignore').read()
    metas = [attrs(tag) for tag in re.findall(r'<meta\b[^>]*>', h, re.I)]
    noindex = any(a.get('name', '').lower() in ('robots', 'googlebot') and re.search(r'\bnoindex\b', a.get('content', ''), re.I) for a in metas)
    if noindex or re.match(r'(?:[a-z]+/)?google[0-9a-f]+\.html$', rel):
        continue
    top = rel.split('/')[0]
    loc = top if top in LOCALES and '/' in rel else 'en'
    links = [attrs(tag) for tag in re.findall(r'<link\b[^>]*>', h, re.I)]
    canon = next((a.get('href', '') for a in links if 'canonical' in a.get('rel', '').lower().split()), '')
    desc = next((a.get('content', '') for a in metas if a.get('name', '').lower() == 'description'), '')
    alternates = [(a.get('hreflang', '').lower(), a.get('href', '')) for a in links
                  if 'alternate' in a.get('rel', '').lower().split() and a.get('hreflang') and a.get('href')]
    main = re.search(r'<main[\s\S]*?</main>', h, re.I)
    mt = text_of(main.group(0)) if main else text_of(h)
    pages[rel] = dict(
        loc=loc, title=first(r'<title[^>]*>(.*?)</title>', h), desc=desc,
        h1s=[ihtml.unescape(re.sub(r'<[^>]+>', '', x)).strip() for x in re.findall(r'<h1[^>]*>([\s\S]*?)</h1>', h, re.I)],
        canon=canon,
        hreflang=alternates,
        lang=first(r'<html[^>]*lang=["\']([^"\']+)', h), words=len(mt.split()), text=mt, raw=h)

R = {}
en = {k: v for k, v in pages.items() if v['loc'] == 'en'}
R['counts'] = dict(indexable_total=len(pages), indexable_en=len(en), indexable_locale=len(pages) - len(en))

# 1 metadata uniqueness / presence (per locale)
def dups(key, scope):
    d = collections.defaultdict(list)
    for k, v in scope.items():
        val = v[key] if key != 'h1' else (v['h1s'][0] if v['h1s'] else '')
        if val:
            d[(v['loc'], val.lower())].append(k)
    return {f'{a}|{b}': c for (a, b), c in d.items() if len(c) > 1}
m = {}
m['missing_title'] = [k for k, v in pages.items() if not v['title']]
m['missing_desc'] = [k for k, v in pages.items() if not v['desc']]
m['missing_h1'] = [k for k, v in pages.items() if not v['h1s']]
m['multiple_h1'] = [k for k, v in pages.items() if len(v['h1s']) > 1]
m['title_too_long_gt70'] = [k for k, v in en.items() if len(v['title']) > 70]
m['desc_too_long_gt170'] = [k for k, v in en.items() if len(v['desc']) > 170]
m['desc_too_short_lt70'] = [k for k, v in en.items() if v['desc'] and len(v['desc']) < 70]
for key in ('title', 'desc', 'h1'):
    dd = dups(key, pages)
    m[f'duplicate_{key}_groups'] = len(dd)
    m[f'duplicate_{key}_pages'] = sum(len(x) for x in dd.values())
    m[f'duplicate_{key}_examples'] = dict(list(dd.items())[:8])
R['metadata'] = {k: (v if not isinstance(v, list) else {'n': len(v), 'sample': v[:10]}) for k, v in m.items()}

# 2 canonical + hreflang
c = collections.defaultdict(list)
def url_for(rel):
    if rel == 'index.html': return ORIGIN + '/'
    if rel.endswith('/index.html'): return ORIGIN + '/' + rel[:-10]
    return ORIGIN + '/' + rel
for k, v in pages.items():
    exp = url_for(k)
    if not v['canon']: c['missing_canonical'].append(k)
    elif v['canon'] != exp and v['canon'].rstrip('/') != exp.rstrip('/'): c['canonical_not_self'].append((k, v['canon']))
    if v['hreflang']:
        langs = [l for l, _ in v['hreflang']]
        if len(langs) != len(set(langs)): c['hreflang_duplicate_lang'].append(k)
        selfhref = [u for l, u in v['hreflang'] if u.rstrip('/') == exp.rstrip('/')]
        if not selfhref: c['hreflang_missing_self'].append(k)
        if 'x-default' not in langs: c['hreflang_no_x_default'].append(k)
        for l, u in v['hreflang']:
            if not u.startswith(ORIGIN): c['hreflang_offsite'].append((k, u)); continue
            p = u[len(ORIGIN):].lstrip('/')
            if p == '' or p.endswith('/'): p += 'index.html'
            tgt = pages.get(p)
            if tgt is None:
                c['hreflang_target_missing_or_noindex'].append((k, l, p))
            else:
                back = [uu for ll, uu in tgt['hreflang'] if uu.rstrip('/') == exp.rstrip('/')]
                if not back: c['hreflang_not_reciprocal'].append((k, l, p))
    if v['loc'] != 'en' and v['lang'] and v['lang'].split('-')[0] != v['loc'] and not (v['loc'] in ('zh', 'yue', 'wuu') and v['lang'].startswith('zh')) and not (v['loc'] == 'fil' and v['lang'] in ('fil', 'tl')):
        c['html_lang_mismatch'].append((k, v['lang']))
R['canonical_hreflang'] = {k: {'n': len(v), 'sample': v[:8]} for k, v in c.items()}

# 3 schema
s = collections.defaultdict(list)
for k, v in pages.items():
    blocks = re.findall(r'<script[^>]*type=["\']application/ld\+json["\'][^>]*>([\s\S]*?)</script>', v['raw'], re.I)
    if not blocks and v['loc'] == 'en' and k.startswith('calculators/'): s['no_jsonld_calculator_page'].append(k)
    for b in blocks:
        try:
            j = json.loads(b)
        except Exception as e:
            s['invalid_json'].append(k); continue
        nodes = j.get('@graph', [j]) if isinstance(j, dict) else j
        for n in nodes if isinstance(nodes, list) else [nodes]:
            if not isinstance(n, dict): continue
            t = n.get('@type'); tl = t if isinstance(t, list) else [t]
            if 'FAQPage' in tl:
                me = n.get('mainEntity') or []
                if not me: s['faq_without_questions'].append(k)
                for q in me:
                    if not q.get('name') or not (q.get('acceptedAnswer') or {}).get('text'): s['faq_question_missing_answer'].append(k)
            if 'BreadcrumbList' in tl and not n.get('itemListElement'): s['breadcrumb_empty'].append(k)
            if any(x in ('NewsArticle', 'Article') for x in tl) and not (n.get('headline') and n.get('datePublished')): s['article_missing_headline_or_date'].append(k)
            if any('Application' in str(x) for x in tl) and not n.get('name'): s['application_missing_name'].append(k)
    visible_faq = len(re.findall(r'<summary', v['raw'], re.I))
R['schema'] = {k: {'n': len(set(v)), 'sample': sorted(set(map(str, v)))[:8]} for k, v in s.items()}

# 4 broken internal links
files = set(walk())
def exists(p):
    p = p.split('#')[0].split('?')[0]
    if not p: return True
    if p.startswith('/'): p = p[1:]
    cands = [p, p + '.html', p.rstrip('/') + '/index.html']
    return any(x in files or os.path.isfile(os.path.join(ROOT, x)) for x in cands)
broken = collections.defaultdict(set); inbound = collections.Counter(); outcalc = {}
for k, v in pages.items():
    base = os.path.dirname(k)
    cnt = 0
    for href in re.findall(r'<a[^>]*href=["\']([^"\']+)["\']', v['raw'], re.I):
        if re.match(r'(https?:|mailto:|tel:|javascript:|#|data:)', href):
            if href.startswith(ORIGIN):
                href = href[len(ORIGIN):] or '/'
            else:
                continue
        t = href.split('#')[0].split('?')[0]
        if not t: continue
        path = t.lstrip('/') if t.startswith('/') else os.path.normpath(os.path.join(base, t)).replace(os.sep, '/')
        if not exists(path): broken[k].add(href)
        else:
            q = path if path.endswith('.html') else (path.rstrip('/') + '/index.html' if not path.endswith('.html') else path)
            inbound[q] += 1
            if q.startswith('calculators/') and q != k: cnt += 1
    outcalc[k] = cnt
R['links'] = dict(pages_with_broken=len(broken), broken_total=sum(len(x) for x in broken.values()),
                  sample={k: sorted(v)[:4] for k, v in list(broken.items())[:15]})
calc_en = [k for k in en if k.startswith('calculators/')]
R['internal_linking'] = dict(
    calculator_pages=len(calc_en),
    no_inbound=[k for k in calc_en if inbound[k] == 0][:30], no_inbound_count=sum(1 for k in calc_en if inbound[k] == 0),
    fewer_than_3_calculator_links=sum(1 for k in calc_en if outcalc[k] < 3),
    fewer_than_3_sample=[k for k in calc_en if outcalc[k] < 3][:15])

# 5 formula/assumption/worked example presence
q = collections.defaultdict(list)
for k in calc_en:
    t = pages[k]['text'].lower()
    if not re.search(r'formula|equation|method|calculated as|=', t): q['no_formula_text'].append(k)
    if not re.search(r'worked example|example', t): q['no_worked_example'].append(k)
    if not re.search(r'assum|limitation|not (?:a|an)|does not', t): q['no_assumptions_or_limits'].append(k)
    if pages[k]['words'] < 350: q['under_350_words'].append(k)
    if not re.search(r'<form|<input|id=["\']calc', pages[k]['raw'], re.I): q['no_form_or_input'].append(k)
R['content_quality'] = {k: {'n': len(v), 'sample': v[:10]} for k, v in q.items()}

# 6 near-duplicates (5-word shingles, Jaccard) among English calculator pages, after removing shared boilerplate
def shingles(t, n=5):
    w = re.findall(r'[a-z0-9]+', t.lower())
    return {' '.join(w[i:i + n]) for i in range(max(0, len(w) - n + 1))}
sh = {k: shingles(pages[k]['text']) for k in calc_en}
df = collections.Counter(x for s_ in sh.values() for x in s_)
bp = {x for x, n in df.items() if n > len(calc_en) * 0.2}
for k in sh: sh[k] -= bp
keys = [k for k in calc_en if len(sh[k]) > 20]
inv = collections.defaultdict(list)
for k in keys:
    for x in sh[k]: inv[x].append(k)
pairs = collections.Counter()
for x, ks in inv.items():
    if 1 < len(ks) <= 30:
        for i in range(len(ks)):
            for j in range(i + 1, len(ks)): pairs[(ks[i], ks[j])] += 1
near = []
for (a, b), n in pairs.items():
    j = n / (len(sh[a]) + len(sh[b]) - n)
    if j >= 0.5: near.append((round(j, 2), a, b))
near.sort(reverse=True)
R['near_duplicates'] = dict(pairs_ge_50pct=len(near), top=near[:25])

# 7 sitemap and search index consistency
sm = set()
for f in os.listdir(ROOT):
    if re.match(r'sitemap.*\.xml$', f):
        x = open(f, encoding='utf8', errors='ignore').read()
        for u in re.findall(r'<loc>(' + re.escape(ORIGIN) + r'[^<]*)</loc>', x): sm.add(u)
idx_urls = set()
try:
    for f in ('assets/calculator-search-index.json', 'assets/calculator-search-index-additions.json'):
        j = json.load(open(f, encoding='utf8'))
        items = j if isinstance(j, list) else j.get('items', j.get('calculators', []))
        for it in items:
            u = it.get('url') or it.get('href') or ''
            if u: idx_urls.add(u if u.startswith('/') else '/' + u)
except Exception as e:
    R['search_index_error'] = str(e)
cal_urls = {'/' + k for k in calc_en}
in_sm_not_indexable = [u for u in sm if u.startswith(ORIGIN + '/calculators/') and ('/' + u[len(ORIGIN) + 1:]) not in cal_urls]
indexable_not_in_sm = [k for k in calc_en if (ORIGIN + '/' + k) not in sm]
R['sitemap_index'] = dict(sitemap_urls=len(sm), calculator_urls_in_sitemaps_but_not_indexable=len(in_sm_not_indexable), sample_a=in_sm_not_indexable[:8],
                           indexable_calculators_missing_from_any_sitemap=len(indexable_not_in_sm), sample_b=indexable_not_in_sm[:8],
                           search_index_urls=len(idx_urls), indexable_calc_not_in_search_index=len([u for u in cal_urls if u not in idx_urls]),
                           search_index_not_indexable=len([u for u in idx_urls if u.startswith('/calculators/') and u not in cal_urls]),
                           search_index_not_indexable_sample=[u for u in idx_urls if u.startswith('/calculators/') and u not in cal_urls][:8])

json.dump(R, open(sys.argv[1], 'w'), ensure_ascii=False, indent=1, default=str)
print('audit written', sys.argv[1])
