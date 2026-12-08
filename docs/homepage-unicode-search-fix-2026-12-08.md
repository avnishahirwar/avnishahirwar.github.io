# Homepage Unicode search normalization — 8 December 2026

## Change

The homepage's inline search cleanup used an ASCII-only character allowlist. That removed non-Latin letters, numerals and combining marks before calculator matching, even though the shared browser-safe `assets/calculator-search-matcher.js` already provides Unicode-aware normalization and the repository retains acronym, diacritic and Unicode regression tests.

The GitHub Pages staging repair now replaces the legacy homepage normalizer with `FriendlyCalculatorSearchMatcher.normalize(value)` in the published artifact. It fails the build if it finds the legacy homepage code without the shared matcher script, preventing a silent partial repair. This is a deploy-time transformation: repository page URLs and source page locations are unchanged.

## Verification

- Added deploy-script regression tests for normalizer replacement and the required shared matcher script.
- Existing focused regressions remain in `tests/search-matcher-acronyms.test.cjs`, `tests/search-matcher-diacritics.test.cjs`, and `tests/search-matcher-unicode.test.cjs`.
- BMI arithmetic regressions remain in `tests/bmi-calculation.test.cjs`; equation runtime regressions remain in `tests/equation-engine-regression.test.cjs`.
- The Pages deploy workflow runs the Python deploy-link test suite before staging and deploying. This report does not claim that AdSense approval, search ranking, traffic, revenue, or universal error-free operation is guaranteed.

## Scope and limitations

This fixes the ASCII-only query cleanup in homepage pages processed by the existing Pages workflow. The shared matcher remains the source of matching semantics, including short acronym matching and diacritic handling. No external connector, analytics account, payment provider, hosting configuration, token, or secret was changed; no credentials are needed for this source-level deployment.
