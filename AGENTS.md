# Calculator maintenance

- Keep shared equation runtime changes in the existing browser-safe engine and retain numerical regressions in `tests/equation-engine-regression.test.cjs`; every consuming page shares this runtime, so isolated formula tests are required before deployment.
- Treat equation compilation inventories as diagnostics, not numerical accuracy or AdSense approval certificates; domain-specific tools can intentionally bypass the generic engine.
- Keep maintenance reports under `docs` and reproducible audits under `scripts`; source evidence must survive temporary development sessions.
