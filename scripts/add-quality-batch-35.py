#!/usr/bin/env python3
"""Batch 35: deeper content for pages that already rank for real queries (UK mortgage, temperature, cc to litre, combinations, geometric sequence, sales tax example). Keeps titles and descriptions. Idempotent; --check."""
import datetime as dt,html,math,re,sys
S,E='<!--fc-batch35:start-->','<!--fc-batch35:end-->'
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
def pay(P,r,y):
    i=r/1200;n=12*y;return P*i*(1+i)**n/((1+i)**n-1)
GBP=lambda x:'£'+format(round(x),',')
add('international/uk-mortgage-calculator','','', 'Estimating a monthly mortgage payment, with examples',['For a repayment mortgage, the monthly payment follows the standard formula M = P × i × (1 + i)^n ÷ ((1 + i)^n − 1), where P is the amount borrowed, i is the monthly interest rate (annual rate ÷ 12) and n is the number of monthly payments (years × 12). A £200,000 loan over 25 years at 5% gives n = 300 and i = 0.4167%, so about £1,169 a month.','The term is usually written as years and months in applications; 25 years is 300 months and 25 years 6 months is 306 months. Interest-only deals work differently: the monthly payment is only the interest, P × annual rate ÷ 12, and the loan is not reduced.','The rate you actually get depends on the lender, your deposit, your credit record and the product, and many deals have an initial fixed period after which the rate changes. The rates in the table are illustrations, not offers. Fees, insurance and stamp duty are separate costs; check current figures with your lender and the official government guidance.'],
 tbl('£200,000 repayment mortgage, 25 years',['Illustrative rate','Monthly payment','Total interest over the term'],[('%s%%'%dec(r,2),GBP(pay(200000,r,25)),GBP(pay(200000,r,25)*300-200000)) for r in (3,4,5,6,7)]),
 [('How is a monthly mortgage payment calculated?','With the repayment formula using the amount borrowed, the monthly rate and the number of months.'),('What is the difference between repayment and interest-only?','Repayment pays off both interest and capital; interest-only pays just the interest.'),('How do I enter years and months?','Convert to months: years × 12 plus the extra months.'),('Is the result a quote?','No. Actual payments depend on the lender, fees and rate changes.')])
add('centigrade-to-celsius-converter','','', 'Centigrade and Celsius are the same scale',['"Centigrade" is the older name for the Celsius scale. Both mean the same temperature scale: water freezes at 0° and boils at 100° at standard pressure. The name "Celsius" was adopted officially in 1948, so converting centigrade to Celsius gives the same number: 25 °C centigrade is 25 °C Celsius.','What people usually need is a conversion to Fahrenheit or Kelvin. Fahrenheit = Celsius × 9 ÷ 5 + 32 and Kelvin = Celsius + 273.15. For example 25 °C is 77 °F and 298.15 K. The table lists common values.','A change of 1 °C equals a change of 1 K and 1.8 °F, which matters when you work with temperature differences instead of readings.'],
 tbl('Common temperatures',['Celsius (centigrade)','Fahrenheit','Kelvin'],[('%g °C'%c,'%s °F'%dec(c*9/5+32,1),'%s K'%dec(c+273.15,2)) for c in (-40,0,20,25,37,100)]),
 [('Is centigrade the same as Celsius?','Yes, they are two names for the same scale.'),('How do I convert Celsius to Fahrenheit?','Multiply by 9/5 and add 32.'),('At what temperature are Celsius and Fahrenheit equal?','At −40.'),('How do I convert Celsius to Kelvin?','Add 273.15.')])
add('cc-to-liter-converter','','', 'Converting cubic centimetres to litres',['One cubic centimetre (cc or cm³) is the same volume as one millilitre. A litre is 1,000 millilitres, so litres = cc ÷ 1,000. 1 cc is 0.001 L, 500 cc is 0.5 L and 1,500 cc is 1.5 L.','Engine sizes are given in cc: a 1,000 cc engine has a displacement of about 1 litre and a 150 cc motorbike about 0.15 L. To go the other way multiply litres by 1,000. Remember that one litre is also 1,000 cubic centimetres and equals one cubic decimetre.','For comparison, one US fluid ounce is about 29.57 cc, and a teaspoon of 5 mL is 5 cc.'],
 tbl('cc in litres',['Cubic centimetres (cc)','Litres','Millilitres'],[(ind(c),dec(c/1000),ind(c)) for c in (1,5,150,500,1000,1500,2000)]),
 [('How many cc are in a litre?','1,000.'),('Is a cc the same as a millilitre?','Yes, 1 cc = 1 mL.'),('How do I convert litres to cc?','Multiply by 1,000.'),('What does engine cc mean?','The total volume the cylinders sweep, called displacement.')])
