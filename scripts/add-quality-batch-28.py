#!/usr/bin/env python3
"""Batch 28: deeper worked content for six high-demand pages (percentage decrease, pence to pounds, dollars in words, inverse cosine, long division, pay day). Idempotent; --check."""
import datetime as dt,html,math,re,sys
S,E='<!--fc-batch28:start-->','<!--fc-batch28:end-->'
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






def words_us(n):
    ones='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
    tens='_ _ twenty thirty forty fifty sixty seventy eighty ninety'.split()
    def b100(x):return ones[x] if x<20 else tens[x//10]+('-'+ones[x%10] if x%10 else '')
    def b1000(x):
        h,r=divmod(x,100);o=[]
        if h:o.append(ones[h]+' hundred')
        if r:o.append(b100(r))
        return ' '.join(o)
    if n==0:return 'zero'
    o=[]
    for v,name in ((10**9,'billion'),(10**6,'million'),(1000,'thousand')):
        if n>=v:o.append(b1000(n//v)+' '+name);n%=v
    if n:o.append(b1000(n))
    return ' '.join(o)
def dollars(x):
    d=int(x);c=round((x-d)*100);return words_us(d)+' dollar'+('' if d==1 else 's')+' and '+words_us(c)+' cent'+('' if c==1 else 's')
add('percentage-decrease-calculator','Percentage Decrease Calculator – Formula and Examples','Percentage decrease = (old − new) ÷ old × 100. Worked examples for price drops, a reversed increase and why a 50% fall needs a 100% rise to recover.',
 'How percentage decrease works, with examples',['Percentage decrease measures how much a value has fallen relative to where it started: (old value − new value) ÷ old value × 100. The starting value is always the base. A price that falls from 80 to 60 has dropped by 20, and 20 ÷ 80 = 25%.','The base matters. A fall is measured against the old value, but a recovery is measured against the new, lower value, so the same number of units is a different percentage each way. After a 50% fall, you need a 100% rise to return to the start. The table shows this for several drops.','To find the new value from a known decrease, multiply by (1 − rate ÷ 100). A 15% discount on 2,000 leaves 2,000 × 0.85 = 1,700. To find the original price from a sale price, divide by (1 − rate ÷ 100): a sale price of 1,700 after 15% off came from 1,700 ÷ 0.85 = 2,000.','Do not confuse percentage decrease with percentage points. If a rate falls from 8% to 6%, it fell 2 percentage points, but that is a 25% decrease in the rate itself.'],
 tbl('Decrease and the rise needed to recover',['Old value','New value','Decrease','Rise needed to recover'],[(ind(o),ind(n),'%.1f%%'%((o-n)/o*100),'%.1f%%'%((o-n)/n*100)) for o,n in ((200,180),(200,150),(200,100),(200,50),(80,60))]),
 [('How do I calculate percentage decrease?','Subtract the new value from the old, divide by the old value and multiply by 100.'),('Can a percentage decrease be more than 100%?','No for a quantity that cannot go below zero, since the largest possible fall is 100%, which means the value reached zero.'),('Why is a 50% fall not undone by a 50% rise?','The rise is applied to the smaller new value. From 100 down to 50, a 50% rise gives only 75; you need 100% to get back to 100.'),('What is the difference between percent and percentage points?','Percentage points are the simple gap between two percentages; percent change compares that gap with the starting percentage.')])
add('pence-to-pounds-converter','Pence to Pounds Converter – Formula and Examples','Pence to pounds: divide pence by 100. Examples for 5p, 99p, 250p and 1,575p, plus how to convert pounds back to pence and write prices correctly.',
 'Converting pence to pounds',['One pound sterling (£1) is made up of 100 pence (100p), so converting pence to pounds is a division by 100: pounds = pence ÷ 100. Moving the decimal point two places to the left does the same thing. 250p is £2.50 and 5p is £0.05.','To go the other way, multiply pounds by 100: £3.75 is 375p. Amounts of a pound or more are normally written with the £ sign and two decimal places (£2.50, not £2.5 or 250p), while amounts under a pound are often written in pence (99p).','Mixing the two in one calculation is a common source of errors. If a fuel price is shown as 142.9p a litre and you buy 40 litres, the cost is 142.9 × 40 = 5,716p, which is £57.16. Check that every figure in a sum uses the same unit before adding or multiplying.','The table lists typical conversions. Rounding to the nearest penny matters when you divide, for example splitting £10 three ways gives £3.33 each, with one penny left over.'],
 tbl('Pence and pounds',['Pence','Pounds'],[('%sp'%ind(p,1 if p!=int(p) else 0),'£%.2f'%(p/100)) for p in (5,25,99,250,1575,5716)]),
 [('How many pence are in a pound?','100 pence make one pound sterling.'),('How do I write £0.50?','As £0.50 or 50p. Both are correct; use one style consistently.'),('How do I convert pounds to pence?','Multiply by 100, so £12.34 is 1,234p.'),('Is a penny the same as a pence?','Penny is the singular and pence is the plural form of the coin or unit, so one penny and two pence.')])
add('dollars-in-words-converter','Dollars in Words Converter – Check Amount Writing Examples','Write a dollar amount in words for cheques: whole dollars in words, cents as a number or words. Examples for $5.00, $123.45, $1,000.01 and $2,500,000.99.',
 'Writing dollar amounts in words',['Cheques and legal documents often state the amount in words as well as figures, so that an altered number can be spotted. The usual pattern is the dollar amount in words, the word "and", then the cents, either in words or as a fraction over 100.','Use hyphens for numbers between 21 and 99 (twenty-one, ninety-nine), write "one dollar" in the singular and "dollars" otherwise, and keep the cents in the same style across the cheque. If the words and the figures disagree, the written words generally take precedence, but banks may reject the cheque, so check both.','The table shows example amounts with the wording generated from the figures. The wording follows American English number names, where a billion is one thousand million.','This tool helps with the wording only. Cheque rules vary by bank and country, so follow your bank guidance for the exact format it accepts.'],
 tbl('Amounts in words',['Amount','In words'],[('$'+format(x,',.2f'),dollars(x)) for x in (5.00,123.45,1000.01,19.99,2500000.99)]),
 [('Do I write "and" before the cents?','Most cheque guides use "and" between dollars and cents.'),('How do I write $0.75?','Seventy-five cents; many cheques write "zero dollars and seventy-five cents".'),('Should cents be words or a fraction?','Either is accepted by most banks, such as "and 45/100"; use the style your bank recommends.'),('Is a hyphen needed in forty-two?','Yes, compound numbers from twenty-one to ninety-nine are hyphenated.')])
add('cos-inverse-calculator','Inverse Cosine Calculator (arccos) – Values and Examples','Inverse cosine (arccos) returns the angle whose cosine is x, for x between −1 and 1. Table of arccos in degrees and radians for common values.',
 'What the inverse cosine returns',['The inverse cosine, written arccos(x) or cos⁻¹(x), answers the question: which angle has a cosine equal to x? The input must lie between −1 and 1, because the cosine of any real angle is in that range. The output is an angle between 0 and π radians (0° to 180°).','For example cos(60°) = 0.5, so arccos(0.5) = 60° = π/3 radians. Because cosine repeats, many angles share the same cosine; arccos returns only the principal value in the range 0° to 180°. Other solutions follow from symmetry: if θ is a solution, so are −θ and θ + 360°n.','Convert between units with radians = degrees × π ÷ 180. Most calculators and programming languages return radians by default, so check the angle mode before comparing results.','A common use is finding the angle between two vectors: angle = arccos of the dot product divided by the product of the lengths. In a right triangle, the angle at a corner is arccos of the adjacent side divided by the hypotenuse.'],
 tbl('Common arccos values',['x','arccos(x) in degrees','arccos(x) in radians'],[('%g'%x,'%.4g°'%math.degrees(math.acos(x)),'%.6g'%math.acos(x)) for x in (1,0.866025,0.707107,0.5,0,-0.5,-1)]),
 [('What is the range of arccos?','0° to 180°, or 0 to π radians.'),('What happens outside −1 to 1?','There is no real angle, so a real calculator reports an error.'),('Is arccos the same as 1/cos?','No. 1/cos(x) is the secant, while cos⁻¹(x) is the inverse function.'),('How do I find an angle in a triangle?','Take arccos of the adjacent side divided by the hypotenuse.')])
add('long-division-calculator','Long Division Calculator – Steps, Remainders and Examples','Long division finds a quotient and remainder step by step. Worked examples for 1,234 ÷ 6, 987 ÷ 13 and 2,000 ÷ 7 with remainders and decimals.',
 'How long division works',['Long division splits a large division into a series of smaller ones. Work from the left: take the first digits of the dividend that are at least as large as the divisor, see how many times the divisor fits, write that digit in the quotient, multiply back, subtract, and bring down the next digit. Repeat until all digits are used. What is left is the remainder.','You can check any result with dividend = divisor × quotient + remainder. For 1,234 ÷ 6, the quotient is 205 and the remainder is 4, since 6 × 205 + 4 = 1,234. If the remainder is not zero, you can carry on by adding a decimal point and bringing down zeros to get a decimal answer.','Common mistakes are skipping a zero in the quotient when the next digit is smaller than the divisor, and subtracting incorrectly. When the divisor does not fit into the digits you have, write a 0 in the quotient and bring down the next digit.','The table lists several divisions with the quotient, remainder and decimal result, all calculated from the formula above.'],
 tbl('Quotients and remainders',['Division','Quotient','Remainder','Decimal'],[('%s ÷ %d'%(ind(a),b),ind(a//b),a%b,'%.4f'%(a/b)) for a,b in ((1234,6),(987,13),(2000,7),(5000,25),(100,8))]),
 [('What is a remainder?','The amount left over after dividing as many whole times as possible.'),('How do I check a long division?','Multiply the quotient by the divisor and add the remainder; the result should equal the dividend.'),('How do I get a decimal answer?','Put a decimal point after the quotient, add zeros to the dividend and keep dividing.'),('What if the divisor is a decimal?','Multiply both numbers by the same power of ten so the divisor becomes a whole number.')])
add('pay-day-calculator','Pay Day Calculator – Pay Dates and Pay Periods Explained','Work out pay dates for weekly, fortnightly, semi-monthly and monthly pay, with the number of pay periods a year and the amount per paycheque.',
 'How pay periods and pay dates work',['Employers pay on a fixed schedule: weekly (52 pay periods a year), every two weeks (26), twice a month (24) or monthly (12). Pay is usually due on the stated date, or on the last working day before it when the date falls on a weekend or holiday, though this depends on the employer and local rules.','To find the amount per paycheque, divide the annual gross pay by the number of periods. Pay every two weeks produces 26 cheques, so in two months of the year you may receive three cheques; twice-a-month pay always gives 24.','To work out your next pay date, add 7, 14 or the right number of days to a known pay date. For monthly pay, use the same calendar day each month, adjusted for weekends if your employer does so.','The table converts a ₹12,00,000 annual salary into per-paycheque amounts for each schedule. These are gross figures before tax, PF and other deductions.'],
 tbl('₹12,00,000 a year by pay schedule',['Schedule','Pay periods a year','Gross per paycheque'],[(n,p,R(1200000/p)) for n,p in (('Weekly',52),('Every two weeks',26),('Twice a month',24),('Monthly',12))]),
 [('Why do some months have three paycheques?','Pay every two weeks creates 26 cheques a year, so two months can contain three pay dates.'),('What if pay day falls on a holiday?','Many employers pay on the previous working day; check your contract or policy.'),('Is net pay the same as gross pay?','No. Net pay is what remains after tax and other deductions.'),('How do I convert monthly pay to weekly?','Multiply by 12 and divide by 52.')])

def block(t,paras,table,faqs):
    h='<section class="content fc-batch28" aria-labelledby="fc-b28-title"><h2 id="fc-b28-title">%s</h2>'%html.escape(t)+''.join('<p>%s</p>'%html.escape(p) for p in paras)+table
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
