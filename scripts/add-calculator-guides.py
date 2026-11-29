#!/usr/bin/env python3
"""Adds hand-written guide sections (method, worked example with computed numbers,
mistakes, background, FAQs + FAQPage JSON-LD) to the weaker high-value calculators.
Idempotent: re-running replaces the section. Usage: python3 scripts/add-calculator-guides.py"""
import html, json, math, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
inr = lambda x: '₹' + format(int(round(x)), ',')

def inr_ind(x):
    s = str(int(round(x)))
    if len(s) <= 3: return '₹' + s
    head, tail = s[:-3], s[-3:]
    parts = []
    while len(head) > 2:
        parts.insert(0, head[-2:]); head = head[:-2]
    if head: parts.insert(0, head)
    return '₹' + ','.join(parts + [tail])

pages = {}

# ---------- Lumpsum ----------
P, r, n = 100000, 12, 10
fv = P * (1 + r / 100) ** n
pages['lumpsum-calculator'] = dict(
 title='Lumpsum Calculator',
 sections=[
 ('How a lumpsum investment grows', [
  f'A lumpsum is a single deposit made today and left alone. There are no monthly instalments, so the whole result comes from one thing: compounding. Each year the interest or return is added to the balance, and the next year’s return is earned on that larger balance. The formula this calculator uses is <code>Future value = P × (1 + r)<sup>n</sup></code>, where P is the amount invested, r is the expected annual return as a decimal and n is the number of years.',
  f'Take {inr_ind(P)} invested at an assumed {r}% a year for {n} years. The multiplier is 1.12<sup>{n}</sup> = {1.12**n:.4f}, so the maturity value is {inr_ind(fv)} and the gain is {inr_ind(fv-P)}. More than half of that gain arrives in the last four years, which is why starting early matters far more than choosing a slightly higher rate.']),
 ('A quick mental check: the rule of 72', [
  f'Divide 72 by the annual return to estimate how many years it takes money to double. At 12% that is about 6 years, and the exact figure is {math.log(2)/math.log(1.12):.1f} years. At 6% it is about 12 years. If the calculator shows a result that contradicts this rule by a wide margin, re-check that you entered the rate as a yearly percentage and the period in years.']),
 ('Lumpsum versus SIP', [
  'A lumpsum puts the full amount to work from day one, which gives it the highest ending value when markets rise steadily. A SIP spreads the same money over months, which lowers the risk of investing everything just before a fall. If you already hold the money, the real choice is between investing it at once and staggering it over 6 to 12 months; if you earn a salary, a SIP is the natural fit. Use the SIP calculator on this site to compare both on your numbers.']),
 ('Common mistakes', [
  'Treating an assumed return as a promise: equity funds do not earn a fixed rate and a fixed deposit does, so the same formula means different things for each.',
  'Ignoring tax and inflation: a 12% nominal return with 6% inflation is roughly a 5.7% real return, because (1.12 ÷ 1.06) − 1 ≈ 5.7%.',
  'Mixing up months and years: entering 120 in the years box gives an absurd answer.']),
 ],
 faqs=[
  ('What is the formula for a lumpsum calculation?', 'Future value = P × (1 + r)^n, where P is the principal, r the annual rate as a decimal and n the number of years. For compounding more often than yearly, use r/m and n × m.'),
  ('Is the result guaranteed?', 'No. It is a projection from the rate you type. Fixed deposits and small-savings schemes have declared rates; market-linked investments do not.'),
  (f'How much will {inr_ind(P)} become in {n} years at {r}%?', f'About {inr_ind(fv)}, a gain of {inr_ind(fv-P)}.'),
  ('Does this include tax?', 'No. Taxes on gains depend on the instrument and your holding period, so subtract them separately.'),
 ])

# ---------- CAGR ----------
s0, s1, yrs = 100000, 250000, 5
cagr = ((s1 / s0) ** (1 / yrs) - 1) * 100
pages['cagr-calculator'] = dict(
 title='CAGR Calculator',
 sections=[
 ('What CAGR tells you', [
  'Compound annual growth rate is the single yearly rate that would take a starting value to an ending value over a given number of years if growth were perfectly smooth. Real investments never grow smoothly, so CAGR is a summary, not a record of what happened in any single year. Its strength is that it lets you compare two investments held for different lengths of time on the same scale.',
  'The formula is <code>CAGR = (Ending value ÷ Starting value)<sup>1/n</sup> − 1</code>. The same expression works for revenue, a user base, a population or a portfolio.']),
 ('Worked example', [
  f'An investment grows from {inr_ind(s0)} to {inr_ind(s1)} in {yrs} years. The ratio is {s1/s0:.1f}, and raising it to the power 1/{yrs} gives {(s1/s0)**(1/yrs):.4f}. Subtracting 1 leaves a CAGR of {cagr:.2f}% a year. Check it by compounding forward: {inr_ind(s0)} × 1.2011<sup>5</sup> ≈ {inr_ind(s0*(1+cagr/100)**5)}.',
  f'Notice that the absolute return is 150%, but dividing 150% by {yrs} would suggest 30% a year, which is wrong. Simple division ignores compounding and overstates the yearly rate.']),
 ('CAGR versus XIRR and absolute return', [
  'Use CAGR when there is exactly one amount in and one amount out. If you invested in instalments, as with a SIP, the money was not invested for the same number of years, so CAGR misleads and XIRR is the right measure. Absolute return is just (end − start) ÷ start and says nothing about time.']),
 ('Limits to remember', [
  'Two investments can share a CAGR yet have very different paths; one may have fallen 40% on the way.',
  'The start and end dates change the answer, so a CAGR quoted over a market peak or trough can be flattering or harsh.',
  'A negative CAGR is valid: if the value falls from 100 to 80 in 2 years the CAGR is about −10.6%.']),
 ],
 faqs=[
  ('How do I calculate CAGR manually?', 'Divide the ending value by the starting value, raise the result to the power 1/years, then subtract 1 and multiply by 100.'),
  ('Can CAGR be negative?', 'Yes. If the ending value is lower than the starting value, the CAGR is negative.'),
  ('Is CAGR the same as average annual return?', 'No. The arithmetic average of yearly returns is higher than CAGR whenever returns vary, because of volatility drag.'),
  ('Can I use months?', 'Yes. Enter the period as a fraction of a year, for example 18 months is 1.5.'),
 ])

# ---------- Salary hike ----------
old, new = 600000, 690000
hike = (new - old) / old * 100
real = ((1 + hike / 100) / 1.06 - 1) * 100
pages['salary-hike-calculator'] = dict(
 title='Salary Hike Calculator',
 sections=[
 ('Working out a hike properly', [
  'A salary hike is the percentage change between your old and new pay. The formula is <code>Hike % = (New − Old) ÷ Old × 100</code>, and the reverse, when an employer offers a percentage, is <code>New = Old × (1 + Hike ÷ 100)</code>. Always compare like with like: either the annual CTC on both sides, or the monthly in-hand pay on both sides.',
  f'Example: moving from {inr_ind(old)} to {inr_ind(new)} a year is a hike of {inr_ind(new-old)}, which is {hike:.1f}% of the old figure. Monthly, that is {inr_ind(old/12)} rising to {inr_ind(new/12)} in CTC terms.']),
 ('Adjust for inflation to see the real raise', [
  f'If prices rise 6% in the same year, a 15% hike is not a 15% improvement in what you can buy. The real hike is (1.15 ÷ 1.06) − 1 = {real:.2f}%. A hike lower than inflation is a pay cut in real terms even though the number on the payslip goes up.']),
 ('Why in-hand pay rises by less than CTC', [
  'CTC includes items that are not paid monthly, such as employer provident fund contribution, gratuity, insurance and any variable pay. When CTC rises, the tax slab effect and statutory deductions mean take-home usually rises by a smaller percentage. For a clean comparison, ask for the new salary structure and compare the fixed monthly credit.']),
 ('Using the number in a negotiation', [
  'Switching employers commonly involves asking for a larger percentage than an internal appraisal. Work out the figure that keeps your real pay growing, add the value of benefits that are changing, and keep the final CTC figure in writing before you resign.']),
 ],
 faqs=[
  ('How do I calculate salary hike percentage?', '(New salary − old salary) ÷ old salary × 100.'),
  (f'What is the hike from {inr_ind(old)} to {inr_ind(new)}?', f'{hike:.1f}%.'),
  ('Should I compare CTC or in-hand salary?', 'Compare the same measure on both sides. If you can, compare both, since the gap between them changes with the structure.'),
  ('What is a good hike?', 'One that beats inflation and reflects your market value; there is no universal figure, so check the role’s market pay.'),
 ])

