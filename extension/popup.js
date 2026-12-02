'use strict';
const ORIGIN = 'https://friendlycalculator.in';
const POPULAR = [
  ['EMI Calculator', '/calculators/home-loan-emi-calculator.html', 'Loans'],
  ['SIP Calculator', '/calculators/sip-calculator.html', 'Investing'],
  ['GST Calculator', '/calculators/gst-calculator.html', 'Tax'],
  ['Income Tax Calculator', '/calculators/income-tax-calculator.html', 'Tax'],
  ['BMI Calculator', '/calculators/bmi-calculator.html', 'Health'],
  ['Percentage Calculator', '/calculators/percentage-calculator.html', 'Math']
];
const q = document.getElementById('q'), out = document.getElementById('out');
let index = null;

function render(list) {
  out.textContent = '';
  if (!list.length) { const li = document.createElement('li'); li.textContent = 'No match. Try another word.'; out.appendChild(li); return; }
  for (const [name, url, cat] of list) {
    const li = document.createElement('li'), a = document.createElement('a'), s = document.createElement('small');
    a.href = ORIGIN + url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = name; s.textContent = cat || '';
    a.appendChild(s); li.appendChild(a); out.appendChild(li);
  }
}
async function load() {
  try {
    const r = await fetch(ORIGIN + '/assets/calculator-search-index.json', {cache: 'force-cache'});
    if (r.ok) index = (await r.json()).map(e => [e.name, e.url, e.category, (e.name + ' ' + (e.keywords || '')).toLowerCase()]);
  } catch (e) { index = null; }
}
function search(text) {
  const t = text.trim().toLowerCase();
  if (!t) return POPULAR;
  if (!index) return POPULAR.filter(p => p[0].toLowerCase().includes(t));
  const words = t.split(/\s+/);
  return index.map(e => {
    const n = e[0].toLowerCase(); let s = 0;
    for (const w of words) { if (n.startsWith(w)) s += 3; else if (n.includes(w)) s += 2; else if (e[3].includes(w)) s += 1; else return null; }
    return [s, e];
  }).filter(Boolean).sort((a, b) => b[0] - a[0] || a[1][0].length - b[1][0].length).slice(0, 8).map(x => x[1]);
}
q.addEventListener('input', () => render(search(q.value)));
q.addEventListener('keydown', e => { if (e.key === 'Enter') { const a = out.querySelector('a'); if (a) a.click(); } });
render(POPULAR);
load();