add('combination-calculator','','', 'Working out combinations by hand',['A combination counts the ways to choose r items from n when order does not matter: nCr = n! ÷ (r! × (n − r)!). For 10C3 this is 10 × 9 × 8 ÷ (3 × 2 × 1) = 720 ÷ 6 = 120. A shortcut is to cancel the larger factorial, multiplying only r terms from n downwards and dividing by r!.','Combinations are symmetric: nCr = nC(n − r), so 10C3 and 10C7 are both 120, and you can always use the smaller of r and n − r. Compare with permutations, where order matters: 10P3 = 10 × 9 × 8 = 720, which is 3! times more than 10C3.','Use combinations for choosing a committee, a lottery draw or a hand of cards, and permutations for rankings and codes.'],
 tbl('Examples of nCr',['n','r','nCr','nPr'],[(n,r,ind(math.comb(n,r)),ind(math.perm(n,r))) for n,r in ((5,2),(10,3),(10,7),(20,5),(52,5))]),
 [('What is 10C3?','120.'),('What is the difference between nCr and nPr?','nPr counts ordered selections; nCr counts unordered ones.'),('Why is nCr equal to nC(n−r)?','Choosing r items to take is the same as choosing n − r items to leave.'),('What is 0!?','1, by definition.')])
add('geometric-sequence-calculator','','', 'Terms and sums of a geometric sequence',['In a geometric sequence each term is the previous one multiplied by a constant ratio r. The nth term is a_n = a₁ × r^(n − 1), and the sum of the first n terms is S_n = a₁ × (1 − r^n) ÷ (1 − r) for r ≠ 1. For a₁ = 3 and r = 2, the terms are 3, 6, 12, 24, 48 and the sum of the first five terms is 3 × (2⁵ − 1) = 93.','If |r| < 1 the sequence shrinks toward zero and an infinite sum exists: S∞ = a₁ ÷ (1 − r). For a₁ = 1 and r = 1/2, the infinite sum is 2. If |r| ≥ 1 the infinite sum does not settle on a number.','Geometric sequences model compound growth, depreciation and repeated halving, so they connect directly to compound interest.'],
 tbl('Examples',['First term','Ratio','5th term','Sum of first 5'],[(a,r,dec(a*r**4,4),dec(a*(1-r**5)/(1-r),4)) for a,r in ((3,2),(1,0.5),(10,3),(100,0.9),(2,-2))]),
 [('How do I find the common ratio?','Divide any term by the term before it.'),('When does an infinite sum exist?','When the ratio is between −1 and 1.'),('What is the nth term formula?','a₁ × r^(n−1).'),('How is it related to compound interest?','Each year the amount is multiplied by 1 plus the rate, a constant ratio.')])
add('florida-sales-tax-calculator','','', 'How sales tax is added, with example totals',['Sales tax is the price multiplied by the combined rate, and the total is price plus tax. In Florida a state rate applies and counties can add a discretionary surtax, so the combined rate depends on the county. Check the rate for your county with the Florida Department of Revenue before relying on a result.','This page uses illustrative combined rates of 6%, 7% and 7.5%, not official figures for any county. To remove tax from a total, divide by 1 plus the rate: a total of 107 at 7% came from 107 ÷ 1.07 = 100.','Some goods, such as certain groceries and medicine, are exempt or treated differently, and rules change, so treat the result as an estimate.'],
 tbl('Total on a $100 purchase',['Illustrative rate','Tax','Total'],[('%s%%'%dec(r,2),'$%.2f'%r,'$%.2f'%(100+r)) for r in (6,7,7.5)]),
 [('How do I add sales tax?','Multiply the price by the rate and add the tax to the price.'),('Why can the rate differ by county?','Counties can add their own surtax.'),('How do I remove tax from a total?','Divide by 1 plus the rate as a decimal.'),('Are all items taxed?','No, some items are exempt.')])

def block(t,paras,table,faqs):
    h='<section class="content fc-batch35" aria-labelledby="fc-b35-title"><h2 id="fc-b35-title">%s</h2>'%html.escape(t)+''.join('<p>%s</p>'%html.escape(p) for p in paras)+table
    return S+h+'<h3>More specific questions</h3>'+''.join('<details><summary>%s</summary><p>%s</p></details>'%(html.escape(q),html.escape(a)) for q,a in faqs)+'</section>'+E
pending=0;check='--check' in sys.argv;missing=[]
for slug,(title,desc,t,paras,table,faqs) in P.items():
    f=('%s.html'%slug) if '/' in slug else ('calculators/%s.html'%slug)
    try:h=open(f,encoding='utf-8').read()
    except FileNotFoundError:missing.append(slug);continue
    b=block(t,paras,table,faqs)
    n=re.sub(re.escape(S)+r'.*?'+re.escape(E),lambda m:b,h,flags=re.S) if S in h else h.replace('</main>',b+'\n</main>',1)
    if 0:n=re.sub(r'<title>.*?</title>','<title>%s</title>'%html.escape(title+(' | Friendly Calculator' if len(title+' | Friendly Calculator')<=65 else '')),n,count=1,flags=re.S)
    if 0:n=re.sub(r'(<meta name="description" content=")[^"]*(")',lambda m:m.group(1)+html.escape(desc,quote=True)+m.group(2),n,count=1)
    n=re.sub(r'<meta name="robots" content="noindex,follow(,max-image-preview:large)?"[^>]*>','<meta name="robots" content="index,follow,max-image-preview:large">',n)
    if n!=h:
        pending+=1
        if not check:open(f,'w',encoding='utf-8').write(n)
if missing:print('missing',missing)
if check:print('pending:',pending);sys.exit(1 if pending else 0)
print('updated',pending,'of',len(P))
