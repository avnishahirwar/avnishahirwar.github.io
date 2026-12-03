'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {auditPage,mainText,stripMarkup,normalizeFrequencyValue}=require('../scripts/adsense-page-quality-audit.cjs');
test('visible main text excludes script and style boilerplate',()=>{
 const text=mainText('<main><h1>Loan calculator</h1><p>Formula and worked example</p><script>fake words</script><style>.x{}</style></main>');
 assert.equal(text,'Loan calculator Formula and worked example');
});
test('flags generic placeholder labels and raw variable identifiers',()=>{
 const page=auditPage('sample-calculator.html','<main><h1>Example</h1><label>Input A<input></label><label>latestdueDate<input></label></main>');
 assert.equal(page.features.placeholderLabels,1);
 assert.equal(page.features.rawIdentifiers,1);
});
test('recognises substantive page signals and canonical metadata',()=>{
 const html='<head><title>EMI Calculator</title><meta name="description" content="Calculate monthly loan payments with principal, interest and tenure assumptions."><link rel="canonical" href="https://friendlycalculator.in/calculators/emi-calculator.html"></head><main><h1>EMI Calculator</h1><label>Loan amount<input></label><p>Formula: monthly payment from principal and interest rate.</p><h2>Worked example</h2><p>For example, a loan has a monthly payment.</p><h2>Assumptions</h2><p>Rounding and limitations apply.</p><h2>Frequently asked questions</h2><p>Question and answer.</p><p>Source https://www.rbi.org.in/example</p></main>';
 const page=auditPage('emi-calculator.html',html);
 for(const key of ['formula','workedExample','assumptions','faq','source','hasCanonical','core'])assert.equal(page.features[key],true);
});
test('stripMarkup removes HTML tags and entities safely',()=>{
 assert.equal(stripMarkup('<p>One&nbsp;two &amp; three</p>'),'One two three');
});

test('penalises repeated template paragraphs instead of treating them as original content',()=>{
 const repeated='This generic explanation is repeated across many calculator pages and adds no page-specific guidance.';
 const html='<main><h1>Specific calculator</h1><p>'+repeated+'</p><p>This page explains a distinct measurement method and its relevant units and practical constraints.</p><label>Wall length<input></label></main>';
 const page=auditPage('specific-calculator.html',html,new Set([repeated.toLowerCase()]));
 assert.ok(page.features.repeatedParagraphWords>0);
 assert.ok(page.features.pageSpecificWords<page.features.words);
 assert.ok(page.features.repeatedParagraphRatio>0);
 assert.equal(page.features.qualityEligible,false);
});

test('detects noindex and refresh-only pages regardless of meta attribute order',()=>{
 const {hasNoindex,hasRefreshRedirect}=require('../scripts/adsense-page-quality-audit.cjs');
 assert.equal(hasNoindex('<meta name="robots" content="noindex,follow">'),true);
 assert.equal(hasNoindex('<meta content="noindex" name="googlebot">'),true);
 assert.equal(hasNoindex('<meta name="robots" content="index,follow">'),false);
 assert.equal(hasRefreshRedirect('<meta http-equiv="refresh" content="0;url=/new.html">'),true);
 assert.equal(hasRefreshRedirect('<meta name="description" content="A calculator">'),false);
});

test('requires a canonical URL to match the actual calculator route',()=>{
 const {isSelfCanonical}=require('../scripts/adsense-page-quality-audit.cjs');
 assert.equal(isSelfCanonical('emi-calculator.html','https://friendlycalculator.in/calculators/emi-calculator.html'),true);
 assert.equal(isSelfCanonical('emi-calculator.html','https://friendlycalculator.in/calculators/loan-emi-calculator.html'),false);
 assert.equal(isSelfCanonical('emi-calculator.html','https://example.com/calculators/emi-calculator.html'),false);
});

