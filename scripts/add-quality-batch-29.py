#!/usr/bin/env python3
"""Batch 29: deeper worked content for time conversions, timecode/frames and a sales tax example. Idempotent; --check."""
import datetime as dt,html,math,re,sys
S,E='<!--fc-batch29:start-->','<!--fc-batch29:end-->'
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






def hms(sec):
    h,r=divmod(int(sec),3600);m,x=divmod(r,60);return '%d:%02d:%02d'%(h,m,x)
def dec(x):return ('%.4f'%x).rstrip('0').rstrip('.')
add('minutes-to-hours-calculator','Minutes to Hours Calculator – Formula, Table and Examples','Minutes to hours: divide minutes by 60. Examples for 45, 90, 135 and 500 minutes as decimal hours and hours-and-minutes, plus billing and timesheet tips.',
 'Converting minutes to hours',['One hour has 60 minutes, so hours = minutes ÷ 60. The result can be shown as a decimal (45 minutes = 0.75 hours) or as whole hours plus leftover minutes (135 minutes = 2 hours 15 minutes). To get the whole hours, take the integer part of minutes ÷ 60; the remainder after dividing by 60 is the leftover minutes.','Decimal hours are used in payroll, billing and timesheets because they can be multiplied by an hourly rate. At 500 an hour, 45 minutes is 0.75 × 500 = 375. Do not read 1.30 hours as 1 hour 30 minutes: 1.30 hours is 1 hour 18 minutes, because 0.30 × 60 = 18.','To convert back, multiply hours by 60. Some employers round to the nearest 5, 6 or 15 minutes; check the rule that applies to you before using a rounded figure for pay.'],
 tbl('Minutes as hours',['Minutes','Decimal hours','Hours and minutes'],[(m,dec(m/60),'%d h %02d min'%divmod(m,60)) for m in (15,45,90,135,250,500)]),
 [('How do I convert 90 minutes to hours?','Divide by 60: 1.5 hours, or 1 hour 30 minutes.'),('Is 1.30 hours the same as 1 hour 30 minutes?','No. 1.30 hours is 1 hour 18 minutes; 1.5 hours is 1 hour 30 minutes.'),('How do I convert hours back to minutes?','Multiply by 60.'),('How do I turn minutes into a billable amount?','Convert to decimal hours and multiply by the hourly rate.')])
add('seconds-to-hours-calculator','Seconds to Hours Calculator – Formula and Examples','Seconds to hours: divide seconds by 3,600. Examples for 90, 3,600, 7,325 and 86,400 seconds in decimal hours and h:mm:ss, with the reverse conversion.',
 'Converting seconds to hours',['An hour has 60 minutes and each minute has 60 seconds, so one hour is 3,600 seconds. To convert, divide the seconds by 3,600. 7,200 seconds is 2 hours and 1,800 seconds is 0.5 hours.','To write a number of seconds as hours, minutes and seconds, divide by 3,600 for the hours, take the remainder, divide that by 60 for the minutes and keep what is left as seconds. For example, 7,325 seconds is 2 hours (7,200), then 125 seconds, which is 2 minutes and 5 seconds, so 2:02:05.','Going the other way, hours × 3,600 gives seconds. This is useful for speeds: to convert metres per second to metres per hour, multiply by 3,600, and for rates per hour divide by 3,600 to get a per-second figure.'],
 tbl('Seconds in hours',['Seconds','Decimal hours','h:mm:ss'],[(ind(x),dec(x/3600),hms(x)) for x in (90,1800,3600,7325,43200,86400)]),
 [('How many seconds are in an hour?','3,600.'),('How many seconds are in a day?','86,400, which is 24 × 3,600.'),('How do I find h:mm:ss?','Divide by 3,600 for hours, then split the remainder into minutes and seconds with 60.'),('How do I convert m/s to km/h?','Multiply by 3.6.')])
add('hours-to-minutes-calculator','Hours to Minutes Calculator – Formula and Examples','Hours to minutes: multiply hours by 60. Examples for 0.25, 1.5, 2.75 and 8 hours, with how to split decimal hours into hours and minutes.',
 'Converting hours to minutes',['Multiply hours by 60 to get minutes. A quarter of an hour is 0.25 × 60 = 15 minutes, 1.5 hours is 90 minutes and an eight-hour working day is 480 minutes.','Decimal hours need care. 2.75 hours is 2 hours and 0.75 × 60 = 45 minutes, so 2 hours 45 minutes. Hours written as 2:45 already contain minutes, and converting them as if 2:45 were 2.45 will give the wrong answer.','For planning, a 40-hour week is 2,400 minutes. A shift of 7.5 hours is 450 minutes, and a meeting that runs 1.25 hours takes 75 minutes. When adding times from different sources, convert everything to minutes first and convert back at the end.'],
 tbl('Hours in minutes',['Hours','Minutes','Hours and minutes'],[(dec(h),dec(h*60),'%d h %02d min'%divmod(round(h*60),60)) for h in (0.25,0.5,1.5,2.75,7.5,8)]),
 [('How many minutes are in 1.5 hours?','90 minutes.'),('Is 2.45 hours the same as 2:45?','No. 2.45 hours is 2 hours 27 minutes; 2:45 means 2 hours 45 minutes.'),('How many minutes are in a day?','1,440.'),('How do I convert minutes back?','Divide by 60.')])
