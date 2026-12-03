import importlib.util
import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
MODULE_PATH = ROOT / "scripts" / "launch-top-calculators-all-locales.py"
SPEC = importlib.util.spec_from_file_location("launch_locales", MODULE_PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class LocaleFallbackPublisherTests(unittest.TestCase):
    def setUp(self):
        self.source = """<!doctype html>
<html lang="en"><head>
<title>Free Online Basic Calculator | Friendly Calculator</title>
<meta name="description" content="Use this calculator for basic maths.">
<link rel="canonical" href="https://friendlycalculator.in/calculators/basic-calculator.html">
<meta property="og:url" content="https://friendlycalculator.in/calculators/basic-calculator.html">
<script type="application/ld+json">{"url":"https://friendlycalculator.in/calculators/basic-calculator.html","inLanguage":"en"}</script>
<link rel="alternate" hreflang="en" href="https://friendlycalculator.in/calculators/basic-calculator.html">
</head><body><main><h1>Basic Calculator</h1><p>Add and subtract numbers.</p></main></body></html>"""

    def test_fallback_is_not_mislabelled_as_translated(self):
        output = MODULE.localize_html(
            self.source, "basic-calculator.html",
            {"code": "hi", "nativeName": "हिन्दी", "direction": "ltr"},
            ["en", "hi", "es"]
        )
        self.assertIn('<html lang="en" dir="ltr" data-locale-fallback="hi">', output)
        self.assertIn('content="noindex,follow" data-locale-publication="fallback"', output)
        self.assertIn("English content — translation pending for हिन्दी", output)
        self.assertIn('rel="canonical" href="https://friendlycalculator.in/hi/calculators/basic-calculator.html"', output)
        self.assertIn('"url":"https://friendlycalculator.in/hi/calculators/basic-calculator.html"', output)
        self.assertIn('"inLanguage":"en"', output)
        self.assertNotIn("hreflang=", output)
        self.assertIn("<h1>Basic Calculator</h1>", output)

    def test_rtl_locale_does_not_set_rtl_on_english_fallback_content(self):
        output = MODULE.localize_html(
            self.source, "basic-calculator.html",
            {"code": "ar", "nativeName": "العربية", "direction": "rtl"},
            ["en", "ar"]
        )
        self.assertIn('lang="en" dir="ltr" data-locale-fallback="ar"', output)
        self.assertNotIn('dir="rtl"', output)
        self.assertIn("translation pending for العربية", output)

    def test_replaces_existing_robots_metadata_and_hreflang(self):
        source = self.source.replace("</head>", '<meta name="robots" content="index,follow"></head>')
        output = MODULE.localize_html(
            source, "basic-calculator.html",
            {"code": "fr", "nativeName": "Français", "direction": "ltr"}, ["en", "fr"]
        )
        self.assertEqual(output.lower().count('name="robots"'), 1)
        self.assertIn('content="noindex,follow"', output)
        self.assertNotIn("hreflang=", output)


if __name__ == "__main__":
    unittest.main()
