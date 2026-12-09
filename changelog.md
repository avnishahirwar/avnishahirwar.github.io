# Friendly Calculator — fix bundle (9 Dec 2026)

| # | Fix | Evidence (measured before) | After |
|---|-----|---------------------------|-------|
| 1 | Corrupt prefix removed from `scripts/update-bank-rates.py` | line 1 was `successfully downloaded text file (SHA: b4c04b09…)` → `SyntaxError: invalid syntax`, whole pytest run red | file parses (`AST: OK`); `Ran 22 tests … OK` |
| 2 | `robots.txt` rebuilt | 772 lines, **88** `User-agent` blocks, 352 duplicate `Disallow` lines | **10 lines, 1 block**, 4 unique Disallow, 2 Sitemap lines |
| 3 | `sitemap-en.xml` duplicate removed from index | `sitemap-en.xml` had same 981 URLs as `sitemap.xml` | `sitemap-index.xml` 54 → **53** children, XML valid |
| 4 | 30 duplicate `<title>` groups fixed | e.g. `mortgage refinance calculator` on **4** pages | 54 pages given unique titles, **0** groups left (2 alias stubs skipped deliberately) |

Not done in this bundle (needs your decision): analytics coverage on 4,082 pages,
AdSense ad units, CMP, 1 MB directory page split.
