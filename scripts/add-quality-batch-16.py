#!/usr/bin/env python3
"""Quality batch 16: page-specific reference content for the thinnest religious-calendar and giving pages.
Dates are computed (Gregorian computus), never typed by hand. Idempotent via markers. --check reports pending pages."""
import datetime as dt, html, re, sys
S,E='<!--fc-batch16:start-->','<!--fc-batch16:end-->'
D=dt.date; td=dt.timedelta
def easter(y):
    a=y%19;b,c=divmod(y,100);d,e=divmod(b,4);f=(b+8)//25;g=(b-f+1)//3;h=(19*a+b-d-g+15)%30;i,k=divmod(c,4);l=(32+2*e+2*i-h-k)%7;m=(a+11*h+22*l)//451
    mo,da=divmod(h+l-7*m+114,31);return D(y,mo,da+1)
def advent(y):
    d=D(y,11,27)
    while d.weekday()!=6:d+=td(1)
    return d
def sun_on_or_after(d):
    while d.weekday()!=6:d+=td(1)
    return d
fmt=lambda d:d.strftime('%a %-d %b %Y')
YEARS=range(2026,2031)
COLS={
 'good-friday-date-calculator':('Good Friday',lambda y:easter(y)-td(2)),
 'holy-saturday-date-calculator':('Holy Saturday',lambda y:easter(y)-td(1)),
 'maundy-thursday-date-calculator':('Maundy Thursday',lambda y:easter(y)-td(3)),
 'ascension-day-date-calculator':('Ascension Day',lambda y:easter(y)+td(39)),
 'trinity-sunday-date-calculator':('Trinity Sunday',lambda y:easter(y)+td(56)),
 'corpus-christi-date-calculator':('Corpus Christi (Thursday)',lambda y:easter(y)+td(60)),
 'christ-the-king-sunday-calculator':('Christ the King Sunday',lambda y:advent(y)-td(7)),
 'advent-season-length-calculator':('Advent starts',lambda y:advent(y)),
 'gaudete-laetare-sunday-calculator':('Gaudete Sunday (Advent 3)',lambda y:advent(y)+td(14)),
 'epiphany-date-calculator':('Epiphany',lambda y:D(y,1,6)),
 'transfiguration-sunday-calculator':('Transfiguration (6 August)',lambda y:D(y,8,6)),
 'baptism-of-the-lord-date-calculator':('Baptism of the Lord Sunday',lambda y:sun_on_or_after(D(y,1,7))),
}
def extra(slug,y):
    if slug=='advent-season-length-calculator':return str((D(y,12,24)-advent(y)).days+1)+' days'
    if slug=='gaudete-laetare-sunday-calculator':return fmt(easter(y)-td(21))
    if slug=='corpus-christi-date-calculator':return fmt(easter(y)+td(63))
    if slug=='ascension-day-date-calculator':return fmt(easter(y)+td(42))
    return None
