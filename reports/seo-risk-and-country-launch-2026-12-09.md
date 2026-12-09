# SEO risk audit and country launch plan — 9 December 2026

## What currently creates the largest ranking risk

The repository contains 61,826 HTML files. A local scan found 59,623 files containing `noindex`. This is not automatically wrong because the site deliberately keeps thin, duplicate and review-only pages out of search, but it means the visible catalogue is much smaller than the raw file count. The deployment workflow also removes calculator folders for many locale codes, so a locale URL can exist in the repository and still return 404 after publication. The public language promise must match the deployed artifact.

The same scan found 979 HTML files without exactly one canonical tag and 2,440 repeated canonical URL values across the repository. These include verification files, embeds, generated pages and older templates, so the number is an audit signal rather than a direct count of bad indexed pages. It is a priority because inconsistent canonical signals can split crawl and ranking signals.

The shared `assets/site-shell.js` is approximately 203 KB before transfer compression. Other shared bundles are also large. Loading the full shell or generic calculator bundles on pages that only need a small calculator increases parse and interaction cost, especially on mobile connections. The safer fix is route-level loading and measured removal of unused code, not adding another framework.

The previous workflow history also shows stale CI assertions around directory counts, mobile-shell strings, brand-image counts, RD title suffixes, language switching and country hubs. These failures should be fixed or retired according to the current source of truth. They should not be hidden by weakening the deployment gate.

## Religious and donation tools added in this release

The release adds a hub and five indexable calculators: Zakat, Sadaqah and charity giving, charity donation goals, faith giving and tithe planning, and missed fasting days with an optional per-day provision estimate. Each page states that it is a mathematical planning estimate, not a religious ruling, does not process donations and does not select a beneficiary.

The Zakat page uses entered eligible assets, entered deductible liabilities, an entered Nisab threshold and an entered rate. It does not hard-code a universal Nisab value. Islamic Relief describes the common 2.5% monetary-wealth model, the Nisab threshold and the lunar-year condition, while also explaining that asset and liability treatment needs attention. [1]

The donation pages are deliberately generic. Religious giving percentages differ by tradition and denomination, so the user enters the percentage. Donation tax benefits are not inferred from a religious donation amount. Country-specific rules require separate pages and official sources. For example, the IRS explains that US charitable deductions depend on qualified organizations, itemisation, records and percentage limits. [2] India's 80G rules likewise require a separate, current India-specific model and documentation source.

## Country launch status

A country landing page is not the same as a country launch. A useful indexable country page needs local language, currency, tax or regulatory assumptions, country-specific examples, authoritative sources, internal links and a maintained review date. Publishing one English duplicate for every country would increase thin-content and duplicate-content risk rather than create genuine international coverage.

The repository currently has country or regional hubs for a limited set of markets, including Australia, Bangladesh, Brazil, Canada, Germany, Indonesia, Mexico, Saudi Arabia, Singapore, Spain, the United Arab Emirates, the United Kingdom and the United States. The requested list contains more than 150 country names and includes Libya twice. A safe rollout should use staged country clusters: first India, the US, UK, Indonesia, Brazil, Mexico, Nigeria, Japan, Germany, Bangladesh, Turkey, France, Italy, South Africa, South Korea, Spain, Argentina, Colombia, Canada, Malaysia, Poland, Saudi Arabia, Australia, Nepal and the UAE; then add a country only when its local source and language content are ready.

Until those pages are authored and reviewed, the site should keep a single global country directory that links only to live country hubs. Planned countries should not be placed in the sitemap, hreflang map or indexable navigation as if their tools were already published.

## References

[1]: https://islamic-relief.org/zakat-calculator/ "Islamic Relief Zakat Calculator and Nisab guidance"
[2]: https://www.irs.gov/charities-non-profits/charitable-organizations/charitable-contribution-deductions "IRS charitable contribution deductions"
[3]: https://www.incometax.gov.in/iec/foportal/sites/default/files/2025-12/FAQs_80G_Section_mentioned_(final)_to_upload.pdf "Income Tax Department Section 80G FAQs"
[4]: https://www.zakat.org/resource-center/zakat-calculator "Zakat Foundation of America calculator"
