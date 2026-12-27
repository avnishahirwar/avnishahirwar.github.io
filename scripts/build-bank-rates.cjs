#!/usr/bin/env node
// Inserts the sourced "Home loan rates and bank details" section into home-loan calculator pages.
// Data: data/home-loan-rates.json. Only figures with an official source and a verified date are shown;
// banks without a verified figure link to their own official rate page. Idempotent; --check reports pending pages.
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const d=JSON.parse(fs.readFileSync(path.join(root,'data/home-loan-rates.json'),'utf8'));
const pages=['calculators/home-loan-emi-calculator.html','calculators/home-loan-eligibility-calculator.html','calculators/home-loan-amortization-schedule-calculator.html'];
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const link=(u,t)=>`<a href="${esc(u)}" target="_blank" rel="noopener nofollow">${esc(t)}</a>`;
const [y,m,dd]=d.lastVerified.split('-');const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
const verified=`${+dd} ${months[m-1]} ${y}`;
const rows=d.banks.map(b=>`<tr><th scope="row">${esc(b.name)}</th><td>${b.rate?esc(b.rate):'See official page'}</td><td>${esc(b.note)}</td><td>${link(b.source,'Official page')}</td></tr>`).join('');
const section=`<!--fc-bank-rates:start-->
<section class="content fc-bank-rates" id="home-loan-bank-rates" aria-labelledby="fc-bank-rates-title"><style>.fc-bank-rates{background:#fff;border:1px solid #dfe5eb;border-radius:14px;padding:20px;margin:18px 0}.fc-bank-rates .fc-br-wrap{overflow-x:auto}.fc-bank-rates table{width:100%;border-collapse:collapse;font-size:.95rem}.fc-bank-rates th,.fc-bank-rates td{border-bottom:1px solid #e3e8ee;padding:10px 8px;text-align:left;vertical-align:top}.fc-bank-rates thead th{background:#f3f6f9}.fc-bank-rates .fc-br-note{border-left:4px solid #b28a43;background:#faf7ef;padding:10px 14px;margin:14px 0 0}</style>
<h2 id="fc-bank-rates-title">Home loan rates and bank details</h2>
<p>RBI policy repo rate: <strong>${esc(d.repo.rate)}</strong> (effective ${esc(d.repo.effective)}, source: ${link(d.repo.source,d.repo.sourceName)}). Floating home loan rates move with such benchmarks, so use this table as a starting point and enter the rate your bank actually quotes in the calculator above.</p>
<div class="fc-br-wrap"><table><thead><tr><th scope="col">Bank</th><th scope="col">Home loan rate</th><th scope="col">Details and charges</th><th scope="col">Source</th></tr></thead><tbody>${rows}</tbody></table></div>
<p class="fc-br-note"><strong>Not live data.</strong> Figures are copied by hand from the banks' own pages and last checked on ${verified}. They are not an offer. Your rate depends on your credit score, income, loan size and the bank's current policy. Where no figure is shown, we have not verified one, so please check the bank's official page before you apply. Friendly Calculator is not affiliated with any bank.</p>
</section>
<!--fc-bank-rates:end-->`;
let pending=0;
for(const p of pages){const f=path.join(root,p);let h=fs.readFileSync(f,'utf8');
 const re=/<!--fc-bank-rates:start-->[\s\S]*?<!--fc-bank-rates:end-->/;
 let n;
 if(re.test(h))n=h.replace(re,()=>section);
 else{const i=h.indexOf('</main>');if(i<0)throw new Error('no </main> in '+p);n=h.slice(0,i)+section+'\n'+h.slice(i);}
 if(n!==h){pending++;if(!process.argv.includes('--check'))fs.writeFileSync(f,n);}
}
if(process.argv.includes('--check')){console.log('pending:',pending);process.exit(pending?1:0);}
console.log('updated',pending,'page(s)');
