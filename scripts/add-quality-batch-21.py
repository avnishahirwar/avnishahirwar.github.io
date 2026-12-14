#!/usr/bin/env python3
"""Batch 21: keyword-aligned titles/descriptions + computed worked examples for high-demand India finance/tax/education pages; flips curated pages to index. Idempotent; --check."""
import datetime as dt,html,re,sys
S,E='<!--fc-batch21:start-->','<!--fc-batch21:end-->'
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
# car loan
rows=[(y,R(emi(800000,9,y*12)),R(emi(800000,9,y*12)*y*12-800000),R(emi(800000,9,y*12)*y*12)) for y in (3,5,7)]
add('car-loan-emi-calculator','Car Loan EMI Calculator India – EMI, Interest & Total Cost','Free car loan EMI calculator: enter loan amount, interest rate and tenure to see monthly EMI, total interest and total repayment, with the formula and a worked example.',
 'How a car loan EMI is calculated',['The EMI formula is EMI = P × r × (1+r)^n ÷ ((1+r)^n − 1), where P is the loan amount, r is the monthly rate (annual rate ÷ 12 ÷ 100) and n is the number of monthly instalments. A longer tenure lowers the EMI but raises the total interest.','Example with an assumed 9% rate on a ₹8,00,000 loan. Check your own rate, processing fee and any prepayment charges with the lender. '+NOTE,'To use the calculator, enter the loan amount (on-road price minus down payment), the annual interest rate and the tenure in years or months, then read the EMI, total interest and total repayment.'],
 tbl('₹8,00,000 car loan at 9% a year',['Tenure (years)','EMI','Total interest','Total repayment'],rows),
 [('Does a bigger down payment help?','Yes. It reduces the principal, so both EMI and total interest fall.'),('Are processing fees included?','No. Add them separately to compare the true cost of offers.')])
# bike loan
rows=[(y,R(emi(100000,11,y*12)),R(emi(100000,11,y*12)*y*12-100000)) for y in (1,2,3)]
add('bike-loan-calculator','Two Wheeler Loan Calculator – Bike Loan EMI & Interest','Two wheeler and bike loan calculator: find EMI, total interest and total payment for any loan amount, rate and tenure, with a worked example.',
 'Two wheeler loan EMI example',['A two wheeler loan uses the same reducing-balance EMI formula as other loans: EMI = P × r × (1+r)^n ÷ ((1+r)^n − 1). Rates for bikes and scooters are often higher than for home loans, so compare the total interest, not just the EMI.','The table assumes an 11% annual rate on ₹1,00,000. Your lender may quote a different rate. '+NOTE],
 tbl('₹1,00,000 two wheeler loan at 11% a year',['Tenure (years)','EMI','Total interest'],rows),
 [('What is a flat rate?','Some dealers quote a flat rate on the original principal. It is not comparable with a reducing-balance rate, so ask for the annual percentage rate.'),('Can I prepay?','Many lenders allow it. Check for charges.')])
# loan balance
P0,r0,n0=500000,9,60;e=emi(P0,r0,n0);i=r0/1200
def bal(k):return P0*(1+i)**k-e*((1+i)**k-1)/i
add('loan-balance-calculator','Loan Balance Calculator – Outstanding Principal After Any EMI','Find the outstanding loan balance after a number of EMIs, with the formula and a worked example for a ₹5,00,000 loan.',
 'Outstanding balance after k payments',['Outstanding balance after k payments = P(1+r)^k − EMI × ((1+r)^k − 1) ÷ r. Early EMIs mostly pay interest, so the balance falls slowly at first and faster later.','Example: ₹5,00,000 at 9% for 60 months has an EMI of '+R(e)+'. '+NOTE],
 tbl('Balance on a ₹5,00,000, 9%, 60-month loan',['EMIs paid','Outstanding balance','Principal repaid'],[(k,R(bal(k)),R(P0-bal(k))) for k in (12,24,36,48)]),
 [('Why does the balance fall slowly early on?','Interest is charged on the larger early balance, so a bigger part of each EMI goes to interest.'),('Is this the foreclosure amount?','Not exactly. Foreclosure charges and accrued interest may apply.')])
