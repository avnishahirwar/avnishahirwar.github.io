(function (root) {
  'use strict';
  function calculate5KPace(minutes, seconds) {
    var m = Number(minutes);
    var s = Number(seconds);
    if (!Number.isSafeInteger(m) || m < 0) throw new RangeError('Minutes must be a whole number of zero or more.');
    if (!Number.isInteger(s) || s < 0 || s > 59) throw new RangeError('Seconds must be a whole number from 0 to 59.');
    var totalSeconds = m * 60 + s;
    if (!Number.isSafeInteger(totalSeconds) || totalSeconds <= 0) throw new RangeError('Finish time must be greater than zero.');
    var paceSeconds = Math.round(totalSeconds / 5);
    var paceMinutes = Math.floor(paceSeconds / 60);
    var secondsPerKm = paceSeconds % 60;
    var paceText = paceMinutes + ':' + String(secondsPerKm).padStart(2, '0') + ' min/km';
    return {distanceKm:5,totalSeconds:totalSeconds,paceSecondsPerKm:paceSeconds,paceMinutes:paceMinutes,paceSeconds:secondsPerKm,paceText:paceText};
  }
  var api = {calculate5KPace:calculate5KPace};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.FC5KPace = api;
  if (!root || !root.document) return;
  var minutesInput=root.document.getElementById('f0');
  var secondsInput=root.document.getElementById('f1');
  var button=root.document.getElementById('calculate');
  var output=root.document.getElementById('result');
  if (!minutesInput || !secondsInput || !button || !output) return;
  button.addEventListener('click',function(){
    try {
      var result=calculate5KPace(minutesInput.value,secondsInput.value);
      output.textContent='Average 5K pace: '+result.paceText+'.';
      output.setAttribute('data-calculation-status','success');
    } catch(error) {
      output.textContent=error && error.message ? error.message : 'Check the finish time and try again.';
      output.setAttribute('data-calculation-status','error');
    }
  });
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null));
