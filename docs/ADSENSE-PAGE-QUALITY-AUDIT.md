# AdSense page-quality remediation

## Safety rule for noindex

The source-code audit is a triage tool, not a Google quality verdict. Noindex must never be applied to every calculator page or inferred from word count alone.

1. Review each candidate URL manually in a browser.
2. Confirm that its calculation works, its formula and assumptions are accurate, the page has unique user value, and the canonical URL is correct.
3. Add only the exact approved root-English path to `docs/adsense-reviewed-noindex.txt`.
4. Run `node scripts/quality-fix.js` first. This is a dry run and makes no changes.
5. Only after the manifest has been reviewed, run `node scripts/quality-fix.js --apply-reviewed-noindex` on a dedicated branch and verify the sitemap diff.

The script never deletes or rewrites calculator copy. It only adds a robots noindex directive to exact paths in the human-reviewed manifest and removes those exact URLs from the sitemap. Localized routes and other site content are outside its scope.

## Required checks

```sh
node --test tests/adsense-reviewed-noindex.test.cjs
node scripts/quality-fix.js
```

The audit inventory remains a separate heuristic report. AdSense approval depends on Google's review and cannot be guaranteed by a source-code score or a noindex change.
