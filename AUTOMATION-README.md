# Friendly Calculator Automation

Free GitHub Actions workflow for https://friendlycalculator.in/

Runs daily at 05:00 IST and auto-generates:
- `sitemap.xml` (up to 800 pages)
- `rss.xml` (latest 30 pages feed)
- `report.md` (crawl errors, missing titles/descriptions, health score)

Everything runs on GitHub's free tier for public repositories.

## One-time setup
1. Settings > Actions > General > Workflow permissions > allow "Read and write".
2. Done. Check the Actions tab daily for the report commit.
