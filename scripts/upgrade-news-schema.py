from pathlib import Path
import json, re

ROOT = Path(__file__).resolve().parents[1]
SITE = 'https://friendlycalculator.in'
NEWS = ROOT / 'news'

for path in sorted(NEWS.glob('*.html')):
    text = path.read_text()
    if '"@type":"NewsArticle"' not in text:
        continue
    match = re.search(r'<script type="application/ld\+json">(.*?)</script>', text, re.S)
    if not match:
        raise SystemExit(f'JSON-LD block missing: {path}')
    data = json.loads(match.group(1))
    if data.get('@type') != 'NewsArticle':
        continue
    canonical = data['mainEntityOfPage']['@id']
    image = data['image'][0] if isinstance(data.get('image'), list) else data.get('image')
    slug = path.stem
    data['@id'] = canonical + '#article'
    data['mainEntityOfPage'] = {
        '@type': 'WebPage',
        '@id': canonical,
        'url': canonical,
        'name': data['headline'],
        'isPartOf': {'@id': SITE + '/#website'},
    }
    author = dict(data.get('author') or {})
    author['@id'] = SITE + '/calculator/founder.html#person'
    data['author'] = author
    data['publisher'] = {
        '@type': 'Organization',
        '@id': SITE + '/#organization',
        'name': 'Friendly Calculator',
        'url': SITE + '/',
        'logo': {
            '@type': 'ImageObject',
            'url': SITE + '/assets/friendly-calculator-logo.svg',
            'width': 512,
            'height': 512,
        },
    }
    data['isPartOf'] = {'@id': SITE + '/#website'}
    if image:
        data['thumbnailUrl'] = image
    replacement = '<script type="application/ld+json">\n' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n</script>'
    text = text[:match.start()] + replacement + text[match.end():]
    path.write_text(text)

hub = NEWS / 'index.html'
text = hub.read_text()
marker = '<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "BreadcrumbList"'
if 'https://friendlycalculator.in/#organization' not in text:
    graph = '''<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://friendlycalculator.in/#organization",
      "name": "Friendly Calculator",
      "url": "https://friendlycalculator.in/",
      "logo": {
        "@type": "ImageObject",
        "url": "https://friendlycalculator.in/assets/friendly-calculator-logo.svg",
        "width": 512,
        "height": 512
      },
      "founder": {
        "@id": "https://friendlycalculator.in/calculator/founder.html#person"
      }
    },
    {
      "@type": "WebSite",
      "@id": "https://friendlycalculator.in/#website",
      "url": "https://friendlycalculator.in/",
      "name": "Friendly Calculator",
      "publisher": {
        "@id": "https://friendlycalculator.in/#organization"
      },
      "inLanguage": ["en", "en-IN"]
    }
  ]
}
</script>
'''
    if marker not in text:
        raise SystemExit('Breadcrumb JSON-LD marker missing')
    text = text.replace(marker, graph + marker, 1)
    hub.write_text(text)

print('Upgraded NewsArticle schema on current reports and added News hub Organization/WebSite graph.')
