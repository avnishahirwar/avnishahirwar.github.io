import importlib.util
import json
import hashlib
import pathlib
import tempfile
import unittest

SCRIPT_PATH = pathlib.Path(__file__).resolve().parents[1] / "scripts" / "launch-top-calculators-all-locales.py"
SPEC = importlib.util.spec_from_file_location("localization_review_queue", SCRIPT_PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)

LAUNCH_SCRIPT_PATH = pathlib.Path(__file__).resolve().parents[1] / '.github' / 'scripts' / 'launch_locales.py'
LAUNCH_SPEC = importlib.util.spec_from_file_location('launch_locales', LAUNCH_SCRIPT_PATH)
LAUNCH = importlib.util.module_from_spec(LAUNCH_SPEC)
LAUNCH_SPEC.loader.exec_module(LAUNCH)


class LocalizationReviewQueueTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory(prefix="fc-localization-queue-")
        self.root = pathlib.Path(self.temp_dir.name)
        for folder in ("config", "calculators", "calculator", "blog", "international"):
            (self.root / folder).mkdir()
        self.catalogue = {
            "version": 1,
            "total": 3,
            "defaultLocale": "en",
            "locales": [
                {"code": "en", "name": "English", "nativeName": "English", "direction": "ltr", "status": "available"},
                {"code": "fr", "name": "French", "nativeName": "Français", "direction": "ltr", "status": "available"},
                {"code": "ar", "name": "Arabic", "nativeName": "العربية", "direction": "rtl", "status": "available"},
            ],
        }
        (self.root / "config" / "language-catalogue.json").write_text(
            json.dumps(self.catalogue, ensure_ascii=False), encoding="utf-8"
        )
        (self.root / "index.html").write_text(
            "<html lang='en'><head><title>Calculators</title></head><body>Home</body></html>",
            encoding="utf-8",
        )
        (self.root / "calculator" / "finance-calculators.html").write_text(
            "<html lang='en'><head><title>Finance</title></head><body>Finance category</body></html>",
            encoding="utf-8",
        )
        # This legacy URL is consolidated to /calculator/tax.html and must not
        # create 49 false missing-localization tasks in the review queue.
        (self.root / "calculator" / "tax-calculators.html").write_text(
            "<html lang='en'><head><link rel='canonical' href='https://friendlycalculator.in/calculator/tax.html'></head><body>Legacy tax hub</body></html>",
            encoding="utf-8",
        )
        (self.root / "calculators" / "basic-calculator.html").write_text(
            "<html lang='en'><head><title>Basic Calculator</title></head><body>English calculator copy</body></html>",
            encoding="utf-8",
        )
        (self.root / "blog" / "index.html").write_text(
            "<html lang='en'><head><title>Guides</title></head><body>English guides</body></html>",
            encoding="utf-8",
        )
        (self.root / "international" / "index.html").write_text(
            "<html lang='en'><head><title>International tools</title></head><body>English tools</body></html>",
            encoding="utf-8",
        )
        (self.root / "fr" / "calculators").mkdir(parents=True)
        (self.root / "fr" / "calculators" / "basic-calculator.html").write_text(
            "<html lang='fr'><head><title>Calculatrice</title></head><body>Contenu français</body></html>",
            encoding="utf-8",
        )

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_queue_covers_homepage_hubs_trust_and_calculators(self):
        queue = MODULE.build_review_queue(str(self.root))
        self.assertEqual(queue["languageCount"], 3)
        self.assertEqual(queue["nonDefaultLocaleCount"], 2)
        self.assertEqual(queue["sourcePageCount"], 5)
        self.assertEqual(queue["sourceCalculatorCount"], 1)
        self.assertFalse(queue["publicationAllowed"])
        entries = {(item["locale"], item["sourcePath"]): item for item in queue["entries"]}
        self.assertEqual(entries[("fr", "calculators/basic-calculator.html")]["targetStatus"],
                         "existing-page-needs-review")
        self.assertEqual(entries[("ar", "calculators/basic-calculator.html")]["targetStatus"],
                         "missing-localization")
        self.assertEqual(entries[("ar", "index.html")]["pageType"], "homepage")
        self.assertEqual(entries[("fr", "calculator/finance-calculators.html")]["pageType"], "category-hub")
        self.assertEqual(entries[("ar", "blog/index.html")]["pageType"], "content-hub")
        self.assertEqual(entries[("ar", "international/index.html")]["pageType"], "international-hub")
        self.assertEqual(entries[("ar", "calculators/basic-calculator.html")]["direction"], "rtl")
        self.assertTrue(all(item["humanReviewRequired"] for item in queue["entries"]))

    def test_obsolete_tax_hub_is_not_counted_as_a_missing_locale_page(self):
        queue = MODULE.build_review_queue(str(self.root))
        self.assertNotIn("calculator/tax-calculators.html", {item["sourcePath"] for item in queue["entries"]})
        self.assertEqual(queue["missingLocalizations"], 9)

    def test_planning_does_not_create_or_modify_locale_html(self):
        source = self.root / "calculators" / "basic-calculator.html"
        source_before = source.read_bytes()
        target = self.root / "ar" / "calculators" / "basic-calculator.html"
        self.assertFalse(target.exists())
        queue = MODULE.build_review_queue(str(self.root))
        self.assertFalse(target.exists())
        self.assertEqual(source.read_bytes(), source_before)
        self.assertGreater(queue["missingLocalizations"], 0)

    def test_publishing_english_copy_into_locale_paths_is_blocked(self):
        result = MODULE.main(["--write", "--root", str(self.root)])
        self.assertEqual(result, 2)
        self.assertFalse((self.root / "ar" / "calculators" / "basic-calculator.html").exists())

    def test_catalogue_must_have_unique_codes_and_consistent_total(self):
        invalid = dict(self.catalogue)
        invalid["locales"] = self.catalogue["locales"] + [self.catalogue["locales"][1]]
        invalid["total"] = len(invalid["locales"])
        target = self.root / "config" / "invalid.json"
        target.write_text(json.dumps(invalid), encoding="utf-8")
        with self.assertRaises(ValueError):
            MODULE.build_review_queue(str(self.root), str(target))


