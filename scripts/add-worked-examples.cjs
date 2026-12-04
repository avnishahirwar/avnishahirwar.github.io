#!/usr/bin/env node
'use strict';
// Inserts a "Worked example" section built from the page's own real output at default inputs
// (captured by capture-worked-examples.cjs). Idempotent.  Usage: node add-worked-examples.cjs <keep.json>
const fs = require('node:fs');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const items = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
let n = 0;
for (const it of items) {
  if (it.inputs.some(i => i.label.length > 50)) continue;
  const f = it.rel; let h = fs.readFileSync(f, 'utf8');
  if (h.includes('data-worked-example')) continue;
  if (!h.includes('</main>')) continue;
  const ins = it.inputs.map(i => `${esc(i.label)} = ${esc(i.value)}`).join('; ');
  const out = it.lines.slice(0, 6).map(l => `<li>${esc(l)}</li>`).join('');
  const sec = `<section class="fc-content" data-worked-example="1"><h2>Worked example</h2><p>Using the calculator's default inputs (${ins}), the result shown is:</p><ul>${out}</ul><p>Enter your own numbers above to replace this example; the page recalculates with the same method.</p></section>`;
  h = h.replace('</main>', sec + '\n</main>');
  fs.writeFileSync(f, h); n++;
}
console.log('worked examples added:', n);
