# Existing-site maintenance — 7 December 2026

## This batch

Maintains the existing friendlycalculator.in site and repository; no replacement app, new repository, hosting migration or earning service was introduced.

- Correctly recognize finite scientific-notation constants in formula validation. Previously these were incorrectly rejected as undeclared variables. Three previously partial configurations now compile all their equations; this does not certify their domain assumptions.
- Preserve small nonzero computed values instead of silently converting all magnitudes below 1e-12 to zero.
- Resolve dependency chains longer than five passes while bounding work by the equation count.
- Correct the arccotangent principal branch to (0, pi), including pi/2 at zero.
- Reject impossible calendar dates and preserve years below 100.
- Reject non-finite scientific constants and non-expression scripts/property access instead of inventing missing lookup functions.
- 13 new numerical/validation regression tests passed. Together with existing priority-content, five-subject and subject-reference tests, 27 tests passed.
- Before deployment, the Pag-IBIG repayment-period page was tested at 1280px and 390px with only the shared runtime response replaced by this batch: 100,000 principal, 10% annual rate and a calculated 12-month payment returned a 1-year repayment period. No horizontal overflow was observed. This pre-deployment check is not evidence that the change is already live.

## Fresh audit evidence

The archive at the start of this batch contained 4,082 English root calculator pages. The existing AdSense quality audit found 144 candidate pages, 496 manual-review pages, and 3,438 already noindex pages. These categories and heuristic scores are not Google's approval decisions. Localized pages were outside that audit's scope. No indexing policy was changed by this batch.

Before the runtime correction, 1,842 root equation configurations included 119 wholly unsupported and 177 partially unsupported configurations. Afterward, the raw inventory contained 119 wholly unsupported and 174 partially unsupported configurations. See the accompanying reproducible inventory for dedicated-runtime exclusions. Neither count means that every other calculator is mathematically accurate or browser-verified.

## Remaining work and honest estimates

- Review unsupported lookup-based calculators individually; do not guess tax, medical, military-score or financial tables. Initial triage: 1–2 working days; complete repairs depend on authoritative data and can take multiple weeks.
- Review the 496 English manual-review candidates for original explanation, sources, worked examples and real browser behavior. At 15–30 minutes per page, approximately 124–248 hours, before expert review where needed.
- Reconcile the earlier 20-page content roadmap against the newly changed repository. Earlier counts are superseded; existing improvements are not automatically this batch's work.
- Assess translated pages separately and require fluent review before calling them reviewed. Translation volume and completion time have not yet been measured.
- Measure loading performance on representative homepage/calculator/translation routes and real-user data; one local test cannot establish global speed or Core Web Vitals. Initial representative assessment: 2–4 hours.
- Inspect current SEO and Search Console evidence, rate-sensitive sources, broken links and sitemap coverage; no rank or traffic guarantees. Initial audit: 4–8 hours, followed by page-dependent repairs.
- The accessible connection list confirmed GitHub and Search Console; Notion was available but unlinked. Vercel, Netlify, Cloudflare, external database, Ahrefs, Semrush, Analytics, AdSense and Razorpay account connections or revenue were not verified. Do not mark these operating solely from page scripts or the owner's statement. Connect only services required by a concrete remaining task, with least privilege and no credentials in source.
- AdSense approval and search ranking are Google's decisions. A zero-error website, permanent first position, automatic earnings or millions of visits per minute cannot be promised.

## Reproduce

```sh
node --test --test-concurrency=2 tests/equation-engine-regression.test.cjs tests/priority-calculator-content.test.cjs tests/subject-reference-quality-batch.test.cjs tests/five-subject-learning-guides.test.cjs
node scripts/audit-equation-runtime.cjs /tmp/equation-runtime-inventory.json
node scripts/adsense-page-quality-audit.cjs
```

## Publication verification

After committing through the existing repository, check the GitHub Pages workflow and fetch the live shared asset. Then repeat the real browser loan calculation without replacing any network responses. Record the observed commit and deployment result; do not describe an uncompleted deployment as live.
