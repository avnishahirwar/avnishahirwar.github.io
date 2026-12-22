#!/usr/bin/env python3
"""Batch 34: "check it by hand" and common-mistake sections for SIP, GST, BMI, age and FD pages. Keeps existing titles and descriptions. Idempotent; --check."""
import datetime as dt,html,math,re,sys
S,E='<!--fc-batch34:start-->','<!--fc-batch34:end-->'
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






def ydm(a,b):
    y=b.year-a.year;m=b.month-a.month;d=b.day-a.day
    if d<0:
        m-=1;pm=b.month-1 or 12;py=b.year if b.month>1 else b.year-1
        d+=(dt.date(py+(pm==12),pm%12+1,1)-dt.date(py,pm,1)).days
    if m<0:y-=1;m+=12
    pl=lambda n,w:'%d %s%s'%(n,w,'' if n==1 else 's')
    return pl(y,'year')+' '+pl(m,'month')+' '+pl(d,'day')

def dec(x,n=4):return ('%.*f'%(n,x)).rstrip('0').rstrip('.')
def sipfv(P,r,y):
    i=r/1200;n=12*y;return P*((1+i)**n-1)/i*(1+i)
add('sip-calculator','','', 'Check a SIP result by hand and avoid common mistakes',['A SIP result can be checked with one formula. For a monthly investment P at an annual return r, put i = r ÷ 12 ÷ 100 and n = months. With payments at the start of each month, future value = P × ((1 + i)^n − 1) ÷ i × (1 + i). If the payments are at month end, drop the last factor (1 + i). Calculators differ on this, so two tools can show slightly different answers for the same input.','The return you type in is an assumption, not a promise. Equity funds move up and down, so a 12% input does not mean 12% every year. Compare a few rates (for example 8%, 10% and 12%) to see a range rather than one number.','Three mistakes are common: entering the annual rate as a monthly rate, forgetting that the amount invested is only P × n (the rest is growth), and ignoring inflation. The table shows ₹5,000 a month at three assumed rates.'],
 tbl('₹5,000 a month (payments at the start of each month)',['Years','At 8%','At 10%','At 12%'],[('%d'%y,R(sipfv(5000,8,y)),R(sipfv(5000,10,y)),R(sipfv(5000,12,y))) for y in (5,10,15,20)]),
 [('Why do two SIP calculators show different answers?','They may assume payments at the start or end of the month, or compound differently.'),('How much of the final value is my own money?','Only the monthly amount × the number of months; the rest is assumed growth.'),('Is the return guaranteed?','No. The rate is an assumption used for planning.'),('Should I adjust for inflation?','Yes, a future value in rupees buys less than the same amount today.')])
add('gst-calculator','','', 'Check a GST result by hand and common mistakes',['To add GST, multiply the price by (1 + rate ÷ 100): ₹1,000 at 18% becomes ₹1,180. To remove GST from a GST-inclusive price, divide by (1 + rate ÷ 100), not subtract the rate: ₹1,180 ÷ 1.18 = ₹1,000, whereas subtracting 18% of 1,180 gives ₹967.60, which is wrong.','The most frequent mistake is using the wrong base. GST is charged on the pre-tax price, so a GST-inclusive figure has to be divided back. For intra-state sales the tax is split equally into CGST and SGST (9% and 9% at an 18% rate); for inter-state sales it is charged as IGST at the full rate.','Rates depend on the product or service and can change, so confirm the rate with the official GST rate schedule. The table works through ₹1,000 at common slab rates as an illustration.'],
 tbl('₹1,000 base price',['Rate','GST amount','Total','CGST + SGST'],[('%d%%'%r,R(1000*r/100),R(1000+1000*r/100),'%s + %s'%(R(1000*r/200),R(1000*r/200))) for r in (5,12,18,28)]),
 [('How do I remove GST from an inclusive price?','Divide by 1 plus the rate as a decimal.'),('What is the CGST and SGST split?','Half each of the total rate for sales within one state.'),('When is IGST charged?','On sales between states, at the full rate.'),('Where do I find the right rate?','In the official GST rate schedule for your item.')])
add('bmi-calculator','','', 'Check a BMI result by hand and read it carefully',['BMI is weight in kilograms divided by height in metres squared. A person who weighs 70 kg and is 1.75 m tall has BMI = 70 ÷ (1.75 × 1.75) = 70 ÷ 3.0625 = 22.9. A frequent mistake is using centimetres for height, which gives a tiny number; convert centimetres to metres first.','The World Health Organization groups adult BMI as under 18.5 (underweight), 18.5 to 24.9 (normal), 25 to 29.9 (overweight) and 30 or more (obese). Some guidance for Asian populations uses lower cut-offs for risk, so a doctor may interpret the same number differently.','BMI does not measure body fat or muscle, and it is not a diagnosis. It does not apply in the same way to children, pregnant women or very muscular people. Use it as a screening figure and speak to a doctor about your health. The table shows BMI for a few heights and weights.'],
 tbl('BMI examples',['Height','Weight','BMI'],[('%s m'%h,'%d kg'%w,'%.1f'%(w/h/h)) for h,w in ((1.60,55),(1.60,70),(1.75,70),(1.75,90),(1.85,80))]),
 [('How do I calculate BMI?','Weight in kg divided by height in metres squared.'),('Does BMI measure body fat?','No, it is only a weight-for-height index.'),('Is BMI valid for children?','Children use age-based charts, not adult cut-offs.'),('Is a high BMI always unhealthy?','Not necessarily; muscle mass and other factors matter, so ask a doctor.')])
