'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const slug = 'rbi-sgb-2019-20-series-vii-redemption-december-2026';

test('CMS publication builds published articles and removes withdrawn drafts from public discovery', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cms-news-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const folder of ['scripts', 'news', '.v0-cms/newsArticles']) fs.mkdirSync(path.join(dir, folder), { recursive: true });
  fs.symlinkSync(path.join(root, 'node_modules'), path.join(dir, 'node_modules'), 'dir');
  for (const file of ['scripts/publish-cms-news.mjs', 'v0-cms.config.ts', 'news/index.html', 'sitemap-index.xml']) fs.copyFileSync(path.join(root, file), path.join(dir, file));
  const article = path.join(dir, '.v0-cms/newsArticles', `${slug}.md`);
  const source = fs.readFileSync(path.join(root, '.v0-cms/newsArticles', `${slug}.md`), 'utf8').replaceAll('2026-12-10T12:15:00+05:30', '2024-12-10T12:15:00+05:30');
  fs.writeFileSync(article, source);
  const build = () => {
    const result = spawnSync(process.execPath, [path.join(dir, 'scripts/publish-cms-news.mjs')], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
  };
  build();
  const page = path.join(dir, 'news', `${slug}.html`);
  assert.match(fs.readFileSync(page, 'utf8'), /₹64,435/);
  assert.match(fs.readFileSync(path.join(dir, 'sitemap-cms-news.xml'), 'utf8'), new RegExp(slug));
  build();
  assert.equal((fs.readFileSync(path.join(dir, 'news/index.html'), 'utf8').match(new RegExp(`"url": "https://friendlycalculator.in/news/${slug}.html"`, 'g')) || []).length, 1);
  fs.writeFileSync(article, source.replace('status: published', 'status: draft'));
  build();
  assert.equal(fs.existsSync(page), false);
  assert.doesNotMatch(fs.readFileSync(path.join(dir, 'news/index.html'), 'utf8'), new RegExp(slug));
  assert.doesNotMatch(fs.readFileSync(path.join(dir, 'sitemap-cms-news.xml'), 'utf8'), new RegExp(slug));
  fs.writeFileSync(article, source + '\nEDITORIAL_REVIEW_REQUIRED\n');
  const blocked = spawnSync(process.execPath, [path.join(dir, 'scripts/publish-cms-news.mjs')], { encoding: 'utf8' });
  assert.notEqual(blocked.status, 0);
  assert.match(blocked.stderr, /Editorial review required/);
  assert.equal(fs.existsSync(page), false);
});
