#!/usr/bin/env node
'use strict';

// Localizes high-intent calculator title/description metadata without touching
// formulas, visible content, canonical URLs, or calculator functionality.
const fs = require('node:fs');
const path = require('node:path');
const catalogue = require('../config/language-catalogue.json');
const ROOT = process.cwd();
const LOCALES = new Set(['hi','bn','mr','ta','te','gu','kn','ml','pa','or','bho','ne','ur','sd']);
const NATIVE = Object.fromEntries(catalogue.locales.map(item => [item.code, item.nativeName]));

const ENGLISH = {
  'compound-interest-calculator': 'Compound Interest Calculator',
  'sip-calculator': 'SIP Calculator',
  'emi-calculator': 'EMI Calculator',
  'loan-emi-calculator': 'Loan EMI Calculator',
  'income-tax-calculator': 'Income Tax Calculator',
  'gst-calculator': 'GST Calculator',
  'ppf-calculator': 'PPF Calculator',
  'fd-calculator': 'FD Calculator',
  'salary-calculator': 'Salary Calculator',
  'bmi-calculator': 'BMI Calculator',
  'age-calculator': 'Age Calculator',
  'cagr-calculator': 'CAGR Calculator',
  'home-loan-emi-calculator': 'Home Loan EMI Calculator',
  'rd-calculator': 'RD Calculator'
};
const LABELS = {
  hi: {'compound-interest-calculator':'चक्रवृद्धि ब्याज कैलकुलेटर','sip-calculator':'SIP कैलकुलेटर','emi-calculator':'EMI कैलकुलेटर','loan-emi-calculator':'लोन EMI कैलकुलेटर','income-tax-calculator':'आयकर कैलकुलेटर','gst-calculator':'GST कैलकुलेटर','ppf-calculator':'PPF कैलकुलेटर','fd-calculator':'FD कैलकुलेटर','salary-calculator':'सैलरी कैलकुलेटर','bmi-calculator':'BMI कैलकुलेटर','age-calculator':'उम्र कैलकुलेटर','cagr-calculator':'CAGR कैलकुलेटर','home-loan-emi-calculator':'होम लोन EMI कैलकुलेटर','rd-calculator':'RD कैलकुलेटर'},
  bn: {'compound-interest-calculator':'চক্রবৃদ্ধি সুদ ক্যালকুলেটর','sip-calculator':'SIP ক্যালকুলেটর','emi-calculator':'EMI ক্যালকুলেটর','loan-emi-calculator':'লোন EMI ক্যালকুলেটর','income-tax-calculator':'আয়কর ক্যালকুলেটর','gst-calculator':'GST ক্যালকুলেটর','ppf-calculator':'PPF ক্যালকুলেটর','fd-calculator':'FD ক্যালকুলেটর','salary-calculator':'বেতন ক্যালকুলেটর','bmi-calculator':'BMI ক্যালকুলেটর','age-calculator':'বয়স ক্যালকুলেটর','cagr-calculator':'CAGR ক্যালকুলেটর','home-loan-emi-calculator':'হোম লোন EMI ক্যালকুলেটর','rd-calculator':'RD ক্যালকুলেটর'},
  mr: {'compound-interest-calculator':'चक्रवाढ व्याज कॅल्क्युलेटर','sip-calculator':'SIP कॅल्क्युलेटर','emi-calculator':'EMI कॅल्क्युलेटर','loan-emi-calculator':'कर्ज EMI कॅल्क्युलेटर','income-tax-calculator':'आयकर कॅल्क्युलेटर','gst-calculator':'GST कॅल्क्युलेटर','ppf-calculator':'PPF कॅल्क्युलेटर','fd-calculator':'FD कॅल्क्युलेटर','salary-calculator':'पगार कॅल्क्युलेटर','bmi-calculator':'BMI कॅल्क्युलेटर','age-calculator':'वय कॅल्क्युलेटर','cagr-calculator':'CAGR कॅल्क्युलेटर','home-loan-emi-calculator':'होम लोन EMI कॅल्क्युलेटर','rd-calculator':'RD कॅल्क्युलेटर'},
  ta: {'compound-interest-calculator':'கூட்டு வட்டி கணிப்பான்','sip-calculator':'SIP கணிப்பான்','emi-calculator':'EMI கணிப்பான்','loan-emi-calculator':'கடன் EMI கணிப்பான்','income-tax-calculator':'வருமான வரி கணிப்பான்','gst-calculator':'GST கணிப்பான்','ppf-calculator':'PPF கணிப்பான்','fd-calculator':'FD கணிப்பான்','salary-calculator':'சம்பள கணிப்பான்','bmi-calculator':'BMI கணிப்பான்','age-calculator':'வயது கணிப்பான்','cagr-calculator':'CAGR கணிப்பான்','home-loan-emi-calculator':'வீட்டு கடன் EMI கணிப்பான்','rd-calculator':'RD கணிப்பான்'},
  te: {'compound-interest-calculator':'చక్రవడ్డీ కాలిక్యులేటర్','sip-calculator':'SIP కాలిక్యులేటర్','emi-calculator':'EMI కాలిక్యులేటర్','loan-emi-calculator':'లోన్ EMI కాలిక్యులేటర్','income-tax-calculator':'ఆదాయ పన్ను కాలిక్యులేటర్','gst-calculator':'GST కాలిక్యులేటర్','ppf-calculator':'PPF కాలిక్యులేటర్','fd-calculator':'FD కాలిక్యులేటర్','salary-calculator':'జీతం కాలిక్యులేటర్','bmi-calculator':'BMI కాలిక్యులేటర్','age-calculator':'వయస్సు కాలిక్యులేటర్','cagr-calculator':'CAGR కాలిక్యులేటర్','home-loan-emi-calculator':'హోమ్ లోన్ EMI కాలిక్యులేటర్','rd-calculator':'RD కాలిక్యులేటర్'},
  gu: {'compound-interest-calculator':'ચક્રવૃદ્ધિ વ્યાજ કેલ્ક્યુલેટર','sip-calculator':'SIP કેલ્ક્યુલેટર','emi-calculator':'EMI કેલ્ક્યુલેટર','loan-emi-calculator':'લોન EMI કેલ્ક્યુલેટર','income-tax-calculator':'આવકવેરા કેલ્ક્યુલેટર','gst-calculator':'GST કેલ્ક્યુલેટર','ppf-calculator':'PPF કેલ્ક્યુલેટર','fd-calculator':'FD કેલ્ક્યુલેટર','salary-calculator':'પગાર કેલ્ક્યુલેટર','bmi-calculator':'BMI કેલ્ક્યુલેટર','age-calculator':'ઉંમર કેલ્ક્યુલેટર','cagr-calculator':'CAGR કેલ્ક્યુલેટર','home-loan-emi-calculator':'હોમ લોન EMI કેલ્ક્યુલેટર','rd-calculator':'RD કેલ્ક્યુલેટર'},
  kn: {'compound-interest-calculator':'ಚಕ್ರಬಡ್ಡಿ ಕ್ಯಾಲ್ಕುಲೇಟರ್','sip-calculator':'SIP ಕ್ಯಾಲ್ಕುಲೇಟರ್','emi-calculator':'EMI ಕ್ಯಾಲ್ಕುಲೇಟರ್','loan-emi-calculator':'ಲೋನ್ EMI ಕ್ಯಾಲ್ಕುಲೇಟರ್','income-tax-calculator':'ಆದಾಯ ತೆರಿಗೆ ಕ್ಯಾಲ್ಕುಲೇಟರ್','gst-calculator':'GST ಕ್ಯಾಲ್ಕುಲೇಟರ್','ppf-calculator':'PPF ಕ್ಯಾಲ್ಕುಲೇಟರ್','fd-calculator':'FD ಕ್ಯಾಲ್ಕುಲೇಟರ್','salary-calculator':'ವೇತನ ಕ್ಯಾಲ್ಕುಲೇಟರ್','bmi-calculator':'BMI ಕ್ಯಾಲ್ಕುಲೇಟರ್','age-calculator':'ವಯಸ್ಸು ಕ್ಯಾಲ್ಕುಲೇಟರ್','cagr-calculator':'CAGR ಕ್ಯಾಲ್ಕುಲೇಟರ್','home-loan-emi-calculator':'ಹೋಮ್ ಲೋನ್ EMI ಕ್ಯಾಲ್ಕುಲೇಟರ್','rd-calculator':'RD ಕ್ಯಾಲ್ಕುಲೇಟರ್'},
  ml: {'compound-interest-calculator':'കൂട്ടുപലിശ കാൽക്കുലേറ്റർ','sip-calculator':'SIP കാൽക്കുലേറ്റർ','emi-calculator':'EMI കാൽക്കുലേറ്റർ','loan-emi-calculator':'ലോൺ EMI കാൽക്കുലേറ്റർ','income-tax-calculator':'ആദായ നികുതി കാൽക്കുലേറ്റർ','gst-calculator':'GST കാൽക്കുലേറ്റർ','ppf-calculator':'PPF കാൽക്കുലേറ്റർ','fd-calculator':'FD കാൽക്കുലേറ്റർ','salary-calculator':'ശമ്പള കാൽക്കുലേറ്റർ','bmi-calculator':'BMI കാൽക്കുലേറ്റർ','age-calculator':'പ്രായ കാൽക്കുലേറ്റർ','cagr-calculator':'CAGR കാൽക്കുലേറ്റർ','home-loan-emi-calculator':'ഹോം ലോൺ EMI കാൽക്കുലേറ്റർ','rd-calculator':'RD കാൽക്കുലേറ്റർ'},
  pa: {'compound-interest-calculator':'ਚੱਕਰਵਰਧੀ ਵਿਆਜ ਕੈਲਕੁਲੇਟਰ','sip-calculator':'SIP ਕੈਲਕੁਲੇਟਰ','emi-calculator':'EMI ਕੈਲਕੁਲੇਟਰ','loan-emi-calculator':'ਲੋਨ EMI ਕੈਲਕੁਲੇਟਰ','income-tax-calculator':'ਆਮਦਨ ਕਰ ਕੈਲਕੁਲੇਟਰ','gst-calculator':'GST ਕੈਲਕੁਲੇਟਰ','ppf-calculator':'PPF ਕੈਲਕੁਲੇਟਰ','fd-calculator':'FD ਕੈਲਕੁਲੇਟਰ','salary-calculator':'ਤਨਖਾਹ ਕੈਲਕੁਲੇਟਰ','bmi-calculator':'BMI ਕੈਲਕੁਲੇਟਰ','age-calculator':'ਉਮਰ ਕੈਲਕੁਲੇਟਰ','cagr-calculator':'CAGR ਕੈਲਕੁਲੇਟਰ','home-loan-emi-calculator':'ਹੋਮ ਲੋਨ EMI ਕੈਲਕੁਲੇਟਰ','rd-calculator':'RD ਕੈਲਕੁਲੇਟਰ'},
  or: {'compound-interest-calculator':'ଚକ୍ରବୃଦ୍ଧି ସୁଧ କ୍ୟାଲକୁଲେଟର','sip-calculator':'SIP କ୍ୟାଲକୁଲେଟର','emi-calculator':'EMI କ୍ୟାଲକୁଲେଟର','loan-emi-calculator':'ଲୋନ୍ EMI କ୍ୟାଲକୁଲେଟର','income-tax-calculator':'ଆୟକର କ୍ୟାଲକୁଲେଟର','gst-calculator':'GST କ୍ୟାଲକୁଲେଟର','ppf-calculator':'PPF କ୍ୟାଲକୁଲେଟର','fd-calculator':'FD କ୍ୟାଲକୁଲେଟର','salary-calculator':'ବେତନ କ୍ୟାଲକୁଲେଟର','bmi-calculator':'BMI କ୍ୟାଲକୁଲେଟର','age-calculator':'ବୟସ କ୍ୟାଲକୁଲେଟର','cagr-calculator':'CAGR କ୍ୟାଲକୁଲେଟର','home-loan-emi-calculator':'ହୋମ୍ ଲୋନ୍ EMI କ୍ୟାଲକୁଲେଟର','rd-calculator':'RD କ୍ୟାଲକୁଲେଟର'}
};
const GENERIC = {
  hi:'इस कैलकुलेटर में अपनी जानकारी भरकर तुरंत अनुमान देखें। आसान भाषा में सूत्र, उदाहरण और मान्यताएँ दी गई हैं।',
  bn:'এই ক্যালকুলেটরে নিজের তথ্য দিয়ে দ্রুত হিসাব দেখুন। সহজ ভাষায় সূত্র, উদাহরণ ও অনুমান দেওয়া আছে।',
  mr:'या कॅल्क्युलेटरमध्ये माहिती भरून लगेच अंदाज पहा. सोप्या भाषेत सूत्र, उदाहरण आणि गृहीतके दिली आहेत.',
  ta:'இந்த கணிப்பானில் உங்கள் தகவலை உள்ளிட்டு உடனடி மதிப்பீட்டைப் பாருங்கள். சூத்திரம், உதாரணம் மற்றும் அனுமானங்கள் எளிய மொழியில் கொடுக்கப்பட்டுள்ளன.',
  te:'ఈ కాలిక్యులేటర్‌లో మీ వివరాలు నమోదు చేసి వెంటనే అంచనా చూడండి. సూత్రం, ఉదాహరణ, పరిమితులు సులభమైన భాషలో ఉన్నాయి.',
  gu:'આ કેલ્ક્યુલેટરમાં તમારી વિગતો ભરીને તરત અંદાજ જુઓ. સૂત્ર, ઉદાહરણ અને માન્યતાઓ સરળ ભાષામાં આપેલ છે.',
  kn:'ಈ ಕ್ಯಾಲ್ಕುಲೇಟರ್‌ನಲ್ಲಿ ನಿಮ್ಮ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ ತಕ್ಷಣ ಅಂದಾಜು ಪಡೆಯಿರಿ. ಸೂತ್ರ, ಉದಾಹರಣೆ ಮತ್ತು ಊಹೆಗಳು ಸರಳ ಭಾಷೆಯಲ್ಲಿ ಇವೆ.',
  ml:'ഈ കാൽക്കുലേറ്ററിൽ വിവരങ്ങൾ നൽകി ഉടൻ കണക്ക് കാണുക. ഫോർമുല, ഉദാഹരണം, അനുമാനങ്ങൾ ലളിതമായ ഭാഷയിൽ നൽകിയിട്ടുണ്ട്.',
  pa:'ਇਸ ਕੈਲਕੁਲੇਟਰ ਵਿੱਚ ਆਪਣੀ ਜਾਣਕਾਰੀ ਭਰ ਕੇ ਤੁਰੰਤ ਅੰਦਾਜ਼ਾ ਵੇਖੋ। ਫਾਰਮੂਲਾ, ਉਦਾਹਰਨ ਅਤੇ ਧਾਰਣਾਵਾਂ ਸੌਖੀ ਭਾਸ਼ਾ ਵਿੱਚ ਦਿੱਤੀਆਂ ਹਨ।',
  or:'ଏହି କ୍ୟାଲକୁଲେଟରରେ ନିଜ ତଥ୍ୟ ଦେଇ ତୁରନ୍ତ ଅନୁମାନ ଦେଖନ୍ତୁ। ସୂତ୍ର, ଉଦାହରଣ ଓ ଧାରଣା ସରଳ ଭାଷାରେ ଦିଆଯାଇଛି।',
  bho:'ई कैलकुलेटर में आपन जानकारी भर के तुरंते अनुमान देखीं। सूत्र, उदाहरण आ मान्यता आसान भाषा में दिहल बा।',
  ne:'यस क्याल्कुलेटरमा आफ्नो विवरण भरेर तुरुन्त अनुमान हेर्नुहोस्। सूत्र, उदाहरण र मान्यताहरू सरल भाषामा छन्।',
  ur:'اس کیلکولیٹر میں اپنی معلومات درج کرکے فوراً اندازہ دیکھیں۔ فارمولا، مثال اور مفروضے آسان زبان میں دیے گئے ہیں۔',
  sd:'هن ڪيلڪيوليٽر ۾ پنهنجا تفصيل ڀري فوراً اندازو ڏسو. فارمولو، مثال ۽ مفروضا سادي ٻوليءَ ۾ ڏنل آهن.'
};
function escapeAttr(value) { return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function routeSlug(relative) { for (const slug of Object.keys(ENGLISH)) if (relative === slug + '.html' || relative === slug + '/index.html' || relative.endsWith('/' + slug + '.html') || relative.endsWith('/' + slug + '/index.html')) return slug; return null; }
function walk(dir, out = []) { for (const entry of fs.readdirSync(dir, {withFileTypes:true})) { if (entry.name.startsWith('.') || entry.name === 'admin' || entry.name === 'avnish-ai') continue; const full=path.join(dir,entry.name); if(entry.isDirectory()) walk(full,out); else if(entry.isFile() && entry.name.endsWith('.html')) out.push(full); } return out; }
function replaceDescription(html, value) { const tag = html.match(/<meta\b(?=[^>]*\bname\s*=\s*["']description["'])[^>]*>/i); if (!tag) return html; const next = tag[0].replace(/\bcontent\s*=\s*(["'])(.*?)\1/i, (_, q) => 'content=' + q + escapeAttr(value) + q); return html.replace(tag[0], next); }
let changed=0, pages=0;
for (const locale of LOCALES) {
  const dir=path.join(ROOT,locale); if(!fs.existsSync(dir)) continue;
  for (const file of walk(dir)) {
    const rel=path.relative(dir,file).split(path.sep).join('/');
    const slug=routeSlug(rel); if(!slug) continue;
    const html=fs.readFileSync(file,'utf8'); if(/noindex/i.test(html)) continue;
    const localLabel=(LABELS[locale]||{})[slug] || (ENGLISH[slug] + ' (' + (NATIVE[locale] || locale) + ')');
    const title=localLabel + ' (' + ENGLISH[slug] + ') | Friendly Calculator';
    const desc=localLabel + ' — ' + GENERIC[locale];
    let next=html.replace(/<title\b[^>]*>.*?<\/title>/is, '<title>' + title + '</title>');
    next=replaceDescription(next,desc);
    if(next!==html){fs.writeFileSync(file,next);changed++;}
    pages++;
  }
}
for (const locale of LOCALES) {
  const dir=path.join(ROOT,locale); if(!fs.existsSync(dir)) continue;
  for (const file of walk(dir)) {
    const rel=path.relative(dir,file).split(path.sep).join('/');
    if (!rel.startsWith('calculators/') && !rel.startsWith('calculator/')) continue;
    const html=fs.readFileSync(file,'utf8'); if(/noindex/i.test(html)) continue;
    const tag=html.match(/<meta\b(?=[^>]*\bname\s*=\s*["']description["'])[^>]*>/i);
    const current=tag?.[0].match(/\bcontent\s*=\s*(["'])(.*?)\1/i)?.[2] || '';
    if (!/^\s*\[[^\]]+\]\s*(Calculate|Estimate|Browse|Use|Free|How|The)/i.test(current)) continue;
    const title=html.match(/<title\b[^>]*>(.*?)<\/title>/is)?.[1]?.replace(/\s*\|\s*Friendly Calculator.*$/i,'').trim() || 'यह कैलकुलेटर';
    const next=replaceDescription(html, title + ' — ' + GENERIC[locale]);
    if(next!==html){fs.writeFileSync(file,next);changed++;}
  }
}
console.log(JSON.stringify({locales:[...LOCALES], pagesConsidered:pages, pagesChanged:changed, dryRun:false}));
