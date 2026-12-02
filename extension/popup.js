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
const q = document.getElementById('q');
const out = document.getElementById('out');
let index = null;

function safeCalculatorUrl(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return null;
  try {
    const url = new URL(value, ORIGIN);
    if (url.origin !== ORIGIN || !url.pathname.startsWith('/calculators/')) return null;
    return url.href;
  } catch (_) {
    return null;
  }
}

function render(list) {
  out.textContent = '';
  if (!list.length) {
    const li = document.createElement('li');
    li.textContent = 'No match. Try another word.';
    out.appendChild(li);
    return;
  }
  for (const item of list) {
    const url = safeCalculatorUrl(item.url);
    if (!url) continue;
    const li = document.createElement('li');
    const a = document.createElement('a');
    const small = document.createElement('small');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = item.name;
    small.textContent = item.category || '';
    a.appendChild(small);
    li.appendChild(a);
    out.appendChild(li);
  }
  if (!out.children.length) {
    const li = document.createElement('li');
    li.textContent = 'No safe calculator link is available.';
    out.appendChild(li);
  }
}

function search(text) {
  const query = text.trim().toLowerCase();
  if (!query) return POPULAR.map(([name, url, category]) => ({ name, url, category }));
  const words = query.split(/\s+/);
  const source = index || POPULAR.map(([name, url, category]) => ({ name, url, category, text: name.toLowerCase() }));
  return source.map(item => {
    const name = String(item.name || '');
    const searchable = (name + ' ' + String(item.keywords || item.text || '')).toLowerCase();
    let score = 0;
    for (const word of words) {
      if (name.toLowerCase().startsWith(word)) score += 4;
      else if (name.toLowerCase().includes(word)) score += 3;
      else if (searchable.includes(word)) score += 1;
      else return null;
    }
    return { ...item, score };
  }).filter(Boolean).sort((a, b) => b.score - a.score || String(a.name).length - String(b.name).length).slice(0, 8);
}

q.addEventListener('input', () => render(search(q.value)));
q.addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    const first = out.querySelector('a');
    if (first) first.click();
  }
});

render(search(''));
fetch(ORIGIN + '/assets/calculator-search-index.json', { cache: 'force-cache' })
  .then(response => {
    if (!response.ok) throw new Error('Search index unavailable');
    return response.json();
  })
  .then(items => {
    if (Array.isArray(items)) {
      index = items.filter(item => item && safeCalculatorUrl(item.url) && item.name);
      render(search(q.value));
    }
  })
  .catch(() => {
    index = null;
    render(search(q.value));
  });
