#!/usr/bin/env python3
"""Quality batch 17: page-specific guidance with computed examples for thin loan/finance pages. Idempotent; --check mode."""
import html,math,re,sys
S,E='<!--fc-batch17:start-->','<!--fc-batch17:end-->'
def pmt(P,rate,n,per=12):
    i=rate/100/per
    return P/n if i==0 else P*i/(1-(1+i)**-n)
def n_for(P,rate,pay,per=12):
    i=rate/100/per
    return math.log(1/(1-P*i/pay))/math.log(1+i)
def sim(P,rate,pay,per,max_n=2000):
    i=rate/100/per;b=P;tot=0;k=0
    while b>0.005 and k<max_n:
        it=b*i;pr=min(pay-it,b);b-=pr;tot+=it;k+=1
    return k,tot
f0=lambda x:format(round(x),',')
f2=lambda x:format(round(x,2),',.2f')
def tbl(cap,head,rows):
    th=''.join('<th style="text-align:left;padding:6px;border-bottom:1px solid #d9e0e7">%s</th>'%html.escape(h) for h in head)
    tr=''.join('<tr>'+''.join('<td style="padding:6px;border-bottom:1px solid #eef1f4">%s</td>'%html.escape(str(c)) for c in r)+'</tr>' for r in rows)
    return '<div style="overflow-x:auto"><table style="width:100%%;border-collapse:collapse"><caption style="text-align:left;font-weight:700;margin:8px 0">%s</caption><thead><tr>%s</tr></thead><tbody>%s</tbody></table></div>'%(html.escape(cap),th,tr)
P=300000
pages={}
# floating loan reset
P1,n1=3000000,180
rows=[]
for r in (8,8.5,9,9.5,10,11):
    e=pmt(P1,r,n1);m=n_for(P1,r,30000) if P1*r/1200<30000 else float('inf')
    rows.append(('%g%%'%r,f0(e),'%d months'%math.ceil(m-1e-9) if m!=float('inf') else 'never repaid'))
pages['floating-loan-reset-calculator']=('What happens to your loan when the floating rate resets',
 ['On a floating-rate loan linked to an external benchmark such as the repo rate, a change in the benchmark resets your interest rate at the next reset date. The lender can absorb that change in two ways: it can raise the EMI and keep the end date, or it can keep the EMI and move the end date. A third option is a mix of both. RBI fair-lending rules issued in 2023 require lenders in India to explain these options and any charges before the change is applied.',
  'The table uses an outstanding principal of ₹30,00,000 with 180 months left and compares an EMI of ₹30,000 kept unchanged. At 9%%, the EMI needed to finish in 180 months is ₹%s, so keeping ₹30,000 stretches the loan by a few months, and at 10%% the unchanged EMI would take much longer. The longer the tenure, the more total interest you pay, so even a small EMI increase now can save a lot later.'%f0(pmt(P1,9,n1))],
 tbl('Reset rate versus EMI and remaining tenure (₹30,00,000, 180 months left)',['New rate','EMI to finish in 180 months','Months needed if EMI stays ₹30,000'],rows),
 [('Which is better, a higher EMI or a longer tenure?','A higher EMI keeps total interest lower, a longer tenure keeps the monthly outflow steady. Choose by what your budget can sustain, and consider a part-prepayment to shorten the tenure again.'),('Can I switch to a fixed rate?','RBI guidelines require lenders to offer a choice between floating and fixed where applicable, but the terms and fees depend on the lender. Ask for the written options.')])
# biweekly
mo=pmt(P,6,360);bw=mo/2
k,ti=sim(P,6,bw,26)
k0,ti0=sim(P,6,mo,12)
pages['biweekly-mortgage-calculator']=('How a biweekly mortgage saves interest',
 ['Paying half the monthly amount every two weeks gives 26 half-payments a year, which equals 13 full monthly payments instead of 12. The extra payment goes straight to principal, which shortens the loan and cuts the interest. The saving only occurs if your lender applies each half-payment on receipt, so confirm that before you enrol.',
  'Take a loan of 300,000 at 6%% over 30 years. The monthly payment is %s and the biweekly payment is %s. Paying monthly takes 360 payments and %s total interest. Paying biweekly clears the loan in about %.1f years and costs %s in interest, a saving of about %s.'%(f2(mo),f2(bw),f0(ti0),k/26,f0(ti),f0(ti0-ti))],
 tbl('Monthly versus biweekly on 300,000 at 6% over 30 years',['Schedule','Payment','Years to repay','Total interest'],[('Monthly (12 a year)',f2(mo),'%.1f'%(k0/12),f0(ti0)),('Biweekly (26 a year)',f2(bw),'%.1f'%(k/26),f0(ti))]),
 [('Can I get the same result without a biweekly plan?','Yes. Adding one extra monthly payment a year, or one-twelfth of the payment each month, has almost the same effect.'),('Do biweekly programs charge fees?','Some third-party programs do, and a fee can wipe out the saving. Paying the extra principal yourself usually costs nothing.')])
