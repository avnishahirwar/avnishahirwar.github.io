# Friendly Calculator SEO execution — 2 December 2026

## Implemented on the repair branch

- Added missing Open Graph, Twitter and canonical metadata through the existing additive repair script across 500 HTML files. The follow-up idempotency check reported zero pages still needing this repair.
- Added page-specific WebPage / CollectionPage JSON-LD to the reviewed directory, policy, extension and book pages.
- Corrected malformed JSON-LD on the Option Greeks and Partner Outreach pages; the Extension Privacy Notice now has WebPage JSON-LD.
- Added unambiguous reciprocal hreflang links using the repository's existing Node repair script. Its regression test passed with zero remaining unambiguous additions.
- Added 10 published calculator routes to the pending search-index additions: AI inference cost, API rate limit, CIDR subnet, CPU performance, IPv4 address, latency-bandwidth product, neural-network parameters, robot battery runtime, robot gear ratio, uptime/SLA.
- Kept the noindex Trigonometry and Study calculators discoverable in a clearly labelled supplemental directory section without changing their noindex directives or adding them to the XML sitemap.
- AI-Powered Friendly Calculator MCP directory listing is proposed in PR #1138.

## Latest completed source audit

Audit run: https://github.com/avnishahirwar/avnishahirwar.github.io/actions/runs/46899743089

- 2,473 public indexable HTML pages audited.
- 10,384 noindex or excluded pages.
- 3,095 findings: 2,086 errors and 1,009 warnings.
- Field findings: hreflang missing targets 1,805; title uniqueness 274; hreflang reciprocity 67; description uniqueness 212; H1 review 359; title review 179; canonical review 165; meta description review 32; Twitter duplicate metadata 2.
- No schema findings remained in this audit run.

This is a static repository-source audit, not a live production crawl. It does not establish Google indexing, rankings, live HTTP response behavior, image fetchability, translation quality, semantic Schema.org correctness, or field Core Web Vitals.

## Open pull requests and deployment status

- PR #1138 — AI-Powered integrations listing: https://github.com/avnishahirwar/avnishahirwar.github.io/pull/1138
- PR #1139 — 500-page metadata and follow-up SEO repairs: https://github.com/avnishahirwar/avnishahirwar.github.io/pull/1139
- Both PRs remain open and unmerged. Production has not been changed by these PRs.

## Approval-dependent remediation

The remaining 1,805 hreflang findings include alternate links whose destinations are absent from the public indexable page inventory (often unpublished or noindex locale routes). Correcting them requires removing unsupported hreflang tags or publishing the corresponding localized pages. No such removals have been made.

The duplicate title and description findings include existing English titles/descriptions reused on Hindi and other locale pages, as well as duplicate calculator titles. Correcting them requires replacing existing metadata with page-specific localized or differentiated copy. No such replacements have been made.

Before making those removals or replacements, obtain explicit owner approval. Keep noindex pages out of the sitemap until their content meets the site's quality threshold.