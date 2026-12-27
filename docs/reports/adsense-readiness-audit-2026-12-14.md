# AdSense readiness audit — 14 December 2026

## Executive finding

The screenshots show **Needs attention** and **We found some policy violations**, but they do not show the specific violation label. Therefore this audit does not claim that Google applied a particular policy category. The repository evidence does show a high-risk configuration for review: 61,948 tracked HTML files, only 1,488 with explicit index directives, 59,297 pages carrying noindex in the broader inventory, 1,187 pages with a direct AdSense loader, and 57 pages explicitly opting into automatic ads before this change. The catalogue also contains many locale and review-draft pages that are intentionally noindex. The risk is not simply the number of calculators; it is the combination of a very large generated surface, multiple page classes, direct publisher code, broad automatic-ad opt-ins and inconsistent consent wording. Google’s current policies require easy navigation, no deceptive ad implementation and no ads that can be mistaken for navigation or controls. [1] [2] This batch disables all 57 explicit automatic-ad opt-ins, hardens the shared gate for noindex/fallback/thin-review pages, and makes CMP wording consistent. Approval is not guaranteed; the exact policy label must still be read in AdSense after deployment.

## Verified repository evidence

- Tracked HTML files: **61,948**. This excludes the `node_modules` noise that inflated the first rough scan.
- Pages with an explicit index directive and no noindex: **1,488**.
- Pages with direct AdSense publisher-loader code before this batch: **1,187**.
- Indexable pages with direct loader code before this batch: **1,037**.
- Pages with `data-fc-enable-auto-ads="true"` before this batch: **57**.
- Indexable pages with fewer than 200 rough visible words: **0** in the tracked scan.
- Indexable pages between 200 and 399 rough visible words: **8**. These require manual review, but the count alone is not proof of a policy violation.
- A large noindex surface exists because untranslated/fallback locale pages and review/utility pages are deliberately held out of the index. They should not receive advertising.

The word counts are an engineering screening signal, not a Google quality score. They do not prove that a page is original, useful, accurate or policy-compliant.

## Changes made in this batch

1. Removed explicit automatic-ad opt-in from all 57 pages. This includes About, Terms, Methodology, category pages and workout pages. The direct publisher loader is not the same as an ad unit; no `<ins class="adsbygoogle">` units were found by the inventory, so this change specifically prevents broad automatic placement while the site is under review.
2. Hardened `assets/adsense-domain-gate.js` so fallback locale pages and pages marked `data-quality-pass="thin"` fail closed even if a future template accidentally adds an automatic-ad flag. Existing noindex and minimum-content checks remain active.
3. Corrected the CMP wording in `calculator/privacy.html` so it no longer says the European regulations message has been activated while the main privacy statement says publication is not yet verified. Google’s consent requirements are documented in [3]. The site now makes no claim that a live certified CMP is already active.
4. The earlier Friendship Calculator batch is also present locally with a transparent five-factor self-check rather than a name hash; it must be tested and deployed separately with this batch if the owner wants both changes released together.
5. A follow-up static eligibility pass removed the two remaining hard-coded AdSense loaders from under-400-word pages. The tracked inventory now has 1,185 direct loaders, with zero direct loaders on an under-400-word page.

## What the screenshots prove — and do not prove

The screenshots prove that ownership was verified and the site is in **Needs attention** with Google reporting policy violations. They do **not** show whether the reason is low-value content, site behavior/navigation, ads placement, consent, replicated content, invalid traffic or another account-specific category. A screenshot without the expanded violation label cannot support a definitive root-cause claim.

## References

[1]: https://support.google.com/adsense/answer/48182?hl=en "AdSense Program policies"
[2]: https://support.google.com/adsense/answer/1346295?hl=en "Ad placement policies"
[3]: https://support.google.com/adsense/answer/13554116?hl=en "Google consent management requirements"

## Required account-side verification after deployment

Open the site’s AdSense policy details and expand **We found some policy violations**. Record the exact policy title and affected URL/category before requesting another review. Also verify the live consent message from representative EEA, UK and Switzerland visits. Do not tick “I confirm that I have fixed the issues” until the account label, live HTML, ad behavior and consent flow have all been checked.

This audit cannot guarantee approval, traffic, ranking or revenue. It can only reduce observable implementation risks and document what was actually verified.