# ---------- SWP ----------
Pc, ann, W = 1000000, 8, 10000
i = ann / 100 / 12
months = -math.log(1 - Pc * i / W) / math.log(1 + i)
bal5 = Pc * (1 + i) ** 60 - W * (((1 + i) ** 60 - 1) / i)
pages['swp-calculator'] = dict(
 title='SWP Calculator',
 sections=[
 ('What a systematic withdrawal plan does', [
  'A systematic withdrawal plan takes a fixed amount out of an investment at regular intervals, usually every month, while the rest stays invested and keeps earning. It is the mirror image of a SIP and is commonly used to create a steady income from a corpus, for example in retirement.',
  'With monthly rate i = annual rate ÷ 12, the balance after n withdrawals of W is <code>Balance = P(1 + i)<sup>n</sup> − W × [(1 + i)<sup>n</sup> − 1] ÷ i</code>. The number of months the money lasts is <code>n = −ln(1 − P·i ÷ W) ÷ ln(1 + i)</code>, which only exists when W is larger than the monthly return P·i.']),
 ('Worked example', [
  f'Start with {inr_ind(Pc)} earning an assumed {ann}% a year, and withdraw {inr_ind(W)} every month. The monthly return is {inr_ind(Pc*i)}, so the withdrawal is larger than the growth and the corpus slowly shrinks. After 5 years the balance is {inr_ind(bal5)}, and the money lasts about {months:.0f} months, or {months/12:.1f} years.',
  f'If the withdrawal is cut to {inr_ind(Pc*i)} or less, the corpus never falls: it only pays out the return. That figure, the sustainable withdrawal, is the key number for anyone planning retirement income.']),
 ('Choosing a withdrawal rate', [
  'A rate that looks small, 4% to 6% of the starting corpus a year, tends to last longer; rates near or above the expected return drain the corpus. Costs, tax on the gains portion of each withdrawal and rising expenses all shorten the life of the money, so test the calculator at a lower return than you hope for.']),
 ('Things people overlook', [
  'Each withdrawal sells units, and the gain portion is taxable according to the fund type and holding period.',
  'Expenses rise with inflation, so a fixed withdrawal loses buying power; some plans step the amount up each year.',
  'Poor returns in the first few years hurt far more than the same returns later, because withdrawals shrink the base that has to recover.']),
 ],
 faqs=[
  ('What does SWP stand for?', 'Systematic Withdrawal Plan: a fixed sum withdrawn from an investment at set intervals.'),
  ('How long will my corpus last?', f'It depends on the return and the withdrawal. For {inr_ind(Pc)} at {ann}% with {inr_ind(W)} a month, about {months/12:.1f} years.'),
  ('Is SWP income guaranteed?', 'No. The return is an assumption; if actual returns are lower the corpus will run down sooner.'),
  ('SWP or fixed deposit interest payout?', 'A deposit pays a declared interest and leaves the principal intact; an SWP can pay more but depends on market returns and may reduce the principal.'),
 ])

# ---------- Home loan eligibility ----------
inc, emi_ex, foir, rate, tenure = 80000, 10000, 0.5, 8.5, 20
afford = inc * foir - emi_ex
mi = rate / 1200; nn = tenure * 12
factor = ((1 + mi) ** nn - 1) / (mi * (1 + mi) ** nn)
loan = afford * factor
pages['home-loan-eligibility-calculator'] = dict(
 title='Home Loan Eligibility Calculator',
 sections=[
 ('How lenders decide the loan amount', [
  'Banks mostly look at how much of your monthly income can safely go to repayments. This share, often called the fixed obligation to income ratio, is commonly set in the range of 40% to 55% of net monthly income, with the exact figure varying by lender and income level. Your existing EMIs count towards it, so each credit card or car loan EMI reduces what is left for the home loan.',
  'The calculation has two steps. First, <code>Affordable EMI = Net monthly income × FOIR − existing EMIs</code>. Second, convert that EMI into a loan with <code>Loan = EMI × [(1 + i)<sup>n</sup> − 1] ÷ [i × (1 + i)<sup>n</sup>]</code>, where i is the monthly interest rate and n is the number of monthly instalments.']),
 ('Worked example', [
  f'Net monthly income {inr_ind(inc)}, existing EMIs {inr_ind(emi_ex)}, FOIR 50%, interest {rate}% and tenure {tenure} years. The affordable EMI is {inr_ind(inc)} × 0.5 − {inr_ind(emi_ex)} = {inr_ind(afford)}. With i = {mi:.5f} and n = {nn}, the factor is {factor:.2f}, so the eligible loan is about {inr_ind(loan)}.',
  f'Raising the tenure to 25 years lifts the factor, and with it the eligible amount, but the interest you pay over the loan rises sharply. A lower rate has a similar effect: a one point drop in rate can add several lakh rupees of eligibility without extending the term.']),
 ('Other factors that change the answer', [
  'Credit score: many lenders prefer a score of around 750 or above for their best rates; a lower score can reduce the amount or raise the rate.',
  'Loan-to-value limits: RBI rules cap the loan at 90% of property value up to ₹30 lakh, 80% between ₹30 lakh and ₹75 lakh, and 75% above ₹75 lakh, so you must fund the rest as a down payment.',
  'Age and job type: salaried and self-employed applicants are assessed differently, and the tenure usually cannot run past retirement age.',
  'Co-applicants: adding an earning spouse adds income and usually raises eligibility.']),
 ('How to improve your eligibility', [
  'Close small loans and clear card balances before applying; reduce existing EMIs; add a co-applicant; choose a longer tenure and plan prepayments; and check your credit report for errors. Remember that eligibility is the most a bank may lend, not what you should borrow: a comfortable EMI is one that leaves room for savings and emergencies.']),
 ],
 faqs=[
  ('How is home loan eligibility calculated?', 'Lenders take a share of your net monthly income, subtract existing EMIs to get an affordable EMI, and convert it into a loan amount for the chosen rate and tenure.'),
  ('What is FOIR?', 'Fixed obligation to income ratio: the percentage of monthly income committed to fixed repayments.'),
  ('Does a co-applicant increase eligibility?', 'Usually yes, because the combined income is considered.'),
  ('Is the result an approval?', 'No. It is an estimate. The lender’s own policy, credit report and property valuation decide the sanction.'),
 ])

# ---------- Gratuity ----------
sal, yrs_g = 50000, 12
grat = sal * 15 * yrs_g / 26
pages['gratuity-calculator'] = dict(
 title='Gratuity Calculator',
 sections=[
 ('The gratuity formula', [
  'For employees covered by the Payment of Gratuity Act, 1972, gratuity is a lump sum paid by the employer in recognition of long service. The usual formula is <code>Gratuity = Last drawn monthly salary × 15 ÷ 26 × Years of service</code>. Last drawn salary here means basic pay plus dearness allowance; other allowances are generally left out. The factor 15 ÷ 26 reflects 15 days’ pay for each completed year, with a month counted as 26 working days.',
  f'Example: basic plus DA of {inr_ind(sal)} and {yrs_g} years of service gives {inr_ind(sal)} × 15 ÷ 26 × {yrs_g} = {inr_ind(grat)}.']),
 ('Who is eligible', [
  'Normally an employee must complete five years of continuous service with the organisation. The five-year condition does not apply when service ends because of death or disability. A period of service of more than six months in the last year is generally rounded up to a full year, so 10 years and 7 months counts as 11 years, while 10 years and 5 months stays at 10.',
  'The Act applies to establishments with ten or more employees, though many employers outside its scope also pay gratuity under their own policy.']),
 ('Tax treatment and the cap', [
  'The Act sets a ceiling on the amount payable, and the tax exemption for government and private employees is likewise limited; both limits have been revised over time, so check the current figures before relying on them. Gratuity above the exempt amount is added to income and taxed at your slab.',
  'Employers not covered by the Act use a slightly different formula, based on half a month’s salary for each completed year, with salary taken as an average of the last ten months.']),
 ('Practical tips', [
  'Check that your payslip shows a proper basic and DA split, because a low basic keeps gratuity small.',
  'Keep service records: continuous service can include approved leave and certain breaks, and disputes are easier to settle with documents.',
  'Apply in writing; the Act sets a time limit for the employer to pay and attaches interest for delay.']),
 ],
 faqs=[
  ('What is the gratuity formula?', 'Last drawn salary (basic + DA) × 15 ÷ 26 × completed years of service.'),
  ('Is gratuity payable before five years?', 'Generally no, except on death or disability.'),
  ('What counts as salary for gratuity?', 'Basic pay and dearness allowance. Other allowances are usually excluded.'),
  ('Is gratuity taxable?', 'Part of it may be exempt up to a legal limit; the excess is taxed as salary income.'),
 ])

