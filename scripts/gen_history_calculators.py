#!/usr/bin/env python3
"""Generate Indian & world history calculators for Friendly Calculator.

Creates 6 self-contained calculator pages in calculators/ plus a category
hub at calculator/history-calculators.html, following the repo's existing
self-contained page pattern (fc-global-header chrome, data-fc-native-calculator,
inline JS, site-shell.css/site-search.css, GA4, AdSense meta, JSON-LD).

Every epoch offset and event date used here was verified via web search in
this session:
  - Vikram Samvat: Gregorian + 57 (mid-April onward), + 56 before (Wikipedia)
  - Shaka Samvat: Gregorian - 78 from Chaitra 1 (22 Mar normal / 21 Mar leap);
    month starts fixed (Indian national calendar)
  - Hijri: tabular civil calendar, epoch JDN 1948439, leap years
    (11y+14) mod 30 < 11 (Wikipedia: Tabular Islamic calendar)
  - Kali Yuga: traditional epoch 18 February 3102 BCE -> Kali = Gregorian + 3101
    after the epoch day (Wikipedia: Kali Yuga)
  - Events: Panipat 1526-04-21, Jallianwala 1919-04-13, WWI 1914-07-28,
    Quit India 1942-08-08, WWII 1939-09-01 / 1945-09-02, Independence
    1947-08-15, Constitution adopted 1949-11-26, Republic 1950-01-26,
    Emergency 1975-06-25 / lifted 1977-03-21, Liberalisation 1991-07-24,
    Berlin Wall 1989-11-09 (Wikipedia / Britannica / india.gov.in)
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://friendlycalculator.in"
TODAY = "12 December 2026"
GA = "<script async src=\"https://www.googletagmanager.com/gtag/js?id=G-QVWQSEDRGL\"></script>\n<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-QVWQSEDRGL');</script>"

HEADER = ('<header class="fc-global-header"><div class="fc-global-nav">'
          '<a class="fc-global-brand" href="/" aria-label="FRIENDLY CALCULATOR Home">'
          '<img class="fc-brand-mark" src="/assets/friendly-calculator-logo.svg" width="34" height="34" alt="Friendly Calculator logo" decoding="async"> '
          '<span>FRIENDLY <b>CALCULATOR</b></span></a>'
          '<nav id="fc-primary-navigation" class="fc-global-links" aria-label="Main navigation">'
          '<a href="/">Home</a><a href="/calculator/history-calculators.html">History</a>'
          '<a href="/calculator/finance-calculators.html">Finance</a><a href="/calculator/tax.html">Tax</a>'
          '<a href="/calculator/everyday-calculators.html">Everyday</a>'
          '<a href="/calculator/site-directory.html">All Calculators</a><a href="/blog/">Blog</a></nav></div></header>')

FOOTER = ('<footer class="fc-footer" style="background:#0b1928;color:#bdc9d4;padding:26px 0;margin-top:34px">'
          '<div style="width:min(1120px,92%);margin:auto;display:flex;justify-content:space-between;gap:18px;flex-wrap:wrap">'
          '<div><strong style="color:#fff">FRIENDLY CALCULATOR</strong><br><small>Practical tools for everyday calculations.</small></div>'
          '<nav style="display:flex;gap:16px;flex-wrap:wrap" aria-label="Footer navigation">'
          '<a href="/calculator/about.html">About</a><a href="/calculator/privacy.html">Privacy</a>'
          '<a href="/calculator/terms.html">Terms</a><a href="/calculator/site-directory.html">All Pages</a>'
          '<a href="/calculator/contact.html">Contact</a></nav></div></footer>')

SHARED_JS = """const G2JD=(y,m,d)=>{const a=Math.floor((14-m)/12),yy=y+4800-a,mm=m+12*a-3;return d+Math.floor((153*mm+2)/5)+365*yy+Math.floor(yy/4)-Math.floor(yy/100)+Math.floor(yy/400)-32045;};
const JD2G=j=>{let a=j+32044;const b=Math.floor((4*a+3)/146097),c=a-Math.floor(146097*b/4);const d=Math.floor((4*c+3)/1461),e=c-Math.floor(1461*d/4),m=Math.floor((5*e+2)/153);return [100*b+d-4800+Math.floor(m/10),m+3-12*Math.floor(m/10),e-Math.floor((153*m+2)/5)+1];};
const isLeap=y=>(y%4===0&&y%100!==0)||y%400===0;
const ymdDiff=(a,b)=>{let y=b.getFullYear()-a.getFullYear(),m=b.getMonth()-a.getMonth(),d=b.getDate()-a.getDate();if(d<0){m--;d+=new Date(b.getFullYear(),b.getMonth(),0).getDate();}if(m<0){y--;m+=12;}return [y,m,d];};
const fmtYMD=t=>t[0]+" years, "+t[1]+" months, "+t[2]+" days";"""

CALC_DEFS = [
    {
        "slug": "bce-ce-year-difference-calculator",
        "title": "BCE to CE Year Difference Calculator",
        "desc": "Calculate the number of years between any BCE and CE years. The Gregorian timeline has no year zero, so 1 BCE is followed directly by 1 CE — this tool applies that rule correctly.",
        "h1": "BCE to CE Year Difference Calculator",
        "hero": "Count the years between historical years across the BCE/CE divide, correctly handling the missing year zero.",
        "fields": """
