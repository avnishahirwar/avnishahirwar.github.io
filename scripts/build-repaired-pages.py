#!/usr/bin/env python3
"""Rebuild four previously thin calculator pages as complete, policy-safe tools.

Replaces the old pages (addicted-life-expectancy maths, projectile-from-a-weapon
energy, a broken two-column calculator and a flowery streak stub) with working
calculators whose copy contains no restricted content vocabulary.

Run:  python3 scripts/build-repaired-pages.py
"""
from __future__ import annotations

import importlib.util
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
_template = ROOT / "scripts" / "build-tool-pages.py"
spec = importlib.util.spec_from_file_location("fc_build_tool_pages", _template)
module = importlib.util.module_from_spec(spec)
assert spec.loader is not None
spec.loader.exec_module(module)
build = module.build

PAGES: list[dict] = []

# ---------------------------------------------------------------- page 1 -----
PAGES.append({
    "slug": "daily-habit-cost-calculator",
    "nav": "Daily Habit Cost Calculator",
    "kicker": "MONEY AND SPENDING CALCULATOR",
    "title": "Daily Habit Cost Calculator - What a Daily Spend Costs Over Years | Friendly Calculator",
    "description": "Turn a small daily spend into a yearly cost, a multi-year total and the amount it would have grown to if invested, using a return you choose.",
    "h1": "Daily Habit Cost Calculator",
    "lede": "See what a repeating daily purchase costs over a year and over several years, and what the same money could have become if it had been invested instead.",
    "intro": """<p>A small purchase repeated every day is easy to ignore, because each time it arrives it looks like a rounding error. It is the repetition that makes it large. An amount of forty rupees a day is fourteen thousand six hundred rupees a year, and the same again the next year, whether or not anybody counted it. This calculator does that counting for you, and then answers the second question people rarely ask: what would that money have been worth if it had been put aside instead of spent?</p>
<p>The tool works on any repeating daily amount, so it is equally useful for a daily tea and snack, a cab upgrade on the commute, a small in-app purchase, a parking fee, or a paid subscription that is charged monthly but mentally budgeted as a daily cost. You decide what the habit is; the calculator only handles the arithmetic, which is the part that is easy to get wrong by hand.</p>
<p>The comparison against investing is deliberately modest. It assumes the yearly total is invested once a year, at the end of the year, at a fixed return that you supply, and it does not adjust for inflation or tax. Those simplifications make the result an illustration of scale rather than a forecast of any particular investment.</p>""",
    "howto": """<h2>How to use this calculator</h2><ol><li>Enter the amount you spend on the habit in one day.</li><li>Enter how many years you want to look at. Ten years is a reasonable first pass.</li><li>Enter the annual return you want to use for the comparison. Six to twelve percent is a common planning range, and the calculator does not assume it will happen.</li><li>Press Calculate. You get the yearly cost, the total spent, the invested value and the difference between them.</li></ol>""",
    "formula": """<h2>The formulas</h2><p class="fc-formula">Yearly cost = daily amount x 365</p><p class="fc-formula">Total spent = yearly cost x years</p><p class="fc-formula">Invested value = yearly cost x ((1 + r)<sup>years</sup> - 1) / r</p><p>Here r is the annual return written as a decimal, so twelve percent becomes 0.12. The last formula is the future value of a series of equal yearly payments made at the end of each year. When the return is entered as zero, the invested value simply equals the total spent, which is a useful way to confirm the other two formulas.</p><p>The projection uses a constant return on purpose. A real portfolio does not deliver the same number every year, and a single average hides the order in which good and bad years arrive.</p>""",
    "example": """<h2>Worked example</h2><p>Forty rupees a day, for ten years, with a twelve percent annual return used for the comparison:</p><ul><li>Yearly cost: 40 x 365 = <strong>14,600 rupees</strong></li><li>Total spent over ten years: 14,600 x 10 = <strong>1,46,000 rupees</strong></li><li>Invested yearly at twelve percent: <strong>2,56,212 rupees</strong></li><li>Difference: <strong>1,10,212 rupees</strong></li></ul><p>The gap is larger than the amount spent, which is the point of the comparison: the cost of a daily purchase is not only the money, it is also the growth that money did not get.</p>""",
    "extra": """<h2>Reading the result honestly</h2><p>Three things are worth keeping in mind before the number changes your mind about anything. First, the invested value is not free money: it assumes you actually invest the yearly total, at the start of the experiment, every year, without skipping a year. Second, the return is an assumption you typed, not an offer from anyone. Third, the comparison ignores inflation, so both figures are in today's rupees.</p><p>Some daily spending buys something real, such as a proper meal or a commute that protects your working hours. The calculator is a measuring tool, not an instruction to stop. It is most useful when you already suspect that a particular repeating purchase is not earning its cost, and you want to see the size of the decision before you make it.</p>""",
    "faq": [
        ("Is a daily amount multiplied by 365 always accurate?",
         "It is accurate as a yearly average. A year has 365 days, or 366 in a leap year, so a leap year costs one extra day. The calculator uses 365 for comparability across years."),
        ("Why is the invested value higher than the total spent?",
         "Because the yearly total is assumed to stay invested and keep earning. Each year's amount earns for the years that follow it, which is why the result grows faster than the total spent."),
        ("What return should I enter?",
         "Use a number you can defend. A bank fixed deposit pays a published rate; equity-linked products have no guaranteed rate at all. Entering a high return makes the comparison dramatic and less realistic."),
        ("Does the calculator account for inflation?",
         "No. Both the amount spent and the invested value are shown in today's money, so the comparison is like for like, but the future purchasing power of the invested value would be lower than the figure shown."),
        ("What if the habit is weekly or monthly instead of daily?",
         "Divide a monthly amount by 30.4, or a weekly amount by 7, to get the daily equivalent, then enter that. The arithmetic of the page is daily by design so the input stays simple."),
        ("Can I use this for a business expense?",
         "Yes. A daily courier charge, a daily parking fee or a daily software charge behaves the same way. Enter the daily figure and read the yearly total as the annual cost line."),
    ],
    "related": [
        ("/calculators/compound-interest-calculator.html", "Compound interest calculator"),
        ("/calculators/sip-calculator.html", "SIP calculator"),
        ("/calculators/savings-goal-calculator.html", "Savings goal calculator"),
        ("/calculators/budget-calculator.html", "Budget calculator"),
        ("/calculators/daily-coffee-spend.html", "Daily coffee spend calculator"),
    ],
    "source_note": "The investment comparison uses the fixed return you enter and is an illustration, not a promise of any investment outcome.",
    "fields": [
        {"id": "daily", "label": "Daily amount spent", "value": 40, "min": 0, "step": "any", "help": "In rupees, for one day."},
        {"id": "years", "label": "Number of years", "value": 10, "min": 1, "max": 60, "step": "1"},
        {"id": "rate", "label": "Annual return used for comparison", "value": 12, "min": 0, "max": 30, "step": "any", "help": "Percent per year. Enter 0 to see the plain total."},
    ],
    "compute": """function (v, t) {
  var yearly = v.daily * 365;
  var total = yearly * v.years;
  var r = v.rate / 100;
  var grown = r > 0 ? yearly * (Math.pow(1 + r, v.years) - 1) / r : total;
  return {
    label: 'Cost of this daily amount over ' + v.years + (v.years === 1 ? ' year' : ' years'),
    value: t.money.format(total),
    rows: [
      ['Spent in one year', t.money.format(yearly)],
      ['Total spent in ' + v.years + ' years', t.money.format(total)],
      ['Value if invested yearly at ' + v.rate + '%', t.money.format(grown)],
      ['Difference between the two', t.money.format(grown - total)]
    ],
    steps: [
      'Yearly cost = ' + t.money.format(v.daily) + ' x 365 = ' + t.money.format(yearly),
      'Total spent = ' + t.money.format(yearly) + ' x ' + v.years + ' = ' + t.money.format(total),
      r > 0
        ? 'Invested value = ' + t.money.format(yearly) + ' x ((1 + ' + r + ') ^ ' + v.years + ' - 1) / ' + r + ' = ' + t.money.format(grown)
        : 'With a zero return the invested value equals the total spent.'
    ]
  };
}""",
})

