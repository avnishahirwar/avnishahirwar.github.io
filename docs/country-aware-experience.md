# Country-aware website experience

## Goal
Show country-relevant recommendations by default while keeping the canonical website crawlable and allowing every visitor to choose a different country.

## Implementation
- GitHub Pages and the canonical domain remain unchanged.
- A separate Cloudflare Worker on geo.friendlycalculator.in returns a validated country code plus optional continent, city, first-level region, timezone and ASN/ASN-organisation metadata supplied by Cloudflare request metadata.
- The endpoint never returns the raw IP address, precise coordinates or postal code. Optional city/region/network metadata is kept only in page memory for the current visit; it is not persisted to browser storage, the Friendly Calculator database or visitor analytics.
- Browser requests omit credentials and use no-store caching. Only the canonical domain and its www hostname are allowed as CORS origins.
- The shared locale shell loads the country experience on pages using the standard site chrome.
- No IP-based redirect is performed; crawlers continue to see explicit country URLs and canonical pages.

## Country experience
- Country is automatically detected on first visit when edge metadata is available.
- Unsupported or unknown locations use the global experience rather than being misclassified as the United States or India.
- Existing manual country selection wins over a country lookup already in flight and remains saved across visits.
- Manual currency, date/number locale and measurement-unit preferences are kept independent from country detection.
- The China country hub has English and Simplified Chinese versions; the country banner selects the matching version from the current site-language preference.
- Country names in the selector use the browser's Intl.DisplayNames where available.
- Visitors can open a dedicated country hub when one exists; otherwise the country link opens the filtered 195-market directory.

## Homepage country rules
- India: show the India Top 20 calculators and India-focused finance/tax guides.
- Non-India: show the worldwide Top 20 list instead of the India Top 20 and hide India-focused homepage guides.
- United States: show the US 401(k) card; other country editions do not show that country-specific recommendation.
- Global-purpose calculators remain available to every country. Tax, payroll, pension and regulatory calculators must only be recommended as country-specific when their documented scope matches the selected jurisdiction.

## Dedicated hub coverage
Dedicated hubs currently exist for Australia, Bangladesh, Brazil, Canada, China (English and Simplified Chinese), Germany, India, Indonesia, Mexico, Saudi Arabia, Singapore, Spain, UAE, UK and USA. Other countries are directed to the filtered country directory and currently available general-purpose tools. The China hub explicitly identifies the lack of verified China-specific tax, payroll, social-security, housing-fund and lender-rule calculators rather than borrowing another country's rules. Do not create near-identical thin country pages simply to claim 195 fully localized hubs.

## Limitations
- Country-level IP geolocation is approximate; VPNs, proxies, mobile carrier routing and corporate gateways can affect the detected country.
- The public Privacy Policy explains that Cloudflare processes request metadata, the page may receive coarse region and ASN context for the current visit, only the selected country/currency/format/unit preferences may be persisted, and raw IP, coordinates and postal code are not stored by the application.
- Country and language are separate settings. The country experience does not silently switch the visitor's preferred UI language.
- A directory entry does not mean a country's local tax or legal rules are automated. The destination hub must clearly disclose coverage and limitations.

## Verification
Run the focused Node tests and the existing site integrity, locale coverage, calculator formula, SEO and desktop/mobile browser checks. An external-network request to the Worker endpoint must also be verified before claiming production verification.
