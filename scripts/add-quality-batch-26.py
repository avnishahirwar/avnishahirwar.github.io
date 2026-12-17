#!/usr/bin/env python3
"""Batch 26: worked examples for eligibility, gratuity, NSC, MIS, credit utilization, Indian number words, land units. Idempotent; --check."""
import datetime as dt,html,re,sys
S,E='<!--fc-batch26:start-->','<!--fc-batch26:end-->'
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





def loan_from_emi(e,r,n):
    i=r/1200;return e*((1+i)**n-1)/(i*(1+i)**n)
add('personal-loan-eligibility-calculator','Personal Loan Eligibility Calculator – How Lenders Estimate It','Personal loan eligibility: max EMI = income × FOIR − existing EMIs. Example loan amounts for ₹50,000 monthly income at 40% and 50% FOIR, 13%, 5 years.',
 'How personal loan eligibility is estimated',['Many lenders estimate eligibility from the share of income that can go to EMIs (FOIR, or fixed obligations to income ratio). Maximum new EMI = monthly income × FOIR − existing EMIs. That EMI is converted to a loan amount at the offered rate and tenure.','Credit score, employer category and lender policy also decide the outcome, and FOIR limits differ by lender. The figures below assume 13% a year over 5 years and are illustrations only.'],
 tbl('Estimated loan on ₹50,000 monthly income',['FOIR','Existing EMIs','Max new EMI','Indicative loan'],[('%d%%'%f,R(x),R(50000*f/100-x),R(loan_from_emi(50000*f/100-x,13,60))) for f in (40,50) for x in (0,5000)]),
 [('What is FOIR?','Fixed obligations to income ratio: the share of monthly income that goes to fixed payments such as EMIs.'),('Does a higher income always mean a bigger loan?','Mostly, but credit history and existing debt can limit it.')])
add('home-loan-eligibility-calculator','Home Loan Eligibility Calculator – Income to Loan Amount','Home loan eligibility: max EMI = income × FOIR − existing EMIs, then converted to a loan at the rate and tenure. Examples at 8.5% for 20 years.',
 'Estimating how much home loan you may get',['Lenders commonly cap total EMIs at a share of monthly income (often around 40–50%, varying by lender and income). The allowed EMI is converted to a principal using the EMI formula in reverse: P = EMI × ((1 + r)^n − 1) ÷ (r × (1 + r)^n).','Property value limits (loan-to-value), age and credit score also apply. Figures assume 50% FOIR, 8.5% and 20 years with no other EMIs, as illustrations.'],
 tbl('Indicative loan by income',['Monthly income','Max EMI (50%)','Indicative loan'],[(R(i),R(i*0.5),R(loan_from_emi(i*0.5,8.5,240))) for i in (50000,100000,200000)]),
 [('Can I add a co-applicant?','Joint incomes are usually combined, which raises eligibility.'),('Is eligibility the same as approval?','No. Approval also depends on credit history, documents and the property.')])
add('gratuity-calculator','Gratuity Calculator – Formula and Years of Service Examples','Gratuity formula: last drawn salary × 15 × years of service ÷ 26. Examples for a ₹40,000 monthly salary (basic + DA) after 5, 10, 15 and 20 years.',
 'Gratuity formula under the Payment of Gratuity Act',['For employees covered by the Act, gratuity = last drawn monthly salary (basic + dearness allowance) × 15 × completed years of service ÷ 26. A part of a year above six months is usually counted as a full year. Eligibility generally needs five years of continuous service.','Tax exemption limits and the rules for specific employers change, so check the current provisions or your employer. The examples use a ₹40,000 basic + DA.'],
 tbl('Gratuity on ₹40,000 basic + DA',['Years of service','Gratuity'],[('%d'%y,R(40000*15*y/26)) for y in (5,10,15,20)]),
 [('Why divide by 26?','The Act treats a month as 26 working days.'),('Is gratuity the same as PF?','No. Gratuity is paid by the employer on leaving after the eligible service; PF is a savings fund.')])
add('nsc-calculator','NSC Calculator – Maturity Value of National Savings Certificate','NSC maturity: amount × (1 + rate)^5. Examples for ₹1 lakh at 7%, 7.5% and 8% a year, compounded yearly over the 5-year term.',
 'NSC maturity value',['A National Savings Certificate runs for five years. Interest is compounded yearly and paid at maturity, so maturity value = investment × (1 + annual rate)^5. The government sets the rate and can revise it each quarter, so the rates below are illustrations.','Investments in NSC may qualify for a tax deduction under the old tax regime, and the interest is taxable; check current rules before relying on this.'],
 tbl('₹1,00,000 for 5 years',['Illustrative rate','Maturity value','Interest earned'],[('%.1f%%'%r,R(100000*(1+r/100)**5),R(100000*((1+r/100)**5-1))) for r in (7,7.5,8)]),
 [('Can I withdraw NSC early?','Only in limited cases defined by the scheme rules.'),('Is NSC risk free?','It is issued by the Government of India, so credit risk is considered very low, but returns are fixed and may not beat inflation.')])
