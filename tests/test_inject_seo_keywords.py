import importlib.util
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("inject_seo_keywords", ROOT / "scripts" / "inject-seo-keywords.py")
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(MODULE)


class SeoKeywordMetadataTest(unittest.TestCase):
    def test_indexable_calculator_gets_specific_keywords(self):
        source = '''<!doctype html><html><head><title>EMI Calculator – Loan EMI</title>
        <meta name="description" content="Free EMI calculator for loan amount and interest.">
        <link rel="canonical" href="https://friendlycalculator.in/calculators/loan-emi-calculator.html"></head>
        <body><main><h1>EMI Calculator (Loan EMI)</h1></main></body></html>'''
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "calculators" / "loan-emi-calculator.html"
            path.parent.mkdir()
            path.write_text(source, encoding="utf-8")
            MODULE.process(Path(tmp), False)
            result = path.read_text(encoding="utf-8")
        self.assertIn('name="keywords"', result)
        self.assertIn("loan EMI calculator", result)

    def test_noindex_redirect_is_not_opened_or_tagged(self):
        source = '''<html><head><title>Old calculator</title>
        <meta name="robots" content="noindex,follow"><meta http-equiv="refresh" content="0;url=/new.html">
        <link rel="canonical" href="https://friendlycalculator.in/calculators/new.html"></head>
        <body><main><h1>Old calculator</h1></main></body></html>'''
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "old-calculator.html"
            path.write_text(source, encoding="utf-8")
            MODULE.process(Path(tmp), False)
            result = path.read_text(encoding="utf-8")
        self.assertNotIn('name="keywords"', result)


if __name__ == "__main__":
    unittest.main()
