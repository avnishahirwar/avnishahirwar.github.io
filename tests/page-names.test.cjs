const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function read(file) { return fs.readFileSync(path.join(__dirname, '..', file), 'utf8'); }
function text(html, tag) {
  const match = html.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'i'));
  return match ? match[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim() : '';
}

test('repaired calculator H1 labels are complete and human-readable', () => {
  const expected = {
    'calculators/due-date-calculator.html': 'Due Date Calculator',
    'calculators/gas-calculator.html': 'Trip Fuel Cost Calculator',
    'calculators/long-subtraction-calculator.html': 'Long Subtraction Calculator',
    'calculators/nm-converter.html': 'Nanometre (nm) Converter',
    'calculators/psi-calculator.html': 'PSI Calculator',
    'calculators/stp-calculator.html': 'STP Calculator',
  };
  for (const [file, h1] of Object.entries(expected)) assert.equal(text(read(file), 'h1'), h1, file);
});

test('English root pages with a real H1 do not publish literal ellipsis titles', () => {
  const roots = ['blog', 'calculator', 'calculators', 'news', 'research'];
  const files = roots.flatMap(root => {
    const dir = path.join(__dirname, '..', root);
    return fs.readdirSync(dir, { recursive: true }).filter(name => name.endsWith('.html')).map(name => path.join(root, name));
  });
  const offenders = [];
  for (const file of files) {
    const html = read(file);
    const title = text(html, 'title');
    const h1 = text(html, 'h1');
    if (h1 && title.includes('…')) offenders.push(file);
  }
  assert.deepEqual(offenders, []);
});
