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

`scripts/audit-seo-urls.cjs` reads sitemap XML files, local root calculator HTML, canonical tags, titles, H1s and `_redirects`. It reports duplicate sitemap paths, non-SEO slugs, missing files/metadata, canonical mismatches, sitemap-listed redirect sources, duplicate redirect sources and simple redirect chains. It is read-only and exits non-zero when it finds issues.

Run from the repository root:

```bash
node scripts/audit-seo-urls.cjs .
node scripts/audit-seo-urls.cjs . /tmp/friendly-calculator-url-audit.json
node --test tests/audit-seo-urls.test.cjs
```

## Not yet verified / next release gates

- Run the audit on the exact current main checkout and resolve any findings before considering a URL migration.
- Check live HTTP status and redirect behavior for every sitemap URL, then reconcile against Search Console URL Inspection and backlinks.
- Do not rename, bulk-redirect, remove, or noindex any existing page without a separate reviewed mapping and explicit approval.
- Merge/deploy only after exact-head CI, review, preview verification, and production smoke tests pass.