# interest only
io=P*0.06/12;after=pmt(P,6,300);std=pmt(P,6,360)
pages['interest-only-mortgage-calculator']=('Interest-only loans: the payment jump',
 ['During the interest-only period you pay only the interest, so the balance does not fall. When the period ends, the same principal has to be repaid over the shorter remaining term, so the payment rises. The calculator shows both numbers so you can see the step up before you sign.',
  'For a loan of 300,000 at 6%% over 30 years with a 5-year interest-only period, the payment starts at %s a month and then rises to %s for the remaining 25 years. A standard 30-year repayment loan would cost %s from day one. Over the term you pay more interest with the interest-only loan, because the principal stays outstanding longer.'%(f2(io),f2(after),f2(std))],
 tbl('300,000 at 6%: interest-only for 5 years versus standard 30-year repayment',['Item','Interest-only (5 years)','Standard repayment'],[('Payment in years 1 to 5',f2(io),f2(std)),('Payment from year 6',f2(after),f2(std)),('Balance after 5 years',f0(P),f0(P*(1+0.005)**60-std*(((1.005)**60-1)/0.005)))]),
 [('Why is the payment higher after the interest-only period?','Because the full principal must be repaid in fewer years, and the rate and the balance are unchanged.'),('Is it safer to choose interest-only?','It lowers early payments but leaves a larger balance, so test whether you can afford the step-up and any rate resets.')])
# mortgage interest
i=0.005;b=P;rows=[];cum=0
for y in range(1,31):
    yi=0;yp=0
    for _ in range(12):
        it=b*i;pr=mo-it;b-=pr;yi+=it;yp+=pr
    cum+=yi
    if y in (1,5,10,20,30):rows.append(('Year %d'%y,f0(yi),f0(yp),'%d%%'%round(yi/(yi+yp)*100)))
pages['mortgage-interest-calculator']=('How the interest share of a mortgage payment changes',
 ['In an amortizing loan the payment stays the same but its split changes every month. Early payments are mostly interest because the balance is high, and later payments are mostly principal. That is why paying extra in the first few years saves so much, and why refinancing late in a loan saves much less.',
  'For 300,000 at 6%% over 30 years the monthly payment is %s and the total interest is %s, which is %d%% of the amount borrowed. The table shows how the yearly interest falls as the balance is paid down.'%(f2(mo),f0(cum),round(cum/P*100))],
 tbl('Interest and principal paid each year (300,000 at 6%, 30 years)',['Year','Interest paid','Principal paid','Interest share'],rows),
 [('Why is so much of my early payment interest?','Interest is charged on the outstanding balance, which is highest at the start.'),('Does paying extra reduce interest?','Yes, if the extra amount is applied to principal. Each extra payment cuts the balance on which future interest is charged.')])
# mortgage rate
rows=[('%g%%'%r,f2(pmt(P,r,360)),f0(pmt(P,r,360)*360-P)) for r in (4,5,6,7,8)]
pages['mortgage-rate-calculator']=('Working out the rate from a payment you were quoted',
 ['If you know the loan amount, the term and the monthly payment, the rate is fixed by those three numbers. The calculator searches for the rate that makes the payment match, so you can check a quote or compare an offer with a headline rate. The answer is the nominal rate; the APR also includes fees, so it is usually higher.',
  'For example, 300,000 repaid over 30 years with a monthly payment of %s works out to a rate of 6%%. A payment about %s higher corresponds to roughly a 7%% loan. The table shows how sensitive the payment is to the rate.'%(f2(mo),f2(pmt(P,7,360)-mo))],
 tbl('Monthly payment for 300,000 over 30 years at different rates',['Rate','Monthly payment','Total interest'],rows),
 [('Is the result the APR?','No. It is the nominal rate implied by the payment. Fees, points and insurance change the APR.'),('Why would the implied rate differ from the quoted one?','The payment you were given may include taxes or insurance, or use a different term or compounding, so enter principal-and-interest only.')])
