# AdSense page-quality audit

Run locally:

    node --test tests/adsense-page-quality-audit.test.cjs
    node scripts/adsense-page-quality-audit.cjs

The audit has two distinct scopes:

1. **H1 and first-introduction uniqueness:** scans every HTML route matching a calculator page in the repository, including translated folders. Pages are grouped by locale before duplicate checks, so an English heading is not incorrectly compared with its Hindi translation. Refresh-redirect aliases and directory index files are excluded because they are not calculator content pages. The report records missing H1s, missing first introductions, exact duplicate H1 clusters and exact duplicate first-introduction clusters, with per-page results in JSON. Safety-restricted calculator routes are excluded from content detail review.
2. **English root page-quality triage:** continues to score English routes under /calculators/ using page-specific visible text after subtracting repeated paragraphs, formula explanation, worked example, FAQ, assumptions and limitations, authoritative-source references, readable input labels, working calculator markup, title and description, one meaningful H1, heading hierarchy, canonical URL, existing noindex/redirect state and duplicate metadata.

The 250-page shortlist is selected only from English pages that pass the source-level eligibility gate. The gate excludes existing noindex pages, refresh redirects, non-self canonicals, duplicate title/description/canonical values, stale year-specific primary pages, missing title/description/H1, generic template copy and raw placeholder labels. Rate-sensitive pages also need an update marker and an authoritative source signal. The ranking is a triage heuristic, not a Google score, guarantee of AdSense approval or substitute for formula/runtime verification. If fewer than 200 pages pass, the report records the smaller true count rather than padding the shortlist.

The report separates:
- Candidate shortlist for page-by-page manual validation.
- Suggested noindex review candidates with multiple thin-template quality signals.
- Manual-review pages that do not yet meet the hard-thin criteria.
- Pages already noindex or redirect-only.
- Topic routes excluded from the public content report.
- All-locale H1/intro uniqueness findings, including exact duplicate clusters and page-level flags.

The noindex recommendation list is advisory until reviewed. Applying it must preserve every HTML file and public route; only the robots directive and related generated catalogue/sitemap surfaces may change. Translated pages must be reviewed within their own locale and their canonical URLs and reciprocal hreflang clusters must be checked before changing indexability.

The audit does not change or delete HTML, robots directives, XML sitemaps, routes, Header/Footer, the SEO Content Calendar, production hosting or AdSense account settings. It does not verify calculation correctness, live browser behaviour, Search Console metrics or publisher account status.
