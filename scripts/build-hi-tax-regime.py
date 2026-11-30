#!/usr/bin/env python3
"""Builds the Hindi edition of the Old vs New Tax Regime calculator from the English page.
Idempotent. Usage: python3 scripts/build-hi-tax-regime.py"""
import os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EN = os.path.join(ROOT, 'calculators', 'old-vs-new-tax-regime-calculator.html')
HI = os.path.join(ROOT, 'hi', 'calculators', 'old-vs-new-tax-regime-calculator.html')
EN_URL = 'https://friendlycalculator.in/calculators/old-vs-new-tax-regime-calculator.html'
HI_URL = 'https://friendlycalculator.in/hi/calculators/old-vs-new-tax-regime-calculator.html'
T = 'पुरानी बनाम नई टैक्स व्यवस्था कैलकुलेटर (80C, 80D, TDS)'
D = 'वेतनभोगी निवासी व्यक्ति के लिए पुरानी और नई टैक्स व्यवस्था में आयकर की तुलना करें, देखें कि 80C और 80D से कितनी बचत होती है और वेतन पर हर महीने अनुमानित TDS कितना कटेगा।'
s = open(EN, encoding='utf8').read()

# add hreflang trio + English-page alternates (idempotent)
alts = ('<link rel="alternate" hreflang="en" href="%s"><link rel="alternate" hreflang="hi" href="%s">'
        '<link rel="alternate" hreflang="x-default" href="%s">') % (EN_URL, HI_URL, EN_URL)
if 'hreflang' not in s:
    s2 = s.replace('<link rel="stylesheet" href="/assets/site-shell.css">', alts + '<link rel="stylesheet" href="/assets/site-shell.css">', 1)
    assert s2 != s
    open(EN, 'w', encoding='utf8').write(s2)
    s = s2

