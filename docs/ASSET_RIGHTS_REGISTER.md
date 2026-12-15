# Asset Rights Register — Friendly Calculator

**Status:** Initial repository inventory; rights evidence review is not yet complete.  
**Inventory date:** 15 December 2026  
**Repository:** https://github.com/avnishahirwar/avnishahirwar.github.io  
**Production site:** https://friendlycalculator.in/

## Purpose and control

The site owner has stated that they hold the required rights or licences for every image, font and data source used by Friendly Calculator. This register is the evidence checklist for documenting that claim asset by asset. A file being present in the repository, or a general software/content licence, is not by itself proof of ownership or a third-party licence.

Do not publish an asset as cleared until its creator/source, exact licence or ownership basis, permitted commercial/ad-supported use, attribution requirements, and proof location have been recorded. Keep receipts, original editable source files, contributor agreements, purchase receipts, licence snapshots and source URLs in the private project records; never put personal identity documents or account credentials in this public repository.

## Repository-level licences already documented

| Material | Current repository statement | Scope / limitation |
|---|---|---|
| Original software source code | MIT License in `/LICENSE` | Does not grant rights to editorial text, trademarks, logos, images, fonts, datasets or third-party materials. |
| Original educational articles and explanations expressly covered by the website licence | CC BY 4.0 at `/calculator/content-license.html` | Requires attribution; excludes software, brand assets, third-party images/fonts/data and material marked excluded. |
| Brand names, logos, founder photographs and illustrations | No blanket licence established by MIT or CC BY 4.0 | Record creator, ownership/assignment and source-file evidence separately. |
| Third-party images, fonts, datasets, quotations and embedded resources | Governed by their individual terms | Require an asset-specific source and licence record. |

## Automated repository inventory

The default-branch tree contains **65,299** entries, including **242** files under `assets/`, **120** image/vector assets under `assets/`, **0** local font files matching WOFF/WOFF2/TTF/OTF/EOT extensions, and **19** files under `data/` and `research/data/`.

A zero count for local font binaries does not rule out remotely loaded fonts or CSS font declarations. A source-code scan of all HTML/CSS/JS for remote font endpoints and embedded assets is still required. The site's CSS uses system font fallbacks in inspected files; this is not a full-repository proof.

## Required asset-by-asset register

| Asset group / examples | Rights status from repository inspection | Evidence required before marking cleared |
|---|---|---|
| Original SVG brand and UI artwork: `assets/friendly-calculator-logo.svg`, `assets/friendly-calculator-brand-illustration.svg`, `assets/og-friendly-calculator.svg`, `assets/blog-covers/*.svg`, `news/images/*.svg` | Creator/ownership not independently evidenced by repository files | Confirm made by site owner/team or obtain signed assignment; retain editable source and creation history. |
| Founder / profile images: `assets/founder-avnish-2026.jpg`, `assets/founder-avnish-profile.webp`, `assets/founder-avnish.jpg`, `assets/uploads/avnishblack.jpg` | Personal subject/photographer and usage rights not independently verified | Confirm photographer/creator, model consent where applicable, ownership or commercial web-use licence, and permitted crops/derivatives. |
| Hero and social images: `assets/hero-*.png`, `assets/hero-*.webp`, `assets/og-friendly-calculator.png`, `assets/blog-covers/og/*.png`, favicons and extension icons | Source/creator not individually documented in this inventory | Record whether original, generated under terms allowing commercial use, or licensed; retain tool/provider terms and original prompts/source. |
| Local font binaries | No matching WOFF/WOFF2/TTF/OTF/EOT files found in this repository tree | Re-run full source scan for external font CSS/imports; if found, record exact family, provider, licence and commercial embedding permission. |
| Public datasets and rate feeds: `data/*.json`, `research/data/*.csv` | Some rows include source names/URLs; a complete per-file licence/terms register is not yet present | For each dataset, record publisher, source URL, access date, release/version, reuse/commercial terms, attribution, transformations, and update cadence. Public availability alone is not a reuse licence. |
| External embeds and third-party scripts | Not exhaustively inventoried here | Record provider, script/asset URL, terms, privacy impact, and whether the resource is essential or optional. |

## Data-source evidence checklist

For every file in `data/` and `research/data/`, add:
1. Source publisher and exact official source URL (not just a publication title).
2. Dataset/release title, reference period, download/access date and version.
3. Licence or reuse terms, including commercial and derivative-use permissions.
4. Attribution text and any redistribution restrictions.
5. Transformation steps, units, caveats and refresh owner/date.

For bank, tax, utility, health and government data, also retain the official underlying notice/circular or source page and verify that the values are current before showing them as current rates. A citation to a government page is evidence of provenance, not automatically a licence to redistribute the underlying dataset.

## Clearance states

Use only these states in future updates:
- **Cleared — owned:** creator and chain of title documented.
- **Cleared — licensed:** exact licence/terms and commercial use documented.
- **Conditional:** attribution, link, share-alike or other obligations remain.
- **Unverified:** source or permission evidence missing.
- **Replace / remove from publication:** permission denied or incompatible with monetised use; do not remove an existing asset without a separate approved change.

## AdSense review readiness

Google requires publishers to have the necessary rights or authorisations for content they monetise. This register supports an internal audit but does not certify legal ownership by itself. Keep the public content-licence page limited to the material it actually covers, and do not imply that the MIT or CC BY licence covers third-party assets.

## Next audit actions

1. Scan every HTML, CSS, JS and JSON file for remote image/font URLs, CSS imports, embedded base64 assets and third-party scripts.
2. Generate a machine-readable asset manifest with one row per distinct image/font/data source, deduplicated across locale copies.
3. Attach exact evidence references for each asset; flag unverified assets for owner review.
4. Validate all data citations against official sources and record the reuse terms separately.
5. Re-run the register after each new asset/data-source addition.