# ---------- Simple interest ----------
Ps, Rs, Ts = 50000, 8, 3
si = Ps * Rs * Ts / 100
ci = Ps * (1 + Rs / 100) ** Ts - Ps
pages['simple-interest-calculator'] = dict(
 title='Simple Interest Calculator',
 sections=[
 ('What simple interest means', [
  'Simple interest is charged only on the original sum, never on interest already earned. The formula is <code>SI = P × R × T ÷ 100</code>, and the total repayable is <code>A = P + SI</code>, where R is the yearly rate in percent and T is time in years. Because the interest stays the same every year, the total grows in a straight line.',
  f'Example: {inr_ind(Ps)} at {Rs}% for {Ts} years. SI = {Ps:,} × {Rs} × {Ts} ÷ 100 = {inr_ind(si)}, so the amount is {inr_ind(Ps+si)}.']),
 ('Simple versus compound', [
  f'With annual compounding the same deposit earns {inr_ind(ci)} instead of {inr_ind(si)}, a difference of {inr_ind(ci-si)} in only three years. The gap widens every year, which is why long-term savings favour compounding while short-term, fixed-charge loans such as some vehicle or gold loans are quoted on simple interest.']),
 ('Converting time units', [
  'If time is in months, divide by 12, so 9 months is 0.75 years. If it is in days, divide by 365. Entering months as years is the most common error and inflates the answer twelve-fold.']),
 ('Where simple interest is used', [
  'Short-term personal lending between individuals, some bond coupons, treasury-bill style discounting and many school-level problems. Most bank deposits and loans actually compound, so when comparing offers, ask whether the quoted rate is simple or compounded and how often.']),
 ],
 faqs=[
  ('What is the simple interest formula?', 'SI = P × R × T ÷ 100.'),
  (f'What is the simple interest on {inr_ind(Ps)} at {Rs}% for {Ts} years?', f'{inr_ind(si)}.'),
  ('How do I find the rate or time instead?', 'Rearrange: R = SI × 100 ÷ (P × T) and T = SI × 100 ÷ (P × R).'),
  ('Is simple interest better for the borrower?', 'For the same stated rate, yes, since interest does not compound; but check whether the quoted rate is comparable.'),
 ])

import datetime

# ---------- Recurring deposit ----------
rd_R, rd_r, rd_m = 5000, 6.5, 24
q = rd_m / 3; qi = rd_r / 400
rd_mat = rd_R * ((1 + qi) ** q - 1) / (1 - (1 + qi) ** (-1 / 3))
rd_dep = rd_R * rd_m
pages['rd-calculator'] = dict(
 title='RD Calculator',
 sections=[
 ('How a recurring deposit matures', [
  'A recurring deposit asks you to put a fixed amount into the bank every month for a chosen period. Each instalment earns interest only for the time it actually stays in the account, so the first deposit earns for the full term and the last for a single month. Most Indian banks compound RD interest quarterly.',
  'With quarterly compounding, i = annual rate ÷ 400 and n = months ÷ 3, the maturity amount is <code>M = R × [(1 + i)<sup>n</sup> − 1] ÷ [1 − (1 + i)<sup>−1/3</sup>]</code>, where R is the monthly instalment. Banks round differently, so the passbook figure can differ by a few rupees.']),
 ('Worked example', [
  f'Deposit {inr_ind(rd_R)} a month for {rd_m} months at {rd_r}%. You pay in {inr_ind(rd_dep)} in total, and the maturity value is about {inr_ind(rd_mat)}, so the interest earned is {inr_ind(rd_mat-rd_dep)}. The effective gain is roughly {((rd_mat-rd_dep)/rd_dep*100):.1f}% on the money deposited, which looks low next to the headline rate because on average each rupee sits in the account for only about half the term.']),
 ('RD versus FD versus SIP', [
  'An FD needs the whole amount upfront; an RD suits people who save from a monthly salary. The rate on an RD is fixed at opening, so it is predictable, but returns on market-linked SIPs can be higher or lower. Use RD for goals within a few years where losing capital is not acceptable, such as a fee or a down payment.']),
 ('Points to check before opening one', [
  'Missed instalments usually attract a small penalty per hundred rupees, and too many misses can close the account.',
  'Interest is taxable every year as income, and banks may deduct TDS above a threshold set by the tax rules.',
  'Premature closure normally lowers the rate; check the bank’s schedule.']),
 ],
 faqs=[
  ('How is RD maturity calculated?', 'Each instalment compounds quarterly for the months it remains deposited; the formula sums these as a geometric series.'),
  (f'What will {inr_ind(rd_R)} a month for {rd_m} months at {rd_r}% give?', f'About {inr_ind(rd_mat)}.'),
  ('Is RD interest taxable?', 'Yes, it is taxed as income at your slab, and banks may deduct TDS above a limit.'),
  ('Can I withdraw before maturity?', 'Usually yes, with a lower rate applied; terms vary by bank.'),
 ])

# ---------- Compound interest ----------
cp, cr, ct = 100000, 8, 5
ca = {m: cp * (1 + cr / 100 / m) ** (m * ct) for m in (1, 4, 12)}
pages['compound-interest-calculator'] = dict(
 title='Compound Interest Calculator',
 sections=[
 ('Interest on interest', [
  'Compound interest adds each period’s interest to the balance before the next period’s interest is calculated. The formula is <code>A = P × (1 + r ÷ m)<sup>m × t</sup></code>, where m is the number of compounding periods a year (1 for yearly, 4 for quarterly, 12 for monthly) and t is time in years. Compound interest is A − P.']),
 ('Worked example: how frequency changes the result', [
  f'{inr_ind(cp)} at {cr}% for {ct} years grows to {inr_ind(ca[1])} with yearly compounding, {inr_ind(ca[4])} with quarterly compounding and {inr_ind(ca[12])} with monthly compounding. More frequent compounding helps, but the gain flattens quickly: going from yearly to monthly adds {inr_ind(ca[12]-ca[1])}, while the choice of rate or tenure would move the result far more.',
  f'For comparison, simple interest on the same deposit gives {inr_ind(cp*cr*ct/100)}. The extra {inr_ind(ca[1]-cp-cp*cr*ct/100)} under yearly compounding is the interest earned on interest.']),
 ('Reading offers correctly', [
  'Two products with the same stated rate can differ if one compounds quarterly and the other yearly. Compare the effective annual rate, <code>(1 + r ÷ m)<sup>m</sup> − 1</code>: for 8% compounded quarterly it is 8.24%. Loans work the same way against you, which is why credit card balances grow so fast.']),
 ('Habits that use compounding well', [
  'Start early, because time is the strongest input.',
  'Do not interrupt: withdrawing interest returns the plan to simple interest.',
  'On debt, pay the highest-rate balance first; compounding works for the lender otherwise.']),
 ],
 faqs=[
  ('What is the compound interest formula?', 'A = P(1 + r/m)^(mt); the interest is A − P.'),
  ('Does compounding frequency matter?', 'Yes, but modestly: higher frequency gives slightly more, with diminishing gains.'),
  ('How is it different from simple interest?', 'Simple interest is calculated on the principal alone; compound interest includes accumulated interest.'),
  (f'What is {inr_ind(cp)} at {cr}% for {ct} years compounded yearly?', f'{inr_ind(ca[1])}.'),
 ])

