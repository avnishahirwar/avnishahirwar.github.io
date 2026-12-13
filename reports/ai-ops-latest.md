# Friendly Calculator AI site-operations audit

Generated: 2026-12-13T01:25:10.286Z

This report is produced by a deterministic read-only check. It detects repository issues and queues actions; it does not publish content, send marketing messages or claim traffic results.

## Inventory

- HTML files scanned: 61947
- Workflow files scanned: 43
- Pages without a non-empty title: 52
- Pages without a meta description: 94
- Pages without a text H1: 118
- Findings: 4

## Prioritized queue

### HIGH — 52 HTML pages have no non-empty title
- Code: `html-title-gaps`
- Status: open
- Evidence: `am/google09d3278d6d57b1a4.html`, `ar/google09d3278d6d57b1a4.html`, `arz/google09d3278d6d57b1a4.html`, `bho/google09d3278d6d57b1a4.html`, `bn/google09d3278d6d57b1a4.html`, `calculator/history-calculators.html`, `de/google09d3278d6d57b1a4.html`, `embed/promotional-widget-snippet.html`, `es/google09d3278d6d57b1a4.html`, `fa/google09d3278d6d57b1a4.html`, `fil/google09d3278d6d57b1a4.html`, `fr/google09d3278d6d57b1a4.html`, `google09d3278d6d57b1a4.html`, `gu/google09d3278d6d57b1a4.html`, `ha/google09d3278d6d57b1a4.html`, `he/google09d3278d6d57b1a4.html`, `hi/google09d3278d6d57b1a4.html`, `id/google09d3278d6d57b1a4.html`, `it/google09d3278d6d57b1a4.html`, `ja/google09d3278d6d57b1a4.html`
- Action: Repair templates or page metadata in small batches; do not mass-generate duplicate titles.

### MEDIUM — 94 HTML pages have no meta description
- Code: `description-gaps`
- Status: open
- Evidence: `about.html`, `am/google09d3278d6d57b1a4.html`, `ar/google09d3278d6d57b1a4.html`, `arz/google09d3278d6d57b1a4.html`, `bho/google09d3278d6d57b1a4.html`, `bn/google09d3278d6d57b1a4.html`, `business/partnerships.html`, `calculators/coffee-cold-brew-ratio-calculator.html`, `calculators/cost-per-thousand-impressions-calculator.html`, `calculators/dana-giving-calculator.html`, `calculators/dasvandh-calculator.html`, `calculators/debt-to-income.html`, `calculators/dog-food-portion.html`, `calculators/early-loan-payoff.html`, `calculators/emi-calculator.html`, `calculators/exercise-calorie-burn.html`, `calculators/freelance-hourly-rate.html`, `calculators/frequency-converter.html`, `calculators/gear-ratio-speed.html`, `calculators/glucose-average-estimated.html`
- Action: Review high-priority pages first and write intent-matched descriptions.

### MEDIUM — 118 HTML pages have no text H1
- Code: `h1-gaps`
- Status: open
- Evidence: `about.html`, `admin/index.html`, `am/google09d3278d6d57b1a4.html`, `api/index.html`, `ar/google09d3278d6d57b1a4.html`, `arz/google09d3278d6d57b1a4.html`, `avnish-ai/admin.html`, `bho/google09d3278d6d57b1a4.html`, `bn/google09d3278d6d57b1a4.html`, `business/partnerships.html`, `calculator/admin.html`, `calculator/dashboard.html`, `calculator/index.html`, `calculators/coffee-cold-brew-ratio-calculator.html`, `calculators/cost-per-thousand-impressions-calculator.html`, `calculators/dana-giving-calculator.html`, `calculators/dasvandh-calculator.html`, `calculators/debt-to-income.html`, `calculators/dog-food-portion.html`, `calculators/early-loan-payoff.html`
- Action: Add a clear page heading where the page is intended to be indexable; noindex utility/alias pages when appropriate.

### OBSERVATION — Working tree contains uncommitted changes
- Code: `working-tree`
- Status: review
- Evidence: `git status --short`
- Action: Review and commit only the intended files; do not let generated reports obscure source changes.

## Safety boundaries

- No LLM call was made by this audit.
- No page, marketing message, ad setting or external account was changed.
- Traffic, rankings, revenue and sales require authorized analytics or Search Console data; they are not inferred from repository files.
