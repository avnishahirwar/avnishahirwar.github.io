#!/usr/bin/env python3
"""Quality batch 18: computed reference tables and page-specific context for calendar, era-converter and reading-plan pages. Idempotent; --check."""
import datetime as dt,html,re,sys
S,E='<!--fc-batch18:start-->','<!--fc-batch18:end-->'
D=dt.date;td=dt.timedelta
def easter(y):
    a=y%19;b,c=divmod(y,100);d,e=divmod(b,4);f=(b+8)//25;g=(b-f+1)//3;h=(19*a+b-d-g+15)%30;i,k=divmod(c,4);l=(32+2*e+2*i-h-k)%7;m=(a+11*h+22*l)//451
    mo,da=divmod(h+l-7*m+114,31);return D(y,mo,da+1)
def orth(y):
    a=y%4;b=y%7;c=y%19;d=(19*c+15)%30;e=(2*a+4*b-d+34)%7;mo,da=divmod(d+e+114,31);j=D(y,mo,da+1)
    return j+td(13 if 1900<=y<=2099 else 0)
def advent(y):
    d=D(y,11,27)
    while d.weekday()!=6:d+=td(1)
    return d
fmt=lambda d:d.strftime('%a %-d %b %Y')
Y=range(2026,2031)
def tbl(cap,head,rows):
    th=''.join('<th style="text-align:left;padding:6px;border-bottom:1px solid #d9e0e7">%s</th>'%html.escape(h) for h in head)
    tr=''.join('<tr>'+''.join('<td style="padding:6px;border-bottom:1px solid #eef1f4">%s</td>'%html.escape(str(c)) for c in r)+'</tr>' for r in rows)
    return '<div style="overflow-x:auto"><table style="width:100%%;border-collapse:collapse"><caption style="text-align:left;font-weight:700;margin:8px 0">%s</caption><thead><tr>%s</tr></thead><tbody>%s</tbody></table></div>'%(html.escape(cap),th,tr)
assert orth(2026)==D(2026,4,12) and orth(2027)==D(2027,5,2) and easter(2027)==D(2027,3,28)
P={}
P['ash-wednesday-date-calculator']=('Ash Wednesday and the forty days of Lent',
 ['Ash Wednesday opens Lent in Western Christianity. It falls 46 days before Easter, which leaves exactly forty fasting days if you leave out the six Sundays, because Sundays are traditionally not counted as days of the fast. Because Easter moves between 22 March and 25 April, Ash Wednesday can fall anywhere from 4 February to 10 March.',
  'Many churches mark the day by placing ashes on the forehead and begin a season of prayer, fasting and giving. Some Eastern churches start their Great Lent on a different day, called Clean Monday, so the date here is a Western reference.'],
 tbl('Ash Wednesday, 2026 to 2030',['Year','Easter','Ash Wednesday'],[(y,fmt(easter(y)),fmt(easter(y)-td(46))) for y in Y]),
 [('Why is Ash Wednesday 46 days before Easter?','Forty fasting days plus six Sundays, which are not counted in the fast, makes 46 days from Ash Wednesday to the day before Easter.'),('Is it a public holiday?','In most countries no, although it is observed widely by churches.')])
P['mardi-gras-date-calculator']=('Mardi Gras, Shrove Tuesday and Pancake Day',
 ['Mardi Gras, French for Fat Tuesday, is the day before Ash Wednesday, so it is 47 days before Easter. The same day is called Shrove Tuesday in English-speaking countries, where it is known for pancakes, and Carnival in many others. It marks the last day of feasting before Lent begins.',
  'Parades in New Orleans and other cities are often held over the two weeks before Mardi Gras itself, so the date you want for a festival may differ from the Tuesday in the table. In some places the festivities run to the Tuesday, in others they end earlier.'],
 tbl('Mardi Gras / Shrove Tuesday, 2026 to 2030',['Year','Easter','Mardi Gras'],[(y,fmt(easter(y)),fmt(easter(y)-td(47))) for y in Y]),
 [('What is the difference between Mardi Gras and Shrove Tuesday?','They are the same Tuesday. The names reflect different languages and customs.'),('Does the date change every year?','Yes, because it depends on Easter.')])