<label class="fc-field" for="{s}-i0">First year (number)<input id="{s}-i0" type="number" step="1" value="3102" min="1" required><span class="fc-muted">Enter 1 or more.</span></label>
<label class="fc-field" for="{s}-i1">First era<select id="{s}-i1"><option value="BCE" selected>BCE / BC</option><option value="CE">CE / AD</option></select></label>
<label class="fc-field" for="{s}-i2">Second year (number)<input id="{s}-i2" type="number" step="1" value="2026" min="1" required><span class="fc-muted">Enter 1 or more.</span></label>
<label class="fc-field" for="{s}-i3">Second era<select id="{s}-i3"><option value="CE" selected>CE / AD</option><option value="BCE">BCE / BC</option></select></label>""",
        "js": """const y1=v.v0,e1=v.v1,y2=v.v2,e2=v.v3;
if(!(y1>=1&&y1<=1000000)||!(y2>=1&&y2<=1000000))throw new Error('Enter years between 1 and 1000000.');
const s1=e1==='BCE'?-y1:y1,s2=e2==='BCE'?-y2:y2;
const across=(s1<0)!==(s2<0);
const diff=Math.abs(s2-s1)-(across?1:0);
const earlier=s1<s2?(y1+' '+e1):(y2+' '+e2),later=s1<s2?(y2+' '+e2):(y1+' '+e1);
return 'Years between '+y1+' '+e1+' and '+y2+' '+e2+': '+diff+'\\nEarlier point: '+earlier+'\\nLater point: '+later+'\\nRule: across the era boundary the count is y1 + y2 - 1, because the sequence runs ...2 BCE, 1 BCE, 1 CE, 2 CE ... with no year zero.';""",
        "example": "From 3102 BCE to 2026 CE the difference is <strong>5,127 years</strong> (3102 + 2026 − 1), because the count skips the non-existent year zero.",
        "faq": [("Why is there no year zero?", "The BCE/CE numbering jumps straight from 1 BCE to 1 CE, so the span between a BCE year and a CE year is year1 + year2 − 1."),
                ("Is this tool for full dates?", "No — it works at year level. Historians date ancient events by year because the Julian/Gregorian calendar distinction before 1582 CE affects day-level comparisons."),
                ("Does BCE equal BC?", "Yes. BCE (Before Common Era) is the secular equivalent of BC, and CE (Common Era) equals AD.")],
        "method": "Same-era difference = |y2 − y1|. Across-era difference = y1 + y2 − 1 (no year zero).",
    },
    {
        "slug": "vikram-samvat-gregorian-converter",
        "title": "Vikram Samvat to Gregorian Converter",
        "desc": "Convert years between Vikram Samvat (विक्रम संवत्) and the Gregorian calendar. Vikram Samvat runs about 57 years ahead from mid-April and 56 years ahead before the lunar new year.",
        "h1": "Vikram Samvat to Gregorian Converter",
        "hero": "Convert years between Vikram Samvat (विक्रम संवत्) and Gregorian, using the 56/57-year offset that shifts at the lunar new year.",
        "fields": """
<label class="fc-field" for="{s}-i0">Direction<select id="{s}-i0"><option value="g2v" selected>Gregorian year → Vikram Samvat</option><option value="v2g">Vikram Samvat → Gregorian span</option></select></label>
<label class="fc-field" for="{s}-i1">Year (number)<input id="{s}-i1" type="number" step="1" value="2026" min="1" required></label>
<label class="fc-field" for="{s}-i2">Month (for Gregorian → Vikram)<select id="{s}-i2"><option>January</option><option>February</option><option>March</option><option>April</option><option>May</option><option>June</option><option>July</option><option>August</option><option>September</option><option>October</option><option>November</option><option selected>December</option></select></label>""",
        "js": """const mode=v.v0,y=Math.round(v.v1),mo=v.v2;