# interest rate
def rate_for(P,n,E_):
    lo,hi=0.0001,5.0
    for _ in range(100):
        m=(lo+hi)/2
        if emi(P,m*100,n)>E_:hi=m
        else:lo=m
    return m*100
add('interest-rate-calculator','Interest Rate Calculator – Find the Rate from EMI, Amount and Tenure','Work out the annual interest rate from a loan amount, EMI and tenure, with the method and a worked example.',
 'Finding the rate from the EMI',['If you know the loan amount, the EMI and the number of months, the rate that links them has no simple closed form, so it is solved by repeated trial. Raise the rate until the EMI formula gives your EMI.','The table lists the rate implied by common EMIs on a ₹5,00,000 loan over 60 months. A flat-rate quote implies a higher reducing-balance rate. '+NOTE],
 tbl('Rate implied on ₹5,00,000 over 60 months',['EMI','Annual rate (reducing balance)'],[(R(x),'%.2f%%'%rate_for(500000,60,x)) for x in (9500,10000,10500,11000,11500)]),
 [('Why is my effective rate higher than the quoted one?','Fees and flat-rate quoting raise the effective cost.'),('Is the answer exact?','It is accurate to the entered figures and rounded to two decimals.')])
# lumpsum
rows=[(y,R(100000*(1.08)**y),R(100000*(1.10)**y),R(100000*(1.12)**y)) for y in (5,10,15,20)]
add('lumpsum-calculator','Lumpsum Calculator – One-Time Investment Returns Online','Lumpsum investment calculator: see the future value of a one-time investment at an expected annual return, with the formula and worked examples.',
 'Lumpsum future value',['Future value = P × (1 + r)^n, where P is the one-time amount, r is the expected annual return and n is the number of years. Returns on market-linked investments are not guaranteed, so the rates below are only assumptions.','The table shows ₹1,00,000 at assumed returns of 8%, 10% and 12% a year. '+NOTE],
 tbl('Growth of ₹1,00,000 (assumed annual return)',['Years','At 8%','At 10%','At 12%'],rows),
 [('Is the return guaranteed?','No. Equity returns vary year to year.'),('How is it different from SIP?','A lumpsum is invested once; a SIP invests a fixed amount regularly.')])
# step up SIP
def sipfv(m,r,y,step):
    fv=0;mon=m;rm=(1+r/100)**(1/12)-1
    for yr in range(y):
        for k in range(12):
            fv=(fv+mon)*(1+rm)
        mon*=1+step/100
    return fv
add('step-up-sip-calculator','Step-up SIP Calculator – SIP with Yearly Increase','Step-up SIP calculator: see how raising your monthly SIP every year changes the final corpus, with a worked comparison.',
 'How a yearly step-up changes the corpus',['A step-up SIP raises the monthly amount by a fixed percentage each year. Even a modest step-up can add a large share of the final value over 15 to 20 years.','The table assumes ₹5,000 a month and an expected 12% annual return, which is only an assumption. '+NOTE],
 tbl('₹5,000 monthly SIP at an assumed 12% a year',['Years','No step-up','5% yearly step-up','10% yearly step-up'],[(y,R(sipfv(5000,12,y,0)),R(sipfv(5000,12,y,5)),R(sipfv(5000,12,y,10))) for y in (10,15,20)]),
 [('Is a step-up always better?','It raises the corpus if you can afford the higher payments.'),('Is the return guaranteed?','No. Use the rate as a scenario.')])
