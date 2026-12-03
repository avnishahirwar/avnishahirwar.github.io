import importlib.util
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "prune-noindex-hreflang.py"
SPEC = importlib.util.spec_from_file_location("prune_noindex_hreflang", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(MODULE)


class PruneNoindexHreflangTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="fc-hreflang-cleanup-")
        self.root = Path(self.temp.name)
        self.write("index.html", """<!doctype html>
<html lang="en"><head>
<meta name="robots" content="index,follow">
<link rel="canonical" href="https://friendlycalculator.in/">
<link rel="alternate" hreflang="hi" href="https://friendlycalculator.in/hi/">
<link href="https://friendlycalculator.in/fr/" hreflang="fr" rel="alternate">
<link rel="alternate" hreflang="de" href="/de/">
<link rel="alternate" hreflang="x-default" href="https://friendlycalculator.in/">
<link rel="alternate" hreflang="it" href="https://external.example/it/">
<meta property="og:description" content="Keep this metadata">
</head><body><h1>Keep the page content</h1></body></html>
""")
        self.write("hi/index.html", """<html lang="hi"><head>
<meta name="robots" content="noindex,follow">
<link rel="canonical" href="https://friendlycalculator.in/hi/">
<link rel="alternate" hreflang="en" href="https://friendlycalculator.in/">
<link rel="alternate" hreflang="fr" href="https://friendlycalculator.in/fr/">
</head><body>Preserve this Hindi page.</body></html>
""")
        self.write("fr/index.html", """<html lang="fr"><head>
<meta content='noindex,follow' name='googlebot'>
<link rel="canonical" href="https://friendlycalculator.in/fr/">
<link rel="alternate" hreflang="en" href="https://friendlycalculator.in/">
</head><body>Preserve this French page.</body></html>
""")
        self.write("de/index.html", """<html lang="de"><head>
<meta name="robots" content="index,follow">
<link rel="canonical" href="https://friendlycalculator.in/de/">
<link rel="alternate" hreflang="hi" href="https://friendlycalculator.in/hi/">
</head><body>Keep valid language page.</body></html>
""")

    def tearDown(self):
        self.temp.cleanup()

    def write(self, relative, content):
        path = self.root / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
        return path

    def read(self, relative):
        return (self.root / relative).read_text(encoding="utf-8")

    def test_detects_noindex_independent_of_attribute_order_and_quote_style(self):
        self.assertTrue(MODULE.has_noindex('<meta name="robots" content="noindex,follow">'))
        self.assertTrue(MODULE.has_noindex("<meta content='NOINDEX' name='Googlebot'>"))
        self.assertFalse(MODULE.has_noindex('<meta name="robots" content="index,follow">'))

    def test_dry_run_reports_only_invalid_hreflang_and_writes_nothing(self):
        before = {p.relative_to(self.root): p.read_text(encoding="utf-8")
                  for p in self.root.rglob("*.html")}
        summary = MODULE.repair(self.root, write=False)
        after = {p.relative_to(self.root): p.read_text(encoding="utf-8")
                 for p in self.root.rglob("*.html")}
        self.assertEqual(before, after)
        self.assertEqual(summary["noindex_pages_found"], 2)
        self.assertEqual(summary["hreflang_tags_removed"], 6)
        self.assertEqual(summary["removed_from_noindex_sources"], 3)
        self.assertEqual(summary["removed_for_noindex_targets"], 3)

    def test_write_mode_removes_only_noindex_source_and_target_alternates(self):
        summary = MODULE.repair(self.root, write=True)
        home = self.read("index.html")
        hindi = self.read("hi/index.html")
        french = self.read("fr/index.html")
        german = self.read("de/index.html")

        self.assertNotIn('hreflang="hi"', home)
        self.assertNotIn('hreflang="fr"', home)
        self.assertIn('hreflang="de"', home)
        self.assertIn('hreflang="it"', home)  # external destination is not mapped locally
        self.assertIn('hreflang="x-default"', home)
        self.assertNotIn('hreflang=', hindi)
        self.assertNotIn('hreflang=', french)
        self.assertNotIn('hreflang="hi"', german)
        self.assertIn('<link rel="canonical"', hindi)
        self.assertIn('<h1>Keep the page content</h1>', home)
        self.assertIn('Preserve this Hindi page.', hindi)
        self.assertIn('Preserve this French page.', french)
        self.assertIn('content="Keep this metadata"', home)
        self.assertEqual(summary["pages_changed"], 4)
        self.assertEqual(summary["hreflang_tags_removed"], 6)


if __name__ == "__main__":
    unittest.main()
