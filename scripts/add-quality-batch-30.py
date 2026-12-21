#!/usr/bin/env python3
"""Batch 30: deeper worked content for playback speed, inch fractions, torque units, decimal to percent, pasta and addition. Idempotent; --check."""
import datetime as dt,html,math,re,sys
S,E='<!--fc-batch30:start-->','<!--fc-batch30:end-->'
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






from fractions import Fraction
def dec(x):return ('%.4f'%x).rstrip('0').rstrip('.')
def mmss(sec):
    sec=round(sec);return '%d:%02d'%divmod(sec,60)
def frac(x,den):
    n=round(x*den);w,r=divmod(n,den)
    if r==0:return str(w)
    f=Fraction(r,den);return (str(w)+' ' if w else '')+'%d/%d'%(f.numerator,f.denominator)
add('playback-speed-calculator','Playback Speed Calculator – New Duration at 1.25x, 1.5x, 2x','New duration = original duration ÷ speed. Examples for a 60-minute video at 0.75x, 1.25x, 1.5x and 2x, plus time saved.',
 'How playback speed changes duration',['Playing something faster shortens it in proportion to the speed: new duration = original duration ÷ speed. A 60-minute video at 2x takes 30 minutes, at 1.5x takes 40 minutes and at 0.5x takes 120 minutes. The time saved is the original duration minus the new duration.','Speed multipliers are relative to normal speed (1x). 1.25x is 25% faster, which shortens a recording by 20%, not 25%, because the divisor is 1.25. To work out the speed needed to fit content into a set time, divide the original duration by the target duration.','Faster playback is fine for lectures and podcasts, but comprehension drops for dense material at high speeds, and some players change pitch unless pitch correction is on.'],
 tbl('A 60-minute video at different speeds',['Speed','New duration','Time saved'],[('%gx'%v,mmss(3600/v),mmss(3600-3600/v) if v>=1 else '–') for v in (0.75,1,1.25,1.5,1.75,2)]),
 [('How do I calculate the new length?','Divide the original duration by the speed.'),('What speed fits 90 minutes into 60?','90 ÷ 60 = 1.5x.'),('Why is 1.25x only 20% shorter?','The duration is divided by 1.25, which equals multiplying by 0.8.'),('Does speed change the pitch?','It can; many players offer pitch correction.')])
add('inches-to-fraction-calculator','Inches to Fraction Calculator – Decimal Inches to 1/16 and 1/32','Convert decimal inches to the nearest fraction. Examples to the nearest 1/16 and 1/32 for 0.375, 2.6, 5.83 and 7.1 inches, and how rounding works.',
 'Turning decimal inches into fractions',['Tape measures and woodworking plans use fractions of an inch, while calculators and CAD give decimals. To convert, multiply the decimal part by the denominator you want (such as 16 or 32), round to the nearest whole number and put that over the denominator, then reduce. For 0.375: 0.375 × 16 = 6, so 6/16, which reduces to 3/8.','Most results are rounded. 2.6 inches is 2 and 0.6 × 16 = 9.6, which rounds to 10, so 2 10/16 = 2 5/8 inch (2.625 in). The error is 0.025 inch. A finer denominator such as 1/32 gives a smaller error.','Always say which denominator you rounded to and, for cutting or machining, which direction to round so the part is not undersized.'],
 tbl('Nearest fractions',['Decimal inches','Nearest 1/16','Nearest 1/32'],[('%g'%x,frac(x,16),frac(x,32)) for x in (0.375,2.6,5.83,7.1,0.1)]),
 [('How do I convert 0.375 inch to a fraction?','3/8 inch.'),('What is 0.5 inch?','1/2 inch.'),('Which denominator should I use?','Use the finest one your measuring tool can read, commonly 1/16 or 1/32.'),('How do I convert a fraction to decimal?','Divide the top by the bottom.')])
add('inch-pounds-to-foot-pounds-calculator','Inch Pounds to Foot Pounds Calculator – Torque Conversion','Torque: foot-pounds = inch-pounds ÷ 12 and inch-pounds = foot-pounds × 12. Examples for 60, 120, 600 and 1,200 in-lb with N·m equivalents.',
 'Converting torque between inch-pounds and foot-pounds',['A foot is 12 inches, so one foot-pound (ft-lb) of torque equals 12 inch-pounds (in-lb). Divide inch-pounds by 12 for foot-pounds, and multiply foot-pounds by 12 for inch-pounds. 120 in-lb is 10 ft-lb.','Small fasteners are often specified in in-lb and larger ones in ft-lb, so a torque wrench set to the wrong unit can under- or over-tighten by a factor of 12. To convert to newton-metres, multiply foot-pounds by 1.3558 (so 1 N·m is about 8.85 in-lb).','Always follow the torque value and unit given by the manufacturer and check that the wrench scale matches.'],
 tbl('Torque conversions',['Inch-pounds','Foot-pounds','Newton-metres'],[(ind(x),dec(x/12),'%.2f'%(x/12*1.3558179)) for x in (60,120,240,600,1200)]),
 [('How many inch-pounds are in a foot-pound?','12.'),('How do I convert ft-lb to N·m?','Multiply by about 1.3558.'),('Is a foot-pound the same as a pound-foot?','For torque, yes; the unit name is written either way.'),('What happens if I use the wrong unit?','The fastener can be tightened 12 times too little or too much.')])