add('post-office-mis-calculator','Post Office MIS Calculator – Monthly Income Examples','Post Office Monthly Income Scheme: monthly income = deposit × annual rate ÷ 12. Examples on ₹5 lakh at 7%, 7.4% and 7.5%.',
 'Monthly income from the Post Office MIS',['The Monthly Income Scheme pays interest every month on a fixed deposit for five years. Monthly income = deposit × annual rate ÷ 12. The rate is set by the government and revised periodically, and there are maximum deposit limits for single and joint accounts.','The rates below are illustrations; confirm the current rate and limits with India Post. Interest is taxable.'],
 tbl('Monthly income on ₹5,00,000',['Illustrative rate','Monthly income','Yearly income'],[('%.1f%%'%r,R(500000*r/1200),R(500000*r/100)) for r in (7,7.4,7.5)]),
 [('Is the principal returned?','Yes, at the end of the term, per the scheme rules.'),('Is the income guaranteed?','The rate is fixed for each deposit at the time of opening.')])
add('credit-utilization-calculator','Credit Utilization Calculator – Ratio and Examples','Credit utilization = balance ÷ credit limit × 100. Examples on a ₹1,00,000 limit and why many guides suggest keeping it below 30%.',
 'How credit utilization is calculated',['Credit utilization is the share of your available credit limit that you are using: balance ÷ limit × 100. It is calculated per card and across all cards. Many credit guides suggest keeping it under about 30%, which is a common rule of thumb rather than an official bureau threshold.','High utilization can lower a credit score because it signals reliance on credit. Paying down balances before the statement date can reduce the reported figure.'],
 tbl('Utilization on a ₹1,00,000 limit',['Balance','Utilization','Balance to reach 30%'],[(R(b),'%.0f%%'%(b/1000),R(max(b-30000,0))+' to pay down') for b in (10000,30000,50000,80000)]),
 [('Does paying in full help utilization?','Yes if the balance is paid before the statement is generated, since the reported balance is lower.'),('Does closing a card help?','Closing a card lowers your total limit, which can raise your utilization.')])
def inr_words(n):
    ones='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
    tens='_ _ twenty thirty forty fifty sixty seventy eighty ninety'.split()
    def below100(x):return ones[x] if x<20 else tens[x//10]+('-'+ones[x%10] if x%10 else '')
    def below1000(x):
        h,r=divmod(x,100);o=[]
        if h:o.append(ones[h]+' hundred')
        if r:o.append(below100(r))
        return ' '.join(o)
    out=[]
    for div,name in ((10**7,'crore'),(10**5,'lakh'),(1000,'thousand')):
        q,n=divmod(n,div)
        if q:out.append(below100(q) if q<100 else below1000(q)); out[-1]+=' '+name
    if n:out.append(below1000(n))
    return ' '.join(out) or 'zero'
add('number-to-words-indian-format','Number to Words (Indian Format) – Lakh and Crore Examples','Convert numbers to words in the Indian system: thousand, lakh, crore. Examples such as 1,00,000 = one lakh and 12,34,567 in words.',
 'Reading numbers in the Indian system',['The Indian system groups digits as 3, then 2, then 2: 12,34,567. The place names are thousand (1,000), lakh (1,00,000) and crore (1,00,00,000). So one lakh is 100 thousand and one crore is 100 lakh. This differs from the international system, which uses million and billion.','Cheques and legal documents write amounts in words, so check the words against the digits.'],
 tbl('Numbers in words',['Number','In words'],[(ind(n),inr_words(n)) for n in (1000,100000,1234567,25000000,98765432)]),
 [('How many lakhs make a crore?','100 lakh make one crore.'),('How many zeros are in a lakh?','Five: 1,00,000.')])
add('land-unit-converter-calculator','Land Unit Converter – Acre, Hectare, Sq Ft, Sq Yard, Sq Metre','Land area unit conversions: 1 acre = 43,560 sq ft = 4,046.86 sq m, 1 hectare = 2.471 acres. Table of acre, hectare and gaj (sq yard) equivalents.',
 'Common land unit conversions',['Standard units convert exactly: 1 acre = 43,560 square feet, 1 hectare = 10,000 square metres and 1 square yard (gaj) = 9 square feet. Local units such as bigha, biswa or katha differ by state and region, so confirm the local definition before using a conversion for a registry or sale.'],
 tbl('Equivalents',['Unit','Square feet','Square metres'],[('1 acre',ind(43560),'4,046.86'),('1 hectare',ind(107639),ind(10000)),('1 square yard (gaj)','9','0.836'),('1 square metre','10.764','1')]),
 [('How many acres in a hectare?','About 2.471 acres.'),('Is a bigha the same everywhere?','No. Its size varies by state and sometimes by district.')])

def block(t,paras,table,faqs):
    h='<section class="content fc-batch26" aria-labelledby="fc-b26-title"><h2 id="fc-b26-title">%s</h2>'%html.escape(t)+''.join('<p>%s</p>'%html.escape(p) for p in paras)+table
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