P['pentecost-date-calculator']=('Pentecost: counting fifty days',
 ['Pentecost comes from a Greek word meaning fiftieth. It is celebrated on the seventh Sunday after Easter, 49 days later, and remembers the coming of the Holy Spirit in Acts 2. In the Jewish calendar the same period leads to Shavuot, which gives the Christian feast its name and timing.',
  'In several European countries the following Monday, Whit Monday, is a public holiday, for example in Germany, France and Belgium. The calculator shows the Sunday, and the table below adds the Monday for planning.'],
 tbl('Pentecost Sunday and Whit Monday, 2026 to 2030',['Year','Pentecost Sunday','Whit Monday'],[(y,fmt(easter(y)+td(49)),fmt(easter(y)+td(50))) for y in Y]),
 [('Why is it called Pentecost?','The name comes from the Greek for fiftieth, which is the day count after Easter.'),('Is Whit Monday a public holiday everywhere?','No. It is a holiday in some European countries only.')])
P['advent-date-calculator']=('When Advent starts and how the church year begins',
 ['Advent is the beginning of the Western church year and starts on the first Sunday on or after 27 November, which is the Sunday closest to 30 November, St Andrew\'s Day. It has four Sundays and leads up to Christmas, and in many churches it is marked with a wreath of four candles lit one by one.',
  'Because the Sunday moves while Christmas stays on 25 December, the length of Advent varies from 22 to 28 days counting from the first Sunday to Christmas Eve. The table lists the start for the next five years.'],
 tbl('First Sunday of Advent, 2026 to 2030',['Year','Advent begins','Days until Christmas Day'],[(y,fmt(advent(y)),(D(y,12,25)-advent(y)).days) for y in Y]),
 [('Why does Advent start on different dates?','It is anchored to a Sunday, so the date shifts each year within a window of seven days.'),('Do all churches use this date?','Western churches do. Many Eastern Orthodox churches follow a Nativity fast from 15 November.')])
P['all-saints-all-souls-date-calculator']=('All Saints and All Souls: why they are two days',
 ['All Saints Day on 1 November honours all the saints, known and unknown, while All Souls Day on 2 November prays for the faithful departed. They follow each other, so many families visit graves and light candles across both days. In Mexico the related Day of the Dead is celebrated on the same days.',
  'The dates are fixed, so only the weekday changes. In some countries 1 November is a public holiday, for example in France, Italy, Austria and Poland. Some churches move the observance to the nearest Sunday, so check your parish calendar.'],
 tbl('All Saints and All Souls weekdays, 2026 to 2030',['Year','All Saints (1 Nov)','All Souls (2 Nov)'],[(y,fmt(D(y,11,1)),fmt(D(y,11,2))) for y in Y]),
 [('Are All Saints and All Souls the same?','No. All Saints honours the saints in heaven. All Souls prays for those who have died.'),('Is All Souls a public holiday?','In a few countries, yes. In most countries it is only a church observance.')])
P['orthodox-pascha-date-calculator']=('Why Orthodox Easter often differs from Western Easter',
 ['Most Eastern Orthodox churches compute Pascha using the Julian calendar and the rule that Easter must follow the Jewish Passover. Western churches use the Gregorian calendar. Today the Julian calendar is 13 days behind the Gregorian, so the Julian full moon falls later, and in many years Orthodox Easter is a week or more after the Western date. In some years they fall on the same day.',
  'The table compares both dates for the next five years. It calculates the Julian date with the standard algorithm and adds 13 days, which is correct for the years 1900 to 2099.'],
 tbl('Western Easter and Orthodox Pascha, 2026 to 2030',['Year','Western Easter','Orthodox Pascha'],[(y,fmt(easter(y)),fmt(orth(y))) for y in Y]),
 [('Do all Orthodox churches use this date?','Most do. A few churches use a revised Julian calendar for fixed feasts but still use the traditional method for Pascha.'),('Will the two Easters ever coincide?','Yes, in some years, as the table shows.')])
