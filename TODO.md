# Delivery TODO

- [x] Add millionaire/billionaire wealth-planning calculator and wealth hub.
- [x] Add real-estate property investment calculator and real-estate hub.
- [x] Add homepage graphic/visual feature cards.
- [x] Shorten the Open Assistant greeting to “What do you want to calculate?” and Hindi equivalent.
- [x] Add Advertising to the shared footer and create an advertising contact landing page.
- [x] Add Top 10 reasons content and link it from the homepage.
- [x] Add a transparent daily visitor counter for the current browser/device.
- [x] Add new URLs to the English sitemap files.
- [x] Fix homepage "Salary Hike Calculator" link and inline calculator URL to point to the salary-hike-calculator page.
- [x] Add a "Browse calculators by category" block (Physics, Chemistry, Biology, Science, Economics, Money, Finance, Math, Tax hubs) to the site-directory generator so a bot rebuild no longer drops hub links.
- [x] Remove stray English text from the descriptions of 8 translated pages (ja, ko, ur, zh) so description, Open Graph and Twitter text match.
- [x] Update language/country/currency tests to the all-pages-indexable policy.
- [x] Arabic calculator metadata parity: corrected 26 pages in `ar/calculators/` so the localized meta description matches Open Graph and Twitter text; added a Site Health regression test that scans the full Arabic calculator directory.
- [x] Full-suite test triage (2026-12-07): 177 test files, 1211 tests — 981 pass, 229 fail. Triage complete; no site bug found, failures are stale expectations/infra drift:
  - ~92 `site-integrity.test.cjs`: shell/nav assertions drifted (More menu categories, Settings order, AdSense gate counts) vs current site-shell.js — tests need updating to the current approved shell, not the shell reverted.
  - ~15 `language-routing.test.cjs` + 4 `global-fx-hreflang.test.cjs` + 7 `international-loan-currency.test.cjs`: hreflang/currency clusters written before the 50-locale rollout; actual pages now correctly list all 50 languages (+x-default, 51 links) and are live-verified — tests expect the old smaller cluster sets.
  - ~14 directory-reproducibility tests (chemistry/science/biology/economics/money): regenerators evolved since snapshots; `build-site-directory.cjs` output is current and live.
  - ~22 `adsense-domain-gate` + `external-outbound-utm` + analytics-gate tests: gate refactored (curated adsense-curate.js); assertions still expect the retired inline gate.
  - ~7 `hpc-ai-infrastructure` + 13 assorted (blog-image-seo, mobile-schema, country hubs): content drift after new pages/sitemaps; each needs a one-line expectation refresh.
  - 1 `international-seo.test.cjs`: SIGKILL (OOM) when it shells out to hreflang scripts over 57k files — infra limit, not a site bug; run it solo with NODE_OPTIONS=--max-old-space-size=6144.
  - The public pages themselves were separately verified live (HTTP 200 + 51 hreflang links + locale-sticky nav on all 50 locales, 2026-12-07).
- [ ] Human review of translations and final live CDN/cache propagation remains outside this static code change.
- [x] Add an astrology chart element-balance calculator (page, asset and sitemap entries live; updated 2026-12-05).

- [x] Add unique 300+ word guide content (formula, worked example, usage, FAQs) to all 57 calculator pages linked from the English homepage (50 on 2026-12-05, 7 more on 2026-12-05) — verified by word-count script.
- [x] Fix missing <title> brand suffix on friendship-calculator and scientific-calculator (2026-12-05).
- [x] Add Share/Print buttons to all 57 homepage-linked calculator pages via assets/share-print.js (self-contained styling + print CSS; 2026-12-07).
- [x] Hindi (hi) unique guide content (formula, example, usage, FAQs) on the 12 priority-keyword calculators + Share/Print buttons on those hi pages (2026-12-07).