add('timecode-to-frames-calculator','Timecode to Frames Calculator – Non-Drop Frame Examples','Timecode to frames for non-drop-frame video: frames = ((hours × 3600) + (minutes × 60) + seconds) × fps + frames. Examples at 24, 25 and 30 fps.',
 'Converting timecode to a frame count',['A timecode such as 01:02:03:04 means hours, minutes, seconds and frames. For non-drop-frame timecode at a whole frame rate, the total frames are ((hours × 3600) + (minutes × 60) + seconds) × frames per second + frames. At 25 fps, 00:00:10:12 is 10 × 25 + 12 = 262 frames.','The frame rate must be known. 24, 25 and 30 fps are common whole rates, and the same timecode gives different frame counts at each of them. The frames field must be smaller than the frame rate, so 25 fps timecode never shows a frames value above 24.','This page covers non-drop-frame counting only. Drop-frame timecode, used with 29.97 fps video, skips certain frame numbers to stay close to clock time, and needs a different calculation. Check your editing software settings for which one your project uses.'],
 tbl('Frames for 00:01:30:12',['Frame rate','Total frames'],[('%d fps'%f,ind((90)*f+12)) for f in (24,25,30,50,60)]),
 [('What is timecode?','A label for each frame in the form hours:minutes:seconds:frames.'),('Why does fps matter?','The number of frames per second sets how many frames each second contains.'),('What is drop-frame?','A scheme for 29.97 fps video that skips some frame numbers so timecode keeps pace with the clock.'),('How do I go from frames back to timecode?','Divide by fps for total seconds and keep the remainder as frames.')])
add('frames-to-timecode-calculator','Frames to Timecode Calculator – Non-Drop Frame Examples','Frames to timecode for non-drop-frame video: divide by fps for seconds, remainder is frames. Examples at 24, 25 and 30 fps.',
 'Converting a frame count to timecode',['To convert a frame count to timecode at a whole frame rate, divide by the frames per second. The whole number is total seconds and the remainder is the frames field. Then split the total seconds into hours, minutes and seconds with 3,600 and 60. At 25 fps, 1,000 frames is 40 seconds exactly, or 00:00:40:00.','For 2,500 frames at 24 fps, 2,500 ÷ 24 = 104 seconds with 4 frames left, and 104 seconds is 1 minute 44 seconds, so 00:01:44:04. The frames field is always less than the frame rate.','This covers non-drop-frame timecode. Drop-frame timecode for 29.97 fps needs a different method, so use your editing software for that case. A wrong frame rate gives wrong timecode, so confirm it before you rely on a result.'],
 tbl('1,000 frames in timecode',['Frame rate','Timecode'],[('%d fps'%f,'%02d:%02d:%02d:%02d'%(1000//f//3600,1000//f//60%60,1000//f%60,1000%f)) for f in (24,25,30,50,60)]),
 [('How do I convert frames to seconds?','Divide the frame count by the frame rate.'),('What is the frames field?','The remainder after whole seconds; it is always lower than the frame rate.'),('Does this work for 29.97 fps?','Only for non-drop counting; drop-frame needs special handling.'),('How many frames are in a minute at 24 fps?','1,440.')])
add('missouri-sales-tax-calculator','Missouri Sales Tax Calculator – Method and Example Totals','Sales tax = price × rate. Example totals for a $100 purchase at illustrative combined rates of 7%, 8%, 9% and 10%, plus how to find the price before tax.',
 'How sales tax is calculated on a purchase',['Sales tax is the price multiplied by the combined tax rate, and the total is price plus tax. In Missouri the state rate is combined with local rates that vary by city and county, so the rate you pay depends on where the sale is made. Use the rate from your receipt or the Missouri Department of Revenue for your location.','This page uses illustrative combined rates of 7%, 8%, 9% and 10%, not official figures for any location. To find the price before tax from a total, divide by 1 plus the rate: a total of 108 at 8% came from 108 ÷ 1.08 = 100.','Some items are exempt or taxed at different rates, and rules change, so treat the result as an estimate and confirm current rates with the official source before filing or invoicing.'],
 tbl('Total on a $100 purchase',['Illustrative combined rate','Tax','Total'],[('%d%%'%r,'$%.2f'%r,'$%.2f'%(100+r)) for r in (7,8,9,10)]),
 [('How do I add sales tax?','Multiply the price by the rate and add it to the price.'),('How do I remove sales tax from a total?','Divide the total by 1 plus the rate as a decimal.'),('Why do rates differ within one state?','Local governments can add their own taxes on top of the state rate.'),('Where do I find my exact rate?','On your receipt or on the state revenue department website.')])

def block(t,paras,table,faqs):
    h='<section class="content fc-batch29" aria-labelledby="fc-b29-title"><h2 id="fc-b29-title">%s</h2>'%html.escape(t)+''.join('<p>%s</p>'%html.escape(p) for p in paras)+table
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