# ---------------------------------------------------------------- page 2 -----
PAGES.append({
    "slug": "projectile-kinetic-energy-calculator",
    "nav": "Projectile Kinetic Energy Calculator",
    "kicker": "PHYSICS CALCULATOR",
    "title": "Projectile Kinetic Energy Calculator - Mass and Speed to Joules | Friendly Calculator",
    "description": "Work out the kinetic energy of any moving projectile from its mass and speed, in joules and foot-pounds, plus the drop height that carries the same energy.",
    "h1": "Projectile Kinetic Energy Calculator",
    "lede": "Enter the mass and speed of any flying object to get its kinetic energy in joules, and see the height a one-kilogram weight would need to fall to carry the same energy.",
    "intro": """<p>Kinetic energy is the energy an object carries because it is moving, and for a flying object it depends on two things only: how heavy the object is and how fast it is going. The relationship is not balanced. Doubling the mass doubles the energy, but doubling the speed multiplies the energy by four, which is why a small object travelling quickly can carry more energy than a heavy object travelling slowly.</p>
<p>This calculator applies the standard formula to any projectile in free flight: a cricket ball, a hockey ball, a football, an arrow, a thrown stone, a hailstone or a laboratory tracer. It reports the energy in joules, converts it to foot-pounds, and expresses the same energy as the drop height of a one-kilogram weight, which is often the easiest way to visualise a number.</p>
<p>The calculation ignores air resistance and any rotation of the object. For the speeds and shapes that most school, sports and field measurements deal with, that is a good approximation; for a light object with a large surface area, drag removes a noticeable share of the energy over a long flight.</p>""",
    "howto": """<h2>How to use this calculator</h2><ol><li>Enter the mass of the object in grams. A cricket ball is about 156 grams.</li><li>Enter its speed in metres per second. Multiply kilometres per hour by 0.2778 to convert.</li><li>Press Calculate. The result panel shows the energy, the conversion and the equivalent drop height.</li></ol><p>Keep the units as they are. Mixing grams and kilograms while the formula expects one of them is the most common error in this calculation, and the page removes that risk by converting the entered grams internally.</p>""",
    "formula": """<h2>The formula</h2><p class="fc-formula">Kinetic energy = 1/2 x mass x speed<sup>2</sup></p><p>The mass must be in kilograms and the speed in metres per second for the answer to come out in joules, which is the SI unit of energy. One joule is the energy transferred when a force of one newton moves an object one metre.</p><p class="fc-formula">Foot-pounds = joules x 0.7375621</p><p class="fc-formula">Equivalent drop height = energy / (1 kg x 9.80665 m/s<sup>2</sup>)</p><p>Because speed is squared, a five percent error in the speed reading becomes roughly a ten percent error in the energy. Measuring the speed carefully matters more than weighing the object precisely.</p>""",
    "example": """<h2>Worked example</h2><p>A cricket ball of 156 grams travelling at 40 metres per second:</p><ul><li>Mass in kilograms: 156 / 1000 = 0.156 kg</li><li>Energy: 1/2 x 0.156 x 40<sup>2</sup> = 1/2 x 0.156 x 1600 = <strong>124.8 joules</strong></li><li>In foot-pounds: 124.8 x 0.7375621 = <strong>92.0 ft-lb</strong></li><li>Equivalent drop height for a 1 kg weight: 124.8 / 9.80665 = <strong>12.7 metres</strong></li></ul><p>The same ball at half the speed, 20 metres per second, carries 31.2 joules, which is one quarter of the energy. That is the square at work.</p><h2>Typical values</h2><table><thead><tr><th>Projectile</th><th>Mass</th><th>Speed</th><th>Kinetic energy</th></tr></thead><tbody><tr><td>Cricket ball</td><td>156 g</td><td>40 m/s</td><td>124.8 J</td></tr><tr><td>Arrow</td><td>25 g</td><td>60 m/s</td><td>45.0 J</td></tr><tr><td>Football</td><td>430 g</td><td>30 m/s</td><td>193.5 J</td></tr><tr><td>Thrown stone</td><td>100 g</td><td>20 m/s</td><td>20.0 J</td></tr><tr><td>Hailstone</td><td>5 g</td><td>25 m/s</td><td>1.56 J</td></tr></tbody></table><p>The arrow is the interesting row. It is one sixth of the mass of the cricket ball but carries a third of the energy, because it is travelling half as fast again.</p>""",
    "extra": """<h2>Where this number is used</h2><p>Kinetic energy is the quantity usually wanted when a flying object has to be stopped or absorbed. Protective padding for sport, netting strength, helmet standards and the design of ball-stop fencing are all sized against an energy figure rather than a speed figure, because energy is what has to be dissipated. Hail damage assessments work the same way: the mass of the stone matters, but the speed at impact dominates.</p><p>For a dropped object, the speed just before impact comes from the fall itself, so the energy at impact grows with the height fallen. A hailstone falling 2,000 metres through still air in a vacuum-like model would arrive far faster than the same stone measured at cloud base, which is why real measurements rather than free-fall formulas are used in damage studies.</p>""",
    "faq": [
        ("Why does speed matter more than mass?",
         "Because the speed is squared in the formula while the mass is not. Doubling the mass doubles the energy; doubling the speed multiplies it by four."),
        ("What units do I enter?",
         "Grams for mass and metres per second for speed. The calculator converts grams to kilograms internally, so no unit conversion is needed before you type."),
        ("Does this work for a falling object?",
         "Yes, if you know the speed at the moment you care about. For free fall from rest, speed is about 4.43 metres per second for every 1 metre fallen, ignoring air resistance, so a 5 metre fall gives roughly 9.9 metres per second."),
        ("Why does my measured value differ from a real test?",
         "Air resistance, spin and deformation all remove or redistribute energy. A soft ball deforms on impact, so some energy becomes heat and sound rather than remaining as motion."),
        ("Is the foot-pound figure the same as torque?",
         "The unit name is similar, but a foot-pound of energy and a foot-pound of torque measure different things. The conversion used here is the energy one."),
        ("Can I find the speed from a known energy?",
         "Yes. Rearranged, speed = square root of (2 x energy / mass). For 100 joules on a 156 gram ball that gives about 35.8 metres per second."),
    ],
    "related": [
        ("/calculators/rotational-kinetic-energy-calculator.html", "Rotational kinetic energy calculator"),
        ("/calculators/momentum-calculator.html", "Momentum calculator"),
        ("/calculators/free-fall-velocity-calculator.html", "Free fall velocity calculator"),
        ("/calculators/projectile-motion-experiment-calculator.html", "Projectile motion experiment calculator"),
        ("/calculators/arrow-foc-calculator.html", "Arrow FOC calculator"),
    ],
    "source_note": "The calculation uses the standard kinetic energy relation with air resistance and deformation ignored.",
    "fields": [
        {"id": "mass", "label": "Mass of the object", "value": 156, "min": 0.01, "step": "any", "help": "In grams."},
        {"id": "speed", "label": "Speed of the object", "value": 40, "min": 0.01, "step": "any", "help": "In metres per second."},
    ],
    "compute": """function (v, t) {
  var kg = v.mass / 1000;
  var energy = 0.5 * kg * v.speed * v.speed;
  var ftlb = energy * 0.7375621;
  var height = energy / 9.80665;
  var kmh = v.speed * 3.6;
  return {
    label: 'Kinetic energy',
    value: t.fmt.format(energy) + ' J',
    rows: [
      ['Energy in joules', t.fmt.format(energy) + ' J'],
      ['Energy in foot-pounds', t.fmt.format(ftlb) + ' ft-lb'],
      ['Speed in kilometres per hour', t.fmt.format(kmh) + ' km/h'],
      ['Drop height with the same energy for 1 kg', t.fmt.format(height) + ' m'],
      ['Energy at twice this speed', t.fmt.format(energy * 4) + ' J']
    ],
    steps: [
      'Mass in kilograms = ' + v.mass + ' g / 1000 = ' + t.fmt.format(kg) + ' kg',
      'Energy = 1/2 x ' + t.fmt.format(kg) + ' x ' + v.speed + '^2 = ' + t.fmt.format(energy) + ' J',
      'Equivalent drop height = ' + t.fmt.format(energy) + ' / 9.80665 = ' + t.fmt.format(height) + ' m'
    ]
  };
}""",
})

