import importlib.util
import json
import os
import pathlib
import subprocess
import sys
import tempfile
import unittest

SCRIPT_PATH = pathlib.Path(__file__).resolve().parents[1] / "scripts" / "launch-top-calculators-all-locales.py"
SPEC = importlib.util.spec_from_file_location("localization_review_queue", SCRIPT_PATH)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class LocalizationReviewQueueTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory(prefix="fc-localization-queue-")
        self.root = pathlib.Path(self.temp_dir.name)
        (self.root / "config").mkdir()
        (self.root / "calculators").mkdir()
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
        (self.root / "calculators" / "basic-calculator.html").write_text(
            "<html lang='en'><head><title>Basic Calculator</title></head><body>English calculator copy</body></html>",
            encoding="utf-8",
        )
        (self.root / "fr" / "calculators").mkdir(parents=True)
        (self.root / "fr" / "calculators" / "basic-calculator.html").write_text(
            "<html lang='fr'><head><title>Calculatrice</title></head><body>Contenu français</body></html>",
            encoding="utf-8",
        )

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_queue_marks_existing_pages_for_review_and_missing_pages_for_localization(self):
        queue = MODULE.build_review_queue(str(self.root))
        self.assertEqual(queue["languageCount"], 3)
        self.assertEqual(queue["nonDefaultLocaleCount"], 2)
        self.assertEqual(queue["sourceCalculatorCount"], 1)
        self.assertFalse(queue["publicationAllowed"])
        entries = {(item["locale"], item["targetPath"]): item for item in queue["entries"]}
        french = entries[("fr", "fr/calculators/basic-calculator.html")]
        arabic = entries[("ar", "ar/calculators/basic-calculator.html")]
        self.assertEqual(french["targetStatus"], "existing-page-needs-review")
        self.assertEqual(arabic["targetStatus"], "missing-localization")
        self.assertEqual(arabic["direction"], "rtl")
        self.assertTrue(all(item["humanReviewRequired"] for item in queue["entries"]))

    def test_planning_does_not_create_or_modify_locale_html(self):
        source = self.root / "calculators" / "basic-calculator.html"
        source_before = source.read_bytes()
        target = self.root / "ar" / "calculators" / "basic-calculator.html"
        self.assertFalse(target.exists())
        queue = MODULE.build_review_queue(str(self.root))
        self.assertFalse(target.exists())
        self.assertEqual(source.read_bytes(), source_before)
        self.assertEqual(queue["missingLocalizations"], 1)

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
