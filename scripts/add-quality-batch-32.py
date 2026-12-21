#!/usr/bin/env python3
"""Batch 32: deeper worked content for card payoff, square yards, erf, profit/loss, age difference and percentage difference. Idempotent; --check."""
import datetime as dt,html,math,re,sys
S,E='<!--fc-batch32:start-->','<!--fc-batch32:end-->'
def ind(x,d=0):
    s=format(round(x,d),'.%df'%d);neg=s.startswith('-');s=s.lstrip('-');ip,_,fp=s.partition('.')
    if len(ip)>3:
        h,t=ip[:-3],ip[-3:];p=[]
        while len(h)>2:p.insert(0,h[-2:]);h=h[:-2]
        if h:p.insert(0,h)
        ip=','.join(p)+','+t
    return ('-' if neg else '')+ip+('.'+fp if fp else '')
R=lambda x:'₹'+ind(x)
def emi(P,r,n):
    i=r/1200;return P*i*(1+i)**n/((1+i)**n-1)
def tbl(cap,head,rows):
    th=''.join('<th style="text-align:left;padding:6px;border-bottom:1px solid #d9e0e7">%s</th>'%html.escape(h) for h in head)
    tr=''.join('<tr>'+''.join('<td style="padding:6px;border-bottom:1px solid #eef1f4">%s</td>'%html.escape(str(c)) for c in r)+'</tr>' for r in rows)
    return '<div style="overflow-x:auto"><table style="width:100%%;border-collapse:collapse"><caption style="text-align:left;font-weight:700;margin:8px 0">%s</caption><thead><tr>%s</tr></thead><tbody>%s</tbody></table></div>'%(html.escape(cap),th,tr)
NOTE='Figures are illustrations with the assumptions stated, not offers or advice; check the current rate or rule with your bank, employer or the official source.'
P={}
def add(slug,title,desc,h,paras,table,faqs):P[slug]=(title,desc,h,paras,table,faqs)






def dec(x,n=4):return ('%.*f'%(n,x)).rstrip('0').rstrip('.')
def payoff(B,apr,pay):
    r=apr/1200
    if pay<=B*r:return None
    n=-math.log(1-r*B/pay)/math.log(1+r);return n
def ydm(a,b):
    y=b.year-a.year;m=b.month-a.month;d=b.day-a.day
    if d<0:
        m-=1;pm=b.month-1 or 12;py=b.year if b.month>1 else b.year-1
        d+=(dt.date(py+(pm==12),pm%12+1,1)-dt.date(py,pm,1)).days
    if m<0:y-=1;m+=12
    pl=lambda n,w:'%d %s%s'%(n,w,'' if n==1 else 's');return pl(y,'year')+' '+pl(m,'month')+' '+pl(d,'day')
rows=[]
for p in (2000,3000,5000,10000):
    n=payoff(50000,36,p);rows.append((R(p),'never (payment below monthly interest)' if n is None else '%d months'%math.ceil(n),'–' if n is None else R(p*n-50000)))
add('credit-card-payment-calculator','Credit Card Payment Calculator – Payoff Time and Interest','Months to pay off a card balance: n = −ln(1 − r×B ÷ P) ÷ ln(1 + r). Examples for ₹50,000 at 36% a year with different monthly payments.',
 'How long a credit card balance takes to pay off',['If you stop spending on the card and pay a fixed amount each month, the number of months to clear a balance B at monthly rate r (APR ÷ 12) with payment P is n = −ln(1 − r × B ÷ P) ÷ ln(1 + r). The payment must be larger than the monthly interest r × B, or the balance never falls.','At 36% a year the monthly rate is 3%, so ₹50,000 costs ₹1,500 interest a month. A payment of ₹2,000 barely reduces the balance, while ₹10,000 clears it in about 6 months. The total interest is the total paid minus the original balance.','Paying only the minimum due keeps the balance alive for years. Real cards may add fees, change rates or compute interest daily, so treat the figures as estimates and check your statement for exact terms.'],
 tbl('₹50,000 balance at 36% a year',['Monthly payment','Months to clear','Approx. total interest'],rows),
 [('Why does a low payment never clear the balance?','If it is less than the monthly interest, the balance grows or stays flat.'),('How is the monthly rate found?','Divide the annual rate by 12.'),('Does paying more save interest?','Yes, a higher payment shortens the time and the total interest.'),('Is this exact for my card?','No. Fees, daily interest and new purchases change the real result.')])
