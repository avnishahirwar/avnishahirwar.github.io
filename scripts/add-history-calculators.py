#!/usr/bin/env python3
"""Generate original history calculators (static pages + inline JS using assets/history-core.js). Worked examples are computed here
independently of the browser code and checked against the page in tests. Idempotent: overwrites its own pages. --check compares."""
import html,json,re,sys,datetime as dt
T=open('calculators/bc-to-ad-calculator.html',encoding='utf-8').read()
CSS=re.search(r'<style>(body\{font.*?)</style>',T,re.S).group(1)
TRUST=re.search(r'(<style>\.fc-trust.*?</aside>)',T,re.S).group(1)
TODAY='15 December 2026'
F=lambda a:a//1
def gj(y,m,d):
    a=(14-m)//12;y2=y+4800-a;m2=m+12*a-3
    return d+(153*m2+2)//5+365*y2+y2//4-y2//100+y2//400-32045
def jj(y,m,d):
    a=(14-m)//12;y2=y+4800-a;m2=m+12*a-3
    return d+(153*m2+2)//5+365*y2+y2//4-32083
def fj(J,jul):
    f=J+1401 if jul else J+1401+(((4*J+274277)//146097)*3)//4-38
    e=4*f+3;g=(e%1461)//4;h=5*g+2;D=(h%153)//5+1;M=((h//153+2)%12)+1;Y=e//1461-4716+(12+2-M)//12;return Y,M,D
DN=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];MN=['January','February','March','April','May','June','July','August','September','October','November','December']
wd=lambda J:DN[(J+1)%7]
def lab(y):return '%d BCE'%(1-y) if y<=0 else '%d CE'%y
def dl(y,m,d):return '%d %s %s'%(d,MN[m-1],lab(y)) if y<=0 else '%d %s %d'%(d,MN[m-1],y)
def tbl(cap,head,rows):
    th=''.join('<th>%s</th>'%html.escape(h) for h in head);tr=''.join('<tr>'+''.join('<td>%s</td>'%html.escape(str(c)) for c in r)+'</tr>' for r in rows)
    return '<div class="table-wrap"><table class="chart"><caption>%s</caption><thead><tr>%s</tr></thead><tbody>%s</tbody></table></div>'%(html.escape(cap),th,tr)
def page(slug,title,h1,desc,intro,form,js,body,faqs,sources,related):
    url='https://friendlycalculator.in/calculators/%s.html'%slug
    ld=json.dumps({"@context":"https://schema.org","@graph":[{"@type":"WebApplication","name":h1,"url":url,"applicationCategory":"EducationalApplication","operatingSystem":"Any","offers":{"@type":"Offer","price":"0","priceCurrency":"INR"}},{"@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faqs]}]},ensure_ascii=False)
    fq=''.join('<details><summary>%s</summary><p>%s</p></details>'%(html.escape(q),html.escape(a)) for q,a in faqs)
    rel=' · '.join('<a href="/calculators/%s.html">%s</a>'%(s,html.escape(n)) for s,n in related)
    d=html.escape(desc,quote=True);t=html.escape(title+(' | Friendly Calculator' if len(title+' | Friendly Calculator')<=65 else ''),quote=True)
    return ('<!doctype html><html lang="en"><head><style id="fc-render-guard">html{display:block!important}html:not(.fc-embed-mode),body{visibility:visible!important}</style>'
    '<meta name="google-adsense-account" content="ca-pub-7201974268016404"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    '<title>%s</title><meta name="description" content="%s"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="%s">'
    '<link rel="stylesheet" href="/assets/site-shell.css"><link rel="stylesheet" href="/assets/site-chrome.css?v=1"><style>%s</style>'
    '<meta property="og:type" content="website"><meta property="og:site_name" content="Friendly Calculator"><meta property="og:title" content="%s"><meta property="og:description" content="%s"><meta property="og:url" content="%s">'
    '<meta property="og:image" content="https://friendlycalculator.in/og-friendly-calculator.png"><meta property="og:image:alt" content="Friendly Calculator — online calculators and practical tools">'
    '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="%s"><meta name="twitter:description" content="%s">'
    '<meta name="twitter:image" content="https://friendlycalculator.in/og-friendly-calculator.png"><meta name="twitter:image:alt" content="Friendly Calculator — online calculators and practical tools">'
    '<script type="application/ld+json">%s</script><link rel="icon" type="image/png" sizes="96x96" href="/favicon-96.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#101c2c">'
    '<script src="/assets/fc-cmp.js?v=20261208-cmp-v1" defer></script><meta name="publisher" content="Friendly Calculator"></head>'
    '<body><main><nav><a href="/">Home</a> / <a href="/calculator/history-calculators.html">History Calculators</a> / %s</nav>'
    '<header><p class="muted">HISTORY · इतिहास</p><h1>%s</h1><p>%s</p></header>'
    '<section class="panel"><h2>Calculator</h2><form id="fc-form" class="fields" onsubmit="return false">%s</form><button id="calculate" type="button">Calculate</button><div id="result" aria-live="polite">Enter the details, then select Calculate.</div></section>'
    '%s<section class="content"><h2>Frequently asked questions</h2>%s</section>'
    '<section class="content"><h2>Sources and verification</h2><p>%s</p><p>Worked examples on this page were computed separately from the calculator code and are re-checked by an automated test. Found a problem? <a href="/calculator/contact.html">Report an error</a>. See the <a href="/calculator/methodology.html">calculation methodology</a>. <strong>Reviewed:</strong> %s.</p></section>'
    '<section class="content"><h2>Related history calculators</h2><p>%s</p></section></main>%s'
    '<script src="/assets/history-core.js"></script><script>(()=>{const H=window.FCH,$=id=>document.getElementById(id),out=$("result");%s$("calculate").addEventListener("click",run);$("fc-form").addEventListener("change",run);try{run()}catch(e){}})();</script>'
    '<script src="/assets/site-shell.js?v=20261212-share-bar-v1" defer></script></body></html>')%(t,d,url,CSS,t,d,url,t,d,ld,html.escape(h1),html.escape(h1),html.escape(intro),form,body,fq,sources,TODAY,rel,TRUST,js)
MONTHS=''.join('<option value="%d">%s</option>'%(i+1,m) for i,m in enumerate(MN))
def era(id,sel='ce'):return '<label>Era <select id="%s"><option value="bce"%s>BCE / BC</option><option value="ce"%s>CE / AD</option></select></label>'%(id,' selected' if sel=='bce' else '',' selected' if sel=='ce' else '')
PAGES={}
# 1 Julian <-> Gregorian
ex=[('Last Julian day before the Gregorian reform',1,1582,10,4),('Russian "October" Revolution (Julian 25 Oct 1917)',1,1917,10,25),('Britain and colonies: last Julian day before the 1752 switch',1,1752,9,2),('Columbus first landfall (Julian 12 Oct 1492)',1,1492,10,12)]
rows=[]
for n,_,y,m,d in ex:
    J=jj(y,m,d);g=fj(J,False);rows.append((n,dl(y,m,d)+' (Julian)',dl(*g)+' (Gregorian)',wd(J)))
off=[]
for y,m,d in [(1500,1,1),(1582,10,5),(1700,3,1),(1800,3,1),(1900,3,1),(2026,1,1)]:
    off.append((dl(y,m,d)+' Gregorian',gj(y,m,d)-jj(y,m,d)))
body1='<section class="content"><h2>How the conversion works</h2><p>Both calendars are converted through the <strong>Julian Day Number</strong>, a continuous count of days used by astronomers. A Julian-calendar date and a Gregorian-calendar date that fall on the same day share one Julian Day Number, so converting is two steps: date to day number in the source calendar, then day number to date in the target calendar. The Julian calendar adds a leap day every 4 years; the Gregorian calendar, introduced by Pope Gregory XIII, skips the leap day in century years not divisible by 400. That is why the gap between them grows.</p><h3>Worked examples</h3>'+tbl('Julian dates converted to Gregorian',['Event','Julian date','Gregorian date','Weekday'],rows)+'<h3>How big is the gap?</h3>'+tbl('Days the Gregorian date is ahead of the Julian date',['On this Gregorian date','Gap in days'],off)+'<h3>Limitations</h3><ul><li>Dates are converted with the proleptic rules: the Gregorian calendar is extended backwards before its 1582 introduction, and the Julian calendar is applied to every year as a regular 4-year cycle (the early Roman calendar before 8 CE had irregular leap years).</li><li>Countries adopted the Gregorian calendar at different times: much of Catholic Europe in 1582, Britain and its colonies in 1752, Russia in 1918, Greece in 1923. A source may quote old-style or new-style dates; check which one it uses.</li><li>Years are astronomical in the calculation (1 BCE is year 0); the form takes ordinary BCE and CE years.</li></ul></section>'
js1='''function run(){const y=Number($("y").value),m=Number($("m").value),d=Number($("d").value),e=$("e").value,dir=$("dir").value;
if(!Number.isInteger(y)||y<1||y>9999){out.textContent="Enter a year from 1 to 9999.";return}
const Y=H.astro(y,e),src=dir==="jg"?true:false;if(!H.valid(Y,m,d,src)){out.textContent="That date does not exist in the "+(src?"Julian":"Gregorian")+" calendar.";return}
const J=src?H.jJDN(Y,m,d):H.gJDN(Y,m,d),t=H.fromJDN(J,!src),lab=(a)=>a.d+" "+H.MN[a.m-1]+" "+H.label(a.y).replace(/ CE$/,"");
out.innerHTML='<p class="big">'+lab(t)+' ('+(src?"Gregorian":"Julian")+')</p><table class="rt"><tbody><tr><th scope="row">Input</th><td>'+d+" "+H.MN[m-1]+" "+H.label(Y).replace(/ CE$/,"")+" ("+(src?"Julian":"Gregorian")+')</td></tr><tr><th scope="row">Weekday</th><td>'+H.DN[H.weekday(J)]+'</td></tr><tr><th scope="row">Julian Day Number</th><td>'+J+'</td></tr><tr><th scope="row">Gap between calendars</th><td>'+Math.abs(H.gJDN(Y,m,d)-H.jJDN(Y,m,d))+' days</td></tr></tbody></table>'}
'''
form1='<label class="wide">Direction <select id="dir"><option value="jg">Julian → Gregorian</option><option value="gj">Gregorian → Julian</option></select></label><label>Year <input id="y" type="number" min="1" max="9999" step="1" value="1917"></label>'+era('e')+'<label>Month <select id="m">'+MONTHS.replace('value="10"','value="10" selected')+'</select></label><label>Day <input id="d" type="number" min="1" max="31" step="1" value="25"></label>'
PAGES['julian-to-gregorian-date-converter']=dict(title='Julian to Gregorian Date Converter – Old Style to New Style Dates',h1='Julian to Gregorian Date Converter',desc='Convert dates between the Julian and Gregorian calendars, with the weekday, Julian Day Number and the day gap, plus worked examples for 1582, 1752 and 1917.',intro='Convert any date between the Julian (old style) and Gregorian (new style) calendars, handy for reading historical sources such as the October Revolution or the British calendar change of 1752.',form=form1,js=js1,body=body1,
 faqs=[('Why did the calendars drift apart?','The Julian year is 365.25 days, slightly longer than the solar year. The Gregorian reform of 1582 removed 10 days and dropped three leap days every 400 years to correct this.'),('What happened to the days that were skipped?','In countries that adopted the Gregorian calendar in 1582, Thursday 4 October was followed by Friday 15 October. Britain went from 2 September to 14 September in 1752.'),('Does "old style" always mean Julian?','Usually yes. Check whether a quoted date is old style (Julian) or new style (Gregorian), and whether the source also moved the start of the year to 1 January.')],
 sources='Algorithms follow the standard Julian Day Number formulas for the Julian and Gregorian calendars (Richards, in the Explanatory Supplement to the Astronomical Almanac). Adoption dates are those commonly cited in histories of the Gregorian calendar reform.',related=[('day-of-week-for-historical-date-calculator','Day of the Week for a Historical Date'),('bce-ce-year-difference-calculator','BCE to CE Year Difference'),('years-since-historical-event-calculator','Years Since a Historical Event')])
# 3 reign length
def ymd(a,b):
    months=(b[0]-a[0])*12+(b[1]-a[1])
    if b[2]<a[2]:months-=1
    t=(a[1]-1)+months;ny=a[0]+t//12;nm=t%12+1
    def dim(y,m):
        leap=(y%4==0 and y%100!=0) or y%400==0
        return [31,29 if leap else 28,31,30,31,30,31,31,30,31,30,31][m-1]
    nd=min(a[2],dim(ny,nm));days=gj(*b)-gj(ny,nm,nd);return months//12,months%12,days,gj(*b)-gj(*a)
rl=[('Queen Victoria (accession 20 Jun 1837, death 22 Jan 1901)',(1837,6,20),(1901,1,22)),('Louis XIV of France (accession 14 May 1643, death 1 Sep 1715)',(1643,5,14),(1715,9,1)),('Queen Elizabeth II (accession 6 Feb 1952, death 8 Sep 2022)',(1952,2,6),(2022,9,8))]
rows=[]
for n,a,b in rl:
    y,m,d,tt=ymd(a,b);rows.append((n,'%d years, %d months, %d days'%(y,m,d),'{:,}'.format(tt),y+1))
body3='<section class="content"><h2>How reign length is counted</h2><p>The calculator subtracts the accession date from the end date in the Gregorian calendar, counting whole years, then whole months, then leftover days. The "regnal year" shows the year of the reign the end date falls in, counting the accession anniversary as the start of a new regnal year (the first year of a reign is regnal year 1).</p><h3>Worked examples</h3>'+tbl('Well-documented reigns',['Ruler and dates','Reign length','Total days','Final regnal year'],rows)+'<h3>Limitations</h3><ul><li>For ancient rulers (for example the Mauryan or Gupta kings) historians disagree on dates by several years, and many sources use the Julian calendar. Enter approximate dates only to get an approximate answer.</li><li>Regnal-year systems differ: some start counting at accession, others at the next New Year, and some rulers had co-regencies or interrupted reigns.</li></ul></section>'
js3='''function dt(p){const y=Number($("y"+p).value),m=Number($("m"+p).value),d=Number($("d"+p).value),Y=H.astro(y,$("e"+p).value);return{y:Y,m:m,d:d,ok:Number.isInteger(y)&&y>=1&&y<=9999&&H.valid(Y,m,d,false)}}
function run(){const a=dt("a"),b=dt("b");if(!a.ok||!b.ok){out.textContent="Enter valid dates (years 1–9999).";return}
if(H.gJDN(b.y,b.m,b.d)<H.gJDN(a.y,a.m,a.d)){out.textContent="The end date must be after the accession date.";return}
const r=H.ymd(a,b);out.innerHTML='<p class="big">'+r.years+' years, '+r.months+' months, '+r.days+' days</p><table class="rt"><tbody><tr><th scope="row">Total days</th><td>'+r.totalDays.toLocaleString("en-IN")+'</td></tr><tr><th scope="row">Regnal year at the end date</th><td>'+(r.years+1)+'</td></tr><tr><th scope="row">Accession weekday</th><td>'+H.DN[H.weekday(H.gJDN(a.y,a.m,a.d))]+'</td></tr></tbody></table>'}
'''
form3='<fieldset class="dur wide"><legend>Accession</legend><label>Year <input id="ya" type="number" min="1" max="9999" step="1" value="1837"></label>'+era('ea').replace('<label>Era','<label>Era')+'<label>Month <select id="ma">'+MONTHS.replace('value="6"','value="6" selected')+'</select></label><label>Day <input id="da" type="number" min="1" max="31" step="1" value="20"></label></fieldset><fieldset class="dur wide"><legend>End of reign</legend><label>Year <input id="yb" type="number" min="1" max="9999" step="1" value="1901"></label>'+era('eb')+'<label>Month <select id="mb">'+MONTHS.replace('value="1"','value="1" selected')+'</select></label><label>Day <input id="db" type="number" min="1" max="31" step="1" value="22"></label></fieldset>'
PAGES['reign-length-calculator']=dict(title='Reign Length Calculator – How Long Did a King or Queen Rule?',h1='Reign Length Calculator',desc='Calculate the length of a reign in years, months and days from the accession and end dates, with the regnal year and well-documented worked examples.',intro='Enter the accession and end dates of any ruler (BCE or CE) to get the exact length of the reign and the regnal year reached.',form=form3,js=js3,body=body3,
 faqs=[('How is a regnal year counted?','Regnal year 1 starts on the accession date; the next regnal year starts on its first anniversary.'),('Can I use it for ancient Indian kings?','Yes for an approximate result, but dates for rulers such as Ashoka or Chandragupta Maurya are debated, so treat the answer as indicative.'),('Does it handle the Julian calendar?','No. Dates are treated as Gregorian. Convert Julian dates first with the Julian to Gregorian converter.')],
 sources='Reign dates in the examples are widely documented: Queen Victoria (20 June 1837–22 January 1901), Louis XIV (14 May 1643–1 September 1715) and Queen Elizabeth II (6 February 1952–8 September 2022).',related=[('julian-to-gregorian-date-converter','Julian to Gregorian Converter'),('years-since-historical-event-calculator','Years Since a Historical Event'),('bce-ce-year-difference-calculator','BCE to CE Year Difference')])
# 4 day of week historical
dw=[('India gains independence',(1947,8,15),False),('Constitution of India comes into force',(1950,1,26),False),('Fall of the Bastille',(1789,7,14),False),('Moon landing (Apollo 11)',(1969,7,20),False),('Columbus first landfall (Julian)',(1492,10,12),True)]
rows=[]
for n,(y,m,d),jl in dw:
    J=jj(y,m,d) if jl else gj(y,m,d);rows.append((n,dl(y,m,d)+(' (Julian)' if jl else ''),wd(J)))
body4='<section class="content"><h2>How the weekday is found</h2><p>The date is converted to a Julian Day Number, and the weekday follows from the remainder when that number plus one is divided by 7 (0 = Sunday). The seven-day week has run without a break through the 1582 and 1752 calendar changes, so the Julian and Gregorian versions of the same day fall on the same weekday.</p><h3>Worked examples</h3>'+tbl('Weekdays of well-known dates',['Event','Date','Weekday'],rows)+'<h3>Limitations</h3><ul><li>Choose the calendar your source uses: the same day has different dates in each calendar before 1918 in some countries.</li><li>Dates before about 45 BCE use the proleptic Julian calendar, which may differ from the calendars people actually used then.</li></ul></section>'
js4='''function run(){const y=Number($("y").value),m=Number($("m").value),d=Number($("d").value),Y=H.astro(y,$("e").value),jl=$("cal").value==="julian";
if(!Number.isInteger(y)||y<1||y>9999||!H.valid(Y,m,d,jl)){out.textContent="That date does not exist in the selected calendar.";return}
const J=jl?H.jJDN(Y,m,d):H.gJDN(Y,m,d),o=H.fromJDN(J,!jl),n=Date.UTC(2026,11,15)/864e5+2440587.5|0;
out.innerHTML='<p class="big">'+H.DN[H.weekday(J)]+'</p><table class="rt"><tbody><tr><th scope="row">Date</th><td>'+d+" "+H.MN[m-1]+" "+H.label(Y).replace(/ CE$/,"")+" ("+(jl?"Julian":"Gregorian")+')</td></tr><tr><th scope="row">Same day in the other calendar</th><td>'+o.d+" "+H.MN[o.m-1]+" "+H.label(o.y).replace(/ CE$/,"")+" ("+(jl?"Gregorian":"Julian")+')</td></tr><tr><th scope="row">Days since that date (to 15 Dec 2026)</th><td>'+(2461390-J).toLocaleString("en-IN")+'</td></tr></tbody></table>'}
'''
form4='<label class="wide">Calendar <select id="cal"><option value="gregorian">Gregorian</option><option value="julian">Julian</option></select></label><label>Year <input id="y" type="number" min="1" max="9999" step="1" value="1947"></label>'+era('e')+'<label>Month <select id="m">'+MONTHS.replace('value="8"','value="8" selected')+'</select></label><label>Day <input id="d" type="number" min="1" max="31" step="1" value="15"></label>'
PAGES['day-of-week-for-historical-date-calculator']=dict(title='Day of the Week for a Historical Date – What Weekday Was It?',h1='Day of the Week for a Historical Date',desc='Find the weekday of any historical date in the Julian or Gregorian calendar, for example 15 August 1947 was a Friday, with the same day in the other calendar.',intro='Find out which day of the week a historical date fell on, in either the Gregorian or the Julian calendar.',form=form4,js=js4,body=body4,
 faqs=[('What day of the week was 15 August 1947?','Friday.'),('Do the Julian and Gregorian calendars share weekdays?','Yes. The weekly cycle was never interrupted, so a given day has the same weekday in both calendars.'),('Why choose a calendar?','Before the adoption of the Gregorian calendar a country used the Julian one, so a historical source may give the Julian date.')],
 sources='Weekday computed from the Julian Day Number (weekday = (JDN + 1) mod 7, Sunday = 0), as in standard astronomical references.',related=[('julian-to-gregorian-date-converter','Julian to Gregorian Converter'),('years-since-historical-event-calculator','Years Since a Historical Event'),('reign-length-calculator','Reign Length Calculator')])
# 5 Indian eras
eras=[('Vikram Samvat (Chaitra-based, North India)',57,'The year number changes at the lunar new year in March–April; Gujarat starts it at Diwali.'),('Shaka Samvat (Indian national calendar)',-78,'The national calendar year starts on 22 March (23 March in a Gregorian leap year).'),('Kali Yuga era',3101,'Counted from the epoch of 18 February 3102 BCE, as on the existing Kali Yuga calculator.'),('Buddhist Era (Theravada, Thai reckoning)',543,'Thailand changes the year on 1 January; some traditions change it at Vesak.'),('Bengali San (Bangabda)',-593,'The year starts on about 14 April.'),('Gupta era (traditional reckoning)',-319,'Epoch of 319–320 CE; historians quote the year of the first Gupta king Chandragupta I.'),('Kollam era (Malayalam calendar)',-824,'The year starts in mid-August (Chingam).')]
rows=[(n,'%d'%(2026+o),'%d'%(2026+o-1)) for n,o,_ in eras]
body5='<section class="content"><h2>Why every era gives two possible years</h2><p>An era year number changes on that era\'s own new year, not on 1 January. A Gregorian year therefore overlaps two years of any other era. The calculator shows the era year both <strong>after</strong> that era\'s new year and <strong>before</strong> it within the Gregorian year you enter, rather than guessing the exact day.</p><h3>Example for 2026 CE</h3>'+tbl('Era years for the Gregorian year 2026',['Era','After the era\'s new year','Before it'],rows)+'<h3>Era notes</h3><ul>'+''.join('<li><strong>%s:</strong> %s</li>'%(html.escape(n),html.escape(t)) for n,o,t in eras)+'</ul><h3>Limitations</h3><ul><li>Offsets are the standard ones used in panchangs and reference books; regional calendars can differ by a year.</li><li>For exact conversions of a full date use the dedicated Vikram, Shaka, Kali Yuga, Buddhist Era and Hijri converters.</li></ul></section>'
js5='''const E=[["Vikram Samvat (Chaitra-based)",57],["Shaka Samvat (national calendar)",-78],["Kali Yuga era",3101],["Buddhist Era (Thai reckoning)",543],["Bengali San",-593],["Gupta era (traditional)",-319],["Kollam era (Malayalam)",-824]];
function run(){const y=Number($("y").value);if(!Number.isInteger(y)||y<1||y>3000){out.textContent="Enter a CE year from 1 to 3000.";return}
out.innerHTML='<p class="big">Year '+y+' CE in Indian and Asian eras</p><div class="table-wrap"><table class="rt"><thead><tr><th>Era</th><th>After its new year</th><th>Before it</th></tr></thead><tbody>'+E.map(e=>'<tr><td>'+e[0]+'</td><td>'+(y+e[1])+'</td><td>'+(y+e[1]-1)+'</td></tr>').join("")+'</tbody></table></div>'}
'''
form5='<label>Gregorian (CE) year <input id="y" type="number" min="1" max="3000" step="1" value="2026"></label>'
PAGES['indian-eras-year-converter']=dict(title='Indian Eras Year Converter – Vikram, Shaka, Kali Yuga, Buddhist Era',h1='Indian Eras Year Converter',desc='See any Gregorian year in Vikram Samvat, Shaka Samvat, Kali Yuga, Buddhist Era, Bengali San, Gupta and Kollam eras at a glance, with the before- and after-new-year values.',intro='One table for many eras: enter a Gregorian year and see the matching year in the main Indian and Asian historical eras.',form=form5,js=js5,body=body5,
 faqs=[('Why are two years shown for each era?','Each era changes its year number on its own new year, so one Gregorian year overlaps two years of the era.'),('Is Vikram Samvat 57 years ahead of the Gregorian calendar?','Yes, after its new year (57 years ahead), and 56 years ahead before it.'),('Which converter is exact?','Use the dedicated converters for a full date. This table gives the era years for a whole Gregorian year.')],
 sources='Era offsets follow the standard conversions in Indian calendar references (for example the Indian Astronomical Ephemeris and Calendar Reform Committee report of 1957 for the Shaka national calendar).',related=[('vikram-samvat-to-gregorian-converter','Vikram Samvat Converter'),('shaka-samvat-to-gregorian-converter','Shaka Samvat Converter'),('kali-yuga-year-calculator','Kali Yuga Year Calculator'),('buddhist-era-converter','Buddhist Era Converter'),('hijri-gregorian-converter','Hijri to Gregorian Converter')])
chg=0;check='--check' in sys.argv
for slug,p in PAGES.items():
    out=page(slug,p['title'],p['h1'],p['desc'],p['intro'],p['form'],p['js'],p['body'],p['faqs'],p['sources'],p['related'])
    f='calculators/%s.html'%slug
    try:cur=open(f,encoding='utf-8').read()
    except FileNotFoundError:cur=''
    if cur!=out:
        chg+=1
        if not check:open(f,'w',encoding='utf-8').write(out)
if check:print('pending',chg);sys.exit(1 if chg else 0)
print('written',chg,'of',len(PAGES))