EXTRA_HDR={'gaudete-laetare-sunday-calculator':'Laetare Sunday (Easter - 21)','advent-season-length-calculator':'Days from Advent start to 24 Dec','corpus-christi-date-calculator':'Sunday transfer (Easter + 63)','ascension-day-date-calculator':'Sunday transfer (Easter + 42)'}
T={ # slug: (heading, [paragraphs], [(q,a)])
'good-friday-date-calculator':('Good Friday: dates and local observance',
 ['Good Friday falls on the Friday before Easter Sunday and marks the crucifixion in the Christian calendar. Because Western Easter is defined as the first Sunday after the ecclesiastical full moon on or after 21 March, Easter can fall between 22 March and 25 April, so Good Friday can fall between 20 March and 23 April.',
  'In many countries Good Friday is a public holiday, including the United Kingdom, Canada, Australia, Germany and India (as a gazetted holiday). Offices, schools and some shops close, so businesses often plan leave and deliveries around the date. Dates on this page follow the Western (Gregorian) Easter. Churches that calculate Easter by the Julian calendar, such as most Eastern Orthodox churches, usually observe it on a different Friday.'],
 [('Is Good Friday always in April?','No. It is in March in some years, for example when Easter falls on 22 to 24 March. The table above shows how it moves each year.'),('Why does the date change every year?','It is tied to Easter, and Easter depends on the spring full moon and the next Sunday, so it moves within a window of about five weeks.')]),
'holy-saturday-date-calculator':('Holy Saturday: what the date means',
 ['Holy Saturday is the day between Good Friday and Easter Sunday. In the Western churches it is a day of quiet waiting, and the Easter Vigil is celebrated after nightfall, so the first liturgy of Easter belongs to the evening of this day. It is always the day before Easter, so this page simply subtracts one day from the Western Easter date.',
  'Do not confuse Holy Saturday with Easter Saturday, which is the Saturday after Easter Sunday and is a holiday in a few countries. If you are planning an event, check whether your church holds the vigil on this evening and at what time, because the start time is set locally.'],
 [('Is Holy Saturday the same as Easter Saturday?','No. Holy Saturday is the day before Easter Sunday. Easter Saturday is the day after it.'),('Is Holy Saturday a public holiday?','In most countries it is not a fixed public holiday, but some employers and a few regions treat it as a day off. Check your local calendar.')]),
'maundy-thursday-date-calculator':('Maundy Thursday: meaning and planning',
 ['Maundy Thursday is the Thursday before Easter and remembers the Last Supper. The word Maundy comes from the Latin mandatum, meaning commandment, from the words in John 13:34, "A new commandment I give to you." Many churches wash feet or hold a communion service on this evening.',
  'This page counts three days back from the Western Easter date. It opens the Easter Triduum in the Roman Catholic calendar, which runs from the evening of Maundy Thursday to Easter evening. Public holiday rules vary by country and sometimes by region, so use the date for liturgical planning and check an official calendar for workplace closures.'],
 [('Why is it called Maundy Thursday?','The name is taken from the Latin word for commandment, from the foot-washing account in John 13.'),('Is the date the same in every church?','Western churches share the date. Churches that use the Julian calendar for Easter observe it on a different day.')]),
'ascension-day-date-calculator':('Ascension Day: counting and local transfers',
 ['Ascension Day marks the ascension of Jesus forty days after Easter. Counting Easter Sunday as day one, the fortieth day is Easter plus 39 days, which is always a Thursday. That is why the calculator uses a simple 39-day offset and why the result never changes weekday.',
  'Many countries treat Ascension Thursday as a public holiday, for example Germany, France, the Netherlands and Sweden. Some Catholic dioceses move the celebration to the following Sunday, which is Easter plus 42 days, so a parish bulletin may show a different day from the traditional Thursday. The table shows both so you can match whichever your church uses.'],
 [('Why is Ascension always a Thursday?','Because it is 39 days after Easter Sunday, and 39 days is five weeks and four days, which lands on a Thursday.'),('Why does my parish show a Sunday?','Some dioceses transfer the observance to the nearest Sunday so more people can attend. The transfer column shows that date.')]),
'trinity-sunday-date-calculator':('Trinity Sunday and the weeks after Easter',
 ['Trinity Sunday is the first Sunday after Pentecost. Pentecost is 49 days after Easter, so Trinity Sunday is Easter plus 56 days. It is a Sunday that celebrates a doctrine rather than an event in the gospel story, and it opens the long season often called Ordinary Time in the Roman Catholic calendar or the season after Pentecost in several Protestant churches.',
  'Some Anglican and Lutheran traditions number the following Sundays as "after Trinity", so the date can anchor a whole stretch of the church year. The Eastern Orthodox calendar has a different arrangement for this Sunday, which is one reason the date should be read as a Western reference.'],
 [('How is Trinity Sunday related to Pentecost?','It falls exactly one week after Pentecost, which is the seventh Sunday after Easter.'),('Is it a public holiday?','Generally no. It is a Sunday observance, although churches may hold special services.')]),
'corpus-christi-date-calculator':('Corpus Christi: Thursday and Sunday dates',
 ['Corpus Christi, the Solemnity of the Most Holy Body and Blood of Christ, is traditionally held on the Thursday after Trinity Sunday, which is Easter plus 60 days. In many countries the Catholic Church allows it to be moved to the Sunday after, Easter plus 63 days, so the date a parish uses depends on where you live.',
  'It is a public holiday in several countries and regions, such as Austria, Croatia, Poland, Portugal and parts of Germany and Switzerland. If your holiday calendar lists Corpus Christi, the table below shows the traditional Thursday and the Sunday transfer side by side.'],
 [('Which date should I use for a public holiday?','Use the Thursday where the law names Corpus Christi as a holiday, and check your national or regional calendar because some places do not observe it.'),('Is Corpus Christi the same as Trinity Sunday?','No. It is the Thursday after Trinity Sunday and celebrates the Eucharist.')]),
'christ-the-king-sunday-calculator':('Christ the King Sunday and the end of the church year',
 ['Christ the King Sunday closes the Western church year and falls on the Sunday just before the first Sunday of Advent. Pope Pius XI established the feast in 1925 and placed it on the last Sunday of October. After the 1969 reform of the Roman calendar it moved to the last Sunday of the liturgical year, and several Protestant churches adopted the same Sunday.',
  'The date is found by locating Advent Sunday, which is the first Sunday on or after 27 November, and stepping back seven days. That is why the date ranges from 20 to 26 November, and why it is a useful anchor for finishing stewardship campaigns and annual reports before Advent begins.'],
 [('What date range can Christ the King Sunday fall in?','Between 20 and 26 November, one week before the first Sunday of Advent.'),('Why did the date move from October?','The 1969 Roman calendar reform moved it to the end of the church year to link it with the themes of Advent and the final judgment.')]),
'advent-season-length-calculator':('How long is Advent, and why does it change?',
 ['Advent begins on the Sunday on or after 27 November and runs to Christmas Eve, so it always contains four Sundays. Because Christmas Day is a fixed date but the weekday changes, the first Sunday of Advent moves between 27 November and 3 December. Counting both end days, the season is between 22 and 28 days long.',
  'The length matters in practical planning: an Advent that begins on 27 November leaves a full 28 days for candles, readings and community events, while one that begins on 3 December leaves just 22. The calculator counts from the first Sunday through 24 December inclusive, and the table shows the result for the next five years.'],
 [('What is the shortest possible Advent?','22 days, when Advent begins on 3 December and Christmas Eve falls on a Sunday.'),('Do all churches use the same start?','Western churches do. Many Eastern Orthodox churches keep a forty-day Nativity fast starting on 15 November instead.')]),
'gaudete-laetare-sunday-calculator':('Gaudete and Laetare: the two rose Sundays',
 ['Gaudete Sunday is the third Sunday of Advent and Laetare Sunday is the fourth Sunday of Lent. Both names are the first Latin word of the opening verse, "Rejoice". In the Roman Catholic tradition and some Anglican churches the liturgy shows a lighter tone with rose-coloured vestments, and the Advent wreath includes a rose candle.',
  'The calculator finds the first Sunday of Advent, adds 14 days for Gaudete, and subtracts 21 days from Easter for Laetare. Because Easter moves, Laetare can fall between 1 March and 4 April, while Gaudete always falls between 11 and 17 December.'],
 [('What does Gaudete mean?','It is Latin for rejoice, taken from Philippians 4:4 in the opening of the Mass.'),('Is Laetare always in March?','Usually, but it can fall in early April when Easter is late, as the date is Easter minus 21 days.')]),
'epiphany-date-calculator':('Epiphany on 6 January and where it moves',
 ['Epiphany is celebrated on 6 January, twelve days after Christmas, and remembers the visit of the Magi and, in some traditions, the baptism of Jesus. It is a fixed date, so the calculator simply shows the weekday for each year. In many Spanish-speaking countries and in Italy it is a major family holiday known as Three Kings Day.',
  'Some national churches move the observance to the Sunday between 2 and 8 January, as in the United States Catholic dioceses. Churches that follow the Julian calendar celebrate Theophany on 6 January of their own calendar, which falls on 19 January in the Gregorian calendar. The table lists the weekday so you can see when a transfer would occur.'],
 [('Is Epiphany a public holiday?','It is in countries such as Spain, Italy, Austria and Poland, but not in many others.'),('Why is Orthodox Epiphany on 19 January?','Because those churches use the Julian calendar, where 6 January falls on 19 January in the Gregorian calendar.')]),
'transfiguration-sunday-calculator':('The Transfiguration: fixed feast and Lectionary Sunday',
 ['The Transfiguration of the Lord is observed on 6 August in both the Roman Catholic and Eastern Orthodox traditions. This page uses that fixed civil date and shows the weekday for each year, which is helpful when a congregation wants to choose the nearest Sunday for a service.',
  'The Revised Common Lectionary, used by many Protestant churches, instead reads the Transfiguration on the last Sunday after Epiphany, which comes just before Lent. If your church follows that lectionary, the date will differ from the one in the table, so use the date that your own worship calendar shows.'],
 [('Is the Transfiguration always on 6 August?','In the Catholic and Orthodox calendars, yes. Some Protestant churches observe it on the last Sunday before Lent.'),('Is 6 August a public holiday?','No, it is not a general public holiday, although it is a holy day for the churches that observe it.')]),
'baptism-of-the-lord-date-calculator':('Baptism of the Lord: the Sunday rule',
 ['The Baptism of the Lord closes the Christmas season in the Roman calendar. This calculator uses the first Sunday on or after 7 January, which is the common modern rule, and the table shows it for five years.',
  'Local calendars differ. Where Epiphany is moved to a Sunday, the Baptism of the Lord may be observed on the following Monday, and the Anglican Church marks it on the Sunday after Epiphany. Check your parish or diocesan calendar if you need the date for a service.'],
 [('Why is the date a Sunday on or after 7 January?','The feast is placed on the Sunday after Epiphany, and with Epiphany on 6 January the first possible Sunday is 7 January.'),('Does the date change in Anglican churches?','They use the Sunday after Epiphany, which may differ by a week from the table in some years.')]),
}
GIV={ # slug: (heading, paragraphs, faqs)
'hindu-daan-calculator':('Daan in practice: ways to plan your giving',
 ['In Hindu tradition daan means giving without expecting a return. Familiar forms include annadaan (giving food), vidyadaan (supporting learning) and abhayadaan (giving protection or relief from fear). There is no single mandated percentage that applies to everyone, so this calculator lets you choose the share of income that fits your budget.',
  'A practical way to use the result is to split it by purpose. For example, at 5 percent of a monthly income of ₹40,000 your budget is ₹2,000 a month, or ₹24,000 a year. You could divide that between food for people in need, school fees for a child and an emergency reserve for urgent requests. The split is only an illustration, and the choice is yours. Always verify that an institution is genuine and ask for a receipt that carries its registration details.'],
 [('Does a donation reduce income tax?','Only some donations to eligible institutions can qualify, and the rules depend on the current income-tax law and the tax regime you file under. Check with a tax professional before relying on any deduction.'),('How often should I review the amount?','Many people review it once a year, or when income changes, so the percentage stays comfortable.')]),
'buddhist-dana-calculator':('Dana: generosity as a practice',
 ['In Buddhism dana, or generosity, is the first of the perfections and one of the three bases of merit along with moral conduct and meditation. Traditional forms include offerings of food, robes and lodging to monastics, and support for the community. The tradition does not set a fixed percentage, because the emphasis is on the attitude behind the giving.',
  'The calculator lets you set a share of income and shows the monthly and yearly total. As an illustration, 3 percent of ₹40,000 a month is ₹1,200, or ₹14,400 a year. Some people also add a second line for time, such as volunteering hours, since generosity is not limited to money.'],
 [('Is there a required amount for dana?','No. Teachers in different traditions stress that the intention and regularity matter more than the size.'),('Can I give time instead of money?','Yes. Many communities count service and volunteering as dana, and you can track hours separately.')]),
'christian-offering-calculator':('Tithes and offerings: reading the numbers',
 ['A tithe is traditionally a tenth of income, based on passages such as Malachi 3:10. Some denominations teach the tithe as a guide, others emphasise proportional giving as described in 2 Corinthians 9:7, which says each person should give as they have decided in their heart, not reluctantly or under compulsion.',
  'Use the percentage you choose and compare it with 10 percent. For example, a monthly income of ₹40,000 gives ₹4,000 a month at 10 percent, and ₹2,000 at 5 percent, which is ₹24,000 a year. Whatever the number, many people find it helpful to set it before the month begins and to give from the first of the income rather than the remainder.'],
 [('Is a tithe calculated on gross or net income?','Churches differ. Some teach the gross, others the net. Ask your pastor if your church has a stated practice.'),('Is this tool official church guidance?','No. It is a planning aid and does not replace guidance from your church.')]),
'jewish-tzedakah-calculator':('Tzedakah and maaser kesafim',
 ['Tzedakah means righteous giving and is understood as an obligation rather than optional charity. A widely cited guideline is maaser kesafim, giving a tenth of net income, and many sources describe giving up to a fifth (chomesh) as the upper end of what is normally recommended. Maimonides also describes eight levels of giving, with giving anonymously to an unknown recipient among the highest.',
  'To use the calculator, enter your monthly income and compare 10 percent with other percentages. At ₹40,000 a month, 10 percent is ₹4,000 a month and ₹48,000 a year. Questions about what counts as income or which causes qualify are best put to a rabbi.'],
 [('Is maaser based on gross or net income?','Opinions differ. Many halakhic sources refer to net income, so consult your rabbi.'),('What is chomesh?','It is giving a fifth, 20 percent, and is commonly cited as the limit of what a person should normally give.')]),
'jain-charity-calculator':('Dana in Jain tradition',
 ['Jain teaching describes four kinds of dana: food (ahara), medicine (aushadha), protection from fear (abhaya) and knowledge (jnana, or shastra). Giving is closely tied to aparigraha, non-possessiveness, and to compassion for all living beings, which is why many communities also support animal shelters (panjrapols).',
  'Use the calculator to set a monthly share that suits you. For example, 4 percent of a ₹40,000 monthly income is ₹1,600, or ₹19,200 a year. You might divide it among the four forms, for instance food, medicine, schooling and animal care, though the split is a personal choice.'],
 [('What are the four types of Jain dana?','Food, medicine, fearlessness or protection, and knowledge.'),('Is the amount fixed?','No. The calculator uses the percentage you enter and does not prescribe one.')]),
'sikh-dasvandh-calculator':('Dasvandh and the three Sikh principles',
 ['Dasvandh is the practice of giving one tenth of honest earnings, and it sits alongside naam japna (remembering God) and kirat karni (honest work) and vand chakna (sharing with others). The tenth is traditionally given to the gurdwara, to langar (the community kitchen) or to help people in need.',
  'The calculator uses 10 percent as a clear reference but lets you test other percentages. At ₹40,000 a month, a tenth is ₹4,000, or ₹48,000 a year. If your income varies month to month, many families set aside the tenth when the money is received.'],
 [('What does dasvandh mean?','It means a tenth, referring to giving one tenth of earnings.'),('Where can dasvandh be given?','To a gurdwara, langar or other genuine causes. Verify the organisation before you give.')]),
'sadaqah-donation-calculator':('Sadaqah, zakat and how they differ',
 ['Sadaqah is voluntary giving and has no minimum or maximum. Zakat is different: it is a fixed obligation of 2.5 percent of qualifying wealth that stays above the nisab threshold for a full lunar year. This calculator is for voluntary sadaqah planning and does not compute zakat.',
  'To plan, pick a regular amount or a percentage. For instance, 2 percent of a ₹40,000 monthly income is ₹800, or ₹9,600 a year. Because sadaqah can be a smile, time or help as well as money, treat the figure as the financial part of a wider practice.'],
 [('Is sadaqah the same as zakat?','No. Zakat is obligatory and has a fixed rate and threshold. Sadaqah is voluntary.'),('How do I calculate zakat?','Use a dedicated zakat calculator and confirm the nisab and your scholar or institution guidance.')]),
'charity-donation-goal-calculator':('Setting a donation goal that you can sustain',
 ['A donation goal works best when it is tied to something you can measure. Decide the amount you want to give in a year and divide it by 12 to see the monthly commitment. For instance, a yearly goal of ₹24,000 is ₹2,000 a month, which is 5 percent of a ₹40,000 monthly income.',
  'If you want to give a lump sum for a cause, working backwards from the target date shows how much to save each month. Keep a small buffer so the plan survives a lean month. Check that each charity is registered and ask for a receipt for your records.'],
 [('How do I choose a goal?','Start from what you can give without strain, then adjust upward as income grows.'),('Should I give monthly or yearly?','Monthly giving suits steady income. A yearly lump sum suits irregular income. The calculator shows both.')]),
}
def block(title,paras,faqs,table=None):
    h='<section class="content fc-batch16" aria-labelledby="fc-b16-title"><h2 id="fc-b16-title">'+html.escape(title)+'</h2>'
    h+=''.join('<p>'+html.escape(p)+'</p>' for p in paras)
    if table:h+=table
    h+='<h3>More specific questions</h3>'+''.join('<details><summary>'+html.escape(q)+'</summary><p>'+html.escape(a)+'</p></details>' for q,a in faqs)
    return S+h+'</section>'+E
