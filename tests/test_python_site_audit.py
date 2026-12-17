"""Unit tests for the read-only Python static-site audit pilot."""
from pathlib import Path
import tempfile
import unittest

from scripts.audit_static_site import run_audit


class StaticSiteAuditTests(unittest.TestCase):
    def make_site(self, root: Path) -> None:
        for relative in (
            "index.html", "robots.txt", "sitemap.xml", "sitemap-index.xml",
            "assets/site-shell.js", "assets/site-shell.css",
        ):
            target = root / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text("<!-- fixture -->", encoding="utf-8")
        (root / "calculators").mkdir(exist_ok=True)
        (root / "calculators" / "sample.html").write_text(
            "<!doctype html><title>Sample</title>", encoding="utf-8"
        )
        (root / "sitemap.xml").write_text(
            '<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
            '<url><loc>https://friendlycalculator.in/</loc></url>'
            '<url><loc>https://friendlycalculator.in/calculators/sample.html</loc></url>'
            '</urlset>',
            encoding="utf-8",
        )
        (root / "sitemap-index.xml").write_text(
            '<?xml version="1.0"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
            '<sitemap><loc>https://friendlycalculator.in/sitemap.xml</loc></sitemap>'
            '</sitemapindex>',
            encoding="utf-8",
        )

    def test_valid_site_and_sitemap_have_no_critical_errors(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            self.make_site(root)
            result = run_audit(root)
            self.assertEqual(result["summary"]["errors"], 0)
            self.assertEqual(result["summary"]["page_urls_scanned"], 2)
            self.assertEqual(result["summary"]["missing_local_html_routes"], 0)




    def test_html_metadata_inventory_counts_indexable_noindex_and_sitemap_pages(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            self.make_site(root)
            (root / "index.html").write_text(
                '<!doctype html><html><head><title>Home</title>'
                '<meta name="description" content="Homepage description">'
                '<meta name="robots" content="index,follow">'
                '<link rel="canonical" href="https://friendlycalculator.in/">'
                '<link rel="alternate" hreflang="en" href="https://friendlycalculator.in/">'
                '</head><body><h1>Home</h1>'
                '<script type="application/ld+json">{"@type":"WebPage"}</script></body></html>',
                encoding="utf-8",
            )
            (root / "calculators" / "sample.html").write_text(
                '<!doctype html><html><head><title>Sample calculator</title>'
                '<meta name="description" content="Sample description">'
                '<meta name="robots" content="index,follow">'
                '<link rel="canonical" href="https://friendlycalculator.in/calculators/sample.html">'
                '</head><body><h1>Sample</h1></body></html>',
                encoding="utf-8",
            )
            (root / "draft.html").write_text(
                '<!doctype html><html><head><title>Draft</title>'
                '<meta name="robots" content="noindex,follow">'
                '</head><body><h1>Draft</h1></body></html>',
                encoding="utf-8",
            )

            result = run_audit(root)
            inventory = result["summary"]["html_inventory"]
            self.assertEqual(inventory["html_files_scanned"], 3)
            self.assertEqual(inventory["html_files_without_noindex_directive"], 2)
            self.assertEqual(inventory["html_files_noindex_or_excluded"], 1)
            self.assertEqual(inventory["pages_with_title"], 2)
            self.assertEqual(inventory["pages_missing_title"], 0)
            self.assertEqual(inventory["pages_with_description"], 2)
            self.assertEqual(inventory["pages_with_canonical"], 2)
            self.assertEqual(inventory["pages_with_h1"], 2)
            self.assertEqual(inventory["pages_with_jsonld"], 1)
            self.assertEqual(inventory["pages_with_hreflang"], 1)
            self.assertEqual(inventory["candidate_pages_in_sitemap"], 2)
            self.assertEqual(inventory["candidate_pages_missing_from_sitemap"], 0)

    def test_nested_sitemap_index_is_followed(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            self.make_site(root)
            nested_dir = root / "sitemaps"
            nested_dir.mkdir()
            (root / "calculators" / "hindi-sample.html").write_text(
                "<!doctype html><title>Hindi sample</title>", encoding="utf-8"
            )
            (nested_dir / "locale-index.xml").write_text(
                '<?xml version="1.0"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
                '<sitemap><loc>https://friendlycalculator.in/sitemaps/hi.xml</loc></sitemap>'
                '</sitemapindex>',
                encoding="utf-8",
            )
            (nested_dir / "hi.xml").write_text(
                '<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
                '<url><loc>https://friendlycalculator.in/calculators/hindi-sample.html</loc></url>'
                '</urlset>',
                encoding="utf-8",
            )
            index = root / "sitemap-index.xml"
            content = index.read_text(encoding="utf-8").replace(
                "</sitemapindex>",
                '<sitemap><loc>https://friendlycalculator.in/sitemaps/locale-index.xml</loc></sitemap></sitemapindex>',
            )
            index.write_text(content, encoding="utf-8")

            result = run_audit(root)
            self.assertEqual(result["summary"]["page_urls_scanned"], 3)
            self.assertEqual(result["summary"]["sitemap_files_discovered"], 4)
            self.assertEqual(result["summary"]["missing_local_html_routes"], 0)


    def test_duplicate_url_is_reported_as_warning(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            self.make_site(root)
            sitemap = root / "sitemap.xml"
            content = sitemap.read_text(encoding="utf-8")
            content = content.replace(
                "</urlset>",
                '<url><loc>https://friendlycalculator.in/</loc></url></urlset>',
            )
            sitemap.write_text(content, encoding="utf-8")
            result = run_audit(root)
            self.assertEqual(result["summary"]["errors"], 0)
            self.assertEqual(result["summary"]["duplicate_urls_within_sitemap"], 1)

    def test_missing_local_html_route_is_reported_without_editing_site(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            self.make_site(root)
            sitemap = root / "sitemap.xml"
            content = sitemap.read_text(encoding="utf-8").replace(
                "</urlset>",
                '<url><loc>https://friendlycalculator.in/calculators/missing.html</loc></url></urlset>',
            )
            sitemap.write_text(content, encoding="utf-8")
            before = sitemap.read_bytes()
            result = run_audit(root)
            self.assertEqual(result["summary"]["missing_local_html_routes"], 1)
            self.assertEqual(sitemap.read_bytes(), before)

    def test_malformed_sitemap_is_a_critical_error(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            self.make_site(root)
            (root / "sitemap.xml").write_text("<urlset>", encoding="utf-8")
            result = run_audit(root)
            self.assertGreaterEqual(result["summary"]["errors"], 1)
            self.assertTrue(any(
                item["code"] == "sitemap_xml_invalid" for item in result["findings"]
            ))

    def test_missing_shared_shell_file_is_a_critical_error(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            self.make_site(root)
            (root / "assets" / "site-shell.js").unlink()
            result = run_audit(root)
            self.assertTrue(any(
                item["code"] == "required_file_missing"
                and item["source"] == "assets/site-shell.js"
                for item in result["findings"]
            ))


if __name__ == "__main__":
    unittest.main()
