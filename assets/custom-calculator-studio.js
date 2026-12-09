(function(root){
'use strict';
const MAX_FIELDS=12, STORAGE_KEY='fc-custom-calculators-v1';
const FUNCTIONS={abs:Math.abs,sqrt:Math.sqrt,round:Math.round,floor:Math.floor,ceil:Math.ceil,min:Math.min,max:Math.max,pow:Math.pow,log:Math.log,log10:Math.log10,exp:Math.exp,sin:Math.sin,cos:Math.cos,tan:Math.tan};
function parseFormula(source,values){
 if(typeof source!=='string'||source.length>500)throw Error('Formula must be 500 characters or fewer.');
 const tokens=[];let i=0;
 while(i<source.length){if(/\s/.test(source[i])){i++;continue;}const rest=source.slice(i);const m=rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|^[A-Za-z_][A-Za-z0-9_]*|^[()+\-*/%^,]/i);if(!m)throw Error('Unsupported character in formula.');tokens.push(m[0]);i+=m[0].length;if(tokens.length>220)throw Error('Formula is too complex.');}
 let p=0;
 function peek(){return tokens[p];}
 function take(v){if(peek()===v){p++;return true;}return false;}
 function primary(){
  const t=peek();if(t===undefined)throw Error('Formula is incomplete.');
  if(t==='('){p++;const v=add();if(!take(')'))throw Error('Missing closing bracket.');return v;}
  if(t=== '+'||t==='-'){p++;const v=primary();return t==='-'?-v:v;}
  if(/^\d|^\./.test(t)){p++;const n=Number(t);if(!Number.isFinite(n))throw Error('Invalid number.');return n;}
  if(/^[A-Za-z_]/.test(t)){p++;const name=t;if(take('(')){const args=[];if(!take(')')){do{args.push(add());}while(take(','));if(!take(')'))throw Error('Missing closing bracket in function.');}const fn=FUNCTIONS[name.toLowerCase()];if(!fn)throw Error('Function not allowed: '+name);if(!args.length)throw Error('Function needs an argument.');return fn.apply(null,args);}if(name==='PI'||name==='pi')return Math.PI;if(name==='E'||name==='e')return Math.E;if(!Object.prototype.hasOwnProperty.call(values,name))throw Error('Unknown field: '+name);const n=Number(values[name]);if(!Number.isFinite(n))throw Error('Enter a valid number for '+name+'.');return n;}
  throw Error('Unexpected formula token: '+t);
 }
 function power(){let a=primary();if(take('^'))a=Math.pow(a,power());return a;}
 function multiply(){let a=power();while(peek()==='*'||peek()==='/'||peek()==='%'){const op=tokens[p++],b=power();if((op==='/'||op==='%')&&b===0)throw Error('Cannot divide by zero.');a=op==='*'?a*b:op==='/'?a/b:a%b;}return a;}
 function add(){let a=multiply();while(peek()==='+'||peek()==='-'){const op=tokens[p++],b=multiply();a=op==='+'?a+b:a-b;}return a;}
 if(!tokens.length)throw Error('Enter a formula.');const result=add();if(p!==tokens.length)throw Error('Unexpected token: '+tokens[p]);if(!Number.isFinite(result))throw Error('The result is outside the supported numeric range.');return result;
}
function cleanConfig(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Invalid calculator configuration.');
 const fields=Array.isArray(input.fields)?input.fields:[];if(!fields.length||fields.length>MAX_FIELDS)throw Error('A calculator needs 1 to '+MAX_FIELDS+' fields.');
 const keys=new Set();const safeFields=fields.map((f,index)=>{const key=String(f.key||'').trim();const label=String(f.label||'').trim();if(!/^[A-Za-z_][A-Za-z0-9_]{0,29}$/.test(key)||keys.has(key))throw Error('Field keys must be unique and use letters, numbers or underscores.');if(!label||label.length>60)throw Error('Each field needs a label of 1–60 characters.');keys.add(key);return {key,label,placeholder:String(f.placeholder||'Enter a number').slice(0,50)};});
 const formula=String(input.formula||'').trim();if(!formula||formula.length>500)throw Error('Formula is required and must be 500 characters or fewer.');
 const cfg={version:1,name:String(input.name||'My Calculator').trim().slice(0,80)||'My Calculator',description:String(input.description||'').trim().slice(0,180),brand:String(input.brand||'').trim().slice(0,80),color:/^#[0-9a-f]{6}$/i.test(input.color||'')?input.color:'#2563eb',prefix:String(input.prefix||'').slice(0,8),resultLabel:String(input.resultLabel||'Your result').slice(0,60),formula,fields:safeFields};
 const sample=Object.fromEntries(safeFields.map(f=>[f.key,1]));parseFormula(formula,sample);return cfg;
}
function encodeConfig(cfg){const json=JSON.stringify(cfg);return btoa(unescape(encodeURIComponent(json))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function decodeConfig(encoded){const b64=String(encoded).replace(/-/g,'+').replace(/_/g,'/');const padded=b64+'='.repeat((4-b64.length%4)%4);return cleanConfig(JSON.parse(decodeURIComponent(escape(atob(padded)))));}
function el(tag,attrs,text){const node=document.createElement(tag);Object.keys(attrs||{}).forEach(k=>{if(k==='className')node.className=attrs[k];else if(k==='text')node.textContent=attrs[k];else node.setAttribute(k,attrs[k]);});if(text!==undefined)node.textContent=text;return node;}
function buildCalculator(target,cfg,editable){
 target.replaceChildren();const wrap=el('div',{className:'calculator-preview'});wrap.style.setProperty('--preview-color',cfg.color);
 if(editable){const brand=el('div',{className:'preview-brand'},cfg.brand||'Custom calculator');wrap.appendChild(brand);}
 wrap.appendChild(el('h3',{},cfg.name));if(cfg.description)wrap.appendChild(el('p',{className:'preview-description'},cfg.description));
 const form=el('form',{className:'preview-form'});const inputs={};
 cfg.fields.forEach(f=>{const label=el('label',{className:'preview-input'});label.appendChild(el('span',{},f.label));const input=el('input',{type:'number',step:'any',inputmode:'decimal',name:f.key,placeholder:f.placeholder||'Enter a number',required:'required'});label.appendChild(input);form.appendChild(label);inputs[f.key]=input;});
 const button=el('button',{type:'submit',className:'preview-calculate'},'Calculate');form.appendChild(button);const result=el('div',{className:'preview-result','aria-live':'polite'});result.appendChild(el('small',{},cfg.resultLabel));result.appendChild(el('strong',{},'—'));form.appendChild(result);
 form.addEventListener('submit',event=>{event.preventDefault();try{const values={};cfg.fields.forEach(f=>{const v=inputs[f.key].value;if(v.trim()==='')throw Error('Please enter '+f.label+'.');values[f.key]=v;});const n=parseFormula(cfg.formula,values);result.querySelector('strong').textContent=cfg.prefix+n.toLocaleString(undefined,{maximumFractionDigits:8});result.querySelector('small').textContent=cfg.resultLabel;}catch(error){result.querySelector('strong').textContent=error.message;result.querySelector('small').textContent='Check your inputs';}});
 wrap.appendChild(form);target.appendChild(wrap);return {form,inputs};
}
function initStudio(){
 const $=id=>document.getElementById(id);if(!$('field-list'))return;
 let fields=[{key:'amount',label:'Amount',placeholder:'Enter amount'},{key:'rate',label:'Rate (%)',placeholder:'Enter rate'}],dragIndex=-1;
 const say=(message,error)=>{const n=$('studio-message');n.textContent=message;n.classList.toggle('error',!!error);};
 function read(){const rows=[...$('field-list').querySelectorAll('.studio-field')];return cleanConfig({name:$('calc-name').value,description:$('calc-description').value,brand:$('brand-name').value,color:$('theme-color').value,prefix:$('result-prefix').value,resultLabel:$('result-label').value,formula:$('calc-formula').value,fields:rows.map(row=>({key:row.querySelector('[data-key]').value,label:row.querySelector('[data-label]').value,placeholder:'Enter a number'}))});}
 function renderFields(){const list=$('field-list');list.replaceChildren();fields.forEach((f,index)=>{const row=el('div',{className:'studio-field',draggable:'true'});row.dataset.index=String(index);row.appendChild(el('span',{className:'drag-handle','aria-hidden':'true'},'⠿'));const labelWrap=el('div',{});labelWrap.appendChild(el('label',{},'Field label'));const label=el('input',{'data-label':'','aria-label':'Field '+(index+1)+' label',maxlength:'60',value:f.label});labelWrap.appendChild(label);row.appendChild(labelWrap);const keyWrap=el('div',{className:'field-key-wrap'});keyWrap.appendChild(el('label',{},'Formula key'));const key=el('input',{'data-key':'','aria-label':'Field '+(index+1)+' formula key',maxlength:'30',value:f.key});keyWrap.appendChild(key);row.appendChild(keyWrap);const actions=el('div',{className:'studio-field-actions'});[['↑','Move up',()=>move(index,-1)],['↓','Move down',()=>move(index,1)],['×','Remove field',()=>remove(index)]].forEach(([symbol,title,fn])=>{const b=el('button',{type:'button','aria-label':title,title},symbol);b.addEventListener('click',fn);actions.appendChild(b);});row.appendChild(actions);row.addEventListener('dragstart',()=>{dragIndex=index;row.classList.add('dragging');});row.addEventListener('dragend',()=>row.classList.remove('dragging'));row.addEventListener('dragover',e=>e.preventDefault());row.addEventListener('drop',e=>{e.preventDefault();if(dragIndex<0||dragIndex===index)return;const moved=fields.splice(dragIndex,1)[0];fields.splice(index,0,moved);dragIndex=-1;renderFields();updatePreview();});list.appendChild(row);});}
 function syncFields(){fields=[...$('field-list').querySelectorAll('.studio-field')].map(row=>({key:row.querySelector('[data-key]').value,label:row.querySelector('[data-label]').value,placeholder:'Enter a number'}));}\n function move(i,d){syncFields();const j=i+d;if(j<0||j>=fields.length)return;[fields[i],fields[j]]=[fields[j],fields[i]];renderFields();updatePreview();}
 function remove(i){syncFields();if(fields.length===1){say('Keep at least one input field.',true);return;}fields.splice(i,1);renderFields();updatePreview();}
 function updatePreview(){try{const cfg=read();buildCalculator($('calculator-preview'),cfg,true);$('formula-status').textContent='Formula syntax is valid. Test it in the preview.';$('formula-status').classList.remove('error');}catch(error){$('formula-status').textContent=error.message;$('formula-status').classList.add('error');}}
 function setForm(cfg){$('calc-name').value=cfg.name;$('calc-description').value=cfg.description;$('brand-name').value=cfg.brand;$('theme-color').value=cfg.color;$('result-prefix').value=cfg.prefix;$('result-label').value=cfg.resultLabel;$('calc-formula').value=cfg.formula;fields=cfg.fields.map(f=>({...f}));renderFields();updatePreview();}
 function saved(){try{return JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]').filter(x=>x&&x.config);}catch(_){return [];}}
 function refreshSaved(){const select=$('saved-calculators');select.replaceChildren(el('option',{value:''},'Choose a saved calculator'));saved().forEach(item=>select.appendChild(el('option',{value:item.id},item.config.name)));}
 function copy(text){if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(text);const area=el('textarea',{readonly:'readonly'});area.value=text;document.body.appendChild(area);area.select();const ok=document.execCommand('copy');area.remove();return ok?Promise.resolve():Promise.reject(Error('Copy is unavailable. Select and copy the text manually.'));}
 function shareUrl(cfg){const url=new URL('/custom-calculator/view.html',location.origin);url.searchParams.set('config',encodeConfig(cfg));if(url.href.length>7000)throw Error('This calculator is too large for a share link. Export the JSON file instead.');return url.href;}
 $('add-field').addEventListener('click',()=>{syncFields();if(fields.length>=MAX_FIELDS){say('You can add up to '+MAX_FIELDS+' fields.',true);return;}let n=fields.length+1,key='field'+n;while(fields.some(f=>f.key===key)){n++;key='field'+n;}fields.push({key,label:'New field',placeholder:'Enter a number'});renderFields();updatePreview();});
 ['calc-name','calc-description','brand-name','theme-color','result-prefix','result-label','calc-formula'].forEach(id=>$(id).addEventListener('input',updatePreview));
 $('field-list').addEventListener('input',updatePreview);
 $('save-calculator').addEventListener('click',()=>{try{const cfg=read(),items=saved(),id=(cfg.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,48)||'calculator')+'-'+Date.now();items.push({id,config:cfg,savedAt:new Date().toISOString()});localStorage.setItem(STORAGE_KEY,JSON.stringify(items.slice(-30)));refreshSaved();$('saved-calculators').value=id;say('Saved in this browser. It will not automatically sync to other devices.');}catch(error){say(error.message,true);}});
 $('load-calculator').addEventListener('click',()=>{const item=saved().find(x=>x.id===$('saved-calculators').value);if(!item){say('Choose a saved calculator first.',true);return;}setForm(cleanConfig(item.config));say('Calculator loaded.');});
 $('share-calculator').addEventListener('click',async()=>{try{const url=shareUrl(read());await copy(url);say('Share link copied. Anyone with the link can open this calculator.');}catch(error){say(error.message,true);}});
 $('copy-embed').addEventListener('click',async()=>{try{const url=shareUrl(read());const code='<iframe src="'+url+'" title="Custom calculator by Friendly Calculator" width="100%" height="560" loading="lazy" style="border:0;border-radius:12px" referrerpolicy="strict-origin-when-cross-origin"></iframe>';await copy(code);say('Embed code copied. Paste it into your website HTML.');}catch(error){say(error.message,true);}});
 $('export-calculator').addEventListener('click',()=>{try{const cfg=read(),blob=new Blob([JSON.stringify(cfg,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a',{href:url,download:(cfg.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')||'custom-calculator')+'.json'});document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);say('Calculator JSON exported.');}catch(error){say(error.message,true);}});
 $('import-file').addEventListener('change',async event=>{const file=event.target.files&&event.target.files[0];if(!file)return;try{if(file.size>100000)throw Error('JSON file must be smaller than 100 KB.');const cfg=cleanConfig(JSON.parse(await file.text()));setForm(cfg);say('Calculator imported and ready to edit.');}catch(error){say('Import failed: '+error.message,true);}event.target.value='';});
 renderFields();updatePreview();refreshSaved();
}
function initShared(){const target=document.getElementById('shared-calculator-root');if(!target)return;try{const encoded=new URLSearchParams(location.search).get('config');if(!encoded)throw Error('This link does not contain a calculator configuration.');const cfg=decodeConfig(encoded);document.title=cfg.name+' | Friendly Calculator';buildCalculator(target,cfg,false);}catch(error){target.replaceChildren(el('div',{className:'shared-error'},'Unable to load this calculator: '+error.message));}}
const api={parseFormula,cleanConfig,encodeConfig,decodeConfig,buildCalculator};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof document!=='undefined'){document.addEventListener('DOMContentLoaded',()=>{initStudio();initShared();});}
})(typeof window!=='undefined'?window:globalThis);