# ---------- Percentage ----------
pages['percentage-calculator'] = dict(
 title='Percentage Calculator',
 sections=[
 ('The three questions percentages answer', [
  'Almost every percentage problem is one of three forms. First, X% of Y: multiply Y by X ÷ 100, so 18% of 2,400 is 432. Second, X is what percent of Y: divide X by Y and multiply by 100, so 36 out of 240 is 15%. Third, percentage change: (new − old) ÷ old × 100, so a rise from 800 to 920 is 15%.']),
 ('Why +20% then −20% does not return you to the start', [
  f'Raise 1,000 by 20% to get 1,200, then cut 20% of 1,200 (which is 240) to get 960. A net fall of 4%, not zero, because the second percentage applies to a bigger base. The general rule: to undo a rise of p%, you need a fall of p ÷ (100 + p) × 100%, which for 20% is {20/120*100:.1f}%.']),
 ('Percent versus percentage points', [
  'If an interest rate moves from 6% to 7%, it has risen by 1 percentage point but by 16.7% in relative terms (1 ÷ 6). News reports often mix the two, so check which one is being quoted.']),
 ('Everyday uses', [
  'Discounts and sale prices, GST on a bill, marks and grades, tips, salary changes and loan interest.',
  'Reverse a GST-inclusive price by dividing by 1 + rate, not by subtracting the rate: a ₹1,180 bill including 18% GST has a base of ₹1,000.',
  'Margin and markup differ: a product bought for 80 and sold for 100 has a 25% markup but a 20% margin.']),
 ],
 faqs=[
  ('How do I find what percent one number is of another?', 'Divide the part by the whole and multiply by 100.'),
  ('How do I calculate percentage increase?', '(New − old) ÷ old × 100.'),
  ('Why is a 50% fall followed by a 50% rise not break-even?', 'Because 50% of the lower number is smaller; 100 → 50 → 75.'),
  ('What is the difference between percent and percentage points?', 'Percentage points measure the absolute gap between two percentages; percent measures relative change.'),
 ])

# ---------- PPF ----------
pf_d, pf_r, pf_n = 150000, 7.0, 15
pf_fv = pf_d * (((1 + pf_r / 100) ** pf_n - 1) / (pf_r / 100)) * (1 + pf_r / 100)
pages['ppf-calculator'] = dict(
 title='PPF Calculator',
 sections=[
 ('How the Public Provident Fund works', [
  'PPF is a government-backed small-savings scheme with a 15-year term. The government announces the interest rate periodically; interest is worked out monthly on the lowest balance held between the 5th and the last day of the month, and credited at the end of the financial year. That rule gives a practical tip: deposit before the 5th of the month to earn interest for that month.',
  'Deposits are limited to a yearly minimum of ₹500 and a maximum of ₹1.5 lakh. Under the old tax regime, deposits qualify for deduction, the interest is not taxed and the maturity amount is not taxed, a combination often called exempt-exempt-exempt.']),
 ('Worked example', [
  f'Deposit {inr_ind(pf_d)} at the start of each year for {pf_n} years at an assumed {pf_r}%. You invest {inr_ind(pf_d*pf_n)} and the maturity value is about {inr_ind(pf_fv)}, of which {inr_ind(pf_fv-pf_d*pf_n)} is interest. The rate is set by the government and changes, so treat the figure as an illustration and enter the current rate to see your own result.']),
 ('Rules worth knowing', [
  'Partial withdrawals are allowed from the seventh financial year, up to a fixed share of the balance.',
  'After 15 years you can extend the account in blocks of five years, with or without further deposits.',
  'A loan against the balance is available in the early years.',
  'One person can hold only one PPF account in their own name.']),
 ],
 faqs=[
  ('What is the lock-in period?', '15 years, counted from the end of the financial year of the first deposit.'),
  ('Is PPF interest taxable?', 'Under current rules it is exempt, but check the latest tax rules and regime.'),
  ('Is the interest rate fixed?', 'No. The government reviews it periodically.'),
  (f'What do {inr_ind(pf_d)} yearly deposits become in {pf_n} years at {pf_r}%?', f'About {inr_ind(pf_fv)}, if deposited at the start of each year.'),
 ])

# ---------- HRA ----------
hb, hh, hrent = 40000, 16000, 15000
h_a, h_b, h_c = hh, hrent - 0.1 * hb, 0.5 * hb
h_ex = min(h_a, h_b, h_c)
pages['hra-calculator'] = dict(
 title='HRA Calculator',
 sections=[
 ('The three-way test for HRA exemption', [
  'For salaried people who pay rent, the HRA exemption under the old tax regime is the least of three amounts: the HRA actually received; the rent paid minus 10% of basic salary plus dearness allowance; and 50% of that salary if you live in a metro, or 40% otherwise. Whatever is exempt reduces taxable salary; the rest of the HRA is taxed.']),
 ('Worked example (monthly)', [
  f'Basic {inr_ind(hb)}, HRA received {inr_ind(hh)}, rent {inr_ind(hrent)}, metro city. The three figures are {inr_ind(h_a)}, {inr_ind(h_b)} (rent {inr_ind(hrent)} − 10% of basic {inr_ind(0.1*hb)}) and {inr_ind(h_c)} (50% of basic). The least is {inr_ind(h_ex)}, so {inr_ind(h_ex*12)} a year is exempt and {inr_ind((hh-h_ex)*12)} of the HRA is taxable.']),
 ('Documents and conditions', [
  'Keep rent receipts and a rental agreement; employers usually ask for proof.',
  'If yearly rent exceeds ₹1 lakh you must give the landlord’s PAN to your employer.',
  'If you pay rent to a parent, they must declare it as income, and the arrangement must be genuine.',
  'HRA exemption is not available under the new tax regime, so compare both regimes before choosing.']),
 ],
 faqs=[
  ('How is HRA exemption calculated?', 'It is the least of actual HRA, rent paid less 10% of salary, and 50% (metro) or 40% (non-metro) of salary.'),
  ('Does salary here mean CTC?', 'No. It means basic salary plus dearness allowance (and commission on a fixed percentage of turnover, where applicable).'),
  ('Can I claim HRA if I own a house?', 'Yes if you live in a different city or genuinely pay rent; the facts decide.'),
  ('Is HRA available in the new regime?', 'No, the exemption is a feature of the old regime.'),
 ])

# ---------- FD ----------
fd_p, fd_r, fd_y = 100000, 7, 3
fd_q = fd_p * (1 + fd_r / 400) ** (4 * fd_y)
pages['fd-calculator'] = dict(
 title='FD Calculator',
 sections=[
 ('How fixed deposit interest is computed', [
  'Banks in India typically compound FD interest quarterly, so the maturity value is <code>A = P × (1 + r ÷ 400)<sup>4t</sup></code> with r as the annual percentage. With a cumulative deposit the interest is reinvested and paid at the end; with a payout option it is paid out monthly, quarterly or yearly and the principal stays constant.',
  f'Example: {inr_ind(fd_p)} at {fd_r}% for {fd_y} years, compounded quarterly, matures at about {inr_ind(fd_q)}, an interest of {inr_ind(fd_q-fd_p)}. The effective annual yield is {((1+fd_r/400)**4-1)*100:.2f}%, slightly above the stated {fd_r}%.']),
 ('Cumulative versus payout', [
  'Choose cumulative for a growing sum with a goal date, and payout when you need regular income, accepting that the payout version earns less in total because interest is not reinvested.']),
 ('Check before booking', [
  'Interest is taxable as income, with TDS deducted above a limit; Form 15G or 15H can be given where eligible.',
  'Premature withdrawal usually reduces the rate for the period run and may attract a penalty.',
  'Senior citizens often get a higher rate; deposit insurance covers a limited sum per depositor per bank, so spread large deposits.']),
 ],
 faqs=[
  ('How is FD maturity calculated?', 'A = P(1 + r/400)^(4t) for quarterly compounding, with r in percent.'),
  (f'What does {inr_ind(fd_p)} become in {fd_y} years at {fd_r}%?', f'About {inr_ind(fd_q)} with quarterly compounding.'),
  ('Is the FD rate fixed?', 'Yes, it is fixed for the booked term.'),
  ('Is FD interest taxable?', 'Yes, as income at your slab.'),
 ])