test('flags historical year-specific pages for manual review',()=>{
 const {isHistoricalPrimaryYear}=require('../scripts/adsense-page-quality-audit.cjs');
 assert.equal(isHistoricalPrimaryYear('income-tax-calculator-2020-21.html','Income Tax Calculator for 2020–21'),true);
 assert.equal(isHistoricalPrimaryYear('income-tax-calculator.html','Income Tax Calculator for Tax Year 2026–27'),false);
});

test('index shortlist eligibility requires unique page metadata, one meaningful H1 and self canonical',()=>{
 const body=Array.from({length:190},(_,i)=>'scenario'+i).join(' ');
 const html='<head><title>Quality Calculator — Practical estimate</title><meta name="description" content="Calculate a specific result with a clear formula, worked example, assumptions and limitations for your chosen inputs."><link rel="canonical" href="https://friendlycalculator.in/calculators/quality-calculator.html"></head><main><h1>Quality Calculator</h1><h2>Formula and worked example</h2><p>Formula: total = amount × rate. Worked example: use a principal value and an annual rate.</p><h2>Assumptions and limitations</h2><p>'+body+'</p><label>Amount<input type="number"></label><button type="button">Calculate</button></main>';
 const page=auditPage('quality-calculator.html',html);
 assert.equal(page.features.baseEligible,true);
 assert.equal(page.features.selfCanonical,true);
 assert.equal(page.features.h1Count,1);
 assert.equal(page.features.meaningfulH1,true);
 const noCanonical= auditPage('quality-calculator.html',html.replace(/<link rel="canonical"[^>]*>/,''));
 assert.equal(noCanonical.features.baseEligible,false);
 const noindex= auditPage('quality-calculator.html',html.replace('</head>','<meta name="robots" content="noindex,follow"></head>'));
 assert.equal(noindex.features.baseEligible,false);
});

test('a single low word-count signal alone does not recommend noindex',()=>{
 const html='<head><title>Short equation helper | Friendly Calculator</title><link rel="canonical" href="https://friendlycalculator.in/calculators/short-equation-helper.html"></head><main><h1>Short equation helper</h1><label>Starting amount<input type="number"></label><p>Formula: result = value × 2.</p></main>';
 const page=auditPage('short-equation-helper.html',html);
 assert.equal(page.features.pageSpecificWords<120,true);
 assert.equal(page.features.hardThin,false);
});
test('two distinct thin-content signals can enter the suggested noindex review queue',()=>{
 const html='<head><title>Generic helper | Friendly Calculator</title><link rel="canonical" href="https://friendlycalculator.in/calculators/generic-helper.html"></head><main><h1>Generic helper</h1><p>This calculator performs the displayed calculation. This calculator performs the displayed calculation.</p></main>';
 const page=auditPage('generic-helper.html',html);
 assert.equal(page.features.hardThin,true);
});

test('counts every repeated paragraph occurrence in per-page repeated-word ratios',()=>{
 const repeated='This shared explanation contains enough words to qualify as a meaningful paragraph and is repeated.';
 const html='<main><h1>Specific calculator</h1><p>'+repeated+'</p><p>'+repeated+'</p><p>This page includes distinct formula details and a useful example for its own calculation.</p><label>Amount<input></label></main>';
 const page=auditPage('specific-calculator.html',html,new Set([repeated.toLowerCase()]));
 assert.equal(page.features.repeatedParagraphWords,repeated.split(/\s+/).length*2);
 assert.ok(page.features.repeatedParagraphRatio>0.35);
 assert.equal(page.features.qualityEligible,false);
});
test('normalizes description frequency keys and lookups identically',()=>{
 assert.equal(normalizeFrequencyValue(' A useful  calculator description '),'a useful calculator description');
 assert.equal(normalizeFrequencyValue('A useful calculator description'),normalizeFrequencyValue('A useful  calculator description'));
});

