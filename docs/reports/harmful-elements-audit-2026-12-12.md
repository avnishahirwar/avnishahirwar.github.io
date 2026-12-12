# Harmful and unnecessary elements audit

**Date:** 2026-12-12  
**Repository:** `avnishahirwar/avnishahirwar.github.io`  
**Scope:** static repository inspection; no Google Search Console, GA4, AdSense account, backlink, or field Core Web Vitals export was available in this run.

## Executive summary

The largest confirmed indexing risk was not a single calculator: the Pages deployment workflow rewrote every source `noindex,follow` directive to `index,follow`, reopening untranslated locale copies, thin/redirect aliases, utility endpoints, and private pages to crawlers. The cleanup removed that rewrite, held 156 browser-extension, API/schema, verification, and related utility HTML files as `noindex,follow` without deleting their live paths, removed their hreflang claims, and ran the existing AdSense eligibility guard. The guard removed 590 direct AdSense loaders and suppressed 948 automatic-ad opt-ins on ineligible pages in this run. The repository still contains a large generated catalogue: the calculator health audit reports 2,157 pages without a recognised runtime and 1,363 with incomplete trust/content signals; those pages were not mass-deleted because the audit is diagnostic and live-path preservation is required. Locale coverage remains partial, so untranslated or incomplete language copies must remain held rather than be promoted to indexable content. Sixty public calculator pages still need route-specific social metadata repair, primarily the latest religious/faith batch. These are separate repair tasks, not evidence that all 60 should be removed.

## Confirmed harmful or unnecessary elements

| Area | Evidence | Action |
|---|---:|---|
| Deploy-time robots rewrite | `deploy-pages.yml` converted `noindex,follow` to `index,follow` for every HTML file | Removed the rewrite and added regression coverage. |
| Non-search utility HTML | 156 files matched extension, API/schema, verification, SEO-meta, or widget-snippet utility patterns | Kept URLs live; added `noindex,follow`, marked them as held utility pages, and suppressed automatic ads where applicable. |
| Hreflang on held/noindex pages | Existing cleanup removed 16,503 hreflang tags from 1,918 affected HTML files, including 6,570 noindex targets and 9,933 noindex sources | Regenerated canonical and locale sitemap outputs; noindex pages no longer claim indexable language clusters. |
| AdSense on ineligible pages | Existing eligibility guard found 948 automatic-ad candidates and 590 direct loaders to remove | Applied the guard. Subsequent check found no remaining direct/automatic ad signal on held utility pages; eight private AI pages were separately set to `false`. |
| Sitemaps | Canonical sitemap regenerated to 1,180 URLs; locale sitemap pruning removed 72 unpublished URLs from 13 locale sitemap files | Retained only sitemap entries permitted by current canonical/indexing policy. |

## Inventory that was not deleted

**Duplicate or alias pages:** kept at their existing URLs because the repository rule is to preserve published paths. Existing canonical/noindex alias policy remains in place; no mass deletion was performed.

**Untranslated or thin locale pages:** kept online and held/noindexed where the current scripts identify them as untranslated or otherwise non-indexable. Current locale audit: 1,181 public indexable English/root pages versus very low partial coverage in most locales; this is a reason to improve native content before indexing, not a reason to expose machine-copy pages.

**Broken or unsupported calculators:** not deleted in this batch. The health report is a bounded static diagnostic, not proof that every flagged page is broken. Each candidate needs a route-specific browser/formula test or a safe noindex/redirect decision.

**Useful public calculators and hubs:** retained. This includes global calculators, country hubs, verified finance/religious tools, and the main English site. Country detection remains non-blocking and does not redirect visitors.

## Remaining measured risks

1. The health audit still reports 2,157 missing recognised runtimes, 165 partially unsupported runtimes, 111 fully unsupported runtimes, 213 thin/incomplete pages, and 1,363 incomplete trust/content pages. These are the next engineering queue, not a license to remove all generated pages.
2. The public metadata checker still reports 60 repair candidates, concentrated in the recent faith/religious calculator batch. Repair route-specific title, description, Open Graph, and Twitter metadata, or hold a page if its content is not sufficiently useful.
3. Locale route coverage is incomplete: the audit reports 1,181 English/root pages but only partial translated-path coverage in every listed locale. Do not add hreflang or sitemap entries for pages that are not genuinely translated and indexable.
4. The remaining ad-signal policy should be rechecked after every generated-page workflow. AdSense account-side CMP/consent configuration and actual earnings cannot be verified from this repository alone.
5. Traffic, ranking, revenue, backlink quality, and Core Web Vitals changes cannot be attributed from this static audit because corresponding exports were not provided.

## Regression commands

```bash
node --test tests/adsense-ad-eligibility.test.cjs tests/deploy-robots-policy.test.cjs \
  tests/locale-coverage-audit.test.cjs tests/sitemap-index.test.cjs \
  tests/global-locale-sitemaps.test.cjs tests/fc-country-experience.test.cjs \
  tests/global-expansion.test.cjs
node scripts/repair-public-social-metadata.cjs --check
node scripts/audit-calculator-health.cjs
node scripts/audit-locale-coverage.cjs
```