h = s
h = h.replace('<html lang="en">', '<html lang="hi">', 1)
h = re.sub(r'<title>.*?</title>', '<title>%s | Friendly Calculator</title>' % T, h, 1)
h = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="%s नमूना उदाहरण और सीमाओं के साथ मुफ़्त कैलकुलेटर।">' % D, h, 1)
h = h.replace('href="%s"><link rel="stylesheet"' % EN_URL, 'href="%s"><link rel="stylesheet"' % EN_URL)
h = h.replace('<link rel="canonical" href="%s">' % EN_URL, '<link rel="canonical" href="%s">' % HI_URL)
h = h.replace('<meta property="og:url" content="%s">' % EN_URL, '<meta property="og:url" content="%s">' % HI_URL)
h = re.sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="%s | Friendly Calculator">' % T, h, 1)
h = re.sub(r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="%s">' % D, h, 1)
h = re.sub(r'<meta property="og:image:alt" content="[^"]*">', '<meta property="og:image:alt" content="Friendly Calculator — %s">' % T, h, 1)
h = re.sub(r'<meta name="twitter:title" content="[^"]*">', '<meta name="twitter:title" content="%s | Friendly Calculator">' % T, h, 1)
h = re.sub(r'<meta name="twitter:description" content="[^"]*">', '<meta name="twitter:description" content="%s">' % D, h, 1)
ld = ('{"@context":"https://schema.org","@type":"WebApplication","name":"%s","applicationCategory":"FinanceApplication",'
      '"operatingSystem":"Any","isAccessibleForFree":true,"inLanguage":"hi","url":"%s","description":"%s"}') % (T, HI_URL, D)
h = re.sub(r'(<script type="application/ld\+json">)\{"@context":"https://schema.org","@type":"WebApplication".*?\}(</script>)', lambda m: m.group(1) + ld + m.group(2), h, 1, flags=re.S)
h = re.sub(r'<script type="application/ld\+json" id="breadcrumb-jsonld">.*?</script>', '', h, flags=re.S)

body_hi = '''<body><header class="fc-global-header"><div class="fc-global-nav"><a class="fc-global-brand" href="/hi/" aria-label="Friendly Calculator होम"><img class="fc-brand-mark" src="/assets/friendly-calculator-logo.svg" width="34" height="34" alt="Friendly Calculator लोगो"> <span>FRIENDLY <b>CALCULATOR</b></span></a><nav class="fc-global-links" aria-label="मुख्य नेविगेशन"><a href="/hi/">होम</a><a href="/hi/calculator/site-directory.html">सभी कैलकुलेटर</a><a href="%(en)s" hreflang="en">English</a></nav></div></header><main class="wrap"><nav aria-label="ब्रेडक्रंब"><a href="/hi/">होम</a> / <a href="/hi/calculator/site-directory.html">सभी कैलकुलेटर</a> / %(t)s</nav><section class="hero"><p class="muted">FRIENDLY CALCULATOR · वित्त</p><h1>%(t)s</h1><p class="muted">%(d)s</p></section><section class="panel"><h2>अपने आँकड़े भरें</h2><form id="calcForm" class="grid"><label>सालाना सकल वेतन (₹)<input name="gross" type="number" min="0" step="any" value="1500000" required></label><label>आपकी उम्र (वर्ष)<input name="age" type="number" min="0" step="any" value="35" required></label><label>80C निवेश: PPF, ELSS, EPF, जीवन बीमा, ट्यूशन फ़ीस (₹)<input name="c80" type="number" min="0" step="any" value="150000" required></label><label>80D स्वास्थ्य बीमा प्रीमियम, स्वयं और परिवार (₹)<input name="dself" type="number" min="0" step="any" value="25000" required></label><label>80D स्वास्थ्य बीमा प्रीमियम, माता-पिता (₹)<input name="dpar" type="number" min="0" step="any" value="30000" required></label><label>माता-पिता वरिष्ठ नागरिक हैं (1 = हाँ, 0 = नहीं)<input name="parsr" type="number" min="0" step="any" value="0" required></label><label>अतिरिक्त NPS योगदान (₹)<input name="nps" type="number" min="0" step="any" value="50000" required></label><label>स्वयं के रहने वाले घर के होम लोन पर ब्याज (₹)<input name="hl" type="number" min="0" step="any" value="200000" required></label><label>आप जितनी HRA छूट ले सकते हैं (₹)<input name="hra" type="number" min="0" step="any" value="120000" required></label><button type="submit">गणना करें</button></form><div id="result" class="result" hidden aria-live="polite"></div></section><section class="content"><h2>सूत्र और तरीका</h2><p>टैक्स वर्ष 2026–27, वेतन आय वाला निवासी व्यक्ति। नई व्यवस्था: मानक कटौती ₹75,000; स्लैब 0–4 लाख शून्य, 4–8 लाख 5%%, 8–12 लाख 10%%, 12–16 लाख 15%%, 16–20 लाख 20%%, 20–24 लाख 25%% और 24 लाख से ऊपर 30%%; कर योग्य आय ₹12 लाख तक होने पर रिबेट से टैक्स शून्य हो जाता है, और उससे थोड़ा ऊपर मार्जिनल रिलीफ मिलता है। पुरानी व्यवस्था: मानक कटौती ₹50,000; 60 वर्ष से कम के लिए स्लैब 0–2.5 लाख शून्य, 2.5–5 लाख 5%%, 5–10 लाख 20%% और 10 लाख से ऊपर 30%% (60–79 वर्ष के लिए 3 लाख तक शून्य; 80 वर्ष या अधिक के लिए 5 लाख तक शून्य, फिर 10 लाख तक 20%%); कर योग्य आय ₹5 लाख तक होने पर ₹12,500 तक रिबेट। यहाँ पुरानी व्यवस्था में ली गई कटौतियाँ: 80C अधिकतम ₹1,50,000; 80D स्वयं और परिवार के लिए ₹25,000 (60 वर्ष या अधिक होने पर ₹50,000) और माता-पिता के लिए अतिरिक्त ₹25,000 (वे वरिष्ठ नागरिक हों तो ₹50,000); 80CCD(1B) के तहत अतिरिक्त NPS अधिकतम ₹50,000; स्वयं के रहने वाले घर के होम लोन का ब्याज अधिकतम ₹2,00,000; और आपकी भरी हुई HRA छूट। टैक्स पर 4%% स्वास्थ्य एवं शिक्षा उपकर (सेस) जोड़ा जाता है। मासिक TDS अनुमान = सालाना टैक्स ÷ 12। 80C और 80D पुराने आयकर अधिनियम की धाराएँ हैं; आयकर अधिनियम, 2025 में इनकी संख्या बदली है (जैसे 80C अब धारा 123 है), पर इस अनुमान के लिए कटौती उसी तरह काम करती है।</p><h2>नमूना उदाहरण</h2><p>सालाना सकल वेतन ₹15,00,000, उम्र 35 वर्ष, 80C निवेश ₹1,50,000, 80D (स्वयं और परिवार) ₹25,000, 80D (माता-पिता) ₹30,000 (माता-पिता वरिष्ठ नहीं हैं, इसलिए सीमा ₹25,000), अतिरिक्त NPS ₹50,000, होम लोन ब्याज ₹2,00,000 और HRA छूट ₹1,20,000 पर: पुरानी व्यवस्था में कर योग्य आय ₹8,80,000 और टैक्स (सेस सहित) ₹92,040; नई व्यवस्था में कर योग्य आय ₹14,25,000 और टैक्स (सेस सहित) ₹97,500। यानी पुरानी व्यवस्था ₹5,460 सस्ती रही। पुरानी व्यवस्था में कुल कटौती ₹4,50,000 है, जिसमें 80C ₹1,50,000 और 80D ₹50,000 हैं। 80C से ₹39,520 और 80D से ₹10,400 टैक्स बचा, दोनों मिलाकर ₹49,920। अनुमानित मासिक TDS पुरानी व्यवस्था में ₹7,670 और नई में ₹8,125 है।</p><h2>परिणाम कैसे पढ़ें</h2><p>दोनों टैक्स राशियों की तुलना करें। अंतर धनात्मक हो तो आपके भरे आँकड़ों पर नई व्यवस्था सस्ती है; ऋणात्मक हो तो पुरानी व्यवस्था सस्ती है। पुरानी व्यवस्था आम तौर पर तभी जीतती है जब कुल कटौतियाँ बड़ी हों, मध्यम आय पर अक्सर लगभग ₹3.5 से ₹4.5 लाख से ऊपर, पर हिसाब ज़रूर लगाएँ क्योंकि HRA और होम लोन ब्याज नतीजा बदल देते हैं। मासिक TDS का आँकड़ा मानता है कि आपका नियोक्ता अनुमानित सालाना टैक्स को 12 महीनों में बराबर बाँटता है और साल भर वेतन वही रहता है; आपकी वेतन पर्ची अलग हो सकती है, क्योंकि नियोक्ता अपने अनुमान और आपकी घोषित टैक्स व्यवस्था के आधार पर काटते हैं। अन्य आय, पूँजीगत लाभ, सरचार्ज और नियोक्ता का NPS योगदान इसमें शामिल नहीं हैं।</p></section><section class="content"><h2>अक्सर पूछे जाने वाले प्रश्न</h2><details><summary>मेरे लिए कौन-सी व्यवस्था बेहतर है?</summary><p>कोई भी हमेशा बेहतर नहीं होती। नई व्यवस्था में स्लैब दरें कम और रिबेट ज़्यादा है, पर लगभग कोई कटौती नहीं मिलती; पुरानी व्यवस्था में 80C और 80D जैसी कटौतियाँ मिलती हैं। अपनी असली कटौतियाँ भरकर दोनों टैक्स राशियों की तुलना करें।</p></details><details><summary>80C और 80D से कितनी बचत हो सकती है?</summary><p>पुरानी व्यवस्था में 80C से अधिकतम ₹1,50,000 और 80D से स्वयं और परिवार के लिए ₹25,000 तथा माता-पिता के लिए अतिरिक्त ₹25,000 की कटौती मिलती है; वरिष्ठ नागरिकों के लिए सीमा अधिक है। बचा हुआ टैक्स आपकी सीमांत टैक्स दर गुणा कटौती, और उस पर सेस होता है। ऊपर के परिणाम में आपके आँकड़ों पर बचत दिखती है।</p></details><details><summary>वेतन पर TDS कैसे तय होता है?</summary><p>आपका नियोक्ता आपके वेतन और चुनी हुई टैक्स व्यवस्था के आधार पर साल भर का टैक्स अनुमानित करता है और उसे महीनों में काटता है। यह कैलकुलेटर अनुमान के तौर पर सालाना टैक्स को 12 से भाग देता है।</p></details><details><summary>क्या नई व्यवस्था में 80C या 80D मिलता है?</summary><p>आम तौर पर नहीं। नई व्यवस्था में मानक कटौती और कुछ मदें, जैसे नियोक्ता का NPS योगदान, मिलती हैं, जिन्हें यह टूल नहीं गिनता।</p></details><details><summary>नई व्यवस्था में ₹12 लाख पर टैक्स शून्य क्यों होता है?</summary><p>क्योंकि कर योग्य आय ₹12 लाख तक होने पर ₹60,000 तक का रिबेट स्लैब टैक्स को बराबर कर देता है। यह सामान्य आय वाले निवासी व्यक्तियों पर लागू होता है, और ₹75,000 की मानक कटौती के कारण ₹12.75 लाख तक के वेतन पर टैक्स शून्य दिख सकता है।</p></details><details><summary>क्या यही मेरा अंतिम टैक्स होगा?</summary><p>नहीं। यह योजना बनाने के लिए अनुमान है। अंतिम टैक्स आपकी पूरी आय, सटीक कटौतियों और लागू नियमों पर निर्भर करता है। आयकर विभाग या किसी टैक्स विशेषज्ञ से पुष्टि करें।</p></details></section><section class="content"><h2>मान्यताएँ और सीमाएँ</h2><p>यह टूल शैक्षणिक और सूचनात्मक है। यह टैक्स, निवेश, ऋण, लेखा, कानूनी या किसी पेशेवर सलाह का विकल्प नहीं है। यह अनुमान ₹50 लाख तक के वेतन के लिए है, क्योंकि उससे ऊपर सरचार्ज लगता है। कार्रवाई करने से पहले आँकड़े संबंधित संस्था या आयकर विभाग से जाँच लें।</p><p><a href="/hi/calculator/site-directory.html">सभी कैलकुलेटर देखें</a> · <a href="/hi/calculator/methodology.html">गणना की पद्धति</a> · <a href="%(en)s">English version</a></p></section></main><footer class="fc-global-footer"><div class="fc-global-footer-inner"><a href="/hi/calculator/about.html">परिचय</a><a href="/hi/calculator/methodology.html">पद्धति</a><a href="/hi/calculator/contact.html">संपर्क</a><a href="/hi/calculator/privacy.html">गोपनीयता</a><a href="/hi/calculator/terms.html">शर्तें</a><a href="/hi/calculator/disclaimer.html">अस्वीकरण</a></div></footer>''' % {'t': T, 'd': D, 'en': EN_URL}

i = h.index('<body>'); j = h.index('<script>(()=>{const f=document.getElementById')
h = h[:i] + body_hi + h[j:]
labels = {
 'Taxable income, old regime':'पुरानी व्यवस्था में कर योग्य आय',
 'Tax payable, old regime (with cess)':'पुरानी व्यवस्था में देय टैक्स (सेस सहित)',
 'Taxable income, new regime':'नई व्यवस्था में कर योग्य आय',
 'Tax payable, new regime (with cess)':'नई व्यवस्था में देय टैक्स (सेस सहित)',
 'Tax difference, old minus new (positive = new regime is cheaper)':'टैक्स अंतर, पुरानी घटा नई (धनात्मक = नई व्यवस्था सस्ती)',
 'Deductions allowed under the old regime in total':'पुरानी व्यवस्था में कुल मान्य कटौतियाँ',
 '80C deduction allowed':'मान्य 80C कटौती',
 '80D deduction allowed (self plus parents)':'मान्य 80D कटौती (स्वयं और माता-पिता)',
 'Tax saved by 80C in the old regime':'पुरानी व्यवस्था में 80C से बचा टैक्स',
 'Tax saved by 80D in the old regime':'पुरानी व्यवस्था में 80D से बचा टैक्स',
 'Tax saved by 80C and 80D together in the old regime':'पुरानी व्यवस्था में 80C और 80D से कुल बचा टैक्स',
 'Estimated monthly TDS, old regime':'अनुमानित मासिक TDS, पुरानी व्यवस्था',
 'Estimated monthly TDS, new regime':'अनुमानित मासिक TDS, नई व्यवस्था',
 'Enter valid non-negative values.':'कृपया सही, शून्य या उससे अधिक मान भरें।',
 'Your result':'आपका परिणाम',
 'This tool supports salary up to ₹50,00,000, because higher incomes attract surcharge. Use the Income Tax Calculator for surcharge cases.':'यह टूल ₹50,00,000 तक के वेतन के लिए है, क्योंकि उससे अधिक आय पर सरचार्ज लगता है। सरचार्ज वाले मामलों के लिए आयकर कैलकुलेटर का उपयोग करें।',
}
for a, b in labels.items():
    assert a in h, a
    h = h.replace(a, b)
os.makedirs(os.path.dirname(HI), exist_ok=True)
open(HI, 'w', encoding='utf8').write(h)
print('wrote', HI)