test('data-content does not shadow a real noindex content attribute',()=>{
 const {hasNoindex}=require('../scripts/adsense-page-quality-audit.cjs');
 assert.equal(hasNoindex('<meta name="robots" data-content="index" content="noindex">'),true);
 assert.equal(hasNoindex('<meta name="robots" data-content="noindex" content="index,follow">'),false);
});
test('paragraph extraction ignores nested template and other non-rendered containers',()=>{
 const {extractParagraphs}=require('../scripts/adsense-page-quality-audit.cjs');
 const visible='This visible paragraph contains enough words to be included in the repeated paragraph audit and should remain counted.';
 const hidden='This hidden template paragraph contains enough words to be included in the repeated paragraph audit but must never be counted.';
 const html='<main><p>'+visible+'</p><template><p>'+hidden+'</p><template><p>'+hidden+'</p></template><p>'+hidden+'</p></template><script><p>'+hidden+'</p></script><style><p>'+hidden+'</p></style><p>'+visible+'</p></main>';
 assert.deepEqual(extractParagraphs(html),[visible.toLowerCase(),visible.toLowerCase()]);
});
test('Markdown report table cells escape pipe characters and line breaks',()=>{
 const {escapeMarkdownTableCell}=require('../scripts/adsense-page-quality-audit.cjs');
 assert.equal(escapeMarkdownTableCell('Quality Calculator | Friendly Calculator'),'Quality Calculator \\| Friendly Calculator');
 assert.equal(escapeMarkdownTableCell('First line\nSecond line'),'First line Second line');
});

test('keeps custom template-prefixed elements while excluding nested template and SVG blocks',()=>{
 const {mainText,extractParagraphs}=require('../scripts/adsense-page-quality-audit.cjs');
 const custom='This custom element paragraph has enough words to remain visible during page quality analysis.';
 const hidden='This nested SVG paragraph has enough words but must be excluded from visible page content analysis.';
 const html='<main><template-preview><p>'+custom+'</p></template-preview><template><p>'+hidden+'</p><template><p>'+hidden+'</p></template></template><svg><svg><text>'+hidden+'</text></svg><text>'+hidden+'</text></svg><p>'+custom+'</p></main>';
 assert.match(mainText(html),new RegExp(custom));
 assert.doesNotMatch(mainText(html),/nested SVG paragraph/);
 assert.deepEqual(extractParagraphs(html),[custom.toLowerCase(),custom.toLowerCase()]);
});

test('visible-markup parsing removes comments before excluded blocks and preserves custom elements',()=>{
 const {mainText}=require('../scripts/adsense-page-quality-audit.cjs');
 const visible='Visible script-card text has enough detail to remain part of the calculator page quality review.';
 const hidden='Hidden non-rendered text should never become part of the visible calculator page quality review.';
 const html='<main><!-- fake <script>'+hidden+'</script> -->'+
  '<script >'+hidden+'</script >'+
  '<style >'+hidden+'</style >'+
  '<noscript >'+hidden+'</noscript >'+
  '<script-card><p>'+visible+'</p></script-card>'+
  '<style-guide><p>'+visible+'</p></style-guide>'+
  '<noscript-note><p>'+visible+'</p></noscript-note>'+
  '</main>';
 assert.equal(mainText(html).includes(visible),true);
 assert.equal(mainText(html).includes(hidden),false);
});
test('nested element removal ignores tag-like text inside quoted attributes',()=>{
 const {mainText}=require('../scripts/adsense-page-quality-audit.cjs');
 const visible='This paragraph remains visible after a complete template block is removed.';
 const hidden='This paragraph is inside a template and must be excluded from visible page text.';
 const html='<main><template data-note="</template>"><p>'+hidden+'</p></template><p>'+visible+'</p></main>';
 assert.equal(mainText(html).includes(visible),true);
 assert.equal(mainText(html).includes(hidden),false);
});
test('Markdown candidate link labels escape brackets and line breaks before table pipes',()=>{
 const {escapeMarkdownLinkText,escapeMarkdownTableCell}=require('../scripts/adsense-page-quality-audit.cjs');
 const label=escapeMarkdownLinkText('A [nested] title\nnext | item');
 assert.equal(label,'A \\[nested\\] title next | item');
 assert.equal(escapeMarkdownTableCell(label),'A \\[nested\\] title next \\| item');
});

