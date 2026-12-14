#!/usr/bin/env python3
"""Quality batch 19: UPS pension and tax-loss harvesting guidance with computed examples. Idempotent; --check."""
import html,re,sys
S,E='<!--fc-batch19:start-->','<!--fc-batch19:end-->'
def f0(x):
    s=str(round(x))
    if len(s)<=3:return s
    h,t=s[:-3],s[-3:]
    parts=[]
    while len(h)>2:parts.insert(0,h[-2:]);h=h[:-2]
    if h:parts.insert(0,h)
    return ','.join(parts)+','+t
def tbl(cap,head,rows):
    th=''.join('<th style="text-align:left;padding:6px;border-bottom:1px solid #d9e0e7">%s</th>'%html.escape(h) for h in head)
    tr=''.join('<tr>'+''.join('<td style="padding:6px;border-bottom:1px solid #eef1f4">%s</td>'%html.escape(str(c)) for c in r)+'</tr>' for r in rows)
    return '<div style="overflow-x:auto"><table style="width:100%%;border-collapse:collapse"><caption style="text-align:left;font-weight:700;margin:8px 0">%s</caption><thead><tr>%s</tr></thead><tbody>%s</tbody></table></div>'%(html.escape(cap),th,tr)
def ups(b,y):
    p=0.5*b*min(y/25,1)
    return max(p,10000) if y>=10 else p
rows=[]
for b,y in ((60000,25),(60000,20),(60000,15),(60000,10),(20000,10),(100000,25)):
    a=ups(b,y);rows.append(('₹%s'%f0(b),y,'₹%s'%f0(a),'₹%s'%f0(a*0.6)))
P={}
P['ups-pension-calculator']=('How the Unified Pension Scheme assured payout works',
 ['The Unified Pension Scheme (UPS) is a pension option for central government employees under the National Pension System, effective 1 April 2025. According to PFRDA, the assured payout is 50% of the average basic pay over the last 12 months before superannuation, payable after 25 years of qualifying service. With fewer years, a proportionate payout applies for service between 10 and 25 years, and a minimum assured payout of ₹10,000 a month applies after 10 years of service.',
  'If the subscriber dies, the legally wedded spouse receives 60% of the payout the subscriber was receiving. Both amounts are linked to inflation through dearness relief as notified by the government. On superannuation there is also a lump sum of one-tenth of monthly pay plus dearness allowance for every completed six months of service. This page calculates only the assured payout, not the lump sum.',
  'The table applies the simple proportionate rule from the page: 50% of average basic pay multiplied by years of service divided by 25, with the ₹10,000 floor after 10 years. A person with ₹60,000 average basic pay and 25 years gets ₹30,000, and with 20 years gets ₹24,000.'],
 tbl('Assured payout and family payout by average basic pay and service',['Average basic pay (last 12 months)','Qualifying service (years)','Assured payout per month','Family payout (60%)'],rows),
 [('Who can choose UPS?','Central government employees covered by NPS on 1 April 2025, new recruits from that date, and some earlier retirees who meet the conditions on the PFRDA page.'),('Is the result an official figure?','No. It is a simplified estimate. For a decision use the official PFRDA or NPS Trust calculator and your department records.')])
# tax harvesting
rate=0.20
P['tax-harvesting-calculator']=('How tax-loss harvesting works for equity in India',
 ['Tax-loss harvesting means selling an investment at a loss and using that loss to reduce tax on gains. In India a short-term capital loss can be set off against both short-term and long-term capital gains, while a long-term capital loss can be set off only against long-term gains. Unused losses can generally be carried forward for eight assessment years if the return is filed on time.',
  'For listed equity shares and equity mutual funds held for more than 12 months, long-term gains above ₹1.25 lakh a year are taxed at 12.5%. Short-term gains on the same assets are taxed at 20%. Reports on Budget 2026 say these rates were left unchanged for the financial year 2026-27, but you should confirm the current rate on the income tax website before acting. Surcharge and 4% cess are extra.',
  'Suppose you have realised short-term gains of ₹80,000 and a short-term loss of ₹50,000 on another holding. Without the loss the tax is ₹16,000. With the loss matched, the gain is ₹30,000 and the tax is ₹6,000, which saves ₹10,000 before costs. India has no specific wash-sale rule, but a transaction with no commercial substance can be questioned, so keep records and speak to a tax professional.'],
 tbl('Illustration at 20% short-term rate, before surcharge and cess',['Item','Without harvesting','With ₹50,000 loss matched'],[('Short-term gain','₹80,000','₹80,000'),('Loss set off','₹0','₹50,000'),('Taxable gain','₹80,000','₹30,000'),('Tax at 20%','₹%s'%f0(80000*rate),'₹%s'%f0(30000*rate)),('Tax saved','','₹%s'%f0(50000*rate))]),
 [('Which gains can a loss be set off against?','A short-term loss against short-term and long-term gains. A long-term loss only against long-term gains.'),('Can I carry the loss forward?','Generally for eight assessment years, provided the return was filed on or before the due date.')])
def block(t,paras,table,faqs):
    h='<section class="content fc-batch19" aria-labelledby="fc-b19-title"><h2 id="fc-b19-title">%s</h2>'%html.escape(t)+''.join('<p>%s</p>'%html.escape(p) for p in paras)+table
    h+='<h3>More specific questions</h3>'+''.join('<details><summary>%s</summary><p>%s</p></details>'%(html.escape(q),html.escape(a)) for q,a in faqs)
    return S+h+'</section>'+E
pending=0;check='--check' in sys.argv
for slug,(t,paras,table,faqs) in P.items():
    f='calculators/%s.html'%slug;h=open(f,encoding='utf-8').read();b=block(t,paras,table,faqs)
    n=re.sub(re.escape(S)+r'.*?'+re.escape(E),lambda m:b,h,flags=re.S) if S in h else h.replace('</main>',b+'\n</main>',1)
    if n!=h:
        pending+=1
        if not check:open(f,'w',encoding='utf-8').write(n)
if check:print('pending:',pending);sys.exit(1 if pending else 0)
print('updated',pending)
