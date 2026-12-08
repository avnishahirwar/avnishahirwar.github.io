# Internal folder organization

This repository keeps public website URLs separate from repository-only maintenance folders.

## Public website folders — never move

- `index.html`, root policy and verification pages
- `calculators/`, `calculator/`
- `hi/`, `bn/`, `ta/`, and other language folders
- `blog/`, `guides/`, `news/`, `research/`
- `assets/`, `config/`, `schema/`
- `tools/`, `free-tools/`, `india-tools/`, `international/`, `embed/`, `extension/`, `integrations/`, `api/`

Moving these folders or renaming files changes live URLs and can create 404s or duplicate SEO URLs.

## Repository-only maintenance folders

- `scripts/`: reproducible generators and audits
- `tests/`: regression and integrity tests
- `docs/`: durable maintenance documents and implementation notes
- `reports/`: dated operational reports and audit summaries
- `artifacts/`: generated catalogue and source evidence
- `seo/`: keyword and search planning inputs
- `supabase/`, `workers/`, `mcp-server/`: backend and integration code
- `.github/workflows/`: GitHub Actions automation

## Report placement rules

- Final implementation or quality decisions: `docs/`
- Reproducible source evidence or script output: `artifacts/`
- Date-by-date operational records: `reports/daily-site/`
- Standalone audit findings: `reports/`

## Deployment rule

All repository-only folders must remain excluded from the GitHub Pages artifact. Any new internal folder must be added to `INTERNAL_PATHS` in `.github/workflows/deploy-pages.yml` before use.
