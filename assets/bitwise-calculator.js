(function () {
  'use strict';
  if (typeof document === 'undefined') return;
  var form = document.getElementById('calc');
  var out = document.getElementById('out');
  var go = document.getElementById('go');
  if (!form || !out || !go || !form.hasAttribute('data-bitwise-tool')) return;

  var slug = location.pathname.split('/').pop().replace(/-calculator\.html$/, '');
  var isShift = slug === 'bit-shift';
  var fixedOp = ({ and: 'AND', or: 'OR', nor: 'NOR' }[slug]) || '';
  var title = document.querySelector('h1');
  var pageName = title ? title.textContent : 'Bitwise Calculator';
  form.innerHTML = '';
  form.classList.add('fc-bitwise-form');

  function label(text, control) {
    var wrap = document.createElement('label');
    var span = document.createElement('span');
    span.textContent = text;
    wrap.appendChild(span);
    wrap.appendChild(control);
    return wrap;
  }
  function input(name, value, min, max) {
    var el = document.createElement('input');
    el.name = name; el.type = 'number'; el.step = '1'; el.value = value;
    if (min !== undefined) el.min = min;
    if (max !== undefined) el.max = max;
    el.inputMode = 'numeric';
    return el;
  }
  function select(name, options) {
    var el = document.createElement('select'); el.name = name;
    options.forEach(function (x) { var o = document.createElement('option'); o.value = x[0]; o.textContent = x[1]; el.appendChild(o); });
    return el;
  }
  var base = select('base', [['10', 'Decimal'], ['2', 'Binary'], ['8', 'Octal'], ['16', 'Hexadecimal']]);
  form.appendChild(label('Input base', base));

  if (isShift) {
    var number = input('number', '12', 0, 4294967295);
    var direction = select('direction', [['left', 'Shift left (× 2ⁿ)'], ['right', 'Shift right (÷ 2ⁿ)']]);
    var shifts = input('shifts', '2', 0, 31);
    var bits = input('bits', '8', 1, 32);
    form.appendChild(label('Number', number));
    form.appendChild(label('Direction', direction));
    form.appendChild(label('Shift places', shifts));
    form.appendChild(label('Bit width', bits));
  } else {
    var n1 = input('number1', '12', 0, 4294967295);
    var n2 = input('number2', '10', 0, 4294967295);
    form.appendChild(label('Number 1', n1));
    form.appendChild(label('Number 2', n2));
    if (!fixedOp) form.appendChild(label('Operation', select('operation', [['AND', 'AND'], ['OR', 'OR'], ['XOR', 'XOR'], ['NAND', 'NAND'], ['NOR', 'NOR']] )));
  }

  function value(name) { return form.elements[name]; }
  function parse(el, radix) {
    var raw = String(el.value || '').trim();
    if (!raw || !/^[0-9a-f]+$/i.test(raw) || (radix === 2 && !/^[01]+$/.test(raw)) || (radix === 8 && !/^[0-7]+$/.test(raw))) return NaN;
    return parseInt(raw, radix);
  }
  function binary(n, bits) { return (n >>> 0).toString(2).padStart(bits, '0'); }
  function render(rows) {
    out.innerHTML = '<table><tbody>' + rows.map(function (r) { return '<tr><th>' + r[0] + '</th><td>' + r[1] + '</td></tr>'; }).join('') + '</tbody></table>';
    out.style.display = 'block';
  }
  function calculate() {
    var radix = Number(base.value);
    var bits = isShift ? Number(value('bits').value) : 32;
    if (!Number.isInteger(bits) || bits < 1 || bits > 32) { out.textContent = 'Bit width must be an integer from 1 to 32.'; out.style.display = 'block'; return; }
    var max = bits === 32 ? 0xffffffff : Math.pow(2, bits) - 1;
    var result, rows;
    if (isShift) {
      var n = parse(value('number'), radix), places = Number(value('shifts').value);
      if (!Number.isSafeInteger(n) || n < 0 || n > max || !Number.isInteger(places) || places < 0 || places > 31) { out.textContent = 'Enter a valid non-negative integer within the selected bit width and a shift from 0 to 31.'; out.style.display = 'block'; return; }
      result = value('direction').value === 'left' ? (n * Math.pow(2, places)) : Math.floor(n / Math.pow(2, places));
      result = result > max ? result % (max + 1) : result;
      rows = [['Operation', value('direction').value === 'left' ? 'Left shift' : 'Right shift'], ['Result (decimal)', String(result)], ['Result (binary)', binary(result, bits)], ['Result (hexadecimal)', '0x' + result.toString(16).toUpperCase()]];
    } else {
      var a = parse(value('number1'), radix), b = parse(value('number2'), radix), op = fixedOp || value('operation').value;
      if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 0 || b < 0 || a > max || b > max) { out.textContent = 'Enter valid non-negative integers within the selected bit width.'; out.style.display = 'block'; return; }
      a >>>= 0; b >>>= 0;
      if (op === 'AND') result = a & b; else if (op === 'OR') result = a | b; else if (op === 'XOR') result = a ^ b; else if (op === 'NAND') result = ~(a & b); else result = ~(a | b);
      result = result >>> 0; result &= max;
      rows = [['Operation', op], ['Result (decimal)', String(result)], ['Result (binary)', binary(result, bits)], ['Result (hexadecimal)', '0x' + result.toString(16).toUpperCase()]];
    }
    render(rows);
  }
  go.addEventListener('click', calculate);
  form.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); calculate(); } });
  calculate();
})();
