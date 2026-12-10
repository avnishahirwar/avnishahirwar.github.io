#!/usr/bin/env node
'use strict';
// Replace generic, negative boilerplate with task-specific, positive scope guidance.
// Exact-string matching keeps the migration narrow and leaves translated copy untouched.
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const SKIP = new Set(['.git', '.github', 'docs', 'node_modules', 'vendor', 'dist', 'build', 'coverage', '.next']);

const COMMON_HOW_TO = 'Review the result and use it as an estimate, not a substitute for professional advice.';
const RULES = [
  {suffix:'/gst-calculator/index.html', pairs:[
    ['Confirm the current rate, HSN/SAC classification and place of supply from official GST notifications before invoicing. This page performs arithmetic only.',
     'Use the current GST rate, HSN/SAC classification and place of supply that apply to your transaction. The calculator applies the rate you select and shows the GST amount and total transparently. Match the inputs with the relevant official notification before invoicing.'],
    ['Results are estimates based on entered values and assumptions. They are not professional advice. Verify important decisions with the relevant provider or a qualified professional.',
     'Your result is calculated from the values and rate you enter. Review the displayed formula and compare the inputs with your invoice records and current official GST rules before finalising a transaction.']
  ]},
  {suffix:'/calculator/methodology.html', pairs:[
    ['Calculator assumptions and limitations','Calculation methods and key inputs'],
    ['We do not claim that outputs are certified, audited, guaranteed or a substitute for a bank, government portal, qualified accountant, financial professional or healthcare professional.',
     'Each calculator presents its method and scope so visitors can compare the result with the relevant bank, government, accounting, financial or healthcare records for their situation.'],
    ['Where a rule or rate changes, the relevant official source should be checked before relying on an estimate. A page should only be marked as reviewed after its assumptions and examples have actually been rechecked.',
     'When a rule or rate changes, the relevant official source and effective date should be shown. Review dates are updated only after the page’s assumptions, inputs and examples have been rechecked.'],
    ['<li><strong>GST:</strong> Performs arithmetic for the rate selected by the visitor. It does not classify goods or services or decide whether CGST/SGST or IGST applies. Check the applicable classification and rate.</li>',
     '<li><strong>GST:</strong> Applies the rate selected by the visitor and shows the resulting GST amount. Choose the correct HSN/SAC classification and place-of-supply treatment for the transaction.</li>'],
    ['<li><strong>Loan EMI:</strong> Uses a standard reducing-balance EMI formula with a monthly rate. Fees, insurance, changing rates, irregular payments and lender-specific rounding are excluded.</li>',
     '<li><strong>Loan EMI:</strong> Uses a standard reducing-balance EMI formula with a monthly rate. Match the inputs to the lender’s rate, fees, insurance, payment timing and rounding method for a closer comparison.</li>'],
    ['<li><strong>Fixed deposit:</strong> Uses the selected periodic-compounding assumption. Actual bank maturity values may differ due to day-count rules, payout choice, premature closure, tax and TDS.</li>',
     '<li><strong>Fixed deposit:</strong> Estimates maturity using the selected periodic-compounding assumption. Bank maturity values also depend on day-count rules, payout choice, premature closure, tax and TDS.</li>'],
    ['<li><strong>EPF/PF:</strong> A simplified projection based on the entered monthly contribution and constant assumed rate. It does not model every statutory wage limit, employer/employee contribution split, withdrawals, contribution timing or annual rate changes.</li>',
     '<li><strong>EPF/PF:</strong> Projects entered monthly contributions at the assumed rate. Use the applicable wage base, employer/employee contribution split, withdrawals, contribution timing and notified annual rates for your situation.</li>'],
    ['<li><strong>SIP:</strong> Illustrates a fixed monthly contribution and constant assumed return, using month-end contribution timing. Mutual fund returns are market-linked, variable and not guaranteed; fees and taxes are excluded.</li>',
     '<li><strong>SIP:</strong> Illustrates fixed monthly contributions at a constant assumed return using month-end contribution timing. Market returns vary over time; fees and taxes depend on the fund and investor.</li>'],
    ['<li><strong>Savings interest:</strong> Uses a simple daily-balance estimate on a 365-day basis. Banks may use different balance, crediting and rounding practices.</li>',
     '<li><strong>Savings interest:</strong> Uses a simple daily-balance estimate on a 365-day basis. Actual account interest follows the bank’s balance, crediting and rounding rules.</li>'],
    ['<li><strong>Income tax and salary TDS:</strong> Simplified estimates using the assumptions configured in the tool. They may omit special-rate income, rebates, reliefs, exemptions, deductions, surcharge edge cases, tax regime eligibility and other individual circumstances. Confirm the relevant financial/assessment year and current law.</li>',
     '<li><strong>Income tax and salary TDS:</strong> Uses the configured rules and inputs for the selected year. Special-rate income, rebates, reliefs, exemptions, deductions, surcharge cases and eligibility can require additional inputs; select the applicable financial/assessment year.</li>'],
    ['<li><strong>Salary:</strong> Divides the entered monthly amount by the entered working days and hours. It is not a statutory payroll, overtime, leave or payslip calculation.</li>',
     '<li><strong>Salary:</strong> Converts the entered monthly amount using the working days and hours you provide. Include the overtime, leave, bonus and payslip components that apply when comparing total compensation.</li>'],
    ['<li><strong>BMI:</strong> A screening calculation, not a diagnosis. Adult categories are not applied to people under 18; children and teenagers require age- and sex-specific professional interpretation.</li>',
     '<li><strong>BMI:</strong> Calculates the ratio of weight to height. Age, body composition and health context affect interpretation; children and teenagers use age- and sex-specific reference ranges.</li>'],
    ['<li><strong>Electricity bill:</strong> Uses the per-unit and fixed charges entered by the visitor. It does not fetch a live tariff or model every state/discom slab, duty, subsidy or surcharge.</li>',
     '<li><strong>Electricity bill:</strong> Uses the per-unit and fixed charges you enter. Select the tariff, slab, duty, subsidy and surcharge that apply to your DISCOM and billing period.</li>'],
    ['<li><strong>Discount and profit/loss:</strong> Basic arithmetic only; shipping, tax, overheads, platform fees and other business costs are not automatically included.</li>',
     '<li><strong>Discount and profit/loss:</strong> Calculates the values you enter. Add shipping, tax, overheads, platform fees and other operating costs to review the full business margin.</li>'],
    ['<h2>Important disclaimer</h2><p>All results are estimates for general information. They are not tax, legal, accounting, lending, investment, medical or other professional advice. Mutual fund and SIP projections are not guaranteed returns. Verify important decisions with the relevant official source or a qualified professional.</p>',
     '<h2>Using calculations with confidence</h2><p>Each result follows the inputs and method shown on its calculator page. For tax, legal, accounting, lending, investment or medical workflows, match the selected year, jurisdiction, source records and professional requirements before acting. SIP and mutual-fund projections use assumptions, and market returns vary.</p>'],
    ['We do not invent qualified reviewers, professional endorsements, user counts, test results or review dates. Any future independent review will be identified only after it has genuinely taken place.',
     'Our editorial policy identifies reviewers, source references, test results and review dates only when those checks are documented.']
  ]},
  {suffix:'/calculators/salary-calculator.html', pairs:[
    ['Convert monthly salary into annual, daily and hourly pay. Enter working days and hours for a gross-pay estimate; tax and payroll deductions are not included.',
     'Convert monthly gross salary into annual, daily and hourly pay using your workdays and paid hours. See the formula, examples and assumptions.'],
    ['The formulas, examples, gross-pay scope and calculator inputs were checked. This is a general salary-rate conversion, not a tax or statutory payroll calculation.',
     'The formulas, examples and gross-pay inputs were reviewed. This tool converts the monthly gross amount you enter into annual, daily and hourly rates using your selected work schedule.'],
    ['The calculator uses the work schedule you enter. It does not fetch an employer calendar or infer holidays.',
     'Choose the paid workdays and hours that match your schedule; reflect holidays, leave and overtime in the inputs you use.'],
    ['Convert a monthly salary figure into indicative daily and hourly rates. This is a simple rate conversion, not a statutory payroll or take-home salary calculator.',
     'This salary calculator converts a monthly gross salary into annual, daily and hourly rates. Use your work schedule to compare pay rates; include applicable payroll and tax components when estimating take-home pay.'],
    ['The hourly value is a rate estimate, not a legal wage determination. Different paid hours, holidays, leave, overtime arrangements and contract terms change the appropriate denominator.',
     'The hourly rate reflects the paid hours you enter. Holidays, leave, overtime arrangements and contract terms can change the appropriate denominator, so use the schedule that applies to your role.'],
    ['Example and limitations','Example and key inputs'],
    ['A fixed gross monthly salary of ₹30,000 annualises to ₹3,60,000 if paid equally for twelve months. To estimate hourly pay, divide the monthly amount by the paid hours assumed for that month. This calculator does not interpret employment contracts or determine minimum-wage compliance; verify the schedule and payroll details with the employer.',
     'A fixed gross monthly salary of ₹30,000 annualises to ₹3,60,000 if paid equally for twelve months. The hourly rate is derived from the paid hours in the work schedule you enter. Use the employment agreement, overtime terms and applicable minimum-wage schedule when reviewing the result.'],
    ['This calculator shows gross-pay conversions before deductions. It does not subtract income tax, PF, TDS, professional tax, insurance or other payroll components. It does not reconcile those components or calculate overtime, bonuses, paid leave, reimbursements or statutory take-home pay. Use the working-day and paid-hour convention relevant to the employment agreement.',
     'This calculator focuses on gross-pay conversions. To estimate take-home pay, account for income tax, PF, TDS, professional tax, insurance and other payroll components that apply. Include overtime, bonuses, paid leave and reimbursements when reviewing total compensation.'],
    ['Results are estimates based on entered values and assumptions. They are not professional advice. Verify important decisions with the relevant provider or a qualified professional.',
     'Your result follows the formula and work schedule you enter. Review the inputs against your employer’s payroll details before using the hourly or daily rate for a decision.'],
    ['It provides an estimate based on the values and assumptions entered. Verify important decisions with the relevant provider or a qualified professional.',
     'The calculation follows the formula shown on this page and uses your working days and paid hours. The result changes when those inputs change.'],
    ['Does this replace professional advice?','How should I use this salary estimate?'],
    ['No. It is an informational tool and does not replace tax, legal, accounting, lending, investment or medical advice.',
     'Use the displayed formula and your actual work schedule to compare gross-pay rates. For take-home salary, include the applicable income-tax and payroll components.'],
    ['It does not calculate statutory take-home salary or tax.',
     'It focuses on gross-pay rate conversion; include the applicable tax and payroll components when estimating take-home salary.']
  ]},
  {suffix:'/calculators/ratio-calculator.html', pairs:[
    ['<h2>Important limitations</h2><p>This calculator provides a general mathematical estimate. It does not verify documents, contractual terms, tax treatment, fees or external market data. Results are not financial advice or a guaranteed outcome.</p>',
     '<h2>How to interpret this ratio</h2><p>This calculator simplifies the quantities you enter using the ratio method shown above. For contracts, accounting, tax or investment comparisons, include the terms, fees and source records that apply to your situation.</p>']
  ]},
  {suffix:'/calculators/roi-calculator.html', pairs:[
    ['<h2>Important limitations</h2><p>This calculator provides a general mathematical estimate. It does not verify documents, contractual terms, tax treatment, fees or external market data. Results are not financial advice or a guaranteed outcome.</p>',
     '<h2>How to interpret ROI</h2><p>This calculator computes ROI from the values you enter. Include taxes, fees, cash-flow timing, financing and other operating costs when comparing investment or campaign outcomes.</p>']
  ]},
  {suffix:'/calculators/average-calculator.html', pairs:[
    ['<h2>Important limitations</h2><p>This calculator provides a general mathematical estimate. It does not verify documents, contractual terms, tax treatment, fees or external market data. Results are not financial advice or a guaranteed outcome.</p>',
     '<h2>How to interpret an average</h2><p>This calculator returns the arithmetic mean of the values you enter. Compare the median and range as well when your data contains outliers or is strongly skewed.</p>']
  ]},
  {suffix:'/calculators/square-root-calculator.html', pairs:[
    ['<h2>Important limitations</h2><p>This calculator provides a general mathematical estimate. It does not verify documents, contractual terms, tax treatment, fees or external market data. Results are not financial advice or a guaranteed outcome.</p>',
     '<h2>How to interpret the result</h2><p>This calculator returns the principal square root for non-negative real inputs and rounds the result to the precision shown.</p>']
  ]},
  {suffix:'/calculators/simple-interest-calculator.html', pairs:[
    ['<h2>Important limitations</h2><p>This calculator provides a general mathematical estimate. It does not verify documents, contractual terms, tax treatment, fees or external market data. Results are not financial advice or a guaranteed outcome.</p>',
     '<h2>How to interpret simple interest</h2><p>This calculator applies simple interest to the principal, annual rate and time period you enter. Compare the result with the product’s compounding, fees, tax and payment schedule.</p>'],
    ['No. It is an estimate based on your inputs; lender and deposit terms may differ.',
     'The result follows your inputs and the simple-interest formula; compare it with the lender or deposit product’s rate, time basis and fees.']
  ]},
  {suffix:'/calculators/rd-calculator.html', pairs:[
    ['<h3>Important limitations</h3><p>Confirm the bank’s maturity schedule, nomination, TDS and premature-closure rules before making a deposit decision.</p>',
     '<h3>Key product details</h3><p>Match the monthly instalment, rate, compounding, deposit dates, TDS and premature-closure terms to the recurring deposit product you are comparing.</p>'],
    ['Results are estimates based on the inputs and stated assumptions. Verify current rates and product conditions with the relevant financial institution. This tool is educational and is not financial advice.',
     'The result follows the contribution, rate and compounding assumptions you enter. Compare it with the bank’s maturity schedule, deposit dates, TDS and premature-closure terms.'],
    ['It is not a bank maturity quotation or a promise of interest.',
     'Use the displayed maturity estimate to compare contribution amounts and tenures with the schedule offered by your bank.']
  ]},
  {suffix:'/calculators/compound-interest-calculator.html', pairs:[
    ['<h3>Important limitations</h3><p>Use the rate and frequency stated by the product provider. An assumed return is not a promise, and actual investment performance can be lower or negative.</p>',
     '<h3>Key inputs for a useful comparison</h3><p>Use the rate and compounding frequency stated by the product provider. Compare multiple return scenarios because actual investment performance changes over time.</p>'],
    ['Results are estimates, not financial advice or a promise of returns. Verify product terms, rates, fees and tax treatment with the relevant institution.',
     'The result follows the principal, rate, compounding frequency and time period you enter. Use the product’s stated rate, fees and tax treatment when comparing options.']
  ]},
  {suffix:'/calculators/roas-calculator.html', pairs:[
    ['<h2>Important limitations</h2><p>This calculator provides a general mathematical estimate based on user-entered values. It does not connect to financial, advertising, accounting or payment accounts, verify source data, determine tax treatment or replace professional advice. Check the applicable contracts, accounting policy and official guidance before relying on results.</p>',
     '<h2>How to interpret ROAS</h2><p>This calculator uses the revenue and advertising spend values you enter. For a complete performance view, reconcile attributed revenue with analytics and accounting records and include cost of goods, refunds, fees, taxes and other operating costs.</p>']
  ]},
  {suffix:'/calculators/grade-calculator.html', pairs:[[COMMON_HOW_TO,'Compare the result with the grading scale and policies used by your school, college or university.']]},
  {suffix:'/calculators/subnet-calculator.html', pairs:[[COMMON_HOW_TO,'Use the resulting network and host ranges with the address plan, routing rules and security policy defined for your network.']]},
  {suffix:'/calculators/pregnancy-calculator.html', pairs:[
    [COMMON_HOW_TO,'Use the date estimate alongside the cycle length and scan dates recorded by your healthcare team.'],
    ['No. It is a date estimate only. A qualified healthcare professional can confirm pregnancy dating and care needs.',
     'This tool estimates dates from the inputs you enter. Your healthcare team can confirm dating using your medical history and scan results.']
  ]},
  {suffix:'/calculators/concrete-calculator.html', pairs:[
    [COMMON_HOW_TO,'Use the volume estimate with the specified mix design, site conditions and structural requirements for your project.'],
    ['No. This is a rough quantity estimator only. Structural concrete requires a specified mix design and engineering review.',
     'This calculator estimates concrete quantity from the dimensions you enter. Structural concrete specifications and mix design should follow the project’s engineering requirements.']
  ]},
  {suffix:'/calculators/random-number-generator.html', pairs:[[COMMON_HOW_TO,'Use this generator for casual random selections; use a cryptographically secure generator for security-sensitive applications.']]},
  {suffix:'/calculators/interest-rate-calculator.html', pairs:[[COMMON_HOW_TO,'Compare the result with the rate, fees and payment schedule provided by the lender or financial institution.']]},
  {suffix:'/calculators/currency-converter-calculator.html', pairs:[
    ['Sources: ECB reference rates via api.frankfurter.dev (updated on working days) and <a href="https://www.exchangerate-api.com" rel="noopener noreferrer">Rates By Exchange Rate API</a> for currencies the ECB does not publish. These are reference rates, not rates you can trade at; banks and card networks add a margin. Not financial advice.',
     'Sources: ECB reference rates via api.frankfurter.dev (updated on working days) and <a href="https://www.exchangerate-api.com" rel="noopener noreferrer">Rates By Exchange Rate API</a> for currencies the ECB does not publish. These are reference rates, not transaction quotes; banks and card networks may apply their own margins and fees. Compare the final rate and charges shown by your provider before completing a transfer or purchase.']
  ]},
  {suffix:'/embed/index.html', pairs:[
    ['Calculator outputs are estimates based on the values and assumptions entered. They are educational tools, not a substitute for professional tax, legal, lending or investment advice. Explain relevant rates, dates and assumptions in your own content.',
     'Each embed uses the method and assumptions from its source calculator. Add the relevant rates, dates and jurisdiction to the page where you place it.']
  ]},
  {suffix:'/calculator/portal.html', pairs:[
    ['Results from these tools are estimates and are not professional advice.',
     'Each tool displays the inputs and method used; review the assumptions on the relevant calculator page.']
  ]},
  {suffix:'/index.html', exactRoot:true, pairs:[
    ['Does Friendly Calculator provide tax, legal or financial advice?','How should I use Friendly Calculator for tax, legal or financial calculations?'],
    ['No. Friendly Calculator provides calculation tools and general information, not professional advice. Verify tax rules and important decisions with the relevant official source or a qualified professional.',
     'Friendly Calculator helps you calculate and review the method. For tax, legal or financial workflows, use the current official rules, source records and requirements for the jurisdiction and decision.']
  ]}
];

