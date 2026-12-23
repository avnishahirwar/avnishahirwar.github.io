import subprocess
import tempfile
import unittest
from pathlib import Path


ORIGIN = "https://friendlycalculator.in"


def page(lang, canonical, *, noindex=False, dir_value=None, alternates=True):
    robots = '<meta name="robots" content="noindex,follow">' if noindex else '<meta name="robots" content="index,follow">'
    direction = f' dir="{dir_value}"' if dir_value else ''
    old = '<link rel="alternate" hreflang="es" href="https://example.invalid/es/">' if alternates else ''
    return f'<html lang="{lang}"{direction}><head>{robots}<link rel="canonical" href="{canonical}">{old}</head><body>content</body></html>'


class LocaleHomeHreflangTest(unittest.TestCase):
    def test_only_indexable_self_canonical_editions_are_reciprocal_and_rtl_is_normalized(self):
        root = Path(tempfile.mkdtemp(prefix="fc-home-hreflang-"))
        try:
            (root / "index.html").write_text(page("en", ORIGIN + "/"), encoding="utf-8")
            (root / "hi").mkdir()
            (root / "hi/index.html").write_text(page("hi", ORIGIN + "/hi/index.html"), encoding="utf-8")
            (root / "ar").mkdir()
            (root / "ar/index.html").write_text(page("ar", ORIGIN + "/ar/", dir_value="ltr"), encoding="utf-8")
            (root / "fr").mkdir()
            (root / "fr/index.html").write_text(page("fr", ORIGIN + "/fr/", noindex=True), encoding="utf-8")
            script = Path(__file__).parents[1] / "scripts/deploy-locale-home-hreflang.py"
            result = subprocess.run(["python3", str(script), str(root)], text=True, capture_output=True, check=True)
            self.assertIn("3 indexable editions", result.stdout)
            for rel in ["index.html", "hi/index.html", "ar/index.html"]:
                html = (root / rel).read_text(encoding="utf-8")
                self.assertIn('hreflang="en"', html)
                self.assertIn('hreflang="hi"', html)
                self.assertIn('hreflang="ar"', html)
                self.assertIn('hreflang="x-default"', html)
                self.assertNotIn('hreflang="es"', html)
                if rel == "hi/index.html":
                    self.assertIn('<link rel="canonical" href="' + ORIGIN + '/hi/">', html)
            ar = (root / "ar/index.html").read_text(encoding="utf-8")
            self.assertIn('<html lang="ar" dir="rtl">', ar)
            fr = (root / "fr/index.html").read_text(encoding="utf-8")
            self.assertNotIn('hreflang=', fr)
        finally:
            import shutil
            shutil.rmtree(root, ignore_errors=True)

    def test_requested_unpublished_code_is_not_invented(self):
        root = Path(tempfile.mkdtemp(prefix="fc-home-hreflang-"))
        try:
            (root / "index.html").write_text(page("en", ORIGIN + "/"), encoding="utf-8")
            script = Path(__file__).parents[1] / "scripts/deploy-locale-home-hreflang.py"
            subprocess.run(["python3", str(script), str(root)], check=True)
            html = (root / "index.html").read_text(encoding="utf-8")
            self.assertNotIn('hreflang="af"', html)
            self.assertNotIn('hreflang="zh-HK"', html)
        finally:
            import shutil
            shutil.rmtree(root, ignore_errors=True)


if __name__ == "__main__":
    unittest.main()
