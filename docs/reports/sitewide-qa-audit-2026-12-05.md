# Friendly Calculator sitewide QA report — 2026-12-05

## Verified in this run

- Repository was synchronized to `origin/main` before the QA changes.
- Reciprocal hreflang cleanup scanned 57,287 HTML files. It removed 2,131 links from 1,289 files: 48 missing targets, 1,103 noindex targets and 980 non-reciprocal targets. A final dry-run reported **0 changed files and 0 removals**.
- Sitemap generation completed with 1,924 canonical English URLs and 956 language clusters. The additive locale generator produced 51 locale sitemap files.
- Search index rebuild completed at 4,065 entries, with 0 missing pages and no duplicate URL increase.
- SEO URL audit: 49,482 sitemap URL entries, 47,553 unique sitemap paths, 724 unique root calculator paths, 0 issues and 0 warnings (before the final rebase regeneration; the sitemap was regenerated again afterward).
- The focused regression suite passed **28/28** tests, including metadata, finance calculator links, mobile schema, header reservation, locale sitemaps and hreflang reciprocity.
- Chromium responsive smoke passed across desktop/tablet/mobile viewports, settings interaction, simple-interest interaction, compound-interest formula, income-tax boundary, mortgage zero-rate boundary and worldwide mortgage schedule checks. No horizontal overflow or uncaught page errors were reported.
- Search-index consistency: 4,065 entries, 0 duplicate URLs and 0 missing files.

## Accessibility and device limitation

Keyboard-oriented browser checks found focusable navigation/settings controls and the mobile smoke suite passed. Physical iPhone/iPad hardware was not available in this environment, so iOS hardware, VoiceOver and Safari-specific behavior still require a real-device pass.

## Remaining quality work

The broad static quality scan intentionally reports language-equivalent duplicate titles/H1s and capped accessibility/calculator-content findings for follow-up rather than mass-editing thousands of localized pages. Formula checks were validated for the priority interactive calculators in the Chromium smoke suite. Localized income-tax pages that do not have a reviewed translated model must remain disabled or be reviewed before being treated as equivalent language versions.
