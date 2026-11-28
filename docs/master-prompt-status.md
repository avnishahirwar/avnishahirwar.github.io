# Friendly Calculator — master prompt status (evidence-based)

Measured on the repository main branch, 2026-11-29. Only items marked "verified" were measured; nothing here is a forecast.

## A. Website audit
- HTML files scanned for metadata: 12,246 (8,797 are noindex or lack public metadata by design).
- Calculator pages in `/calculators/`: 3,982; indexable: 1,672 (the rest are `noindex,follow` thin-content holds).
- Fixed in this programme: 828 truncated titles, ~2,886 canonical-duplicate Hindi pages (now noindex), 1,872 one-way hreflang links, 154 hreflang tags on noindex pages, calculator JS errors, GST/factorial edge cases.
- Tests: 841 of 841 local tests pass; all GitHub Actions workflows green on main (formula tests, site health, SEO metadata, locale coverage, sitemap, Lighthouse, Pages deployment).

## B. Calculator expansion (honest counts)
| Master-prompt target | Verified today | Gap |
|---|---|---|
| Investment calculators ≥ 188 | Savings, Investment & Retirement directory section: 271 tools (includes new position-size, risk-reward, stop-loss, target-price, option-payoff, futures P&L, volatility, Kelly) | Meets the count; quality tiering still applies |
| Banking calculators ≥ 1,000 | Loans, EMI & Credit: 45 tools after this batch (+4 bank ratios) | ~950 short |
| Stock-market calculators ≥ 1,000 | Roughly 25 stock-specific tools | ~975 short |
| Government calculators | "Government Schemes & Eligibility": 7 tools plus tax/payroll tools | Large gap; needs per-country official sources |

Reaching 1,000 distinct banking and 1,000 distinct stock calculators without duplicates or filler is not realistic from templates. The master prompt itself forbids duplicates and AI filler, so growth has to continue in verified batches (scripts/add-quality-batch-0N.cjs).

## C. Content and research
- Pages with a formula section: about 1,570 of 1,665 indexable calculator pages measured earlier.
- Pages with a worked example: about 529.
- Pages with 1,000+ words: 21. Pages with 5,000+ words: 1. The 5,000-word target is not met and cannot be met honestly for most simple calculators; the master prompt allows flagging this editorial limitation.
- 16 flagship finance calculators have hand-written guides, worked examples and FAQ schema.

## D. SEO and AdSense
- Likely AdSense cause: mass-produced thin or duplicate calculator pages. Confirmed from the site audit; the actual AdSense rejection email has not been seen (no AdSense access in this session), so the diagnosis is a strong suspicion, not a confirmed finding.
- Done: noindex on thin pages, unique titles, sitemap of indexable pages only, breadcrumb schema, related-calculator links, privacy/about/editorial pages present.
- Not verifiable here: Search Console indexing data (no connected account).

## E–G. International, devices, redirects
- Locale folders exist for dozens of languages; only a curated set is kept indexable. Hindi canonical-duplicate pages are held at noindex until translated.
- Smart TV, wearable and native Android/iOS builds: not built. Do not describe them as available.
- Domain inventory and 301 redirects: not done; needs a list of owned domains and DNS access.

## H. Production deployment
All changes are on `main` of avnishahirwar/avnishahirwar.github.io, which serves https://friendlycalculator.in/.

## I. Status legend
Completed, tested and deployed: items in A and the 12 new calculators in this batch (after CI). Blocked by access: AdSense/Search Console/domain redirects. Pending decisions: whether to keep 5,000-word target and how to prioritise banking/stock/government batches.
