#!/usr/bin/env python3
"""Batch 31: deeper worked content for area units, subtraction, e^x, Avogadro and percentage increase (pages near the first results page). Idempotent; --check."""
import datetime as dt,html,math,re,sys
S,E='<!--fc-batch31:start-->','<!--fc-batch31:end-->'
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
ACRE=4046.8564224
add('acre-to-are-conversion-calculator','Acre to Are Converter – Formula, Table and Examples','Acre to are: 1 acre = 40.4686 ares, since an acre is 4,046.856 m² and an are is 100 m². Table for 1 to 100 acres with the reverse conversion.',
 'Converting acres to ares',['An are is a metric unit of area equal to 100 square metres (a square 10 m by 10 m). An international acre is defined as exactly 4,046.8564224 square metres. So 1 acre = 4,046.8564224 ÷ 100 = 40.468564224 ares.','To convert, multiply acres by 40.4686. For example 5 acres × 40.4686 = 202.343 ares. To go the other way, divide ares by 40.4686, or multiply by 0.0247105. One hectare is 100 ares, so an acre is also about 0.4047 hectare.','Land records in some places use local units that differ from the international acre, so check which definition your document uses before relying on a converted figure.'],
 tbl('Acres in ares',['Acres','Ares','Square metres'],[(dec(a),dec(a*ACRE/100,2),ind(a*ACRE)) for a in (0.5,1,2,5,10,100)]),
 [('How many ares are in an acre?','About 40.4686 ares.'),('How many square metres is an are?','100 square metres.'),('How do I convert ares to acres?','Divide by 40.4686.'),('Is an are the same as a hectare?','No. A hectare is 100 ares, or 10,000 square metres.')])
add('ares-to-hectares-calculator','Ares to Hectares Converter – Formula and Examples','Ares to hectares: divide by 100, because 1 hectare = 100 ares = 10,000 m². Examples for 25, 150, 640 and 5,000 ares and conversion back.',
 'Converting ares to hectares',['A hectare is 10,000 square metres and an are is 100 square metres, so 1 hectare equals 100 ares. To convert ares to hectares, divide by 100; to convert hectares to ares, multiply by 100. 250 ares is 2.5 hectares.','Both units are used for measuring land. The are is a small unit, handy for plots and gardens, while the hectare is used for fields and farms. One hectare is about 2.471 acres, so 100 ares is about 2.471 acres.','Because these are exact multiples, the conversion has no rounding error as long as you keep the decimal places you need.'],
 tbl('Ares in hectares',['Ares','Hectares','Acres (approx.)'],[(ind(a),dec(a/100),dec(a*100/ACRE,3)) for a in (25,50,150,640,5000)]),
 [('How many ares are in a hectare?','100.'),('How many square metres are in an are?','100.'),('How do I convert hectares to ares?','Multiply by 100.'),('How many acres is a hectare?','About 2.471 acres.')])
add('subtraction-calculator','Subtraction Calculator – Borrowing, Negatives and Examples','Subtract numbers with column subtraction and borrowing. Worked examples for 1,000 − 387, 52.4 − 8.75 and a negative result, with a check by addition.',
 'How subtraction works, including borrowing',['Subtraction finds the difference between two numbers: minuend − subtrahend = difference. In column subtraction, line up place values and subtract from the right. When the top digit is smaller than the bottom one, borrow ten from the next column to the left. For 1,000 − 387: borrow across the zeros to get 613.','With decimals, line up the decimal points and pad with zeros: 52.40 − 8.75 = 43.65. If the number you subtract is larger, the result is negative: 25 − 40 = −15, found by subtracting the smaller from the larger and adding the minus sign.','To check, add the difference to the number you subtracted: 613 + 387 = 1,000. Unlike addition, subtraction is not commutative, so 10 − 4 is not the same as 4 − 10.'],
 tbl('Worked differences',['Subtraction','Result'],[('1,000 − 387',ind(1000-387)),('52.4 − 8.75','%.2f'%(52.4-8.75)),('25 − 40',25-40),('3,507 − 1,268',ind(3507-1268)),('0.5 − 0.125','%.3f'%(0.5-0.125))]),
 [('What is borrowing?','Taking ten from the next column to the left when the top digit is too small.'),('How do I check a subtraction?','Add the result to the subtrahend; you should get the minuend.'),('What if the second number is bigger?','The result is negative.'),('Does order matter?','Yes, a − b is the negative of b − a.')])
