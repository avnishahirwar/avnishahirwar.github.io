# AdSense page-quality remediation

## Safety rule for noindex

The source-code audit is a triage tool, not a Google quality verdict. Noindex must never be applied to every calculator page or inferred from word count alone.

1. Review each candidate URL manually in a browser.
2. Confirm that its calculation works, its formula and assumptions are accurate, the page has unique user value, and the canonical URL is correct.
3. Add only the exact approved root-English path to `docs/adsense-reviewed-noindex.txt`.
4. Run `node scripts/quality-fix.js` first. This is a dry run and makes no changes.
5. Only after the manifest has been reviewed, run `node scripts/quality-fix.js --apply-reviewed-noindex` on a dedicated branch and verify the sitemap diff.

The script never deletes or rewrites calculator copy. It only adds a robots noindex directive to exact paths in the human-reviewed manifest and removes those exact URLs from the sitemap. Localized routes and other site content are outside its scope.


## Routes temporarily excluded after manual review

These four calculator pages remain published but are temporarily noindexed and removed from the sitemap while their specific issues are corrected:

- `calculators/bacon-curing-calculator.html` — curing-salt concentration, cure type and unit safety need independent food-safety validation.
- `calculators/effectiveness-ntu-calculator.html` — the published equation set covers heat-balance relationships but omits the configuration-specific effectiveness–NTU / UA relationships implied by the page title.
- `calculators/encounter-calculator-5e.html` — the visible form exposes internal text tokens rather than a complete, clearly labelled encounter-planning interface.
- `calculators/power-analysis-calculator.html` — the page itself notes that helper-based sample-size relationships are skipped by the current implementation.
 - `calculators/long-subtraction-calculator.html` — the route currently performs the same basic subtraction operation as the separate subtraction calculator and does not show a distinct column-by-column borrowing method.

These are reversible indexing decisions, not deletions. Restore indexability only after the corresponding calculation, input labels, worked example and source checks pass.


## Legacy threshold automation safeguard

The older `adsense-quality-pass.cjs` used a word-count threshold to add or remove robots directives. It now runs in dry-run mode unless the operator explicitly supplies `--apply`. Catalogue and sitemap workflows call it with `--dry-run`, so word count alone cannot add or remove indexing directives. Existing legacy noindex flags are preserved; they are not bulk-restored by this remediation. Pages in the reviewed manifest carry a protected `data-fc-quality-review="hard-thin"` marker so later catalogue checks do not silently reindex them.

## Required checks

```sh
node --test tests/adsense-reviewed-noindex.test.cjs
node scripts/quality-fix.js
```

The audit inventory remains a separate heuristic report. AdSense approval depends on Google's review and cannot be guaranteed by a source-code score or a noindex change.
