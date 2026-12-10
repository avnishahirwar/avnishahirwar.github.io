# AllCalculator workbook gap audit

**Source reviewed:** `AllCalculator.xlsx` supplied by the site owner on 10 December 2026.

## Result

The workbook contains 288 non-empty catalog rows. After normalising repeated entries across the source websites and removing labels that describe bundles rather than standalone tools, it contains 242 unique calculator concepts. The English site already contains 4,104 files under `calculators/`, so creating one new page per workbook row would create duplicate or cannibalising routes.

Two clear standalone gaps were implemented with local, deterministic calculations:

- [Crypto DCA Calculator](https://friendlycalculator.in/calculators/crypto-dca-calculator.html): initial amount, recurring contribution, number of purchases and an assumed start/end price path.
- [Crypto Tax Calculator India](https://friendlycalculator.in/calculators/crypto-tax-india-calculator.html): illustrative VDA gain, 30% assumption and entered TDS credit. The page clearly says this is not an official tax assessment and must be checked against current rules.

Both pages have unique canonical URLs, title and description metadata, JSON-LD WebApplication/Breadcrumb markup, formula/method sections, worked-use guidance, limitations, FAQs, source links and browser-side validation. They are linked from the Finance and Tax category hubs and use the existing shared runtime.

## Already covered or intentionally consolidated

The workbook labels for EMI, SIP, FD, RD, PPF, EPF, NPS, GST, income tax, HRA, gratuity, CAGR, compound interest, ROI, mortgage, auto loan, statistics, probability, calculus primitives, construction estimates, conversions, health, date/time and common algebra are already represented by existing pages or by more specific canonical pages. Bundle labels such as “EMI, SIP, FD & RD Calculator” are not separate calculator concepts and will not receive duplicate pages.

## Not added as fake standalone pages

The workbook also lists capabilities that are applications or suites rather than one formula page:

- 3D Graphing Calculator
- CAS Calculator for symbolic derivatives and integrals
- Geometry construction/transformation application

Friendly Calculator already has a graphing calculator and a 2D/3D geometry category. A full CAS or interactive 3D graphing product requires a dedicated client-side engine, accessibility design, security review and substantial testing; a thin placeholder would reduce quality and could create an AdSense/SEO problem. These are recorded as capability projects, not falsely marked as complete.

## Quality rule

No page is added solely because a competitor has a similar label. A new route must have a distinct search intent, a working calculation, transparent assumptions, a formula, an example, limitations, internal links and regression coverage. Existing aliases remain consolidated or noindex according to the repository's duplicate-route policy.
