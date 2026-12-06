const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');

test('Analysis, probability and finance hub is indexable and grouped by user intent',()=>{
 const html=read('calculator/analysis-probability-finance-tools.html');
 assert.match(html,/Data Analysis, Probability & Financial Tools/);
 assert.match(html,/name="robots" content="index,follow/);
 assert.match(html,/"@type":"CollectionPage"/);
 assert.match(html,/"@type":"FAQPage"/);
 for(const slug of ['descriptive-statistics-calculator','conditional-probability-calculator','bayes-theorem-calculator','loan-emi-calculator','npv-calculator-net-present-value','investment-calculator']) assert.ok(html.includes(`/calculators/${slug}.html`),`Missing hub link: ${slug}`);
 assert.match(html,/Supportive calculation standard/);
 assert.match(html,/A mathematically correct result can still be unsuitable/i);
});

test('Finance and financial-planning collections discover the new hub',()=>{
 assert.match(read('calculator/financial-planning.html'),/analysis-probability-finance-tools\.html/);
 assert.match(read('calculator/finance-calculators.html'),/analysis-probability-finance-tools\.html/);
 const index=JSON.parse(read('assets/calculator-search-index.json'));
 assert.ok(index.some(x=>x.url==='/calculator/analysis-probability-finance-tools.html'));
});