# simple mortgage
us=pmt(P,6,300);ca_i=(1+0.06/2)**(1/6)-1;ca=P*ca_i/(1-(1+ca_i)**-300)
pages['simple-mortgage-calculator']=('Why the same rate can give two different payments',
 ['The quoted rate is not enough to fix the payment: you also need to know how often interest is compounded. In the United States a 6% mortgage is normally compounded monthly. In Canada the rate on a fixed mortgage is compounded semi-annually by convention and under the Interest Act, which gives a slightly lower effective monthly rate. This calculator lets you choose the convention so the result matches your lender.',
  'On 300,000 at 6%% over 25 years, monthly compounding gives a payment of %s, while semi-annual compounding gives %s. The difference is small each month but adds up to about %s over the term.'%(f2(us),f2(ca),f0((us-ca)*300))],
 tbl('300,000 at 6% over 25 years under two compounding conventions',['Convention','Monthly payment','Total repaid'],[('Compounded monthly',f2(us),f0(us*300)),('Compounded semi-annually',f2(ca),f0(ca*300))]),
 [('Which compounding should I choose?','Use the one in your loan agreement. If unsure, monthly is the common default in the US and semi-annual is standard for Canadian fixed-rate mortgages.'),('Does this include taxes and insurance?','No. It covers principal and interest only.')])
# MF overlap
A,B,sa,sb=600000,300000,120000,90000
ov=min(sa,sb)
pages['mutual-fund-overlap-calculator']=('Reading overlap between two funds',
 ['Two funds can look different by name and still hold many of the same stocks. If most of the money in both funds sits in the same companies, a fall in those companies hurts both at once and the diversification you thought you had is smaller. Overlap is a quick check that is useful before adding a second fund in the same category.',
  'To use the calculator, take the common holdings from each fund\'s published portfolio, which fund houses release every month, and total their value in each fund. With a fund A of ₹%s, a fund B of ₹%s and common holdings of ₹%s in A and ₹%s in B, the estimated duplicate capital is ₹%s, which is %d%% of the smaller fund.'%(f0(A),f0(B),f0(sa),f0(sb),f0(ov),round(ov/min(A,B)*100))],
 '',
 [('Does low overlap mean the funds are safe?','No. It only shows that the holdings differ. Risk also depends on the sector mix, the fund style and the market.'),('Where do I find the holdings?','On the fund house website or the AMC factsheet. This tool is a simple estimate, not a look-through analysis.')])
# budget
inc=50000
pages['monthly-budget-planner']=('Using the 50/30/20 rule as a starting point',
 ['A budget works best when it starts from a simple frame. The 50/30/20 rule, popularised by Elizabeth Warren in the book All Your Worth, suggests about 50% of take-home pay for needs, 30% for wants and 20% for saving and paying down debt. It is a starting point and many households adjust it for rent, family size and income.',
  'On a take-home income of ₹%s, the rule gives ₹%s for needs, ₹%s for wants and ₹%s for saving. In a high-rent city the needs share may be above half, so you might shrink wants first. Use the planner to enter your real figures and see how they compare.'%(f0(inc),f0(inc*.5),f0(inc*.3),f0(inc*.2))],
 tbl('50/30/20 split on ₹50,000',['Category','Share','Amount (₹)'],[('Needs','50%',f0(inc*.5)),('Wants','30%',f0(inc*.3)),('Savings and debt repayment','20%',f0(inc*.2))]),
 [('Is 50/30/20 right for everyone?','No. It is a rule of thumb. People with high housing costs or heavy debt often need a different split.'),('What counts as a need?','Costs you must pay to live and work, such as housing, utilities, groceries, transport, insurance and minimum debt payments.')])
def block(t,paras,table,faqs):
    h='<section class="content fc-batch17" aria-labelledby="fc-b17-title"><h2 id="fc-b17-title">%s</h2>'%html.escape(t)+''.join('<p>%s</p>'%html.escape(p) for p in paras)+table
    h+='<h3>More specific questions</h3>'+''.join('<details><summary>%s</summary><p>%s</p></details>'%(html.escape(q),html.escape(a)) for q,a in faqs)
    return S+h+'</section>'+E
pending=0;check='--check' in sys.argv
for slug,(t,paras,table,faqs) in pages.items():
    f='calculators/%s.html'%slug;h=open(f,encoding='utf-8').read();b=block(t,paras,table,faqs)
    n=re.sub(re.escape(S)+r'.*?'+re.escape(E),lambda m:b,h,flags=re.S) if S in h else h.replace('</main>',b+'\n</main>',1)
    if n!=h:
        pending+=1
        if not check:open(f,'w',encoding='utf-8').write(n)
if check:print('pending:',pending);sys.exit(1 if pending else 0)
print('updated',pending)
