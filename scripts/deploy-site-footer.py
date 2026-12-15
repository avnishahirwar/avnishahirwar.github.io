#!/usr/bin/env python3
"""Inject a site-wide footer carrying the policy links into the staged Pages artifact.

AdSense requires the privacy policy and the other legal pages to be reachable from
every page, but only the calculator templates carry the shared footer, so the
homepage, blog, category hubs and locale pages had no link to them. Pages that
already expose a privacy link are left untouched, and the pass is idempotent.
"""
import os
import re
import sys

root = sys.argv[1] if len(sys.argv) > 1 else '_site'

CSS_MARK = '<!-- fc-site-footer-css -->'
FOOTER_MARK = '<!-- fc-site-footer -->'

FOOTER_CSS = (
    CSS_MARK
    + '<style>.fc-site-footer{background:#0f1b2a;color:#dbe4ee;padding:26px 0;margin-top:36px;'
    'font:15px/1.7 system-ui,-apple-system,"Segoe UI",sans-serif}'
    '.fc-site-footer-inner{width:min(1100px,92%);margin:0 auto;display:flex;flex-wrap:wrap;'
    'gap:18px 32px;justify-content:space-between;align-items:flex-start}'
    '.fc-site-footer strong{color:#fff;letter-spacing:.04em}'
    '.fc-site-footer small{color:#a9b8c8}'
    '.fc-site-footer nav{display:flex;flex-wrap:wrap;gap:8px 20px;max-width:640px}'
    '.fc-site-footer a{color:#dbe4ee;text-decoration:none;border-bottom:1px solid transparent}'
    '.fc-site-footer a:hover,.fc-site-footer a:focus{color:#fff;border-bottom-color:#8fb8e8}'
    '</style>'
)

FOOTER_HTML = (
    FOOTER_MARK
    + '<footer class="fc-site-footer"><div class="fc-site-footer-inner">'
    '<div><strong>FRIENDLY CALCULATOR</strong><br><small>Practical tools for everyday calculations.</small></div>'
    '<nav aria-label="Site policies and information">'
    '<a href="/calculator/about.html">About</a>'
    '<a href="/calculator/contact.html">Contact</a>'
    '<a href="/calculator/privacy.html">Privacy Policy</a>'
    '<a href="/calculator/cookies.html">Cookie Policy</a>'
    '<a href="/calculator/terms.html">Terms of Use</a>'
    '<a href="/calculator/disclaimer.html">Disclaimer</a>'
    '<a href="/calculator/editorial-policy.html">Editorial Policy</a>'
    '<a href="/calculator/site-directory.html">All Pages</a>'
    '</nav></div></footer>'
)

SKIP_DIRS = {'admin', 'avnish-ai', 'tests', 'docs', 'supabase', 'workers', 'mcp-server'}
PRIVACY_RE = re.compile(r'href=["\'][^"\']*privacy(-policy)?\.html', re.I)

changed = 0
already = 0
for dirpath, dirnames, filenames in os.walk(root):
    dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
    for filename in filenames:
        if not filename.lower().endswith('.html'):
            continue
        path = os.path.join(dirpath, filename)
        try:
            html = open(path, encoding='utf-8').read()
        except UnicodeDecodeError:
            continue
        if FOOTER_MARK in html or PRIVACY_RE.search(html):
            already += 1
            continue
        body_at = html.lower().rfind('</body>')
        if body_at == -1:
            continue
        out = html
        head_at = out.lower().find('</head>')
        if head_at != -1:
            out = out[:head_at] + FOOTER_CSS + out[head_at:]
            body_at = out.lower().rfind('</body>')
        out = out[:body_at] + FOOTER_HTML + out[body_at:]
        open(path, 'w', encoding='utf-8').write(out)
        changed += 1

print('Site footer: added to %d staged pages, %d already linked the privacy policy' % (changed, already))
