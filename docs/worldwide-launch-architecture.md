# Friendly Calculator worldwide launch architecture

## Public experience

Friendly Calculator remains one global website at `https://friendlycalculator.in`. Visitors from every country can open the global calculator catalogue and any public calculator. A country may be selected explicitly, or a country-level signal may provide a local default for currency, number/date format, units and contextual recommendations.

Country detection is non-blocking. It does not change the current URL, does not redirect the visitor, does not reload the page and does not create a detection banner. An unknown or unsupported country uses the global experience. A visitor's manually selected country, language, currency and unit preference takes precedence over automatic detection.

## Country paths

Short country paths such as `/in/`, `/us/`, `/uk/` and `/ae/` are reserved for verified country hubs. The all-country directory at `/international/countries/` lists the available markets and links every visitor to global tools; it does not claim that a country has a local tax or legal calculator when that content has not been verified.

A country-specific calculator must state its jurisdiction, period, rate assumptions, exclusions and official verification source. Indian GST, PPF, HRA and income-tax rules must not be recommended as US, UK, Chinese or other-country rules. Global calculators such as percentage, date, unit, mathematics and general loan arithmetic remain available to everyone.

## Language paths

The language catalogue contains 50 locale editions. A language page is indexable only when its visible content is genuinely authored or reviewed for that language, has a unique title and description, contains useful body content, and has a reciprocal hreflang relationship with the matching indexable route. English fallback copies remain available to visitors but are held out of hreflang and XML sitemaps with `noindex,follow` until native content is ready.

This deliberately avoids generating `200 × 100` near-identical pages. A large URL count is not a worldwide launch by itself; it would create crawl waste, duplicate signals and low-value pages. The site expands one country/language/content cluster at a time, with formulas and regulatory assumptions reviewed separately.

## Required checks for each new cluster

1. Confirm the country and language route is not an existing canonical alias.
2. Write original, useful content in the target language; do not label machine output as native editorial content.
3. Add route-specific title, meta description, H1, body explanation, formula, example, limitations, source and internal links.
4. Add only reciprocal hreflang links to actual indexable equivalents.
5. Add the URL to the sitemap only after the page passes the noindex, canonical, metadata, duplicate and content-depth checks.
6. Test mobile interaction, keyboard navigation, invalid inputs and representative arithmetic before deployment.

## Current status

The global site and all-country directory are live. Dedicated country hubs are published only for countries with verified local content. This document is the source-of-truth policy for future country and language expansion; it does not claim that every possible matrix cell has been published.
