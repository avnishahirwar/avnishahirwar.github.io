#!/usr/bin/env python3
"""Batch 24: worked examples for salary, gold-loan LTV, prepay-vs-invest and mortgage pages. Idempotent; --check."""
import datetime as dt,html,re,sys
S,E='<!--fc-batch24:start-->','<!--fc-batch24:end-->'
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



G=lambda x:'£'+format(round(x),',')
add('salary-hike-calculator','Salary Hike Calculator – New Salary and Hike % Examples','Salary hike calculator: new salary = old × (1 + hike%). Examples on a ₹6 lakh salary at 5% to 20%, plus how to find the hike % from two salaries.',
 'Salary hike formula with examples',['New salary = current salary × (1 + hike% ÷ 100). Hike % = (new − old) ÷ old × 100. A rise from ₹6,00,000 to ₹7,20,000 is a 20% hike.','The table shows gross figures before tax and deductions; your take-home changes by less than the gross hike once tax slabs and PF apply.'],
 tbl('Hike on ₹6,00,000 a year',['Hike','New yearly','New monthly','Yearly increase'],[('%d%%'%h,R(600000*(1+h/100)),R(600000*(1+h/100)/12),R(600000*h/100)) for h in (5,10,15,20)]),
 [('Is a 10% hike a good raise?','It depends on inflation and market pay for your role; compare it with the current inflation rate and offers elsewhere.'),('Is the hike on CTC or on take-home?','Usually on CTC, so take-home rises by a different amount.')])
add('salary-to-hourly-calculator','Salary to Hourly Calculator – Annual Pay to Hourly Rate','Convert annual salary to an hourly rate: hourly = yearly pay ÷ (52 weeks × hours per week). Examples for ₹6, 12 and 24 lakh at 40 and 48 hours.',
 'Converting salary to an hourly rate',['Hourly rate = annual salary ÷ (weeks worked × hours per week). With 52 weeks and 40 hours that is 2,080 working hours a year; with 48 hours it is 2,496. Unpaid leave or fewer weeks raises the hourly figure.','The result is gross pay; it ignores tax, bonus and benefits.'],
 tbl('Hourly rate from annual pay',['Annual salary','40 h a week','48 h a week'],[(R(a),'₹%.0f'%(a/2080),'₹%.0f'%(a/2496)) for a in (600000,1200000,2400000)]),
 [('How many working hours are in a year?','About 2,080 at 40 hours a week for 52 weeks.'),('Should paid holidays be counted?','Counting them gives the effective hourly rate on paid time; excluding them gives the rate per hour actually worked.')])
add('gold-loan-ltv','Gold Loan LTV Calculator – Loan-to-Value and Price Fall','Gold loan LTV = loan ÷ gold value. See the loan at 60%, 70% and 75% LTV on ₹1 lakh of gold and how far gold can fall before the loan equals its value.',
 'Loan-to-value on a gold loan',['LTV = loan amount ÷ value of the gold × 100. If your gold is valued at ₹1,00,000 and you borrow ₹75,000, the LTV is 75%. Gold would have to fall by 25% before the loan equals the gold value, which is why a lower LTV is safer.','Maximum LTV is set by regulation and by the lender, and both can change; confirm the current limit and how the lender values purity and weight.'],
 tbl('₹1,00,000 of gold (illustrative valuation)',['LTV','Loan','Price fall until loan = value'],[('%d%%'%l,R(100000*l/100),'%d%%'%(100-l)) for l in (60,70,75)]),
 [('Does a higher LTV mean a bigger loan?','Yes, for the same gold, but with a thinner safety margin if prices fall.'),('Who values the gold?','The lender, based on purity and net weight after deducting stones.')])
def fv(P,r,y):return P*(1+r/1200)**(12*y)
add('loan-prepayment-vs-investment-calculator','Loan Prepayment vs Investment – Which Earns More?','Prepay a loan or invest the money? Compare ₹5 lakh used to prepay an 8.5% loan with the same amount invested at 6%, 8% and 10% for 10 years.',
 'Prepay or invest: the comparison',['Prepaying a loan earns a certain return equal to the loan rate, because the interest you stop paying compounds in your favour. Investing may earn more or less, with risk. In the table, ₹5,00,000 either clears loan balance at 8.5% (monthly compounding) or is invested at the stated return for 10 years.','Figures are pre-tax and ignore tax benefits on loan interest and tax on investment gains, which can tilt the result. Returns shown are assumptions, not forecasts.'],
 tbl('₹5,00,000 over 10 years',['Choice','Value after 10 years'],[('Prepay at 8.5% loan rate',R(fv(500000,8.5,10)))]+[('Invest at %d%%'%r,R(fv(500000,r,10))) for r in (6,8,10)]),
 [('Which is safer?','Prepayment is a guaranteed saving; investment returns vary.'),('Can I do both?','Yes. Many people prepay part and invest the rest, based on loan rate and risk comfort.')])
def mpay(P,r,n):
    i=r/1200;return P*i/(1-(1+i)**-n)
add('mortgage-calculator','Mortgage Calculator – Repayment Examples at Different Rates','Mortgage calculator: monthly repayment and total interest on a £250,000, 25-year repayment mortgage at 4%, 5% and 6%.',
 'Monthly mortgage payment: worked example',['For a repayment mortgage, payment = P × i ÷ (1 − (1 + i)^−n) with i the monthly rate and n the number of months. On £250,000 over 25 years the payment and total interest rise quickly as the rate rises.','Rates and terms vary by lender and change over time; these are illustrations and exclude fees, insurance and taxes.'],
 tbl('£250,000 over 25 years',['Rate','Monthly payment','Total interest'],[('%d%%'%r,G(mpay(250000,r,300)),G(mpay(250000,r,300)*300-250000)) for r in (4,5,6)]),
 [('What is the difference between repayment and interest-only?','Repayment pays off the loan over the term; interest-only pays only interest and leaves the balance owed.'),('Does a longer term lower the payment?','Yes, but you pay more interest in total.')])

def block(t,paras,table,faqs):
    h='<section class="content fc-batch24" aria-labelledby="fc-b24-title"><h2 id="fc-b24-title">%s</h2>'%html.escape(t)+''.join('<p>%s</p>'%html.escape(p) for p in paras)+table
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
