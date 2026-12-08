# AdSense “Low-value content”: focused evidence review

Owner-reported status: Low-value content. Review date: 8 December 2026 (UTC).
This is a sampled public-site review, not the AdSense reviewer's internal decision or a site-wide clearance.

## Confirmed BMI-page defects corrected

URL: https://friendlycalculator.in/calculators/bmi-calculator.html

- The page contained multiple appended BMI guides that repeated the formula, examples, limitations and FAQs. Removed the competing guides and retained one coherent explanation.
- One guide promised metric/imperial inputs and a WHO category, but `assets/page-calculators.js` accepts centimetres/kilograms and deliberately returns a number only. Instructions now describe the actual tool.
- Removed unsupported claims about millions of users and advice claiming a 0.5 BMI change is meaningful but 0.05 is measurement noise.
- Removed the generic “conversion, lookup, or multi-step” formula explanation: BMI has a specific formula, which is now directly explained.
- Removed finance/lender disclaimers from the health explanation and an obsolete catalogue count of 285.
- Consolidated repeated FAQ structured data into one set matching the visible questions. Updated dates describe this content change, not an independent medical review.
- Added direct CDC references, a reproducible 65 kg / 170 cm example, rounding explanation, publisher attribution and an error-report link. No medical credentials were invented.
- Kept the existing calculation runtime unchanged. Numerical regression tests exercise that runtime's definitions, not a separate reimplementation.

## Sources and interpretation

Google asks for original, relevant content and a good visitor experience, not a particular word count:
- https://support.google.com/adsense/answer/12176698?hl=en
- https://support.google.com/adsense/answer/7299563?hl=en

Health references:
- https://www.cdc.gov/bmi/about/index.html
- https://www.cdc.gov/bmi/child-teen-calculator/index.html

The duplicate guides and incorrect tool descriptions are plausible quality weaknesses. They cannot be identified as Google's exact reason for rejection from public evidence alone.

## Remaining work before requesting another review

1. Audit the remaining calculator pages, including Hindi equivalents, for competing guides, misleading source blocks, obsolete counts and instructions that disagree with working controls. This correction covers the English BMI page only.
2. Review enrichment generators before rerunning them; existing additive content scripts may restore obsolete sections. Do not run bulk word-count enrichment as a substitute for substantive review.
3. Review each financial, tax and health tool's real formula, examples, rule dates and primary sources. Do not infer validity from shared disclaimers or a word-count gate.
4. Check language editions for genuinely translated useful content; a reachable locale URL is not proof of translation quality.
5. Verify the updated page on the existing production domain, then continue the site-wide review. The owner must request a new review in AdSense when the wider work is complete.

No AdSense approval date, earnings, ranking or traffic level is promised. This change does not publish a replacement site or change hosting.
