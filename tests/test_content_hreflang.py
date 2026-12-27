import re
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

ORIGIN = "https://friendlycalculator.in"
LINK_RE = re.compile(r"<link\b[^>]*>", re.I)
ATTR_RE = re.compile(r"""([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))""")


def attrs_of(tag):
    result = {}
    for match in ATTR_RE.finditer(tag):
        value = match.group(2) if match.group(2) is not None else match.group(3) if match.group(3) is not None else match.group(4)
        result.setdefault(match.group(1).lower(), (value or "").strip())
    return result


def alternates(html):
    pairs = []
    for tag in LINK_RE.findall(html):
        attrs = attrs_of(tag)
        rels = attrs.get("rel", "").lower().split()
        if "alternate" in rels and attrs.get("hreflang"):
            pairs.append((attrs["hreflang"].lower(), attrs["href"]))
    return pairs


def page(lang, canonical, *, noindex=False, dir_value=None, alternates_markup="", extra_head="", same_line_after_canonical=False):
    robots = '<meta name="robots" content="noindex,follow">' if noindex else '<meta name="robots" content="index,follow">'
    direction = f' dir="{dir_value}"' if dir_value else ""
    canonical_tag = f'<link rel="canonical" href="{canonical}">'
    if same_line_after_canonical:
        trailing = extra_head or '<meta property="og:type" content="website">'
        head_body = '<meta charset="utf-8">' + robots + canonical_tag + trailing
    else:
        head_body = f'<meta charset="utf-8">{robots}{canonical_tag}\n{alternates_markup}{extra_head}'
    return f'<html lang="{lang}"{direction}><head>{head_body}</head><body>content</body></html>'


def link(code, url):
    return f'<link rel="alternate" hreflang="{code}" href="{url}">\n'


