# Friendly Calculator AdSense-readiness audit

**Audit date:** 17 December 2026
**Public origin checked:** `https://friendlycalculator.in`
**Repository:** `avnishahirwar/avnishahirwar.github.io`
**Scope:** a focused production-safety and publisher-quality pass, not an approval prediction.

## What was verified

- The live homepage, robots file and sitemap returned HTTP 200.
- A missing production route returned HTTP 404 with `noindex,follow` and a page-not-found heading.
- Representative EMI, GST and BMI pages returned HTTP 200 with a route-specific title, description, canonical URL and one visible H1.
- The repository's AdSense eligibility, equation-engine and BMI regression tests passed: 22 tests, 0 failures.
- The repository already contains `ads.txt`, a consent-loader path, privacy/cookie/terms/contact pages, a founder/about page, and a crawler-readable sitemap structure.

## Changes in this release

1. Automatic ads are now explicitly skipped by the shared domain gate on additional trust and utility routes: About, Advertising, Content Licence, Affiliate Disclosure, DMCA, Privacy Policy, and related policy/contact surfaces. These pages are useful for transparency and navigation, but are not the right surfaces for monetisation.
2. The legacy root `privacy.html` fallback now carries `noindex,follow`, accurately describes its destination, and keeps the canonical URL pointed at `/calculator/privacy.html`. This reduces duplicate privacy-page signals on hosts that serve the fallback HTML instead of honouring a redirect rule.
3. Completed the repository's pending route-specific social metadata repair for the pricing page and Advanced Math Calculator. The public SEO metadata check now reports 0 pages needing repair.

## Important limitations

AdSense approval is decided by Google and cannot be guaranteed by code changes. Approval also depends on the AdSense account, consent message publication and testing, site history, traffic quality, content originality, regional requirements, and Google's review. No traffic or revenue target is guaranteed.

The catalogue is very large, so a complete human review of every calculator, translation, medical tool, tax rule and external source is not represented by this audit. Pages with current tax, regulatory, health or financial assumptions still need source/date review and should not be described as official advice.

## Next evidence-backed work

Prioritise a sampled human review of the highest-traffic calculator families, especially health, tax, credit and international rate pages; then measure Core Web Vitals and Search Console coverage for the actual production URLs. Do not expand programmatic pages or add ads to thin/utility pages until that review is complete.

## Validation in this release

- `node --test tests/adsense-ad-eligibility.test.cjs tests/equation-engine-regression.test.cjs tests/bmi-calculation.test.cjs tests/public-seo-quality.test.cjs tests/duplicate-consolidation.test.cjs` — 35 passed, 0 failed.
- `node scripts/repair-public-social-metadata.cjs --check` — 0 pages need repair.
- `node --check assets/adsense-domain-gate.js` and `git diff --check` — passed.