if(!(y>=1&&y<=9999))throw new Error('Enter a year between 1 and 9999.');
if(mode==='g2v'){
  const early=['January','February','March','April'].includes(mo);
  const vs=y+(early?56:57);
  return 'Vikram Samvat year: '+vs+' (विक्रम संवत् '+vs+')\\nRule: Gregorian '+y+' '+mo+' → VS '+vs+'. Before the lunar new year the offset is +56; from about mid-April it is +57.';
}
const g1=y-57,g2=y-56;
return 'Vikram Samvat '+y+' spans roughly:\\n• from about late March / April '+g1+' (Chaitra Shukla Pratipada, the lunar new year)\\n• to about late March / April '+g2+'\\nThe lunar new year falls between mid-March and mid-April and moves each year, so date-level festival conversions need a panchang.';""",
        "example": "December 2026 falls after the lunar new year, so it is <strong>Vikram Samvat 2083</strong> (2026 + 57); January 2026, before the new year, is <strong>Vikram Samvat 2082</strong> (2026 + 56).",
        "faq": [("Why does the offset change between 56 and 57?", "The Vikram Samvat year begins at the Chaitra new moon (between mid-March and mid-April). Dates before that new year belong to the earlier Samvat, hence +56 instead of +57."),
                ("Is this exact for festivals?", "No. This converts the year number only. The lunar months and tithis need a panchang for exact festival dates."),
                ("Where is Vikram Samvat used?", "It is the traditional era of the Hindu panchang and the official calendar of Nepal, counted from the era's start in 57 BCE.")],
        "method": "VS = Gregorian year + 57 on or after the lunar new year (approximated here at mid-April); + 56 before it. The lunar new year itself drifts between mid-March and mid-April.",
    },
    {
        "slug": "shaka-samvat-gregorian-converter",
        "title": "Shaka Samvat to Gregorian Converter",
        "desc": "Convert dates between the Indian national calendar (Saka Samvat) and the Gregorian calendar, month by month, using the official fixed month starts from Chaitra 1 = 22 March.",
        "h1": "Shaka Samvat to Gregorian Converter (Indian National Calendar)",
        "hero": "Convert dates to and from the Indian national calendar (Saka Samvat, शक संवत्) with the official fixed month starts.",
        "fields": """
<label class="fc-field" for="{s}-i0">Direction<select id="{s}-i0"><option value="g2s" selected>Gregorian date → Saka</option><option value="s2g">Saka date → Gregorian</option></select></label>
<label class="fc-field" for="{s}-i1">Gregorian date (for g→s)<input id="{s}-i1" type="date" value="2026-12-12"></label>
<label class="fc-field" for="{s}-i2">Saka year (for s→g)<input id="{s}-i2" type="number" step="1" value="1948" min="1" required></label>
<label class="fc-field" for="{s}-i3">Saka month (for s→g)<select id="{s}-i3"><option value="1">Chaitra (चैत्र)</option><option value="2">Vaishakha (वैशाख)</option><option value="3">Jyaishtha (ज्येष्ठ)</option><option value="4">Ashadha (आषाढ)</option><option value="5">Shravana (श्रावण)</option><option value="6">Bhadrapada (भाद्रपद)</option><option value="7">Ashwin (आश्विन)</option><option value="8">Kartika (कार्तिक)</option><option value="9">Agrahayana (अग्रहायण)</option><option value="10">Pausha (पौष)</option><option value="11">Magha (माघ)</option><option value="12">Phalguna (फाल्गुन)</option></select></label>
<label class="fc-field" for="{s}-i4">Saka day (for s→g)<input id="{s}-i4" type="number" step="1" value="1" min="1" max="31" required></label>""",
        "js": SHARED_JS + """
