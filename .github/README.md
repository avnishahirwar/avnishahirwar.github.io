# GitHub automation folder

This directory contains repository automation for Friendly Calculator.

- `workflows/` holds GitHub Actions workflow definitions.
- Workflows must remain directly under `workflows/`; GitHub Actions does not reliably discover workflows placed in nested folders.
- Deployment and public-site repair are defined in `workflows/deploy-pages.yml`.
- Repository configuration and maintenance instructions are kept outside public page folders.

## Workflow groups

- Deployment: `deploy-pages.yml`
- Site generation and sitemap: `generate-sitemaps.yml`, `generate-site-directory.yml`, `generate-favicon.yml`, `generate-og-image.yml`, `merge-search-index.yml`
- Audits and QA: `calculator-tests.yml`, `free-ci.yml`, `site-health.yml`, `lighthouse.yml`, `cross-browser.yml`, `seo-url-audit.yml`, `locale-coverage.yml`, `public-seo-quality.yml`
- AdSense and content quality: `adsense-page-quality-audit.yml`, `priority-calculator-content.yml`, `hold-untranslated-locale-pages.yml`
- Daily content/data refresh: `daily.yml`, `bank-rates-daily.yml`, `news-metadata-daily.yml`, `news-sitemap.yml`, `official-news-updates.yml`
- Publishing integrations: `firebase-hosting-merge.yml`, `firebase-hosting-preview.yml`, `firebase-cleanup.yml`, `browser-extension-build.yml`, `browser-extension-release.yml`
- MCP and plugin integration: `mcp-smoke-test.yml`, `gemini-mcp-bridge-tests.yml`, `publish-mcp-registry.yml`, `anonymous-mcp-auth-tests.yml`, `antigravity-plugin-validation.yml`

Workflow names are retained exactly; this document organizes and explains them without moving or deleting automation.
