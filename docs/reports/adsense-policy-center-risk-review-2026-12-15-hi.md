# AdSense Policy Center संभावित violations review — 15 दिसंबर 2026

## महत्वपूर्ण सीमा

यह repository/live HTML review है, AdSense account का Policy Center export नहीं। इसलिए नीचे दिए गए items **संभावित implementation risks** हैं, confirmed Policy Center violations नहीं। Exact violation title और affected URL केवल AdSense Policy Center में logged-in account से ही confirm हो सकते हैं।

User-provided AdSense screenshots में Friendly Calculator का European regulations message **Published** दिखता है। उसी screenshot में 3 active messages, 59 messages shown, 100% consent rate और 0 fallback messages दिखे। यह account screenshot evidence है; इसे Policy Center violation resolution या हर regional browser journey के पूर्ण test का प्रमाण नहीं माना गया है।

## Remediation status after this review

इस review के बाद सभी HTML files से direct `adsbygoogle.js` publisher tags हटाए गए हैं। Current repository inventory में direct HTML publisher loaders **0** हैं। Ads अब केवल explicit opt-in और CMP-aware shared gate से ही संभव होंगे। नीचे की 1,039-page inventory cleanup से पहले का affected snapshot है, ताकि पुराने live/account observations को URL से match किया जा सके।

## सबसे महत्वपूर्ण संभावित risk: direct publisher-script loading

Repository inventory में 1,039 HTML files में यह direct publisher script मौजूद है:

```html
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7201974268016404"></script>
```

इन 1,039 files में:

- 0 pages पर explicit `data-fc-enable-auto-ads="true"` opt-in मिला।
- 0 manual `<ins class="adsbygoogle">` ad units मिले।
- 1,039 pages पर CMP script reference मिला।
- केवल 55 pages में shared `adsense-domain-gate.js` reference मिला।
- 1 page में `noindex` मिला।
- filename/path के आधार पर 3 pages policy/legal family जैसे दिखे।

इसका अर्थ यह है कि shared gate लागू होने के बावजूद HTML में मौजूद direct publisher script browser में CMP-safe gate से पहले load हो सकता है। यदि account-side Auto ads enabled हैं, तो यह “ads without the intended consent/content gate”, accidental ad exposure या consent implementation mismatch का संभावित कारण है। इसे highest-priority repository risk मानना चाहिए।

### Direct-loader inventory के मुख्य sections

| Section | Direct-loader HTML files |
|---|---:|
| `/calculators/` | 583 |
| `/hi/` | 179 |
| `/blog/` | 65 |
| `/calculator/` | 48 |
| `/research/` | 19 |
| `/bn/` | 12 |
| `/news/` | 12 |
| `/es/` | 11 |
| `/guides/` | 11 |
| `/id/` | 11 |
| `/ta/` | 11 |
| `/fr/` | 10 |
| `/pt/` | 10 |
| `/international/` | 8 |

पूरी exact path और URL सूची [direct-loader inventory CSV](./adsense-direct-loader-inventory-2026-12-15.csv) में है।

## संभावित risk categories और affected URL groups

### 1. Consent/CMP bypass या inconsistent consent signaling — उच्च प्राथमिकता

**Evidence:** Direct publisher script 1,039 pages के HTML में मौजूद है; shared gate केवल 55 pages में reference है।

**Potential affected groups:**

- सभी 583 English `/calculators/*.html` pages
- सभी 179 `/hi/**` pages जिनकी CSV में direct-loader entry है
- सभी 65 `/blog/*.html` pages
- सभी 12 `/news/*.html` pages
- सभी 11 `/guides/*.html` pages
- सभी localized entries in `/es/`, `/fr/`, `/pt/`, `/id/`, `/bn/`, `/ta/`, `/ar/`, `/de/`, `/ml/` और अन्य CSV rows

**Policy Center में मिल सकने वाले related labels:** consent disclosure, EU user consent/CMP, personalized ads without valid consent signal, या policy implementation issue. Exact label अनुमानित नहीं माना जाना चाहिए।

