(function(root){
 'use strict';
 function calculateLtaExemption(input){
  const data=input||{};
  if(!['old','new'].includes(data.regime))throw new Error('Select a valid tax regime.');
  const amountKeys=['ltaReceived','actualFare','admissibleFareCeiling'];
  const values={};
  for(const key of amountKeys){
   const value=Number(data[key]);
   if(!Number.isFinite(value)||value<0)throw new Error('Amounts must be finite and non-negative.');
   values[key]=value;
  }
  const used=Number(data.journeysUsedInBlock);
  if(!Number.isInteger(used)||used<0||used>2)throw new Error('Journey count must be 0, 1 or 2.');
  let reason='';
  if(data.regime==='new')reason='The new tax regime does not allow this exemption.';
  else if(data.withinIndia!==true)reason='Only qualifying travel within India is covered.';
  else if(data.journeyPerformed!==true)reason='The journey must actually be performed and fare incurred.';
  else if(data.employerProvided!==true)reason='The concession or assistance must be provided by an employer or former employer.';
  else if(used>=2&&data.carryOverAvailable!==true)reason='Two journeys have already been claimed in the current block and no eligible carry-over was declared.';
  const eligible=reason==='';
  const exemption=eligible?Math.min(values.ltaReceived,values.actualFare,values.admissibleFareCeiling):0;
  const taxableBalance=Math.max(0,values.ltaReceived-exemption);
  return {
   eligible,
   reason,
   exemption,
   taxableBalance,
   journeyBasis:used<2?'current-block':'carry-over',
   ltaReceived:values.ltaReceived,
   actualFare:values.actualFare,
   admissibleFareCeiling:values.admissibleFareCeiling
  };
 }
 if(typeof module!=='undefined'&&module.exports)module.exports={calculateLtaExemption};
 root.FriendlyCalculatorLta={calculateLtaExemption};
 if(typeof document==='undefined')return;
 const form=document.getElementById('lta-form');
 if(!form)return;
 const result=document.getElementById('result');
 const error=document.getElementById('error');
 const money=value=>'₹'+new Intl.NumberFormat('en-IN',{maximumFractionDigits:2}).format(value);
 form.addEventListener('submit',event=>{
  event.preventDefault();
  error.textContent='';
  try{
   const outcome=calculateLtaExemption({
    regime:document.getElementById('regime').value,
    ltaReceived:document.getElementById('lta').value,
    actualFare:document.getElementById('actual').value,
    admissibleFareCeiling:document.getElementById('ceiling').value,
    journeysUsedInBlock:Number(document.getElementById('used').value),
    carryOverAvailable:document.getElementById('carry').value==='yes',
    withinIndia:document.getElementById('india').checked,
    journeyPerformed:document.getElementById('completed').checked,
    employerProvided:document.getElementById('employer').checked
   });
   const blockTreatment=outcome.journeyBasis==='current-block'
    ?'This journey uses one of the two journeys in the 2026–2029 block.'
    :'This journey is treated as the declared carry-over from the preceding block; verify that it is the first calendar year of the succeeding block and that the previous-block entitlement was unused.';
   result.innerHTML='<h3>Your estimate</h3><div class="result-grid"><div class="result-item"><span>Estimated LTA exemption</span><strong>'+money(outcome.exemption)+'</strong></div><div class="result-item"><span>Unexempted LTA balance</span><strong>'+money(outcome.taxableBalance)+'</strong></div><div class="result-item"><span>Eligible LTA received</span><strong>'+money(outcome.ltaReceived)+'</strong></div><div class="result-item"><span>Fare ceiling applied</span><strong>'+money(outcome.admissibleFareCeiling)+'</strong></div></div><p><strong>Eligibility:</strong> '+(outcome.eligible?'Inputs indicate a potentially eligible journey.':'Not eligible based on the selected inputs.')+'</p>'+(outcome.reason?'<p role="status">'+outcome.reason+'</p>':'<p>'+blockTreatment+'</p>')+'<p class="muted">Exemption is the lowest of the allowance, actual qualifying fare and admissible fare ceiling. This is not a tax-saving or tax-liability calculation.</p>';
   result.hidden=false;
  }catch(err){result.hidden=true;error.textContent=err.message;}
 });
 form.addEventListener('reset',()=>{result.hidden=true;error.textContent='';});
})(typeof window!=='undefined'?window:globalThis);