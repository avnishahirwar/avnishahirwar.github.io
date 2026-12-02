# Required SEO fields audit

This is a read-only static source check for every public, indexable HTML page in the repository. It never rewrites metadata or page content.

## Checks

- One non-empty page title; duplicate titles are reported.
- Exactly one non-empty meta description; duplicate descriptions are reported.
- Exactly one canonical URL on the primary HTTPS host. Canonical-to-other-URL cases are flagged for review, not silently rewritten.
- Exactly one non-empty H1.
- Explicit HTML language.
- JSON-LD exists and parses as JSON. Schema type and factual correctness require page-specific review.
- Open Graph title, description, URL and image.
- Twitter card, title, description and image.
- Declared hreflang targets must resolve to another public indexable HTML page in the source inventory; reciprocal links are checked.

## Run locally

    python3 scripts/audit-required-seo-fields.py --root . --output seo-audit-report.json

## Limitations

This is not a production crawl. It does not verify live HTTP status, redirects, rendered JavaScript, canonical response headers, image fetchability, Core Web Vitals, Google indexing, Schema.org semantic validity, translation quality, or whether a schema type is appropriate for a page. Those require separate live and editorial checks. The workflow uploads a report and does not auto-edit or auto-publish metadata.

A missing hreflang is not automatically an error for a genuinely standalone page; hreflang is checked when a page declares an alternate cluster. Pages intentionally marked noindex are excluded from the public indexable-page gate.