# ---------- BMI ----------
bw, bh = 70, 1.70
bmi = bw / bh ** 2
pages['bmi-calculator'] = dict(
 title='BMI Calculator',
 sections=[
 ('What BMI measures', [
  'Body mass index relates weight to height: <code>BMI = weight (kg) ÷ height (m)<sup>2</sup></code>. For 70 kg and 170 cm the result is ' + f'{bmi:.1f}' + '. It is a screening number that is quick to compute and useful for groups of people, but it does not measure body fat or tell you where fat is stored.']),
 ('Categories', [
  'The World Health Organization’s adult ranges are: below 18.5 underweight, 18.5 to 24.9 normal, 25 to 29.9 overweight and 30 or above obese. For people of Asian origin, health guidance in India and the region uses lower cut-offs, around 23 for overweight and 25 for obese, because health risks appear at lower BMI. A result near a boundary is not a diagnosis.']),
 ('Where BMI misleads', [
  'Muscular people can have a high BMI with low body fat.',
  'Older adults can have a normal BMI with little muscle and extra fat.',
  'It does not apply in the same way to children and teens, who are assessed against growth charts by age and sex, nor to pregnancy.',
  'Waist circumference and waist-to-hip ratio add information about abdominal fat.']),
 ('What to do with the number', [
  'Treat it as a starting point for a conversation with a doctor or dietitian, together with blood pressure, blood sugar, cholesterol, activity and family history. This tool does not give medical advice.']),
 ],
 faqs=[
  ('How do I calculate BMI?', 'Weight in kilograms divided by the square of height in metres.'),
  (f'What is the BMI of {bw} kg and {int(bh*100)} cm?', f'{bmi:.1f}, in the normal range by the WHO classification.'),
  ('Is BMI accurate for athletes?', 'Not always, since muscle weighs more than fat.'),
  ('Are the cut-offs the same in India?', 'Indian guidance uses lower thresholds for overweight and obesity than the WHO general ranges.'),
 ])

# ---------- Age ----------
d1, d2 = datetime.date(1990, 1, 15), datetime.date(2026, 11, 27)
yy = d2.year - d1.year; mm = d2.month - d1.month; dd = d2.day - d1.day
if dd < 0:
    mm -= 1
    pm = d2.month - 1 or 12; py = d2.year if d2.month > 1 else d2.year - 1
    dd += (datetime.date(py + (pm == 12), (pm % 12) + 1, 1) - datetime.date(py, pm, 1)).days
if mm < 0: yy -= 1; mm += 12
tot = (d2 - d1).days
pages['age-calculator'] = dict(
 title='Age Calculator',
 sections=[
 ('How exact age is counted', [
  'Age in completed years, months and days is found by subtracting the birth date from the target date field by field, borrowing from the month before when the day or month is smaller. The number of days in that month matters, which is why a naive “divide days by 365” gives results that drift.',
  f'Example: born 15 January 1990, on 27 November 2026 the age is {yy} years, {mm} months and {dd} days, which is {tot:,} days in total.']),
 ('Leap-day birthdays', [
  'Someone born on 29 February has an official birthday only in leap years. Legal systems differ on whether the birthday falls on 28 February or 1 March in other years; check the rule that applies to your document, such as an exam or insurance form.']),
 ('Where exact age matters in India', [
  'Entry-age cut-offs for competitive exams and government jobs are counted as on a stated date, not on today’s date.',
  'Insurance premiums often use age at the last or nearest birthday.',
  'School admission, pension and senior-citizen benefits have their own cut-off dates; read the notification before relying on a calculator.']),
 ],
 faqs=[
  ('How do I calculate age from date of birth?', 'Subtract the birth date from the reference date in years, months and days, borrowing days from the previous month where needed.'),
  ('Can I find age on a past or future date?', 'Yes, set the “age at” date to that day.'),
  ('How many days old am I?', f'For a birth date of 15 Jan 1990, the count on 27 Nov 2026 is {tot:,} days.'),
  ('Why does my exam age differ?', 'Exams count age as on a notified cut-off date, not today.'),
 ])

# ---------- Discount ----------
dp, d1p, d2p = 2500, 20, 10
single = dp * (1 - d1p / 100); succ = single * (1 - d2p / 100)
pages['discount-calculator'] = dict(
 title='Discount Calculator',
 sections=[
 ('The basic formulas', [
  'Discount amount = price × discount % ÷ 100, and sale price = price − discount amount, which equals <code>price × (1 − d ÷ 100)</code>. To find the discount percent from two prices, use (original − sale) ÷ original × 100.',
  f'Example: a {inr_ind(dp)} item at {d1p}% off saves {inr_ind(dp*d1p/100)} and costs {inr_ind(single)}.']),
 ('Successive discounts are not added', [
  f'“{d1p}% off plus an extra {d2p}% off” is not {d1p+d2p}%. The second discount applies to the reduced price: {inr_ind(single)} × 0.9 = {inr_ind(succ)}, a total saving of {inr_ind(dp-succ)}, or {(1-succ/dp)*100:.0f}% overall. Stacking always gives slightly less than the sum.']),
 ('Check the real saving', [
  'Compare the final price across shops, not the percentage; a large discount on an inflated list price may cost more than a smaller discount elsewhere.',
  'GST is normally charged on the price after discount, so check whether the displayed price is inclusive.',
  'Buy-one-get-one offers work out to 50% off on two items, and “buy two get one free” to about 33% off on three.']),
 ],
 faqs=[
  ('How do I calculate a discount?', 'Multiply the price by the discount percent and divide by 100; subtract the result from the price.'),
  ('How do I find the original price?', 'Divide the sale price by (1 − discount ÷ 100).'),
  ('Do two discounts add up?', f'No. {d1p}% then {d2p}% equals {(1-succ/dp)*100:.0f}% in total.'),
  ('Is GST charged before or after discount?', 'Generally on the discounted transaction value, but follow the invoice.'),
 ])


# ---------- Break-even ----------
fc, price, vc = 120000, 500, 300
be_u = fc / (price - vc)
pages['break-even-calculator'] = dict(
 title='Break-Even Calculator',
 sections=[
 ('What the break-even point means', [
  'The break-even point is the sales volume at which total revenue equals total cost, so profit is exactly zero. Below it the business loses money; above it every extra unit adds its contribution margin to profit.',
  'The formula is <code>Break-even units = Fixed costs ÷ (Selling price per unit − Variable cost per unit)</code>. The bracket is the contribution margin: what each unit sells for after paying the costs that rise with every unit made.']),
 ('Worked example', [
  f'A workshop has fixed costs of {inr_ind(fc)} a month (rent, salaries, loan interest). It sells a product at {inr_ind(price)} and spends {inr_ind(vc)} per unit on material and labour. The contribution margin is {inr_ind(price-vc)} per unit.',
  f'Break-even units = {fc:,} ÷ {price-vc} = {be_u:,.0f} units. In revenue terms that is {be_u:,.0f} × {price} = {inr_ind(be_u*price)}. Selling 800 units gives a profit of 800 × {price-vc} − {fc:,} = {inr_ind(800*(price-vc)-fc)}.']),
 ('Margin of safety', [
  f'Margin of safety is how far actual sales sit above break-even. At 800 units against {be_u:,.0f} it is {(800-be_u)/800*100:.0f}% of sales, meaning sales can fall by that share before the business starts losing money.']),
 ('Common mistakes', [
  'Putting a cost in the wrong bucket: a salaried supervisor is fixed, packaging is variable. Misclassifying either one moves the result a lot.',
  'Assuming the price and unit cost stay constant at every volume. Discounts for bulk buyers and overtime at high volume both change the margin.',
  'Ignoring that fixed costs step up. If you must rent a second unit above 1,000 units, you have two break-even points, not one.']),
 ],
 faqs=[
  ('What is the break-even formula?', 'Fixed costs divided by the contribution margin per unit, where contribution margin is selling price minus variable cost per unit.'),
  (f'How many units to break even with {inr_ind(fc)} fixed costs?', f'At a price of {inr_ind(price)} and variable cost of {inr_ind(vc)}, you need {be_u:,.0f} units.'),
  ('Can break-even be calculated in revenue?', 'Yes. Divide fixed costs by the contribution margin ratio, which is the contribution margin divided by the selling price.'),
  ('Does break-even include tax?', 'No. It covers operating costs only. Add income tax and loan principal repayments separately when planning cash needs.'),
 ])

