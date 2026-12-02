# Friendly Calculator — 50-Language Localization SEO Audit

**Audit date:** 2 December 2026  
**Primary property:** https://friendlycalculator.in/  
**Repository:** GitHub Pages main website

## Executive Summary

**The 50-language catalogue is configured, but the website is not yet fully translated or route-complete.** The audit found 936 public, indexable English/root HTML pages and 12,856 total HTML files, including noindex or alias files. Across the 49 non-English locales, only 20–69 public locale pages currently exist per locale, producing route coverage between 2.1% and 5.2%; Hindi is highest at 5.2%, while Marathi and Telugu are lowest at 2.1%. This means the language selector and catalogue should not be interpreted as proof that every webpage is translated. The current architecture correctly excludes many incomplete pages from indexing, but the locale sitemap generator currently sees additive locale files rather than a complete one-to-one translation set. The main SEO risk is thin or partially translated localized inventory: publishing copied English pages as translated pages would weaken relevance, trust and user experience. The immediate fix is to create a translation acceptance gate covering visible text, metadata, structured data, calculator labels, FAQs, hreflang, canonical URLs and formula safety; then publish locale batches only after review. GSC, GA4, backlink, keyword, Core Web Vitals and country/device data were not provided, so traffic and ranking conclusions cannot be measured from this audit alone.

## Organic Traffic Trend

No six-month GSC, GA4 or Similarweb organic-traffic export was provided. Growth, decline, country contribution, device split and algorithm-update impact therefore cannot be established from available evidence. The repository audit measures page inventory and technical locale signals, not traffic.

## Page Type Analysis

The current indexable inventory contains 936 English/root HTML pages. Locale pages are a small subset of that inventory, so the current international SEO footprint is primarily English/root rather than genuinely multilingual. The high-priority page types for translation are the homepage, category hubs, calculator landing pages, guides and policy/trust pages; translating only locale homepages does not provide equivalent search coverage.

## Branded vs Non-Branded Search Terms

No Search Console query export was provided. The branded versus non-branded mix cannot be calculated without query clicks/impressions or a keyword dataset. Do not infer that the presence of 50 language folders represents non-branded demand.

## Keyword Portfolio

No keyword export was provided. Keyword breadth, concentration, ranking distribution and locale-specific search demand remain unmeasured. Before enabling large-scale indexation, collect GSC queries and landing pages by country and language so translation priorities follow observed demand rather than folder count.

## SEO Content Analysis

The route audit identifies a large translation gap. It does not certify visible-copy quality: a matching HTML path may still contain English, mixed-language strings, untranslated metadata, or jurisdiction-specific assumptions. Existing tests cover selected Hindi and Spanish calculator pages, but not every locale and not every route.

| Locale | Existing public pages | English pages | Route coverage | Missing paths | Missing English hreflang |
|---|---:|---:|---:|---:|---:|
| hi | 69 | 936 | 5.2% | 887 | 13 |
| es | 34 | 936 | 3.4% | 904 | 0 |
| fr | 35 | 936 | 3.4% | 904 | 1 |
| de | 33 | 936 | 3.5% | 903 | 7 |
| ru | 35 | 936 | 3.7% | 901 | 9 |
| ja | 34 | 936 | 3.6% | 902 | 9 |
| pt | 33 | 936 | 3.3% | 905 | 0 |
| zh | 27 | 936 | 2.9% | 909 | 7 |
| ar | 26 | 936 | 2.7% | 911 | 0 |
| bn | 26 | 936 | 2.7% | 911 | 0 |
| id | 26 | 936 | 2.7% | 911 | 0 |
| mr | 20 | 936 | 2.1% | 916 | 0 |
| te | 20 | 936 | 2.1% | 916 | 0 |
| ta | 22 | 936 | 2.4% | 914 | 0 |
| ur | 29 | 936 | 3.0% | 908 | 8 |
| pcm | 28 | 936 | 3.0% | 908 | 8 |
| arz | 28 | 936 | 3.0% | 908 | 8 |
| vi | 27 | 936 | 2.9% | 909 | 7 |
| tr | 27 | 936 | 2.9% | 909 | 7 |
| ko | 27 | 936 | 2.9% | 909 | 7 |
| it | 27 | 936 | 2.9% | 909 | 7 |
| gu | 27 | 936 | 2.9% | 909 | 7 |
| kn | 27 | 936 | 2.9% | 909 | 7 |
| am, sw, ha, pa, fil, yue, wuu, fa, yo, bho, nl, pl, ml, or, ne, si, uz, ps, so, he, my, ro, sd | 28 each | 936 | 3.0% each | 908 each | 8 each |
| jv | 28 | 936 | 3.0% | 908 | 8 |
| uk | 27 | 936 | 2.9% | 909 | 8 |