# MF return
add('mutual-fund-return-calculator','Mutual Fund Return Calculator – Absolute Return & CAGR','Calculate mutual fund absolute return and CAGR from invested amount, current value and holding period, with a worked example.',
 'Absolute return versus CAGR',['Absolute return = (current value − invested) ÷ invested. CAGR = (current ÷ invested)^(1/years) − 1 and shows the yearly equivalent. For several instalments at different dates, XIRR is the better measure.','Example: ₹1,00,000 growing to ₹1,80,000. '+NOTE],
 tbl('₹1,00,000 grown to ₹1,80,000',['Holding period (years)','Absolute return','CAGR'],[(y,'80.0%','%.2f%%'%(((1.8)**(1/y)-1)*100)) for y in (3,5,7)]),
 [('Which is better, absolute return or CAGR?','CAGR, because it accounts for time.'),('What about SIPs?','Use XIRR since each instalment has a different holding period.')])
# XIRR
def xirr(cfs):
    d0=cfs[0][0]
    f=lambda r:sum(c/((1+r)**((d-d0).days/365)) for d,c in cfs)
    lo,hi=-0.99,10
    for _ in range(200):
        m=(lo+hi)/2
        if f(m)>0:lo=m
        else:hi=m
    return m*100
D=dt.date
cf=[(D(2024,1,1),-100000),(D(2025,1,1),-50000),(D(2026,1,1),195000)]
add('xirr-calculator','XIRR Calculator – Annualised Return on Dated Cash Flows','XIRR calculator for SIPs and irregular investments: enter dated cash flows to get the annualised return, with a worked example.',
 'XIRR worked example',['XIRR finds the single annual rate that makes the present value of all dated cash flows zero. Investments are entered as negative numbers and withdrawals or the current value as positive numbers.','Example: ₹1,00,000 invested on 1 Jan 2024, ₹50,000 on 1 Jan 2025 and a value of ₹1,95,000 on 1 Jan 2026 gives an XIRR of '+('%.2f'%xirr(cf))+'%. '+NOTE],
 tbl('Cash flows in the example',['Date','Amount'],[(d.strftime('%d %b %Y'),('-' if c<0 else '')+R(abs(c))) for d,c in cf]),
 [('Why use XIRR instead of CAGR?','XIRR handles several investments on different dates.'),('Why does it need at least one negative and one positive flow?','Without both there is no rate that balances the cash flows.')])
# DTI
add('debt-to-income-ratio-calculator','Debt-to-Income Ratio Calculator – DTI and FOIR','Calculate your debt-to-income ratio (DTI) from monthly EMIs and income, with the formula and a worked example.',
 'Debt-to-income ratio explained',['DTI = total monthly debt payments ÷ gross monthly income × 100. Indian lenders often use a similar measure called FOIR, and the limit they accept differs by lender and income level.','Example with ₹60,000 monthly income. '+NOTE],
 tbl('DTI at ₹60,000 monthly income',['Monthly EMIs','DTI'],[(R(x),'%.1f%%'%(x/600)) for x in (10000,18000,24000,30000)]),
 [('Is a lower DTI better?','Yes. A lower ratio leaves more room to repay and usually helps loan approval.'),('Do I include rent?','Lenders usually count loan and card payments; confirm with yours.')])
# retirement
def corpus(exp_m,infl,yrs,ret_years,rr):
    e=exp_m*12*(1+infl/100)**yrs;g=(1+rr/100)/(1+infl/100)-1
    return e*(1-(1+g)**-ret_years)/g*(1+g) if abs(g)>1e-9 else e*ret_years
add('retirement-corpus-calculator','Retirement Corpus Calculator India – How Much Do You Need','Estimate the retirement corpus you need from monthly expenses, inflation and years to retirement, with the method and a worked example.',
 'How the retirement corpus is estimated',['First inflate today\'s monthly expense to the retirement date: expense × (1 + inflation)^years. Then find the amount that can fund withdrawals that rise with inflation for the retirement years, given the return on the corpus.','Example: ₹50,000 a month today, 6% inflation, 25 years of retirement, 8% assumed return on the corpus. '+NOTE],
 tbl('Corpus needed (₹50,000 a month today)',['Years to retire','Expense at retirement (per month)','Estimated corpus'],[(y,R(50000*1.06**y),R(corpus(50000,6,y,25,8))) for y in (15,20,25,30)]),
 [('Is the corpus guaranteed to last?','No. Returns, inflation and longevity are uncertain, so keep a margin.'),('Does it include pension income?','No. Subtract expected pension or other income.')])