add('square-yards-calculator','Square Yards Calculator – Area Conversion and Examples','Square yards: 1 sq yd = 9 sq ft = 0.8361 m². Table for room and plot sizes, and how to find area from length and width in yards.',
 'Working out area in square yards',['A square yard is the area of a square one yard (3 feet) on each side. It equals 9 square feet and about 0.836127 square metres. To get the area in square yards, multiply length by width in yards. If dimensions are in feet, multiply them and divide by 9.','Square yards are common for carpets, flooring, turf and plot sizes in some regions. A room 12 ft by 15 ft is 180 sq ft, which is 20 square yards. To convert to square metres, multiply square yards by 0.836127; to convert square metres to square yards, multiply by 1.19599.','Add a margin for waste when buying materials, typically 5 to 10%, because cuts and patterns use more than the room area.'],
 tbl('Square yards in other units',['Square yards','Square feet','Square metres'],[(dec(y),dec(y*9),dec(y*0.83612736,2)) for y in (1,10,20,50,100,200)]),
 [('How many square feet in a square yard?','9.'),('How do I convert square metres to square yards?','Multiply by 1.19599.'),('How do I get area from feet?','Multiply length by width in feet and divide by 9.'),('How much extra should I buy?','Often 5 to 10% for waste, depending on the material.')])
add('error-function-calculator','Error Function Calculator – erf(x) Values and Uses','The error function erf(x) = (2/√π)∫₀ˣ e^(−t²)dt. Table of erf and erfc for x from 0 to 3, with its link to the normal distribution.',
 'What the error function is',['The error function erf(x) = (2 ÷ √π) × ∫ from 0 to x of e^(−t²) dt. It is an odd function, so erf(−x) = −erf(x), and it rises from 0 at x = 0 towards 1 as x grows. The complementary error function is erfc(x) = 1 − erf(x).','It is closely tied to the normal distribution. For a standard normal variable, the probability that Z is below z is Φ(z) = ½ × (1 + erf(z ÷ √2)). For example, erf(1) ≈ 0.8427, so Φ(√2) ≈ 0.9214.','The function has no closed form, so it is computed numerically. It appears in probability, statistics, heat diffusion and signal processing.'],
 tbl('erf and erfc values',['x','erf(x)','erfc(x)'],[('%g'%x,'%.6f'%math.erf(x),'%.6f'%math.erfc(x)) for x in (0,0.25,0.5,1,1.5,2,3)]),
 [('What is erf(0)?','0.'),('What does erf approach for large x?','1.'),('How does erf relate to the normal CDF?','Φ(z) = ½(1 + erf(z/√2)).'),('Is erf odd or even?','Odd: erf(−x) = −erf(x).')])
add('profit-loss-calculator','Profit and Loss Calculator – Percentage Formulas and Examples','Profit % = (selling price − cost price) ÷ cost price × 100. Examples for profit, loss, margin versus markup, and finding the selling price for a target profit.',
 'Profit, loss and percentage on cost',['Profit = selling price − cost price when positive; loss = cost price − selling price when the selling price is lower. Profit percent and loss percent are both measured on the cost price: profit % = profit ÷ cost price × 100.','To set a selling price for a target profit, multiply the cost by (1 + profit % ÷ 100). A cost of 800 with a 25% profit target gives a selling price of 1,000. Margin is different from markup: margin is profit ÷ selling price, which for the same sale is 20% while the markup on cost is 25%.','Remember to include all costs, such as shipping and tax, in the cost price, or the profit will be overstated.'],
 tbl('Profit and loss examples',['Cost','Selling price','Result','Percent on cost'],[(ind(c),ind(sp),('Profit ' if sp>=c else 'Loss ')+ind(abs(sp-c)),'%s%%'%dec(abs(sp-c)/c*100,2)) for c,sp in ((800,1000),(500,450),(1200,1500),(250,200),(40,50))]),
 [('Is profit percent on cost or on selling price?','Usually on cost; margin is the version on selling price.'),('How do I find the selling price for 20% profit?','Multiply the cost by 1.20.'),('What is the difference between markup and margin?','Markup is profit over cost; margin is profit over selling price.'),('Which costs count?','All costs of making and selling the item.')])
