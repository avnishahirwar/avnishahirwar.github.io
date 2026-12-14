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


    def test_updated_cmp_and_shell_versions_are_cache_busted(self):
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            page = root/'index.html'
            page.write_text('<head><script src="/assets/fc-cmp.js?v=20261208-cmp-v1" defer></script><script src="/assets/site-shell.js?v=20261212-share-bar-v1" defer></script></head>', encoding='utf-8')
            subprocess.run(['python3', str(SCRIPT), str(root)], check=True, capture_output=True, text=True)
            html = page.read_text(encoding='utf-8')
            self.assertIn('/assets/fc-cmp.js?v=20261214-cmp-ready-v2', html)
            self.assertIn('/assets/site-shell.js?v=20261214-cmp-ready-v2', html)

if __name__ == '__main__':
    unittest.main()
