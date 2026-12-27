# Performance & UX Rules — Friendly Calculator

यह फ़ाइल साइट के "refresh हो रहा है / loading अटकी है / डाउन है" जैसे अनुभवों को रोकने के स्थायी नियम हैं। हर PR/deploy से पहले इनकी जाँच अनिवार्य। (अंतिम ऑडिट: 2026-12-12)

## निषिद्ध पैटर्न (कभी न जोड़ें)
1. `location.reload()` — किसी भी JS में नहीं (reload-लूप का मुख्य कारण)।
2. `setInterval`/`setTimeout` से redirect या reload।
3. चलती-फिरती meta-refresh लूप: `content="0;url=..."` stub किसी **दूसरे stub** पर या `/` (root) पर न भेजे — हमेशा सीधे अंतिम वास्तविक पेज पर। (root → language-redirect → दोबारा bounce बनता है)
4. Full-screen preloader/spinner/splash overlay — वर्तमान में कोई नहीं है, आगे भी न जोड़ें।
5. SW force-reload: `skipWaiting()`+`clients.claim()` ठीक है, पर `controllerchange` पर `location.reload()` कभी नहीं।

## Service Worker नियम (sw.js, cache v18+)
- नेविगेशन: network-first (`cache:'reload'`), विफलता पर cache → `/offline.html` fallback। इसे न बदलें — stale-cache बग्स इसीलिए ठीक हुए।
- `/assets/site-shell.js` और `calculator-search-index.json`: हमेशा revalidate।
- नया cache नाम देते समय `CACHE_NAME` बढ़ाएँ; पुराने caches.activate में delete होते हैं।

## प्रदर्शन-बजट (GitHub Pages CDN से मापा गया, 2026-12-12 बेसलाइन)
- TTFB < 0.5s, कुल < 1s (curl -w)।
- site-shell.js ≤ ~210KB, site-shell.css ≤ ~120KB। बड़ा हो तो minify/विभाजन पहले करें।
- सभी scripts `defer`; images में width/height (layout-shift रोकने)।

## Locale लिंक-नियम
- आंतरिक लिंक rewrite केवल उसी locale के deployed पथ पर (deploy-workflow की EXCLUDE_LOCALES देखें — 48 locales के /calculators प्रकाशित नहीं; fetch-guard fallback इन्हें English पर भेजता है, यही जानबूझकर है)।
- भाषा-पसंद: localStorage `fc-language-preference` + cookie (1 वर्ष); कोई auto-redirect loop नहीं (fetch-guard + `fc-language-redirected` marker)।

## जाँच-सूची (हर deploy के बाद)
`curl -w` से होमपेज + hi deep page + site-shell.js/css की टाइमिंग; `xmllint` तीनों फ़ीड्स; होमपेज/hi/es स्पॉट 200।
