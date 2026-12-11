const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const calculators = path.join(root, 'calculators');
const files = fs.readdirSync(calculators).filter(file => file.endsWith('.html'));
const noindex = html => /<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)
  || /<meta\b[^>]*content=["'][^"']*noindex[^"']*["'][^>]*name=["']robots["']/i.test(html);

function generatedLinks(html) {
  const marker = '<section class="content fc-subtools"';
  if (!html.includes('data-fc-subtools="v1"')) return [];
  const section = html.slice(html.indexOf(marker), html.indexOf('</section>', html.indexOf(marker)));
  return [...section.matchAll(/href="(\/calculators\/[^"#?]+)"/g)].map(match => match[1]);
}

test('generated sub-calculator sections use existing canonical, indexable, unique targets', () => {
  let sectionCount = 0;
  for (const file of files) {
    const html = fs.readFileSync(path.join(calculators, file), 'utf8');
    const links = generatedLinks(html);
    if (!links.length) continue;
    sectionCount += 1;
    assert.equal(new Set(links).size, links.length, `${file} has duplicate generated links`);
    for (const url of links) {
      const targetFile = path.join(root, url.slice(1));
      assert.ok(fs.existsSync(targetFile), `${file} links to missing target ${url}`);
      assert.notEqual(url, `/calculators/${file}`, `${file} contains a self-link`);
      const target = fs.readFileSync(targetFile, 'utf8');
      assert.equal(noindex(target), false, `${file} links to noindex target ${url}`);
      assert.match(target, /<link\b[^>]*rel=["']canonical["']/i, `${url} has no canonical link`);
    }
  }
  assert.ok(sectionCount >= 600, `expected at least 600 generated sections, found ${sectionCount}`);
});
