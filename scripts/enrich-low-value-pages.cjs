#!/usr/bin/env node
'use strict';
// Adds page-specific, hand-written guidance (how to use, how to read the result,
// common mistakes, FAQ) to indexable calculator pages that had too little text.
// Idempotent: pages already carrying data-value-add are skipped.
const fs = require('node:fs');
const path = require('node:path');
const MARK = 'data-value-add="1"';

const pages = {
  'retail-inventory-shrink-rate-calculator': {
    use: 'Enter the inventory loss for a period and the sales for the same period, in the same currency. Use the loss figure your accounting team reports after a physical count or cycle counts, not an estimate from memory. Keep the period identical for both numbers, for example the same quarter or the same financial year.',
    read: 'The result is the share of sales lost as shrink. A result of 2 means that for every 100 of sales, 2 of inventory value was lost. Compare the figure with your own history for the same store or category first. Comparing with another retailer only works when both use the same definition of shrink and the same period.',
    mistakes: ['Mixing a monthly loss with annual sales, which makes the ratio look far smaller than it is.', 'Using retail value for one number and cost value for the other.', 'Treating all shrink as theft. Shrink also includes damage, supplier shortages, paperwork errors and spoilage.'],
    faq: [['Is shrink the same as inventory turnover?', 'No. Shrink measures lost inventory against sales. Turnover measures how fast stock is sold and replaced.'], ['Can I use units instead of money?', 'Use money for both numbers. If you only have units, convert both to the same value basis first.'], ['What is a good shrink rate?', 'It depends on the type of store and its processes. Track your own trend and investigate sudden jumps in a category or a location.']]
  },
  'ects-credit-workload-estimator': {
    use: 'Enter the number of ECTS credits for a course or module. The calculator multiplies it by 25 and 30 hours to show the typical total workload range, and also gives a midpoint of 27.5 hours per credit. You can enter part credits such as 2.5.',
    read: 'The hours cover everything a student is expected to do for the course: lectures, seminars, self-study, assignments, projects and exam preparation. They are not hours spent in class. A 6 credit course at 150 to 180 hours spread over a 15 week semester is roughly 10 to 12 hours a week in total.',
    mistakes: ['Reading the result as classroom hours. Most of the time is usually independent study.', 'Assuming a university outside the European system uses the same credit size. Check how that institution defines a credit.', 'Treating the midpoint as an official standard. It is only an average of the two ends of the range.'],
    faq: [['How many ECTS credits are a full year?', 'The European guidance describes 60 credits as a normal full-time academic year, so a semester is about 30 credits.'], ['Can my university use a different number of hours per credit?', 'Yes, within the 25 to 30 hour guidance. Your course handbook gives the exact figure.'], ['Does this convert ECTS to US credits?', 'No. It only estimates workload hours. Credit conversion depends on the receiving institution.']]
  },
  'health-workforce-density-calculator': {
    use: 'Type the cadre you are measuring, such as nurses or doctors, then the number of workers and the population they serve. Choose whether to report per 1,000, 10,000 or 100,000 people. Use the same area and the same date for both numbers.',
    read: 'The result tells you how many workers of that cadre there are for each chosen block of population. It is a headcount ratio. A district with 3 nurses per 1,000 people has the same density as 30 per 10,000. Pick the scale that matches the report you are comparing with.',
    mistakes: ['Using a population figure from a different year than the worker count.', 'Counting part-time and full-time workers equally and then comparing with a full-time-equivalent figure.', 'Assuming a high density means good access. Workers may be concentrated in a city while rural areas have few.'],
    faq: [['Can I add several cadres together?', 'Only if your reference report also combines them. Otherwise calculate each cadre separately.'], ['Is this a staffing standard?', 'No. It is a descriptive planning indicator. Staffing needs depend on workload, services and local guidance.'], ['Which population should I use?', 'Use the population of the same administrative area the workers are assigned to, from the same reference year.']]
  },
  'basel-leverage-ratio-calculator': {
    use: 'Enter Tier 1 capital and the total leverage exposure measure, both already worked out under the rules that apply to your bank. Use the same currency, units and reporting date. The optional threshold box is for a local requirement you have verified yourself.',
    read: 'The result is Tier 1 capital as a percentage of total leverage exposure. A higher ratio means more capital supports each unit of exposure. The Basel framework sets a minimum leverage ratio for internationally active banks, and national regulators can set a different level or add buffers, so compare with the figure your own regulator publishes.',
    mistakes: ['Entering total assets instead of the full leverage exposure measure, which also includes off-balance-sheet items and derivatives treatment.', 'Using Tier 1 capital from one date and exposure from another.', 'Using the result as a regulatory filing. This page only divides two numbers.'],
    faq: [['How is this different from the risk-based capital ratio?', 'The leverage ratio does not use risk weights. It compares capital with a simple exposure measure.'], ['What does the threshold box do?', 'It compares the result with a number you enter. No threshold is built in because requirements vary by country and bank type.'], ['Where can I check the rules?', 'See the Basel Framework leverage ratio standard and your local regulator guideline, both listed in the sources.']]
  },
  'battery-storage-round-trip-efficiency-calculator': {
    use: 'Enter the energy put into the battery system and the energy delivered back out over the same test, then choose the unit. Both numbers must be measured at the same point, for example both at the AC grid connection. Use a full cycle or a long enough period so that the starting and ending state of charge are similar.',
    read: 'The result is the share of charged energy you get back. 90 percent means 10 percent was lost as heat, conversion losses and the power used by the system itself. The energy difference shows the loss in the unit you chose, which is useful for estimating the cost of the loss at your electricity price.',
    mistakes: ['Measuring charge on the AC side and discharge on the DC side. This hides inverter losses.', 'Ending the test at a different state of charge than you started, which makes the number look better or worse than it is.', 'Mixing kWh and MWh. Pick one unit for both values.'],
    faq: [['Why is the efficiency below 100 percent?', 'Every conversion between electricity and stored chemical energy loses some energy, and cooling and control systems use power too.'], ['Does efficiency change over time?', 'It can, as batteries age and with temperature and charge rate. This page shows only the figures you enter.'], ['What if discharged energy is higher than charged energy?', 'Check the measurements and the start and end state of charge. A real system cannot return more than it takes in.']]
  },
  'airline-passenger-load-factor-calculator': {
    use: 'Enter total revenue passenger-kilometres (RPK) and total available seat-kilometres (ASK) for the same airline, network and period, then pick the scale you used, such as millions. Use figures from the airline traffic report or the aviation authority.',
    read: 'Passenger load factor is the share of available seat capacity that was filled by paying passengers across the distance flown. 76.92 percent means about three out of four seat-kilometres were sold. A higher load factor means fuller flights, but it does not by itself mean higher profit, because fares and costs also matter.',
    mistakes: ['Dividing passengers by seats instead of passenger-kilometres by seat-kilometres. Distance matters because a long flight counts for more than a short one.', 'Mixing domestic RPK with total-network ASK.', 'Using different time periods for RPK and ASK.'],
    faq: [['What is RPK?', 'Revenue passenger-kilometres is paying passengers multiplied by the distance each one flew.'], ['What is ASK?', 'Available seat-kilometres is seats offered multiplied by the distance flown.'], ['Is load factor the same for one flight?', 'You can calculate it for one flight too, but this page is designed for aggregate traffic figures.']]
  },
  'crop-irrigation-interval-scheduler': {
    use: 'Enter the net water the crop needs for the season, the net depth you plan to apply each time, your irrigation application efficiency and the number of days in the planning period. Net need is the water the crop must receive after rainfall and other sources are counted, as advised locally.',
    read: 'The calculator shows how many irrigations the season needs, the approximate gap in days between them and the larger gross depth you must actually apply to deliver the net depth. A lower efficiency, for example from a leaky channel or a windy sprinkler day, raises the gross depth and the water you use in total.',
    mistakes: ['Entering gross depth where net depth is asked, which counts the losses twice.', 'Using the same interval in every growth stage. Crops need more water at flowering than at emergence.', 'Following the interval blindly when it rains. Adjust to the weather and to soil moisture.'],
    faq: [['What is application efficiency?', 'It is the share of applied water that reaches the root zone. Drip systems are usually higher than flood irrigation.'], ['Where do I get the seasonal need?', 'Ask the local agriculture office or extension service, who know the crop water requirement for your area.'], ['Is this a full irrigation plan?', 'No. It is a simple planning estimate and does not model soil, rainfall or crop stages.']]
  },
  'weibull-distribution-calculator': {
    use: 'Enter the shape parameter beta and scale parameter eta from your reliability analysis, then the time you are interested in and the time unit. The optional percentile tells you the time by which a chosen share of units has failed. Keep the unit of time the same for eta and t.',
    read: 'Survival is the chance a unit is still working at time t. Failure probability is one minus survival. A shape value below 1 describes a failure rate that falls with time, equal to 1 is a constant failure rate, and above 1 means wear-out where failures become more likely with age. The mean life is the average time to failure under the model.',
    mistakes: ['Mixing hours and days between eta and t.', 'Using parameters fitted from very few failures or from data where many units were still running, without handling censored data in the fit.', 'Reading the model as a guarantee of uptime for one machine.'],
    faq: [['How do I find beta and eta?', 'They come from fitting life test or field failure data, usually with reliability software or a Weibull probability plot.'], ['What does the percentile mean?', 'A 10 percent percentile is the time by which 10 percent of units are expected to have failed, often called B10 life.'], ['Is the hazard value a probability?', 'No. It is a rate per time unit at that moment, so check the unit shown.']]
  },
  'stormwater-peak-flow-rational-method-calculator': {
    use: 'Choose the unit system, then enter the runoff coefficient C, the design rainfall intensity and the catchment area. The rainfall intensity should be for the return period your local rules require, with a duration equal to the time of concentration of the catchment.',
    read: 'The result is the estimated peak runoff flow leaving the catchment. In SI units it is in cubic metres per second. A higher C, for example 0.9 for paved surfaces compared with 0.3 for grass, means more of the rain becomes runoff and the peak flow rises in direct proportion.',
    mistakes: ['Using the Rational Method for a large or complex catchment. It is intended for small areas.', 'Picking an average annual rainfall instead of a design storm intensity.', 'Mixing mm per hour with acres or inches per hour with hectares.'],
    faq: [['What is time of concentration?', 'It is the time water takes to travel from the most distant point of the catchment to the outlet.'], ['Where do I find C values?', 'Local drainage manuals list runoff coefficients by surface type. Use those for design work.'], ['Can I size a pipe with this?', 'It gives a peak flow input only. A drainage engineer must check capacity, detention and local rules.']]
  },
  'absence-percentage-calculator': {
    use: 'Use the first two boxes for the incidence measure: how many workers had at least one absence out of the eligible workers. Use the last two for the time-lost measure: total absence workdays and the scheduled workdays per worker. Use the same period and the same group of workers in every box.',
    read: 'Incidence shows how widespread absence is. Time lost shows how much working time it took. A workplace can have high incidence with short absences and low time lost, or a few long absences that give low incidence but high time lost. Looking at both together gives a better picture than either alone.',
    mistakes: ['Counting weekends or public holidays as scheduled workdays.', 'Including planned leave such as annual holiday in one number but not the other.', 'Comparing teams with different definitions of an absence.'],
    faq: [['Should I include part-time workers?', 'Include them consistently. For time lost, use their actual scheduled days rather than a full-time figure.'], ['Is this a measure of performance?', 'It is an operational statistic. It does not show the reasons for absence and should not be used alone for people decisions.'], ['Which period is best?', 'A full month, quarter or year gives steadier results than a single week.']]
  },
  'steps-to-km-calculator': {
    use: 'Enter your step count and your own average step length in centimetres, plus your usual walking speed if you want a time estimate. For a better result, measure your step length by walking 100 metres at a normal pace, counting the steps and dividing 100 metres by the steps.',
    read: 'The distance is steps multiplied by step length, shown in kilometres, miles and metres. At a 75 cm step, 10,000 steps is about 7.5 km, and about 1,333 steps make one kilometre. A shorter step gives a shorter distance for the same count, so the figure is only as good as the step length you enter.',
    mistakes: ['Using a default step length for everyone. Height, pace and terrain change it.', 'Using the walking step length for a run. Running steps are usually longer.', 'Comparing the count from a phone with one from a watch. They can differ by a few percent.'],
    faq: [['How many steps are in a mile?', 'At a 75 cm step length, about 2,150 steps make a mile. A shorter step needs more.'], ['How long does it take to walk 10,000 steps?', 'At 5 km per hour and a 75 cm step, about 90 minutes, depending on pace.'], ['Is walking 10,000 steps a rule?', 'It is a popular target, not a medical rule. Health guidance focuses on regular activity, so choose a target that suits you.']]
  },
  'meter-converter': {
    use: 'Type a length in metres and read every other unit at once. For a length you only know in another unit, convert it to metres first using the factors in the formula above, or enter its metric equivalent, for example 5 km as 5,000 metres.',
    read: 'Use kilometres for road distances, centimetres and millimetres for small measurements, and feet, inches, yards or miles when you work with plans or products that use those units. Rounded values are fine for everyday use. For engineering or legal documents keep the exact factor and the number of decimals that the document asks for.',
    mistakes: ['Confusing a metre with a yard. A metre is about 9 percent longer.', 'Forgetting that square and cubic units do not convert with the same factor. For areas multiply by the factor twice.', 'Rounding too early in a multi-step calculation. Convert once and round at the end.'],
    faq: [['How many centimetres are in a metre?', 'There are 100 centimetres in one metre.'], ['How many feet is 2 metres?', 'Two metres is about 6.56 feet, which is 6 feet and about 6.7 inches.'], ['How many metres are in a mile?', 'One mile is exactly 1,609.344 metres.']]
  },
  'monthly-budget-planner': {
    use: 'Choose your currency, then fill in your monthly take-home income and every regular cost you can think of. Use real numbers from your bank statement or card bill for the last two or three months rather than guesses. Include costs that are paid once a year by dividing them by twelve, such as insurance premiums, school fees or a festival fund.',
    read: 'The remaining amount is your income minus everything you listed, including savings. A positive number means you have unallocated money that you can assign to a goal, an emergency fund or debt repayment. A negative number means the list is larger than your income for that month, so look first at the flexible spending line and then at the other categories. One common rule of thumb splits take-home pay roughly into 50 percent needs, 30 percent wants and 20 percent savings and debt repayment, but your own numbers and city costs matter more than any rule.',
    mistakes: ['Forgetting small repeating costs such as mobile recharge, subscriptions and bank charges, which add up over a month.', 'Treating savings as whatever is left over. Putting a fixed savings amount in its own line makes it more likely to happen.', 'Mixing gross salary with take-home pay. Use the amount that reaches your account.', 'Not updating the numbers after a salary change, a new loan or a rent increase.'],
    faq: [['Does this save my numbers?', 'No. Everything stays in this browser tab and is cleared when you close or reload the page, so note down the results you want to keep.'], ['How often should I update the budget?', 'Review it once a month, and again whenever your income or a major cost changes.'], ['How much emergency fund should I keep?', 'Many planners suggest three to six months of essential spending, though the right amount depends on how stable your income is.']]
  },
  'claims-triangle-chain-ladder-reserve-calculator': {
    use: 'Enter a cumulative claims triangle with one origin period per line and values separated by commas. Leave only the later, undeveloped cells blank at the end of each line. Use at least two origin periods and two development ages, all on the same paid or incurred basis and valuation date.',
    read: 'The calculator works out a link ratio for each development age from the data, projects each origin period to an ultimate claims amount and subtracts what has been reported so far. The difference is the indicated reserve. Larger link ratios in early ages show claims still developing strongly, and the reserve grows with them.',
    mistakes: ['Entering incremental claims instead of cumulative claims.', 'Mixing paid and incurred figures in the same triangle.', 'Leaving a blank in the middle of a row. Only trailing cells can be empty.'],
    faq: [['What is a link ratio?', 'It is the ratio of cumulative claims at one development age to the previous age, combined across origin periods by volume.'], ['Does this include a tail factor?', 'No. If claims keep developing after the last age you have, a separate tail estimate is needed.'], ['Is the result an official reserve?', 'No. It is a simple indication. An actuary should review it with judgement and other methods.']]
  }
};

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
let changed = 0;
for (const [slug, c] of Object.entries(pages)) {
  const file = path.join(__dirname, '..', 'calculators', slug + '.html');
  if (!fs.existsSync(file)) { console.log('missing', slug); continue; }
  let h = fs.readFileSync(file, 'utf8');
  if (h.includes(MARK) || !h.includes('</main>')) continue;
  const block = '<section class="fc-content" ' + MARK + '><h2>How to use this calculator</h2><p>' + esc(c.use) + '</p>' +
    '<h2>How to read your result</h2><p>' + esc(c.read) + '</p>' +
    '<h2>Common mistakes to avoid</h2><ul>' + c.mistakes.map(m => '<li>' + esc(m) + '</li>').join('') + '</ul>' +
    '<h2>Frequently asked questions</h2>' + c.faq.map(([q, a]) => '<h3>' + esc(q) + '</h3><p>' + esc(a) + '</p>').join('') + '</section>';
  h = h.replace('</main>', block + '</main>');
  fs.writeFileSync(file, h);
  changed++;
}
console.log('Added guidance to ' + changed + ' pages.');
