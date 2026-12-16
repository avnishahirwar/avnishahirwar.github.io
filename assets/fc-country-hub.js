(() => {
"use strict";
const root=document.querySelector("[data-fc-country-hub]");
if(!root)return;
const country=root.dataset.country||"";
const currency=root.dataset.currency||"USD";
const locale=root.dataset.locale||"en";
let fmt=new Intl.NumberFormat(locale,{style:"currency",currency,maximumFractionDigits:2});
const num=new Intl.NumberFormat(locale,{maximumFractionDigits:2});
const defs=[
["Percentage","percent",[["Amount","amount"],["Percentage rate (%)","rate"]],v=>v.amount*v.rate/100],
["Loan EMI","emi",[["Loan amount","principal"],["Annual interest rate (%)","rate"],["Months","months"]],v=>{const r=v.rate/1200,n=v.months;return r===0?v.principal/n:v.principal*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1)}],
["Compound Interest","compound",[["Starting amount","principal"],["Annual rate (%)","rate"],["Years","years"]],v=>v.principal*Math.pow(1+v.rate/100,v.years)],
["Simple Interest","simple",[["Principal","principal"],["Annual rate (%)","rate"],["Years","years"]],v=>v.principal*(1+v.rate*v.years/100)],
["Discount","discount",[["Original price","price"],["Discount (%)","rate"]],v=>v.price*(1-v.rate/100)],
["Tip & Split","tip",[["Bill amount","bill"],["Tip (%)","rate"],["People","people"]],v=>v.bill*(1+v.rate/100)/v.people],
["BMI","bmi",[["Weight (kg)","weight"],["Height (cm)","height"]],v=>v.weight/Math.pow(v.height/100,2)],
["Age","age",[["Date of birth","birthdate","date"]],v=>{const b=new Date(v.birthdate+"T00:00:00"),t=new Date();let a=t.getFullYear()-b.getFullYear();if(t.getMonth()<b.getMonth()||(t.getMonth()===b.getMonth()&&t.getDate()<b.getDate()))a--;return a}],
["Date Difference","date",[["Start date","start","date"],["End date","end","date"]],v=>Math.abs((new Date(v.end)-new Date(v.start))/86400000)],
["Net Salary","salary",[["Gross salary","gross"],["Deductions","deductions"]],v=>v.gross-v.deductions],
["Savings Goal","savings",[["Target amount","target"],["Already saved","saved"],["Months remaining","months"]],v=>(v.target-v.saved)/v.months],
["Currency Conversion","currency",[["Amount","amount"],["Rate to local currency","rate"]],v=>v.amount*v.rate],
["Sales Tax","tax",[["Price before tax","price"],["Tax rate (%)","rate"]],v=>v.price*(1+v.rate/100)],
["VAT","vat",[["Price before VAT","price"],["VAT rate (%)","rate"]],v=>v.price*(1+v.rate/100)],
["Weight Converter","weight",[["Weight (kg)","kg"]],v=>v.kg*2.2046226218],
["Fuel Cost","fuel",[["Distance (km)","distance"],["Consumption (L/100 km)","consumption"],["Fuel price per litre","price"]],v=>v.distance*v.consumption/100*v.price],
["Bill Split","split",[["Total bill","bill"],["People","people"]],v=>v.bill/v.people],
["Profit Margin","margin",[["Revenue","revenue"],["Cost","cost"]],v=>(v.revenue-v.cost)/v.revenue*100],
["Break-even Units","breakeven",[["Fixed costs","fixed"],["Selling price per unit","price"],["Variable cost per unit","variable"]],v=>v.fixed/(v.price-v.variable)],
["Inflation","inflation",[["Current amount","amount"],["Annual inflation (%)","rate"],["Years","years"]],v=>v.amount*Math.pow(1+v.rate/100,v.years)]
];
const desc={percent:"Find a percentage of an amount.",emi:"Estimate a monthly loan instalment using a reducing-balance formula.",compound:"Estimate future value with annual compounding.",simple:"Calculate principal plus simple interest.",discount:"Calculate the price after a discount.",tip:"Calculate a tip-inclusive bill per person.",bmi:"Calculate body mass index from metric inputs.",age:"Calculate completed years from a birth date.",date:"Count days between two dates.",salary:"Subtract user-entered deductions from gross pay; no statutory tax rates assumed.",savings:"Estimate the monthly saving needed to reach a target.",currency:"Convert using an exchange rate you enter; no live rate is implied.",tax:"Estimate a price including a tax rate you enter.",vat:"Estimate a VAT-inclusive price using your entered rate.",weight:"Convert kilograms to pounds.",fuel:"Estimate fuel cost from distance and consumption.",split:"Divide a bill equally between people.",margin:"Calculate gross profit margin as a percentage.",breakeven:"Estimate units needed to cover fixed costs.",inflation:"Estimate future nominal amount using an entered annual inflation rate."};
const cards=defs.map((d,i)=>{const [title,key,fields,calc]=d;const id="fc-hub-"+key;const inputs=fields.map(([label,name,type])=>'<label>'+label+'<input required name="'+name+'" type="'+(type||"number")+'" '+(type?"":"step=\"any\"")+' min="'+(type?"":"0")+'"></label>').join("");return '<article class="fc-hub-card"><h2>'+(i+1)+'. '+title+'</h2><p>'+desc[key]+'</p><form data-calc="'+key+'">'+inputs+'<button type="submit">Calculate</button><output aria-live="polite">Enter values to calculate.</output></form></article>'}).join("");
root.innerHTML='<div class="fc-hub-toolbar"><label for="fc-hub-currency">Display currency</label><select id="fc-hub-currency"><option>'+currency+'</option></select><span>Country: <strong>'+country+'</strong></span></div><div class="fc-hub-grid">'+cards+'</div><p class="fc-hub-note">Estimates are educational and depend on the values you enter. Tax, payroll, loan and inflation results are not official quotes or legal advice. Verify local rules and rates with the relevant authority or provider.</p>';
root.querySelectorAll("form").forEach(form=>form.addEventListener("submit",e=>{e.preventDefault();const key=form.dataset.calc,def=defs.find(d=>d[1]===key),v=Object.fromEntries(new FormData(form).entries());Object.keys(v).forEach(k=>{if(k!=="birthdate"&&k!=="start"&&k!=="end")v[k]=Number(v[k])});const out=form.querySelector("output");try{const result=def[3](v);if(!Number.isFinite(result))throw Error("Check your inputs.");let text;if(key==="bmi")text=num.format(result)+" BMI";else if(key==="age")text=num.format(result)+" years";else if(key==="date")text=num.format(result)+" days";else if(key==="weight")text=num.format(result)+" lb";else if(key==="margin")text=num.format(result)+"%";else if(key==="breakeven")text=num.format(Math.ceil(result))+" units";else if(key==="currency")text=fmt.format(result)+" (entered rate)";else if(key==="emi"||key==="savings")text=fmt.format(result)+" per month";else text=fmt.format(result);out.textContent="Result: "+text}catch(err){out.textContent=err.message||"Please check the entered values."}}));
const selector=root.querySelector("#fc-hub-currency");["AED","ARS","AUD","BDT","BRL","CAD","CHF","CNY","EUR","GBP","GHS","HKD","IDR","ILS","INR","JPY","KES","KRW","LKR","MAD","MXN","MYR","NGN","NOK","NPR","NZD","PKR","PHP","SAR","SEK","SGD","THB","TRY","TWD","TZS","UAH","USD","VND","ZAR"].filter(code=>code!==currency).forEach(code=>{const o=document.createElement("option");o.value=code;o.textContent=code;selector.appendChild(o)});selector.addEventListener("change",()=>{try{fmt=new Intl.NumberFormat(locale,{style:"currency",currency:selector.value,maximumFractionDigits:2})}catch(e){}});
})();