# ---------- Fuel consumption ----------
km, litres, fprice = 450, 30, 100
kmpl = km / litres
pages['fuel-consumption-calculator'] = dict(
 title='Fuel Consumption Calculator',
 sections=[
 ('Two ways to express fuel economy', [
  'Mileage in India is quoted as kilometres per litre (km/l), where a higher figure is better. Many other countries use litres per 100 km (l/100 km), where a lower figure is better. The two are reciprocals: <code>l/100 km = 100 ÷ (km/l)</code>.',
  'To measure your own figure, fill the tank, note the odometer, drive normally, then refill to the same level and note the litres added. Distance travelled divided by litres added is your real-world mileage.']),
 ('Worked example', [
  f'You drove {km} km and the refill took {litres} litres. Mileage = {km} ÷ {litres} = {kmpl:.1f} km/l, which is {100/kmpl:.2f} l/100 km.',
  f'At a petrol price of {inr_ind(fprice)} per litre, the trip cost {litres} × {fprice} = {inr_ind(litres*fprice)}, so each kilometre cost ₹{litres*fprice/km:.2f}.']),
 ('What changes your mileage', [
  'Driving style: hard acceleration and braking can lower economy noticeably compared with steady driving.',
  'Tyre pressure, load and air-conditioning use all raise consumption.',
  'City traffic is usually worse than highway driving at steady speed, because of idling and stop-start movement.']),
 ('Common mistakes', [
  'Using the car display figure as exact. Trip computers are estimates; the full-tank method is more reliable.',
  'Comparing km/l with l/100 km without converting, which reverses which number is better.',
  'Measuring over a single short trip. Use at least one full tank to average out refuelling differences.']),
 ],
 faqs=[
  ('How do I calculate fuel consumption?', 'Divide the distance travelled by the fuel used. In km and litres that gives km/l; invert and multiply by 100 for l/100 km.'),
  (f'What is {km} km on {litres} litres?', f'{kmpl:.1f} km/l, or {100/kmpl:.2f} litres per 100 km.'),
  ('How do I work out the cost per kilometre?', 'Multiply litres used by the price per litre and divide by the distance travelled.'),
  ('Why is my real mileage lower than the claimed figure?', 'Claimed figures come from standard lab test cycles. Traffic, load, air-conditioning and tyre pressure usually reduce real-world results.'),
 ])

# ---------- Markup ----------
cost, mk = 800, 25
sell = cost * (1 + mk / 100)
margin_pct = (sell - cost) / sell * 100
pages['markup-calculator'] = dict(
 title='Markup Calculator',
 sections=[
 ('Markup and margin are not the same', [
  'Markup is profit as a percentage of cost. Margin is profit as a percentage of the selling price. Because the base is different, a 25% markup is only a 20% margin, and confusing them is the most common pricing error.',
  'Formulas: <code>Selling price = Cost × (1 + markup%)</code>, <code>Markup% = (Price − Cost) ÷ Cost</code>, <code>Margin% = (Price − Cost) ÷ Price</code>.']),
 ('Worked example', [
  f'An item costs {inr_ind(cost)} and you add a {mk}% markup. Selling price = {cost} × {1+mk/100:.2f} = {inr_ind(sell)}. Profit is {inr_ind(sell-cost)} per unit.',
  f'Margin on the same sale = {sell-cost:.0f} ÷ {sell:.0f} = {margin_pct:.1f}%. If you wanted a {margin_pct:.0f}% margin and mistakenly applied a {margin_pct:.0f}% markup, the price would be {inr_ind(cost*(1+margin_pct/100))} and you would be underpricing.']),
 ('Converting between the two', [
  f'Margin = markup ÷ (1 + markup). Markup = margin ÷ (1 − margin). A {mk}% markup converts to {mk/(100+mk)*100:.0f}% margin; a 50% margin needs a 100% markup.']),
 ('Common mistakes', [
  'Quoting a margin target but pricing with a markup formula, which leaves profit short.',
  'Forgetting taxes and discounts. If you plan to offer discounts, set the markup after allowing for them.',
  'Using purchase price only as cost. Include freight, handling and payment charges in cost first.']),
 ],
 faqs=[
  ('What is the markup formula?', 'Markup % = (Selling price − Cost) ÷ Cost × 100. To get the price from cost, multiply cost by (1 + markup %).'),
  ('What is the difference between markup and margin?', 'Markup is profit over cost, margin is profit over selling price. Markup is always the larger number for the same sale.'),
  (f'What price gives a {mk}% markup on {inr_ind(cost)}?', f'{inr_ind(sell)}, which equals a {margin_pct:.0f}% margin.'),
  ('Does the calculator include GST or VAT?', 'No. Work out price and margin before tax, then add tax to the final price as the law requires.'),
 ])


# ---------- Tip ----------
bill, tp, ppl = 2400, 10, 4
tip = bill*tp/100; tot = bill+tip
pages['tip-calculator'] = dict(
 title='Tip Calculator',
 sections=[
 ('How a tip is calculated', [
  'A tip is a percentage of the pre-tax bill. The formula is <code>Tip = Bill × Tip% ÷ 100</code> and <code>Total = Bill + Tip</code>. To split between people, divide the total by the number of diners.',
  'Customs differ by country. In the United States 15–20% is usual in restaurants, in India a service charge may already be on the bill and tips are typically small, and in parts of Europe and East Asia tipping is not expected.']),
 ('Worked example', [
  f'A bill of {inr_ind(bill)} with a {tp}% tip gives a tip of {inr_ind(tip)} and a total of {inr_ind(tot)}. Split among {ppl} people, each pays {inr_ind(tot/ppl)}.',
  f'A quick mental shortcut for 10%: move the decimal one place left ({bill} becomes {bill/10:.0f}). For 20%, double that: {bill/5:.0f}.']),
 ('Common mistakes', [
  'Tipping on top of a service charge that is already printed on the bill.',
  'Calculating the tip on the post-tax total when local custom is to tip on the pre-tax amount.',
  'Rounding each person\'s share down, which leaves the table short. Round up and tip the difference.']),
 ],
 faqs=[
  ('How do I calculate a tip?', 'Multiply the bill by the tip percentage and divide by 100. Add it to the bill for the total.'),
  (f'What is a {tp}% tip on {inr_ind(bill)}?', f'{inr_ind(tip)}, making the total {inr_ind(tot)}.'),
  ('How do I split a bill with a tip?', 'Add the tip to the bill and divide the total by the number of people.'),
  ('Is a service charge the same as a tip?', 'No. A service charge is added by the restaurant; a tip is voluntary. Check whether one is already included.'),
 ])

