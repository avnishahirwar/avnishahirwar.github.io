#!/usr/bin/env python3
"""Batch 22: worked examples for pages that already show Search Console demand; flips them to index. Idempotent; --check."""
import datetime as dt,html,re,sys
S,E='<!--fc-batch22:start-->','<!--fc-batch22:end-->'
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

from math import comb
add('combination-calculator','Combination Calculator – nCr Formula and Worked Examples','Combination calculator: nCr = n! ÷ (r!(n−r)!). See how to calculate 10C3 and other combinations with worked values.',
 'How to calculate nCr (for example 10C3)',['A combination counts the ways to choose r items from n when order does not matter: nCr = n! ÷ (r! × (n − r)!). For 10C3 this is 10 × 9 × 8 ÷ (3 × 2 × 1) = 120.','Combinations are symmetric, so nCr = nC(n−r); 10C3 and 10C7 are both 120. Use permutations instead when order matters.'],
 tbl('Sample combinations',['n','r','nCr'],[(n,r,ind(comb(n,r))) for n,r in ((5,2),(10,3),(10,5),(20,3),(52,5),(49,6))]),
 [('Is 0C0 equal to 1?','Yes. There is exactly one way to choose nothing.'),('What is the difference from a permutation?','A permutation counts ordered selections, so nPr = nCr × r!.')])
add('cps-calculator','CPS Calculator – Clicks Per Second Formula and Test Table','Clicks per second (CPS) calculator: CPS = clicks ÷ seconds. See the formula, how to read a 5, 10 or 60 second click test, and a worked table.',
 'How clicks per second is calculated',['CPS = number of clicks ÷ test time in seconds. If you make 60 clicks in 10 seconds your CPS is 6. Tests of 5, 10 and 60 seconds are common; shorter tests allow a higher burst rate.','The table shows the CPS for different click counts and test lengths. Results depend on your mouse, finger technique and test length, so compare scores only between identical tests.'],
 tbl('CPS for common tests',['Clicks','5 seconds','10 seconds','60 seconds'],[(c,'%.1f'%(c/5),'%.1f'%(c/10),'%.2f'%(c/60)) for c in (30,50,100,300)]),
 [('Is a higher CPS always better?','Only within the same test length; short bursts give higher CPS than long tests.'),('Does the mouse matter?','Yes. Device, double-clicking and technique change the result.')])
add('commission-calculator','Commission Calculator – Formula and Tiered Commission Examples','Commission calculator: commission = sales × rate. Worked examples for flat and tiered rates, with take-home earnings.',
 'Commission formula and a tiered example',['Flat commission = sales × commission rate. For ₹5,00,000 of sales at 4% the commission is ₹20,000. A tiered plan pays a higher rate on sales above a threshold, and only the part above the threshold earns the higher rate.','Example of a tiered plan: 3% on the first ₹3,00,000 and 5% above it. Your own plan may use different bands, so enter its rates.'],
 tbl('Tiered commission (3% to ₹3,00,000, 5% above)',['Sales','Commission','Effective rate'],[(R(x),R(min(x,300000)*0.03+max(x-300000,0)*0.05),'%.2f%%'%((min(x,300000)*0.03+max(x-300000,0)*0.05)/x*100)) for x in (200000,300000,500000,1000000)]),
 [('Is commission taxed?','Yes, as income. Check your local tax rules.'),('Do all plans use tiers?','No. Many pay a flat percentage.')])
add('minutes-to-hours-calculator','Minutes to Hours Converter – Formula and Table','Convert minutes to hours: hours = minutes ÷ 60. See decimal hours and hours-and-minutes for common values.',
 'Converting minutes to hours',['Hours = minutes ÷ 60. For example 90 minutes is 1.5 hours, or 1 hour 30 minutes. To get hours and minutes, divide by 60 for the whole hours and keep the remainder as minutes.','Payroll and timesheets often need decimal hours: 45 minutes is 0.75 hours and 20 minutes is 0.33 hours.'],
 tbl('Minutes to hours',['Minutes','Decimal hours','Hours and minutes'],[(m,'%.2f'%(m/60),'%d h %d min'%(m//60,m%60)) for m in (15,20,45,90,150,480)]),
 [('How do I convert 45 minutes to hours?','45 ÷ 60 = 0.75 hours.'),('Why round 20 minutes to 0.33?','20 ÷ 60 = 0.3333…, usually rounded to two decimals.')])
add('hex-converter','Hex Converter – Hexadecimal to Decimal and Binary','Convert hexadecimal to decimal and binary: each hex digit is worth 16 times the digit to its right. Worked examples included.',
 'How hexadecimal conversion works',['Hexadecimal uses digits 0–9 and A–F (A = 10 … F = 15). Each position is a power of 16: 0x1F = 1 × 16 + 15 = 31. Each hex digit equals exactly four binary digits, which makes hex a compact way to write binary.','The table shows common values.'],
 tbl('Hex, decimal and binary',['Hex','Decimal','Binary'],[(h,str(int(h,16)),bin(int(h,16))[2:]) for h in ('A','1F','FF','100','7FFF','FFFF')]),
 [('Why is FF equal to 255?','15 × 16 + 15 = 255, the largest value of one byte.'),('Are hex letters case sensitive?','No. a–f and A–F mean the same.')])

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
