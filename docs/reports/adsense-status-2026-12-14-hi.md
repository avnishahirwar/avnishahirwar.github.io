# AdSense readiness status — 14 दिसंबर 2026

## निष्कर्ष

Repository-controlled AdSense safeguards का बड़ा हिस्सा लागू है, लेकिन साइट को अभी AdSense resubmission के लिए ready घोषित नहीं किया जा सकता। Account-side Policy Center label, Google Privacy & Messaging publication और live consent-flow verification अभी बाकी हैं। इन तीनों के बिना approval या policy resolution का दावा नहीं किया जा सकता।

## इस जाँच में पूरा या सत्यापित

- `ads.txt` live domain पर authorized seller line देता है।
- `robots.txt` live है और sitemap declarations देता है।
- `sitemap-index.xml` live है।
- Shared domain gate केवल `friendlycalculator.in` पर चलता है। Preview या दूसरे hostnames पर publisher ads नहीं लोड होते।
- Gate noindex, fallback locale, `data-quality-pass="thin"`, missing `<main>` और 400 से कम visible main words पर fail-closed रहता है।
- Explicit automatic-ad opt-ins की repository inventory में संख्या 0 है।
- Manual `<ins class="adsbygoogle">` units की inventory में संख्या 0 है।
- इस batch से privacy, terms, cookies, disclaimer, editorial-policy और legal-compliance pages से direct AdSense loader हटाया गया। ऐसे दस्तावेज़ों पर calculator controls नहीं होते और वहाँ ads की जरूरत नहीं है।
- 13 कम-content pages में अलग उपयोग, assumptions और interpretation guidance जोड़ी गई। इन pages से direct AdSense loader भी हटाया गया, ताकि content review पूरा होने तक ads न दिखें।
- 22 India-focused finance sub-tools में अलग formula, assumptions और scenario guidance जोड़ी गई। इनमें GST, salary, pay-commission scenarios, PPF, FD, SIP और loan EMI pages शामिल हैं। इन pages पर direct ads नहीं जोड़े गए।
- AdSense eligibility और page-quality tests इस remediation से पहले 33/33 पास हुए। नए policy exclusion test के साथ यह batch दोबारा चलाया जाना है।
- 28 canonical English calculator pages में runtime-verified worked examples का batch मौजूद है। Live samples में `data-worked-example-batch="2026-12-14"` marker मिला।
- Shared publisher gate अब `window.__fcCmpLoaded === true` के बिना ads नहीं जोड़ता और loading को `DOMContentLoaded` के बाद चलाता है।
- `assets/site-shell.js` से dynamic publisher-script loader हटा दिया गया है, इसलिए shell अब shared CMP-safe gate को bypass नहीं कर सकता।
- CMP gate regression tests अब pre-CMP blocking, DOM readiness, canonical host, explicit opt-in, noindex और 400-word threshold को verify करते हैं।

## वर्तमान repository inventory

15 दिसंबर 2026 की working tree inventory में:

- direct `adsbygoogle.js` loaders in HTML: 0
- manual `<ins class="adsbygoogle">` units: 0
- `data-fc-enable-auto-ads="true"`: 0
- policy/consent pages पर direct loaders: 0

Direct HTML publisher loaders को इस remediation में हटाया गया है। अब कोई future ad request केवल CMP-aware shared gate और explicit page opt-in के माध्यम से ही आ सकती है। यह inventory approval या account-side policy resolution का प्रमाण नहीं है।

## Repository में अभी बाकी काम

1. लगभग 240 candidate pages में से 13 कम-content pages और 22 finance sub-tools को इस batch में page-specific guidance मिली। बाकी deferred pages के लिए अलग, वास्तविक worked example, method और useful explanation पूरा करना बाकी है। Invalid default state या missing visible result वाले pages पर generic boilerplate नहीं डालना है।
2. 50 readable original blog articles पूरे करना बाकी है। Existing 53 English blog pages में overlapping topics पहले consolidate/deepen करने हैं, ताकि duplicate intent न बने।
3. Loan, tax, health, insurance, EMI और investment जैसी 10 प्रमुख categories के deep guides और internal-link review बाकी हैं।
4. सभी low-value, duplicate और historical pages की content-quality review बाकी है। Word count अकेला Google quality score नहीं है।
5. कुछ hreflang/indexability mismatches का existing regression failure अलग से ठीक करना बाकी है। यह AdSense approval का direct proof नहीं है, पर crawl quality के लिए सुधारना चाहिए।
6. Latest commit के बाद live cache और deployment status को direct HTML checks तथा GitHub Actions से फिर confirm करना बाकी है।

## Account-side और live verification में बाकी

- User-provided AdSense Privacy & Messaging screenshots में Friendly Calculator का European regulations message **Published** दिखता है; account summary में 3 active messages, 59 messages shown, 100% consent rate और 0 fallback messages दिखे। यह screenshot evidence है, direct account API verification नहीं।
- AdSense Policy Center में **We found some policy violations** को expand करके exact violation title और affected URLs दर्ज करना अभी बाकी है। CMP Published होना Policy Center violation resolution का प्रमाण नहीं है।
- EEA, UK और Switzerland के representative visits में consent, refusal और later consent-change flow live test करना बाकी है।
- Published CMP के बाद ad requests और consent signals का browser-level verification करना बाकी है। Repository-side CMP signal अब external Funding Choices script के successful load के बाद ही ready होता है।
- इन checks से पहले दूसरा AdSense review submit नहीं करना है।
- `window.__fcCmpLoaded` अब Funding Choices script load के बाद का repository-side readiness signal है; इसे user consent या Policy Center resolution का प्रमाण नहीं माना जा सकता।

## इस report की सीमा

यह report approval, ranking, traffic या revenue की guarantee नहीं देती। यह केवल repository और live sample में दिखने वाले implementation work तथा account-side blockers को अलग करती है।
