# Calculator maintenance

- Keep shared equation runtime changes in the existing browser-safe engine and retain numerical regressions in `tests/equation-engine-regression.test.cjs`; every consuming page shares this runtime, so isolated formula tests are required before deployment.
- Treat equation compilation inventories as diagnostics, not numerical accuracy or AdSense approval certificates; domain-specific tools can intentionally bypass the generic engine.
- Keep maintenance reports under `docs` and reproducible audits under `scripts`; source evidence must survive temporary development sessions.

- Use the shared search matcher normalizer for homepage queries and preserve Unicode letters, numbers and combining marks; ASCII-only query cleanup silently removes non-Latin searches. Keep acronym and diacritic regressions.