# ---------- Length converter ----------
pages['length-converter'] = dict(
 title='Length Converter',
 sections=[
 ('Exact conversion factors', [
  'All modern length units are defined from the metre. The international inch is exactly 25.4 mm, so 1 foot = 12 inches = 0.3048 m exactly, 1 yard = 0.9144 m and 1 mile = 1,609.344 m.',
  'Metric prefixes are powers of ten: 1 km = 1,000 m, 1 m = 100 cm = 1,000 mm. Converting inside the metric system only moves the decimal point.']),
 ('Worked example', [
  f'Convert 5.5 feet to centimetres: 5.5 × 30.48 = {5.5*30.48:.2f} cm. Convert 10 km to miles: 10 ÷ 1.609344 = {10/1.609344:.3f} miles. Convert 72 inches to metres: 72 × 0.0254 = {72*0.0254:.4f} m.']),
 ('Common mistakes', [
  'Mixing the international foot with the older US survey foot, which differs by about 2 parts per million and matters only in land surveying.',
  'Dividing when you should multiply. Going to a smaller unit gives a bigger number; going to a larger unit gives a smaller number.',
  'Rounding the factor too early. Keep the full factor and round only the final answer.']),
 ],
 faqs=[
  ('How many centimetres are in an inch?', 'Exactly 2.54 cm.'),
  ('How many metres are in a mile?', 'Exactly 1,609.344 metres.'),
  ('How do I convert feet to metres?', 'Multiply feet by 0.3048.'),
  (f'What is 5.5 feet in centimetres?', f'{5.5*30.48:.2f} cm.'),
 ])

# ---------- VAT ----------
net, vr = 1000, 20
vat = net*vr/100
pages['vat-calculator'] = dict(
 title='VAT Calculator',
 sections=[
 ('Adding and removing VAT', [
  'VAT is charged as a percentage of the net (ex-VAT) price. To add it: <code>Gross = Net × (1 + rate)</code>. To remove it from a gross price: <code>Net = Gross ÷ (1 + rate)</code>. The VAT amount is the difference.',
  'A common error is removing VAT by subtracting the rate from the gross price. That works only if you divide, not subtract, as the rate applies to the net amount.']),
 ('Worked example', [
  f'Net price {net:,} at {vr}% VAT: VAT = {vat:,.0f}, gross = {net+vat:,.0f}. Going the other way, a gross price of {net+vat:,.0f} divided by 1.20 returns {net:,.0f}.',
  f'Subtracting 20% from {net+vat:,.0f} would give {(net+vat)*0.8:,.0f}, which is wrong. The correct VAT inside the gross price is {(net+vat)-(net+vat)/1.2:,.0f}, i.e. {vr/(100+vr)*100:.2f}% of the gross.']),
 ('Common mistakes', [
  'Using the wrong rate. VAT rates differ by country and by product category, so confirm the rate with the tax authority.',
  'Applying VAT to a price that already includes it.',
  'Forgetting that some goods are zero-rated or exempt.']),
 ],
 faqs=[
  ('How do I add VAT to a price?', 'Multiply the net price by (1 + rate). For 20%, multiply by 1.2.'),
  ('How do I remove VAT from a price?', 'Divide the gross price by (1 + rate). Do not subtract the percentage.'),
  (f'What is the VAT in {net+vat:,.0f} at {vr}%?', f'{(net+vat)-(net+vat)/1.2:,.0f}.'),
  ('Does the calculator know my country\'s VAT rate?', 'No. Enter the rate that applies to your goods or services from your tax authority.'),
 ])

# ---------- Sales tax ----------
sp, st = 250, 8.25
stax = sp*st/100
pages['sales-tax-calculator'] = dict(
 title='Sales Tax Calculator',
 sections=[
 ('How sales tax works', [
  'Sales tax is added at the point of sale as a percentage of the pre-tax price. <code>Tax = Price × Rate ÷ 100</code> and <code>Total = Price + Tax</code>. To work backward from a total, <code>Price = Total ÷ (1 + Rate ÷ 100)</code>.',
  'In the United States the combined rate is the state rate plus any county or city rates, so it varies by address. Enter the combined rate for the place of sale.']),
 ('Worked example', [
  f'A {sp} item at {st}% tax: tax = {stax:.2f}, total = {sp+stax:.2f}. Working backward from a total of {sp+stax:.2f}, the pre-tax price is {sp+stax:.2f} ÷ {1+st/100:.4f} = {(sp+stax)/(1+st/100):.2f}.']),
 ('Common mistakes', [
  'Using only the state rate and forgetting local add-ons.',
  'Assuming every item is taxable. Groceries, clothing or medicine are exempt in some places.',
  'Subtracting the tax percentage from a total instead of dividing.']),
 ],
 faqs=[
  ('How do I calculate sales tax?', 'Multiply the pre-tax price by the tax rate as a decimal and add it to the price.'),
  (f'What is {st}% sales tax on {sp}?', f'{stax:.2f}, so the total is {sp+stax:.2f}.'),
  ('How do I find the price before tax?', 'Divide the total by 1 plus the rate as a decimal.'),
  ('Which rate should I enter?', 'The combined state, county and city rate for where the sale takes place. Check your tax authority.'),
 ])

# ---------- Paycheck ----------
gross, pt, ded = 4000, 18, 150
taxamt = gross*pt/100
net_pay = gross - taxamt - ded
pages['paycheck-calculator'] = dict(
 title='Paycheck Calculator',
 sections=[
 ('From gross to take-home pay', [
  'Gross pay is what you earn before anything is withheld. Take-home pay is gross minus income tax, social-security style contributions and other deductions such as insurance or retirement plans: <code>Net = Gross − Taxes − Deductions</code>.',
  'Actual withholding depends on your country, filing status and employer. This calculator uses the rates you enter, so it is an estimate and not a payroll statement.']),
 ('Worked example', [
  f'Gross pay for the period is {gross:,}. At an assumed {pt}% combined tax rate, tax is {taxamt:,.0f}. With {ded} of other deductions, take-home pay = {gross:,} − {taxamt:,.0f} − {ded} = {net_pay:,.0f}, or {net_pay/gross*100:.1f}% of gross.']),
 ('Common mistakes', [
  'Using one flat tax rate for the whole year. Progressive systems tax higher slices at higher rates, so your average rate rises with pay.',
  'Forgetting pre-tax deductions, which lower taxable income.',
  'Mixing pay periods: do not apply an annual tax rate to a weekly amount without checking the basis.']),
 ],
 faqs=[
  ('How do I calculate take-home pay?', 'Subtract taxes and deductions from gross pay.'),
  (f'What is the net pay on {gross:,} gross at {pt}% tax and {ded} deductions?', f'{net_pay:,.0f}.'),
  ('Is this the same as my payslip?', 'No. Payslips apply the exact tax tables and benefits that apply to you.'),
  ('Does the calculator know my tax bracket?', 'No. Enter an effective rate from your tax authority or payslip.'),
 ])

# ---------- Savings goal ----------
goal, months, sr = 120000, 24, 0
need0 = goal/months
rm = 6/12/100
need6 = goal*rm/((1+rm)**months-1)
pages['savings-goal-calculator'] = dict(
 title='Savings Goal Calculator',
 sections=[
 ('How much should you save each month', [
  'With no interest, the monthly amount is simply <code>Goal ÷ Months</code>. If your savings earn a monthly rate r, each deposit grows, so the required instalment is lower: <code>Deposit = Goal × r ÷ ((1 + r)^n − 1)</code>.']),
 ('Worked example', [
  f'To save {inr_ind(goal)} in {months} months with no interest you need {inr_ind(need0)} a month. If the money earns 6% a year (0.5% a month), the instalment is {inr_ind(need6)}, so interest shaves about {inr_ind(need0-need6)} off each deposit.']),
 ('Common mistakes', [
  'Counting a rate that is not guaranteed. A recurring deposit rate is declared, but a market-linked return is not.',
  'Ignoring inflation when the goal is far away: the same item may cost more by the deadline.',
  'Forgetting tax on interest, which lowers the effective rate.']),
 ],
 faqs=[
  ('How do I calculate monthly savings for a goal?', 'Divide the goal by the number of months, or use the annuity formula if the savings earn interest.'),
  (f'How much per month for {inr_ind(goal)} in {months} months?', f'{inr_ind(need0)} with no interest, or about {inr_ind(need6)} at 6% a year.'),
  ('Does interest reduce what I need to save?', 'Yes, because each deposit earns interest until the deadline.'),
  ('Should I add inflation?', 'For long goals, raise the target by expected inflation before calculating.'),
 ])