cyc=lambda y:'ABC'[(y-1)%3]
P['liturgical-cycle-calculator']=('Years A, B and C in the Sunday lectionary',
 ['The Roman Catholic Sunday lectionary and the Revised Common Lectionary both run on a three-year cycle. Year A mainly follows the Gospel of Matthew, Year B follows Mark with a long reading from John, and Year C follows Luke. The cycle changes on the first Sunday of Advent, not on 1 January, so a calendar year uses two letters.',
  'The planning-year convention on this page maps a calendar year to the letter in force from January until Advent. The table also shows the letter that starts at the following Advent, so you can plan sermons or readings across the year boundary.'],
 tbl('Sunday cycle by year',['Calendar year','Cycle from January','Cycle from Advent'],[(y,cyc(y),cyc(y+1)) for y in Y]),
 [('Why does the cycle change at Advent?','The church year begins at Advent, and the cycle follows the church year.'),('Which Gospel is Year C?','Luke, with John read in the Easter season in every year.')])
P['weekday-lectionary-cycle-calculator']=('Weekday readings: Year I and Year II',
 ['The Roman Catholic weekday lectionary for Ordinary Time uses a two-year cycle for the first reading, called Year I and Year II, while the Gospel reading stays the same each year. Odd-numbered calendar years use Year I and even-numbered years use Year II.',
  'Because the weekday cycle follows the calendar year and the Sunday cycle follows the church year, the two rarely line up the same way. The table shows both for planning. Other traditions use different weekday systems, so use this as a Roman Catholic reference.'],
 tbl('Weekday cycle and Sunday cycle',['Year','Weekday cycle (Ordinary Time)','Sunday cycle (January to Advent)'],[(y,'II' if y%2==0 else 'I',cyc(y)) for y in Y]),
 [('Does the Gospel reading change between Year I and II?','No. The weekday Gospel stays the same. Only the first reading changes.'),('Do Protestant churches use Year I and II?','Not in the same form. Check your own lectionary.')])
P['shaka-samvat-to-gregorian-converter']=('Shaka Samvat and the Indian national calendar',
 ['The Shaka era begins in 78 CE and is the basis of the Indian national civil calendar, adopted in 1957, whose year starts on 22 March (21 March in leap years). A simple conversion therefore subtracts 78 from a Gregorian year after the new year starts, and 79 before it.',
  'The table shows the Shaka year for the date range between 1 January and 21 March and from 22 March to 31 December, which is the part that makes a plain subtraction wrong for early-year dates. Regional Panchangs use lunar months and can place the year start on a different day.'],
 tbl('Shaka year numbers, 2026 to 2030',['Gregorian year','1 Jan to 21 Mar','From 22 Mar'],[(y,y-79,y-78) for y in Y]),
 [('Is Shaka the same as Vikram Samvat?','No. They are different eras, 135 years apart.'),('Which date does the Indian national calendar start on?','22 March, or 21 March in a Gregorian leap year.')])
P['vikram-samvat-to-gregorian-converter']=('Vikram Samvat: year numbers and new-year dates',
 ['Vikram Samvat is a Hindu lunisolar era dated from 57 BCE. A simple rule adds 57 to the Gregorian year, which gives the right number from the Chaitra new year in March or April and until the end of the Gregorian year. For the months from January until Chaitra, subtract one, so the number is Gregorian plus 56.',
  'In Gujarat and parts of western India the Vikram new year starts the day after Diwali, in October or November. For example, the new Vikram Samvat 2083 begins in the autumn of 2026 in those regions, but in March or April in North India. This is why the same Gregorian date can have different Vikram Samvat numbers depending on the region.'],
 tbl('Approximate Vikram Samvat numbers',['Gregorian year','January to Chaitra','Chaitra onward (North India)'],[(y,y+56,y+57) for y in Y]),
 [('Why are there two possible years for the same date?','Because the new year starts in different months in different regions.'),('Should I use this for ceremonies?','Use a printed Panchang or a qualified priest for ritual dates. This page gives a year number only.')])
