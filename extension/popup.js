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

function safePath(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) {
    return null;
  }
  try {
    const url = new URL(value, ORIGIN);
    return url.origin === ORIGIN ? url.pathname + url.search + url.hash : null;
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

  for (const [name, path, category] of list) {
    const safe = safePath(path);
    if (!safe) continue;

    const li = document.createElement('li');
    const link = document.createElement('a');
    const label = document.createElement('span');
    const meta = document.createElement('small');

    label.textContent = name;
    meta.textContent = category || '';
    link.href = ORIGIN + safe;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.append(label, meta);
    li.appendChild(link);
    out.appendChild(li);
  }

  if (!out.children.length) {
    const li = document.createElement('li');
    li.textContent = 'No safe calculator links were found.';
    out.appendChild(li);
  }
}

async function load() {
  try {
    const response = await fetch(ORIGIN + '/assets/calculator-search-index.json', {
      cache: 'force-cache'
    });
    if (!response.ok) throw new Error('Calculator list unavailable');

    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error('Invalid calculator list');

    index = rows
      .filter(row => row && typeof row.name === 'string' &&
        typeof row.url === 'string' && safePath(row.url))
      .map(row => [
        row.name,
        row.url,
        typeof row.category === 'string' ? row.category : '',
        (row.name + ' ' + (row.keywords || '')).toLowerCase()
      ]);
  } catch (_) {
    index = null;
  }

  // Re-render the current query after the asynchronous catalogue fetch. This
  // avoids leaving early searches stuck on the six-item offline fallback list.
  render(search(q.value));
}

function search(text) {
  const term = text.trim().toLowerCase();
  if (!term) return POPULAR;

  if (!index) {
    return POPULAR.filter(item =>
      (item[0] + ' ' + item[2]).toLowerCase().includes(term)
    );
  }

  const words = term.split(/\s+/);
  return index.map(item => {
    const name = item[0].toLowerCase();
    let score = 0;

    for (const word of words) {
      if (name.startsWith(word)) score += 3;
      else if (name.includes(word)) score += 2;
      else if (item[3].includes(word)) score += 1;
      else return null;
    }

    return [score, item];
  }).filter(Boolean)
    .sort((a, b) => b[0] - a[0] || a[1][0].length - b[1][0].length)
    .slice(0, 8)
    .map(entry => entry[1]);
}

q.addEventListener('input', () => render(search(q.value)));
q.addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    const first = out.querySelector('a');
    if (first) first.click();
  }
});

render(POPULAR);
load();
