# Friendly Calculator — SEO URL Audit & Safe Mapping

**Date:** 30 November 2026  
**Scope:** Read-only audit and additive validation tooling. No production URLs, redirects, page files, DNS, or SEO calendar were changed.

## Observed URL baseline

- The English sitemap contains **1,953 URL entries** in the repository snapshot inspected for this audit.
- It contains **1,722 root calculator URLs** under `/calculators/*.html`.
- All 1,722 sampled route names conform to lowercase, hyphen-separated slugs; no malformed path, uppercase path, or query-string URL was found in that sitemap set.
- The homepage and a sampled calculator page use self-referencing canonical URLs.
- Existing `_redirects` includes a 301 alias from `/calculators/emi-calculator.html` to `/calculators/loan-emi-calculator.html`, plus existing legacy informational routes.

These counts describe the inspected `sitemap-en.xml` snapshot, not a claim that every sitemap page's canonical, title, H1, HTTP status, or Google index state has been live-verified.

## Safe URL policy

1. Keep existing established calculator routes stable unless a page-level review demonstrates a material benefit.
2. New calculator slugs use lowercase English words separated by hyphens and end in `.html` to match the current site convention.
3. Every indexable page must have one absolute, self-referencing canonical on `https://friendlycalculator.in`.
4. A changed URL requires a one-to-one 301 mapping from the exact old path to the selected new canonical path. Do not redirect unrelated pages to the homepage.
5. Redirect sources must not remain in XML sitemaps; sitemap destinations must resolve to the canonical page. Avoid chains and loops.
6. Preserve query parameters only where the page's functionality requires them; do not create crawlable parameter duplicates.
7. Keep Header/Footer, calculator logic, existing content and the SEO Content Calendar unchanged during URL hygiene work.

## Existing redirect mapping observed

| Source | Destination | Status |
|---|---|---:|
| `/calculators/emi-calculator.html` | `/calculators/loan-emi-calculator.html` | 301 |
| `/calculator/` | `/` | 301 |
| `/about.html`, `/about/` | `/calculator/about.html` | 301 |
| `/contact.html`, `/contact/` | `/calculator/contact.html` | 301 |
| `/api/` | `/calculator/api.html` | 301 |
| `/portal`, `/portal/` | `/calculator/portal.html` | 301 |

## Added validation

`scripts/audit-seo-urls.cjs` reads sitemap XML files, local root calculator HTML, canonical tags, visible title/H1 text and `_redirects`. It reports duplicate sitemap paths, non-SEO slugs, missing files/metadata, missing or multiple canonicals, canonical mismatches, sitemap-listed redirect sources, duplicate redirect sources and simple redirect chains. Canonical attribute order is not assumed. It is read-only and exits non-zero when it finds issues.

Run from the repository root:

```bash
node scripts/audit-seo-urls.cjs .
node scripts/audit-seo-urls.cjs . /tmp/friendly-calculator-url-audit.json
node --check scripts/audit-seo-urls.cjs
node --test tests/audit-seo-urls.test.cjs
```

## Regression coverage and CI

- Four Node.js regression tests cover clean routes and 301 aliases, invalid slugs and canonical mismatches, canonical attributes in either order, and empty title/H1 content.
- Added `.github/workflows/seo-url-audit.yml` to run syntax validation and the focused tests on relevant pull requests and pushes to `main`.
- Local Node.js 22 validation: syntax check passed; 4/4 tests passed. GitHub Actions exact-head `SEO URL audit regression` check also passed.

## Not yet verified / next release gates

- Run the audit on the exact current main checkout and resolve any findings before considering a URL migration.
- Check live HTTP status and redirect behavior for every sitemap URL, then reconcile against Search Console URL Inspection and backlinks.
- Do not rename, bulk-redirect, remove, or noindex any existing page without a separate reviewed mapping and explicit approval.
- Merge/deploy only after exact-head CI, review, preview verification, and production smoke tests pass.


## Full repository audit result — 30 Nov 2026

The exact PR checkout was audited in GitHub Actions using the repository's complete sitemap and local calculator files:

- 6,829 sitemap URL entries across the sitemap files; 3,408 unique URL paths.
- 3,450 sitemap entries refer to root calculator routes; these resolve to 1,722 unique root calculator files.
- 0 blocking audit issues: no malformed root calculator slugs, missing local root calculator files, missing/multiple canonical tags, canonical mismatches, missing visible titles/H1s, duplicate URLs within an individual sitemap, sitemap-listed redirect sources, duplicate redirect sources or invalid redirect rules were found.
- 1 non-blocking warning: the existing `/calculators/` → `/calculator/` → `/` redirect chain. It was not changed because this PR is read-only; a direct 301 to `/` can be reviewed separately.
- Seven regression tests pass, including cross-sitemap overlap, true in-file duplicates and warning-only legacy redirect chains.

This is repository-snapshot verification, not a live HTTP status/redirect crawl, Search Console URL Inspection, or proof of Google indexing.