P['buddhist-era-converter']=('Buddhist Era numbers in Thailand and elsewhere',
 ['The Buddhist Era counts years from the traditional date of the Buddha\'s parinirvana. In Thailand the civil Buddhist Era year equals the Gregorian year plus 543, and it changes on 1 January since 1941. Other Theravada countries such as Sri Lanka, Myanmar and Cambodia use different year-starts and sometimes a one-year difference.',
  'The table shows the Thai civil convention. If you are filling in a document from another country, check its own calendar, because some traditions place the year change at Vesak.'],
 tbl('Buddhist Era (Thai civil convention)',['Gregorian year','Buddhist Era year'],[(y,y+543) for y in Y]),
 [('Is the Buddhist Era the same everywhere?','No. The numbering differs by one year in some traditions.'),('When does the Thai Buddhist year change?','On 1 January for civil use.')])
def plan(title,intro,rows,head,cap,faqs):return (title,intro,tbl(cap,head,rows),faqs)
P['bible-in-90-days-calculator']=plan('Planning a Bible reading in 90 days',
 ['The Protestant Bible has 1,189 chapters, and reading all of them in 90 days is about 13.2 chapters a day. At a typical pace of about four minutes a chapter that is roughly 53 minutes daily, which is why many plans split the reading into morning and evening sessions.','The page works with printed pages, because editions differ. For a 1,200-page edition, the table shows pages per day for common plans. Choose the length that you can finish without skipping days.'],
 [(d,'%.1f'%(1200/d),'%.1f'%(1189/d)) for d in (30,60,90,180,365)],['Days','Pages per day (1,200-page edition)','Chapters per day (1,189 chapters)'],'Pace for a whole-Bible plan',
 [('Is 90 days realistic?','It can be done with about an hour a day, but many readers choose 180 or 365 days.'),('What if I miss a day?','Most plans suggest adding a little to each following day rather than starting again.')])
P['new-testament-30-days-chapter-calculator']=plan('Reading the New Testament in a month',
 ['The New Testament has 260 chapters in 27 books. Reading it in 30 days takes 8.7 chapters a day, or about 35 minutes at four minutes a chapter. A slower pace gives a gentler plan.','The table compares common durations and what each means per day.'],
 [(d,'%.1f'%(260/d),'%d min'%round(260/d*4)) for d in (30,60,90,260)],['Days','Chapters per day','About (at 4 min per chapter)'],'Pace for the 260-chapter New Testament',
 [('How many books are in the New Testament?','27, from Matthew to Revelation.'),('Does the chapter count differ between versions?','The chapter count is the same in standard editions. Verse numbering can differ slightly.')])
