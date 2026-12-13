'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const page=fs.readFileSync(path.join(root,'calculator/my-tools.html'),'utf8');

test('My tools page exposes account-free local recent and favourites management',()=>{
  assert.match(page,/fc-recent-v1/);
  assert.match(page,/fc-favourites-v1/);
  assert.match(page,/No calculators have been visited/);
  assert.match(page,/No favourite calculators yet/);
  assert.match(page,/No saved tools match this search/);
  assert.match(page,/Clear all saved tools/);
  assert.match(page,/Remove/);
  assert.match(page,/stored only in this browser/);
  assert.match(page,/Do not enter passwords/);
  assert.doesNotMatch(page,/fetch\s*\(/);
  assert.doesNotMatch(page,/Authorization|Bearer|api[_-]?key/i);
});

test('My tools page is linked from the directory and sitemap',()=>{
  const directory=fs.readFileSync(path.join(root,'calculator/site-directory.html'),'utf8');
  const sitemap=fs.readFileSync(path.join(root,'sitemap.xml'),'utf8');
  assert.match(directory,/href="\/calculator\/my-tools\.html"/);
  assert.match(sitemap,/https:\/\/friendlycalculator\.in\/calculator\/my-tools\.html/);
});
