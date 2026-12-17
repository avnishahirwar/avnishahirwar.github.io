#!/usr/bin/env python3
"""Idempotent: adds a crawlable 'Loans, tax and money calculators' link group to the home page. --check supported."""
import re,sys
S,E='<!--fc-home-finance:start-->','<!--fc-home-finance:end-->'
L=[('loan-prepayment-calculator','Loan Prepayment'),('loan-against-property-calculator','Loan Against Property'),('gold-loan-calculator','Gold Loan Interest'),('gold-loan-ltv','Gold Loan LTV'),('credit-card-emi-calculator','Credit Card EMI'),('credit-card-minimum-due-calculator','Credit Card Minimum Due'),('business-loan-emi-calculator','Business Loan EMI'),('car-loan-emi-calculator','Car Loan EMI'),('ssy-calculator','Sukanya Samriddhi (SSY)'),('xirr-calculator','XIRR'),('capital-gains-tax-calculator','Capital Gains Tax'),('advance-tax-calculator','Advance Tax'),('hra-exemption-calculator','HRA Exemption'),('salary-hike-calculator','Salary Hike'),('mortgage-calculator','Mortgage'),('canada-gst-hst-calculator','Canada GST/HST')]
import os
L=[x for x in L if os.path.exists('calculators/%s.html'%x[0])]
blk=S+'<details class="fc-popular-more"><summary>Loans, tax and money calculators</summary><nav class="home-popular-tools" aria-label="Loans, tax and money calculators">'+''.join('<a href="/calculators/%s.html">%s Calculator</a>'%x if not x[1].endswith(('Calculator',)) else '' for x in L)+'</nav></details>'+E
s=open('index.html',encoding='utf-8').read()
if S in s:n=re.sub(re.escape(S)+r'.*?'+re.escape(E),lambda m:blk,s,flags=re.S)
else:
    anchor='</nav></details>'
    i=s.index(anchor,s.index('More popular calculators'))+len(anchor)
    n=s[:i]+'\n'+blk+s[i:]
if '--check' in sys.argv:sys.exit(1 if n!=s else 0)
open('index.html','w',encoding='utf-8').write(n);print('changed' if n!=s else 'unchanged',len(L))
