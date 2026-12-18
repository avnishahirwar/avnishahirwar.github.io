#!/usr/bin/env python3
"""Idempotent: adds official references and a plain limits note to finance pages that lacked them. --check supported."""
import re,sys,html
M='<!--fc-fin-sources-->'
P={
 'advance-tax-calculator':[('Income Tax Department of India','https://www.incometax.gov.in/')],
 'sip-calculator':[('SEBI: investor education','https://www.sebi.gov.in/'),('AMFI: Association of Mutual Funds in India','https://www.amfiindia.com/')],
 'insurance-premium-calculator':[('IRDAI: Insurance Regulatory and Development Authority','https://irdai.gov.in/')],
 'stamp-duty-registration-charges-india-calculator':[('Department of Land Resources, Government of India','https://dolr.gov.in/')],
}
NOTE={
 'advance-tax-calculator':'Tax rules, due dates and rates change with each Finance Act. This page gives an estimate for understanding, not tax advice; confirm with the Income Tax Department or a qualified chartered accountant.',
 'sip-calculator':'Mutual fund returns are not guaranteed and past performance does not predict future results. The projection assumes a constant return you choose and is an illustration, not investment advice.',
 'insurance-premium-calculator':'Actual premiums depend on the insurer, your age, health and policy terms. This is an indicative illustration, not a quote or insurance advice; confirm with the insurer.',
 'stamp-duty-registration-charges-india-calculator':'Stamp duty and registration charges are set by each state and change often. This is an estimate for understanding; confirm the current rate with your state registration office or sub-registrar.'}
check='--check' in sys.argv;ch=0
for slug,links in P.items():
    f='calculators/%s.html'%slug
    try:o=t=open(f,encoding='utf-8').read()
    except FileNotFoundError:continue
    if M not in t:
        blk=M+'<section class="content" aria-label="Sources and limits"><h2>Sources and limits</h2><p>%s</p><ul>%s</ul></section>'%(html.escape(NOTE[slug]),''.join('<li><a href="%s" rel="noopener" target="_blank">%s</a></li>'%(u,html.escape(n)) for n,u in links))
        t=re.sub(r'(</main>)',lambda m:blk+m.group(1),t,count=1)
    if t!=o:
        ch+=1
        if not check:open(f,'w',encoding='utf-8').write(t)
print('finance pages changed:',ch);sys.exit(1 if check and ch else 0)
