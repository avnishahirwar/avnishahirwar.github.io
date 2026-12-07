(function(){
  const raw=window.FC_CUSTOM_CONFIG;if(!raw)return;
  let c;try{c=typeof raw==='string'?JSON.parse(raw):raw;}catch(e){return;}
  if(!c||typeof c.js!=='string')return;
  const form=document.getElementById('calc'),out=document.getElementById('out'),button=document.getElementById('go');
  if(!form||!out||!button)return;
  function run(){
    const values=Object.fromEntries([...form.elements].filter(x=>x.name).map(x=>[x.name,x.value]));
    const exports={}; let handler=null; let resultInputs=[];
    const fcApi={onResult:function(inputs,fn){resultInputs=Array.isArray(inputs)?inputs:[];handler=fn;}};
    try{
      new Function('fcApi',c.js+'\n')(fcApi);
      if(typeof handler!=='function')throw Error('This calculator has no result handler.');
      const ctx={
        getRawInput:k=>values[k]===undefined?'':values[k],
        getInput:k=>{const v=values[k]===undefined?'':values[k];const n=Number(v);return v===''?null:(Number.isFinite(n)?n:v);},
        exportValue:(k,v)=>{exports[k]=v;}
      };
      const selected=Object.fromEntries(resultInputs.map(k=>{
        const rawValue=values[k]===undefined?'':values[k];
        const numeric=Number(rawValue);
        return [k,rawValue!==''&&Number.isFinite(numeric)?numeric:rawValue];
      }));
      handler(ctx,selected);
      out.replaceChildren();
      const keys=Object.keys(exports);
      if(!keys.length){const p=document.createElement('p');p.className='result';p.textContent='No result returned for the supplied inputs.';out.appendChild(p);}
      else keys.forEach(k=>{const row=document.createElement('div');row.className='result';const strong=document.createElement('strong');strong.textContent=k;row.append(strong,document.createTextNode(': '+String(exports[k])));out.appendChild(row);});
    }catch(e){
      out.replaceChildren();const p=document.createElement('p');p.className='result';
      p.textContent=e&&e.message?'Unable to calculate: '+e.message:'Unable to calculate with these inputs.';out.appendChild(p);
    }
    out.style.display='block';out.scrollIntoView({behavior:'smooth',block:'nearest'});
  }
  button.addEventListener('click',run);
})();
