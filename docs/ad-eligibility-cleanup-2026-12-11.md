# Advertising eligibility and consent wording cleanup

Review date: 11 December 2026 (UTC).

## Verified defects

- The existing `adsense-domain-gate.js` prevents automatic ads on noindex, thin, redirect-only and non-production pages, but older templates also include a hard-coded `adsbygoogle.js` script. That direct request bypasses the data-attribute safeguard.
- Repository search and fresh raw-file reads identified 497 HTML pages that both are noindex and contain the direct loader. This includes 20 primary pages (root or `calculators/`); the rest are existing localized duplicates. No translated wording was generated or changed.
- The Cookie Policy said European visitors are shown a certified consent message, while the Privacy Policy still said account-side publication and regional testing were incomplete. Those statements were inconsistent.

## Source changes

- Extend `scripts/adsense-ad-eligibility-pass.cjs` with `applyAdEligibility`: ineligible pages lose both automatic-ad opt-in and hard-coded AdSense loaders; eligible pages remain unchanged.
- Add regression coverage for direct-loader removal, retention on substantive indexable pages, and idempotence. All 5 tests in `tests/adsense-ad-eligibility.test.cjs` pass.
- Remove only the direct AdSense script from the 497 verified noindex HTML pages. Keep the AdSense account meta tag and consent loader; neither is an advertisement by itself.
- Align the Cookie Policy with the Privacy Policy: the Google Privacy & messaging loader is installed, but completed EEA/UK/Switzerland publication and regional interaction testing are not claimed without evidence.

## Live checks already completed

- On a 390 px mobile viewport, News shows a visible Partnerships link. Selecting it opens `https://friendlycalculator.in/business/partnerships.html`, displays the Partner Outreach Pack heading, and produces no HTTP failures.
- A European-timezone browser test loaded the Funding Choices script and established denied advertising and analytics defaults. The test environment's IP location is not evidence of an EEA/UK/Swiss visit; it did not prove the regional European message, acceptance, refusal or later preference-change journeys.

## Production verification completed

- `calculators/mpg-calculator.html` and `hi/calculators/time-calculator.html` both return 200, display their calculator headings and make zero `adsbygoogle.js` requests.
- The substantive indexable News page retains its ad loader. The mobile checks reported no JavaScript page errors or same-origin HTTP failures.
- The corrected Cookie Policy is live with the 11 December 2026 revision and the qualified regional-verification wording.

## Account-side verification still required

The account owner must confirm the European regulations message is published in AdSense and test it from representative EEA, UK and Switzerland locations. This source change does not claim AdSense approval or legal compliance.
