import re
import unittest
from html.parser import HTMLParser
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
ADMIN = ROOT / "calculator" / "admin.html"


class StructureParser(HTMLParser):
    VOID = {"meta", "link", "input", "br", "hr", "img", "source", "area", "base", "embed", "param", "track", "wbr"}

    def __init__(self):
        super().__init__()
        self.stack = []
        self.errors = []

    def handle_starttag(self, tag, attrs):
        if tag not in self.VOID:
            self.stack.append(tag)

    def handle_startendtag(self, tag, attrs):
        pass

    def handle_endtag(self, tag):
        if tag in self.VOID:
            return
        if not self.stack or self.stack[-1] != tag:
            self.errors.append(f"unexpected closing tag: {tag}")
            return
        self.stack.pop()


class AdminPanelTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source = ADMIN.read_text(encoding="utf-8")

    def test_private_route_and_no_public_schema(self):
        self.assertRegex(self.source, r'<meta\s+name="robots"\s+content="noindex,nofollow"')
        self.assertIn('name="referrer" content="no-referrer"', self.source)
        self.assertNotIn("application/ld+json", self.source)
        self.assertNotIn("google-adsense-account", self.source)

    def test_role_gate_and_no_service_role_secret(self):
        self.assertIn("user.app_metadata?.role!=='admin'", self.source)
        self.assertNotIn("service_role", self.source.lower())
        self.assertNotIn("SUPABASE_SERVICE_ROLE_KEY", self.source)

    def test_login_markup_is_balanced_and_semantic(self):
        parser = StructureParser()
        parser.feed(self.source)
        self.assertFalse(parser.errors, parser.errors)
        self.assertFalse(parser.stack, parser.stack)
        self.assertEqual(self.source.count("<h1"), self.source.count("</h1>"))
        self.assertIn('id="loginHeading"', self.source)
        self.assertIn('aria-labelledby="loginHeading"', self.source)

    def test_session_expiry_and_logout_are_present(self):
        self.assertIn("SESSION_EXPIRY_KEY", self.source)
        self.assertIn("auth/v1/logout", self.source)
        self.assertIn("sessionStorage.removeItem(SESSION_EXPIRY_KEY)", self.source)
        self.assertIn("Please sign in again", self.source)

    def test_no_raw_admin_token_in_markup_or_logs(self):
        self.assertNotRegex(self.source, r"console\.(log|debug|info)\([^\n]*access_token")
        self.assertNotIn("service_role", self.source.lower())


if __name__ == "__main__":
    unittest.main()
