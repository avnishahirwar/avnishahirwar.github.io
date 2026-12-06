const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const page = fs.readFileSync(path.join(root, 'calculator/knowledge-engine.html'), 'utf8');
const index = JSON.parse(fs.readFileSync(path.join(root, 'assets/calculator-search-index.json'), 'utf8'));

assert.match(page, /<title>Step-by-Step Knowledge Engine/);
assert.match(page, /name="description" content="[^"]+calculus[^"]+physics[^"]+chemistry/);
assert.match(page, /rel="canonical" href="https:\/\/friendlycalculator\.in\/calculator\/knowledge-engine\.html"/);
assert.match(page, /"@type":"WebApplication"/);
assert.match(page, /"@type":"FAQPage"/);
assert.match(page, /id="problem-type"/);
assert.match(page, /id="fields" class="fields"/);
assert.match(page, /role="alert" aria-live="polite"/);
assert.match(page, /aria-live="polite"/);
for (const marker of ['linear', 'quadratic', 'derivative', 'integral', 'force', 'molarity']) {
  assert.match(page, new RegExp(`case['"]${marker}['"]`), `missing supported mode: ${marker}`);
}
for (const marker of ['F = ma', 'M = n', 'd\\(kxⁿ\\)\\/dx', 'Discriminant', 'Antiderivative']) {
  assert.match(page, new RegExp(marker), `missing step/formula marker: ${marker}`);
}
for (const route of ['/calculator/math-calculators.html', '/calculator/physics-calculators.html', '/calculator/chemistry-calculators.html']) {
  assert.match(page, new RegExp(route.replaceAll('/', '\\/')));
}
assert.ok(index.some((entry) => entry.url === '/calculator/knowledge-engine.html'), 'knowledge engine missing from search index');
for (const route of ['calculator/math-calculators.html', 'calculator/physics-calculators.html', 'calculator/chemistry-calculators.html']) {
  const source = fs.readFileSync(path.join(root, route), 'utf8');
  assert.match(source, /\/calculator\/knowledge-engine\.html/);
}
console.log('calculus-physics-chemistry knowledge engine checks passed');