# advance tax
add('advance-tax-calculator','Advance Tax Calculator India – Due Dates and Instalments','Advance tax calculator for India: see the instalment amounts and due dates (15 June, 15 September, 15 December, 15 March), with a worked example.',
 'Advance tax instalments and due dates',['Advance tax applies when the tax payable for the year is ₹10,000 or more. For most taxpayers the cumulative share due is 15% by 15 June, 45% by 15 September, 75% by 15 December and 100% by 15 March. Resident senior citizens with no business income are exempt, and taxpayers under the presumptive scheme can pay in one instalment by 15 March.','Late or short payment attracts interest under sections 234B and 234C. Confirm the current rules on the Income Tax Department website. Example below uses ₹1,00,000 of tax.'],
 tbl('Instalments for ₹1,00,000 tax payable',['Due date','Cumulative share','Cumulative amount','This instalment'],[('15 June','15%',R(15000),R(15000)),('15 September','45%',R(45000),R(30000)),('15 December','75%',R(75000),R(30000)),('15 March','100%',R(100000),R(25000))]),
 [('Who must pay advance tax?','Anyone whose estimated tax for the year is ₹10,000 or more after TDS.'),('What if I miss a date?','Interest under 234B or 234C may apply.')])
# capital gains
l=(300000-125000)*0.125;ls=l*1.04;st=100000*0.20
add('capital-gains-tax-calculator','Capital Gains Tax Calculator India – LTCG & STCG on Shares and Property','Capital gains tax calculator for India: estimate LTCG and STCG on listed shares, mutual funds and property, with current rates and a worked example.',
 'LTCG and STCG rates used in the examples',['For listed equity shares and equity mutual funds, gains on holdings of more than 12 months are long-term and taxed at 12.5% on the amount above ₹1.25 lakh in a year; short-term gains are taxed at 20%. A 4% health and education cess is added. For other assets such as property, the long-term holding period is generally 24 months and the long-term rate is 12.5%, with special rules for property bought before 23 July 2024.','Rates are those in force when this page was last reviewed and can change with each Budget, so check the Income Tax Department website. Example: ₹3,00,000 long-term and ₹1,00,000 short-term equity gains.'],
 tbl('Illustrative tax on listed equity gains',['Gain type','Gain','Tax before cess','Tax with 4% cess'],[('Long-term (above ₹1.25 lakh)',R(300000),R(l),R(ls)),('Short-term',R(100000),R(st),R(st*1.04))]),
 [('What is the LTCG exemption?','₹1.25 lakh of long-term equity gains a year is exempt.'),('Is this tax advice?','No. Check your own situation with a tax professional.')])
# HRA
b=500000/12;hra=20000;rent=18000
vals=[hra,rent-0.1*b,0.5*b]
add('hra-exemption-calculator','HRA Exemption Calculator India – Section 10(13A) Formula','HRA exemption calculator: the exempt HRA is the least of three amounts. See the formula and a worked example.',
 'The three-way HRA test',['The exempt HRA is the least of (1) the HRA actually received, (2) rent paid minus 10% of basic salary plus DA, and (3) 50% of basic plus DA for metro cities or 40% for others. HRA exemption is not available under the new tax regime.','Example: monthly basic ₹'+ind(b)+', HRA received ₹20,000, rent ₹18,000, metro city. Confirm which cities count as metro in the current rules. '+NOTE],
 tbl('Monthly HRA exemption in the example',['Test','Amount'],[('HRA received',R(vals[0])),('Rent − 10% of basic',R(vals[1])),('50% of basic (metro)',R(vals[2])),('Exempt HRA (least)',R(min(vals)))]),
 [('Do I need rent receipts?','Keep them, and landlord PAN if annual rent exceeds ₹1 lakh.'),('Is HRA available in the new regime?','No.')])
