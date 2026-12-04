import json
import tempfile
import unittest
from pathlib import Path

from scripts.repair_index_suffix_canonicals import rewrite_html, rewrite_repository, url_mapping


class CanonicalSuffixRepairTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.slug = "ahi-calculator-apnea-hypopnea-"
        self.en = self.root / "calculators" / (self.slug + "index.html")
        self.hi = self.root / "hi" / "calculators" / (self.slug + "index.html")
        self.uk = self.root / "uk" / "calculators" / (self.slug + "index.html")
        for page in (self.en, self.hi, self.uk):
            page.parent.mkdir(parents=True, exist_ok=True)
        self.en.write_text(
            '<link rel="canonical" href="https://friendlycalculator.in/calculators/ahi-calculator-apnea-hypopnea-index.html">',
            encoding="utf-8",
        )
        self.hi.write_text(
            '<link rel="canonical" href="https://friendlycalculator.in/hi/calculators/ahi-calculator-apnea-hypopnea-">'
            '<meta property="og:url" content="https://friendlycalculator.in/hi/calculators/ahi-calculator-apnea-hypopnea-">'
            '<link rel="alternate" hreflang="uk" href="https://friendlycalculator.in/uk/calculators/ahi-calculator-apnea-hypopnea-">'
            '<a href="/uk/calculators/ahi-calculator-apnea-hypopnea-?from=hi#formula">Ukrainian</a>',
            encoding="utf-8",
        )
        self.uk.write_text(
            '<link rel="canonical" href="https://friendlycalculator.in/uk/calculators/ahi-calculator-apnea-hypopnea-">'
            '<meta property="og:url" content="https://friendlycalculator.in/uk/calculators/ahi-calculator-apnea-hypopnea-">',
            encoding="utf-8",
        )

    def tearDown(self):
        self.tmp.cleanup()

    def test_mapping_uses_physical_filename_and_preserves_english_canonical(self):
        mapping = url_mapping(self.root)
        self.assertEqual(
            mapping["/hi/calculators/ahi-calculator-apnea-hypopnea-"],
            "/hi/calculators/ahi-calculator-apnea-hypopnea-index.html",
        )
        self.assertEqual(
            mapping["/uk/calculators/ahi-calculator-apnea-hypopnea-"],
            "/uk/calculators/ahi-calculator-apnea-hypopnea-index.html",
        )
        self.assertIn("/calculators/ahi-calculator-apnea-hypopnea-", mapping)

    def test_rewrite_updates_canonical_og_hreflang_and_internal_link(self):
        mapping = url_mapping(self.root)
        original = self.hi.read_text(encoding="utf-8")
        updated = rewrite_html(original, mapping)
        self.assertIn('href="https://friendlycalculator.in/hi/calculators/ahi-calculator-apnea-hypopnea-index.html"', updated)
        self.assertIn('content="https://friendlycalculator.in/hi/calculators/ahi-calculator-apnea-hypopnea-index.html"', updated)
        self.assertIn('href="https://friendlycalculator.in/uk/calculators/ahi-calculator-apnea-hypopnea-index.html"', updated)
        self.assertIn('href="/uk/calculators/ahi-calculator-apnea-hypopnea-index.html?from=hi#formula"', updated)
        self.assertNotIn('href="https://friendlycalculator.in/uk/calculators/ahi-calculator-apnea-hypopnea-"', updated)

    def test_json_ld_urls_are_repaired_without_changing_external_urls(self):
        mapping = url_mapping(self.root)
        original = (
            '<script type="application/ld+json">'
            '{"@type":"WebPage","url":"https://friendlycalculator.in/uk/calculators/ahi-calculator-apnea-hypopnea-",'
            '"sameAs":"https://example.com/ahi-calculator-apnea-hypopnea-"}'
            '</script>'
        )
        updated = rewrite_html(original, mapping)
        self.assertIn('"url":"https://friendlycalculator.in/uk/calculators/ahi-calculator-apnea-hypopnea-index.html"', updated)
        self.assertIn('"sameAs":"https://example.com/ahi-calculator-apnea-hypopnea-"', updated)

    def test_repository_write_is_idempotent(self):
        first = rewrite_repository(self.root, write=True)
        self.assertEqual(len(first["changed_html"]), 2)
        second = rewrite_repository(self.root, write=False)
        self.assertEqual(second["changed_html"], [])
        self.assertEqual(second["changed_json"], [])


if __name__ == "__main__":
    unittest.main()
