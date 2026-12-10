(function(){
  'use strict';
  var KEY='fc_saved_calculations_v1';
  var listNode=document.getElementById('savedCalculationsList');
  var statusNode=document.getElementById('savedStatus');
  var clearButton=document.getElementById('clearSaved');
  if(!listNode||!statusNode)return;
  function read(){
    try{var value=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(value)?value:[];}
    catch(_){statusNode.textContent='Browser storage is unavailable. Check your browser privacy settings.';return [];}
  }
  function safePath(value){
    if(typeof value!=='string'||!value.startsWith('/')||value.startsWith('//')||value.indexOf('..')!==-1)return '/calculator/site-directory.html';
    try{var url=new URL(value,location.origin);return url.origin===location.origin?url.pathname:'/calculator/site-directory.html';}
    catch(_){return '/calculator/site-directory.html';}
  }
  function make(tag,className,text){
    var node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;return node;
  }
  function render(){
    var records=read();listNode.replaceChildren();
    clearButton.hidden=!records.length;
    if(!records.length){
      var empty=make('div','empty');empty.appendChild(make('h2','','No saved calculations yet'));
      empty.appendChild(make('p','','Open a calculator, enter your values and choose “Save calculation”. Your saved setup will appear here.'));
      var link=make('a','','Browse calculators');link.href='/calculator/site-directory.html';empty.appendChild(link);
      listNode.appendChild(empty);return;
    }
    records.forEach(function(record,index){
      var card=make('article','saved-card');
      card.appendChild(make('h2','',record.title||'Saved calculator'));
      var date='Saved on this device';
      if(record.savedAt){var parsed=new Date(record.savedAt);if(!isNaN(parsed.getTime()))date='Saved '+parsed.toLocaleString();}
      card.appendChild(make('div','meta',date));
      if(record.result)card.appendChild(make('p','result','Last saved result: '+record.result));
      if(Array.isArray(record.inputs)&&record.inputs.length){
        var ul=make('ul');
        record.inputs.slice(0,24).forEach(function(input,i){
          var value=(input.type==='checkbox'||input.type==='radio')?(input.checked?'Yes':'No'):String(input.value||'');
          if(!value)return;
          ul.appendChild(make('li','',(input.label||input.name||input.id||('Input '+(i+1)))+': '+value));
        });
        card.appendChild(ul);
      }
      var actions=make('div','actions');
      var open=make('a','primary','Open calculator');open.href=safePath(record.url);actions.appendChild(open);
      var remove=make('button','remove','Remove');remove.type='button';
      remove.addEventListener('click',function(){
        var latest=read();latest.splice(index,1);
        try{localStorage.setItem(KEY,JSON.stringify(latest));statusNode.textContent='Saved calculation removed from this browser.';render();}
        catch(_){statusNode.textContent='Unable to update browser storage.';}
      });
      actions.appendChild(remove);card.appendChild(actions);listNode.appendChild(card);
    });
  }
  clearButton.addEventListener('click',function(){
    if(!window.confirm('Clear all saved calculator setups from this browser?'))return;
    try{localStorage.removeItem(KEY);statusNode.textContent='All saved calculations cleared from this browser.';render();}
    catch(_){statusNode.textContent='Unable to clear browser storage.';}
  });
  render();
})();