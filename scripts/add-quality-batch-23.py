#!/usr/bin/env python3
"""Batch 23: worked examples for more high-demand India finance pages and the basic calculator. Idempotent; --check."""
import datetime as dt,html,re,sys
S,E='<!--fc-batch23:start-->','<!--fc-batch23:end-->'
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


def sched_prepay(P,r,n,k,X):
    i=r/1200;e=emi(P,r,n);bal=P;tot=0;m=0
    while bal>0.5 and m<n*2:
        m+=1;it=bal*i;pr=min(e-it,bal);bal-=pr;tot+=it
        if m==k:bal-=X
        if bal<0:bal=0
    return m,tot,e
m0,i0,e0=sched_prepay(5000000,8.5,240,0,0)
m1,i1,_=sched_prepay(5000000,8.5,240,36,500000)
add('loan-prepayment-calculator','Loan Prepayment Calculator – Interest Saved Example','Loan prepayment calculator: see how a part-prepayment after 3 years cuts tenure and interest on a ₹50 lakh, 8.5%, 20-year loan.',
 'What a part-prepayment saves: worked example',['Assumptions: ₹50,00,000 loan, 8.5% a year, 20 years, EMI '+R(e0)+'. Without prepayment the total interest is '+R(i0)+'.','If you pay ₹5,00,000 extra after 36 EMIs and keep the EMI unchanged, the loan closes in '+str(m1)+' months instead of 240 and total interest falls to '+R(i1)+', a saving of about '+R(i0-i1)+'. Prepaying early saves more because interest is charged on the outstanding balance.','Check your loan agreement for prepayment charges; many floating-rate home loans to individuals carry none, but fixed-rate or business loans may.'],
 tbl('Prepaying ₹5,00,000 at different points (EMI unchanged)',['Prepaid after','Months to close','Interest saved'],[('%d months'%k,sched_prepay(5000000,8.5,240,k,500000)[0],R(i0-sched_prepay(5000000,8.5,240,k,500000)[1])) for k in (12,36,60,120)]),
 [('Is it better to cut the EMI or the tenure?','Cutting tenure usually saves more interest overall; cutting the EMI eases monthly cash flow.'),('Should I prepay or invest?','It depends on your loan rate, expected after-tax return and risk; compare both before deciding.')])
add('loan-against-property-calculator','Loan Against Property EMI Calculator – Worked Examples','Loan against property (LAP) EMI calculator: EMI and total interest on a ₹30 lakh loan at 9.5% for 5, 10 and 15 years.',
 'LAP EMI for a ₹30 lakh loan',['EMI = P × r × (1 + r)^n ÷ ((1 + r)^n − 1), where r is the monthly rate and n the number of months. At 9.5% a year on ₹30,00,000 the EMI and total interest change sharply with tenure, as shown below.','Lenders set the loan amount as a share of the property value, and rates and fees differ by lender and profile. The figures here are illustrations with a stated rate, not an offer.'],
 tbl('₹30,00,000 at 9.5% a year',['Tenure','EMI','Total interest'],[('%d years'%y,R(emi(3000000,9.5,y*12)),R(emi(3000000,9.5,y*12)*y*12-3000000)) for y in (5,10,15)]),
 [('What is the difference between LAP and a home loan?','A home loan buys a property; a LAP is secured on a property you already own and can be used for other needs.'),('Does a longer tenure cost more?','Yes. The EMI falls but the total interest paid rises.')])
add('gold-loan-calculator','Gold Loan Interest Calculator – Monthly and Bullet Examples','Gold loan interest calculator: simple interest on ₹1 lakh at 9%, 12% and 18% for 6 and 12 months, with the formula.',
 'Gold loan interest: formula and example',['For a bullet-repayment gold loan, interest = principal × annual rate × months ÷ 12 (simple interest). On ₹1,00,000 at 12% for 6 months the interest is ₹6,000.','Lenders cap the loan at a percentage of the gold value (loan-to-value) under regulator rules that can change, so confirm the current limit and any processing or valuation charges with your lender.'],
 tbl('Interest on ₹1,00,000 (simple interest)',['Rate a year','6 months','12 months'],[('%d%%'%r,R(100000*r/100*6/12),R(100000*r/100)) for r in (9,12,18)]),
 [('What is loan-to-value on a gold loan?','The loan amount as a share of the gold value; a lower share leaves a safety margin if gold prices fall.'),('Is interest paid monthly or at the end?','Both exist. Monthly interest plans and bullet plans price the same rate differently, so compare the total cost.')])
def cc(P,r,n,g=0.18):
    e=emi(P,r,n);i=e*n-P;return e,i,i*g
