#!/usr/bin/env python3
"""Batch 33: deeper worked content for decagram to gram, STP, annuity and a sales tax example. Idempotent; --check."""
import datetime as dt,html,math,re,sys
S,E='<!--fc-batch33:start-->','<!--fc-batch33:end-->'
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






def dec(x,n=4):return ('%.*f'%(n,x)).rstrip('0').rstrip('.')
def pv(pmt,r,n):return pmt*(1-(1+r/100)**-n)/(r/100)
def fv(pmt,r,n):return pmt*((1+r/100)**n-1)/(r/100)
add('decagram-to-gram-calculator','Decagram to Gram Converter – Formula and Examples','Decagram to gram: multiply by 10, since 1 dag = 10 g. Examples for 0.5, 2.5, 12 and 100 dag, with kilograms and ounces.',
 'Converting decagrams to grams',['The decagram (symbol dag) is a metric unit of mass equal to 10 grams. To convert decagrams to grams, multiply by 10: 2.5 dag is 25 g. To convert grams to decagrams, divide by 10. 100 dag equals 1 kilogram.','The decagram is rarely used in English-speaking countries but is common on food labels and in shops in parts of Europe, such as Hungary and Slovakia, where recipes and deli counters may use "dkg". To compare with imperial units, one ounce is about 28.35 g, so 1 dag is about 0.353 oz.','Because the conversion is an exact factor of ten, you only need to move the decimal point one place. Check the unit symbol on a recipe, since "dag" and "dkg" both mean decagram.'],
 tbl('Decagrams in other units',['Decagrams','Grams','Kilograms','Ounces (approx.)'],[(dec(d),dec(d*10),dec(d/100),dec(d*10/28.349523,2)) for d in (0.5,2.5,12,25,100)]),
 [('How many grams is one decagram?','10 grams.'),('How many decagrams in a kilogram?','100.'),('What is dkg?','An alternative abbreviation for decagram.'),('How do I convert grams to ounces?','Divide by about 28.35.')])
add('stp-calculator','STP Calculator – Standard Temperature and Pressure Gas Volume','At STP (IUPAC: 273.15 K and 100 kPa) one mole of an ideal gas occupies about 22.711 L. Examples of moles to volume and the ideal gas law.',
 'Standard temperature and pressure',['Standard temperature and pressure (STP) fix reference conditions so gas volumes can be compared. The current IUPAC definition is 273.15 K (0 °C) and 100 kPa. Older textbooks use 101.325 kPa (1 atm), which gives a molar volume of 22.414 L/mol; with 100 kPa the molar volume is about 22.711 L/mol. Always check which definition your course or data sheet uses.','The ideal gas law PV = nRT gives the volume: V = nRT ÷ P. With R = 8.314 J/(mol·K), T = 273.15 K and P = 100,000 Pa, one mole has V = 0.022711 m³ = 22.711 L. For other moles, multiply: 0.5 mol takes 11.36 L.','Real gases deviate from ideal behaviour at high pressure or low temperature, so this is an approximation. Do not confuse STP with room-temperature conditions such as 25 °C.'],
 tbl('Volume of an ideal gas at 273.15 K',['Moles','Volume at 100 kPa (L)','Volume at 101.325 kPa (L)'],[(dec(n),dec(n*8.314462618*273.15/100,3),dec(n*8.314462618*273.15/101.325,3)) for n in (0.1,0.5,1,2,5)]),
 [('What is STP?','Reference conditions for gases; IUPAC uses 273.15 K and 100 kPa.'),('What is the molar volume at STP?','About 22.711 L/mol at 100 kPa, or 22.414 L/mol at 1 atm.'),('Why are there two values?','The reference pressure was redefined from 1 atm to 100 kPa.'),('Does it apply to real gases?','Only approximately.')])
add('annuity-calculator','Annuity Calculator – Present Value and Future Value Examples','Ordinary annuity: PV = PMT × (1 − (1+r)^−n) ÷ r and FV = PMT × ((1+r)^n − 1) ÷ r. Examples for ₹10,000 a month at 6% a year.',
 'Present and future value of an annuity',['An ordinary annuity is a series of equal payments made at the end of each period. Its future value is PMT × ((1 + r)^n − 1) ÷ r and its present value is PMT × (1 − (1 + r)^−n) ÷ r, where r is the rate per period and n the number of periods. For monthly payments, r is the annual rate ÷ 12 and n is the number of months.','For payments of ₹10,000 a month at 6% a year (0.5% a month) over 10 years (120 months), the future value is about ₹16.4 lakh, while the present value is about ₹9.0 lakh. The present value is what a lump sum today would equal; the future value is what the payments grow to.','An annuity due pays at the start of each period, which multiplies the result by (1 + r). Interest rates and taxes change in practice, so treat the figures as illustrations.'],
 tbl('₹10,000 a month at 6% a year',['Years','Present value','Future value'],[('%d'%y,R(pv(10000,0.5,12*y)),R(fv(10000,0.5,12*y))) for y in (5,10,15,20)]),
 [('What is an ordinary annuity?','Equal payments made at the end of each period.'),('What is the difference between PV and FV?','PV is the value today; FV is the value at the end after interest.'),('What is an annuity due?','Payments are made at the start of each period.'),('How do I use monthly payments?','Use the annual rate divided by 12 and the number of months.')])
add('california-sales-tax-calculator','California Sales Tax Calculator – Method and Example Totals','Sales tax = price × rate. Example totals for a $100 purchase at illustrative combined rates of 7.25%, 8.5%, 9.5% and 10.25%, and the price before tax.',
 'How sales tax is added in California',['Sales tax is the price multiplied by the combined rate, and the total is price plus tax. California applies a statewide base rate, and cities and districts can add their own, so the combined rate depends on where the sale happens. Use the rate on your receipt or the state tax agency site for your location.','This page uses illustrative combined rates of 7.25%, 8.5%, 9.5% and 10.25%, not official figures for any place. To find the price before tax from a total, divide by 1 plus the rate: a total of 108.50 at 8.5% came from 108.50 ÷ 1.085 = 100.','Some items are exempt or taxed differently and rates change, so confirm with the official source before invoicing.'],
 tbl('Total on a $100 purchase',['Illustrative rate','Tax','Total'],[('%s%%'%dec(r,2),'$%.2f'%r,'$%.2f'%(100+r)) for r in (7.25,8.5,9.5,10.25)]),
 [('How do I add sales tax?','Multiply the price by the rate and add the result.'),('How do I remove tax from a total?','Divide by 1 plus the rate as a decimal.'),('Why do rates differ within a state?','Local districts can add taxes.'),('Where do I find my rate?','On a receipt or the state tax agency website.')])

def block(t,paras,table,faqs):
    h='<section class="content fc-batch33" aria-labelledby="fc-b33-title"><h2 id="fc-b33-title">%s</h2>'%html.escape(t)+''.join('<p>%s</p>'%html.escape(p) for p in paras)+table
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