The remaining locale-specific market folders (`ae`, `au`, `ca`, `in`, `us`) are regional English pages and should not be counted as translated language coverage.

## Site Architecture

**The locale architecture is structurally clear but materially incomplete for international SEO.** Language-prefixed folders and locale sitemaps provide a usable hierarchy, but 887–916 equivalent paths are missing in each audited language, so internal-link equity and crawl discovery cannot flow to a complete localized catalogue. The audit found 10,397 noindex files and 109 canonical aliases; this protects against duplicate or incomplete inventory but also confirms that the site contains many non-publishable variants. Each published locale route needs a matching English path, correct canonical, reciprocal hreflang, locale-appropriate `lang`/direction, shared site shell and translated metadata before indexation.

## Backlink Analysis

No backlink export was provided, so profile strength, referring-domain quality, anchor text, target-page distribution and link velocity cannot be assessed. There is no evidence in this audit to classify the profile as active, high-quality or spammy, and no conclusion should be drawn about authority reaching localized commercial pages.

## Technical SEO

The strongest technical safeguard is the existing distinction between public indexable pages, noindex files and canonical aliases. The main blockers are incomplete locale route coverage and inconsistent locale signals: the audit reports missing English hreflang on multiple localized pages, plus a small number of missing `lang` and site-shell signals in Hindi. The translation workflow currently creates review-only drafts and deliberately does not publish them, which is appropriate for quality control. A production translation pipeline must also translate metadata attributes, Open Graph/Twitter fields, visible labels, FAQ content and relevant structured data; translating only HTML text nodes is insufficient.

## Core Web Vitals and Page Experience

No Lighthouse, CrUX or PageSpeed export was provided. Core Web Vitals, mobile performance, interaction latency and layout stability cannot be scored from the repository audit. Run field or lab performance checks on representative root pages and the largest localized calculator templates before expanding all 49 language inventories.

## Final Prioritization

1. **Do not mark the site fully translated yet.** The measured route coverage is 2.1%–5.2%, not 100%.
2. **Define and enforce a locale publication gate** for visible copy, metadata, JSON-LD, FAQ parity, calculator labels, formulas, canonical, hreflang, `lang`, direction and site-shell presence.
3. **Translate and review a complete high-value batch per locale**—homepage, category hubs, trust/policy pages and priority calculators—before expanding to the remaining 936-page inventory.
4. **Repair the measured technical gaps** in Hindi and other pages with missing reciprocal English hreflang; preserve noindex on incomplete drafts.
5. **Collect GSC/GA4, keyword, backlink and Core Web Vitals exports** so future SEO decisions are based on traffic, demand and experience evidence.
6. **Regenerate locale sitemaps only for reviewed, indexable pages** and submit them through Search Console after the corresponding pages are live.

## References and Evidence

The measurements in this report come from `scripts/audit-locale-coverage.cjs` and the repository files under `config/`, locale directories, `scripts/` and `tests/`. The audit was run on 2 December 2026 and reported 936 public indexable English/root pages, 12,856 total HTML files, 10,397 excluded noindex files and 109 excluded canonical aliases. It is a technical inventory audit, not a claim of Google rankings or Google News/Discover eligibility.