class ContentHreflangTest(unittest.TestCase):
    def setUp(self):
        self.root = Path(tempfile.mkdtemp(prefix="fc-content-hreflang-"))
        self.script = Path(__file__).parents[1] / "scripts/deploy-content-hreflang.py"

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    def write(self, rel, html):
        path = self.root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(html, encoding="utf-8")

    def run_script(self, *args):
        return subprocess.run(
            ["python3", str(self.script), str(self.root), *args],
            text=True, capture_output=True, check=True,
        )

    def build_fixture(self):
        # Multi-language article: the Hindi page carries a stale en-in code.
        self.write("blog/story.html", page("en", ORIGIN + "/blog/story.html", same_line_after_canonical=True))
        self.write("hi/blog/story.html", page(
            "hi", ORIGIN + "/hi/blog/story.html",
            alternates_markup=link("en-in", ORIGIN + "/blog/story.html") + link("hi", ORIGIN + "/hi/blog/story.html"),
        ))
        self.write("ur/blog/story.html", page(
            "ur", ORIGIN + "/ur/blog/story.html",
            alternates_markup=link("en", ORIGIN + "/blog/story.html"),
        ))
        self.write("zh/blog/story.html", page(
            "zh", ORIGIN + "/zh/blog/story.html",
            alternates_markup=link("zh-Hans", ORIGIN + "/zh/blog/story.html"),
        ))

        # Pretty canonical on an English index page with lang="en-IN".
        self.write("news/index.html", page("en-IN", ORIGIN + "/news/", alternates_markup=link("x-default", ORIGIN + "/news/")))
        self.write("hi/news/index.html", page(
            "hi", ORIGIN + "/hi/news/index.html",
            alternates_markup=link("x-default", ORIGIN + "/news/") + link("en-in", ORIGIN + "/news/"),
        ))

        # Legacy non-canonical English alias resolves to the real English page.
        self.write("about.html", page("en", ORIGIN + "/calculator/about.html", noindex=True))
        self.write("calculator/about.html", page(
            "en", ORIGIN + "/calculator/about.html",
            alternates_markup=link("en", ORIGIN + "/calculator/about.html") + link("x-default", ORIGIN + "/calculator/about.html"),
        ))
        self.write("hi/about.html", page(
            "hi", ORIGIN + "/hi/about.html",
            alternates_markup=link("hi", ORIGIN + "/hi/about.html"),
            same_line_after_canonical=True,
        ))

        # Wrong x-default slug must be removed rather than promoted into a cluster.
        self.write("blog/2026-12-02-morning.html", page("en", ORIGIN + "/blog/2026-12-02-morning.html"))
        self.write("hi/blog/2026-12-02-afternoon.html", page(
            "hi", ORIGIN + "/hi/blog/2026-12-02-afternoon.html",
            alternates_markup=link("hi", ORIGIN + "/hi/blog/2026-12-02-afternoon.html")
            + link("x-default", ORIGIN + "/blog/2026-12-02-morning.html"),
        ))

        # English side carried only x-default; the translation existed.
        self.write("blog/2026-12-07-morning.html", page("en", ORIGIN + "/blog/2026-12-07-morning.html", alternates_markup=link("x-default", ORIGIN + "/blog/2026-12-07-morning.html")))
        self.write("hi/blog/2026-12-07-morning.html", page(
            "hi", ORIGIN + "/hi/blog/2026-12-07-morning.html",
            alternates_markup=link("x-default", ORIGIN + "/blog/2026-12-07-morning.html")
            + link("hi", ORIGIN + "/hi/blog/2026-12-07-morning.html"),
        ))

        # Noindex localized page keeps stale alternates unless they are removed.
        self.write("hi/calculator/hidden.html", page(
            "hi", ORIGIN + "/hi/calculator/hidden.html", noindex=True,
            alternates_markup=link("en", ORIGIN + "/calculator/hidden.html"),
        ))

        # Same English source reached from two Hindi paths: the path mirror wins.
        self.write("partners/index.html", page(
            "en", ORIGIN + "/partners/",
            alternates_markup=link("en", ORIGIN + "/partners/") + link("x-default", ORIGIN + "/partners/")
            + link("hi", ORIGIN + "/hi/partners/index.html"),
        ))
        self.write("hi/partners/index.html", page(
            "hi", ORIGIN + "/hi/partners/index.html",
            alternates_markup=link("x-default", ORIGIN + "/partners/") + link("en", ORIGIN + "/partners/"),
        ))
        self.write("business/partnerships.html", page("en", ORIGIN + "/partners/", noindex=True))
        self.write("hi/business/partnerships.html", page(
            "hi", ORIGIN + "/hi/business/partnerships.html",
            alternates_markup=link("hi", ORIGIN + "/hi/business/partnerships.html"),
        ))

        # Localized page whose English target does not exist: stale claim removed.
        self.write("hi/orphan.html", page(
            "hi", ORIGIN + "/hi/orphan.html",
            alternates_markup=link("hi", ORIGIN + "/hi/orphan.html") + link("en", ORIGIN + "/orphan.html"),
        ))

        # Incomplete alternates with the block at the end of the head.
        self.write("affiliate-disclosure.html", page("en", ORIGIN + "/affiliate-disclosure.html"))
        self.write("hi/affiliate-disclosure.html", page(
            "hi", ORIGIN + "/hi/affiliate-disclosure.html",
            alternates_markup=link("hi", ORIGIN + "/hi/affiliate-disclosure.html"),
        ))

        # Homepage and localized calculator slugs belong to the other passes.
        self.write("index.html", page("en", ORIGIN + "/"))
        self.write("hi/index.html", page("hi", ORIGIN + "/hi/index.html", alternates_markup=link("en-in", ORIGIN + "/")))
        self.write("calculators/demo.html", page("en", ORIGIN + "/calculators/demo.html"))
        self.write("hi/calculators/demo.html", page("hi", ORIGIN + "/hi/calculators/demo.html", alternates_markup=link("en-in", ORIGIN + "/calculators/demo.html")))

    def test_clusters_are_reciprocal_and_language_codes_follow_content(self):
        self.build_fixture()
        result = self.run_script()
        self.assertIn("content hreflang:", result.stdout)

        story = ["blog/story.html", "hi/blog/story.html", "ur/blog/story.html", "zh/blog/story.html"]
        expected = {
            "en": ORIGIN + "/blog/story.html",
            "hi": ORIGIN + "/hi/blog/story.html",
            "ur": ORIGIN + "/ur/blog/story.html",
            "zh-hans": ORIGIN + "/zh/blog/story.html",
            "x-default": ORIGIN + "/blog/story.html",
        }
        for rel in story:
            html = (self.root / rel).read_text(encoding="utf-8")
            pairs = dict(alternates(html))
            self.assertEqual(set(pairs), set(expected), rel)
            for code, href in expected.items():
                self.assertEqual(pairs[code], href, f"{rel} {code}")
        self.assertNotIn("hreflang=\"en-in\"", (self.root / "hi/blog/story.html").read_text(encoding="utf-8"))
        self.assertIn('<html lang="ur" dir="rtl">', (self.root / "ur/blog/story.html").read_text(encoding="utf-8"))

        news = dict(alternates((self.root / "hi/news/index.html").read_text(encoding="utf-8")))
        self.assertEqual(news, {"en-in": ORIGIN + "/news/", "hi": ORIGIN + "/hi/news/index.html", "x-default": ORIGIN + "/news/"})
        self.assertEqual(dict(alternates((self.root / "news/index.html").read_text(encoding="utf-8"))), news)

        about = dict(alternates((self.root / "hi/about.html").read_text(encoding="utf-8")))
        self.assertEqual(about, {"en": ORIGIN + "/calculator/about.html", "hi": ORIGIN + "/hi/about.html", "x-default": ORIGIN + "/calculator/about.html"})
        english_about = dict(alternates((self.root / "calculator/about.html").read_text(encoding="utf-8")))
        self.assertEqual(english_about, about)
        self.assertNotIn("hreflang=", (self.root / "about.html").read_text(encoding="utf-8"))

        afternoon = (self.root / "hi/blog/2026-12-02-afternoon.html").read_text(encoding="utf-8")
        self.assertNotIn("hreflang=", afternoon)
        morning = dict(alternates((self.root / "blog/2026-12-07-morning.html").read_text(encoding="utf-8")))
        self.assertEqual(morning, {"en": ORIGIN + "/blog/2026-12-07-morning.html", "hi": ORIGIN + "/hi/blog/2026-12-07-morning.html", "x-default": ORIGIN + "/blog/2026-12-07-morning.html"})

        hidden = (self.root / "hi/calculator/hidden.html").read_text(encoding="utf-8")
        self.assertNotIn("hreflang=", hidden)
        orphan = (self.root / "hi/orphan.html").read_text(encoding="utf-8")
        self.assertNotIn("hreflang=", orphan)

        partners = dict(alternates((self.root / "partners/index.html").read_text(encoding="utf-8")))
        self.assertEqual(partners, {"en": ORIGIN + "/partners/", "hi": ORIGIN + "/hi/partners/index.html", "x-default": ORIGIN + "/partners/"})
        self.assertEqual(dict(alternates((self.root / "hi/partners/index.html").read_text(encoding="utf-8"))), partners)
        legacy = (self.root / "hi/business/partnerships.html").read_text(encoding="utf-8")
        self.assertEqual(alternates(legacy), [("hi", ORIGIN + "/hi/business/partnerships.html")])

        disclosure = dict(alternates((self.root / "hi/affiliate-disclosure.html").read_text(encoding="utf-8")))
        self.assertEqual(disclosure, {"en": ORIGIN + "/affiliate-disclosure.html", "hi": ORIGIN + "/hi/affiliate-disclosure.html", "x-default": ORIGIN + "/affiliate-disclosure.html"})

        homepage = (self.root / "hi/index.html").read_text(encoding="utf-8")
        self.assertIn('hreflang="en-in"', homepage)
        calculator = (self.root / "hi/calculators/demo.html").read_text(encoding="utf-8")
        self.assertIn('hreflang="en-in"', calculator)

    def test_second_run_rewrites_nothing_and_dry_run_keeps_files(self):
        self.build_fixture()
        before = {p: p.read_bytes() for p in self.root.rglob("*.html")}
        dry = self.run_script("--dry-run")
        self.assertIn("pages rewritten", dry.stdout)
        self.assertEqual(before, {p: p.read_bytes() for p in self.root.rglob("*.html")})

        self.run_script()
        after_first = {p: p.read_bytes() for p in self.root.rglob("*.html")}
        second = self.run_script()
        self.assertIn("0 pages rewritten, 0 stripped", second.stdout)
        self.assertEqual(after_first, {p: p.read_bytes() for p in self.root.rglob("*.html")})


if __name__ == "__main__":
    unittest.main()
