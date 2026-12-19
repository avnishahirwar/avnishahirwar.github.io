import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
PRIVACY = ROOT / "calculator" / "privacy.html"


class PrivacyPolicyConsistencyTest(unittest.TestCase):
    def test_cmp_status_is_not_contradictory(self):
        source = PRIVACY.read_text(encoding="utf-8")
        self.assertIn("Last updated: 19 December 2026", source)
        self.assertIn("that message is published in the AdSense account", source)
        self.assertNotIn("that message has not yet been published", source)

    def test_required_google_ad_disclosures_remain_present(self):
        source = PRIVACY.read_text(encoding="utf-8")
        for phrase in (
            "Google, as a third-party vendor, uses cookies",
            "Google Ads Settings",
            "aboutads.info",
            "EEA",
            "United Kingdom",
            "Switzerland",
        ):
            self.assertIn(phrase, source)


if __name__ == "__main__":
    unittest.main()
