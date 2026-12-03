'use strict';
const ORIGIN='https://friendlycalculator.in';
const INDEX_URL=ORIGIN+'/assets/calculator-search-index.json';
const POPULAR=[
{name:'EMI Calculator',url:'/calculators/home-loan-emi-calculator.html',category:'Loans',keywords:'home loan monthly payment interest'},
{name:'SIP Calculator',url:'/calculators/sip-calculator.html',category:'Investing',keywords:'mutual fund investment returns'},
{name:'GST Calculator',url:'/calculators/gst-calculator.html',category:'Tax',keywords:'goods services tax'},
{name:'Income Tax Calculator',url:'/calculators/income-tax-calculator.html',category:'Tax',keywords:'salary income tax regime'},
{name:'BMI Calculator',url:'/calculators/bmi-calculator.html',category:'Health',keywords:'body mass index weight height'},
{name:'Percentage Calculator',url:'/calculators/percentage-calculator.html',category:'Math',keywords:'percent maths'}
];
const q=document.getElementById('q'),out=document.getElementById('out'),status=document.getElementById('status');
let index=null,loading=true;
function safeCalculatorUrl(value){
 if(typeof value!=='string'||!value.startsWith('/')||value.startsWith('//'))return null;
 try{const url=new URL(value,ORIGIN);if(url.origin!==ORIGIN||!url.pathname.startsWith('/calculators/'))return null;return url.href;}catch(_){return null;}
}
function search(text){
 const query=text.trim().toLowerCase(),source=index&&index.length?index:POPULAR;
 if(!query)return source.slice(0,8);
 const words=query.split(/\s+/);
 return source.map(item=>{
  const name=String(item.name||''),category=String(item.category||'');
  const searchable=(name+' '+category+' '+String(item.keywords||item.text||'')).toLowerCase();let score=0;
  for(const word of words){if(name.toLowerCase().startsWith(word))score+=5;else if(name.toLowerCase().includes(word))score+=4;else if(category.toLowerCase().includes(word))score+=2;else if(searchable.includes(word))score+=1;else return null;}
  return {...item,score};
 }).filter(Boolean).sort((a,b)=>b.score-a.score||String(a.name).length-String(b.name).length).slice(0,8);
}
function render(list){
 out.replaceChildren();
 if(!list.length){const li=document.createElement('li');li.className='empty';li.textContent='No calculator found. Try EMI, GST, SIP or BMI.';out.appendChild(li);status.textContent='No matching calculators';return;}
 for(const item of list){
  const url=safeCalculatorUrl(item.url);if(!url)continue;
  const li=document.createElement('li'),a=document.createElement('a'),name=document.createElement('span'),category=document.createElement('small');
  name.className='result-name';name.textContent=String(item.name);category.textContent=String(item.category||'Calculator');
  a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.append(name,category);li.appendChild(a);out.appendChild(li);
 }
 if(!out.children.length){const li=document.createElement('li');li.className='empty';li.textContent='No safe calculator link is available.';out.appendChild(li);}
 status.textContent=loading?'Loading the full calculator catalogue…':(index?list.length+' matching calculators':'Popular calculators · catalogue fallback');
}
q.addEventListener('input',()=>render(search(q.value)));
q.addEventListener('keydown',event=>{if(event.key==='Enter'){const first=out.querySelector('a');if(first)first.click();}});
render(search(''));
fetch(INDEX_URL,{cache:'no-cache'}).then(response=>{if(!response.ok)throw new Error('Search index unavailable');return response.json();})
.then(items=>{if(!Array.isArray(items))throw new Error('Invalid search index');const safeItems=items.filter(item=>item&&typeof item.name==='string'&&item.name.trim()&&safeCalculatorUrl(item.url));index=safeItems.length?safeItems:null;})
.catch(()=>{index=null;}).finally(()=>{loading=false;render(search(q.value));});