# freelancer
add('freelancer-tax-calculator','Freelancer Tax Calculator India – Presumptive Tax (Section 44ADA)','Freelancer tax estimator for India: see deemed profit under Section 44ADA and how it works, with a worked example.',
 'Presumptive income for professionals',['Under Section 44ADA, eligible professionals can declare 50% of gross receipts as income and need not maintain detailed books, up to ₹50 lakh of receipts (₹75 lakh if cash receipts are at most 5%). Tax is then charged on the deemed income at the applicable slab rates. Eligibility depends on the profession, so confirm it.','Example receipts below. '+NOTE],
 tbl('Deemed income at 50%',['Gross receipts','Deemed income'],[(R(x),R(x/2)) for x in (800000,1500000,2500000,5000000)]),
 [('Can I declare lower than 50%?','Only with books and an audit when required.'),('Is GST separate?','Yes. GST registration depends on turnover and services.')])
# rent yield
add('real-estate-rent-yield','Rental Yield Calculator India – Gross and Net Rent Yield','Rental yield calculator: gross yield = annual rent ÷ property price. See net yield after costs and a worked example.',
 'Gross and net rental yield',['Gross yield = annual rent ÷ property price × 100. Net yield subtracts running costs such as property tax, maintenance and vacancy from the rent before dividing.','Example: ₹60,00,000 property with annual rent ₹2,40,000 and costs of ₹40,000. '+NOTE],
 tbl('Yield in the example',['Measure','Value'],[('Gross yield','%.2f%%'%(240000/6000000*100)),('Net yield','%.2f%%'%((240000-40000)/6000000*100))]),
 [('What is a typical yield?','It varies by city and property type, so compare local listings.'),('Does it include appreciation?','No. It covers rent only.')])
# CGPA
add('cgpa-to-percentage-calculator','CGPA to Percentage Calculator – Formula and Conversion Table','Convert CGPA to percentage with your university’s multiplier (for example 9.5 for CBSE). See the formula and a conversion table.',
 'CGPA to percentage formula',['Percentage = CGPA × multiplier. CBSE uses 9.5 for a 10-point CGPA. Universities set their own rule, and some use different formulas, so check your institution’s official notice before using a converted figure.','The table uses a multiplier of 9.5 as an example. '+NOTE],
 tbl('CGPA × 9.5',['CGPA','Percentage'],[('%.1f'%c,'%.2f%%'%(c*9.5)) for c in (6.0,7.0,7.5,8.0,8.5,9.0,9.5)]),
 [('Does my university use 9.5?','Not always. Use the factor on your official notice.'),('Can I use this for admissions?','Only if the institution accepts the conversion.')])
# bigha
add('bigha-to-sq-ft-calculator','Bigha to Square Feet Calculator – Land Area Conversion','Convert bigha to square feet. The size of a bigha differs by state, so enter your local value. Worked example and method.',
 'Why a bigha is not one fixed size',['A bigha is a traditional land unit whose size differs between states and even districts. The calculator therefore multiplies your bigha count by the square feet in one local bigha: area = bigha × square feet per bigha.','Example: if one bigha is 27,000 sq ft in your area (check the local revenue record), the table shows common counts. '+NOTE],
 tbl('Example with 1 bigha = 27,000 sq ft (illustrative)',['Bigha','Square feet'],[(b,ind(b*27000)) for b in (0.5,1,2,5,10)]),
 [('Which value should I use?','Use the value in your state’s revenue records.'),('Is the result legal proof of area?','No. Use official land records.')])
