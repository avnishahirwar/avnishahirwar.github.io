# Calculator maintenance

- Keep shared equation runtime changes in the existing browser-safe engine and retain numerical regressions in `tests/equation-engine-regression.test.cjs`; every consuming page shares this runtime, so isolated formula tests are required before deployment.
- Treat equation compilation inventories as diagnostics, not numerical accuracy or AdSense approval certificates; domain-specific tools can intentionally bypass the generic engine.
- Keep maintenance reports under `docs` and reproducible audits under `scripts`; source evidence must survive temporary development sessions.

- Use the shared search matcher normalizer for homepage queries and preserve Unicode letters, numbers and combining marks; ASCII-only query cleanup silently removes non-Latin searches. Keep acronym and diacritic regressions.

- Keep calculator guides consistent with the existing shared runtime's actual fields and output; consolidate competing explanations instead of appending another guide, because additive content can create contradictory instructions. Run `node --test tests/bmi-calculation.test.cjs` for BMI arithmetic regressions.
- Ineligible pages must have neither automatic-ad opt-in nor a hard-coded AdSense loader; disabling only the data attribute leaves direct ad requests active. Run `node --test tests/adsense-ad-eligibility.test.cjs` after changing this guard.

- Keep repo-only working files in the folders listed in `docs/REPO-STRUCTURE.md` and add any new internal folder to `INTERNAL_PATHS` in the Pages deploy workflow; never move published pages or root crawler files, because their paths are live URLs.
