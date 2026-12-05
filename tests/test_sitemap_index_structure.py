"""Regression tests for Google's sitemap-index nesting constraints."""
from pathlib import Path
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
NS = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}


class SitemapIndexStructureTests(unittest.TestCase):
    def test_root_index_lists_direct_sitemaps_not_nested_indexes(self):
        root = ET.parse(ROOT / "sitemap-index.xml").getroot()
        self.assertEqual(root.tag, "{http://www.sitemaps.org/schemas/sitemap/0.9}sitemapindex")
        entries = root.findall("sm:sitemap/sm:loc", NS)
        self.assertGreaterEqual(len(entries), 50)
        for entry in entries:
            value = (entry.text or "").strip()
            self.assertTrue(value.startswith("https://friendlycalculator.in/"), value)
            path = value.removeprefix("https://friendlycalculator.in/")
            target = ROOT / path
            self.assertTrue(target.is_file(), f"Missing sitemap referenced by root index: {path}")
            target_root = ET.parse(target).getroot()
            self.assertEqual(
                target_root.tag,
                "{http://www.sitemaps.org/schemas/sitemap/0.9}urlset",
                f"Nested sitemap index is not supported: {path}",
            )

    def test_every_locale_child_sitemap_is_in_root_index(self):
        locale_root = ET.parse(ROOT / "sitemap-locales.xml").getroot()
        locale_paths = {
            (node.text or "").strip()
            for node in locale_root.findall("sm:sitemap/sm:loc", NS)
        }
        root_root = ET.parse(ROOT / "sitemap-index.xml").getroot()
        root_paths = {
            (node.text or "").strip()
            for node in root_root.findall("sm:sitemap/sm:loc", NS)
        }
        self.assertEqual(len(locale_paths), 49)
        self.assertTrue(locale_paths.issubset(root_paths))
        self.assertNotIn("https://friendlycalculator.in/sitemap-locales.xml", root_paths)

    def test_robots_does_not_advertise_nested_locale_index(self):
        robots = (ROOT / "robots.txt").read_text(encoding="utf-8")
        self.assertNotIn("Sitemap: https://friendlycalculator.in/sitemap-locales.xml", robots)
        self.assertIn("Sitemap: https://friendlycalculator.in/sitemap-index.xml", robots)


if __name__ == "__main__":
    unittest.main()