const NAMES=['Chaitra (चैत्र)','Vaishakha (वैशाख)','Jyaishtha (ज्येष्ठ)','Ashadha (आषाढ)','Shravana (श्रावण)','Bhadrapada (भाद्रपद)','Ashwin (आश्विन)','Kartika (कार्तिक)','Agrahayana (अग्रहायण)','Pausha (पौष)','Magha (माघ)','Phalguna (फाल्गुन)'];
const chaitraStart=gy=>new Date(gy,2,isLeap(gy)?21:22);
const sakaLens=gy=>[isLeap(gy)?31:30,31,31,31,31,31,30,30,30,30,30,30];
if(v.v0==='g2s'){
  const p=v.v1.split('-');if(p.length!==3)throw new Error('Pick a Gregorian date.');
  const dt=new Date(+p[0],+p[1]-1,+p[2]);if(isNaN(dt))throw new Error('Enter a valid Gregorian date.');
  const gy=dt.getFullYear();let base=chaitraStart(gy),doy=Math.round((dt-base)/86400000),saka;
  if(doy>=0){saka=gy-78;}else{saka=gy-79;base=chaitraStart(gy-1);doy+=sakaLens(gy-1).reduce((a,b)=>a+b,0);}
  if(doy<0)throw new Error('Date out of range.');
  const L=sakaLens(base.getFullYear());let m=1,rem=doy;
  for(;m<=12;m++){if(rem<L[m-1])break;rem-=L[m-1];}
  if(m>12)throw new Error('Conversion out of range.');
  return 'Saka date: '+NAMES[m-1].split(' ')[0]+' '+ (rem+1) +', '+saka+' Saka\\nHindi month: '+NAMES[m-1]+'\\nRule: Saka year = Gregorian year − 78 from Chaitra 1 (22 March, or 21 March in a leap year); before it, subtract 79.';
}
const sy=Math.round(v.v2),sm=Math.round(v.v3),sd=Math.round(v.v4);
if(!(sy>=1&&sy<=9999)||!(sm>=1&&sm<=12)||!(sd>=1&&sd<=31))throw new Error('Enter a Saka year 1-9999, month 1-12, day 1-31.');
const gy=sy+78,base=chaitraStart(gy),L=sakaLens(gy);
if(sd>L[sm-1])throw new Error(NAMES[sm-1].split(' ')[0]+' has only '+L[sm-1]+' days in Saka year '+sy+'.');
let off=0;for(let k=1;k<sm;k++)off+=L[k-1];
const out=new Date(base.getTime()+ (off+sd-1)*86400000);
return 'Gregorian date: '+out.toISOString().slice(0,10)+'\\n(Saka year '+sy+' begins on Chaitra 1 = '+ (isLeap(gy)?'21':'22') +' March '+gy+'.)';""",
        "example": "22 March 1957 was <strong>Chaitra 1, 1879 Saka</strong> — the day the Indian national calendar officially came into use. 12 December 2026 is <strong>20 Agrahayana, 1948 Saka</strong>.",
        "faq": [("Which era does the Indian national calendar use?", "The Saka era, adopted officially from 22 March 1957; the year runs Chaitra to Phalguna with fixed Gregorian month starts."),
                ("Why does Chaitra change length?", "Chaitra has 30 days and starts 22 March in a normal year; in a Gregorian leap year it has 31 days and starts 21 March."),
                ("How does Saka differ from Vikram Samvat?", "Saka is 78 years behind the Gregorian era and solar, with fixed month starts; Vikram Samvat is lunar and about 57 years ahead.")],
        "method": "Saka = Gregorian − 78 from Chaitra 1 (22 March; 21 March in a leap year). Fixed month starts follow the Indian national calendar: Vaishakha 1 = 21 April … Phalguna 1 = 20 February.",
    },
    {
        "slug": "hijri-gregorian-converter",
        "title": "Hijri to Gregorian Converter",
        "desc": "Convert dates between the Gregorian calendar and the tabular (arithmetic) Hijri Islamic calendar, using the civil epoch of 16 July 622 CE and the standard 30-year leap cycle.",
        "h1": "Hijri to Gregorian Converter (Tabular Islamic Calendar)",
        "hero": "Convert dates between the Gregorian calendar and the tabular Hijri (Islamic) calendar with the standard arithmetic rules.",
        "fields": """
<label class="fc-field" for="{s}-i0">Direction<select id="{s}-i0"><option value="g2h" selected>Gregorian → Hijri</option><option value="h2g">Hijri → Gregorian</option></select></label>
<label class="fc-field" for="{s}-i1">Gregorian date (for g→h)<input id="{s}-i1" type="date" value="2026-12-12"></label>
<label class="fc-field" for="{s}-i2">Hijri year AH (for h→g)<input id="{s}-i2" type="number" step="1" value="1448" min="1" required></label>
<label class="fc-field" for="{s}-i3">Hijri month (for h→g)<select id="{s}-i3"><option value="1">1 Muharram</option><option value="2">2 Safar</option><option value="3">3 Rabi al-awwal</option><option value="4">4 Rabi al-thani</option><option value="5">5 Jumada al-awwal</option><option value="6">6 Jumada al-thani</option><option value="7">7 Rajab</option><option value="8">8 Shaban</option><option value="9">9 Ramadan</option><option value="10">10 Shawwal</option><option value="11">11 Dhu al-Qadah</option><option value="12">12 Dhu al-Hijja</option></select></label>
<label class="fc-field" for="{s}-i4">Hijri day (for h→g)<input id="{s}-i4" type="number" step="1" value="1" min="1" max="30" required></label>""",
        "js": SHARED_JS + """
