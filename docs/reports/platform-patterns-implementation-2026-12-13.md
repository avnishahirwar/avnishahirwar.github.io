# Ethical platform-pattern implementation — 13 December 2026

## Executive summary

Friendly Calculator now applies a small, reversible discovery improvement based on public guidance rather than copying any platform's private system or interface. Calculator detail pages can load a guarded `related-tools.js` module from the existing shared shell. The module reads the site's own calculator catalogue, selects up to five existing canonical calculator pages using the current page's category and visible title/path terms, and inserts a clearly labelled “Try a related calculator” block. It skips noindex pages, does not create URLs, does not add analytics, does not store new personal data, and does not force navigation. Existing history, favourites, print, parameterized share links, search, and finance visuals were inspected and were not duplicated. The implementation reflects public, representative evidence from Google Search documentation, YouTube's public recommendation explanation, web.dev Core Web Vitals guidance, and MDN's Web Share API documentation. The failed multi-agent archetype workflow did not produce evidence and is not treated as completed research. No claim is made that every listed high-traffic website was individually researched, that this will guarantee rankings or revenue, or that any private ranking algorithm is known.

## Implemented in this batch

- Added `assets/related-tools.js`.
- Added a guarded loader at the end of `assets/site-shell.js`.
- Added `tests/related-tools.test.cjs`.
- Recommendations are limited to existing `/calculators/*.html` catalogue entries and are escaped before insertion.
- Noindex pages are excluded to avoid adding search-oriented discovery to held utility pages.
- The block is lightweight HTML/CSS, keyboard-accessible through ordinary links, and hidden in print view.

## Public evidence and the safe pattern extracted

| Public source | Publicly documented pattern | Safe application here |
|---|---|---|
| [Google helpful, reliable, people-first content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) | Create useful, original, complete content for people; avoid mass-produced search-first pages. | Recommend only relevant existing tools; do not mass-create thin landing pages or fake popularity. |
| [Google SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide) | Use crawlable descriptive internal links, logical structure, sitemaps and useful references; no guaranteed ranking shortcut. | Use descriptive internal links to canonical calculator pages and preserve existing URL architecture. |
| [YouTube recommendation system](https://support.google.com/youtube/answer/16533387?hl=en) | Public explanation refers to relevance, viewer satisfaction, performance, feedback and discovery of related content; private implementation is not disclosed. | Use a modest “try next” flow without autoplay, fake view counts, forced continuation, or user profiling. |
| [web.dev Core Web Vitals tools](https://web.dev/articles/vitals-tools) | Use field data for real-user performance and lab tools for diagnosis, focusing on LCP, CLS, INP and related metrics. | Keep this module deferred and small; measure field performance separately rather than claiming a score improvement without data. |
| [MDN Web Share API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Share_API) | Native share requires a user gesture and supported secure context; a fallback is needed. | Existing Phase 1 share flow was retained; this batch does not duplicate it. |

## Patterns deliberately rejected

The site does not copy logos, branding, page layouts, copyrighted text, proprietary algorithms, private rankings, fake trending counts, fake social proof, autoplay, notification spam, forced login, forced country redirects, ad-heavy placement, infinite thin pages, scraped news, or unmoderated public links. Recommendations are not personalized from external identity data and do not claim to predict Google or any other platform's ranking.

## Scope and limitations

The supplied domain list was used as a category and product-pattern brief. It was not individually reverse-engineered, and private analytics or recommendation logic cannot be verified from public material. This batch therefore implements representative, public, calculator-relevant patterns only. Traffic, ranking, AdSense approval, Core Web Vitals and revenue require separate live evidence from Search Console, analytics, field performance data and policy review; no result is guaranteed. Existing calculator health-audit findings remain diagnostic and were not mass-deleted because published URLs must be preserved.

## Verification plan

Run the focused regression suite, JavaScript syntax checks and `git diff --check`. Then inspect a representative calculator page and the homepage locally, deploy through the existing Pages workflow, and verify that a normal indexable calculator shows related links while a noindex utility page does not add the module.