add('age-calculator','','', 'Check an age calculation by hand',['To work out an age, subtract the birth date from the current date in years, months and days. If the current day of the month is smaller than the birth day, borrow the number of days in the previous month; if the month is smaller, borrow a year. Born 15 March 1990, on 10 June 2026 the age is 36 years, 2 months and 26 days (borrowing 31 days from May).','Leap years add a day on 29 February, and people born on that day usually celebrate on 28 February or 1 March in non-leap years, depending on local rules. Total days lived is a separate figure: it is the number of days between the two dates, not 365 times the years.','Check the answer by adding the age back to the birth date; you should land on today. The table lists examples calculated with the same borrowing rule.'],
 tbl('Age on 10 June 2026',['Date of birth','Age'],[(d.isoformat(),ydm(d,dt.date(2026,6,10))) for d in (dt.date(1990,3,15),dt.date(2000,2,29),dt.date(1985,12,31),dt.date(2010,6,10))]),
 [('How do I calculate my age?','Subtract the birth date from today in years, months and days, borrowing as needed.'),('What about 29 February birthdays?','Rules vary; many people count 28 February or 1 March in other years.'),('Is total days the same as years × 365?','No, leap years and the exact months change it.'),('How can I check the result?','Add the age to the birth date and see if you get today.')])
add('fd-calculator','','', 'Check a fixed deposit result by hand',['A bank FD usually compounds interest quarterly, so maturity = P × (1 + r ÷ 400)^(4 × years) with r in percent. ₹1,00,000 at 7% for 5 years: 1,00,000 × (1.0175)^20 ≈ ₹1,41,478. Some banks pay interest out each period instead of compounding, which gives a smaller maturity but regular income.','Rates differ by bank, tenure and customer type and change often, so the 6%, 7% and 8% used here are only illustrations. Interest is taxable and a bank may deduct TDS above a limit, so the amount you keep can be lower. Check the bank website for its current rates and rules.','A common mistake is comparing a quarterly-compounded rate with a simple rate. To compare, work out the effective yearly rate: (1 + r ÷ 400)^4 − 1.'],
 tbl('₹1,00,000 with quarterly compounding',['Years','At 6%','At 7%','At 8%'],[('%d'%y,R(100000*(1+6/400)**(4*y)),R(100000*(1+7/400)**(4*y)),R(100000*(1+8/400)**(4*y))) for y in (1,3,5,10)]),
 [('How often is FD interest compounded?','Often quarterly, but it depends on the bank and the scheme.'),('Is FD interest taxable?','Yes, and TDS may apply above the limits.'),('Why do two FD calculators differ?','Compounding frequency and tenure rounding can differ.'),('How do I compare two FD rates?','Convert them to the effective yearly rate.')])

def block(t,paras,table,faqs):
    h='<section class="content fc-batch34" aria-labelledby="fc-b34-title"><h2 id="fc-b34-title">%s</h2>'%html.escape(t)+''.join('<p>%s</p>'%html.escape(p) for p in paras)+table
    return S+h+'<h3>More specific questions</h3>'+''.join('<details><summary>%s</summary><p>%s</p></details>'%(html.escape(q),html.escape(a)) for q,a in faqs)+'</section>'+E
pending=0;check='--check' in sys.argv;missing=[]
for slug,(title,desc,t,paras,table,faqs) in P.items():
    f='calculators/%s.html'%slug
    try:h=open(f,encoding='utf-8').read()
    except FileNotFoundError:missing.append(slug);continue
    b=block(t,paras,table,faqs)
    n=re.sub(re.escape(S)+r'.*?'+re.escape(E),lambda m:b,h,flags=re.S) if S in h else h.replace('</main>',b+'\n</main>',1)
    if 0:n=re.sub(r'<title>.*?</title>','<title>%s</title>'%html.escape(title+(' | Friendly Calculator' if len(title+' | Friendly Calculator')<=65 else '')),n,count=1,flags=re.S)
    if 0:n=re.sub(r'(<meta name="description" content=")[^"]*(")',lambda m:m.group(1)+html.escape(desc,quote=True)+m.group(2),n,count=1)
    n=re.sub(r'<meta name="robots" content="noindex,follow(,max-image-preview:large)?"[^>]*>','<meta name="robots" content="index,follow,max-image-preview:large">',n)
    if n!=h:
        pending+=1
        if not check:open(f,'w',encoding='utf-8').write(n)
if missing:print('missing',missing)
if check:print('pending:',pending);sys.exit(1 if pending else 0)
print('updated',pending,'of',len(P))