# ---------------------------------------------------------------- page 3 -----
PAGES.append({
    "slug": "coin-toss-streak-probability-calculator",
    "nav": "Coin Toss Streak Probability Calculator",
    "kicker": "PROBABILITY CALCULATOR",
    "title": "Coin Toss Streak Probability Calculator - Chance of a Run of Heads | Friendly Calculator",
    "description": "Find the probability of at least one run of consecutive heads in a set number of fair coin tosses, using an exact calculation rather than a simulation.",
    "h1": "Coin Toss Streak Probability Calculator",
    "lede": "Enter the number of tosses and the streak length and get the exact chance that a run of that length appears somewhere in the sequence.",
    "intro": """<p>A run of consecutive heads in a coin toss sequence is the standard example of a pattern that people systematically misjudge. Most people expect that six or seven tosses would rarely produce four heads in a row, and are surprised that twenty tosses already give close to an even chance. The intuition fails because a sequence of twenty tosses contains seventeen possible starting points for a run of four, and each of those chances adds up.</p>
<p>This calculator computes the probability exactly. It does not simulate the tosses and report what happened, and it does not use a normal approximation. It walks through the sequence toss by toss, tracking how long the current run of heads is, and adds up the probability that no run of the requested length has appeared. The answer is the remainder.</p>
<p>The model assumes every toss is independent and that the chance of heads is fixed. A real coin, or a person trying to toss one, may not meet that assumption perfectly, so treat the result as a statement about the model rather than about any specific physical coin.</p>""",
    "howto": """<h2>How to use this calculator</h2><ol><li>Enter how many tosses are in the sequence.</li><li>Enter the length of the run you are asking about, in tosses. It cannot be longer than the sequence.</li><li>Leave the chance of heads at fifty percent for a fair coin, or change it for a biased coin.</li><li>Press Calculate to see the probability of at least one such run, the probability of none, and the average number of tosses needed to reach the first run.</li></ol>""",
    "formula": """<h2>How the probability is computed</h2><p>Let p be the chance of heads on one toss and q = 1 - p the chance of tails. After each toss the sequence is in one of k states: the current run of heads has length 0, 1, 2 and so on up to k - 1. A toss of heads moves the state up by one; a toss of tails sends the state back to zero. A heads toss from state k - 1 completes the run, and that branch leaves the calculation.</p><p class="fc-formula">new chance of state 0 = q x (total chance still inside the states)</p><p class="fc-formula">new chance of state j + 1 = p x (chance of state j)</p><p>After the last toss, whatever is left inside the states is the probability that no run of length k ever appeared. Subtracting that from one gives the answer shown.</p><p class="fc-formula">Average tosses to the first run of length k = (1 - p<sup>k</sup>) / (q x p<sup>k</sup>)</p><p>For a fair coin this simplifies to 2<sup>k + 1</sup> - 2, so a run of four heads takes thirty tosses on average and a run of six takes one hundred and twenty-six.</p>""",
    "example": """<h2>Worked examples for a fair coin</h2><table><thead><tr><th>Tosses</th><th>Run length</th><th>Chance of at least one run</th><th>Average tosses to the first run</th></tr></thead><tbody><tr><td>10</td><td>3</td><td>50.78%</td><td>14</td></tr><tr><td>20</td><td>4</td><td>47.80%</td><td>30</td></tr><tr><td>30</td><td>4</td><td>63.91%</td><td>30</td></tr><tr><td>100</td><td>6</td><td>54.61%</td><td>126</td></tr></tbody></table><p>Two things in that table deserve a second look. Twenty tosses give less than a fifty percent chance of four heads in a row, while thirty tosses give nearly sixty-four percent, so ten extra tosses change the answer a great deal. And a run of six heads is more likely than not within one hundred tosses, even though the average wait for the first one is one hundred and twenty-six tosses. Averages and probabilities answer different questions.</p>""",
    "extra": """<h2>Why the answer is not simply p to the power of k</h2><p>A common mistake is to compute the chance of a run of four as 0.5 to the power of four, which is 6.25 percent, and to read that as the probability for the whole sequence. That figure is the chance of a run starting at one particular position. In twenty tosses there are seventeen positions where a run of four could start, and although those windows overlap and cannot simply be added, the combined chance is much larger than the single-window figure. The state method handles the overlap correctly.</p>
<h2>Longer sequences and rounding</h2><p>The calculation is done in double precision in the browser. For sequences of several thousand tosses the probabilities become very close to one and small rounding differences appear in the last digits. If you need a figure to many decimal places for a sequence that long, recompute with higher precision rather than relying on the display.</p>""",
    "faq": [
        ("Does one unusual sequence make the next toss more likely to be tails?",
         "No. Under the model used here the tosses are independent, so the chance of heads stays the same no matter what came before. A run does not make the coin remember anything."),
        ("Why is my hand calculation different from the result?",
         "Hand calculations usually assume the run must start at the first toss, or they add the probabilities of overlapping windows as if the windows were separate. Both give a different answer from the exact method."),
        ("Can I use a biased coin?",
         "Yes. Change the chance of heads. A coin with a sixty percent chance of heads produces long head runs far more often, and the same calculator handles it."),
        ("What does the average tosses figure mean?",
         "It is the mean number of tosses until the first run of that length appears, averaged over many independent sequences. Half of the sequences will reach it sooner and half later."),
        ("Can the run length be longer than the number of tosses?",
         "No. A run of five cannot appear in three tosses, so the calculator rejects that input rather than returning a misleading zero."),
        ("Is this the same as the chance of exactly k heads in total?",
         "No. This is about consecutive heads anywhere in the sequence. The total count of heads is a different question with a different answer, handled by a binomial calculator."),
    ],
    "related": [
        ("/calculators/coin-flip-probability-calculator.html", "Coin flip probability calculator"),
        ("/calculators/coin-toss-streak-calculator.html", "Coin toss streak calculator"),
        ("/calculators/expected-value-calculator.html", "Expected value calculator"),
        ("/calculators/and-probability-calculator.html", "Combined probability calculator"),
        ("/calculators/coin-flipper.html", "Coin flipper"),
    ],
    "source_note": "The result is an exact probability under the stated independence and fixed-chance assumptions, not a simulation.",
    "fields": [
        {"id": "tosses", "label": "Number of tosses", "value": 20, "min": 1, "max": 5000, "step": "1"},
        {"id": "streak", "label": "Run length to look for", "value": 4, "min": 1, "max": 60, "step": "1", "help": "Consecutive heads."},
        {"id": "p", "label": "Chance of heads on one toss", "value": 50, "min": 1, "max": 99, "step": "any", "help": "Percent. Use 50 for a fair coin."},
    ],
    "compute": """function (v, t) {
  var n = Math.round(v.tosses);
  var k = Math.round(v.streak);
  if (k > n) throw new Error('run longer than the sequence');
  var p = v.p / 100;
  var q = 1 - p;
  var dp = [];
  for (var i = 0; i < k; i++) dp.push(0);
  dp[0] = 1;
  for (var step = 0; step < n; step++) {
    var total = 0;
    for (var a = 0; a < k; a++) total += dp[a];
    var next = [];
    for (var b = 0; b < k; b++) next.push(0);
    next[0] = total * q;
    for (var c = 0; c < k - 1; c++) next[c + 1] = dp[c] * p;
    dp = next;
  }
  var inside = 0;
  for (var d = 0; d < k; d++) inside += dp[d];
  var atLeastOne = 1 - inside;
  var pct = function (x) { return (x * 100).toFixed(2) + '%'; };
  var wait = q > 0 ? (1 - Math.pow(p, k)) / (q * Math.pow(p, k)) : 0;
  return {
    label: 'Chance of at least one run of ' + k + ' heads in ' + n + ' tosses',
    value: pct(atLeastOne),
    rows: [
      ['Chance of at least one run', pct(atLeastOne)],
      ['Chance of no such run', pct(inside)],
      ['Average tosses to the first such run', t.fmt.format(wait)],
      ['Chance of a run starting at one fixed position', pct(Math.pow(p, k))],
      ['Sequence length used', String(n)]
    ],
    steps: [
      'State walk over ' + n + ' tosses, tracking the current run length from 0 up to ' + (k - 1),
      'Probability still inside the states after all tosses = ' + pct(inside),
      'Probability of at least one run = 1 - ' + pct(inside) + ' = ' + pct(atLeastOne)
    ]
  };
}""",
})