add('e-calculator-ex-e-raised-to-power-of-x','e^x Calculator – Values of e Raised to a Power','e^x with e ≈ 2.71828. Table of e^x for x from −2 to 10, how e^x relates to ln, and uses in compound interest and growth.',
 'What e^x means',['The constant e is about 2.718281828. The exponential function e^x raises e to the power x, and its inverse is the natural logarithm: ln(e^x) = x. e^0 = 1, e^1 ≈ 2.71828 and e^−1 ≈ 0.36788. For negative x the value is a fraction between 0 and 1, and it is always positive.','The function grows quickly: e^10 is about 22,026. It appears in continuous compounding (A = P × e^(rt)), population growth and radioactive decay (N = N₀ × e^(−λt)). For continuous compounding at 8% for 5 years, the growth factor is e^0.4 ≈ 1.4918.','You can combine powers with e^(a+b) = e^a × e^b. To solve e^x = y for x, take the natural logarithm: x = ln(y).'],
 tbl('Values of e^x',['x','e^x'],[('%g'%x,'%.6g'%math.exp(x)) for x in (-2,-1,0,0.5,1,2,5,10)]),
 [('What is e?','An irrational constant, approximately 2.71828.'),('What is e^0?','1.'),('How do I undo e^x?','Use the natural logarithm, ln.'),('Where is e^x used?','Continuous compounding, growth and decay models.')])
add('avogadros-number-calculator','Avogadro Number Calculator – Moles, Particles and Examples','Avogadro constant 6.02214076×10²³ per mole. Particles = moles × N_A. Examples for 0.5, 1, 2 and 10 mol, and converting particles to moles.',
 'Using Avogadro\'s number',['The Avogadro constant, N_A, is exactly 6.02214076 × 10²³ per mole in the SI system. One mole of any substance contains that many elementary entities (atoms, molecules or ions). Number of particles = moles × N_A, and moles = particles ÷ N_A.','To go from mass to particles, first find the moles: moles = mass ÷ molar mass. For example, 18 g of water has a molar mass of about 18 g/mol, so it is 1 mole, or about 6.022 × 10²³ molecules. 44 g of carbon dioxide is also about 1 mole.','Results are very large or small, so they are written in scientific notation. Keep the significant figures consistent with your inputs.'],
 tbl('Particles from moles',['Moles','Particles'],[('%g'%m,'%.4e'%(m*6.02214076e23)) for m in (0.001,0.5,1,2,10)]),
 [('What is a mole?','The amount of substance containing 6.02214076 × 10²³ entities.'),('How do I find molecules from grams?','Divide by molar mass, then multiply by N_A.'),('Is Avogadro\'s number exact?','Yes, it is fixed in the SI definition of the mole.'),('What are the units?','Per mole (mol⁻¹).')])
add('percentage-increase-calculator','Percentage Increase Calculator – Formula and Examples','Percentage increase = (new − old) ÷ old × 100. Examples for a salary rise, price increase and growth, and how to find the new value from a rate.',
 'How percentage increase works',['Percentage increase compares the rise with the starting value: (new value − old value) ÷ old value × 100. If a price goes from 80 to 100, the increase is 20 ÷ 80 = 25%.','To find the new value from a known rate, multiply by (1 + rate ÷ 100): a 10% raise on 40,000 gives 44,000. To find the original value from a result after an increase, divide by (1 + rate ÷ 100): 44,000 ÷ 1.10 = 40,000.','The old value is the base. A 25% rise followed by a 25% fall does not return to the start, because the fall is applied to a larger number.'],
 tbl('Percentage increase examples',['Old value','New value','Increase'],[(ind(o),ind(n),'%s%%'%dec((n-o)/o*100,2)) for o,n in ((80,100),(40000,44000),(250,300),(1200,1500),(15,20))]),
 [('How do I calculate percentage increase?','Subtract the old from the new, divide by the old and multiply by 100.'),('How do I add a percentage to a number?','Multiply by 1 plus the rate as a decimal.'),('Can an increase be over 100%?','Yes, when the new value is more than double the old.'),('Is it the same as percentage points?','No. Points are the simple gap between two percentages.')])

def block(t,paras,table,faqs):
    h='<section class="content fc-batch31" aria-labelledby="fc-b31-title"><h2 id="fc-b31-title">%s</h2>'%html.escape(t)+''.join('<p>%s</p>'%html.escape(p) for p in paras)+table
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
