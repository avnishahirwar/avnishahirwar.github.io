const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { countUrls, updateLanguageEditionCounts } = require('../scripts/update-language-edition-counts.cjs');

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-language-counts-'));
  fs.mkdirSync(path.join(root, 'calculator'), { recursive: true });
  fs.writeFileSync(path.join(root, 'calculator', 'languages.html'), [
    '<!doctype html><html><body><section>',
    '<article class="card"><h2>Hausa</h2><p><span class="status-live">Live</span> Old count. <a href="/ha/index.html">Open edition →</a></p></article>',
    '<article class="card"><h2>Deutsch</h2><p><span class="status-soon">Coming soon</span> Old count. <a href="/de/index.html">Open edition →</a></p></article>',
    '<article class="card"><h2>Українська</h2><p>Market page, not a Ukrainian translation. <a href="/uk/index.html">Open edition →</a></p></article>',
    '</section></body></html>'
  ].join(''), 'utf8');
  fs.writeFileSync(path.join(root, 'sitemap-ha.xml'), '<urlset><url><loc>/ha/</loc></url></urlset>', 'utf8');
  fs.writeFileSync(path.join(root, 'sitemap-de.xml'), '<urlset><url><loc>/de/</loc></url><url><loc>/de/tool.html</loc></url></urlset>', 'utf8');
  return root;
}

test('counts only URL entries and synchronizes visible locale coverage language', () => {
  assert.equal(countUrls('<urlset><url><loc>a</loc></url><url><loc>b</loc></url></urlset>'), 2);
  const root = fixture();
  try {
    const result = updateLanguageEditionCounts(root, ['en', 'ha', 'de', 'uk'], true);
    const page = fs.readFileSync(path.join(root, 'calculator', 'languages.html'), 'utf8');
    assert.deepEqual(result.updatedLocales, ['ha', 'de']);
    assert.match(page, /sitemap currently lists 1 indexable URL/);
    assert.match(page, /sitemap currently lists 2 indexable URLs/);
    assert.match(page, /does not confirm that page content is fully translated or reviewed/);
    assert.match(page, /<span class="status-soon">Coming soon<\/span>/);
    assert.match(page, /Market page, not a Ukrainian translation/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('count check detects stale text without changing page', () => {
  const root = fixture();
  try {
    const file = path.join(root, 'calculator', 'languages.html');
    const before = fs.readFileSync(file, 'utf8');
    const result = updateLanguageEditionCounts(root, ['ha', 'de'], false);
    assert.equal(result.changed, true);
    assert.equal(fs.readFileSync(file, 'utf8'), before);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
