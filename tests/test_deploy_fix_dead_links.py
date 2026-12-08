import pathlib
import subprocess
import tempfile
import unittest


SCRIPT = pathlib.Path(__file__).resolve().parents[1] / 'scripts' / 'deploy-fix-dead-links.py'


class DeployLinkRepairTests(unittest.TestCase):
    def test_repairs_only_links_with_real_published_destinations(self):
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            (root / 'business').mkdir()
            (root / 'calculators').mkdir()
            (root / 'business' / 'partnerships.html').write_text('partner', encoding='utf-8')
            (root / 'calculators' / 'gst.html').write_text('gst', encoding='utf-8')
            (root / '_redirects').write_text(
                '/partner /business/partnerships.html 301\n'
                '/missing /business/missing.html 301\n'
                '/external //example.com/ 301\n', encoding='utf-8')
            page = root / 'index.html'
            page.write_text(
                '<link rel="alternate" hreflang="bn" href="https://friendlycalculator.in/bn/calculators/gst.html">\n'
                '<a href="/partner?source=home#contact">Partner</a>\n'
                '<a href="https://friendlycalculator.in/partner">Absolute</a>\n'
                '<a href="/bn/calculators/gst.html#result">GST</a>\n'
                '<a href="/missing">Missing</a>\n'
                '<a href="/external">External</a>\n', encoding='utf-8')
            sitemap = root / 'sitemap.xml'
            sitemap.write_text(
                '<urlset><url><loc>https://friendlycalculator.in/partner</loc></url>'
                '<url><loc>https://friendlycalculator.in/calculators/gst.html</loc></url></urlset>',
                encoding='utf-8')
            subprocess.run(['python3', str(SCRIPT), str(root)], check=True, capture_output=True, text=True)
            result = page.read_text(encoding='utf-8')
            self.assertIn('href="/business/partnerships.html?source=home#contact"', result)
            self.assertIn('href="https://friendlycalculator.in/business/partnerships.html"', result)
            self.assertIn('href="/calculators/gst.html#result"', result)
            self.assertIn('href="/missing"', result)
            self.assertIn('href="/external"', result)
            self.assertNotIn('hreflang="bn"', result)
            self.assertNotIn('friendlycalculator.in/partner', sitemap.read_text(encoding='utf-8'))
            self.assertIn('friendlycalculator.in/calculators/gst.html', sitemap.read_text(encoding='utf-8'))
            fallback = (root / 'partner' / 'index.html').read_text(encoding='utf-8')
            self.assertIn('content="0;url=/business/partnerships.html"', fallback)
            self.assertIn('content="noindex,follow"', fallback)
            self.assertIn('rel="canonical" href="https://friendlycalculator.in/business/partnerships.html"', fallback)
            self.assertFalse((root / 'missing').exists())
            self.assertFalse((root / 'external').exists())

    def test_existing_static_pages_remain_unchanged(self):
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            (root / 'alias.html').write_text('static redirect fallback', encoding='utf-8')
            (root / 'target.html').write_text('target', encoding='utf-8')
            (root / '_redirects').write_text('/alias.html /target.html 301\n', encoding='utf-8')
            page = root / 'index.html'
            page.write_text('<a href="/alias.html">Alias</a>', encoding='utf-8')
            subprocess.run(['python3', str(SCRIPT), str(root)], check=True, capture_output=True, text=True)
            self.assertIn('href="/alias.html"', page.read_text(encoding='utf-8'))

    def test_homepage_query_uses_shared_unicode_search_normalizer(self):
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            page = root / 'index.html'
            legacy_normalizer = "const normalize=value=>String(value||'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();"
            page.write_text(
                '<script src="/assets/calculator-search-matcher.js" defer></script>\n'
                '<script>' + legacy_normalizer + '</script>',
                encoding='utf-8')
            subprocess.run(['python3', str(SCRIPT), str(root)], check=True, capture_output=True, text=True)
            result = page.read_text(encoding='utf-8')
            self.assertIn('const normalize=value=>FriendlyCalculatorSearchMatcher.normalize(value);', result)
            self.assertNotIn(legacy_normalizer, result)

    def test_homepage_normalizer_requires_the_shared_matcher_asset(self):
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            page = root / 'index.html'
            page.write_text(
                "<script>const normalize=value=>String(value||'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();</script>",
                encoding='utf-8')
            result = subprocess.run(['python3', str(SCRIPT), str(root)], capture_output=True, text=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn('without shared matcher script', result.stderr)


    def test_site_directory_loads_shared_unicode_matcher_before_inline_search(self):
        root = pathlib.Path(__file__).resolve().parents[1]
        page = (root / 'calculator' / 'site-directory.html').read_text(encoding='utf-8')
        shared_matcher = '<script src="/assets/calculator-search-matcher.js"></script>'
        inline_search = "<script>(function(){\\n'use strict';\\nconst input=document.getElementById('siteSearch');"
        self.assertIn(shared_matcher, page)
        self.assertIn(inline_search, page)
        self.assertLess(page.index(shared_matcher), page.index(inline_search))


    def test_site_directory_loads_shared_unicode_matcher_before_inline_search(self):
        root = pathlib.Path(__file__).resolve().parents[1]
        page = (root / 'calculator' / 'site-directory.html').read_text(encoding='utf-8')
        shared_matcher = '<script src="/assets/calculator-search-matcher.js"></script>'
        inline_search = "<script>(function(){\\n'use strict';\\nconst input=document.getElementById('siteSearch');"
        self.assertIn(shared_matcher, page)
        self.assertIn(inline_search, page)
        self.assertLess(page.index(shared_matcher), page.index(inline_search))


if __name__ == '__main__':
    unittest.main()