def tbl(slug):
    name,fn=COLS[slug];ex=extra(slug,2026);hdr=EXTRA_HDR.get(slug)
    r='<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse"><caption style="text-align:left;font-weight:700;margin:8px 0">'+html.escape(name)+', 2026 to 2030 (Western Gregorian calendar)</caption><thead><tr><th style="text-align:left;padding:6px;border-bottom:1px solid #d9e0e7">Year</th><th style="text-align:left;padding:6px;border-bottom:1px solid #d9e0e7">'+html.escape(name)+'</th>'+('<th style="text-align:left;padding:6px;border-bottom:1px solid #d9e0e7">'+html.escape(hdr)+'</th>' if hdr else '')+'</tr></thead><tbody>'
    for y in YEARS:
        r+='<tr><td style="padding:6px;border-bottom:1px solid #eef1f4">%d</td><td style="padding:6px;border-bottom:1px solid #eef1f4">%s</td>'%(y,fmt(fn(y)))+('<td style="padding:6px;border-bottom:1px solid #eef1f4">%s</td>'%extra(slug,y) if hdr else '')+'</tr>'
    return r+'</tbody></table></div><p class="muted" style="font-size:.9rem">Dates are computed with the standard Gregorian Easter algorithm. Local churches may transfer or move observances.</p>'
pending=0;check='--check' in sys.argv
items=[(s,T[s][0],T[s][1],T[s][2],tbl(s)) for s in T]+[(s,)+GIV[s]+(None,) for s in GIV]
for slug,title,paras,faqs,table in items:
    f='calculators/%s.html'%slug;h=open(f,encoding='utf-8').read()
    b=block(title,paras,faqs,table);re_=re.compile(re.escape(S)+r'.*?'+re.escape(E),re.S)
    n=re_.sub(lambda m:b,h) if S in h else h.replace('</main>',b+'\n</main>',1)
    if n!=h:
        pending+=1
        if not check:open(f,'w',encoding='utf-8').write(n)
if check:print('pending:',pending);sys.exit(1 if pending else 0)
print('updated',pending)
