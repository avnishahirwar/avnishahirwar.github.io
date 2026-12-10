#!/usr/bin/env python3
"""Adds a user-initiated live exchange-rate widget (ECB reference rates via api.frankfurter.dev)
to the currency converter page. Idempotent. Usage: python3 scripts/add-live-fx-widget.py"""
import os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(ROOT, 'calculators', 'currency-converter-calculator.html')
ECB = "AUD BGN BRL CAD CHF CNY CZK DKK EUR GBP HKD HUF IDR ILS INR ISK JPY KRW MXN MYR NOK NZD PHP PLN RON SEK SGD THB TRY USD ZAR".split()
EXTRA = "AED BDT BHD EGP KES KWD LKR NGN NPR OMR PKR QAR SAR TWD VND".split()
CODES = sorted(ECB + EXTRA)
def opts(sel): return ''.join(f'<option value="{c}"{" selected" if c==sel else ""}>{c}</option>' for c in CODES)
import json
BLOCK = f'''<section class="content" id="live-fx">
<h2>Live exchange rate (reference rates)</h2>
<p>Press the button to fetch the latest reference rate for the pair you choose (European Central Bank rates where available, otherwise Exchange Rate API). Nothing is requested until you press it, and your amount is never sent anywhere.</p>
<form id="fx-form" onsubmit="return false">
<label>Amount <input id="fx-amount" type="number" inputmode="decimal" min="0" step="any" value="100"></label>
<label>From <select id="fx-from">{opts('USD')}</select></label>
<label>To <select id="fx-to">{opts('INR')}</select></label>
<button type="button" id="fx-go">Get live rate and convert</button>
</form>
<p id="fx-out" role="status" aria-live="polite"></p>
<p class="muted">Sources: ECB reference rates via api.frankfurter.dev (updated on working days) and <a href="https://www.exchangerate-api.com" rel="noopener noreferrer">Rates By Exchange Rate API</a> for currencies the ECB does not publish. These are reference rates, not transaction quotes; banks and card networks may apply their own margins and fees. Compare the final rate and charges shown by your provider before completing a transfer or purchase.</p>
<script>
(function(){{
var go=document.getElementById('fx-go');if(!go)return;
var out=document.getElementById('fx-out');
go.addEventListener('click',function(){{
var a=parseFloat(document.getElementById('fx-amount').value);
var f=document.getElementById('fx-from').value,t=document.getElementById('fx-to').value;
if(!(a>=0)){{out.textContent='Enter a valid amount.';return;}}
if(f===t){{out.textContent=a+' '+f+' = '+a+' '+t+' (rate 1).';return;}}
out.textContent='Fetching rate…';
var ECB={json.dumps(ECB)};
var url,pick;
if(ECB.indexOf(f)>-1&&ECB.indexOf(t)>-1){{url='https://api.frankfurter.dev/v1/latest?base='+encodeURIComponent(f)+'&symbols='+encodeURIComponent(t);pick=function(d){{return {{r:d&&d.rates&&d.rates[t],date:d&&d.date}};}};}}
else{{url='https://open.er-api.com/v6/latest/'+encodeURIComponent(f);pick=function(d){{return {{r:d&&d.result==='success'&&d.rates&&d.rates[t],date:d&&d.time_last_update_utc?d.time_last_update_utc.slice(0,16):''}};}};}}
fetch(url)
.then(function(r){{if(!r.ok)throw new Error('bad status');return r.json();}})
.then(function(d){{var x=pick(d),r=x.r;if(!r)throw new Error('no rate');
var v=a*r;out.textContent=a.toLocaleString()+' '+f+' = '+v.toLocaleString(undefined,{{maximumFractionDigits:4}})+' '+t+'  (1 '+f+' = '+r+' '+t+', rate date '+x.date+')';}})
.catch(function(){{out.textContent='Live rate unavailable right now. Enter a rate in the calculator above instead.';}});
}});
}})();
</script>
</section>
'''
s = open(P, encoding='utf8').read()
s = re.sub(r'\n?<section class="content" id="live-fx">[\s\S]*?</section>\n?', '\n', s)
assert '<section class="content" id="guide">' in s
s = s.replace('<section class="content" id="guide">', BLOCK + '<section class="content" id="guide">', 1)
open(P, 'w', encoding='utf8').write(s)
print('live-fx widget added')
