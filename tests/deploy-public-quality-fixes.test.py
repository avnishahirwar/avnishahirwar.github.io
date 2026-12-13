import pathlib
import tempfile
import unittest
import subprocess

SCRIPT = pathlib.Path(__file__).resolve().parents[1] / 'scripts' / 'deploy-public-quality-fixes.py'

class PublicQualityFixTests(unittest.TestCase):
    def test_privacy_hreflang_age_variant_and_root_redirect_fixes(self):
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            (root/'calculator').mkdir()
            (root/'uk').mkdir()
            (root/'ml').mkdir()
            (root/'calculators').mkdir()

            privacy = root/'calculator/privacy.html'
            privacy.write_text('<head><link rel="canonical" href="https://friendlycalculator.in/calculator/privacy.html"></head><body>If ads are served on this website, If Google ads are served, <a href="/privacy-policy.html">Privacy</a></body>', encoding='utf-8')
            legacy = root/'privacy-policy.html'
            legacy.write_text('<head></head><body><a href="/privacy-policy.html">Privacy</a></body>', encoding='utf-8')
            uk = root/'uk/index.html'
            uk.write_text('<head><link rel="alternate" hreflang="uk" href="https://friendlycalculator.in/uk/"></head><body></body>', encoding='utf-8')
            ml = root/'ml/index.html'
            ml.write_text('<head><link rel="alternate" hreflang="en-gb" href="https://friendlycalculator.in/uk/"></head><body></body>', encoding='utf-8')
            variant = root/'calculators/age-in-weeks-calculator.html'
            variant.write_text('<head><meta name="robots" content="index,follow"><link rel="canonical" href="https://friendlycalculator.in/calculators/age-in-weeks-calculator.html"></head><body></body>', encoding='utf-8')
            sitemap = root/'sitemap.xml'
            sitemap.write_text('<urlset><url><loc>https://friendlycalculator.in/calculators/age-calculator.html</loc></url><url><loc>https://friendlycalculator.in/calculators/age-in-weeks-calculator.html</loc></url></urlset>', encoding='utf-8')

            result = subprocess.run(['python3', str(SCRIPT), str(root)], check=True, capture_output=True, text=True)

            privacy_html = privacy.read_text(encoding='utf-8')
            self.assertIn('Friendly Calculator publishes advertising content only', privacy_html)
            self.assertIn('href="/calculator/privacy.html"', privacy_html)

            legacy_html = legacy.read_text(encoding='utf-8')
            self.assertIn('noindex,follow', legacy_html)
            self.assertIn('/calculator/privacy.html', legacy_html)

            uk_html = uk.read_text(encoding='utf-8')
            self.assertNotIn('hreflang="uk"', uk_html)
            self.assertIn('hreflang="en-gb"', uk_html)

            ml_html = ml.read_text(encoding='utf-8')
            self.assertNotIn('hreflang="en-gb"', ml_html)

            variant_html = variant.read_text(encoding='utf-8')
            self.assertIn('noindex,follow', variant_html)
            self.assertIn('/calculators/age-calculator.html', variant_html)

            sitemap_html = sitemap.read_text(encoding='utf-8')
            self.assertNotIn('/calculators/age-in-weeks-calculator.html', sitemap_html)

    def test_legacy_sitewide_adsense_loader_is_removed_and_slot_gate_is_preserved(self):
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            (root/'calculator').mkdir()
            (root/'calculators').mkdir()
            legacy = '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7201974268016404" crossorigin="anonymous"></script>'
            gate = '<script src="/assets/adsense-domain-gate.js" defer></script>'
            (root/'index.html').write_text('<head>' + legacy + '</head>', encoding='utf-8')
            (root/'calculator/contact.html').write_text('<head>' + legacy + '</head>', encoding='utf-8')
            (root/'calculators/loan-emi-calculator.html').write_text('<head>' + legacy + '</head>', encoding='utf-8')
            eligible = root/'calculators/eligible.html'
            eligible.write_text('<head>' + legacy + gate + '</head><body><div class="ad-slot"></div></body>', encoding='utf-8')

            subprocess.run(['python3', str(SCRIPT), str(root)], check=True, capture_output=True, text=True)

            for relative in ['index.html', 'calculator/contact.html', 'calculators/loan-emi-calculator.html', 'calculators/eligible.html']:
                html = (root/relative).read_text(encoding='utf-8')
                self.assertNotIn('pagead2.googlesyndication.com/pagead/js/adsbygoogle.js', html)
            self.assertIn('/assets/adsense-domain-gate.js', eligible.read_text(encoding='utf-8'))

    def test_missing_title_and_favicon_are_added_without_duplicate_existing_metadata(self):
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            (root/'calculator').mkdir()
            missing = root/'calculator/history-calculators.html'
            missing.write_text(
                '<!doctype html><html><head><meta property="og:title" content="History &amp; Era Calculators | Friendly Calculator"></head><body><h1>History</h1></body></html>',
                encoding='utf-8',
            )
            existing = root/'calculator/existing.html'
            existing.write_text(
                '<!doctype html><html><head><title>Existing title</title><link rel="icon" href="/favicon-96.png" type="image/png"></head><body></body></html>',
                encoding='utf-8',
            )
            snippet = root/'widget-snippet.html'
            snippet.write_text('<div>Embed code only</div>', encoding='utf-8')

            subprocess.run(['python3', str(SCRIPT), str(root)], check=True, capture_output=True, text=True)

            missing_html = missing.read_text(encoding='utf-8')
            self.assertIn('<title>History &amp; Era Calculators | Friendly Calculator</title>', missing_html)
            self.assertIn('<link rel="icon" href="/favicon.svg" type="image/svg+xml">', missing_html)
            existing_html = existing.read_text(encoding='utf-8')
            self.assertEqual(existing_html.count('<title>'), 1)
            self.assertEqual(existing_html.count('rel="icon"'), 1)
            self.assertIn('/favicon-96.png', existing_html)
            self.assertEqual(snippet.read_text(encoding='utf-8'), '<div>Embed code only</div>')

    def test_raw_embed_snippet_is_removed_from_deployed_sitemaps(self):
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            sitemap = root/'sitemap.xml'
            sitemap.write_text(
                '<urlset><url><loc>https://friendlycalculator.in/embed/</loc></url>'
                '<url><loc>https://friendlycalculator.in/embed/promotional-widget-snippet.html</loc></url></urlset>',
                encoding='utf-8',
            )
            subprocess.run(['python3', str(SCRIPT), str(root)], check=True, capture_output=True, text=True)
            result = sitemap.read_text(encoding='utf-8')
            self.assertIn('https://friendlycalculator.in/embed/', result)
            self.assertNotIn('https://friendlycalculator.in/embed/promotional-widget-snippet.html', result)

    def test_homepage_language_discovery_links_removed_without_hiding_selector(self):
        root = SCRIPT.resolve().parents[1]
        locales = (
            'pl', 'ha', 'yo', 'so', 'ro', 'sw', 'jv', 'nl', 'uz',
            'th', 'sd', 'ps', 'fa', 'he', 'am', 'pa', 'my', 'ne',
            'si', 'or', 'fil', 'pcm', 'wuu', 'yue', 'arz', 'bho', 'ml',
        )
        for locale in locales:
            with self.subTest(locale=locale):
                page = (root / locale / 'index.html').read_text(encoding='utf-8')
                start = page.index('<section class="home-note fc-home-about-links"')
                end = page.index('</section>', start)
                section = page[start:end]
                self.assertNotIn('href="/hi/index.html"', section)
                self.assertNotIn('href="/ar/index.html"', section)
                self.assertIn(f'href="/{locale}/calculator/languages.html"', section)

        english_home = (root / 'index.html').read_text(encoding='utf-8')
        self.assertIn('id="fc-language-select"', english_home)
        self.assertIn('value="hi"', english_home)
        self.assertIn('value="ar"', english_home)


if __name__ == '__main__':
    unittest.main()
