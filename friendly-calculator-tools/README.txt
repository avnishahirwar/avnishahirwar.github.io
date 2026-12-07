# Friendly Calculator — फ्री टेक्नोलॉजी टूल्स पैकेज (Upgrade Pack)

friendlycalculator.in के लिए **26+ नए/सुधारे हुए 100% फ्री टूल्स** — पूरी तरह static
HTML/CSS/JS, कोई paid API नहीं, कोई बाहरी सर्विस नहीं। सारी गणना यूज़र के ब्राउज़र में होती है।

## 📦 पैकेज में क्या है

```
tools/                26 टूल पेज + index (directory)
assets/style.css      साझा डिज़ाइन (mobile-friendly)
assets/calc.js        साझा गणना फ़ंक्शन लाइब्रेरी
assets/qrcode.min.js  ऑफ़लाइन QR लाइब्रेरी (MIT)
robots.txt            crawl निर्देश
sitemap-tools.txt     नए पेजों की सूची (अपने मुख्य sitemap में जोड़ें)
```

## ✅ सुधारे गए मौजूदा टूल्स
1. **EMI Calculator** — ₹ लाख प्रीसेट, NaN ठीक, कुल ब्याज + ब्याज हिस्सा दिखता है
2. **SIP Calculator** — नया: सालाना Step-up (increase) विकल्प, निवेश बनाम लाभ का ब्यौरा
3. **Income Tax Calculator** — पहले पुराने स्लैब थे; अब FY 2025-26 नई व्यवस्था (₹4–24 लाख
   स्लैब), ₹75,000 मानक कटौती, ₹12 लाख तक रिबेट **मार्जिनल रिलीफ सहित**, 4% उपकर
4. **GST Calculator** — Exclusive/Inclusive दोनों मोड, CGST/SGST विभाजन
5. **BMI** — हिन्दी श्रेणी + आपकी ऊँचाई के लिए स्वस्थ वज़न सीमा
6. **Age** — कुल दिन + अगले जन्मदिन की गिनती जोड़ी
7. **Discount** — स्टैक्ड छूट की गलती ठीक (30%+10% ≠ 40%)

## 🆕 नए टेक्नोलॉजी टूल्स
| टूल | फ़ाइल |
|---|---|
| QR कोड जनरेटर (बिना API, PNG डाउनलोड) | tools/qr-code-generator.html |
| मज़बूत पासवर्ड जनरेटर (crypto-secure) | tools/password-generator.html |
| Base64 एनकोडर/डिकोडर (हिन्दी सहित) | tools/base64-encoder-decoder.html |
| URL एनकोडर/डिकोडर | tools/url-encoder-decoder.html |
| JSON फॉर्मेटर/वैलिडेटर | tools/json-formatter.html |
| SHA-256 हैश जनरेटर | tools/hash-generator.html |
| बाइनरी/हेक्स/डेसिमल कन्वर्टर | tools/binary-converter.html |
| कलर कोड कन्वर्टर (HEX↔RGB↔HSL) | tools/color-converter.html |
| यूनिट कन्वर्टर (लंबाई/वज़न/तापमान/डेटा) | tools/unit-converter.html |
| डाउनलोड टाइम कैलकुलेटर | tools/download-time-calculator.html |
| इंटरनेट डेटा उपयोग कैलकुलेटर | tools/internet-data-usage-calculator.html |
| शब्द/अक्षर काउंटर | tools/word-character-counter.html |
| टेक्स्ट केस कन्वर्टर (camel/snake/kebab) | tools/text-case-converter.html |
| लोरम इप्सम जनरेटर (हिन्दी/English) | tools/lorem-ipsum-generator.html |
| टाइपिंग स्पीड टेस्ट (हिन्दी WPM) | tools/typing-speed-test.html |
| बिजली बिल कैलकुलेटर (स्लैब-वार) | tools/electricity-bill-calculator.html |
| ईंधन खर्च कैलकुलेटर | tools/fuel-cost-calculator.html |
| टिप कैलकुलेटर | tools/tip-calculator.html |
| दो तारीखों का अंतर | tools/date-difference-calculator.html |

हर पेज में: हिन्दी डिफ़ॉल्ट + EN टॉगल (याद रहता है), SEO meta + JSON-LD (WebApplication,
price ₹0), mobile-responsive डिज़ाइन, आपकी ब्रांड हेडर/फुटर।

## 🔧 अपलोड कैसे करें

### cPanel / सामान्य hosting (सबसे आसान)
1. cPanel → **File Manager** → `public_html` खोलें
2. `friendly-calculator-tools.zip` अपलोड करें → राइट-क्लिक → **Extract**
3. फ़ोल्डर संरचना ऐसे ही रहेगी:
   - `public_html/tools/index.html` → https://friendlycalculator.in/tools/
   - `public_html/assets/…` → CSS/JS
   - `public_html/robots.txt`
4. अपने **मुख्य होमपेज** (index.html) में नेविगेशन में यह लिंक जोड़ें:
   `<a href="/tools/">नए फ्री टूल्स</a>`
   (सुधारे हुए EMI/SIP/Tax पेज: अपने पुराने `calculators/*.html` की जगह `tools/` वाले
   इस्तेमाल करें, या पुराने फ़ाइल में `<meta http-equiv="refresh" content="0;url=/tools/emi-calculator.html">`
   डालकर redirect दें — रैंकिंग बचेगी।)

### WordPress (Elementor/कस्टम)
1. cPanel से ऊपर जैसे `tools/` और `assets/` फ़ोल्डर `public_html` में डालें
   (WordPress स्टैटिक फ़ोल्डर के साथ सीधे चलता है)
2. Appearance → Menus → "नए फ्री टूल्स" custom link `/tools/` जोड़ें
3. Yoast/Rank Math → Sitemap में `sitemap-tools.txt` की URL जोड़ें

### GitHub Pages / Netlify / Cloudflare Pages
- पूरा फ़ोल्डर रिपो/drop करें — कोई build step नहीं चाहिए

## 🔗 SEO के लिए ज़रूरी काम
1. `sitemap-tools.txt` की सभी URL अपने `sitemap.xml` में जोड़ें
2. हर नए पेज का Google Search Console में "Request indexing" करें
3. होमपेज की "Popular calculators" अनुभाग से नए टूल्स के internal links जोड़ें
4. हर पेज पर JSON-LD पहले से लगा है (WebApplication, ₹0) — rich result के लिए तैयार

## 🧪 टेस्टिंग
सभी फॉर्मूला known values से जाँचे गए हैं (EMI ₹10L@9%20y = ₹89,972.61; SIP
₹5k@12%10y ≈ ₹11.6L; टैक्स ₹12.5L पर मार्जिनल रिलीफ; PPF ₹1.5L@7.1%15y ≈ ₹39.85L)।

© 2026 Friendly Calculator — Avnish Ahirwar