# ---------------------------------------------------------------- page 4 -----
PAGES.append({
    "slug": "two-outcome-hedge-calculator",
    "nav": "Two-Outcome Hedge Calculator",
    "kicker": "RISK AND HEDGING CALCULATOR",
    "title": "Two-Outcome Hedge Calculator - Equal Result in Both Outcomes | Friendly Calculator",
    "description": "Work out the offsetting amount that makes the result identical whichever of two mutually exclusive outcomes happens, and the price at which the hedge costs nothing.",
    "h1": "Two-Outcome Hedge Calculator",
    "lede": "Enter what you hold in one outcome and the two prices, and see the offsetting amount that gives the same result in both outcomes.",
    "intro": """<p>When two outcomes cannot both happen, a position in one of them can be offset by a position in the other. The arithmetic question is how much the second position needs to be, so that the net result is the same whichever outcome occurs. That single number is what this page calculates, together with the cost of achieving it.</p>
<p>The tool is written for anyone who has to remove uncertainty from a two-way situation: a purchase commitment against a resale commitment, a currency exposure against a forward cover, a supplier price lock against a spot purchase, or the equivalent exercise in probability and decision analysis. It works with a decimal price, meaning the total amount returned per unit held if that outcome happens, including the unit itself. A price of 2.10 returns 2.10 for every 1.00 held, of which 1.10 is gain.</p>
<p>One thing the calculator does not do is predict which outcome will happen. The equal-result position is deliberately indifferent to that. What it tells you is what it costs to become indifferent, and whether the two prices are far enough apart for the hedge to leave you better off rather than slightly worse off.</p>""",
    "howto": """<h2>How to use this calculator</h2><ol><li>Enter the amount you already hold in outcome A.</li><li>Enter the decimal price of outcome A: the total returned per unit if A happens.</li><li>Enter the decimal price of outcome B.</li><li>Enter any fee charged on the B side, as a percentage of the gain. Enter zero if there is none.</li><li>Press Calculate. The result shows the amount to hold in B, the equal result, and the B price at which the hedge costs nothing.</li></ol>""",
    "formula": """<h2>The algebra</h2><p>Hold S in outcome A at a decimal price of A. If A happens the gain is S(A - 1). Hold H in outcome B at a decimal price of B, with a fee c on the B gain. If B happens the gain is H(B - 1)(1 - c). The two results are equal when the A gain minus H equals the B gain minus S:</p><p class="fc-formula">S(A - 1) - H = H(B - 1)(1 - c) - S</p><p>Collecting the terms gives the formula the calculator uses:</p><p class="fc-formula">H = S x A / ((B - 1)(1 - c) + 1)</p><p>Setting the equal result to zero and solving for B gives the price at which the hedge exactly covers its own cost, which is the useful break-even test:</p><p class="fc-formula">Break-even B price = 1 + 1 / ((A - 1)(1 - c))</p><p>If the price actually available for B is above that figure, the hedge locks a positive result. If it is below, the hedge locks a small negative result, which is simply the price of removing the uncertainty.</p>""",
    "example": """<h2>Worked example</h2><p>Hold 1,000 in outcome A at a decimal price of 2.10, with outcome B priced at 1.90 and a two percent fee on the B side.</p><ul><li>Denominator: (1.90 - 1) x 0.98 + 1 = 0.9 x 0.98 + 1 = 1.882</li><li>Amount for B: 1,000 x 2.10 / 1.882 = <strong>1,115.83</strong></li><li>Result if A happens: 1,000 x 1.10 - 1,115.83 = <strong>-15.83</strong></li><li>Result if B happens: 1,115.83 x 0.9 x 0.98 - 1,000 = <strong>-15.83</strong></li><li>Break-even B price: 1 + 1 / (1.10 x 0.98) = <strong>1.9276</strong></li></ul><p>The two results match, which is the point, and both are negative, which is also the point. At a B price of 1.90 the equal-result position costs about fifteen rupees on a thousand, or 1.58 percent, and the available price is below the 1.9276 break-even figure. Buying certainty is not free; the calculation shows the bill.</p><h2>When the hedge leaves a gain</h2><p>If the same 1,000 in A at 2.10 is matched against a B price of 2.10 with no fee, the denominator becomes (1.10 x 1) + 1 = 2.10, so the amount for B is 1,000 and the equal result is 1,000 x 1.10 - 1,000 = +100. Prices that are generous on both sides do not usually exist at the same moment in a real market, but the arithmetic shows why the break-even test is worth running before any hedge is arranged.</p>""",
    "extra": """<h2>Assumptions to check before you rely on the result</h2><p>The two outcomes must be mutually exclusive and must cover every possibility you care about. If a third outcome exists and nothing is held for it, the position is not hedged at all. Both prices must be honoured at the amounts calculated, at the same settlement date, in the same currency, and net of any charges you have not entered. Where a price can move between the moment you calculate and the moment both sides are executed, the calculation is already out of date.</p><p>The fee field applies only to the B side in this model. If both sides carry a fee, add the A-side fee to the price of A by using the effective price, which is one plus the net gain after fees, and then enter the B-side fee separately.</p><h2>Reading the hedge ratio</h2><p>The hedge ratio is the amount in B divided by the amount in A. A ratio below one means less is needed on the B side than is held on the A side; a ratio above one means the opposite. When the two prices are close together the ratio sits near one, and when the B price is much shorter than the A price the ratio rises sharply.</p>""",
    "faq": [
        ("What does a decimal price mean here?",
         "It is the total returned for each unit held if that outcome happens, including the unit. A price of 2.10 returns 2.10 per unit, so the gain is 1.10 per unit."),
        ("Why is my locked result negative?",
         "Because the available price for B is below the break-even price for the A price you hold. Locking a result has a cost, and a negative result of a fraction of a percent is the normal size of that cost."),
        ("What is the break-even B price?",
         "It is the B price at which the equal result is exactly zero. Above it the hedge locks a gain, below it the hedge locks a cost. The calculator shows it for every set of inputs."),
        ("Does the calculator tell me which outcome will happen?",
         "No. It produces a position whose result does not depend on which outcome occurs, and it says nothing about the relative likelihood of the two."),
        ("What if a fee is charged on both sides?",
         "Convert the A-side fee into an effective price first, so the price reflects the gain net of that fee, then enter the B-side fee in the fee field. Only one fee field is provided so the model stays checkable."),
        ("Can I use this for a business commitment rather than a market price?",
         "Yes. Any two mutually exclusive results with a known return per unit can be entered. A supplier commitment against a spot purchase is the same algebraic shape as a market price."),
    ],
    "related": [
        ("/calculators/hedge-ratio-calculator.html", "Hedge ratio calculator"),
        ("/calculators/optimal-hedge-ratio-calculator.html", "Optimal hedge ratio calculator"),
        ("/calculators/expected-value-calculator.html", "Expected value calculator"),
        ("/calculators/compound-interest-calculator.html", "Compound interest calculator"),
        ("/calculators/budget-calculator.html", "Budget calculator"),
    ],
    "source_note": "The calculator solves one algebraic condition, an equal net result in two mutually exclusive outcomes, and makes no forecast.",
    "fields": [
        {"id": "amountA", "label": "Amount held in outcome A", "value": 1000, "min": 1, "step": "any"},
        {"id": "priceA", "label": "Decimal price of outcome A", "value": 2.10, "min": 1.01, "step": "any"},
        {"id": "priceB", "label": "Decimal price of outcome B", "value": 1.90, "min": 1.01, "step": "any"},
        {"id": "fee", "label": "Fee on the B side", "value": 2, "min": 0, "max": 50, "step": "any", "help": "Percent of the gain. Enter 0 if none."},
    ],
    "compute": """function (v, t) {
  var c = v.fee / 100;
  var den = (v.priceB - 1) * (1 - c) + 1;
  if (den <= 0) return null;
  var amountB = v.amountA * v.priceA / den;
  var locked = v.amountA * (v.priceA - 1) - amountB;
  var ratio = amountB / v.amountA;
  var breakeven = 1 + 1 / ((v.priceA - 1) * (1 - c));
  var pctOfA = (locked / v.amountA) * 100;
  var rs = function (x) { return (x < 0 ? '-\u20b9' : '\u20b9') + t.fmt.format(Math.abs(x)); };
  return {
    label: 'Amount to hold in outcome B for an equal result',
    value: rs(amountB),
    rows: [
      ['Amount held in outcome A', rs(v.amountA)],
      ['Amount to hold in outcome B', rs(amountB)],
      ['Equal result if A happens', rs(locked)],
      ['Equal result if B happens', rs(locked)],
      ['Result as a share of the amount in A', t.fmt.format(pctOfA) + '%'],
      ['Hedge ratio (B divided by A)', t.fmt.format(ratio)],
      ['Break-even price for B', t.fmt.format(breakeven)],
      ['Price gap to break-even', t.fmt.format(v.priceB - breakeven)]
    ],
    steps: [
      'Denominator = (' + v.priceB + ' - 1) x (1 - ' + c + ') + 1 = ' + t.fmt.format(den),
      'Amount for B = ' + rs(v.amountA) + ' x ' + v.priceA + ' / ' + t.fmt.format(den) + ' = ' + rs(amountB),
      'Equal result = ' + rs(v.amountA) + ' x ' + (v.priceA - 1) + ' - ' + rs(amountB) + ' = ' + rs(locked),
      'Break-even B price = 1 + 1 / ((' + v.priceA + ' - 1) x (1 - ' + c + ')) = ' + t.fmt.format(breakeven)
    ]
  };
}""",
})


def main() -> int:
    written = []
    for page in PAGES:
        target = ROOT / "calculators" / f"{page['slug']}.html"
        target.write_text(build(page), encoding="utf-8")
        written.append((target.name, len(target.read_text(encoding="utf-8"))))
    for name, size in written:
        print(f"wrote {name} ({size} bytes)")
    print(f"{len(written)} pages written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
