'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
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

test('dipole moment page provides page-specific formula, worked examples, source links and readable field labels',()=>{
 const html=fs.readFileSync(path.join(__dirname,'..','calculators','dipole-moment-calculator.html'),'utf8');
 assert.match(html,/p = q × d/);
 assert.match(html,/Worked example: one charge pair/);
 assert.match(html,/Worked example: two point charges on the x-axis/);
 assert.match(html,/physics\.illinois\.edu/);
 assert.match(html,/physics\.ox\.ac\.uk/);
 assert.match(html,/Charge separation distance d \(m\)/);
 assert.match(html,/Dipole moment x-component pₓ/);
 assert.doesNotMatch(html,/This calculator evaluates the displayed equation variants locally/);
 assert.doesNotMatch(html,/name="robots" content="noindex/);
});

test('real GDP page explains the deflator ratio convention and worked example',()=>{
 const html=fs.readFileSync(path.join(__dirname,'..','calculators','real-gdp-calculator.html'),'utf8');
 assert.match(html,/Real GDP = Nominal GDP/);
 assert.match(html,/deflator ratio \(e\.g\. 1\.20\)/);
 assert.match(html,/₹240 ÷ 1\.20 = <strong>₹200 lakh crore/);
 assert.match(html,/openstax\.org\/books\/principles-macroeconomics-2e/);
 assert.doesNotMatch(html,/This calculator evaluates the displayed equation variants locally/);
});
test('ideal-gas temperature page states Kelvin equation, Celsius output and unit requirements',()=>{
 const html=fs.readFileSync(path.join(__dirname,'..','calculators','ideal-gas-temperature-calculator.html'),'utf8');
 assert.match(html,/PV = nRT/);
 assert.match(html,/T\(°C\) = P × V ÷ \(n × R\) − 273\.15/);
 assert.match(html,/absolute pressure, not gauge pressure/);
 assert.match(html,/Temperature \(°C\)/);
 assert.match(html,/openstax\.org\/books\/chemistry\/pages\/9-2/);
 assert.doesNotMatch(html,/This calculator evaluates the displayed equation variants locally/);
});
test('internal-resistance page explains discharge model and checks worked example',()=>{
 const html=fs.readFileSync(path.join(__dirname,'..','calculators','internal-resistance-calculator.html'),'utf8');
 assert.match(html,/V = E − I r/);
 assert.match(html,/r = \(E − V\)\/I = E\/I − R/);
 assert.match(html,/0\.40 Ω/);
 assert.match(html,/openstax\.org\/books\/college-physics\/pages\/21-2/);
 assert.doesNotMatch(html,/This calculator evaluates the displayed equation variants locally/);
});