P['psalms-proverbs-daily-reading-calculator']=plan('Psalms and Proverbs: a daily rhythm',
 ['The book of Psalms has 150 psalms and Proverbs has 31 chapters. A classic habit reads one chapter of Proverbs each day of the month, since 31 days matches 31 chapters. Psalms can be read at five a day to finish in 30 days.','The table shows how long the combination takes at a few paces, using four minutes per psalm and two minutes per proverbs chapter as an average.'],
 [(n,150//n if 150%n==0 else '%.1f'%(150/n),'%d min'%(n*4+2)) for n in (1,2,3,5)],['Psalms per day','Days to finish Psalms','Daily time with one Proverbs chapter'],'Daily plan options',
 [('How many chapters in Proverbs?','31, which fits one for each day of a 31-day month.'),('Is four minutes per psalm right?','It is an average. Long psalms such as Psalm 119 take much longer.')])
P['dhammapada-reading-plan-calculator']=plan('Reading the Dhammapada at a steady pace',
 ['The Dhammapada is a collection of 423 verses arranged in 26 chapters, or vaggas, and is among the best-known texts of the Pali Canon. Short verses lend themselves to daily reflection rather than speed reading.','At a pace of five verses a day the whole text takes about 85 days. The table shows other options.'],
 [(d,'%.1f'%(423/d)) for d in (26,30,60,90,423)],['Days','Verses per day'],'Dhammapada pace',
 [('How many verses are there?','423 in the standard Pali edition, in 26 chapters.'),('Should I follow the chapters?','Reading one chapter at a time is a natural plan, since it gives 26 sessions.')])
P['quran-khatam-reading-plan-calculator']=plan('Planning a khatam of the Quran',
 ['A standard Madinah-style Mushaf has 604 pages and 30 juz, so finishing in 30 days means one juz, or about 20 pages, a day. During Ramadan many people read four pages after each of the five daily prayers, which gives the same total.','The table shows the daily pages for common targets. Pages differ by edition, so use the one you read from.'],
 [(d,'%.1f'%(604/d),'%.1f'%(604/d/5)) for d in (30,60,90,365)],['Days','Pages per day','Pages per prayer if split across 5 prayers'],'Quran pace (604 pages)',
 [('How many juz are there?','30, which is why a 30-day plan reads one juz a day.'),('Does every Mushaf have 604 pages?','The Madinah Mushaf does. Other printings vary.')])
P['buddhist-mala-repetition-calculator']=plan('Counting repetitions on a mala',
 ['A mala of 108 beads is common in Buddhist practice, though some use 27, 54 or 21. Total repetitions are rounds times beads, so three rounds of 108 beads make 324. Counting with the mala keeps attention on the practice.','The table shows total repetitions and an estimate of time at ten minutes a round.'],
 [(r,r*108,'%d min'%(r*10)) for r in (1,2,3,5,10)],['Rounds','Repetitions (108 beads)','Time at 10 min per round'],'Mala rounds',
 [('Why 108?','Different traditions give different explanations. The number is customary rather than a rule.'),('Can I use a shorter mala?','Yes. The page lets you set the bead count.')])
P['japa-mala-time-calculator']=plan('Planning japa sessions',
 ['In japa the repetitions are counted on the beads of a mala, usually 108 plus a head bead that is not counted. Time per round depends on speed and chanting style, so measure one round before planning many.','The table assumes ten minutes a round and shows daily and monthly totals for common targets.'],
 [(r,r*108,'%d min'%(r*10),r*108*30) for r in (1,3,5,16)],['Rounds per day','Daily repetitions','Daily time','Repetitions in 30 days'],'Japa totals',
 [('How long does one round take?','It varies from about 6 to 15 minutes. Time your own.'),('Is the head bead counted?','No. It marks the start and end of a round.')])
def block(t,paras,table,faqs):
    h='<section class="content fc-batch18" aria-labelledby="fc-b18-title"><h2 id="fc-b18-title">%s</h2>'%html.escape(t)+''.join('<p>%s</p>'%html.escape(p) for p in paras)+table
    h+='<h3>More specific questions</h3>'+''.join('<details><summary>%s</summary><p>%s</p></details>'%(html.escape(q),html.escape(a)) for q,a in faqs)
    return S+h+'</section>'+E
pending=0;check='--check' in sys.argv
for slug,(t,paras,table,faqs) in P.items():
    f='calculators/%s.html'%slug;h=open(f,encoding='utf-8').read();b=block(t,paras,table,faqs)
    n=re.sub(re.escape(S)+r'.*?'+re.escape(E),lambda m:b,h,flags=re.S) if S in h else h.replace('</main>',b+'\n</main>',1)
    if n!=h:
        pending+=1
        if not check:open(f,'w',encoding='utf-8').write(n)
if check:print('pending:',pending);sys.exit(1 if pending else 0)
print('updated',pending)
