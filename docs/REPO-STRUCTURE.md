# फ़ाइलों की व्यवस्था / Repository structure

यह repo https://friendlycalculator.in की वेबसाइट है। नीचे लिखा है कि कौन-सी चीज़ कहाँ रखी जाती है।

## 1. वेबसाइट के पन्ने (इनकी जगह न बदलें)

इन फ़ाइलों का रास्ता ही वेबसाइट का पता (URL) है। जगह बदलने पर Google में दिख रहे लिंक टूट जाते हैं।

| जगह | क्या है |
| --- | --- |
| `index.html`, `about.html`, `contact.html`, `privacy-policy.html`, `terms.html`, `disclaimer.html`, `dmca.html`, `editorial-policy.html`, `affiliate-disclosure.html` | मुख्य पन्ना और ज़रूरी नीति वाले पन्ने |
| `calculators/` | सभी अंग्रेज़ी कैलकुलेटर |
| `calculator/` | श्रेणी (category) और सूची वाले पन्ने |
| `hi/`, `bn/`, `ta/` … (दो–तीन अक्षर वाले फ़ोल्डर) | हर भाषा के पन्ने |
| `blog/`, `guides/`, `news/`, `research/` | लेख, गाइड, समाचार और शोध |
| `tools/`, `free-tools/`, `india-tools/`, `international/`, `embed/`, `extension/`, `integrations/`, `api/` | बाकी सार्वजनिक पन्ने |
| `assets/` | डिज़ाइन, स्क्रिप्ट, चित्र और खोज सूची |
| `config/`, `schema/` | वेबसाइट द्वारा पढ़ी जाने वाली सेटिंग फ़ाइलें |

## 2. जो फ़ाइलें सबसे ऊपर (root) ही रहनी ज़रूरी हैं

`CNAME`, `robots.txt`, `ads.txt`, `app-ads.txt`, `sitemap*.xml`, `rss.xml`, `feed.xml`, `llms.txt`, `llms-full.txt`, `manifest.webmanifest`, `sw.js`, `404.html`, `offline.html`, `favicon*`, `apple-touch-icon.png`, `og-friendly-calculator.*`, `google09d3278d6d57b1a4.html` (Google की पुष्टि), `04b0783be2314e2a999b7102d105f676.txt` (IndexNow की चाबी), `_headers`, `_redirects`, `server.json`, `robots-sitemap-lines.txt`.

Google, AdSense और ब्राउज़र इन्हें इसी जगह ढूँढते हैं।

## 3. काम करने वाली फ़ाइलें (वेबसाइट पर प्रकाशित नहीं होतीं)

| जगह | क्या है |
| --- | --- |
| `scripts/` | पन्ने बनाने, सुधारने और जाँचने वाले प्रोग्राम |
| `tests/` | हिसाब और लिंक की जाँच |
| `docs/` | मार्गदर्शन और रखरखाव की रिपोर्ट |
| `reports/`, `artifacts/` | अपने-आप बनने वाली जाँच रिपोर्ट |
| `seo/` | कीवर्ड की योजना |
| `supabase/`, `workers/`, `mcp-server/` | सर्वर की तरफ़ का कोड |
| `.github/workflows/` | अपने-आप चलने वाले काम (प्रकाशन, साइटमैप, जाँच) |
| `package.json`, `firebase.json`, `vercel.json`, `wrangler.jsonc`, `AGENTS.md`, `README.md`, `roadmap.md` | प्रोजेक्ट की सेटिंग और नोट |

इनकी सूची `.github/workflows/deploy-pages.yml` में `INTERNAL_PATHS` में है। नया अंदरूनी फ़ोल्डर बनाएँ तो उसे वहाँ जोड़ें।

## 4. नई फ़ाइल कहाँ रखें

- नया कैलकुलेटर → `calculators/` (और अनुवाद → `<भाषा>/calculators/`)
- नया प्रोग्राम → `scripts/`, उसकी जाँच → `tests/`
- नई रिपोर्ट या नोट → `docs/`
- चित्र, CSS, JS → `assets/`
- सबसे ऊपर (root) में नई फ़ाइल तभी रखें जब ऊपर भाग 2 जैसी कोई बाहरी ज़रूरत हो।
