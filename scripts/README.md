# Scripts folder

This directory contains reproducible generators, repairs, audits, translations, and integrations.

- Public page files are treated as source assets; scripts must not move or rename public URLs.
- Add numerical regressions under `tests/` for formula or runtime changes.
- Put durable maintenance decisions under `docs/`.
- Put recurring output under `reports/` or generated evidence under `artifacts/`.
- Keep deploy staging scripts safe to run on `_site/` rather than directly editing source pages unless explicitly required.