# ---------- Currency ----------
amt, rate = 500, 83.5
pages['currency-converter-calculator'] = dict(
 title='Currency Converter',
 sections=[
 ('How a currency conversion works', [
  'Converted amount = Amount × Exchange rate. The reverse rate is 1 ÷ rate. A quoted rate of 83.5 INR per 1 USD means 1 INR is worth 1 ÷ 83.5 = ' + f'{1/83.5:.5f} USD.',
  'The calculator uses the rate you enter. The live-rate box on this page can fetch the latest ECB reference rate on request, but the rate you actually get from a bank or card includes a spread or fee.']),
 ('Worked example', [
  f'Converting {amt} USD at 83.5 INR per USD gives {amt*rate:,.0f} INR. Converting {amt*rate:,.0f} INR back at the reverse rate returns {amt*rate*(1/rate):,.0f} USD. If your bank charges a 2% margin, you effectively receive {amt*rate*0.98:,.0f} INR.']),
 ('Common mistakes', [
  'Using the mid-market rate from the news for a real transaction. Banks and card networks quote their own, less favourable rate.',
  'Entering the rate upside down. Check whether it is quoted as units of A per B or B per A.',
  'Ignoring fixed fees on small transfers.']),
 ],
 faqs=[
  ('How do I convert one currency to another?', 'Multiply the amount by the exchange rate from the first currency to the second.'),
  (f'What is {amt} USD in INR at 83.5?', f'{amt*rate:,.0f} INR.'),
  ('Does this show live exchange rates?', 'Yes, on request. The live-rate box fetches the latest European Central Bank reference rate when you press the button. It is a reference rate, not the rate your bank will give.'),
  ('Why is my bank rate different?', 'Banks add a margin or fee to the market rate.'),
 ])

# ---------- 401k ----------
sal, cr, mt, ret, yrs401 = 60000, 6, 3, 7, 30
annual = sal*(cr+mt)/100
bal = annual*(((1+ret/100)**yrs401-1)/(ret/100))
pages['401k-calculator'] = dict(
 title='401(k) Calculator',
 sections=[
 ('How a 401(k) balance grows', [
  'Each year you add your contribution plus any employer match, and the balance earns the assumed return. With a constant yearly contribution C, rate r and n years, the balance is <code>C × ((1 + r)^n − 1) ÷ r</code>.',
  'Contribution limits, match formulas and tax treatment are set by law and your plan, so check the current limits with the IRS or your plan administrator.']),
 ('Worked example', [
  f'Salary {sal:,}, you contribute {cr}% and the employer matches {mt}%. Yearly contribution = {sal:,} × {cr+mt}% = {annual:,.0f}. At an assumed {ret}% a year for {yrs401} years, the balance is about {bal:,.0f}, of which {annual*yrs401:,.0f} is contributions and {bal-annual*yrs401:,.0f} is growth.']),
 ('Common mistakes', [
  'Assuming returns are steady. Real markets move up and down, so treat the result as a projection.',
  'Forgetting that withdrawals from a traditional 401(k) are taxed.',
  'Leaving employer match unclaimed. Contribute at least enough to receive the full match.']),
 ],
 faqs=[
  ('How do I estimate my 401(k) balance at retirement?', 'Add yearly contributions and the employer match, then apply the expected return for each year until retirement.'),
  (f'What does {cr}% plus a {mt}% match on {sal:,} become in {yrs401} years at {ret}%?', f'About {bal:,.0f}.'),
  ('Is the result guaranteed?', 'No. It is a projection from the return you assume.'),
  ('Are contribution limits included?', 'No. Check the current annual limit with the IRS or your plan.'),
 ])


# ---------- Scientific calculator ----------
import math as _m
pages['scientific-calculator'] = dict(
 title='Scientific Calculator',
 sections=[
 ('What a scientific calculator adds', [
  'A basic calculator handles addition, subtraction, multiplication and division. A scientific calculator adds trigonometric functions (sin, cos, tan), logarithms (log base 10 and natural ln), square roots and powers, and lets you work in degrees or radians.',
  'These functions are used in school and college maths and physics, engineering, surveying and many finance formulas, for example when a compound growth formula needs a logarithm.']),
 ('Degrees versus radians', [
  f'A full turn is 360 degrees or 2π radians, so 180° = π radians. Trigonometric functions give different answers depending on the mode: sin(30°) = {_m.sin(_m.radians(30)):.4f}, but sin(30 radians) = {_m.sin(30):.4f}. Always check the mode before you read a result.']),
 ('Worked examples', [
  f'sin(30°) = {_m.sin(_m.radians(30)):.1f}. cos(60°) = {_m.cos(_m.radians(60)):.1f}. tan(45°) = {_m.tan(_m.radians(45)):.1f}.',
  f'log(1000) = {_m.log10(1000):.0f} because 10<sup>3</sup> = 1000. ln(e<sup>2</sup>) = 2, and ln(10) = {_m.log(10):.4f}.',
  f'√144 = {_m.sqrt(144):.0f}, and 2<sup>10</sup> = {2**10:,}. A doubling time check: ln(2) ÷ ln(1.08) = {_m.log(2)/_m.log(1.08):.2f} years at 8% growth.']),
 ('Common mistakes', [
  'Leaving the calculator in radian mode while working in degrees, or the reverse.',
  'Mixing up log (base 10) and ln (base e). They differ by a factor of about 2.303.',
  'Ignoring the order of operations: multiplication and powers are done before addition. Use brackets when in doubt.',
  'Taking the square root or logarithm of a negative number, which has no real result.']),
 ],
 faqs=[
  ('Is this scientific calculator free?', 'Yes. It is free to use, needs no sign-up and runs in your browser.'),
  ('What is the difference between log and ln?', 'log is the base-10 logarithm and ln is the natural logarithm with base e (about 2.71828).'),
  ('Why is my sine answer wrong?', 'Most often the mode is wrong. Switch between degrees and radians to match your problem.'),
  (f'What is sin(30°)?', f'{_m.sin(_m.radians(30)):.1f} in degree mode.'),
 ])

def build(slug, d):
    out = ['<section class="content" id="guide">', f'<h2>Guide to the {html.escape(d["title"])}: method, example and FAQs</h2>']
    for h, paras in d['sections']:
        out.append(f'<h3>{html.escape(h)}</h3>')
        if h.startswith(('Common mistakes', 'Limits to remember', 'Other factors', 'Practical tips', 'Things people overlook')):
            out.append('<ul>' + ''.join(f'<li>{p}</li>' for p in paras) + '</ul>')
        else:
            out.extend(f'<p>{p}</p>' for p in paras)
    out.append('<h3>Frequently asked questions</h3>')
    for q, a in d['faqs']:
        out.append(f'<details><summary>{html.escape(q)}</summary><p>{html.escape(a)}</p></details>')
    out.append('<p class="muted">Results are estimates for planning, not financial, tax or legal advice. Verify rules and rates with the lender, employer or official source before deciding.</p>')
    out.append('</section>')
    return '\n'.join(out)

sec_re = re.compile(r'\n?<section class="content" id="guide">[\s\S]*?</section>')
ld_re = re.compile(r'<script type="application/ld\+json" id="guide-faq">[\s\S]*?</script>')
for slug, d in pages.items():
    path = os.path.join(ROOT, 'calculators', slug + '.html')
    s = open(path, encoding='utf8').read()
    s = sec_re.sub('', s); s = ld_re.sub('', s)
    block = '\n' + build(slug, d) + '\n'
    if '</main>' not in s: print('skip', slug); continue
    s = s.replace('</main>', block + '</main>', 1)
    has_faq = 'FAQPage' in s
    if not has_faq:
        ld = {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [
            {'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': re.sub('<[^>]+>', '', a)}} for q, a in d['faqs']]}
        s = s.replace('</head>', '<script type="application/ld+json" id="guide-faq">' + json.dumps(ld, ensure_ascii=False) + '</script></head>', 1)
    open(path, 'w', encoding='utf8').write(s)
    words = len(re.sub(r'<[^>]+>', ' ', build(slug, d)).split())
    print(slug, words, 'words added', 'faq-ld' if not has_faq else 'existing FAQPage kept')