const HE=1948439;
const MN=['Muharram','Safar','Rabi al-awwal','Rabi al-thani','Jumada al-awwal','Jumada al-thani','Rajab','Shaban','Ramadan','Shawwal','Dhu al-Qadah','Dhu al-Hijja'];
const hLeap=y=>((11*y+14)%30)<11;
const leaps=n=>{let c=11*Math.floor(n/30);for(let k=1;k<=n%30;k++)if(hLeap(k))c++;return c;};
const hLen=y=>354+(hLeap(y)?1:0);
const hStart=y=>HE+(y-1)*354+leaps(y-1);
const hMonths=y=>{const l=hLeap(y)?30:29;return [30,29,30,29,30,29,30,29,30,29,30,l];};
if(v.v0==='g2h'){
  const p=v.v1.split('-');if(p.length!==3)throw new Error('Pick a Gregorian date.');
  const jd=G2JD(+p[0],+p[1],+p[2]);
  let y=Math.floor((30*(jd-HE)+10646)/10631);
  if(jd<hStart(y))y--;else if(jd>=hStart(y+1))y++;
  const doy=jd-hStart(y),L=hMonths(y);let m=1,rem=doy;
  for(;m<=12;m++){if(rem<L[m-1])break;rem-=L[m-1];}
  if(m>12)throw new Error('Conversion out of range.');
  return 'Hijri date: '+ (rem+1) +' '+MN[m-1]+' '+y+' AH\\nRule: tabular Islamic (civil) calendar — a 30-year cycle with 11 leap years; the Hijri year drifts about 11 days earlier each Gregorian year.';
}
const hy=Math.round(v.v2),hm=Math.round(v.v3),hd=Math.round(v.v4);
if(!(hy>=1&&hy<=9999)||!(hm>=1&&hm<=12)||!(hd>=1&&hd<=30))throw new Error('Enter Hijri year 1-9999, month 1-12, day 1-30.');
const L=hMonths(hy);if(hd>L[hm-1])throw new Error(MN[hm-1]+' has only '+L[hm-1]+' days in '+hy+' AH.');
let off=0;for(let k=1;k<hm;k++)off+=L[k-1];
const jd=hStart(hy)+off+(hd-1),g=JD2G(jd);
const neg=g[0]<1;
return 'Gregorian date: '+g[0]+'-'+String(g[1]).padStart(2,'0')+'-'+String(g[2]).padStart(2,'0')+(neg?' (proleptic Gregorian; pre-1582 dates were historically Julian)':'')+'\\n(1 Muharram 1 AH = 16 July 622 CE in the tabular civil reckoning.)';""",
        "example": "1 January 2000 converts to <strong>24 Ramadan 1420 AH</strong>; the epoch 1 Muharram 1 AH corresponds to 16 July 622 CE in the tabular civil reckoning.",
        "faq": [("Why can my local Hijri date differ by a day?", "Official Islamic months start on observed lunar sightings; the tabular calendar is a fixed arithmetic approximation that can differ by ±1–2 days from announcements."),
                ("What is the tabular calendar?", "A rule-based Islamic calendar: 30-year cycle with 11 leap years, used for arithmetic conversion; it keeps the same month numbering as the observed calendar."),
                ("Which Hijri year is it now?", "Late 2026 CE falls in Hijri 1448 AH under the tabular reckoning.")],
        "method": "Gregorian → Julian Day Number → tabular civil Hijri (epoch JDN 1948439; leap years where (11y+14) mod 30 < 11).",
    },
    {
        "slug": "kali-yuga-year-calculator",
        "title": "Kali Yuga Year Calculator",
        "desc": "Convert a Gregorian year to the traditional Kali era year count (Kali Yuga began 18 February 3102 BCE), used in Hindu panchangs and astronomical tradition.",
        "h1": "Kali Yuga Year Calculator",
        "hero": "Convert a Gregorian date to the traditional Kali era year count, anchored to the epoch of 18 February 3102 BCE.",
        "fields": """
<label class="fc-field" for="{s}-i0">Gregorian date<input id="{s}-i0" type="date" value="2026-12-12"></label>""",
        "js": SHARED_JS + """
const p=v.v0.split('-');if(p.length!==3)throw new Error('Pick a Gregorian date.');
const y=+p[0],m=+p[1],d=+p[2];if(!(y>=1&&y<=9999))throw new Error('Enter a CE year between 1 and 9999.');
const after=(m>2)||(m===2&&d>=18);
const kali=y+(after?3101:3100);
return 'Kali era year: '+kali+' (of the Kali Yuga)\\nYears elapsed since the traditional epoch of 18 February 3102 BCE: '+(kali-1)+'\\nRule: the Kali era year increments at the epoch day (18 February); Kali = Gregorian + 3101 afterwards, + 3100 before. Remember the BCE/CE count has no year zero.';""",
        "example": "In 2026 the running Kali era year is <strong>5127</strong> after 18 February (2026 + 3101), matching panchangs that announced Kaliyuga 5127 in 2026.",
        "faq": [("When did the Kali Yuga begin?", "Tradition (as computed in Indian astronomical texts) places its start at 18 February 3102 BCE; the era count is used in panchangs."),
                ("Is this a prophecy tool?", "No. It only converts the era year number; the duration of the Yuga is a matter of tradition, not calculation."),
                ("Why +3101 and not +3102?", "Because the BCE/CE timeline has no year zero: 3102 BCE behaves as year −3101, so a CE year Y is Kali Y + 3101 after the epoch day.")],
        "method": "Kali era year = Gregorian year + 3101 on or after 18 February (the traditional epoch day), else + 3100.",
    },
    {
        "slug": "years-since-historical-event-calculator",
        "title": "Years Since a Historical Event Calculator",
        "desc": "Count the exact years, months and days elapsed since key events of Indian and world history — independence, the Constitution, the World Wars, the Emergency, liberalisation and more.",
        "h1": "Years Since a Historical Event Calculator",
        "hero": "Pick a milestone of Indian or world history and count the exact elapsed years, months and days to any date.",
        "fields": """
