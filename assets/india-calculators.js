(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s);
const n=(id)=>Number($('#'+id)?.value||0);
const fmt=(v,d=2)=>new Intl.NumberFormat('en-IN',{maximumFractionDigits:d}).format(Number.isFinite(v)?v:0);
const out=$('#calc-result'),form=$('#calc-form');
const messages={
en:{invalid:'Please enter valid non-negative values. Required rates and denominators must be greater than zero.',result:'Estimated result',note:'Illustrative estimate only. Confirm applicable rates, rules and records with the relevant authority.'},
hi:{invalid:'कृपया सही और शून्य या उससे अधिक मान भरें। आवश्यक दरें और हर शून्य से अधिक होने चाहिए।',result:'अनुमानित परिणाम',note:'यह केवल अनुमान है। लागू दरों, नियमों और रिकॉर्ड की पुष्टि संबंधित प्राधिकरण से करें।'}
};
let lang='en';
function line(label,value){return '<p><strong>'+label+':</strong> '+value+'</p>';}
function calculate(){
 const v={};form.querySelectorAll('[data-field]').forEach(el=>v[el.dataset.field]=Number(el.value));
 if([...form.querySelectorAll('[data-field]')].some(el=>!Number.isFinite(Number(el.value))||Number(el.value)<0)){out.hidden=false;out.innerHTML=messages[lang].invalid;return;}
 let html='';
 switch(form.dataset.type){
 case 'property-tax':{
  if(v.assessed<=0||v.rate<=0){out.hidden=false;out.textContent=messages[lang].invalid;return;}
  const gross=v.assessed*v.rate/100,rebate=gross*Math.min(v.rebate,100)/100,surcharge=gross*v.surcharge/100,tax=Math.max(0,gross-rebate+surcharge);
  html=line('Base annual tax', '₹'+fmt(gross))+line('Rebate', '₹'+fmt(rebate))+line('Surcharge', '₹'+fmt(surcharge))+line('Estimated annual property tax','₹'+fmt(tax))+line('Monthly equivalent','₹'+fmt(tax/12));
  break;
 }
 case 'stamp-duty':{
  if(v.value<=0||v.stamp<=0){out.hidden=false;out.textContent=messages[lang].invalid;return;}
  const duty=v.value*v.stamp/100,reg=v.value*v.registration/100,total=duty+reg+v.fixed;
  html=line('Stamp duty','₹'+fmt(duty))+line('Registration fee','₹'+fmt(reg))+line('Other fixed charges','₹'+fmt(v.fixed))+line('Estimated total charges','₹'+fmt(total))+line('Total as % of property value',fmt(total/v.value*100)+'%');
  break;
 }
 case 'land-area':{
  const factors={sqft:0.09290304,sqm:1,acre:4046.8564224,hectare:10000,sqyd:0.83612736};
  const area=v.area*factors[$('#unit').value],labels={sqft:'square feet',sqm:'square metres',acre:'acres',hectare:'hectares',sqyd:'square yards'};
  html=line('Square metres',fmt(area,4)+' m²')+line('Square feet',fmt(area/0.09290304,2)+' sq ft')+line('Acres',fmt(area/4046.8564224,6)+' acres')+line('Hectares',fmt(area/10000,6)+' ha')+line('Square yards',fmt(area/0.83612736,2)+' sq yd');
  break;
 }
 case 'rgpv-cgpa':{
  const sgpa=$('#sgpa').value.split(',').map(Number),credits=$('#credits').value.split(',').map(Number);
  if(!sgpa.length||sgpa.length!==credits.length||sgpa.some(x=>!Number.isFinite(x)||x<0||x>10)||credits.some(x=>!Number.isFinite(x)||x<=0)){out.hidden=false;out.textContent='Enter matching comma-separated SGPA and credit values. SGPA must be 0–10 and credits must be positive.';return;}
  const total=credits.reduce((a,b)=>a+b,0),cgpa=sgpa.reduce((s,x,i)=>s+x*credits[i],0)/total;
  html=line('Total credits',fmt(total,0))+line('Credit-weighted CGPA',fmt(cgpa,3))+line('Method','Σ(SGPA × semester credits) ÷ Σ(semester credits)')+'<p>Use only declared semester results and applicable RGPV ordinance rules. This tool does not decide division, grace marks or final degree eligibility.</p>';
  break;
 }
 case 'solar-subsidy':{
  if(v.kw<=0){out.hidden=false;out.textContent=messages[lang].invalid;return;}
  const eligible=Math.min(v.kw,3),first=Math.min(eligible,2),additional=Math.max(0,eligible-2),subsidy=first*v.first+additional*v.next;
  html=line('System capacity',fmt(v.kw,2)+' kW')+line('Capacity considered for central assistance',fmt(eligible,2)+' kW')+line('Estimated central subsidy','₹'+fmt(subsidy))+line('Capacity above 3 kW','No additional central CFA under the standard residential cap');
  break;
 }
 case 'rooftop-solar':{
  if(v.use<=0||v.sun<=0||v.performance<=0||v.cost<=0||v.roof<=0){out.hidden=false;out.textContent=messages[lang].invalid;return;}
  const kw=v.use/(v.sun*30*(v.performance/100)),roofKw=v.roof/10,capacity=Math.min(kw,roofKw),daily=capacity*v.sun*v.performance/100,monthly=daily*30,savings=monthly*v.tariff,investment=capacity*v.cost,sub=Math.max(0,Math.min(capacity,1)*v.first+Math.max(0,Math.min(capacity-1,2))*v.next),payback=(investment-sub)/Math.max(1,savings);
  html=line('Estimated required capacity',fmt(kw,2)+' kW')+line('Roof-area capacity estimate',fmt(roofKw,2)+' kW')+line('Suggested capacity within roof area',fmt(capacity,2)+' kW')+line('Estimated monthly generation',fmt(monthly,0)+' kWh')+line('Estimated monthly bill offset','₹'+fmt(savings))+line('Estimated system cost','₹'+fmt(investment))+line('Entered subsidy estimate','₹'+fmt(sub))+line('Simple payback estimate',fmt(payback,1)+' months');
  break;
 }
 }
 out.hidden=false;out.innerHTML='<h2>'+messages[lang].result+'</h2>'+html+'<p class="notice">'+messages[lang].note+'</p>';
}
form.addEventListener('submit',e=>{e.preventDefault();calculate();});
$('#language-toggle')?.addEventListener('click',()=>{lang=lang==='en'?'hi':'en';document.documentElement.lang=lang;$('#language-toggle').textContent=lang==='en'?'हिन्दी':'English';document.querySelectorAll('[data-en][data-hi]').forEach(el=>el.textContent=el.dataset[lang]);if(!out.hidden)calculate();});
})();