test('script comment-like text does not hide the closing script boundary',()=>{
 const {mainText}=require('../scripts/adsense-page-quality-audit.cjs');
 const visible='Visible content after the script should still be counted by the audit.';
 const html='<main><script>const marker = "<!--";</script><p>'+visible+'</p></main>';
 assert.equal(mainText(html).includes(visible),true);
 assert.equal(mainText(html).includes('const marker'),false);
});
test('tag-like text in an ordinary quoted attribute cannot close a nested template',()=>{
 const {mainText}=require('../scripts/adsense-page-quality-audit.cjs');
 const hidden='Hidden words inside the template must not reach visible word extraction.';
 const visible='Visible words after the complete template block must remain available.';
 const html='<main><template><div data-note="</template>">'+hidden+'</div></template><p>'+visible+'</p></main>';
 assert.equal(mainText(html).includes(hidden),false);
 assert.equal(mainText(html).includes(visible),true);
});
test('HTML script elements are not self-closing when an unquoted src ends in slash',()=>{
 const {mainText}=require('../scripts/adsense-page-quality-audit.cjs');
 const hidden='Hidden script payload should be excluded from the page quality word count.';
 const visible='Visible content after the script is retained in the page quality report.';
 const html='<main><script src=/app.js/>'+hidden+'</script><p>'+visible+'</p></main>';
 assert.equal(mainText(html).includes(hidden),false);
 assert.equal(mainText(html).includes(visible),true);
});

test('script comparisons containing less-than do not hide following visible content',()=>{
 const {mainText}=require('../scripts/adsense-page-quality-audit.cjs');
 const visible='Visible content after a script comparison remains part of the audit.';
 const html='<main><script>if (a < b && ready) run();</script><p>'+visible+'</p></main>';
 assert.equal(mainText(html).includes(visible),true);
 assert.equal(mainText(html).includes('if (a < b'),false);
});

test('literal less-than text cannot consume a following script element',()=>{
 const {mainText}=require('../scripts/adsense-page-quality-audit.cjs');
 const visible='Visible text after the script element remains available to the audit.';
 const hidden='hiddenPayload should never be counted as visible page text.';
 const html='<main><p>Compare a < b before running <script> '+hidden+' </script>'+visible+'</p></main>';
 assert.equal(mainText(html).includes(visible),true);
 assert.equal(mainText(html).includes('Compare a < b before running'),true);
 assert.equal(mainText(html).includes('hiddenPayload'),false);
});

test('raw-text closing tags may contain HTML whitespace before the closing angle bracket',()=>{
 const {mainText}=require('../scripts/adsense-page-quality-audit.cjs');
 const hidden='Hidden script text must be excluded when the end tag has whitespace.';
 const visible='Visible paragraph remains after the whitespace-bearing end tag.';
 const html='<main><script> const marker = "</scripts>"; '+hidden+' </script   ><p>'+visible+'</p></main>';
 assert.equal(mainText(html).includes(hidden),false);
 assert.equal(mainText(html).includes('const marker'),false);
 assert.equal(mainText(html).includes(visible),true);
});

test('raw-text closing tags use only HTML whitespace and do not accept a non-breaking space',()=>{
 const {mainText}=require('../scripts/adsense-page-quality-audit.cjs');
 const hidden='Hidden script text must remain excluded after a non-breaking-space lookalike end tag.';
 const visible='Visible paragraph remains after the actual script closing tag.';
 const html='<main><script>const marker = "</script\u00A0>"; '+hidden+' </script><p>'+visible+'</p></main>';
 assert.equal(mainText(html).includes(hidden),false);
 assert.equal(mainText(html).includes('const marker'),false);
 assert.equal(mainText(html).includes(visible),true);
});