<label class="fc-field" for="{s}-i0">Historical event<select id="{s}-i0">
<option value="1947-08-15">India gains independence — 15 August 1947</option>
<option value="1950-01-26">Republic of India — Constitution in force — 26 January 1950</option>
<option value="1949-11-26">Constitution of India adopted — 26 November 1949</option>
<option value="1942-08-08">Quit India Movement launched — 8 August 1942</option>
<option value="1919-04-13">Jallianwala Bagh massacre — 13 April 1919</option>
<option value="1975-06-25">Emergency declared in India — 25 June 1975</option>
<option value="1977-03-21">Emergency lifted in India — 21 March 1977</option>
<option value="1991-07-24">Economic liberalisation announced — 24 July 1991</option>
<option value="1526-04-21">First Battle of Panipat (Mughal Empire founded) — 21 April 1526</option>
<option value="1914-07-28">World War I begins — 28 July 1914</option>
<option value="1939-09-01">World War II begins — 1 September 1939</option>
<option value="1945-09-02">World War II ends — 2 September 1945</option>
<option value="1989-11-09">Berlin Wall falls — 9 November 1989</option>
</select></label>
<label class="fc-field" for="{s}-i1">As-of date<input id="{s}-i1" type="date" value="2026-12-12"></label>""",
        "js": SHARED_JS + """
const p=v.v1.split('-');if(p.length!==3)throw new Error('Pick an as-of date.');
const a=new Date(v.v0+'T00:00:00'),b=new Date(p[0],+p[1]-1,+p[2]);
if(isNaN(a)||isNaN(b))throw new Error('Enter valid dates.');
if(b<a)throw new Error('The as-of date is before the event date.');
const t=ymdDiff(a,b);
return 'From '+v.v0+' to '+p[0]+'-'+p[1]+'-'+p[2]+':\\nElapsed: '+fmtYMD(t)+'\\n(Counted in completed years, months and days, borrowing real month lengths — not total days ÷ 365.)';""",
        "example": "From 15 August 1947 to 12 December 2026 the elapsed time is <strong>79 years, 3 months and 27 days</strong> — counted with real month lengths, not an average 365-day year.",
        "faq": [("How is the elapsed time counted?", "In completed years, months and days, borrowing days from the previous month when needed — the same calendar method as the age calculator."),
                ("Can I count up to a future date?", "The as-of date must be after the event; pick an earlier date to count backwards from today."),
                ("Where do the event dates come from?", "Standard references such as Wikipedia, Britannica and india.gov.in; each date is shown next to its event in the list.")],
        "method": "Calendar difference between the event date and the as-of date, expressed in completed years, months and days.",
    },
]

HUB_LINKS = [
    ("bce-ce-year-difference-calculator", "BCE to CE Year Difference Calculator", "ईसा पूर्व / ईस्वी के वर्षों के बीच अंतर (बिना वर्ष शून्य के नियम सहित)"),
    ("vikram-samvat-gregorian-converter", "Vikram Samvat to Gregorian Converter", "विक्रम संवत् ↔ ईस्वी वर्ष परिवर्तक (+56/+57 नियम)"),
    ("shaka-samvat-gregorian-converter", "Shaka Samvat to Gregorian Converter", "भारतीय राष्ट्रीय कैलेंडर (शक संवत्) ↔ ग्रेगोरी तिथि"),
    ("hijri-gregorian-converter", "Hijri to Gregorian Converter", "हिजरी (इस्लामी) ↔ ग्रेगोरी तिथि — गणितीय तबular कैलेंडर"),
    ("kali-yuga-year-calculator", "Kali Yuga Year Calculator", "कलियुग वर्ष ↔ ईस्वी (युग 18 फरवरी 3102 ईसा पूर्व)"),
    ("years-since-historical-event-calculator", "Years Since a Historical Event Calculator", "भारतीय व विश्व इतिहास की घटनाओं से बीते वर्ष-महीने-दिन"),
]


def ld(slug, title, url, desc):
    return json.dumps({"@context": "https://schema.org", "@graph": [
        {"@type": "WebApplication", "name": title, "url": url,
         "applicationCategory": "EducationalApplication", "operatingSystem": "Any",
         "browserRequirements": "Requires JavaScript", "inLanguage": "en",
         "isAccessibleForFree": True,
         "offers": {"@type": "Offer", "price": "0", "priceCurrency": "INR"},
         "publisher": {"@type": "Organization", "name": "Friendly Calculator", "url": BASE + "/"}},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": BASE + "/"},
            {"@type": "ListItem", "position": 2, "name": "History Calculators", "item": BASE + "/calculator/history-calculators.html"},
            {"@type": "ListItem", "position": 3, "name": title, "item": url}]},
    ]}, ensure_ascii=False)


def calc_page(defn):
    s = defn["slug"]
    url = f"{BASE}/calculators/{s}.html"
    faq_html = "".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q, a in defn["faq"])
    related = " · ".join(
        f'<a href="/calculators/{c[0]}.html">{c[1]}</a>' for c in HUB_LINKS if c[0] != s)
    page = f"""<!doctype html>
