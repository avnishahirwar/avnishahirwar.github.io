#!/usr/bin/env python3
"""Batch 25: worked examples for pages with Search Console demand (business loan, Canada GST/HST, credit card, salary, acres). Idempotent; --check."""
import datetime as dt,html,re,sys
S,E='<!--fc-batch25:start-->','<!--fc-batch25:end-->'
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




from math import log
def cc_months(B,m,p):
    i=m/100
    if p<=B*i:return None
    return -log(1-B*i/p)/log(1+i)
add('business-loan-emi-calculator','Business Loan EMI Calculator – EMI and Total Interest Examples','Business loan EMI calculator: EMI and total interest on a ₹10 lakh loan at 15% for 1, 3 and 5 years, with the formula and a note on fees.',
 'Business loan EMI: worked example',['EMI = P × r × (1 + r)^n ÷ ((1 + r)^n − 1) with r the monthly rate and n the months. Unsecured business loans usually cost more than secured ones, so the rate matters a lot over a longer tenure.','Lenders may add a processing fee and other charges that raise the real cost beyond the EMI table. Rates here are illustrations, not offers.'],
 tbl('₹10,00,000 at 15% a year',['Tenure','EMI','Total interest'],[('%d years'%y,R(emi(1000000,15,y*12)),R(emi(1000000,15,y*12)*y*12-1000000)) for y in (1,3,5)]),
 [('Is a shorter tenure better?','It lowers total interest but raises the monthly EMI; choose what your cash flow can carry.'),('Is business loan interest tax deductible?','Interest on a loan used for business is generally an allowable expense; confirm with a tax professional.')])
add('canada-gst-hst-calculator','Canada GST/HST Calculator – Add or Remove Tax Examples','Canada GST/HST calculator: add 5% GST or 13% HST (Ontario) to a price, or remove it from a total, with worked examples.',
 'Adding and removing GST/HST',['To add tax, multiply the pre-tax price by (1 + rate). To remove it from a tax-inclusive total, divide by (1 + rate). The federal GST is 5%; HST combines the federal and provincial parts and is 13% in Ontario.','Rates differ by province and can change, so check the Canada Revenue Agency for the province you are in.'],
 tbl('Tax on common prices',['Pre-tax price','5% GST','13% HST (Ontario)','Total at 13%'],[('$%d'%p,'$%.2f'%(p*0.05),'$%.2f'%(p*0.13),'$%.2f'%(p*1.13)) for p in (20,100,250,1000)]),
 [('How do I remove HST from a total?','Divide by 1.13 for 13% HST; for $113 the pre-tax price is $100.'),('Is GST the same everywhere in Canada?','The federal 5% is, but provinces add their own taxes or use HST.')])
add('credit-card-minimum-due-calculator','Credit Card Minimum Due Calculator – Payoff Time and Interest','Credit card minimum due calculator: one month of interest on ₹50,000 and how long a fixed ₹2,500 payment takes at 3.5% a month.',
 'What paying only the minimum costs',['Minimum due is a small share of the outstanding balance (often about 5%, set by the issuer). The rest carries interest, typically a few percent a month, and GST is charged on that interest.','Assumption: 3.5% a month on the unpaid balance (about 42% a year), shown for illustration. Check your statement for your card\'s real rate.'],
 tbl('One month on a ₹50,000 balance paying 5% minimum',['Item','Amount'],[('Minimum due (5%)',R(2500)),('Unpaid balance',R(47500)),('Interest for the month (3.5%)',R(47500*0.035)),('GST on that interest (18%)',R(47500*0.035*0.18))])+tbl('Months to clear ₹50,000 paying a fixed amount each month',['Monthly payment','Months to clear'],[(R(p),'%.0f'%(cc_months(50000,3.5,p)+0.5)) for p in (2500,5000,10000)]),
 [('Does paying the minimum avoid late fees?','Usually yes, but interest still applies on the full balance.'),('What is the best way to clear a card balance?','Pay the full statement amount by the due date; otherwise pay as much above the minimum as you can.')])
add('credit-card-interest-calculator','Credit Card Interest Calculator – Monthly Interest Examples','Credit card interest calculator: interest on ₹50,000 unpaid at 3%, 3.5% and 3.99% a month for 1, 3 and 6 months, compounded monthly.',
 'How credit card interest builds up',['Unpaid card balances are charged interest each month and the interest is added to what you owe, so it compounds. Balance after n months = balance × (1 + monthly rate)^n.','The table assumes no repayments and no fees and shows only the interest; GST at 18% on interest and any late fees come on top. Rates are illustrations.'],
 tbl('Interest on ₹50,000 left unpaid',['Monthly rate','1 month','3 months','6 months'],[('%.2f%%'%r,R(50000*((1+r/100)**1-1)),R(50000*((1+r/100)**3-1)),R(50000*((1+r/100)**6-1))) for r in (3,3.5,3.99)]),
 [('Is there an interest-free period?','Usually only if you pay the full statement amount by the due date.'),('Do cash advances cost more?','Often yes, as interest starts immediately and a fee may apply.')])
add('annual-to-monthly-salary-calculator','Annual to Monthly Salary Calculator – Yearly Pay Breakdown','Convert annual salary to monthly, weekly and daily pay: monthly = annual ÷ 12. Examples for ₹6, 12 and 24 lakh before tax.',
 'From annual salary to monthly pay',['Monthly gross = annual salary ÷ 12; weekly = annual ÷ 52; daily = annual ÷ 365 (calendar days). These are gross figures: income tax, PF and other deductions come off, and part of CTC may be paid as a bonus or benefits, so take-home differs.'],
 tbl('Gross pay from an annual figure',['Annual','Monthly','Weekly','Daily'],[(R(a),R(a/12),R(a/52),R(a/365)) for a in (600000,1200000,2400000)]),
 [('Is monthly salary just annual divided by 12?','Gross, yes. Take-home is lower after deductions and depends on how your CTC is structured.'),('Why is my payslip lower than this?','Tax, PF, professional tax and insurance are deducted from gross pay.')])
add('acres-to-square-miles-calculator','Acres to Square Miles Calculator – Conversion Table','Convert acres to square miles: square miles = acres ÷ 640. Conversion table for 1, 10, 100, 640 and 1,000 acres.',
 'Acres to square miles',['One square mile is exactly 640 acres, so square miles = acres ÷ 640 and acres = square miles × 640. A section of land in the US survey system is one square mile, or 640 acres.'],
 tbl('Acres to square miles',['Acres','Square miles'],[(ind(a),'%.4f'%(a/640)) for a in (1,10,100,320,640,1000)]),
 [('How many acres are in a square mile?','640 acres.'),('How many square feet are in an acre?','43,560 square feet.')])

def block(t,paras,table,faqs):
    h='<section class="content fc-batch25" aria-labelledby="fc-b25-title"><h2 id="fc-b25-title">%s</h2>'%html.escape(t)+''.join('<p>%s</p>'%html.escape(p) for p in paras)+table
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