add('age-difference-calculator','Age Difference Calculator – Years, Months and Days Between Two Dates','Age difference between two birth dates in years, months and days. Worked examples, how borrowing days works and why month lengths matter.',
 'Calculating the gap between two ages',['The age difference between two people is the time between their dates of birth. Subtract the later date from the earlier one in years, months and days: if the day difference is negative, borrow the length of a month; if the months are negative, borrow a year.','Month lengths vary, so a result expressed in months and days can depend on the method. The table uses the length of the month before the later date. Calendar and leap years are handled correctly.','For a quick figure, you can also use whole years (the difference in birth years, adjusted if the birthday has not yet occurred) or total days between the dates.'],
 tbl('Examples',['Born','Born','Difference'],[(a.isoformat(),b.isoformat(),ydm(a,b)) for a,b in ((dt.date(1990,3,15),dt.date(1993,8,20)),(dt.date(1985,12,5),dt.date(1988,2,1)),(dt.date(2000,1,20),dt.date(2002,3,1)),(dt.date(1975,6,10),dt.date(1980,6,10)))]),
 [('How do I find the age gap?','Subtract the birth dates in years, months and days.'),('Why can months and days vary?','Months have different lengths, so methods differ slightly.'),('Do leap years matter?','They affect the exact number of days between dates.'),('Is a whole-year figure enough?','For most uses yes; use days for exact figures.')])
add('percentage-difference-calculator','Percentage Difference Calculator – Formula and Examples','Percentage difference = |a − b| ÷ ((a + b) ÷ 2) × 100. Examples comparing two values, and how it differs from percentage change.',
 'Percentage difference versus percentage change',['Percentage difference compares two values when neither is the clear starting point: |a − b| ÷ ((a + b) ÷ 2) × 100. It divides by the average of the two values, so the answer is the same whichever you list first. Comparing 50 and 70 gives 20 ÷ 60 = 33.3%.','Percentage change is different: (new − old) ÷ old × 100 uses the old value as the base. From 50 to 70 that is 40%. Use difference for two comparable measurements (such as two test results) and change when something moved over time from a known start.','The result is never negative, since it uses the absolute gap. If one value is zero the percentage difference is 200%, which signals that the measure is not meaningful for that pair.'],
 tbl('Percentage difference examples',['Value A','Value B','Difference','Percent change A to B'],[(a,b,'%s%%'%dec(abs(a-b)/((a+b)/2)*100,2),'%s%%'%dec((b-a)/a*100,2)) for a,b in ((50,70),(100,120),(8,10),(250,200),(40,60))]),
 [('Does the order of the values matter?','No. Percentage difference is symmetric.'),('When should I use percentage change?','When there is a clear old and new value.'),('Why divide by the average?','So neither value is favoured as the base.'),('Can the result exceed 100%?','Yes, up to a maximum of 200%.')])

def block(t,paras,table,faqs):
    h='<section class="content fc-batch32" aria-labelledby="fc-b32-title"><h2 id="fc-b32-title">%s</h2>'%html.escape(t)+''.join('<p>%s</p>'%html.escape(p) for p in paras)+table
    return S+h+'<h3>More specific questions</h3>'+''.join('<details><summary>%s</summary><p>%s</p></details>'%(html.escape(q),html.escape(a)) for q,a in faqs)+'</section>'+E
pending=0;check='--check' in sys.argv;missing=[]
for slug,(title,desc,t,paras,table,faqs) in P.items():
    f='calculators/%s.html'%slug
    try:h=open(f,encoding='utf-8').read()
    except FileNotFoundError:missing.append(slug);continue
    b=block(t,paras,table,faqs)
    n=re.sub(re.escape(S)+r'.*?'+re.escape(E),lambda m:b,h,flags=re.S) if S in h else h.replace('</main>',b+'\n</main>',1)
    n=re.sub(r'<title>.*?</title>','<title>%s</title>'%html.escape(title+(' | Friendly Calculator' if len(title+' | Friendly Calculator')<=65 else '')),n,count=1,flags=re.S)
    n=re.sub(r'(<meta name="description" content=")[^"]*(")',lambda m:m.group(1)+html.escape(desc,quote=True)+m.group(2),n,count=1)
    n=re.sub(r'<meta name="robots" content="noindex,follow(,max-image-preview:large)?"[^>]*>','<meta name="robots" content="index,follow,max-image-preview:large">',n)
    if n!=h:
        pending+=1
        if not check:open(f,'w',encoding='utf-8').write(n)
if missing:print('missing',missing)
if check:print('pending:',pending);sys.exit(1 if pending else 0)
print('updated',pending,'of',len(P))