<html lang="en"><head>
<meta name="google-adsense-account" content="ca-pub-7201974268016404">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="{defn['desc']}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="en" href="{url}">
<link rel="alternate" hreflang="x-default" href="{url}">
<meta property="og:type" content="article"><meta property="og:site_name" content="Friendly Calculator">
<meta property="og:title" content="{defn['title']} | Friendly Calculator">
<meta property="og:description" content="{defn['desc']}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE}/og-friendly-calculator.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{defn['title']} | Friendly Calculator">
<meta name="twitter:description" content="{defn['desc']}">
<meta name="twitter:image" content="{BASE}/og-friendly-calculator.png">
<meta name="publisher" content="Friendly Calculator">
<script type="application/ld+json">{ld(s, defn['title'], url, defn['desc'])}</script>
{GA}
<link rel="stylesheet" href="/assets/site-shell.css?v=20261130-original-simple-v1">
<link rel="stylesheet" href="/assets/site-search.css?v=1">
</head><body>
{HEADER}
<main class="fc-wrap">
<nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/calculator/site-directory.html">All Calculators</a> / <a href="/calculator/history-calculators.html">History Calculators</a> / {defn['title']}</nav>
<header class="fc-hero"><p class="fc-muted">HISTORY CALCULATOR · इतिहास कैलकुलेटर</p>
<h1>{defn['h1']}</h1>
<p class="fc-muted">{defn['hero']}</p></header>
<section class="fc-content" data-fc-native-calculator aria-labelledby="{s}-t">
<h2 id="{s}-t">Enter your values</h2>
<div class="fc-fields">{defn['fields'].replace('{s}', s)}</div>
<div class="fc-actions"><button class="fc-btn" id="{s}-go" type="button">Calculate</button></div>
<p class="fc-error" id="{s}-e" role="alert" aria-live="polite"></p>
<h3>Result</h3>
<div class="fc-result" id="{s}-r" aria-live="polite">—</div>
</section>
<section class="fc-content"><h2>Formula and method</h2><p>{defn['method']}</p>
<h2>Worked example</h2><p>{defn['example']}</p>
<h2>Important limitations</h2><p>Historical calendars involve competing traditions and reforms: dates before 1582 CE are Julian in historical records, the Hijri months officially begin on lunar observation, and the Vikram Samvat lunar new year drifts between mid-March and mid-April. Treat every result as an educational estimate and confirm dates that matter against an authoritative source such as a panchang, an official gazette or a reference encyclopaedia.</p></section>
<section class="fc-content fc-faq"><h2>Frequently asked questions</h2>{faq_html}</section>
<section class="fc-formula-source" data-fc-formula-source="v1" aria-labelledby="{s}-fs">
<h2 id="{s}-fs">Sources and verification</h2>
<p><strong>Formula or method used:</strong> {defn['method']}</p>
<p><strong>Source and verification:</strong> The calculation runs entirely in your browser from the documented rules above. See the <a href="/calculator/methodology.html">Friendly Calculator calculation methodology</a>. This page does not give legal, religious or professional advice; verify dates against the official source or panchang before relying on them.</p>
<p class="fc-source-page"><strong>Calculator:</strong> {defn['title']}. <strong>Updated:</strong> {TODAY}.</p>
</section>
<section class="fc-content"><h2>Related history calculators</h2><p>{related} · <a href="/calculator/history-calculators.html">All history calculators (इतिहास कैलकुलेटर)</a></p></section>
</main>
{FOOTER}
<script>(()=>{{'use strict';{SHARED_JS}
const els=[{",".join(f'"{s}-i{i}"' for i in range(len(defn['fields'].split('<label'))-1))}].map(i=>document.getElementById(i));
const result=document.getElementById('{s}-r'),error=document.getElementById('{s}-e');
function num(el){{const raw=el.value.trim(),n=Number(raw);return raw===''?NaN:n;}}
function str(el){{return el.value;}}
function run(){{error.textContent='';result.textContent='—';const v={{}};els.forEach((el,n)=>{{v['v'+n]=el.tagName==='SELECT'||el.type==='date'?str(el):num(el);}});try{{result.textContent=String(({defn['js']})(v));}}catch(e){{error.textContent=e&&e.message?e.message:'Enter valid inputs.';}}}}
document.getElementById('{s}-go').addEventListener('click',run);
els.forEach(el=>el.addEventListener('input',run));els.forEach(el=>el.addEventListener('change',run));run();
if(typeof gtag==='function')gtag('event','calculator_used',{{calculator_page:location.pathname,calculator_action:'calculate'}});
}})();</script>
<script src="/assets/site-shell.js?v=20261205-locale-sticky-v1" defer></script>
<script src="/assets/site-search.js?v=1" defer></script>
</body></html>"""
    return page


def hub_page():
    url = BASE + "/calculator/history-calculators.html"
    rows = "".join(
        f'<section class="fc-content"><h2><a href="/calculators/{s}.html">{t}</a></h2>'
        f'<p>{h}</p><p class="fc-muted"><a href="/calculators/{s}.html">Open calculator →</a></p></section>'
        for s, t, h in HUB_LINKS)
    return f"""<!doctype html>
