#!/usr/bin/env python3
"""Batch 27: salary period conversions (annual to monthly, weekly, daily, hourly). Idempotent; --check."""
import datetime as dt,html,re,sys
S,E='<!--fc-batch27:start-->','<!--fc-batch27:end-->'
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





add('salary-calculator','Salary Calculator – CTC to Monthly Breakup Example','Salary calculator: how an annual CTC splits into basic, HRA, PF and monthly pay, with a worked example before income tax.',
 'Convert annual salary to monthly, weekly, daily and hourly pay',['To compare pay across periods, divide the annual figure: monthly = annual ÷ 12, weekly = annual ÷ 52, daily = annual ÷ 260 (five working days a week) and hourly = annual ÷ 2,080 (260 days × 8 hours). Reverse it by multiplying: an hourly rate × 2,080 gives the annual salary.','These divisors are common conventions, not legal rules. Employers may use 26 or 30 days for a month, count different working days or pay for fewer hours, so the daily and hourly figures on your payslip can differ. All amounts are before tax and deductions.'],
 tbl('Pay by period (260 working days, 8-hour days)',['Annual salary','Monthly','Weekly','Daily','Hourly'],[(R(a),R(a/12),R(a/52),R(a/260),R(a/2080)) for a in (300000,600000,1200000,2400000)]),
 [('How do I convert monthly salary to annual?','Multiply by 12. For example, ₹50,000 a month is ₹6,00,000 a year before tax.'),('How do I find per-day salary?','Many employers divide monthly pay by 30 or by the days in the month; dividing annual pay by 260 gives a working-day rate. Check which method your employer uses.'),('Is hourly pay x 2,080 always the annual salary?','Only if you work 40 hours a week for 52 weeks. Unpaid leave or different hours change it.')])

def block(t,paras,table,faqs):
    h='<section class="content fc-batch27" aria-labelledby="fc-b27-title"><h2 id="fc-b27-title">%s</h2>'%html.escape(t)+''.join('<p>%s</p>'%html.escape(p) for p in paras)+table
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