test('audits H1 and first-intro uniqueness across locales without comparing translations across languages',()=>{
 const {auditHeadingIntroUniqueness}=require('../scripts/adsense-page-quality-audit.cjs');
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'fc-heading-intro-'));
 try{
  fs.mkdirSync(path.join(root,'calculators'),{recursive:true});
  fs.mkdirSync(path.join(root,'hi','calculators'),{recursive:true});
  const en='<main><h1>Sample Calculator</h1><p>Calculate a sample result using the exact values and units entered for this specific example.</p></main>';
  const hi='<main><h1>नमूना कैलकुलेटर</h1><p>दर्ज किए गए मानों और इकाइयों से इस उदाहरण का परिणाम निकालें।</p></main>';
  fs.writeFileSync(path.join(root,'calculators','one.html'),en);
  fs.writeFileSync(path.join(root,'calculators','two.html'),en);
  fs.writeFileSync(path.join(root,'hi','calculators','one.html'),hi);
  const report=auditHeadingIntroUniqueness(root);
  assert.equal(report.totalCalculatorPages,3);
  assert.equal(report.auditedPages,3);
  assert.equal(report.localeCount,2);
  assert.equal(report.duplicateH1PageCount,2);
  assert.equal(report.duplicateIntroPageCount,2);
  assert.equal(report.locales.find(x=>x.locale==='hi').duplicateH1Pages,0);
 }finally{
  fs.rmSync(root,{recursive:true,force:true});
 }
});
test('extracts the first meaningful paragraph after the single H1',()=>{
 const {extractH1AndIntro}=require('../scripts/adsense-page-quality-audit.cjs');
 const result=extractH1AndIntro('<main><p>SHORT</p><h1>Land Area Calculator</h1><p>Convert a measured plot area between common units with a locally confirmed conversion factor.</p><p>Additional details.</p></main>');
 assert.equal(result.h1,'Land Area Calculator');
 assert.equal(result.intro,'Convert a measured plot area between common units with a locally confirmed conversion factor.');
});

test('finds a hero H1 placed before the main calculator panel',()=>{
 const {extractH1AndIntro}=require('../scripts/adsense-page-quality-audit.cjs');
 const html='<body><header><h1>Age Calculator</h1><p>Calculate completed calendar age from a birth date to any selected reference date, including leap years and different month lengths.</p></header><main><h2>Enter dates</h2></main><script>ignored()</script></body>';
 const result=extractH1AndIntro(html);
 assert.equal(result.h1,'Age Calculator');
 assert.match(result.intro,/completed calendar age/);
});

test('excludes refresh redirects and directory index files from calculator content uniqueness counts',()=>{
 const {auditHeadingIntroUniqueness}=require('../scripts/adsense-page-quality-audit.cjs');
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'fc-route-exclusions-'));
 try{
  fs.mkdirSync(path.join(root,'calculators'),{recursive:true});
  fs.mkdirSync(path.join(root,'hi','calculators'),{recursive:true});
  const page='<main><h1>Sample Calculator</h1><p>Calculate this result using the exact values and units entered for this example.</p></main>';
  fs.writeFileSync(path.join(root,'calculators','one.html'),page);
  fs.writeFileSync(path.join(root,'calculators','redirect.html'),'<meta http-equiv="refresh" content="0;url=/calculators/one.html"><body><p>Moved</p></body>');
  fs.writeFileSync(path.join(root,'calculators','index.html'),'<body><p>Directory index</p></body>');
  fs.writeFileSync(path.join(root,'hi','calculators','one.html'),'<main><h1>नमूना कैलकुलेटर</h1><p>दर्ज मानों से इस उदाहरण का परिणाम निकालें और इकाइयों की जाँच करें।</p></main>');
  const report=auditHeadingIntroUniqueness(root);
  assert.equal(report.totalCalculatorRoutes,4);
  assert.equal(report.totalCalculatorPages,2);
  assert.equal(report.auditedPages,2);
  assert.equal(report.excludedRedirectOrIndexPages,2);
 }finally{
  fs.rmSync(root,{recursive:true,force:true});
 }
});