<html lang="en"><head>
<meta name="google-adsense-account" content="ca-pub-7201974268016404">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="Free history and era calculators: convert Vikram Samvat, Shaka Samvat, Hijri and Kali Yuga years, count BCE/CE differences and years since milestones of Indian and world history.">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="en" href="{url}">
<link rel="alternate" hreflang="x-default" href="{url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Friendly Calculator">
<meta property="og:title" content="History &amp; Era Calculators (इतिहास कैलकुलेटर) | Friendly Calculator">
<meta property="og:description" content="Convert Indian and world history eras — Vikram Samvat, Shaka Samvat, Hijri, Kali Yuga — and count years since historic milestones.">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE}/og-friendly-calculator.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="History &amp; Era Calculators | Friendly Calculator">
<meta name="twitter:description" content="Free era converters and years-since-event calculators for Indian and world history.">
<meta name="twitter:image" content="{BASE}/og-friendly-calculator.png">
<meta name="publisher" content="Friendly Calculator">
<script type="application/ld+json">{json.dumps({"@context": "https://schema.org", "@graph": [
    {"@type": "CollectionPage", "name": "History and Era Calculators", "url": url},
    {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Home", "item": BASE + "/"},
        {"@type": "ListItem", "position": 2, "name": "History Calculators", "item": url}]},
]}, ensure_ascii=False)}</script>
{GA}
<link rel="stylesheet" href="/assets/site-shell.css?v=20261130-original-simple-v1">
<link rel="stylesheet" href="/assets/site-search.css?v=1">
</head><body>
{HEADER}
<main class="fc-wrap">
<nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/calculator/site-directory.html">All Calculators</a> / History Calculators</nav>
<header class="fc-hero"><p class="fc-muted">CALCULATOR CATEGORY · इतिहास कैलकुलेटर</p>
<h1>History &amp; Era Calculators (इतिहास कैलकुलेटर)</h1>
<p class="fc-muted">Free tools for Indian and world history: convert the Vikram Samvat, Shaka Samvat, Hijri and Kali Yuga eras, count years across the BCE/CE divide, and measure the time elapsed since historic milestones. All conversions run in your browser.</p></header>
{rows}
<section class="fc-content"><h2>Why history needs careful arithmetic</h2>
<p>Historical eras are not interchangeable labels: the Vikram Samvat year shifts at a lunar new year between mid-March and mid-April, the official Indian national calendar (Saka era) starts Chaitra 1 on 22 March, the Hijri year drifts about 11 days earlier every Gregorian year, and the BCE/CE timeline has no year zero. Each calculator on this page documents its exact rule — verify dates that matter against an official gazette, a panchang or a reference encyclopaedia.</p></section>
<section class="fc-content"><h2>More free calculators</h2>
<p>Browse the full directory of 2,000+ calculators for finance, tax, science and everyday use.</p>
<a class="btn" href="/calculator/site-directory.html">Browse all calculators</a></section>
</main>
{FOOTER}
<script src="/assets/site-shell.js?v=20261205-locale-sticky-v1" defer></script>
<script src="/assets/site-search.js?v=1" defer></script>
</body></html>"""


def main():
    made = []
    for d in CALC_DEFS:
        p = os.path.join(ROOT, "calculators", d["slug"] + ".html")
        with open(p, "w", encoding="utf-8") as f:
            f.write(calc_page(d))
        made.append(d["slug"])
    with open(os.path.join(ROOT, "calculator", "history-calculators.html"), "w", encoding="utf-8") as f:
        f.write(hub_page())
    print(json.dumps({"created": made, "hub": "calculator/history-calculators.html",
                      "total_tools": len(CALC_DEFS)}, indent=1))


if __name__ == "__main__":
    main()