add('decimal-to-percent-converter','Decimal to Percent Converter – Formula and Examples','Decimal to percent: multiply by 100 and add the % sign. Examples for 0.05, 0.25, 0.375, 1.2 and 0.0075, plus percent back to decimal.',
 'Converting a decimal to a percentage',['A percentage is a fraction out of 100, so to turn a decimal into a percent multiply by 100: 0.25 becomes 25%. In practice you move the decimal point two places to the right. 0.05 is 5%, 0.375 is 37.5% and 1.2 is 120%.','To go back, divide the percent by 100 or move the point two places left: 7.5% is 0.075. A value above 1 gives a percent above 100% and a small decimal like 0.0075 is 0.75%.','Decimals and percents are used for discounts, interest rates and proportions. In formulas, use the decimal form (a 15% rate is 0.15) and show the percent form when you report a result.'],
 tbl('Decimals as percent',['Decimal','Percent'],[('%g'%x,'%s%%'%dec(x*100)) for x in (0.05,0.25,0.375,0.8,1.2,0.0075)]),
 [('How do I change 0.6 into a percent?','0.6 × 100 = 60%.'),('How do I change a percent to a decimal?','Divide by 100.'),('Can a percent be above 100?','Yes, when the value is larger than the whole, such as 120%.'),('Why use decimals in formulas?','Multiplying by a decimal such as 0.15 applies the percentage directly.')])
add('dry-to-cooked-pasta-calculator','Dry to Cooked Pasta Calculator – Weight and Serving Guide','Dry pasta roughly doubles in weight when cooked. Examples for 50 g, 75 g, 100 g and 500 g dry pasta, with a typical serving guide and why shapes differ.',
 'How much dry pasta becomes cooked pasta',['Pasta absorbs water as it cooks, so its weight increases, commonly to about 2 to 2.25 times the dry weight. The exact figure depends on the shape, the brand, how long it is cooked and how well it is drained. This page uses a factor of 2.2 for estimates.','A typical serving is often given as about 75 to 100 g of dry pasta per person for a main course, and less for a side. For a cooked weight, multiply the dry weight by the factor; to plan the dry amount for a target cooked weight, divide by the factor.','Because the factor is approximate, weigh a test portion if you need accuracy, for example for nutrition tracking. Nutrition labels are normally for dry weight, so match the weight type to the label.'],
 tbl('Dry to cooked at a factor of 2.2',['Dry weight','Estimated cooked weight','Portions at 75 g dry'],[('%d g'%d,'%d g'%round(d*2.2),'%.1f'%(d/75)) for d in (50,75,100,250,500)]),
 [('How much does pasta weigh after cooking?','Roughly double its dry weight, with variation by shape.'),('How much dry pasta per person?','Often about 75 to 100 g for a main course.'),('Should I weigh dry or cooked pasta?','Use the same state as the nutrition label, usually dry.'),('Does salted water change the weight?','Only slightly; draining and cooking time matter more.')])
add('addition-calculator','Addition Calculator – Column Addition, Carrying and Examples','Add numbers with column addition and carrying. Worked examples for 478 + 256, 1,999 + 1, 12.75 + 8.5 and a list total, with checks.',
 'How addition works, with carrying',['Addition combines numbers into a sum. For larger numbers, line them up by place value (units under units, tens under tens), add each column from the right and carry any amount of ten or more into the next column. For 478 + 256: 8 + 6 = 14, write 4 carry 1; 7 + 5 + 1 = 13, write 3 carry 1; 4 + 2 + 1 = 7, giving 734.','With decimals, line up the decimal points and pad with zeros: 12.75 + 8.50 = 21.25. When adding a long list, sum in groups or use a running total, and check by adding in a different order, since addition is commutative (a + b = b + a) and associative.','To check a result, subtract one addend from the sum to get back the other, or estimate by rounding: 478 + 256 is close to 500 + 250 = 750, which is near 734.'],
 tbl('Worked sums',['Sum','Result'],[('478 + 256',478+256),('1,999 + 1',ind(2000)),('12.75 + 8.5','%.2f'%(12.75+8.5)),('1,250 + 3,475 + 980',ind(1250+3475+980)),('0.1 + 0.2','0.3')]),
 [('What is carrying?','Moving a ten from one column into the next when a column adds to ten or more.'),('Does the order matter?','No, addition gives the same sum in any order.'),('How do I add decimals?','Line up the decimal points and add as usual.'),('How can I check a sum?','Subtract an addend from the sum or estimate with rounded numbers.')])

def block(t,paras,table,faqs):
    h='<section class="content fc-batch30" aria-labelledby="fc-b30-title"><h2 id="fc-b30-title">%s</h2>'%html.escape(t)+''.join('<p>%s</p>'%html.escape(p) for p in paras)+table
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