### 2. Ads on pages that are noindex, low-value, redirect-like या insufficiently substantive — medium/high review risk

Repository inventory में direct-loader files में 1 `noindex` page मिला। Static checks में पहले redirect-only, missing-main, thin-review और low-content candidates को अलग किया गया था, लेकिन direct HTML loader हटना हर page group के लिए independently verify करना जरूरी है।

**Review groups:**

- `/calculator/` के legacy, redirect और category pages
- `/hi/` और अन्य fallback/localized pages
- old/historical year pages
- duplicate/overlapping guides
- news/index/directory pages
- calculators with missing result state or very short explanatory content

इन pages को AdSense Policy Center का confirmed “low-value content” label नहीं कहा जा सकता; यह content-quality audit queue है।

### 3. Policy/legal/consent pages पर accidental publisher exposure — medium priority

Path-based filename review में direct-loader inventory में 3 legal-looking paths मिले। Exact list CSV में `policy_named=true` से filter की जा सकती है। `calculator/privacy.html` live sample में direct publisher loader नहीं मिला, लेकिन सभी localized/legal variants को independently inspect करना जरूरी है।

**Affected family:**

- `/calculator/privacy.html`, `/calculator/cookies.html`, `/calculator/terms.html`, `/calculator/disclaimer.html`
- localized equivalents such as `/hi/calculator/privacy.html` और CSV में flagged rows
- `/dmca.html`, `/calculator/legal-compliance.html`, `/calculator/editorial-policy.html` तथा matching localized paths

### 4. Misleading or accidental click placement — account-side/browser test pending

Manual ad units की repository inventory 0 है, इसलिए code review से button-ad adjacency का direct `<ins>` risk नहीं दिखा। फिर भी Auto Ads account-side enabled होने पर actual rendered placement verify नहीं हुआ है। खास तौर पर calculator input, Calculate button, result cards, navigation, dropdown और download/print controls के पास browser-level screenshots/test आवश्यक हैं।

**Potential affected groups:** all rendered calculator pages, especially `/calculators/`, `/hi/` calculators, finance/EMI pages, and pages with dense form controls.

### 5. Invalid traffic, incentivized clicks या artificial traffic — repository से confirm नहीं

Repository में traffic source, click logs, AdSense invalid-traffic reports या account warnings उपलब्ध नहीं हैं। इसलिए इसे URL-specific violation नहीं कहा जा सकता। Account reports, Analytics/Search Console traffic anomalies और ad-click logs की समीक्षा AdSense account owner को करनी होगी।

### 6. Duplicate, thin या auto-generated content — quality risk, not automatically an AdSense violation

Earlier content audit में overlapping topics मिले थे: Old/New Tax Regime, SIP vs FD, Home Loan EMI और GST inclusive/exclusive. इनके URLs की usefulness, originality, author/editorial disclosure और differentiated search intent की manual review बाकी है। Word count अकेले original value सिद्ध नहीं करता।

## Policy Center में exact review प्रक्रिया

1. AdSense → **Policy Center** खोलें।
2. **We found some policy violations** को expand करें।
3. हर violation का exact title, severity, first detected date और affected URL export/screenshot करें।
4. इस report की CSV में URL match करें।
5. यदि label consent/CMP है, तो EEA, UK और Switzerland के test visits में consent, refusal और later change flow record करें।
6. यदि label low-value/thin content है, तो affected URLs को content audit queue में रखें; केवल word count बढ़ाकर fix न मानें।
7. यदि label ad placement है, तो rendered browser screenshot और DOM/network evidence लें।
8. Repository fix, successful tests, live deployment और account-side verification के बाद ही review request submit करें।

## Current conclusion

सबसे बड़ा repository risk — 1,039 HTML pages में direct publisher script — अब repository में remediate कर दिया गया है और current HTML inventory 0 है। अभी live CDN propagation, browser-level consent/ad-request testing और Policy Center के exact violation label का account-side मिलान बाकी है। इसलिए policy resolution या approval का दावा अभी नहीं किया जा सकता।

यह review approval, policy clearance, traffic, ranking या revenue की guarantee नहीं देता।
