# Worked-example content batch — 14 December 2026

## What changed

This batch added 28 new `Worked example` sections to canonical English calculator pages. Each inserted example was captured from the page's own browser runtime using its default inputs. The section records the input values and the displayed result, then tells readers to replace the defaults with their own values.

The insertion is idempotent and marked with `data-worked-example-batch="2026-12-14"`. No translated page, noindex page, redirect page, policy page or utility page was modified by this batch.

## Selection and verification

The initial inventory found 303 indexable English calculator pages without a detectable worked-example section. A bounded target list of 240 shortest eligible pages was created. Browser capture was attempted against all 240 pages.

- 66 pages returned a usable browser result.
- 174 pages were deferred because they had no visible input set, no usable result, or an invalid/default state.
- 41 captured records passed the output-cleaning filter.
- 28 pages received a new section because the remaining records already had an equivalent worked-example marker or did not have a safe insertion target.

The deferred pages are intentionally not filled with generic prose. They need page-specific input defaults, formula review, or a dedicated capture adapter before publication.

## Quality gates

The batch checks confirm that new sections contain visible headings, are free from localhost URLs, iframe/embed artifacts and invalid default-result text, and are not exact duplicates within this batch. `git diff --check` passes.

The existing AdSense eligibility and Friendship Calculator tests pass. The broader calculator formula suite has one pre-existing locale/hreflang expectation failure for the priority Hindi cluster; it is unrelated to the worked-example changes and remains separately tracked.

## Related inventory finding

The English repository already contains 53 non-daily blog HTML pages. New articles should therefore be planned against uncovered search intent and overlapping tax, SIP/FD, GST and home-loan URLs rather than adding near-duplicate pages. Category inventory also already contains many hub pages; deep guides should expand existing hubs or use a documented canonical URL, not create competing duplicates.

## Next safe batch

For the 174 deferred pages, add formula-aware adapters for the calculator families with missing defaults, capture again, and publish only records whose result is finite, readable and consistent with the page's formula note. Keep noindex and fallback-locale pages outside the AdSense content expansion batch.
