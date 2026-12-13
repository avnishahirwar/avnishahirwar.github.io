#!/usr/bin/env python3
"""Apply narrowly scoped public-site SEO and policy fixes to the staged Pages artifact."""
import os
import re
import sys

root = sys.argv[1] if len(sys.argv) > 1 else '_site'
origin = 'https://friendlycalculator.in'

age_variants = {
    'age-in-days-calculator.html',
    'age-in-hours-calculator.html',
    'age-in-minutes-calculator.html',
    'age-in-months-calculator.html',
    'age-in-seconds-calculator.html',
    'age-in-weeks-calculator.html',
    'age-in-years-calculator.html',
}

changed = 0
for dirpath, _, filenames in os.walk(root):
    for filename in filenames:
        path = os.path.join(dirpath, filename)
        if not filename.lower().endswith('.html'):
            continue
        rel = os.path.relpath(path, root).replace(os.sep, '/')
        try:
            html = open(path, encoding='utf-8').read()
        except UnicodeDecodeError:
            continue
        out = html

        # Remove the old site-wide Auto Ads tag from the published HTML.
        # Ads remain disabled unless an eligible page explicitly opts in through
        # the existing canonical-host/content gate; no ad slots are created here.
        out = re.sub(
            r'<script\b(?=[^>]*\bsrc\s*=\s*["\']https://pagead2\.googlesyndication\.com/pagead/js/adsbygoogle\.js(?:\?[^"\']*)?["\'])[^>]*>\s*</script\s*>',
            '',
            out,
            flags=re.I,
        )

        # Fill only missing document metadata; preserve every existing title and icon.
        has_document_head = re.search(r'<head\\b[^>]*>', out, flags=re.I)
        if has_document_head:
            if not re.search(r'<title\\b[^>]*>.*?</title\\s*>', out, flags=re.I | re.S):
                og_title = re.search(
                    r'<meta\\b(?=[^>]*\\bproperty=["\\']og:title["\\'])[^>]*\\bcontent=["\\']([^"\\']+)["\\']',
                    out,
                    flags=re.I,
                )
                h1_title = re.search(r'<h1\\b[^>]*>(.*?)</h1\\s*>', out, flags=re.I | re.S)
                title_value = (og_title.group(1) if og_title else
                               re.sub(r'<[^>]+>', '', h1_title.group(1)).strip() if h1_title else '')
                if title_value:
                    out = re.sub(
                        r'(<head\\b[^>]*>)',
                        lambda match: match.group(1) + '\\n<title>' + title_value + '</title>',
                        out,
                        count=1,
                        flags=re.I,
                    )
            if not re.search(r'<link\\b[^>]*\\brel=["\\'][^"\\']*\\bicon\\b[^"\\']*["\\']', out, flags=re.I):
                out = re.sub(
                    r'</head\\s*>',
                    '<link rel="icon" href="/favicon.svg" type="image/svg+xml">\\n</head>',
                    out,
                    count=1,
                    flags=re.I,
                )

        # Keep all public privacy links on one canonical policy route.
        out = out.replace('href="/privacy-policy.html"', 'href="/calculator/privacy.html"')
        out = out.replace('href="https://friendlycalculator.in/privacy-policy.html"', 'href="https://friendlycalculator.in/calculator/privacy.html"')

        # Remove the invalid English-Great-Britain duplicate tags outside the UK hub.
        if not rel.startswith('uk/'):
            out = re.sub(r'<link\b[^>]*\bhreflang=["\']en-gb["\'][^>]*>', '', out, flags=re.I)
        else:
            # /uk/ is the English-GB UK market hub, not a Ukrainian-language page.
            out = re.sub(r'<link\b[^>]*\bhreflang=["\']uk["\'][^>]*>', '', out, flags=re.I)
            if re.search(r'<link\b[^>]*\bhreflang=["\']en-gb["\'][^>]*>', out, flags=re.I) is None:
                insert = '<link rel="alternate" hreflang="en-gb" href="https://friendlycalculator.in/uk/">'
                out = re.sub(r'</head>', '\n' + insert + '\n</head>', out, count=1, flags=re.I)

        # Age unit variants remain reachable but are explicitly consolidated to
        # the complete age calculator. This avoids duplicate index targets.
        if filename in age_variants:
            canonical = origin + '/calculators/age-calculator.html'
            if re.search(r'<meta\b[^>]*\bname=["\']robots["\'][^>]*>', out, flags=re.I):
                out = re.sub(r'(<meta\b[^>]*\bname=["\']robots["\'][^>]*\bcontent=["\'])[^"]*(["\'][^>]*>)', r'\1noindex,follow\2', out, flags=re.I)
            else:
                out = re.sub(r'</head>', '<meta name="robots" content="noindex,follow">\n</head>', out, count=1, flags=re.I)
            if re.search(r'<link\b[^>]*\brel=["\']canonical["\'][^>]*>', out, flags=re.I):
                out = re.sub(r'(<link\b[^>]*\brel=["\']canonical["\'][^>]*\bhref=["\'])[^"]*(["\'][^>]*>)', r'\1' + canonical + r'\2', out, count=1, flags=re.I)
            else:
                out = re.sub(r'</head>', '<link rel="canonical" href="' + canonical + '">\n</head>', out, count=1, flags=re.I)

        # Make the canonical English privacy and consent copy direct and clear.
        if rel == 'calculator/privacy.html' or rel == 'privacy-policy.html':
            out = out.replace('If ads are served on this website,', 'Friendly Calculator publishes advertising content only when Google AdSense is active and ads are actually served.')
            out = out.replace('If Google ads are served,', 'When Google ads are served,')
            out = out.replace('Where required, visitors in the European Economic Area (EEA), the United Kingdom and Switzerland must be shown an appropriate consent message and their choices must be respected before relevant advertising data is processed. Friendly Calculator does not publish a consent or privacy-messaging implementation by itself; Google’s Privacy & messaging product must be configured and published in the AdSense or CMP workflow for the applicable regions.', 'Where required, visitors in the European Economic Area (EEA), the United Kingdom and Switzerland must be shown Google’s published Privacy & messaging consent notice. Their consent choices must be respected before relevant advertising data is processed. Friendly Calculator does not replace the account owner’s responsibility to configure and publish the Privacy & messaging implementation in Google AdSense.')

        if rel == 'privacy-policy.html':
            out = re.sub(r'<meta\b[^>]*\bname=["\']robots["\'][^>]*>', '', out, flags=re.I)
            out = re.sub(r'</head>', '<meta name="robots" content="noindex,follow">\n<link rel="canonical" href="https://friendlycalculator.in/calculator/privacy.html">\n<meta http-equiv="refresh" content="0;url=/calculator/privacy.html">\n</head>', out, count=1, flags=re.I)

        if out != html:
            open(path, 'w', encoding='utf-8').write(out)
            changed += 1

# Remove noindexed age variants from staged XML sitemaps.
for dirpath, _, filenames in os.walk(root):
    for filename in filenames:
        if not filename.lower().endswith('.xml') or 'sitemap' not in filename.lower():
            continue
        path = os.path.join(dirpath, filename)
        try:
            xml = open(path, encoding='utf-8').read()
        except UnicodeDecodeError:
            continue
        out = xml
        # This is copy/paste embed markup, not an indexable standalone document.
        embed_snippet_url = origin + '/embed/promotional-widget-snippet.html'
        out = re.sub(
            r'[ \t]*<url>(?:(?!<url>).)*?<loc>' + re.escape(embed_snippet_url) + r'</loc>(?:(?!</url>).)*</url>\n?',
            '',
            out,
            flags=re.I | re.S,
        )
        for slug in age_variants:
            url = origin + '/calculators/' + slug
            out = re.sub(r'[ \t]*<url>(?:(?!<url>).)*?<loc>' + re.escape(url) + r'</loc>(?:(?!</url>).)*</url>\n?', '', out, flags=re.I|re.S)
        if out != xml:
            open(path, 'w', encoding='utf-8').write(out)
            changed += 1

print('Public quality fixes: changed %d staged files' % changed)