add('credit-card-emi-calculator','Credit Card EMI Calculator – Interest and GST Example','Credit card EMI calculator: EMI, interest and 18% GST on interest for a ₹50,000 purchase at 15% over 3, 6 and 12 months.',
 'Credit card EMI on ₹50,000',['A card EMI converts a purchase into equal monthly instalments at an interest rate set by the bank. In India, GST at 18% applies to the interest portion (and to processing fees), which is why the real cost is above the headline rate.','The table assumes 15% a year as an illustration; your card issuer\'s rate and fees will differ.'],
 tbl('₹50,000 at 15% a year',['Tenure','EMI','Interest','GST on interest (18%)'],[('%d months'%n,R(cc(50000,15,n)[0]),R(cc(50000,15,n)[1]),R(cc(50000,15,n)[2])) for n in (3,6,12)]),
 [('Is a no-cost EMI really free?','Usually the interest is offset by a discount you forgo, and GST on the interest may still apply.'),('Does a card EMI affect my credit limit?','Typically the purchase amount is blocked on your limit until the instalments are paid.')])
def ssy(dep,rate,yrs=15,total=21):
    b=0
    for y in range(1,total+1):
        if y<=yrs:b+=dep
        b*=1+rate/100
    return b
add('ssy-calculator','SSY Calculator – Sukanya Samriddhi Maturity Example','Sukanya Samriddhi (SSY) calculator: maturity value for ₹1.5 lakh a year over 15 years at 7.5%, 8% and 8.5%, with rules explained.',
 'SSY maturity: worked example',['Deposits are made for 15 years and the account matures after 21 years from opening, with interest compounded yearly. Interest rates are set by the government and revised periodically, so the rates below are illustrations only.','Assumption: ₹1,50,000 deposited at the start of each year for 15 years, interest compounded yearly, no withdrawals. Check the current rate and deposit limits on the official India Post or bank page.'],
 tbl('₹1,50,000 a year for 15 years',['Illustrative rate','Total deposited','Value at 21 years'],[('%.1f%%'%r,R(150000*15),R(ssy(150000,r))) for r in (7.5,8.0,8.5)]),
 [('How long must I deposit?','Deposits are made for 15 years from opening; the account runs 21 years.'),('Who can open an SSY account?','A parent or legal guardian for a girl child within the age limit set by the scheme rules.')])
def sal(ctc):
    basic=ctc*0.4/12;hra=basic*0.5;pf=basic*0.12
    return basic,hra,pf
add('salary-calculator','Salary Calculator – CTC to Monthly Breakup Example','Salary calculator: how an annual CTC splits into basic, HRA, PF and monthly pay, with a worked example before income tax.',
 'Reading a CTC breakup',['CTC is the total yearly cost to the employer. A common structure sets basic at 40% of CTC, HRA at 50% of basic and employee PF at 12% of basic. The rest is special allowance. Income tax and professional tax are not deducted in this table.','Real salary structures vary by employer, so treat this as an illustration of the arithmetic, not your payslip.'],
 tbl('Monthly components (basic 40% of CTC)',['Annual CTC','Basic','HRA','Employee PF'],[(R(c),R(sal(c)[0]),R(sal(c)[1]),R(sal(c)[2])) for c in (600000,1200000,1800000)]),
 [('Why is take-home lower than CTC divided by 12?','Employer PF, gratuity, insurance and tax sit inside or come out of CTC.'),('Does a higher basic raise take-home?','Not necessarily; it raises PF and gratuity while lowering the allowance share.')])
add('basic-calculator','Basic Calculator – Order of Operations and Percent Examples','Basic online calculator: how order of operations (BODMAS) works, percent examples and why 0.1 + 0.2 shows 0.30000000000000004.',
 'How a basic calculator evaluates an expression',['Multiplication and division are done before addition and subtraction, and brackets first (BODMAS). So 2 + 3 × 4 = 14, not 20. Percent of a number: 15% of 800 = 800 × 15 ÷ 100 = 120.','Computers store decimals in binary, so some sums such as 0.1 + 0.2 show tiny rounding differences; results here are rounded for display.'],
 tbl('Examples',['Expression','Result','Rule'],[('2 + 3 × 4','14','Multiply first'),('(2 + 3) × 4','20','Brackets first'),('15% of 800','120','Percent'),('100 ÷ 8 ÷ 5','2.5','Left to right'),('2 + 6 ÷ 3','4','Divide first')]),
 [('What does BODMAS stand for?','Brackets, Orders, Division, Multiplication, Addition, Subtraction.'),('How do I find a percentage increase?','New − old, divided by old, times 100.')])

def block(t,paras,table,faqs):
    h='<section class="content fc-batch23" aria-labelledby="fc-b23-title"><h2 id="fc-b23-title">%s</h2>'%html.escape(t)+''.join('<p>%s</p>'%html.escape(p) for p in paras)+table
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