function applyPositiveCopy(filePath, html) {
  const rel = (path.isAbsolute(filePath) ? path.relative(ROOT, filePath) : filePath).replace(/\\/g, '/');
  let next = html;
  for (const rule of RULES) {
    if (rule.exactRoot ? rel !== 'index.html' : !('/' + rel).endsWith(rule.suffix)) continue;
    for (const [before, after] of rule.pairs) next = next.split(before).join(after);
  }
  if (next.includes('data-fc-trust="1"')) {
    next = next.replace(/Maintained by the Friendly Calculator editorial team under founder Avnish Ahirwar\./g,
      'Maintained by Friendly Calculator. Founded by Avnish Ahirwar.');
    next = next.replace(/Page last changed:/g, 'Last updated:');
    next = next.replace(/Results are estimates for planning and learning, not professional advice\./g,
      'Each result follows the inputs and method shown on this page. Review the assumptions and source references that apply to your calculation.');
  }
  return next;
}
function walk(dir, out) {
  for (const item of fs.readdirSync(dir, {withFileTypes:true})) {
    if (item.isDirectory()) {
      if (!SKIP.has(item.name)) walk(path.join(dir, item.name), out);
    } else if (item.isFile() && item.name.endsWith('.html')) out.push(path.join(dir, item.name));
  }
  return out;
}
function main() {
  const files = walk(ROOT, []);
  let changed = 0, replacements = 0;
  for (const file of files) {
    const before = fs.readFileSync(file, 'utf8');
    const after = applyPositiveCopy(file, before);
    if (after !== before) {
      fs.writeFileSync(file, after);
      changed++;
    }
  }
  console.log('Refreshed positive scope and trust copy on ' + changed + ' HTML pages.');
}
if (require.main === module) main();
module.exports = {applyPositiveCopy, RULES, COMMON_HOW_TO};
