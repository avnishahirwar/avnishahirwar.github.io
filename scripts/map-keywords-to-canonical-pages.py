#!/usr/bin/env python3
"""Map workbook keyword ideas to existing canonical pages without creating thin URLs."""
from __future__ import annotations
from collections import Counter, defaultdict
from pathlib import Path
import csv, html, re
from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
WORKBOOK = Path('/home/ubuntu/upload/friendly_calculator_1000_keyword_ideas(1).xlsx')
OUT_CSV = ROOT / 'docs/reports/seo-keyword-canonical-map-2026-12-15.csv'
OUT_MD = ROOT / 'docs/reports/seo-keyword-coverage-2026-12-15-hi.md'
EXCLUDED = {'.git', 'node_modules', 'tests', 'docs', 'scripts', 'admin', 'avnish-ai'}
STOP = {'calculator','calculators','online','free','with','formula','how','to','use','using','example','calculation','india','for','and','the','of','in','from','best','tool','tools'}

def clean(value: str) -> str:
    return ' '.join(re.sub(r'<[^>]+>', ' ', html.unescape(value or '')).lower().split())

def tokens(value: str):
    return [x for x in re.findall(r'[a-z0-9]+', clean(value)) if len(x) > 2 and x not in STOP]

def read_rows():
    wb = load_workbook(WORKBOOK, read_only=True, data_only=True)
    rows = []
    for ws in wb.worksheets:
        # Read Me contains instructions, not keyword candidates.
        if ws.title.strip().lower() == 'read me':
            continue
        for raw in ws.iter_rows(min_row=2, values_only=True):
            r = list(raw) + [None] * 9
            # Candidate rows have a keyword in column A; ignore prose rows
            # from workbook notes or section descriptions.
            if r[0] and len(str(r[0]).strip()) <= 180 and str(r[0]).strip().lower() not in {'keyword', 'keywords'}:
                rows.append({'keyword': str(r[0]).strip(), 'cluster': r[1] or ws.title,
                             'intent': r[2] or '', 'market': r[3] or '', 'priority': r[4] or ''})
    return rows

def page_inventory():
    pages, inverted = [], defaultdict(set)
    for path in ROOT.rglob('*.html'):
        if any(part in EXCLUDED for part in path.parts):
            continue
        try:
            text = path.read_text(errors='ignore')
        except OSError:
            continue
        tm = re.search(r'<title[^>]*>(.*?)</title>', text, re.I | re.S)
        hm = re.search(r'<h1[^>]*>(.*?)</h1>', text, re.I | re.S)
        title = clean(tm.group(1) if tm else '')
        h1 = clean(hm.group(1) if hm else '')
        slug = clean(re.sub(r'[-_/]+', ' ', str(path.with_suffix(''))))
        fields = {'title': title, 'h1': h1, 'slug': slug}
        idx = len(pages)
        pages.append((path, fields))
        for field, weight in (('title', 5), ('h1', 4), ('slug', 2)):
            for tok in set(tokens(fields[field])):
                inverted[tok].add(idx)
    return pages, inverted

def choose(keyword, pages, inverted):
    ts = tokens(keyword)
    # SGPA is not a published standalone URL; keep it on the closest
    # education calculator rather than mapping it to an unrelated tool.
    if 'sgpa' in ts:
        for idx, (path, fields) in enumerate(pages):
            if str(path).replace('\\', '/').endswith('/calculators/semester-grade-calculator.html'):
                return ((20, 2, 2, -len(str(path))), path, fields), len(ts)
    candidates = set()
    for tok in ts:
        candidates.update(inverted.get(tok, ()))
    if not candidates:
        candidates = range(len(pages))
    best = None
    for idx in candidates:
        path, fields = pages[idx]
        score = 0; exact = 0; hits = 0
        for tok in ts:
            matched = False
            for field, weight in (('title', 5), ('h1', 4), ('slug', 2)):
                if re.search(r'(?<![a-z0-9])' + re.escape(tok) + r'(?![a-z0-9])', fields[field]):
                    score += weight; matched = True
                    if field in ('title','h1'): exact += 1
            hits += int(matched)
        # Prefer calculator/tool pages for calculator intent, and shallower canonical URLs.
        pstr = str(path).lower()
        if 'calculator' in clean(keyword) and ('calculators' in pstr or '/tools/' in pstr): score += 2
        if '/index.html' in pstr: score -= 1
        value = (score, exact, hits, -len(pstr))
        if best is None or value > best[0]:
            best = (value, path, fields)
    return best, len(ts)

def main():
    rows = read_rows()
    pages, inverted = page_inventory()
    mapped = []
    for row in rows:
        best, token_count = choose(row['keyword'], pages, inverted)
        value, path, fields = best
        score, exact, hits, _ = value
        strong_cut = max(8, token_count * 5)
        mapped.append({**row, 'target_path': '/' + str(path.relative_to(ROOT)).replace('\\','/'),
                       'target_title': fields['title'], 'target_h1': fields['h1'],
                       'match_level': 'Strong' if score >= strong_cut else ('Mapped' if score >= max(5, token_count * 3) else 'Review'),
                       'match_score': score, 'matched_tokens': hits})
    OUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    with OUT_CSV.open('w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=list(mapped[0]))
        writer.writeheader(); writer.writerows(mapped)
    counts = Counter(r['match_level'] for r in mapped)
    clusters = Counter(str(r['cluster']) for r in mapped)
    distinct = len({r['keyword'].strip().lower() for r in mapped})
    md = ['# SEO keyword coverage review — 15 दिसंबर 2026', '',
          f'Workbook rows mapped: **{len(mapped):,}** (distinct keyword ideas: **{distinct:,}**)', f'Existing HTML pages indexed once: **{len(pages):,}**', '',
          'यह report user-provided workbook की candidate keyword ideas को मौजूदा canonical pages से जोड़ती है। Workbook में Search Volume, Difficulty और CPC verified metrics नहीं हैं; इसलिए कोई ranking, volume या CPC claim नहीं किया गया है। Related queries को एक उपयोगी existing page पर map किया गया है और 1,000 thin duplicate pages नहीं बनाए गए।', '',
          '## Coverage', '']
    for label in ('Strong','Mapped','Review'):
        md.append(f'- {label}: {counts[label]:,}')
    md += ['', '## Topic clusters']
    md += [f'- {k}: {v:,} keywords' for k, v in clusters.most_common()]
    md += ['', '## SEO implementation', '',
           '- Existing all-page optimizer changed metadata/structured data only where safe; no published URL was intentionally removed.',
           '- Keyword ideas are a planning and relevance map, not instructions to stuff every phrase into every page.',
           '- Use the CSV to review titles, H1/H2s, FAQs and internal links on the canonical target page.',
           '- Validate future priorities with dated Google Search Console or Keyword Planner exports before changing high-value metadata.', '',
           '## Interpretation', '',
           'Strong/Mapped rows are useful candidates for the selected canonical page. Review rows need human intent review before any copy change; a mapping is not evidence that the target page currently satisfies the query.']
    OUT_MD.write_text('\n'.join(md) + '\n', encoding='utf-8')
    print(f'indexed_pages={len(pages)} workbook_rows={len(rows)} counts={dict(counts)}')

if __name__ == '__main__':
    main()