# credit card
add('credit-card-interest-calculator','Credit Card Interest Calculator India – Monthly Interest on Unpaid Balance','Estimate credit card interest on an unpaid balance from the monthly finance charge, with a worked example.',
 'Credit card interest on unpaid balance',['Interest is charged when the full statement balance is not paid by the due date. Approximate monthly interest = balance × monthly rate. A rate of 3.5% a month equals about 42% a year, before any compounding and fees.','Example: ₹50,000 unpaid. Your issuer’s exact billing method may differ. '+NOTE],
 tbl('Interest on unpaid balance at 3.5% a month',['Unpaid balance','Interest for one month'],[(R(x),R(x*0.035)) for x in (10000,25000,50000,100000)]),
 [('How can I avoid interest?','Pay the full statement balance by the due date.'),('Are late fees extra?','Yes, usually.')])
# ROI
add('roi-calculator-return-on-investment','ROI Calculator – Return on Investment Percentage','Calculate ROI = (gain − cost) ÷ cost × 100 and the yearly equivalent, with a worked example.',
 'ROI formula',['ROI = (final value − cost) ÷ cost × 100. ROI ignores time, so compare investments of different lengths with an annualised figure such as CAGR.','Example: cost ₹2,00,000 and final value ₹2,60,000. '+NOTE],
 tbl('₹2,00,000 grown to ₹2,60,000',['Years held','ROI','Annualised (CAGR)'],[(y,'30.0%','%.2f%%'%(((1.3)**(1/y)-1)*100)) for y in (1,2,3,5)]),
 [('Is a higher ROI always better?','Not if it took far longer or carried more risk.'),('Does ROI include fees?','Include them in cost.')])
# home affordability
add('home-affordability-calculator','Home Affordability Calculator – How Much Home Loan Can You Afford','Estimate the home price you can afford from income, existing EMIs and down payment, with the method and a worked example.',
 'How affordability is estimated',['A common approach is to keep total EMIs within a share of income, then convert the affordable EMI into a loan amount using the loan formula and add your down payment. Lenders use their own limits.','Example: ₹1,00,000 monthly income, 40% EMI limit, ₹10,000 existing EMIs, 8.5% over 20 years. '+NOTE],
 tbl('Loan supported by the affordable EMI (8.5%, 20 years)',['Affordable EMI','Loan amount'],[(R(x),R(x*((1+8.5/1200)**240-1)/((8.5/1200)*(1+8.5/1200)**240))) for x in (20000,30000,40000)]),
 [('Does the lender use the same limit?','Not necessarily.'),('What else should I budget?','Stamp duty, registration and moving costs.')])
def block(t,paras,table,faqs):
    h='<section class="content fc-batch21" aria-labelledby="fc-b21-title"><h2 id="fc-b21-title">%s</h2>'%html.escape(t)+''.join('<p>%s</p>'%html.escape(p) for p in paras)+table
    return S+h+'<h3>More specific questions</h3>'+''.join('<details><summary>%s</summary><p>%s</p></details>'%(html.escape(q),html.escape(a)) for q,a in faqs)+'</section>'+E
pending=0;check='--check' in sys.argv;missing=[]
for slug,(title,desc,t,paras,table,faqs) in P.items():
    f='calculators/%s.html'%slug
    try:h=open(f,encoding='utf-8').read()
    except FileNotFoundError:missing.append(slug);continue
    b=block(t,paras,table,faqs)
    n=re.sub(re.escape(S)+r'.*?'+re.escape(E),lambda m:b,h,flags=re.S) if S in h else h.replace('</main>',b+'\n</main>',1)
    n=re.sub(r'<title>.*?</title>','<title>%s | Friendly Calculator</title>'%html.escape(title),n,count=1,flags=re.S)
    n=re.sub(r'(<meta name="description" content=")[^"]*(")',lambda m:m.group(1)+html.escape(desc,quote=True)+m.group(2),n,count=1)
    n=re.sub(r'<meta name="robots" content="noindex,follow(,max-image-preview:large)?"[^>]*>','<meta name="robots" content="index,follow,max-image-preview:large">',n)
    if n!=h:
        pending+=1
        if not check:open(f,'w',encoding='utf-8').write(n)
if missing:print('missing',missing)
if check:print('pending:',pending);sys.exit(1 if pending else 0)
print('updated',pending,'of',len(P))
