import importlib.util
import json
import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts" / "optimize-all-pages-seo.py"
SPEC = importlib.util.spec_from_file_location("optimize_all_pages_seo", SCRIPT)
SEO = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(SEO)


class NoindexPolicyTests(unittest.TestCase):
    def test_detects_robots_noindex(self):
        html = '<html><head><meta name="robots" content="noindex,follow"></head></html>'
        self.assertTrue(SEO.has_noindex_directive(html))

    def test_detects_reversed_attribute_order(self):
        html = '<html><head><meta content="noindex,follow" name="robots"></head></html>'
        self.assertTrue(SEO.has_noindex_directive(html))

    def test_detects_googlebot_noindex(self):
        html = '<html><head><meta content="noindex" name="googlebot"></head></html>'
        self.assertTrue(SEO.has_noindex_directive(html))

    def test_detects_none_as_noindex(self):
        html = '<html><head><meta name="robots" content="none"></head></html>'
        self.assertTrue(SEO.has_noindex_directive(html))

    def test_does_not_confuse_max_image_preview_none_with_noindex(self):
        html = '<html><head><meta name="robots" content="index,follow,max-image-preview:none"></head></html>'
        self.assertFalse(SEO.has_noindex_directive(html))

    def test_ignores_noindex_text_outside_head(self):
        html = '<html><head><meta name="robots" content="index,follow"></head><body>noindex</body></html>'
        self.assertFalse(SEO.has_noindex_directive(html))

    def test_ignores_unrelated_meta_tag(self):
        html = '<html><head><meta name="description" content="noindex is a word in this description"></head></html>'
        self.assertFalse(SEO.has_noindex_directive(html))


class StructuredDataTests(unittest.TestCase):
    def test_auto_generated_schema_is_conservative_webpage_only(self):
        tag = SEO.build_jsonld(
            "Example Calculator | Friendly Calculator",
            "Calculate an example result using transparent inputs.",
            "https://friendlycalculator.in/calculators/example-calculator.html",
            "en",
            "calculators/example-calculator.html",
        )
        payload = tag.split(">", 1)[1].split("</script>", 1)[0]
        data = json.loads(payload)
        self.assertEqual(data["@type"], "WebPage")
        self.assertEqual(data["url"], "https://friendlycalculator.in/calculators/example-calculator.html")
        self.assertNotIn("BreadcrumbList", payload)


if __name__ == "__main__":
    unittest.main()
