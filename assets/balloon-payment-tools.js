(function (root) {
  'use strict';
  function number(value, label, min) {
    var n = Number(value);
    if (!Number.isFinite(n) || (min !== undefined && n < min)) throw new RangeError(label + ' must be a valid number.');
    return n;
  }
  function payment(principal, rate, periods) {
    if (rate === 0) return principal / periods;
    return principal * rate / (1 - Math.pow(1 + rate, -periods));
  }
  function mount() {
    var form = document.querySelector('form[data-balloon-tool]');
    var button = document.getElementById('go'), out = document.getElementById('out');
    if (!form || !button || !out) return;
    var fields = [
      ['loanAmount', 'Loan amount', 'number', '100000'],
      ['annualRate', 'Annual interest rate (%)', 'number', '8'],
      ['termYears', 'Loan term (years)', 'number', '10'],
      ['balloonYears', 'Balloon due after (years)', 'number', '5']
    ];
    form.replaceChildren();
    fields.forEach(function (f) {
      var label = document.createElement('label'); label.textContent = f[1];
      var input = document.createElement('input'); input.name = f[0]; input.id = 'balloon-' + f[0]; input.type = f[2]; input.step = 'any'; input.value = f[3]; input.required = true;
      label.htmlFor = input.id; label.appendChild(input); form.appendChild(label);
    });
    var calculate = function () {
      try {
        if (!form.reportValidity()) return;
        var v = {}; fields.forEach(function (f) { v[f[0]] = number(form.elements[f[0]].value, f[1], 0); });
        if (v.loanAmount <= 0 || v.termYears <= 0 || v.balloonYears <= 0 || v.balloonYears >= v.termYears) throw new RangeError('Balloon due time must be shorter than the loan term.');
        var total = Math.round(v.termYears * 12), balloonAt = Math.round(v.balloonYears * 12), rate = v.annualRate / 100 / 12;
        var monthly = payment(v.loanAmount, rate, total), balance = v.loanAmount, interest = 0;
        for (var i = 1; i <= balloonAt; i++) { var dueInterest = balance * rate; interest += dueInterest; balance = Math.max(0, balance + dueInterest - monthly); }
        var rows = [['Estimated monthly payment', monthly.toFixed(2)], ['Estimated balloon balance', balance.toFixed(2)], ['Interest paid before balloon date', interest.toFixed(2)], ['Payments before balloon date', String(balloonAt)]];
        out.replaceChildren(); var h = document.createElement('h3'); h.textContent = 'Estimated result'; out.appendChild(h);
        rows.forEach(function (r) { var p = document.createElement('p'); var strong = document.createElement('strong'); strong.textContent = r[0] + ': '; p.append(strong, document.createTextNode(r[1])); out.appendChild(p); });
        var note = document.createElement('p'); note.className = 'muted'; note.textContent = 'Estimate only. The final amount depends on the contract, fees, compounding and payment dates.'; out.appendChild(note); out.style.display = 'block';
      } catch (e) { out.textContent = e.message || 'Unable to calculate with these inputs.'; out.style.display = 'block'; }
    };
    button.textContent = 'Calculate estimate'; button.addEventListener('click', calculate);
  }
  if (root.document) {
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', mount, { once: true }); else mount();
  }
})(window);