if __name__ == "__main__":
    unittest.main()

class LocaleReleaseTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory(prefix="fc-locale-release-")
        self.root = pathlib.Path(self.temp_dir.name)
        (self.root / "config").mkdir()
        (self.root / "fr").mkdir()
        (self.root / "es").mkdir()
        catalogue = {
            "defaultLocale": "en",
            "locales": [
                {"code": "en", "name": "English"},
                {"code": "fr", "name": "French"},
                {"code": "es", "name": "Spanish"},
            ],
        }
        (self.root / "config" / "language-catalogue.json").write_text(
            json.dumps(catalogue), encoding="utf-8"
        )
        (self.root / "index.html").write_text(
            "<html lang='en'><head><title>Calculators</title></head><body>Home</body></html>",
            encoding="utf-8",
        )
        self.fr_page = self.root / "fr" / "index.html"
        self.fr_page.write_text(
            '<html lang="fr"><head><meta name="robots" content="noindex,follow" data-fc-hold="untranslated-locale"></head><body>Accueil</body></html>',
            encoding="utf-8",
        )
        self.es_page = self.root / "es" / "index.html"
        self.es_page.write_text(
            '<html lang="es"><head><meta name="robots" content="noindex,follow" data-fc-hold="untranslated-locale"></head><body>Inicio</body></html>',
            encoding="utf-8",
        )
        self.required_checks = ["visibleCopy", "calculatorBehavior"]
        self.approval = {
            "locale": "fr",
            "path": "index.html",
            "reviewer": "human-reviewer",
            "reviewedAt": "2026-12-18T12:00:00Z",
            "sourceSha256": hashlib.sha256((self.root / "index.html").read_bytes()).hexdigest(),
            "targetSha256": hashlib.sha256(self.fr_page.read_bytes()).hexdigest(),
            "checks": {"visibleCopy": True, "calculatorBehavior": True},
        }

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_release_is_scoped_to_explicit_locales_and_approved_pages(self):
        manifest = {
            "releaseLocales": ["fr"],
            "requiredChecks": self.required_checks,
            "approvals": [self.approval],
        }
        result = LAUNCH.release_held_pages(self.root, manifest)
        self.assertEqual(result["updated"], 1)
        self.assertEqual(result["byLocale"], {"fr": 1})
        self.assertNotIn('data-fc-hold="untranslated-locale"', self.fr_page.read_text(encoding="utf-8"))
        self.assertNotIn('content="noindex,follow"', self.fr_page.read_text(encoding="utf-8"))
        self.assertIn('data-fc-hold="untranslated-locale"', self.es_page.read_text(encoding="utf-8"))

    def test_empty_release_allowlist_refuses_to_change_any_page(self):
        before = self.fr_page.read_bytes()
        with self.assertRaisesRegex(ValueError, "releaseLocales is empty"):
            LAUNCH.release_held_pages(self.root, {
                "releaseLocales": [],
                "requiredChecks": self.required_checks,
                "approvals": [self.approval],
            })
        self.assertEqual(self.fr_page.read_bytes(), before)

    def test_one_unapproved_page_prevents_partial_release(self):
        second = self.root / "fr" / "calculator.html"
        second.write_text(
            '<html lang="fr"><head><meta name="robots" content="noindex,follow" data-fc-hold="untranslated-locale"></head><body>Calculatrice</body></html>',
            encoding="utf-8",
        )
        before_fr = self.fr_page.read_bytes()
        before_second = second.read_bytes()
        with self.assertRaisesRegex(ValueError, "missing page-level approval"):
            LAUNCH.release_held_pages(self.root, {
                "releaseLocales": ["fr"],
                "requiredChecks": self.required_checks,
                "approvals": [self.approval],
            })
        self.assertEqual(self.fr_page.read_bytes(), before_fr)
        self.assertEqual(second.read_bytes(), before_second)
