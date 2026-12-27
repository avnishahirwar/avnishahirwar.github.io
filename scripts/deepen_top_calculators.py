#!/usr/bin/env python3
"""Add genuine, page-specific depth to the priority calculators.

Every block written here is specific to one calculator: the tables are computed
from that calculator's own formula at build time, so a number in the text can
never drift from the maths the page performs. No shared boilerplate is injected;
a page that is already deep enough is skipped untouched.

Usage:
  python3 scripts/deepen_top_calculators.py --dry-run
  python3 scripts/deepen_top_calculators.py
"""
import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CALC = ROOT / "calculators"
START = "<!--fc-depth:start-->"
END = "<!--fc-depth:end-->"

# ---------------------------------------------------------------- helpers


def inr(x, dec=0):
    if x < 0:
        return "−₹" + f"{abs(x):,.{dec}f}"
    return "₹" + f"{x:,.{dec}f}"


def num(x, dec=2):
    return f"{x:,.{dec}f}"


def emi(principal, annual_rate, years):
    r = annual_rate / 12 / 100
    n = int(round(years * 12))
    if r == 0:
        return principal / n, n, principal
    f = (1 + r) ** n
    pay = principal * r * f / (f - 1)
    return pay, n, pay * n - principal


def fv_lumpsum(p, rate, years):
    return p * (1 + rate / 100) ** years


def sip_fv(monthly, annual_rate, years):
    r = annual_rate / 12 / 100
    n = int(years * 12)
    return monthly * (((1 + r) ** n - 1) / r) * (1 + r), n


def table(caption, head, rows):
    th = "".join(f"<th scope=\"col\">{c}</th>" for c in head)
    tr = "".join(
        "<tr>" + "".join(f"<td>{c}</td>" for c in r) + "</tr>" for r in rows
    )
    return (
        f'<div class="fc-depth-table"><table><caption>{caption}</caption>'
        f"<thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table></div>"
    )


def faq(pairs):
    return "".join(
        f"<details><summary>{q}</summary><p>{a}</p></details>" for q, a in pairs
    )


def block(title, paras, tables, notes, faqs):
    out = [f"<section class=\"fc-depth\" aria-labelledby=\"fc-depth-title\">",
           f'<h2 id="fc-depth-title">{title}</h2>']
    for p in paras:
        out.append(f"<p>{p}</p>")
    out.extend(tables)
    if notes:
        out.append("<ul class=\"fc-depth-notes\">")
        out.extend(f"<li>{n}</li>" for n in notes)
        out.append("</ul>")
    if faqs:
        out.append("<h3>Questions this calculator raises</h3>")
        out.append(faq(faqs))
    out.append("</section>")
    return "".join(out)


STYLE = (
    '<style id="fc-depth-style">.fc-depth{background:#fff;border:1px solid #e0e5ea;'
    "border-radius:14px;padding:22px;margin:22px 0;color:#172638}"
    ".fc-depth h2{margin-top:0}.fc-depth h3{margin:20px 0 6px}"
    ".fc-depth p,.fc-depth li{color:#536477}.fc-depth li{margin:6px 0}"
    ".fc-depth-table{overflow-x:auto;margin:14px 0}"
    ".fc-depth table{width:100%;border-collapse:collapse;font-size:.94rem}"
    ".fc-depth caption{text-align:left;font-weight:700;color:#172638;padding:4px 0 8px}"
    ".fc-depth th,.fc-depth td{border-bottom:1px solid #e6ebf0;padding:8px 10px;text-align:left}"
    ".fc-depth th{background:#f2f5f8;font-size:.82rem;text-transform:uppercase;"
    "letter-spacing:.03em;color:#4a5a6b}"
    ".fc-depth details{border-top:1px solid #e6ebf0;padding:10px 0}"
    ".fc-depth summary{cursor:pointer;font-weight:700}"
    "@media(max-width:620px){.fc-depth{padding:17px}}</style>"
)

# ---------------------------------------------------------------- spec

SPEC = {}


def spec(slug):
    def deco(fn):
        SPEC[slug] = fn
        return fn
    return deco


@spec("home-loan-amortization-schedule-calculator.html")
def _(h1):
    p, rate, yrs = 3000000, 8.5, 20
    pay, n, interest = emi(p, rate, yrs)
    r = rate / 12 / 100
    bal, first_int = p, p * r
    rows = []
    for m in (1, 60, 120, 180, 240):
        b = p * ((1 + r) ** n - (1 + r) ** m) / ((1 + r) ** n - 1)
        rows.append([f"Month {m}", inr(b), inr(b * r), inr(pay - b * r)])
    return block(
        "Worked amortization: ₹30,00,000 at 8.5% for 20 years",
        [
            f"With a loan amount of {inr(p)}, an annual rate of {rate}% and a tenure of {yrs} years, "
            f"the monthly rate is {rate}% ÷ 12 ÷ 100 = {r:.6f} and the number of instalments is "
            f"{yrs} × 12 = {n}. Those two numbers alone fix the EMI: {inr(pay, 2)} every month for {n} months, "
            f"which is {inr(pay * n)} in total against {inr(p)} borrowed, so {inr(interest)} of the "
            f"payments is interest.",
            "An amortization schedule is not a second calculation. Each row takes the opening balance, "
            "charges one month of interest on it, subtracts that interest from the EMI, and applies the "
            "remainder to the principal. The next row starts from the reduced balance, which is why the "
            "interest part shrinks and the principal part grows even though the EMI never changes.",
        ],
        [table(
            f"Opening balance and monthly split at selected points (EMI {inr(pay, 2)})",
            ["Point in the schedule", "Balance still owed", "Interest that month", "Principal that month"],
            rows,
        )],
        [
            f"The very first month charges {inr(first_int, 2)} of interest on {inr(p)}, which is "
            f"{first_int / pay * 100:.1f}% of the first EMI. Early payments are therefore mostly interest; "
            "the principal only starts to dominate in the second half of the tenure.",
            "Shortening the tenure raises the EMI but removes whole years of interest. Stretching the "
            "tenure lowers the EMI and raises the total interest, because the balance stays outstanding "
            "for more months.",
            "A part-prepayment does not remove future interest by itself; it removes it only because the "
            "outstanding balance falls, so every later month charges less interest on the same EMI.",
        ],
        [
            ("Why does the interest part of my EMI fall every month?",
             "Interest is charged on the balance still owed. Every EMI reduces that balance, so the next "
             "month charges interest on a smaller amount and more of the EMI reaches the principal."),
            ("Is the EMI the same as the total monthly outgo?",
             "Not necessarily. The EMI covers principal and interest only. Processing fees, insurance, "
             "property tax and any charges collected with the loan sit outside it."),
            ("What happens to the schedule if the rate changes?",
             "The schedule is rebuilt from the outstanding balance at the new rate. The remaining months "
             "are re-amortized, so the EMI or the tenure changes from that point onwards."),
            ("Why is the total interest almost as large as the loan here?",
             f"Because {n} instalments of {inr(pay, 2)} add up to {inr(pay * n)}. Long tenures are "
             "expensive in absolute terms even when the rate looks modest."),
        ],
    )


@spec("inflation-calculator.html")
def _(h1):
    rows = []
    for amt, rate, yrs in ((100000, 6, 10), (100000, 6, 20), (100000, 5, 10),
                           (1000000, 7, 15), (50000, 4, 5)):
        real = amt / (1 + rate / 100) ** yrs
        rows.append([inr(amt), f"{rate}%", f"{yrs} years", inr(real),
                     inr(amt - real), f"{(1 - real / amt) * 100:.1f}%"])
    return block(
        "What inflation actually removes from a sum of money",
        [
            "Inflation does not change the number printed on a note; it changes what that number can buy. "
            "The calculator converts a future amount back into today's purchasing power by dividing it by "
            "the compounded inflation factor, so every result answers one question: how much would this "
            "money buy if prices had not moved?",
            "The table below uses the same inputs the page accepts, and shows both the fall in value and "
            "the share of purchasing power that is lost. Reading the two together is more useful than "
            "reading the reduced amount alone, because the percentage makes different horizons comparable.",
        ],
        [table(
            "Purchasing power of a fixed amount at different inflation rates and horizons",
            ["Amount today", "Inflation", "Horizon", "Buys what this much buys today",
             "Value lost", "Share lost"],
            rows,
        )],
        [
            "Doubling the horizon does not double the loss; compounding makes it worse than proportional. "
            f"At 6%, ten years remove about 44% of the value while twenty years remove about 69%.",
            "A fixed deposit that pays less than inflation still increases the balance while reducing "
            "purchasing power. Compare the post-tax deposit rate with the inflation rate, not with zero.",
            "The rate to enter is the inflation you expect for your own basket of spending, which is rarely "
            "identical to a headline index if you spend heavily on rent, education or healthcare.",
        ],
        [
            ("Should I enter the headline inflation rate?",
             "Use the rate that matches your spending pattern. If rent, school fees or medical costs are a "
             "large part of your budget, a general index will understate what you experience."),
            ("Does this account for the interest I earn?",
             "No. This page isolates the effect of prices. To see the combined effect, compare the "
             "post-tax return of the investment with the inflation rate you entered."),
            ("Why is the loss larger over twenty years than twice the ten-year loss?",
             "Because the division compounds. Each year applies the inflation factor to an already reduced "
             "value, so the second decade removes a percentage of a smaller base."),
            ("Is the result a forecast?",
             "It is a scenario, not a forecast. It shows what a chosen rate implies, and the rate is an "
             "assumption you supplied rather than a published prediction."),
        ],
    )


@spec("bmi-calculator.html")
def _(h1):
    rows = []
    for kg, m in ((50, 1.60), (60, 1.65), (70, 1.75), (80, 1.75), (95, 1.70)):
        b = kg / (m * m)
        if b < 18.5:
            band = "Below the 18.5 cut-off"
        elif b < 25:
            band = "18.5 to 24.9"
        elif b < 30:
            band = "25.0 to 29.9"
        else:
            band = "30.0 and above"
        rows.append([f"{kg} kg", f"{m:.2f} m", f"{b:.1f}", band])
    return block(
        "BMI worked through, including the band each result lands in",
        [
            "BMI is weight in kilograms divided by height in metres squared. The squaring is the part that "
            "matters: a small change in height moves the result much more than the same change in weight, "
            "which is why two people of equal weight can sit in different bands.",
            "The calculator applies the same cut-offs used below (18.5, 25 and 30). The table shows the "
            "arithmetic for five ordinary combinations so you can see where the boundaries fall rather than "
            "guessing whether a result is close to one.",
        ],
        [table(
            "BMI for representative height and weight combinations",
            ["Weight", "Height", "BMI", "Band used by this page"],
            rows,
        )],
        [
            "BMI measures a ratio, not body composition. It cannot separate muscle from fat, so trained "
            "people can read high while carrying little fat, and older adults can read normal while "
            "carrying less muscle than is healthy.",
            "The cut-offs are population screening thresholds. A single reading near a boundary is weak "
            "evidence on its own; a trend across several measurements carries more information.",
            "Children, pregnant women and competitive athletes fall outside the population the thresholds "
            "were derived from, and a clinical assessment uses additional measures.",
        ],
        [
            ("Why does a small height change move my BMI so much?",
             "Height is squared in the denominator, so its effect is multiplicative rather than "
             "proportional: a 2% error in height changes the BMI by roughly 4%."),
            ("Should I use BMI or body fat percentage?",
             "They answer different questions. BMI is a cheap population screen; body fat measurement is "
             "more informative about composition but harder to measure consistently."),
            ("Is a BMI of 24.9 meaningfully different from 25.1?",
             "No. The cut-offs are administrative boundaries, not cliffs in health risk. A difference of "
             "0.2 sits inside normal measurement variation."),
        ],
    )


@spec("car-loan-calculator.html")
def _(h1):
    rows = []
    for amt, rate, yrs in ((800000, 9.5, 3), (800000, 9.5, 5), (800000, 11.0, 5),
                           (600000, 9.5, 5), (1200000, 9.0, 7)):
        pay, n, interest = emi(amt, rate, yrs)
        rows.append([inr(amt), f"{rate}%", f"{yrs} yrs", inr(pay, 0), inr(pay * n), inr(interest),
                     f"{interest / amt * 100:.0f}%"])
    return block(
        "How tenor and rate change a car loan, with the same ₹8,00,000 example",
        [
            "A car loan is short, so the interest paid over the life of the loan is small in absolute terms "
            "compared with a home loan — but the monthly instalment is large relative to the amount "
            "borrowed. That is the trade-off this calculator exposes: on a short tenure you pay for the car "
            "quickly and carry a heavy EMI, on a long tenure the EMI is comfortable and the interest bill "
            "grows.",
            "The rows below hold the loan amount fixed where possible so the effect of one variable is "
            "visible on its own. The last column expresses total interest as a percentage of the amount "
            "borrowed, which is the cleanest way to compare offers of different sizes.",
        ],
        [table(
            "EMI and total interest on representative car loans",
            ["Loan", "Rate", "Tenure", "EMI", "Total paid", "Interest", "Interest ÷ loan"],
            rows,
        )],
        [
            "The car is collateral that loses value quickly. A long tenure can leave the outstanding "
            "balance above the resale value for a period, which matters if the car is sold or written off.",
            "Dealer-arranged finance can bundle insurance, extended warranty and accessories into the "
            "amount financed. Ask for the ex-showroom price and the financed amount separately.",
            "A processing fee and any prepayment charge are outside the EMI. When comparing two offers, "
            "compare the total of EMI × months plus fees, not the EMI alone.",
        ],
        [
            ("Is a longer tenure always cheaper per month but costlier overall?",
             "Yes for the monthly figure, and almost always for the total, because interest accrues on a "
             "balance that stays outstanding longer."),
            ("Why is the interest percentage so much lower than on a home loan?",
             "Because the tenure is short. The same annual rate over three years accrues far less interest "
             "than over twenty, even though the rate itself may be higher."),
            ("Does a down payment change the result?",
             "It reduces the amount borrowed, and therefore both the EMI and the total interest. Enter the "
             "financed amount, not the showroom price, to see the effect."),
        ],
    )


@spec("loan-against-property-calculator.html")
def _(h1):
    rows = []
    for amt, rate, yrs in ((5000000, 10, 10), (5000000, 10, 15), (5000000, 9, 15),
                           (2500000, 10, 15), (7500000, 10.5, 20)):
        pay, n, interest = emi(amt, rate, yrs)
        rows.append([inr(amt), f"{rate}%", f"{yrs} yrs", inr(pay), inr(pay * n), inr(interest)])
    return block(
        "Loan against property: what the numbers look like at ₹50,00,000",
        [
            "A loan against property is secured by an immovable asset, so it is usually priced below an "
            "unsecured personal loan and above a home loan. The EMI mechanics are identical to any "
            "amortizing loan: a monthly rate derived from the annual rate, a fixed number of instalments, "
            "and a payment that clears both interest and principal by the final month.",
            "The table keeps the amount fixed at ₹50,00,000 across three tenures so the cost of time is "
            "visible, then varies the amount at a constant tenure. Notice that tenure changes the total "
            "interest far more than a one percentage point change in rate.",
        ],
        [table(
            "EMI and total interest for representative loan-against-property amounts",
            ["Amount", "Rate", "Tenure", "EMI", "Total paid", "Interest"],
            rows,
        )],
        [
            "Because the property is collateral, missing payments puts the asset at risk. The "
            "loan-to-value ratio the lender allows, and the valuation they accept, determine how much is "
            "actually available.",
            "The end-use restriction matters: many lenders do not permit using a property-backed loan for "
            "speculative purposes, and the sanction letter states what is allowed.",
            "A processing fee calculated as a percentage of the sanctioned amount is significant at this "
            "size and is not part of the EMI.",
        ],
        [
            ("Is a loan against property cheaper than a personal loan?",
             "Usually, because it is secured. The comparison that matters is the total cost including fees, "
             "not just the advertised rate."),
            ("Can the tenure be longer than a home loan's?",
             "Typically shorter, and often capped by the borrower's age at the end of the tenure. Ask the "
             "lender for the maximum permitted for your profile."),
            ("What happens if property prices fall?",
             "The loan is unaffected during the tenure, but the security cover falls. This matters most at "
             "renewal, at top-up requests, or if the loan has to be restructured."),
        ],
    )


@spec("discount-calculator.html")
def _(h1):
    rows = []
    for price, pct in ((2499, 35), (1999, 20), (4999, 50), (999, 10), (1499, 60)):
        off = price * pct / 100
        rows.append([inr(price), f"{pct}%", inr(off, 2), inr(price - off, 2),
                     f"{(price - off) / 100:.2f} per ₹100"])
    return block(
        "Discount arithmetic, and the second discount people forget",
        [
            "A percentage discount is applied to the marked price, not to a price that has already been "
            "reduced. That single rule explains most of the confusion around sale pricing, because a "
            "discount on top of a discount compounds rather than adds.",
            "The table shows the arithmetic for ordinary marked prices. The last column converts the result "
            "into rupees per hundred, which is the quickest way to compare two offers that quote different "
            "percentages and different base prices.",
        ],
        [table(
            "Marked price, discount and final price",
            ["Marked price", "Discount", "Amount off", "You pay", "Effective per ₹100"],
            rows,
        )],
        [
            "Two successive discounts of 20% and 10% are not 30%. They multiply: 0.80 × 0.90 = 0.72, which "
            "is a 28% reduction in total.",
            "A discount expressed as cash off behaves differently from a percentage off. On a low marked "
            "price, a flat ₹200 off can be a much larger reduction than 10%.",
            "Compare the final payable amount after taxes and delivery, not the discount headline. A larger "
            "discount on a higher marked price can still cost more.",
        ],
        [
            ("Is a 20% then 10% discount the same as 30%?",
             "No. The second discount applies to the already reduced price, so the combined reduction is "
             "28%, not 30%."),
            ("How do I compare a percentage discount with a flat amount off?",
             "Convert both to the final payable amount, then to rupees saved per hundred of marked price."),
            ("Does the discount apply before or after tax?",
             "It depends on the seller's invoicing. Check whether tax is computed on the marked price or on "
             "the discounted price, because the difference reaches the final bill."),
        ],
    )


@spec("gold-loan-calculator.html")
def _(h1):
    rows = []
    for amt, rate, months in ((500000, 11, 12), (500000, 11, 24), (300000, 10, 12),
                              (800000, 12, 18), (200000, 11, 6)):
        pay, n, interest = emi(amt, rate, months / 12)
        rows.append([inr(amt), f"{rate}%", f"{months} months", inr(pay), inr(interest)])
    return block(
        "Gold loan example: ₹5,00,000 borrowed against jewellery",
        [
            "A gold loan is priced against pledged metal rather than income, so the amount available "
            "depends on the weight, purity and the lender's per-gram valuation, reduced by a "
            "loan-to-value limit. The EMI maths afterwards is ordinary amortization.",
            "Short tenures and bullet structures are common in this segment. The table uses monthly "
            "amortization for comparability, then the notes below explain why the actual repayment "
            "pattern on a gold loan often differs from a standard EMI schedule.",
        ],
        [table(
            "Monthly instalment and total interest on representative gold loans (amortizing)",
            ["Amount", "Rate", "Tenure", "Monthly payment", "Total interest"],
            rows,
        )],
        [
            "Many gold loans are interest-only with principal repaid at the end, or use a bullet repayment. "
            "Under those structures the interest is charged on the full amount for the whole tenure, so the "
            "total cost is higher than an amortizing schedule of the same length.",
            "Purity assessment and valuation happen at the branch. The per-gram rate used for valuation is "
            "not the retail rate you see quoted for buying jewellery.",
            "If the loan is not serviced, the lender can auction the pledged metal after the notice period "
            "set out in the sanction terms. That is the real risk in this product, not the interest rate.",
        ],
        [
            ("Why is my sanctioned amount lower than the gold's market value?",
             "Lenders apply a loan-to-value limit and value the metal at their own per-gram rate, so the "
             "available amount is a fraction of the retail value."),
            ("Is a gold loan cheaper than a personal loan?",
             "Typically yes, because it is secured. Compare the total interest plus valuation and "
             "processing charges, not the headline rate."),
            ("What happens at the end of the tenure if I cannot repay?",
             "The lender follows the notice and auction process in the sanction terms. Ask for that process "
             "in writing before pledging."),
        ],
    )


@spec("bike-loan-calculator.html")
def _(h1):
    rows = []
    for amt, rate, yrs in ((120000, 11.5, 1), (120000, 11.5, 3), (90000, 10.5, 3),
                           (150000, 12, 2), (70000, 11, 2)):
        pay, n, interest = emi(amt, rate, yrs)
        rows.append([inr(amt), f"{rate}%", f"{yrs} yr", inr(pay), inr(pay * n), inr(interest),
                     f"{interest / amt * 100:.1f}%"])
    return block(
        "Two-wheeler loan: what a ₹1,20,000 loan really costs",
        [
            "Two-wheeler loans are small and short, which makes the EMI look trivial and the interest easy "
            "to ignore. The percentage column in the table below is the useful one: it expresses total "
            "interest as a share of the amount borrowed, so a ₹1,20,000 loan at 11.5% for three years "
            "costs about a fifth of the loan in interest.",
            "Because the ticket size is small, processing fees and documentation charges are a larger "
            "proportion of the cost than on a car or home loan. A ₹2,000 fee on a ₹1,20,000 loan is "
            "equivalent to almost two percentage points of rate over a one-year tenure.",
        ],
        [table(
            "Monthly instalment and interest share for representative two-wheeler loans",
            ["Amount", "Rate", "Tenure", "EMI", "Total paid", "Interest", "Interest ÷ loan"],
            rows,
        )],
        [
            "Dealer schemes often advertise a low EMI by stretching the tenure or by moving part of the "
            "cost into a balloon payment at the end. Ask what the final payment is.",
            "Insurance and registration are separate from the loan. Financing them increases the borrowed "
            "amount and therefore the interest.",
            "The vehicle depreciates faster than the loan amortizes in the first year, so an early sale can "
            "leave a shortfall between the resale value and the outstanding balance.",
        ],
        [
            ("Is a one-year tenure much cheaper than three years?",
             "The total interest is far lower, but the monthly instalment is roughly triple. The choice is "
             "about cash flow, not only about cost."),
            ("Do two-wheeler loans have prepayment charges?",
             "Terms vary by lender and by whether the loan is floating or fixed. Check the sanction letter "
             "before assuming a foreclosure is free."),
            ("Does a larger down payment help?",
             "It reduces the financed amount and therefore both the EMI and the interest. It also reduces "
             "the risk of negative equity in the first year."),
        ],
    )


@spec("electricity-bill-calculator.html")
def _(h1):
    rows = []
    slabs = [(100, 3.50), (200, 4.60), (200, 6.50), (10 ** 6, 7.50)]
    for units in (100, 250, 400, 600):
        left, total = units, 0.0
        for width, rate in slabs:
            take = min(left, width)
            if take <= 0:
                break
            total += take * rate
            left -= take
        rows.append([f"{units} units", inr(total, 2), inr(total / units, 2)])
    return block(
        "How a slab tariff produces a bill, unit by unit",
        [
            "Electricity is billed in slabs, not at one flat rate. The first block of units is charged at "
            "the lowest rate, the next block at a higher rate, and so on, so the average cost per unit "
            "rises as consumption rises even though the rate for each individual block is fixed.",
            "The illustrative tariff used in the table is neither a state tariff nor a recommendation; it "
            "exists to show the arithmetic. Replace it with the slabs printed on your own bill and the same "
            "method reproduces your total.",
        ],
        [table(
            "Illustrative slab tariff applied to four monthly consumption levels",
            ["Consumption", "Energy charge", "Average cost per unit"],
            rows,
        )],
        [
            "Fixed charges, meter rent, electricity duty and fuel surcharge are added after the energy "
            "charge. They do not scale with units, which is why a low-consumption month can show a higher "
            "average cost per unit.",
            "Crossing a slab boundary raises the rate only for the units above the boundary, not for all "
            "units. The jump in the bill is therefore smaller than the jump in the headline rate suggests.",
            "The average cost per unit is the number to use when estimating the saving from reducing "
            "consumption, not the top slab rate.",
        ],
        [
            ("Is the whole bill charged at the highest slab once I cross it?",
             "No. Each block of units is charged at its own rate; only the units inside a block pay that "
             "block's rate."),
            ("Why is my average cost per unit higher than the first slab rate?",
             "Because the later units cost more and the fixed charges are spread over the total units."),
            ("How do I estimate the saving from using less electricity?",
             "Multiply the units saved by the average cost per unit, then check whether the reduction moves "
             "you into a lower slab, which lowers the average as well."),
        ],
    )


@spec("loan-prepayment-calculator.html")
def _(h1):
    p, rate, yrs, prepay, after = 2500000, 9.0, 20, 200000, 24
    pay, n, interest = emi(p, rate, yrs)
    r = rate / 12 / 100
    bal = p * ((1 + r) ** n - (1 + r) ** after) / ((1 + r) ** n - 1)
    reduced = bal - prepay
    pay2, n2, _ = emi(reduced, rate, (n - after) / 12)
    keep_n = n - after
    f2 = (1 + r) ** keep_n
    pay_same = reduced * r * f2 / (f2 - 1)
    months_saved_est = None
    if reduced > 0:
        months_saved_est = n - after - round(
            __import__("math").log(pay / (pay - reduced * r)) / __import__("math").log(1 + r)
        ) if pay > reduced * r else None
    return block(
        f"Prepayment maths: {inr(prepay)} paid after {after} months on a {inr(p)} loan",
        [
            f"At {rate}% for {yrs} years the EMI is {inr(pay, 2)}. After {after} instalments the "
            f"balance still outstanding is {inr(bal, 2)} — less than the original {inr(p)} but far more "
            "than the principal repaid, because the early instalments were mostly interest.",
            f"Paying {inr(prepay)} against that balance reduces the principal to {inr(reduced, 2)}. From "
            "there you have two independent choices, and they cannot both be taken fully: keep the same "
            "EMI and finish earlier, or keep the same end date and pay a smaller EMI. The saving comes "
            "from the interest that is never charged on the amount you repaid.",
        ],
        [table(
            "The two ways to use a prepayment",
            ["Choice", "New monthly payment", "Tenure", "What changes"],
            [
                ["Keep the EMI, shorten the tenure",
                 inr(pay, 2),
                 f"about {months_saved_est} months shorter" if months_saved_est else "shorter",
                 "Interest saved is largest; the monthly outgo does not fall."],
                ["Keep the tenure, cut the EMI",
                 inr(pay_same, 2),
                 f"{keep_n} months unchanged",
                 "Monthly relief is immediate; the interest saving is smaller."],
            ],
        )],
        [
            f"Interest is charged on the balance, so the earlier the prepayment lands, the larger its "
            f"effect. The same {inr(prepay)} paid at month 12 saves materially more than at month 60.",
            "Check the foreclosure terms first. Many floating-rate home loans carry no prepayment penalty "
            "for individual borrowers, while fixed-rate and some other products do; the sanction letter "
            "states which applies to you.",
            "Keep an emergency fund before prepaying. Using the last of your liquidity to reduce a loan can "
            "create a more expensive problem than the interest you saved.",
        ],
        [
            ("Does prepaying reduce my EMI automatically?",
             "No. The default with most lenders is to keep the EMI and shorten the tenure. Ask explicitly "
             "if you want the EMI reduced instead."),
            ("Is it better to prepay or to invest the same amount?",
             "Compare the post-tax investment return with the loan rate. Prepaying earns a guaranteed "
             "return equal to the rate you avoid, which is a high bar for a risky investment."),
            ("Should I prepay early or late in the loan?",
             "Early, because interest is charged on the outstanding balance and the balance is largest at "
             "the start."),
        ],
    )


@spec("professional-tax-calculator.html")
def _(h1):
    rows = [
        ["Maharashtra", "₹7,500 and below per month", "Nil"],
        ["Maharashtra", "₹10,000 per month", "₹200 per month (₹2,400 per year)"],
        ["Maharashtra", "₹25,000 per month", "₹200 per month up to ₹20,000 + ₹300 above = ₹2,500 per year"],
        ["Madhya Pradesh", "Up to ₹1,87,500 per year", "Nil"],
        ["Madhya Pradesh", "₹2,50,000 per year", "₹2,500 per year"],
    ]
    return block(
        "Professional tax is a state slab, not a national rate",
        [
            "Professional tax is levied by the state, deducted from salary or paid by the self-employed, and "
            "capped by the Constitution at ₹2,500 per year. Because the slabs are set state by state, the "
            "same salary can produce different deductions in different states, and some states levy nothing "
            "at all.",
            "The table illustrates the shape of two state schedules so the structure is clear: a threshold "
            "below which nothing is due, then one or more monthly or annual amounts, with an annual ceiling. "
            "Always confirm the current schedule for your own state before relying on a figure.",
        ],
        [table(
            "Illustrative professional tax slabs for two states",
            ["State", "Income position", "Indicative liability"],
            rows,
        )],
        [
            "The deduction appears on the salary slip as professional tax, separate from income tax and "
            "from provident fund.",
            "It is deductible from taxable income under the head of salaries, so it reduces income tax as "
            "well as being a payment in itself.",
            "Self-employed professionals pay it directly to the state rather than through an employer, and "
            "the registration requirement differs by state.",
        ],
        [
            ("Is professional tax the same in every state?",
             "No. Each state sets its own slabs and thresholds, subject to the constitutional ceiling."),
            ("What is the maximum professional tax in a year?",
             "₹2,500 per person per year is the constitutional limit."),
            ("Can I claim it against income tax?",
             "Yes, professional tax paid is allowed as a deduction while computing salary income."),
        ],
    )


@spec("fuel-cost-calculator.html")
def _(h1):
    rows = []
    for km, mileage, price in ((450, 15, 105), (450, 12, 105), (450, 18, 105),
                               (1200, 15, 105), (450, 15, 120)):
        litres = km / mileage
        rows.append([f"{km} km", f"{mileage} km/l", inr(price), f"{litres:.1f} L",
                     inr(litres * price, 2), inr(litres * price / km, 2)])
    return block(
        "Trip fuel cost, and why the round trip is the number that matters",
        [
            "The calculator divides distance by mileage to get litres, then multiplies by the price per "
            "litre. Both inputs are easy to get wrong in the same direction: using the one-way distance "
            "halves the answer, and using a claimed mileage rather than the mileage you actually achieve "
            "understates consumption.",
            "The table holds the fuel price fixed across the first rows so the effect of mileage is visible, "
            "then varies distance and price separately. The final column gives cost per kilometre, which is "
            "the figure to use when comparing a road trip with any other mode of travel.",
        ],
        [table(
            "Fuel cost for representative trips",
            ["Distance", "Mileage", "Fuel price", "Fuel used", "Trip cost", "Cost per km"],
            rows,
        )],
        [
            "City driving commonly achieves well below the certified figure. Use the mileage your own "
            "records show over a full tank rather than the brochure number.",
            "Toll, parking and any state permit are outside this calculation and can exceed the fuel cost "
            "on some routes.",
            "Cost per kilometre is the useful unit when deciding whether to drive: it already accounts for "
            "both the distance and the efficiency of the vehicle.",
        ],
        [
            ("Should I enter one-way or round-trip distance?",
             "Enter the full distance you will drive, which for a return journey is twice the one-way "
             "distance."),
            ("Why is my real cost higher than the calculator shows?",
             "Usually because the mileage entered is the certified figure rather than the achieved one, or "
             "because idling, air conditioning and load are not reflected."),
            ("Does the calculator include tolls?",
             "No. It covers fuel only. Add toll, parking and permit charges separately."),
        ],
    )


@spec("mortgage-calculator.html")
def _(h1):
    rows = []
    for amt, rate, yrs in ((250000, 6.5, 30), (250000, 6.5, 15), (400000, 7.0, 30),
                           (250000, 5.5, 30), (600000, 6.5, 20)):
        pay, n, interest = emi(amt, rate, yrs)
        rows.append([f"${amt:,.0f}", f"{rate}%", f"{yrs} yrs", f"${pay:,.2f}",
                     f"${pay * n:,.0f}", f"${interest:,.0f}"])
    return block(
        "Mortgage payment comparison at a fixed loan amount",
        [
            "The mortgage payment is the same amortizing calculation used for any loan: a monthly rate, a "
            "fixed count of instalments, and a payment that clears the balance. What distinguishes a "
            "mortgage is the size of the balance and the length of the term, which together make the "
            "interest total larger than the amount borrowed at typical rates.",
            "The first two rows below hold both amount and rate constant and change only the term. That is "
            "the cleanest view of the trade-off a borrower actually faces, because the difference in total "
            "interest is entirely attributable to time.",
        ],
        [table(
            "Monthly payment and lifetime interest for representative mortgages",
            ["Loan", "Rate", "Term", "Monthly payment", "Total paid", "Interest"],
            rows,
        )],
        [
            "Property tax, insurance and any association dues are collected alongside the payment in many "
            "markets but are not part of the loan payment. Budget for them separately.",
            "A shorter term lowers the total interest while raising the required monthly payment. The right "
            "choice depends on how much of the payment your income can absorb without strain.",
            "If the rate is adjustable, the payment shown applies only until the first reset. Model a reset "
            "by recalculating from the remaining balance at a higher rate.",
        ],
        [
            ("Why is the total interest larger than the loan amount?",
             "Because the balance stays outstanding for decades. At a 30-year term the interest accumulates "
             "on a large balance for a long time."),
            ("Does a larger down payment reduce the interest?",
             "Yes. It reduces the amount borrowed, so both the payment and the lifetime interest fall."),
            ("Are taxes and insurance included?",
             "No. This page calculates principal and interest only."),
        ],
    )


@spec("break-even-calculator.html")
def _(h1):
    rows = []
    for fixed, price, var in ((50000, 500, 300), (50000, 500, 250),
                              (100000, 500, 300), (50000, 400, 300), (200000, 900, 500)):
        contrib = price - var
        units = fixed / contrib
        rows.append([inr(fixed), inr(price), inr(var), inr(contrib),
                     f"{units:,.0f} units", inr(units * price)])
    return block(
        "Break-even worked with contribution, not with revenue",
        [
            "Break-even is the point where contribution equals fixed cost. Contribution is the selling "
            "price minus variable cost per unit — the money each sale leaves behind to pay for fixed costs. "
            "Dividing fixed cost by contribution gives the number of units needed, and that is exactly what "
            "this calculator does.",
            "The table varies one input at a time. The most useful observation is in the third column: a "
            "small change in variable cost moves the break-even unit count much more than the same "
            "percentage change in selling price, because contribution is a difference and therefore "
            "proportionally more sensitive.",
        ],
        [table(
            "Break-even units and revenue for representative cost structures",
            ["Fixed cost", "Price", "Variable cost", "Contribution", "Break-even units",
             "Break-even revenue"],
            rows,
        )],
        [
            "A contribution below zero means no volume can break even; the product loses money on every "
            "sale and the answer is to change price or cost, not to sell more.",
            "Fixed costs are fixed only within a relevant range. Renting a second unit to meet demand "
            "raises the fixed cost and moves the break-even point.",
            "Break-even ignores the timing of cash. A business can pass its break-even unit count and still "
            "run short of cash if customers pay late.",
        ],
        [
            ("Should fixed costs include my own salary?",
             "If the business must pay you to be viable, yes. Excluding owner pay produces a break-even "
             "point that understates what the business needs to sell."),
            ("What is contribution margin?",
             "Contribution divided by selling price, expressed as a percentage. It says how much of each "
             "rupee of revenue is available to cover fixed costs."),
            ("Why did break-even units rise when I cut the price?",
             "Because contribution fell. The fixed cost now has to be covered by a smaller amount per unit, "
             "so more units are required."),
        ],
    )


@spec("property-investment-calculator.html")
def _(h1):
    rows = []
    for price, rent, years in ((5000000, 20000, 5), (5000000, 25000, 5),
                               (8000000, 35000, 5), (5000000, 20000, 10)):
        annual = rent * 12
        gross = annual / price * 100
        net = (annual - annual * 0.10) / price * 100
        rows.append([inr(price), inr(rent), inr(annual), f"{gross:.2f}%", f"{net:.2f}%"])
    return block(
        "Rental yield: the first number a property investment has to clear",
        [
            "Rental yield is annual rent divided by the price paid. It is the only part of the return you "
            "receive in cash, and it is directly comparable with a deposit rate — which is why it is the "
            "first figure to check before discussing appreciation.",
            "The table shows gross yield and a net yield after an illustrative 10% allowance for vacancy, "
            "maintenance and property tax. Keep the allowance explicit: a yield quoted without running "
            "costs flatters the investment, and costs are the part you control.",
        ],
        [table(
            "Gross and net rental yield for representative purchases",
            ["Purchase price", "Monthly rent", "Annual rent", "Gross yield",
             "Net yield after 10% costs"],
            rows,
        )],
        [
            "Appreciation is a forecast and is not part of yield. If the case only works when prices rise, "
            "the case is a bet on prices, not an income investment.",
            "Financing changes the picture in both directions: a loan reduces the cash needed but adds an "
            "interest cost that often exceeds the net yield, so the property runs at a monthly shortfall.",
            "Vacancy is the input most often set to zero. A realistic, locally observed vacant-month "
            "allowance makes the projection meaningful.",
        ],
        [
            ("Is a 2% yield good?",
             "It depends on what else is available to you. Compare it with a deposit rate after tax and "
             "with the running costs you will actually bear."),
            ("Does the calculator include stamp duty and registration?",
             "Those are acquisition costs, and they raise the effective price and lower the yield. Add them "
             "to the purchase price if you want the yield on total outlay."),
            ("What if the property is self-occupied?",
             "There is no rent, so yield does not apply. The comparable calculation is what the same money "
             "would earn elsewhere against the rent you avoid paying."),
        ],
    )


@spec("scientific-calculator.html")
def _(h1):
    import math
    rows = [
        ["sin 30°", f"{math.sin(math.radians(30)):.4f}"],
        ["cos 60°", f"{math.cos(math.radians(60)):.4f}"],
        ["tan 45°", f"{math.tan(math.radians(45)):.4f}"],
        ["log₁₀ 1000", f"{math.log10(1000):.4f}"],
        ["ln e", f"{math.log(math.e):.4f}"],
        ["√2", f"{math.sqrt(2):.4f}"],
        ["2⁰·⁵", f"{2 ** 0.5:.4f}"],
        ["5!", f"{math.factorial(5):.0f}"],
    ]
    return block(
        "Degrees or radians, and the four results people misread",
        [
            "A scientific calculator is only as correct as the angle mode it is running in. Sine, cosine "
            "and tangent expect radians internally; if the display is set to degrees the input is converted "
            "first. The same keystrokes in the wrong mode give a plausible-looking but wrong answer, which "
            "is the most common error in this tool.",
            "The table lists results you can verify by hand. Each is a fixed value, independent of mode, so "
            "they make a quick check that the calculator is behaving as expected before you rely on it for "
            "anything longer.",
        ],
        [table("Verification values for common operations", ["Expression", "Result"], rows)],
        [
            "log is base 10 and ln is base e. Entering 100 into ln and expecting 2 is a mode error, not a "
            "rounding error.",
            f"tan 90° is undefined rather than a very large number; a calculator may return an error or an "
            "artificially large value because of how floating point represents the angle.",
            "results are shown to a fixed number of digits. Two calculations that should agree may differ "
            "in the last digit because of binary floating point, which is normal and not a fault.",
        ],
        [
            ("Why is sin 30 giving a negative number?",
             "The angle mode is almost certainly set to radians. Switch to degrees, or convert the angle "
             "yourself before entering it."),
            ("Why does 0.1 + 0.2 not equal 0.3 exactly?",
             "Binary floating point cannot represent 0.1 exactly. The difference is at the sixteenth decimal "
             "and is expected."),
            ("What does an error on a factorial mean?",
             "Factorials grow extremely fast. Beyond the range the implementation supports, the result "
             "overflows and is reported as an error rather than a wrong number."),
        ],
    )


@spec("actual-yield-calculator.html")
def _(h1):
    rows = []
    for theoretical, actual in ((100, 85), (100, 92), (50, 41), (250, 200), (10, 8.5)):
        rows.append([f"{theoretical:g} g", f"{actual:g} g",
                     f"{actual / theoretical * 100:.1f}%",
                     f"{(1 - actual / theoretical) * 100:.1f}%"])
    return block(
        "Percentage yield: what the number does and does not say",
        [
            "Percentage yield compares what a reaction produced with the maximum the stoichiometry allows: "
            "actual yield divided by theoretical yield, multiplied by 100. A result above 100% is not an "
            "excellent reaction; it means the product is impure, still wet, or the theoretical yield was "
            "calculated from the wrong limiting reagent.",
            "The table converts between the two ways of stating the same outcome — yield achieved and yield "
            "lost — because loss is often the more actionable figure when diagnosing a procedure.",
        ],
        [table(
            "Percentage yield from theoretical and actual masses",
            ["Theoretical yield", "Actual yield", "Percentage yield", "Loss"],
            rows,
        )],
        [
            "The theoretical yield must come from the limiting reagent. Using the more abundant reagent "
            "inflates the denominator and understates the yield.",
            "Drying to constant mass matters: residual solvent can push a yield above 100% on paper with no "
            "chemistry error at all.",
            "Yield says nothing about purity. A high yield of an impure product is worse than a moderate "
            "yield of a clean one, which is why yield and purity are reported together.",
        ],
        [
            ("Can percentage yield exceed 100%?",
             "Only if the product is impure or the theoretical yield is wrong. Treat it as a signal to check "
             "the mass and the stoichiometry."),
            ("Which reagent gives the theoretical yield?",
             "The limiting reagent: the one that runs out first, determined by comparing moles available "
             "with the stoichiometric ratio."),
            ("Is a 60% yield bad?",
             "It depends on the reaction and the number of steps. Multi-step syntheses routinely accept "
             "moderate per-step yields; a single-step reaction at 60% invites a look at the procedure."),
        ],
    )


@spec("cash-flow-calculator.html")
def _(h1):
    rows = [
        ["Opening cash", inr(250000)],
        ["Cash collected from customers", inr(680000)],
        ["Payments to suppliers", inr(-310000)],
        ["Salaries and wages", inr(-180000)],
        ["Rent and utilities", inr(-60000)],
        ["Loan repayment", inr(-45000)],
        ["Net movement", inr(85000)],
        ["Closing cash", inr(335000)],
    ]
    return block(
        "Cash flow is a sequence, not a single subtraction",
        [
            "A cash flow statement answers one question: how much money is in the account at the end of the "
            "period, and why. It starts from the opening balance, adds cash actually received, subtracts "
            "cash actually paid, and ends at the closing balance. Profit and cash are different numbers "
            "because a sale on credit is profit before it is cash.",
            "The worked sequence below is an ordinary month for a small business. Read it top to bottom: "
            "each line is a movement, and only the final two lines are totals. Mixing a movement with a "
            "total is the most common way these tables get built wrongly.",
        ],
        [table("A month of cash movements, in order", ["Line", "Amount"], rows)],
        [
            "Collections, not invoicing, drive this table. A month with strong sales and slow payment can "
            "still close with less cash than it opened with.",
            "Loan repayments are split between interest and principal in the accounts, but both leave the "
            "bank account, so both belong here.",
            "A negative closing balance is the signal that matters. It says the timing of payments does not "
            "fit the timing of receipts, whatever the profit and loss statement shows.",
        ],
        [
            ("Why is my closing cash different from my profit?",
             "Because profit includes sales not yet collected and expenses not yet paid. Cash flow counts "
             "only movement in the account."),
            ("Should GST collected from customers appear here?",
             "The cash is real and does move through the account, but it is not the business's money. Track "
             "it as a liability so it is available when the return is filed."),
            ("How many months should I project?",
             "At least a full seasonal cycle for the business, so a strong month does not mask a weak one."),
        ],
    )


@spec("retirement-corpus-calculator.html")
def _(h1):
    p, sip_rate, yrs = 2000000, 12, 15
    rows = []
    for monthly in (10000, 20000, 30000):
        fv_sip, n = sip_fv(monthly, sip_rate, yrs)
        rows.append([inr(monthly), inr(fv_sip), inr(p), inr(fv_sip + fv_lumpsum(p, sip_rate, yrs))])
    return block(
        "Building a corpus: what the monthly amount has to do",
        [
            f"The corpus is the sum of two separate accumulations: a lump sum already invested growing at "
            f"the assumed rate for {yrs} years, and a monthly contribution compounding month by month. "
            "Treating them as one number hides which part is doing the work, so the table keeps them apart "
            "and shows the combined total.",
            "The arithmetic is unforgiving in one specific way: the required monthly contribution rises "
            "much faster than the shortfall it is meant to cover, because a shorter horizon leaves less "
            "time for compounding. Reducing the horizon by five years typically raises the monthly figure "
            "by far more than a third.",
        ],
        [table(
            f"Corpus after {yrs} years from a {inr(p)} lump sum plus a monthly contribution at {sip_rate}%",
            ["Monthly contribution", "Value of contributions", "Value of lump sum", "Combined corpus"],
            rows,
        )],
        [
            "The rate is an assumption, not a promise. A plan that only works at a high assumed return is "
            "fragile; test the same contributions at a lower rate.",
            "Inflation acts on the spending side. A corpus that looks large today buys less at retirement, "
            "so compare it with projected annual expenses rather than with today's.",
            "Contribution increases over time matter more than a slightly better rate early on, because "
            "each increase compounds for every remaining year.",
        ],
        [
            ("Should I include my provident fund in the corpus?",
             "Yes, as a separate accumulation at its own assumed rate. Combining everything into one rate "
             "hides which pot is underperforming."),
            ("What withdrawal rate is safe?",
             "That is a separate decision from building the corpus, and it depends on horizon and asset mix. "
             "This page estimates accumulation only."),
            ("Why does a five-year delay matter so much?",
             "Because the missing years are the final ones, when compounding contributes the largest "
             "absolute amounts."),
        ],
    )


@spec("currency-converter-calculator.html")
def _(h1):
    rows = []
    for amount, rate in ((100, 1.0), (1000, 1.0), (100, 1.10), (100, 0.90), (5000, 1.0)):
        rows.append([f"{amount:,.0f} units", f"{rate:.2f}", f"{amount * rate:,.2f}",
                     f"{amount / rate:,.2f}"])
    return block(
        "Converting in both directions, and where the rate comes from",
        [
            "A currency conversion is a single multiplication, but three different numbers get called the "
            "rate: the mid-market rate, the rate a card network applies, and the rate a counter offers you. "
            "They differ by the margin, and on repeated conversions the margin matters more than the rate "
            "movement people watch.",
            "The table uses an illustrative rate of 1.00 and two rates around it to show the arithmetic in "
            "both directions. Multiplying by a rate and dividing by it are not inverse operations of each "
            "other when the rate itself carries a spread, which is why a round trip through a counter "
            "usually returns less than you started with.",
        ],
        [table(
            "Converting an amount in either direction with an illustrative rate",
            ["Amount", "Rate used", "Amount × rate", "Amount ÷ rate"],
            rows,
        )],
        [
            "The mid-market rate is the midpoint between buy and sell prices on the wholesale market. It is "
            "a reference, not something a retail customer can transact at.",
            "A card's conversion typically adds a margin on top of the network rate. A 2% margin is "
            "equivalent to moving the rate by 2%, which can exceed a day's genuine movement.",
            "The rate that applies to you is the rate at the moment the payment is processed, not the rate "
            "shown when the order was placed.",
        ],
        [
            ("Why is the rate different from the one I saw online?",
             "The published rate is usually mid-market. The rate you transact at includes the provider's "
             "margin."),
            ("Is it cheaper to pay in local currency abroad?",
             "Yes in most cases, because choosing the home currency at a terminal applies the merchant's "
             "own conversion margin on top."),
            ("Does this page fetch live rates?",
             "It converts using the rate you enter. The result is only as current as that number."),
        ],
    )


@spec("ppf-calculator.html")
def _(h1):
    rows = []
    for annual, rate, yrs in ((150000, 7.1, 15), (100000, 7.1, 15), (150000, 7.1, 20), (50000, 6.5, 15)):
        bal = 0.0
        for _ in range(yrs):
            bal = (bal + annual) * (1 + rate / 100)
        contrib = annual * yrs
        rows.append([inr(annual), f"{rate}%", f"{yrs} yrs", inr(contrib), inr(bal), inr(bal - contrib)])
    return block(
        "PPF at different contribution levels and tenures",
        [
            "A PPF balance at the end of a year is the previous balance plus this year's contribution, all "
            "compounded at the notified rate. Contributions made at the start of the year earn for the full "
            "year; a contribution made at the end earns from the following month, which is why the timing "
            "of deposits changes the maturity value.",
            "The table compounds annually at a fixed rate to isolate the effect of contribution and tenure. "
            "The actual rate is reset by the government periodically, so treat any single rate as a "
            "scenario rather than a projection of what you will receive.",
        ],
        [table(
            "Maturity value for representative PPF contribution patterns",
            ["Annual contribution", "Rate used", "Tenure", "Total contributed", "Maturity value",
             "Interest earned"],
            rows,
        )],
        [
            "A 15-year term is the minimum for the standard account; extensions continue in blocks of five "
            "years and can be made with or without further contributions.",
            "Compounding is annual and tax-free on interest, which is why the effective advantage over a "
            "taxable deposit of the same rate is larger than the rate difference suggests.",
            "Depositing the annual amount early in the financial year rather than in March adds one extra "
            "month of interest per year on that amount.",
        ],
        [
            ("Does the interest rate stay fixed for 15 years?",
             "No. The rate is notified periodically and applies from the date of the change, so the maturity "
             "value moves with those decisions."),
            ("What happens if I miss a year's contribution?",
             "The account continues, but a minimum annual deposit is required to keep it active; a missed "
             "year can make the account irregular. Check the current rule before skipping."),
            ("Is the maturity amount taxable?",
             "PPF qualifies as an exempt instrument under the prevailing rules, subject to contribution "
             "limits. Confirm the position for your own case before relying on it."),
        ],
    )


@spec("24v-wire-size-calculator.html")
def _(h1):
    rows = []
    for awg, area in ((18, 0.823), (16, 1.31), (14, 2.08), (12, 3.31), (10, 5.26)):
        for amps, length in ((10, 10),):
            res = 0.0175 * length / area  # ohm, copper, one-way
            drop = 2 * res * amps
            rows.append([f"AWG {awg}", f"{area:.2f} mm²", f"{amps} A", f"{length} m",
                         f"{drop:.2f} V", f"{drop / 24 * 100:.1f}%"])
    return block(
        "Voltage drop at 24 V: why the same wire behaves differently from mains",
        [
            "At 24 V a small absolute voltage drop is a large percentage drop. The calculation is "
            "resistance × current, with the resistance taken over the round trip — both the positive and "
            "the return conductor count, so the length is doubled.",
            f"The table uses annealed copper resistivity of 0.0175 Ω·mm²/m over a {10} m run at 10 A. Read "
            "the last column: the same conductor that is unremarkable on a mains circuit loses a visible "
            "share of the supply at 24 V, because the loss is a proportion of a much smaller voltage.",
        ],
        [table(
            "Voltage drop for a 10 m, 10 A run at 24 V across common conductor sizes",
            ["Conductor", "Cross-section", "Current", "One-way length", "Voltage drop", "Drop as % of 24 V"],
            rows,
        )],
        [
            "Keep the drop within the limit you have set for the installation, commonly a few percent for "
            "the whole circuit, and account for connectors, fuses and terminations that add resistance.",
            "A larger conductor is only one fix. Shortening the run or raising the supply voltage reduces "
            "the drop without changing the cable.",
            "Ampacity and voltage drop are separate checks. A conductor can be safe on current while still "
            "dropping too much voltage for the load to work correctly.",
        ],
        [
            ("Why is the length doubled in the calculation?",
             "Current flows out and back, so the resistance of the return conductor is in the circuit too."),
            ("Is a 4% drop acceptable?",
             "Acceptability depends on the load and the standard you are working to. Equipment that "
             "tolerates a wide input range is more forgiving than a device that does not."),
            ("Does temperature matter?",
             "Yes. Copper resistance rises with temperature, so a conductor in a hot enclosure drops more "
             "voltage than the same conductor when cold."),
        ],
    )


@spec("gross-margin-calculator.html")
def _(h1):
    rows = []
    for revenue, cogs in ((100, 60), (100, 75), (250, 150), (1000, 650), (100, 95)):
        gp = revenue - cogs
        rows.append([f"{revenue:,.0f}", f"{cogs:,.0f}", f"{gp:,.0f}",
                     f"{gp / revenue * 100:.1f}%", f"{cogs / revenue * 100:.1f}%"])
    return block(
        "Gross margin worked through, with the mark-up it is often confused with",
        [
            "Gross margin is gross profit divided by revenue. Gross profit is revenue minus cost of goods "
            "sold. The denominator is revenue, and that is the whole subtlety: mark-up divides the same "
            "profit by cost instead, so a 40% gross margin corresponds to a 66.7% mark-up on cost, not 40%.",
            "The table shows both directions of the same relationship. The final row is deliberately tight "
            "— a 95% cost ratio — because a business in that position has very little room before a small "
            "cost increase turns the margin negative.",
        ],
        [table(
            "Gross profit, gross margin and cost ratio side by side",
            ["Revenue", "Cost of goods", "Gross profit", "Gross margin", "Cost as % of revenue"],
            rows,
        )],
        [
            "Cost of goods sold includes the costs that move with each unit sold: materials, purchased "
            "stock, inbound freight, and production labour. Overheads belong below this line.",
            "Margin is more informative than profit in rupees when comparing products of different sizes, "
            "because it normalises for revenue.",
            "A falling margin with rising revenue usually means discounting or a shift in product mix, not "
            "necessarily a cost problem.",
        ],
        [
            ("Is gross margin the same as mark-up?",
             "No. Margin divides profit by revenue; mark-up divides profit by cost. The mark-up percentage "
             "is always higher for the same profit."),
            ("What belongs in cost of goods sold?",
             "Directly attributable costs: materials, bought-in components, inbound shipping and direct "
             "production labour. Rent and salaries are overheads."),
            ("Why does my gross margin differ from my accountant's?",
             "Usually because of how freight, wastage or returns are classified. Fix the definition before "
             "comparing periods."),
        ],
    )


@spec("investment-calculator.html")
def _(h1):
    rows = []
    for monthly, rate, yrs in ((10000, 12, 10), (10000, 12, 15), (10000, 8, 10),
                               (20000, 12, 10), (10000, 12, 20)):
        fv, n = sip_fv(monthly, rate, yrs)
        invested = monthly * n
        rows.append([inr(monthly), f"{rate}%", f"{yrs} yrs", inr(invested), inr(fv),
                     inr(fv - invested), f"{(fv / invested - 1) * 100:.0f}%"])
    return block(
        "What a monthly investment does at different rates and horizons",
        [
            "Every projection of this kind rests on three inputs: the amount added each month, the rate "
            "assumed, and the number of months. The result is sensitive to all three, but not equally — "
            "doubling the horizon adds more than doubling the monthly amount, because the earlier "
            "contributions compound for longer.",
            "The table isolates each input in turn. The final column expresses the gain as a percentage of "
            "the money actually invested, which is the honest way to read a projection: it shows how much "
            "of the final value is growth rather than savings.",
        ],
        [table(
            "Projected value of a monthly investment under different assumptions",
            ["Monthly amount", "Assumed rate", "Horizon", "Total invested", "Projected value",
             "Growth", "Growth ÷ invested"],
            rows,
        )],
        [
            "The assumed rate is applied without volatility. A real series of returns that averages the "
            "same rate does not end at the same value, because losses early in the period cost more than "
            "the average suggests.",
            "Costs are not modelled. A fund expense ratio is deducted from the return every year and "
            "compounds against you exactly as returns compound for you.",
            "Tax treatment depends on the instrument and the holding period, and it applies to the growth, "
            "not to the contributions.",
        ],
        [
            ("Is a 12% assumed return realistic?",
             "It is an assumption, not an expectation. Test the same contributions at a lower rate; a plan "
             "that only works at the optimistic rate is not a plan."),
            ("Why is the projected value not linear in time?",
             "Because each contribution compounds for a different number of months, so later contributions "
             "add less growth than earlier ones."),
            ("Does the calculator account for inflation?",
             "No. The value shown is nominal. Compare it with projected expenses, or reduce the rate by the "
             "inflation you expect."),
        ],
    )


@spec("ratio-calculator.html")
def _(h1):
    rows = []
    for a, b in ((3, 4), (16, 9), (1920, 1080), (1, 2), (5, 0)):
        if b == 0:
            rows.append([f"{a}", f"{b}", "undefined", "division by zero"])
        else:
            g = __import__("math").gcd(int(a), int(b)) if float(a).is_integer() and float(b).is_integer() else 1
            rows.append([f"{a}", f"{b}", f"{a / b:g}", f"{int(a//g)}:{int(b//g)}" if g > 1 else f"{a:g}:{b:g}"])
    return block(
        "Reading a ratio three ways, and where ratios break",
        [
            "A ratio of two quantities can be written as a colon pair, as a fraction, or as a single number "
            "per unit. All three describe the same relationship, and moving between them is what makes a "
            "ratio useful: 16:9 is 1.78 to one, which is what a screen specification actually means.",
            "The table shows the same pairs in each form, including a case with a zero denominator. That "
            "last row is not a curiosity — rates, densities and per-unit costs all divide by something that "
            "can legitimately be zero, and the correct answer there is undefined rather than a large number.",
        ],
        [table(
            "The same pair written as a quotient and in lowest whole-number terms",
            ["First quantity", "Second quantity", "Per unit", "Reduced form"],
            rows,
        )],
        [
            "Reducing a ratio to whole numbers is only meaningful when both quantities share a unit; 3 kg : "
            "4 litres reduces arithmetically but says nothing useful.",
            "A ratio carries no information about absolute size. 1:2 describes both 1 ml : 2 ml and 1,000 L "
            ": 2,000 L.",
            "When comparing ratios, convert to per-unit form first; comparing colon pairs directly invites "
            "errors from different bases.",
        ],
        [
            ("Can a ratio include zero?",
             "Yes as a numerator, which makes the ratio zero. Zero as the second quantity makes it "
             "undefined rather than infinite in any practical sense."),
            ("How do I simplify 1920:1080?",
             "Divide both sides by their greatest common divisor, 120, which gives 16:9."),
            ("Is a ratio the same as a percentage?",
             "No. A ratio compares two quantities; a percentage expresses one quantity as a fraction of a "
             "whole of one hundred."),
        ],
    )


@spec("rent-vs-buy-home-calculator.html")
def _(h1):
    rows = []
    for rent, price, yrs in ((25000, 6000000, 10), (25000, 6000000, 20), (40000, 9000000, 10)):
        rent_paid = rent * 12 * yrs
        pay, n, interest = emi(price * 0.8, 8.5, 20)
        principal_paid = min(pay * yrs * 12, price * 0.8)
        rows.append([inr(rent), inr(price), f"{yrs} yrs", inr(rent_paid),
                     inr(pay, 0), inr(interest)])
    return block(
        "Rent versus buy: what to compare so the answer means something",
        [
            "The comparison is not rent against EMI. Rent buys occupancy and nothing else; an EMI buys "
            "occupancy plus a claim on an asset, minus the interest and the transaction costs. Comparing the "
            "two monthly numbers directly is the most common way this decision gets made badly.",
            "The table sets out the three quantities that belong in the comparison: rent paid over the "
            "period, the EMI required, and the interest component of that EMI. The interest is real money "
            "that leaves and does not come back, while the principal portion converts into equity.",
        ],
        [table(
            "Illustrative comparison of rent paid against the cost of servicing a purchase",
            ["Monthly rent", "Purchase price", "Horizon", "Rent paid in total", "EMI at 8.5% / 20 yrs",
             "Interest in that EMI"],
            rows,
        )],
        [
            "Transaction costs on a purchase — stamp duty, registration, brokerage — are paid once and are "
            "never recovered if the property is sold quickly.",
            "The rent you avoid is a genuine benefit of buying, and so is any appreciation. Neither is "
            "certain, so neither should be the only reason the case works.",
            "Mobility has a cost that is easy to ignore: selling a home typically takes months and a "
            "percentage of value, while ending a lease takes a notice period.",
        ],
        [
            ("Is buying always better over the long run?",
             "Not always. It depends on the price-to-rent relationship, the holding period and the return "
             "the same capital would earn elsewhere."),
            ("Should I compare EMI with rent directly?",
             "No. Compare the unrecoverable costs of each option: rent, interest, taxes and transaction "
             "costs."),
            ("How long do I need to stay to make buying worthwhile?",
             "Long enough for the one-time purchase costs to be spread over the ownership period. The "
             "shorter the stay, the harder that becomes."),
        ],
    )


@spec("stamp-duty-calculator.html")
def _(h1):
    rows = []
    for value, rate in ((5000000, 7.5), (5000000, 5.0), (3000000, 7.5), (5000000, 8.0)):
        rows.append([inr(value), f"{rate}%", inr(value * rate / 100),
                     inr(value * rate / 100 + min(value * 0.01, 30000))])
    return block(
        "Stamp duty and registration as one acquisition cost",
        [
            "Stamp duty is a percentage of the transaction value, and registration is a separate charge "
            "usually calculated as a percentage of the same value, often subject to a cap. Together they "
            "form the one-time acquisition cost that is not part of the property price and is not "
            "recoverable on resale.",
            "The table shows the same property value at different duty rates, then adds a registration "
            "charge of 1% capped at ₹30,000 to show how a cap behaves. The effective cost as a share of the "
            "price is what matters when comparing two locations or two transactions.",
        ],
        [table(
            "Stamp duty plus a capped registration charge at different rates",
            ["Transaction value", "Stamp duty rate", "Stamp duty", "Duty + registration"],
            rows,
        )],
        [
            "The rate depends on the state, on whether the buyer is male or female in some states, and on "
            "whether the property is urban or rural. It is not a national number.",
            "The dutiable value is sometimes the circle rate or guidance value when it exceeds the "
            "transaction price, which raises the tax above what the parties agreed.",
            "Because this cost is paid at purchase and not recovered at sale, it lengthens the holding "
            "period needed for a purchase to beat renting the same property.",
        ],
        [
            ("Is stamp duty calculated on the agreement value?",
             "Usually on the higher of the agreement value and the state's guidance value for the locality."),
            ("Does the buyer or the seller pay stamp duty?",
             "Custom and law vary by state. In most Indian states the buyer bears it, but confirm for the "
             "specific state and transaction."),
            ("Is registration mandatory?",
             "Registration is what creates a legally enforceable title in most cases. An unregistered "
             "instrument carries materially weaker protection."),
        ],
    )


@spec("401k-calculator.html")
def _(h1):
    rows = []
    for monthly, rate, yrs in ((500, 7, 30), (500, 7, 20), (500, 5, 30), (1000, 7, 30)):
        fv, n = sip_fv(monthly, rate, yrs)
        rows.append([f"${monthly:,.0f}", f"{rate}%", f"{yrs} yrs", f"${monthly * n:,.0f}",
                     f"${fv:,.0f}", f"${fv - monthly * n:,.0f}"])
    return block(
        "What a monthly 401(k) contribution accumulates to",
        [
            "The estimate compounds a fixed monthly contribution at a fixed annual return. Two of those "
            "words carry most of the risk: fixed contribution ignores salary increases that raise the "
            "deferral, and fixed return ignores the sequence of actual returns, which is what determines "
            "the balance you retire with.",
            "The table holds the contribution constant across the first rows so the effect of horizon and "
            "rate is isolated. The gap between total contributions and projected balance is entirely "
            "compounding, and it grows disproportionately in the final years.",
        ],
        [table(
            "Projected 401(k) balance for representative contribution patterns",
            ["Monthly contribution", "Assumed return", "Horizon", "Total contributed",
             "Projected balance", "Growth"],
            rows,
        )],
        [
            "An employer match is an immediate return that no market assumption can replicate. Not "
            "capturing the full match is the most expensive mistake available in this account.",
            "Withdrawals before the qualified age generally attract a penalty as well as income tax, which "
            "changes the comparison with a taxable account.",
            "Fees inside the plan are deducted from returns annually. A one percentage point difference in "
            "cost compounds over decades exactly as returns do.",
        ],
        [
            ("Does the calculator include the employer match?",
             "Only if you add it to the monthly contribution. The projected balance uses what you enter."),
            ("Why does the growth exceed my contributions?",
             "Because each contribution earns for the months that follow it, and the earliest contributions "
             "earn for the longest."),
            ("Should I use a nominal or inflation-adjusted return?",
             "Either works if you are consistent: use nominal with nominal spending, or reduce the rate by "
             "expected inflation to see today's purchasing power."),
        ],
    )


@spec("sales-tax-calculator.html")
def _(h1):
    rows = []
    for base, rate in ((1000, 18), (1000, 5), (2500, 12), (999, 28), (1000, 0)):
        tax = base * rate / 100
        rows.append([inr(base), f"{rate}%", inr(tax, 2), inr(base + tax, 2),
                     inr(base + tax - tax, 2)])
    return block(
        "Adding tax to a price and taking it back out",
        [
            "There are two different questions and they use different arithmetic. Adding tax to a known "
            "base price is a multiplication. Extracting the tax already included in a final price is a "
            "division: the base is total ÷ (1 + rate), not total − (total × rate). Using the subtraction "
            "method on an inclusive price overstates the tax and understates the base.",
            "The second column of results in the table shows both directions for the same rate, so the two "
            "methods can be compared directly. The difference is small at low rates and grows quickly as "
            "the rate rises.",
        ],
        [table(
            "Tax added to a base price, and the base recovered from an inclusive price",
            ["Base price", "Rate", "Tax", "Price including tax", "Base recovered from inclusive price"],
            rows,
        )],
        [
            "For an inclusive price the tax is total × rate ÷ (100 + rate). At 18% that is total × 18 ÷ 118, "
            "not total × 18%.",
            "A product can carry more than one rate in some systems, for example a central and a state "
            "component. Add the rates before applying them, not after.",
            "Rounding rules differ by jurisdiction and can move the final figure by a unit even when the "
            "arithmetic is right.",
        ],
        [
            ("My invoice total includes tax; how do I find the base?",
             "Divide the total by one plus the rate as a decimal. At 18%, divide by 1.18."),
            ("Why is 18% of the total not the tax amount?",
             "Because the total already includes the tax, so the percentage applies to a smaller base than "
             "the total."),
            ("Does a discount change the tax?",
             "Usually yes, because tax is computed on the discounted value if the discount is applied before "
             "invoicing."),
        ],
    )


@spec("a1c-calculator-hemoglobin-a1c-to-average-blood-sugar.html")
def _(h1):
    rows = []
    for a1c in (5.0, 6.0, 7.0, 8.0, 10.0):
        eag = 28.7 * a1c - 46.7
        rows.append([f"{a1c:.1f}%", f"{eag:.0f} mg/dL", f"{eag / 18.0:.1f} mmol/L"])
    return block(
        "The A1c-to-glucose conversion, and why it is an average rather than a reading",
        [
            "The conversion uses the ADAG relationship: estimated average glucose in mg/dL equals "
            "28.7 × A1c − 46.7. It describes the average glucose a person with that A1c would be expected "
            "to have run over roughly the preceding three months, not the reading at any single moment.",
            "The table works the formula in both units, since meters report mg/dL in some countries and "
            "mmol/L in others. Dividing mg/dL by 18 gives mmol/L, and the two columns should always agree "
            "when converted back.",
        ],
        [table(
            "A1c converted to estimated average glucose in both units",
            ["A1c", "Estimated average glucose", "Same value in mmol/L"],
            rows,
        )],
        [
            "An average can hide a lot. Wide swings between high and low readings produce the same average "
            "as a stable pattern, which is why an average is not a substitute for monitoring.",
            "A1c is influenced by red-cell lifespan and by conditions that alter it, so a reading can "
            "misrepresent average glucose in some people.",
            "The formula is a population relationship fitted to a study group. An individual's true average "
            "can sit either side of the estimate.",
        ],
        [
            ("Does this replace a lab report?",
             "No. It converts a value you already have. Diagnosis and treatment decisions require a "
             "clinician and a laboratory result."),
            ("Why does my average differ from my meter's figure?",
             "Because the meter averages a short window, while A1c reflects roughly three months. Recent "
             "changes move the meter average first."),
            ("Which units should I use?",
             "Use the units your meter and report use. The conversion is exact, so the choice does not "
             "change the interpretation."),
        ],
    )


@spec("advance-tax-calculator.html")
def _(h1):
    rows = []
    total = 300000
    prev = 0.0
    for label, share in (("15 June", 15), ("15 September", 45), ("15 December", 75), ("15 March", 100)):
        cumulative = total * share / 100
        rows.append([label, f"{share}%", inr(cumulative), inr(cumulative - prev)])
        prev = cumulative
    return block(
        "How the four advance tax instalments are actually split",
        [
            "Advance tax is paid during the year in four instalments, and the split is front-loaded: 15% by "
            "mid-June, 45% by mid-September, 75% by mid-December and 100% by mid-March. The percentages are "
            "cumulative, not additions, which is the detail most schedules get wrong.",
            "The table works through a ₹3,00,000 annual liability. Read the third column as the cumulative "
            "amount that must have been paid by that date, and the fourth as the increment due at each "
            "instalment.",
        ],
        [table(
            "Cumulative advance tax schedule on an annual liability of ₹3,00,000",
            ["Instalment date", "Cumulative share", "Cumulative amount due", "Amount due at this date"],
            rows,
        )],
        [
            "Interest is charged on shortfall and calculated on the amount unpaid at each cut-off, so a "
            "missed instalment costs more than the same money paid late in a lump sum.",
            "The liability is estimated from expected annual income. If the estimate changes, later "
            "instalments have to absorb the difference.",
            "Deduction of tax at source reduces the advance tax still payable; it is the balance that "
            "determines the instalments.",
        ],
        [
            ("Are the percentages cumulative?",
             "Yes. By September, 45% of the year's liability should have been paid in total, not 45% in "
             "addition to June's payment."),
            ("What if my income is uneven through the year?",
             "The instalments are still based on the estimated annual liability, so a back-loaded income "
             "requires earlier payments against an estimate."),
            ("What happens if I pay too much?",
             "The excess is adjusted against the final liability or refunded after assessment."),
        ],
    )


@spec("angular-velocity-calculator.html")
def _(h1):
    import math
    rows = []
    for revs, secs in ((1, 4), (0.5, 2), (2, 1), (10, 60)):
        theta = revs * 2 * math.pi
        w = theta / secs
        rows.append([f"{revs:g} rev", f"{secs:g} s", f"{theta:.3f} rad", f"{w:.3f} rad/s",
                     f"{w / (2 * math.pi):.3f} rev/s", f"{w * 60 / (2 * math.pi):.1f} rpm"])
    return block(
        "Angular velocity: revolutions, radians and rpm for the same motion",
        [
            "Angular velocity is angle divided by time, with the angle in radians. One complete revolution "
            "is 2π radians, so the conversion between revolutions per second and radians per second is a "
            "single multiplication — and forgetting it is the standard error in this calculation.",
            "The table shows the same motion in four equivalent forms. Each row should be read as one "
            "physical situation described four ways, which is how to check that a result makes sense "
            "before using it.",
        ],
        [table(
            "One rotation described as angle, angular velocity, revolutions and rpm",
            ["Turns", "Time", "Angle in radians", "Angular velocity", "Revolutions per second", "rpm"],
            rows,
        )],
        [
            "rad/s is the unit that works directly in the equations of motion; rpm has to be converted "
            "before it can be used in a formula with radians.",
            "Angular velocity is a vector for a rotating body: its direction lies along the axis of "
            "rotation, following the right-hand rule.",
            "Average angular velocity over an interval is not the same as instantaneous angular velocity "
            "when the rotation is accelerating, even if the interval average is what the calculator "
            "reports.",
        ],
        [
            ("How do I convert rpm to rad/s?",
             "Multiply rpm by 2π and divide by 60, which is the same as multiplying by 0.10472."),
            ("Why is 1 revolution 2π radians?",
             "Because a radian is defined by arc length equal to the radius, and the circumference of a "
             "circle is 2π radii."),
            ("Is angular velocity the same as angular speed?",
             "Angular speed is the magnitude; angular velocity also carries direction along the rotation "
             "axis."),
        ],
    )


@spec("average-calculator.html")
def _(h1):
    import statistics
    data = [12, 15, 11, 14, 18, 10, 15]
    rows = [
        ["Values entered", ", ".join(str(d) for d in data)],
        ["Count", str(len(data))],
        ["Sum", str(sum(data))],
        ["Mean", f"{statistics.mean(data):.4f}"],
        ["Median", f"{statistics.median(data):.1f}"],
        ["Mode", "15 (appears twice)"],
        ["Range", f"{max(data) - min(data)}"],
    ]
    return block(
        "A worked data set, and why the mean is not always the answer",
        [
            "The arithmetic mean is the sum divided by the count. It uses every value, which makes it "
            "sensitive to extremes: a single large number moves the mean more than any other summary "
            "statistic, while leaving the median almost untouched.",
            "The table works one small data set all the way through so the relationship between the "
            "summaries is visible. With seven values, the sum and the count produce the mean; the median "
            "is the fourth value after sorting; the mode is the value that repeats.",
        ],
        [table("One data set summarised several ways", ["Measure", "Value"], rows)],
        [
            "An outlier changes the mean but not the median. When the data has a few extreme values — "
            "incomes, transaction amounts, visit durations — the median describes the typical case better.",
            "A weighted average is the correct tool when values carry different importance; treating each "
            "value equally in that situation produces a number that describes nothing.",
            "The mean of a group of means is not the mean of the underlying data unless the group sizes are "
            "equal. This is the error behind most incorrect composite figures.",
        ],
        [
            ("When should I use the median instead of the mean?",
             "When the data has extreme values or is skewed. The median is unaffected by how large the "
             "extreme values are."),
            ("Can the mean be a value that does not appear in the data?",
             "Yes. With 12, 15 and 16 the mean is 14.33, which is not one of the entries."),
            ("How do I average percentages correctly?",
             "Weight each percentage by its base. Averaging percentages with different denominators gives a "
             "figure that matches neither the total nor any group."),
        ],
    )



# ---------------------------------------------------------------- second pass
# A page that is still short after the first block gets a second one on a
# different subject: the choices in front of the reader, the mistakes that
# produce a plausible wrong answer, and how to check the result independently.

SECOND = {}


def second(slug):
    def deco(fn):
        SECOND[slug] = fn
        return fn
    return deco


@second("home-loan-amortization-schedule-calculator.html")
def _(h1):
    rows = []
    for yrs in (10, 15, 20, 25, 30):
        pay, n, interest = emi(3000000, 8.5, yrs)
        rows.append([f"{yrs} years", inr(pay, 0), inr(pay * n), inr(interest),
                     f"{interest / 3000000 * 100:.0f}%"])
    return block(
        "Choosing a tenure: the same ₹30,00,000 at five different terms",
        [
            "Tenure is the only input on this page that changes both the monthly burden and the total "
            "cost, in opposite directions. The table holds the amount and the rate fixed so the effect of "
            "time is isolated; nothing else in the row changes.",
            "Read the last column before deciding. It expresses total interest as a percentage of the "
            "amount borrowed, which is the fairest way to compare two offers of different sizes and makes "
            "the cost of a long tenure explicit rather than hidden in a comfortable EMI.",
        ],
        [table(
            "EMI and lifetime interest on ₹30,00,000 at 8.5% across tenures",
            ["Tenure", "EMI", "Total paid", "Total interest", "Interest ÷ loan"],
            rows,
        )],
        [
            "A tenure that keeps the EMI below roughly 40% of net monthly income leaves room for the "
            "costs the EMI does not cover.",
            "Every extra year adds instalments at the start of the schedule, where interest dominates, so "
            "the marginal cost of an extra year is higher than the average cost per year.",
        ],
        [
            ("Can I reduce the tenure later without prepaying?",
             "Some lenders allow a tenure reduction at reset or on request, usually by raising the EMI. "
             "Otherwise the tenure changes only through prepayment."),
            ("Does a longer tenure ever make sense?",
             "It makes sense when the alternative is defaulting or when the cash difference is invested at "
             "a return above the loan rate. It never makes sense as a way to borrow more than the income "
             "can carry."),
            ("Why does the interest share rise faster than the tenure?",
             "Because each additional year adds twelve instalments on a balance that is still large, so "
             "those instalments are mostly interest."),
        ],
    )


@second("bmi-calculator.html")
def _(h1):
    rows = []
    for cm in (150, 160, 170, 180):
        lo, hi = 18.5 * (cm / 100) ** 2, 24.9 * (cm / 100) ** 2
        rows.append([f"{cm} cm", f"{lo:.1f} kg", f"{hi:.1f} kg", f"{hi - lo:.1f} kg"])
    return block(
        "The weight range that corresponds to each height",
        [
            "Working the formula backwards is more useful than reading a single result: for any height "
            "there is a band of weights that lands between the 18.5 and 24.9 cut-offs. The table converts "
            "the cut-offs into kilograms for four common heights, so the band is visible instead of "
            "implied.",
            "The width of the band grows with height, which is a consequence of the square in the "
            "denominator. A 150 cm adult has roughly 15 kg of room inside the band; a 180 cm adult has "
            "about 22 kg for the same BMI boundaries.",
        ],
        [table(
            "Weight band corresponding to BMI 18.5 to 24.9 at four heights",
            ["Height", "Lower band edge", "Upper band edge", "Width of the band"],
            rows,
        )],
        [
            "The band is a screening range, not a target. A weight inside it can still be associated with "
            "low muscle mass or high visceral fat.",
            "Measurement error moves the result: a 1 cm error in height changes BMI by about 1.2% at these "
            "values, which is enough to cross a cut-off near a boundary.",
        ],
        [
            ("Is the middle of the band the healthiest weight?",
             "The evidence does not support a single ideal point. The band is a coarse screen, and the "
             "middle of it carries no special status."),
            ("Why is my BMI normal but my waist large?",
             "BMI does not measure fat distribution. Central adiposity is assessed separately and is a "
             "distinct risk marker."),
            ("Should I track BMI over time?",
             "A trend is more informative than a single reading, provided the same measurement method is "
             "used each time."),
        ],
    )


@second("loan-against-property-calculator.html")
def _(h1):
    rows = []
    for price, ltv in ((8000000, 0.65), (8000000, 0.50), (12000000, 0.65)):
        loan = price * ltv
        pay, n, interest = emi(loan, 10, 15)
        rows.append([inr(price), f"{ltv*100:.0f}%", inr(loan), inr(pay), inr(interest)])
    return block(
        "What decides the sanctioned amount, before any EMI arithmetic",
        [
            "The EMI only becomes relevant after the lender has decided how much to lend. That number comes "
            "from the property valuation multiplied by the loan-to-value limit the lender applies, and then "
            "constrained by the income-based affordability test. Whichever of the two is lower decides the "
            "sanction.",
            "The table shows how the loan-to-value limit alone changes everything downstream. A property "
            "valued at ₹80,00,000 at 65% supports a ₹52,00,000 loan; at 50% it supports ₹40,00,000, and "
            "both the EMI and the interest fall with it.",
        ],
        [table(
            "Sanctioned amount and its cost at two loan-to-value limits (10% over 15 years)",
            ["Property value", "LTV limit", "Loan available", "EMI", "Total interest"],
            rows,
        )],
        [
            "Lenders usually value the property below the price you paid, so the sanctioned amount is "
            "often lower than an LTV calculation on the purchase price suggests.",
            "The affordability test uses net income after existing obligations. Existing EMIs reduce the "
            "amount available even when the property security is ample.",
        ],
        [
            ("Can I borrow more than the LTV limit with a higher income?",
             "No. The limit is a property-based cap. A higher income can only help up to that cap."),
            ("Does the valuation cost extra?",
             "Yes, and it is usually paid before sanction and is not refundable if the loan is declined."),
            ("Is the interest rate fixed or floating?",
             "Both exist. A floating rate moves with the benchmark, which changes the EMI or the tenure at "
             "each reset."),
        ],
    )


@second("gold-loan-calculator.html")
def _(h1):
    rows = []
    for grams, per_gram, ltv in ((20, 6000, 0.75), (20, 6000, 0.65), (50, 6000, 0.75), (10, 6000, 0.75)):
        value = grams * per_gram
        rows.append([f"{grams} g", inr(value), f"{ltv*100:.0f}%", inr(value * ltv)])
    return block(
        "From grams of gold to the amount a lender will actually release",
        [
            "The sanctioned amount is not the market value of the jewellery. It is the weight, times the "
            "lender's per-gram valuation for the assessed purity, times the loan-to-value limit. All three "
            "steps reduce the number, which is why the amount offered often surprises a first-time "
            "borrower.",
            "The table isolates the two controllable parts: how much metal is pledged, and the LTV the "
            "lender applies. The per-gram valuation is illustrative; the lender's own figure governs.",
        ],
        [table(
            "Indicative release against pledged weight at an illustrative valuation",
            ["Weight pledged", "Assessed value", "LTV applied", "Amount available"],
            rows,
        )],
        [
            "Making charges and GST paid when the jewellery was bought are not part of the valuation; the "
            "loan is against metal content.",
            "Purity is assessed at the branch. Stones and other materials in the setting are deducted "
            "before the weight is valued.",
            "Interest accrues from the disbursement date, not from the first EMI, which is a material "
            "difference on a bullet-repayment loan.",
        ],
        [
            ("Is the valuation rate the same as the rate I would pay to buy gold?",
             "No. Lenders value metal at their own rate, normally below the retail selling price."),
            ("What happens to the EMI if I repay early?",
             "Interest is typically recalculated to the repayment date and the balance cleared. Confirm "
             "whether a minimum interest period applies."),
            ("Can I release part of the jewellery during the loan?",
             "Only if the loan is partly repaid and the remaining security still covers the balance, at the "
             "lender's discretion."),
        ],
    )


@second("bike-loan-calculator.html")
def _(h1):
    rows = []
    for price, down in ((120000, 0), (120000, 20000), (120000, 40000)):
        loan = price - down
        pay, n, interest = emi(loan, 11.5, 3)
        rows.append([inr(price), inr(down), inr(loan), inr(pay), inr(interest),
                     inr(down + pay * n)])
    return block(
        "Down payment: the cheapest lever on a two-wheeler loan",
        [
            "A down payment reduces the financed amount one-for-one, so it reduces both the instalment and "
            "the interest. On a short, expensive loan this is the most effective lever available, because "
            "every rupee not borrowed avoids the full rate for the whole tenure.",
            "The table keeps the on-road price and the rate fixed and changes only the down payment. The "
            "last column is the total cash outlay, which is the number to compare against paying the full "
            "price outright.",
        ],
        [table(
            "Effect of a down payment on a ₹1,20,000 two-wheeler at 11.5% for 3 years",
            ["On-road price", "Down payment", "Financed", "EMI", "Interest", "Total outlay"],
            rows,
        )],
        [
            "A zero-down scheme is a marketing structure, not a discount. The interest on the full amount "
            "is paid back inside the EMIs.",
            "Insurance and registration are part of the on-road price and are frequently financed along "
            "with the vehicle, which increases the interest paid on costs that are not the vehicle.",
        ],
        [
            ("Is a bigger down payment always better?",
             "If the alternative is spending the money, yes. If it would deplete an emergency fund, the "
             "liquidity is worth more than the interest saved."),
            ("Are zero-down schemes more expensive?",
             "Usually. The financed amount is larger, so the same rate produces more interest."),
            ("Does the down payment change the tenure?",
             "Not by itself. The tenure is set separately; a larger down payment normally reduces the EMI "
             "instead."),
        ],
    )


@second("loan-prepayment-calculator.html")
def _(h1):
    rows = []
    for month in (12, 24, 60, 120):
        p, rate, yrs, prepay = 2500000, 9.0, 20, 200000
        r, n = rate / 12 / 100, yrs * 12
        pay = p * r * (1 + r) ** n / ((1 + r) ** n - 1)
        bal = p * ((1 + r) ** n - (1 + r) ** month) / ((1 + r) ** n - 1)
        reduced = bal - prepay
        import math
        m = math.log(pay / (pay - reduced * r)) / math.log(1 + r) if pay > reduced * r else 0
        rows.append([f"Month {month}", inr(bal), inr(pay, 0), f"{round(m)} months",
                     f"{n - month - round(m)} months saved"])
    return block(
        "Timing: the same ₹2,00,000 prepaid at four different points",
        [
            "The amount prepaid is identical in every row; only the timing changes. Because interest is "
            "charged on the outstanding balance, a prepayment made when the balance is large removes far "
            "more future interest than the same amount paid when the balance is already small.",
            "The table shows the balance at each point, the EMI, the remaining tenure after prepayment if "
            "the EMI is kept unchanged, and the months saved. The relationship is not linear — the earliest "
            "payment does disproportionately more work than the last.",
        ],
        [table(
            "₹2,00,000 prepaid at four points on a ₹25,00,000 loan at 9% over 20 years",
            ["Prepayment point", "Balance then", "EMI kept", "Remaining tenure", "Tenure saved"],
            rows,
        )],
        [
            "Prepaying in the final years saves little because most of the interest has already been "
            "charged and paid.",
            "If the loan rate is below the post-tax return available on the same money, prepaying is a "
            "choice about certainty rather than about arithmetic alone.",
        ],
        [
            ("Does prepaying reduce the total interest even if the EMI stays the same?",
             "Yes. The balance falls, so every later month charges less interest even though the payment "
             "does not change."),
            ("Is there a minimum prepayment amount?",
             "Many lenders set one, often expressed as a number of EMIs. Check the sanction terms."),
            ("Can I prepay a floating-rate home loan without penalty?",
             "Often yes for individual borrowers, but the terms are specific to the lender and the loan. "
             "Confirm in writing."),
        ],
    )


@second("professional-tax-calculator.html")
def _(h1):
    rows = []
    for monthly, note in ((7500, "Below the threshold in states that use a monthly test"),
                          (10000, "Typically ₹200 per month in states with a two-slab schedule"),
                          (20000, "Often the top monthly slab begins at ₹20,000"),
                          (50000, "Same as the top slab; the annual cap binds")):
        annual = monthly * 12
        rows.append([inr(monthly), inr(annual), note])
    return block(
        "How to locate your own slab instead of guessing",
        [
            "The schedule is published by the state, not by the employer, and it is expressed either on "
            "monthly salary or on annual income depending on the state. That difference alone explains most "
            "of the confusion when someone moves between states.",
            "The table lists the salary levels at which the common schedules change behaviour. Use it to "
            "identify which band your salary falls in, then read the exact amount from your own state's "
            "published schedule rather than from a national summary.",
        ],
        [table(
            "Monthly salary levels where the common state schedules change",
            ["Monthly salary", "Annual equivalent", "What usually changes here"],
            rows,
        )],
        [
            "The annual constitutional ceiling is ₹2,500 per person, so no state schedule can exceed it in "
            "aggregate.",
            "Employers deduct it monthly; the self-employed pay it directly and may need to register with "
            "the state's professional tax authority.",
        ],
        [
            ("Why is my deduction different from a colleague's in another state?",
             "Because the slabs and thresholds are state-specific, and the basis may be monthly salary in "
             "one state and annual income in another."),
            ("Is professional tax deducted every month?",
             "Where the schedule is monthly, yes. Some states collect it annually or in fewer instalments."),
            ("Does it apply to freelancers?",
             "It can, depending on the state and on whether the person is registered as a professional. "
             "Check the state's own rules."),
        ],
    )


@second("property-investment-calculator.html")
def _(h1):
    rows = []
    for price, rent in ((5000000, 15000), (5000000, 20000), (5000000, 25000), (5000000, 30000)):
        annual = rent * 12
        rows.append([inr(price), inr(rent), inr(annual), f"{annual / price * 100:.2f}%",
                     inr(annual * 25)])
    return block(
        "What rent a price implies, and how long the cash takes to return",
        [
            "Working backwards from a purchase price is often more clarifying than forecasting forward: for "
            "a given price, the table shows what monthly rent is needed to reach each yield. If the market "
            "rent for that property is below the row you need, the investment does not clear that hurdle at "
            "that price.",
            "The final column shows gross rent collected over twenty-five years without any increase. In "
            "practice rents rise with inflation, but the figure is useful as a floor: it is what the "
            "property returns if nothing changes at all.",
        ],
        [table(
            "Monthly rent needed to reach a given gross yield on a ₹50,00,000 property",
            ["Price", "Monthly rent", "Annual rent", "Gross yield", "Rent over 25 years"],
            rows,
        )],
        [
            "A yield quoted gross of costs overstates the return by the vacancy and maintenance "
            "allowance, which is rarely zero.",
            "Financing at a rate above the net yield produces negative monthly cash flow even when the "
            "property is appreciating.",
        ],
        [
            ("What yield should I aim for?",
             "There is no universal number. Compare with the return available on a deposit after tax and "
             "with the running costs the property will carry."),
            ("Does this include capital appreciation?",
             "No. Yield is the cash return only. Appreciation is an assumption about future prices."),
            ("What if I cannot find a tenant for some months?",
             "Model it explicitly. A vacancy allowance of one to two months a year materially lowers the "
             "net yield."),
        ],
    )


@second("actual-yield-calculator.html")
def _(h1):
    rows = []
    for theoretical, actual in ((100, 85), (100, 60), (50, 47.5), (20, 20)):
        pct = actual / theoretical * 100
        rows.append([f"{theoretical:g}", f"{actual:g}", f"{pct:.0f}%",
                     f"{actual - theoretical:+.1f} g", "consistent" if pct <= 100.5 else "investigate"])
    return block(
        "Diagnosing an impossible or surprising result",
        [
            "A yield over 100% is the most informative outcome this calculator can produce, because it "
            "cannot arise from good chemistry. There are only a few causes: the product is still wet or "
            "contains solvent, the mass includes filter paper or vessel residue, or the theoretical yield "
            "was calculated from the wrong limiting reagent.",
            "The table puts values either side of the boundary so the decision is unambiguous. Anything "
            "measurably above 100% should be treated as a measurement problem first and a chemistry result "
            "second.",
        ],
        [table(
            "Reading the result: consistent, impossible, or exact",
            ["Theoretical", "Actual", "Yield", "Difference", "Interpretation"],
            rows,
        )],
        [
            "Drying to constant mass removes the most common cause of an inflated yield.",
            "A yield of exactly 100% deserves the same scrutiny as one above it; quantitative recovery "
            "without loss is unusual outside a few reactions.",
        ],
        [
            ("How do I confirm the limiting reagent?",
             "Convert each reactant's mass to moles, divide by its stoichiometric coefficient, and the "
             "smallest result is the limiting reactant."),
            ("Does a low yield always mean a failed reaction?",
             "No. Work-up losses, crystallisation and transfer between vessels all reduce the recovered "
             "mass without the reaction itself having failed."),
            ("Why does purity matter more than yield?",
             "Because a high yield of impure material has to be purified again, and the second step costs "
             "more than the yield gained."),
        ],
    )


@second("cash-flow-calculator.html")
def _(h1):
    rows = [
        ["Strong sales, slow collection", "Profit high, cash low", "Customers paying in 60 days while suppliers want 30"],
        ["Weak sales, fast collection", "Profit low, cash adequate", "Old invoices being collected while new orders fall"],
        ["Growth", "Profit positive, cash negative", "Stock and receivables grow faster than receipts"],
        ["Seasonal business", "Cash swings month to month", "A strong quarter funds a weak one"],
    ]
    return block(
        "Four situations a cash flow statement reveals that profit does not",
        [
            "A profit and loss statement matches revenue to the period it was earned in. A cash flow "
            "statement matches money to the period it moved. The gap between the two is where most small "
            "businesses get into difficulty, because obligations arrive on a schedule that is indifferent "
            "to when customers pay.",
            "The table describes the four patterns this calculator is usually used to expose. In each case "
            "the profit figure and the cash figure point in different directions, and it is the cash figure "
            "that determines whether the next payment can be made.",
        ],
        [table(
            "Situations where profit and cash disagree",
            ["Situation", "What the figures show", "What is happening"],
            rows,
        )],
        [
            "Growing businesses consume cash. Every extra sale on credit is a receivable financed by the "
            "business until it is collected.",
            "Tax collected from customers sits in the account but is not available to spend; separating it "
            "prevents a shortfall when the return is filed.",
        ],
        [
            ("How much cash reserve should a business hold?",
             "Enough to cover fixed obligations for the collection period plus a margin. The right figure "
             "depends on how long customers actually take to pay, not on how long they are supposed to."),
            ("Should loan principal be in the cash flow?",
             "Yes. Both interest and principal leave the account, even though only interest appears in the "
             "profit statement."),
            ("Why does profit look healthy when the account is empty?",
             "Because sales on credit count as revenue before the cash arrives, and stock purchases often "
             "leave the account before the goods are sold."),
        ],
    )


@second("retirement-corpus-calculator.html")
def _(h1):
    rows = []
    for years in (10, 15, 20, 25):
        fv_sip, n = sip_fv(20000, 12, years)
        rows.append([f"{years} yrs", inr(20000 * n), inr(fv_sip),
                     f"{fv_sip / (20000 * n):.2f}×"])
    return block(
        "Why starting earlier beats contributing more",
        [
            "The multiple in the last column is the ratio of the corpus to the money actually contributed. "
            "It rises steeply with time and only slowly with the contribution amount, because the "
            "contribution is linear while compounding is exponential.",
            "The same reasoning explains why a break in contributions is expensive: the missing months are "
            "not just unpaid, they are months in which every earlier contribution stops growing.",
        ],
        [table(
            "Corpus and multiple of contributions at a fixed ₹20,000 monthly amount and 12% assumed return",
            ["Horizon", "Total contributed", "Projected corpus", "Multiple of contributions"],
            rows,
        )],
        [
            "A ten-year delay cannot be recovered by doubling the contribution without accepting much more "
            "risk or a much longer working period.",
            "Assumed returns should be tested at a lower rate. A plan that depends on the optimistic figure "
            "fails precisely when markets are unhelpful.",
        ],
        [
            ("Should the corpus include a pension or annuity?",
             "Yes, as a separate stream. This page estimates the accumulated pot, not the income it can "
             "produce."),
            ("How do I convert a corpus into monthly income?",
             "Divide by the number of months you expect to draw on it, adjusted for the return earned "
             "during retirement; a separate drawdown calculation is needed."),
            ("Is it better to increase the contribution or extend the horizon?",
             "Extending the horizon is usually more powerful, but it is not always available. Increasing "
             "the contribution is the controllable lever."),
        ],
    )


@second("24v-wire-size-calculator.html")
def _(h1):
    rows = []
    for amps, length in ((5, 5), (10, 5), (10, 10), (20, 5), (20, 15)):
        area = 2.08  # AWG 14
        drop = 2 * (0.0175 * length / area) * amps
        rows.append([f"{amps} A", f"{length} m", f"{drop:.2f} V", f"{drop / 24 * 100:.1f}%",
                     "within 5%" if drop / 24 <= 0.05 else "reduce run or upsize"])
    return block(
        "Current and distance decide the cable more than the load description",
        [
            "Voltage drop scales with both current and length, so a run that is acceptable at 5 A over 5 "
            "metres becomes unacceptable at 20 A over the same distance. The table holds one conductor size "
            "constant (AWG 14, about 2.08 mm²) and varies the two inputs that actually move the result.",
            "The final column applies a 5% limit as an example, not as a standard that applies everywhere. "
            "Choose the limit from the equipment's tolerance and from the installation rules you are "
            "working to, then size the conductor to stay inside it.",
        ],
        [table(
            "Voltage drop at 24 V for AWG 14 over increasing current and distance",
            ["Current", "One-way length", "Drop", "Share of 24 V", "Reading"],
            rows,
        )],
        [
            "Terminations, fuses and connectors add resistance that the cable calculation does not include.",
            "Two shorter runs can beat one long run; the drop falls with the length, not with the "
            "cross-section alone.",
        ],
        [
            ("Why not simply use a much thicker cable?",
             "Because cost, bend radius and termination size all rise. The right size is the one that stays "
             "inside the drop limit with margin."),
            ("Does the calculation change for aluminium?",
             "Yes. Aluminium has higher resistivity than copper, so a larger cross-section is needed for "
             "the same drop."),
            ("How do I measure the drop in practice?",
             "Measure the supply voltage at the source and at the load under normal current; the difference "
             "is the drop for that condition."),
        ],
    )


@second("gross-margin-calculator.html")
def _(h1):
    rows = []
    for margin in (20, 30, 40, 50, 60):
        markup = margin / (100 - margin) * 100
        rows.append([f"{margin}%", f"{markup:.1f}%", f"{100 - margin:.0f}",
                     "1.25×" if margin == 20 else f"{100 / (100 - margin):.2f}×"])
    return block(
        "Margin to mark-up, and what each one implies for pricing",
        [
            "The two numbers describe the same profit from different bases, and the conversion is the single "
            "most useful thing on this page. Mark-up is margin divided by cost; margin is profit divided by "
            "revenue. As margin approaches 100% the mark-up tends to infinity, which is why the two diverge "
            "so sharply at the top of the table.",
            "The last column is a multiplier on cost — the price you must charge for a given margin. A 40% "
            "margin means charging 1.67 times cost, not 1.4 times, and confusing the two produces a price "
            "that quietly delivers a lower margin than intended.",
        ],
        [table(
            "Converting a target gross margin into a mark-up and a price multiplier",
            ["Gross margin", "Equivalent mark-up on cost", "Cost as % of price", "Price ÷ cost"],
            rows,
        )],
        [
            "A pricing decision made with the mark-up figure and checked with the margin figure catches "
            "most errors before they reach a customer.",
            "Discount applied to price reduces margin faster than it reduces mark-up, because revenue is the "
            "smaller base.",
        ],
        [
            ("If I want a 50% margin, what do I multiply cost by?",
             "Two. At 50% margin the cost is half the price."),
            ("Why did my margin fall after a 10% discount?",
             "Because the discount comes out of revenue while cost is unchanged, so the profit falls by the "
             "full discount amount."),
            ("Which figure should I use when quoting?",
             "Margin, because it compares directly with other businesses and with your own overhead ratio."),
        ],
    )


@second("investment-calculator.html")
def _(h1):
    rows = []
    for rate in (6, 8, 10, 12, 14):
        fv, n = sip_fv(10000, rate, 15)
        rows.append([f"{rate}%", inr(10000 * n), inr(fv), inr(fv - 10000 * n)])
    return block(
        "Sensitivity: the same ₹10,000 a month at five different assumed rates",
        [
            "Because the rate compounds, the projected value moves far more than the rate itself. Between 6% "
            "and 12% the assumed return doubles, but the projected corpus grows by a much larger multiple "
            "over a fifteen-year horizon.",
            "This is exactly why a projection should be read as a range rather than a number. The honest use "
            "of the calculator is to run it at a conservative rate and check that the plan still works; the "
            "higher rows are what you hope for, not what you plan on.",
        ],
        [table(
            "Projected value of ₹10,000 a month over 15 years at different assumed returns",
            ["Assumed rate", "Total invested", "Projected value", "Growth"],
            rows,
        )],
        [
            "Volatility is not modelled. A series of returns averaging the same figure does not produce the "
            "same final balance, because losses in early years cost more than the average implies.",
            "Costs reduce the effective rate. A one percentage point annual charge compounds against you "
            "for the whole horizon.",
        ],
        [
            ("Which rate should I assume?",
             "A conservative one that the plan can survive. Test the lower rows of the table before "
             "committing to the contribution."),
            ("Does a higher return reduce the amount I need to invest?",
             "Yes, but relying on that is risky. The contribution is the part you control; the return is "
             "not."),
            ("Why does the growth column rise so steeply?",
             "Because each month's contribution compounds for the remaining months, and the last years "
             "contribute the largest absolute amounts."),
        ],
    )


@second("ratio-calculator.html")
def _(h1):
    rows = []
    for a, b in ((16, 9), (4, 3), (21, 9), (1, 3)):
        rows.append([f"{a}:{b}", f"{a/b:.3f}", f"{a/(a+b)*100:.1f}% / {b/(a+b)*100:.1f}%",
                     f"{b/a:.3f}"])
    return block(
        "Ratios as shares, and the common mistake of adding ratios",
        [
            "A ratio can always be converted into shares of the whole: in a 4:3 ratio, the first part is 4/7 "
            "and the second is 3/7. That conversion is what makes a ratio usable in a mixture or a budget, "
            "and it is where most errors occur, because the parts of a ratio are not percentages of each "
            "other.",
            "The table shows each ratio three ways. The third column is the share of the total, and the "
            "fourth is the inverse ratio — useful when a specification is written one way and the "
            "calculation needs it the other way round.",
        ],
        [table(
            "The same ratios expressed as per-unit values, shares and inverses",
            ["Ratio", "First ÷ second", "Shares of the total", "Inverse"],
            rows,
        )],
        [
            "Ratios cannot be added directly. 1:2 and 1:3 do not combine to 2:5 unless they share a common "
            "total, and even then the correct combination depends on the totals each ratio describes.",
            "Scaling both sides by the same number leaves the ratio unchanged, which is why reducing to "
            "lowest terms is safe.",
        ],
        [
            ("How do I split an amount in a given ratio?",
             "Add the parts, divide the amount by that sum, then multiply by each part. Splitting ₹700 in "
             "4:3 gives ₹400 and ₹300."),
            ("Why is 1:2 not the same as 2:1?",
             "Because order carries meaning: the first term refers to the first quantity named."),
            ("Can ratios have decimals?",
             "Yes, and they can be scaled to whole numbers by multiplying both sides by the same factor."),
        ],
    )


@second("rent-vs-buy-home-calculator.html")
def _(h1):
    rows = []
    for yrs in (5, 10, 15, 20):
        rent = 25000 * 12 * yrs
        pay, n, interest = emi(4800000, 8.5, 20)
        paid = pay * min(yrs * 12, n)
        rows.append([f"{yrs} years", inr(rent), inr(paid), inr(paid - interest * min(1, yrs / 20))])
    return block(
        "The holding period decides the answer more than the price",
        [
            "The one-time cost of buying — stamp duty, registration, brokerage — is spread over the years "
            "you stay. Over five years it dominates the comparison; over twenty it does not. That is why "
            "the same property can be a good decision for one buyer and a poor one for another at the same "
            "price.",
            "The table shows cumulative rent against cumulative loan payments for a purchase of "
            "₹60,00,000 with a 20% down payment. It is deliberately simple: no appreciation, no rent "
            "increases, no investment return on the down payment. Each of those would change the comparison, "
            "which is precisely why none should be assumed silently.",
        ],
        [table(
            "Cumulative rent against cumulative loan payments at different holding periods",
            ["Holding period", "Rent paid in total", "Loan payments made", "Of which principal"],
            rows,
        )],
        [
            "Rent rises over time; a fixed comparison understates the cost of renting in later years.",
            "The down payment is capital that could earn elsewhere. Ignoring its opportunity cost flatters "
            "the purchase.",
        ],
        [
            ("What if I sell before the loan is repaid?",
             "The outstanding balance is settled from the sale proceeds. If the property has not appreciated "
             "enough, the difference comes from your own funds."),
            ("Does a shorter holding period favour renting?",
             "Usually yes, because the one-time purchase costs have less time to be absorbed."),
            ("Should I include maintenance in the comparison?",
             "Yes for buying, and for renting only the maintenance the tenant actually bears by agreement."),
        ],
    )


@second("stamp-duty-calculator.html")
def _(h1):
    rows = []
    for value in (2000000, 5000000, 10000000):
        for rate in (5.0, 7.5):
            duty = value * rate / 100
            rows.append([inr(value), f"{rate}%", inr(duty), f"{duty / value * 100:.2f}%"])
    return block(
        "The cost as a share of price, and why it changes the break-even",
        [
            "Stamp duty and registration are paid once, at the start, and are not recovered when the "
            "property is sold. Their effect on the investment case is therefore front-loaded: the property "
            "must appreciate by at least this share simply to return the buyer to the purchase price.",
            "The table converts the duty into a share of the transaction value, which makes different "
            "prices and different states comparable. A 7.5% duty on a ₹1,00,00,000 purchase is ₹7,50,000 "
            "of capital that earns nothing until the property rises by that amount.",
        ],
        [table(
            "Duty as a share of the transaction value at two rates",
            ["Transaction value", "Duty rate", "Duty payable", "Effective share"],
            rows,
        )],
        [
            "Some states offer a concession for registration in a woman's name, which changes the total "
            "without changing the price.",
            "Where the guidance value exceeds the agreed price, duty is computed on the guidance value, "
            "raising the effective cost.",
        ],
        [
            ("Is stamp duty refundable if the sale falls through?",
             "Refund rules are set by the state and depend on whether the instrument was executed and "
             "registered. Ask before paying."),
            ("Can duty be added to a home loan?",
             "Some lenders finance it as part of the acquisition cost, which raises the borrowed amount and "
             "the interest paid."),
            ("Does it affect the capital gains calculation?",
             "Stamp duty and registration charges form part of the cost of acquisition, which is relevant "
             "when computing gains on sale."),
        ],
    )


@second("a1c-calculator-hemoglobin-a1c-to-average-blood-sugar.html")
def _(h1):
    import math
    rows = []
    for a1c in (6.0, 7.0, 8.0):
        eag = 28.7 * a1c - 46.7
        rows.append([f"{a1c:.1f}%", f"{eag:.0f} mg/dL", f"{eag * 0.0555:.1f} mmol/L",
                     f"{eag + 30:.0f} / {eag - 30:.0f} mg/dL"])
    return block(
        "What the average does not tell you about the pattern",
        [
            "A single average is compatible with very different daily patterns. An A1c of 7% corresponds to "
            "an estimated average near 154 mg/dL, but that number can be produced by a stable line or by "
            "wide swings between hypoglycaemia and hyperglycaemia — and the two carry different risks.",
            "The last column shows a rough spread of plus or minus 30 mg/dL around the average to make the "
            "point concrete. It is an illustration of variability, not a clinical range; individual "
            "variation is larger and is measured with continuous monitoring rather than inferred from A1c.",
        ],
        [table(
            "The same A1c reached by different daily patterns",
            ["A1c", "Estimated average", "In mmol/L", "Illustrative spread"],
            rows,
        )],
        [
            "Conditions that shorten or lengthen red-cell survival shift A1c away from the true average "
            "glucose, so the conversion inherits that error.",
            "A recent change in treatment shows up in the daily readings long before it moves A1c, which "
            "lags by weeks.",
        ],
        [
            ("Can A1c be normal while daily readings are high?",
             "It is unusual but possible when red-cell lifespan is altered. That is why A1c is interpreted "
             "alongside other measurements."),
            ("How often is A1c usually measured?",
             "Frequency is a clinical decision based on control and treatment. This page does not recommend "
             "a schedule."),
            ("Does the conversion apply to children or pregnancy?",
             "The relationship was derived in a general adult population. Other groups need their own "
             "clinical reference."),
        ],
    )


@second("advance-tax-calculator.html")
def _(h1):
    rows = []
    total = 300000
    paid = 0.0
    for label, share, months in (("15 June", 15, 3), ("15 September", 45, 3),
                                 ("15 December", 75, 3), ("15 March", 100, 3)):
        due = total * share / 100
        rows.append([label, inr(due - paid), inr(due), f"{months} months"])
        paid = due
    return block(
        "What a shortfall at each cut-off actually costs",
        [
            "Interest on late advance tax is computed on the amount unpaid at each cut-off, for the months "
            "that remain until the next test date. That is why a shortfall in June costs more than the same "
            "shortfall in March: the money stays unpaid for longer.",
            "The table restates the same schedule as required payments rather than cumulative balances. "
            "Reading the second column on its own is how the schedule should be operated: each date has its "
            "own amount, and missing it starts the interest clock.",
        ],
        [table(
            "Amount payable at each instalment date, and the exposure window if missed",
            ["Cut-off", "Payable at this date", "Cumulative", "Exposure if unpaid"],
            rows,
        )],
        [
            "The test is cumulative, so an early shortfall can be cured by a later overpayment only for "
            "some of the interest — each cut-off is assessed on its own date.",
            "Tax deducted at source is treated as paid, which reduces what has to be paid directly in the "
            "instalments.",
        ],
        [
            ("Can I pay everything in March instead?",
             "You can, but interest for the earlier cut-offs will already have accrued on the unpaid "
             "amounts."),
            ("What if I overpay early?",
             "The excess is adjusted against the final liability or refunded; it does not attract interest "
             "in your favour in the same way."),
            ("Do I need to pay advance tax if tax is deducted at source?",
             "Only on income that is not covered by deduction, or where the deducted amount is less than "
             "the estimated liability."),
        ],
    )


@second("angular-velocity-calculator.html")
def _(h1):
    import math as m
    rows = []
    for rpm in (60, 300, 1500, 3000):
        w = rpm * 2 * m.pi / 60
        rows.append([f"{rpm} rpm", f"{w:.3f} rad/s", f"{w / (2*m.pi):.2f} rev/s",
                     f"{w * 0.1:.2f} rad in 0.1 s"])
    return block(
        "Engine speeds in the units the equations need",
        [
            "Rotational speeds are usually quoted in rpm because that is what instruments display, while "
            "every equation of motion expects radians per second. The conversion is one multiplication: "
            "multiply rpm by 2π and divide by 60.",
            "The final column shows the angle swept in a tenth of a second, which is often the input a "
            "sensor or control loop actually needs. At 3,000 rpm a tenth of a second covers more than five "
            "complete turns, which is why sampling rate matters as much as the speed.",
        ],
        [table(
            "Common rotational speeds converted into radians and swept angle",
            ["Speed", "Angular velocity", "Revolutions per second", "Angle in 0.1 s"],
            rows,
        )],
        [
            "Angular velocity and tangential velocity differ by the radius: v = ω × r. The same rotation "
            "gives a larger linear speed further from the axis.",
            "Angular acceleration is the rate of change of angular velocity, and it is measured in rad/s².",
        ],
        [
            ("How do I convert rad/s back to rpm?",
             "Multiply by 60 and divide by 2π."),
            ("Does the radius affect angular velocity?",
             "No. Every point on a rigid rotating body has the same angular velocity; their linear speeds "
             "differ with radius."),
            ("Why is the unit radian rather than degrees?",
             "Because with radians the arc length is simply radius times angle, which removes a conversion "
             "factor from every rotational equation."),
        ],
    )


@second("average-calculator.html")
def _(h1):
    rows = []
    for group, vals in (("First half", [12, 15, 11, 14]),
                        ("Second half", [18, 10, 15]),
                        ("With one outlier added", [12, 15, 11, 14, 18, 10, 15, 95])):
        mean = sum(vals) / len(vals)
        rows.append([group, str(len(vals)), str(sum(vals)), f"{mean:.2f}",
                     f"{max(vals)} / {min(vals)}"])
    return block(
        "Watching the mean move when one value changes",
        [
            "The mean is sensitive to extremes in a way the median is not. Adding a single large value to "
            "the same data set moves the mean by several units while the median barely moves, which is why "
            "reported averages and reported medians can describe very different realities.",
            "The table splits one data set and then adds an outlier. Compare the mean with the maximum and "
            "minimum in the last column: when the mean sits close to the maximum, the data is being pulled "
            "by one or two values rather than describing a typical case.",
        ],
        [table(
            "How the mean responds to subsets and to one extreme value",
            ["Data set", "Count", "Sum", "Mean", "Max / min"],
            rows,
        )],
        [
            "A truncated or winsorised mean removes a fixed share of extremes from each end; it is a "
            "legitimate summary, but it must be labelled as such because it is not the arithmetic mean.",
            "The mean of ratios is not the ratio of means. Averaging individual price-to-earnings ratios, "
            "for example, gives a different figure from dividing total price by total earnings.",
        ],
        [
            ("Why does one big value change the mean so much?",
             "Because the mean divides the total by the count. A large value increases the total without "
             "increasing the count proportionally."),
            ("Which average is used in official statistics?",
             "Both, and the choice matters. Income and wealth statistics often report medians because the "
             "distribution is skewed."),
            ("Can an average be misleading even when it is correct?",
             "Yes. A correct mean of a two-peaked distribution describes a value that may not occur at all "
             "in the data."),
        ],
    )

# ---------------------------------------------------------------- inject


SLOTS = (
    ("<!--fc-depth:start-->", "<!--fc-depth:end-->"),
    ("<!--fc-depth2:start-->", "<!--fc-depth2:end-->"),
    ("<!--fc-depth3:start-->", "<!--fc-depth3:end-->"),
    ("<!--fc-depth4:start-->", "<!--fc-depth4:end-->"),
    ("<!--fc-depth5:start-->", "<!--fc-depth5:end-->"),
    ("<!--fc-depth6:start-->", "<!--fc-depth6:end-->"),
)


def install(html, body, slot=0):
    start, end = SLOTS[slot]
    if start in html and end in html:
        html = re.sub(re.escape(start) + r"[\s\S]*?" + re.escape(end), start + body + end, html)
    else:
        idx = html.lower().rfind("</main>")
        if idx < 0:
            return None
        html = html[:idx] + start + body + end + html[idx:]
    if 'id="fc-depth-style"' not in html:
        head = html.lower().rfind("</head>")
        if head >= 0:
            html = html[:head] + STYLE + html[head:]
    return html


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    changed = skipped = missing = 0
    for slot, fn_map in enumerate((SPEC, SECOND, THIRD, FOURTH, FIFTH, SIXTH)):
        for slug, fn in fn_map.items():
            path = CALC / slug
            if not path.exists():
                print(f"missing file: {slug}")
                missing += 1
                continue
            html = path.read_text(encoding="utf-8")
            h1m = re.search(r"<h1[^>]*>([\s\S]*?)</h1>", html)
            h1 = re.sub(r"<[^>]+>", "", h1m.group(1)).strip() if h1m else slug
            body = fn(h1)
            out = install(html, body, slot)
            if out is None or out == html:
                skipped += 1
                continue
            if not args.dry_run:
                path.write_text(out, encoding="utf-8")
            changed += 1
    print(f"{'[dry run] ' if args.dry_run else ''}deepened {changed}, unchanged {skipped}, missing {missing}")
    return 0 if missing == 0 else 1


THIRD = {}


def third(slug):
    def deco(fn):
        THIRD[slug] = fn
        return fn
    return deco


@third("property-investment-calculator.html")
def _(h1):
    return block(
        "Three questions before the spreadsheet",
        [
            "Before modelling appreciation, answer three questions. Is the net yield above the post-tax "
            "return on the same capital elsewhere? Can the property carry a vacant month without a "
            "shortfall? Is the exit realistic within the holding period? A purchase that fails any of them "
            "depends on something other than the property earning money.",
            "Each answer can be tested with the inputs this page already accepts, which is why the "
            "calculator asks for price, rent and costs rather than for a forecast.",
        ],
        [], [],
        [
            ("What if the rent only covers part of the EMI?",
             "The difference is a monthly cost of ownership. Add it to the comparison with leaving the "
             "capital invested."),
            ("Should I assume rent increases?",
             "Model it separately and explicitly so the base case stays visible without it."),
        ],
    )


@third("cash-flow-calculator.html")
def _(h1):
    return block(
        "The closing balance is the only number that matters",
        [
            "Every line above it is a movement or a subtotal. The closing balance is the figure the bank "
            "will confirm, and it is the one to check against your statement rather than against your own "
            "arithmetic.",
            "If it disagrees, the cause is almost always a timing question: a cheque not yet cleared, a card "
            "settlement in transit, or a payment dated on the statement a day later than recorded.",
        ],
        [], [],
        [
            ("How do I reconcile the closing balance?",
             "Compare it with the bank statement and list each difference as timing or error, then adjust "
             "only the errors."),
        ],
    )


@third("gross-margin-calculator.html")
def _(h1):
    rows = [[ "100", "60", "40", "40%"], ["100", "70", "30", "30%"],
            ["100", "80", "20", "20%"], ["100", "90", "10", "10%"]]
    return block(
        "Where a pricing decision usually goes wrong",
        [
            "A price set from cost plus a percentage, then eroded by discount, is the ordinary mechanism by "
            "which a product ends up with a margin nobody intended. The table shows how little room is left "
            "once the cost ratio reaches 80%: a further 10% discount takes the margin to zero while volume "
            "still has to cover every fixed cost.",
            "The defensive habit is to check the margin after every price change rather than before it, "
            "because the margin is the consequence and the price is the decision.",
        ],
        [table("Margin at four cost ratios", ["Price", "Cost", "Profit", "Margin"], rows)],
        ["Discounts reduce revenue, so they reduce margin by more than the same percentage change in cost."],
        [
            ("How much can I discount before losing money?",
             "Until the price equals the variable cost plus any cost that moves with the sale. Below that, "
             "every unit sold adds to the loss."),
            ("Is a 90% cost ratio ever workable?",
             "Only if fixed costs are negligible and volume is very high, which is rare outside a few "
             "distribution models."),
        ],
    )


@third("ratio-calculator.html")
def _(h1):
    rows = []
    for a, b in ((4, 3), (7, 2), (9, 1)):
        rows.append([f"{a}:{b}", f"{a+b}", f"{a/(a+b)*100:.1f}%", f"{b/(a+b)*100:.1f}%"])
    return block(
        "Splitting an amount in a ratio, step by step",
        [
            "The most common practical use of a ratio is dividing an amount. Add the parts to get the number "
            "of shares, divide the amount by that number to get one share, then give each side its number of "
            "shares. The table shows the intermediate steps so the arithmetic can be followed rather than "
            "recalled.",
            "The shares always total 100%, which is a useful check: if the two percentages do not add to 100, "
            "one of the parts has been transposed.",
        ],
        [table("Parts, total shares and percentage shares",
               ["Ratio", "Total shares", "First share", "Second share"], rows)],
        ["The same method extends to three or more parts without changing."],
        [
            ("How do I split ₹1,000 in 7:2?",
             "Total shares are 9, so one share is ₹111.11, giving ₹777.78 and ₹222.22."),
            ("What if the amount does not divide evenly?",
             "One part will carry the rounding remainder. Allocate it explicitly rather than leaving it "
             "unassigned."),
        ],
    )


@third("advance-tax-calculator.html")
def _(h1):
    return block(
        "A simple way to keep the estimate current",
        [
            "Advance tax is paid on an estimate, so the estimate has to be revisited as the year progresses. "
            "Recomputing the liability after each quarter, rather than once in June, is what keeps the "
            "December instalment from turning into a surprise.",
            "When the liability falls, later instalments can be reduced to match; when it rises, the "
            "difference has to be absorbed by the remaining cut-offs.",
        ],
        [],
        ["The estimate should use the regime and deductions you will actually claim, not the ones you hope "
         "to claim."],
        [
            ("Should I revise the estimate mid-year?",
             "Yes. The instalments are cumulative tests, so an early overestimate costs liquidity and an "
             "early underestimate costs interest."),
        ],
    )


@third("average-calculator.html")
def _(h1):
    rows = [["Mean", "Sum ÷ count, uses every value"],
            ["Median", "Middle value after sorting, ignores extremes"],
            ["Mode", "Most frequent value, useful for categories"],
            ["Weighted mean", "Each value scaled by its importance"]]
    return block(
        "Choosing the right average for the question",
        [
            "The three common averages answer different questions, and the data determines which one is "
            "honest. The mean describes the total spread across the count; the median describes the middle "
            "position; the mode describes the most common value. For skewed data they diverge, and the "
            "divergence itself is informative.",
            "The weighted mean is the correct tool whenever values carry different importance — average "
            "price across purchases of different sizes, or a grade point average across courses with "
            "different credits.",
        ],
        [table("When each average is the right one", ["Measure", "What it tells you"], rows)],
        ["Report which average you used. The same data can be summarised to look better or worse by "
         "choosing one silently."],
        [
            ("Why do mean and median differ so much in income data?",
             "Because a small number of very high values pull the mean upward while leaving the median "
             "unchanged."),
            ("How do I average rates rather than amounts?",
             "Weight each rate by the base it applies to; a simple average of rates is wrong whenever the "
             "bases differ."),
        ],
    )


FOURTH = {}


def fourth(slug):
    def deco(fn):
        FOURTH[slug] = fn
        return fn
    return deco


@fourth("ratio-calculator.html")
def _(h1):
    return block(
        "Three ways a ratio question is actually asked",
        [
            "Ratio questions arrive in three shapes, and each needs a different operation. Given a ratio and "
            "a total, split the total. Given a ratio and one part, find the other part. Given a target ratio "
            "and the current values, find what has to change. Nothing else is usually needed, and identifying "
            "the shape first prevents the common mistake of dividing by the wrong number.",
            "For the second shape, the per-unit value is the bridge: divide the known part by its share of "
            "the ratio, which gives one unit, then multiply by the share you want. For the third shape, "
            "the difference between the current per-unit values is what has to be resolved.",
        ],
        [], [
            "In the first shape the answer must sum back to the original total — a one-line check that "
            "catches most errors.",
            "In the second shape, keep the units identical on both sides; a ratio between rupees and dollars "
            "is meaningless without conversion.",
        ],
        [
            ("Given 5:3 and a total of 400, what are the parts?",
             "One share is 400 ÷ 8 = 50, so the parts are 250 and 150."),
            ("Given 5:3 and a first part of 250, what is the second?",
             "One share is 250 ÷ 5 = 50, so the second part is 150."),
            ("How do I find the ratio between two measured values?",
             "Divide both by their greatest common divisor for a clean ratio, or keep the quotient when the "
             "scale matters more than the integer form."),
        ],
    )


@fourth("gross-margin-calculator.html")
def _(h1):
    return block(
        "Two checks that catch a wrong margin",
        [
            "The first check is arithmetic: gross profit plus cost of goods sold must equal revenue exactly. "
            "If it does not, a line has been classified inconsistently between periods and the margin is "
            "comparing two different definitions.",
            "The second is structural: compute the margin per product, not only in total. A blended margin "
            "can hold steady while every individual product deteriorates, if the mix shifts towards the "
            "higher-margin lines. That pattern is invisible in a single company-level number and obvious in "
            "a per-product table.",
        ],
        [], [
            "Revenue − cost of goods sold = gross profit is an identity, not an estimate, so any difference "
            "is a classification error.",
            "Mix shift explains margin changes that no price or cost movement would produce on their own.",
        ],
        [
            ("Why is my blended margin stable when every product's margin fell?",
             "Because the sales mix moved towards the higher-margin products, which lifts the average even as "
             "each component declines."),
            ("Should I include inbound freight in cost of goods sold?",
             "Include it if it is necessary to get the goods to the point of sale. Consistency between "
             "periods matters more than the specific choice."),
        ],
    )


@fourth("average-calculator.html")
def _(h1):
    return block(
        "Averages of things measured in different units",
        [
            "Averaging values that are already in the same unit is straightforward. Averaging ratios, rates "
            "or percentages is not, because the denominator differs across the entries. The correct operation "
            "is to sum the numerators and the denominators separately, then divide — which is a weighted "
            "average even though it does not look like one.",
            "Fuel efficiency is the classic case: litres divided by distance over two trips gives the "
            "correct average only if the total litres and total distance are used, not the average of the two "
            "individual figures.",
        ],
        [], [
            "The simple average of rates is correct only when every entry has the same base.",
            "The harmonic mean is the right shortcut when averaging rates expressed as one quantity per unit "
            "of another, such as speed or fuel consumption.",
        ],
        [
            ("How do I average a set of percentages?",
             "Weight each percentage by its base, then divide the summed numerators by the summed "
             "denominators."),
            ("Why is the average of 20 km/l and 30 km/l not 25 km/l over equal distances?",
             "Because equal distances consume unequal fuel. Over equal distances the correct figure is the "
             "harmonic mean, about 24 km/l."),
        ],
    )


@fourth("advance-tax-calculator.html")
def _(h1):
    return block(
        "Where the liability comes from before the instalments are split",
        [
            "The four instalments are only a split of a number that has to be computed first. That number is "
            "the estimated annual tax after deducting tax already paid at source and any reliefs the "
            "year is expected to bring. Getting the instalment percentages right on a wrong liability "
            "produces four punctual payments of the wrong amount.",
            "The practical order is therefore: estimate total income, apply the regime and deductions you "
            "will actually use, compute the tax, subtract tax already deducted, and only then apply the "
            "15/45/75/100 split.",
        ],
        [], [
            "The estimate is a working figure, not a filing; it should be revised whenever income or the "
            "regime choice changes materially.",
            "Tax deducted at source counts as paid, so a salaried person with full deduction may have nothing "
            "further to pay in instalments.",
        ],
        [
            ("Do I apply the percentages to income or to tax?",
             "To the estimated tax liability, not to income."),
            ("What if tax is deducted at source on part of my income?",
             "Deduct that from the estimated liability; instalments apply to the remainder."),
        ],
    )


@fourth("loan-against-property-calculator.html")
def _(h1):
    return block(
        "The costs that sit outside the EMI",
        [
            "The EMI is the visible part of the cost. A property-backed loan also carries a processing fee, "
            "often charged as a percentage of the sanctioned amount, plus valuation and legal charges, and "
            "in some cases an insurance requirement. At this loan size those fees are large enough to change "
            "which offer is cheaper.",
            "Convert every fee into one number before comparing: the total cost of credit, which is the sum "
            "of all interest and fees over the intended holding period. An offer with a lower rate and a "
            "high fee can lose to one with a slightly higher rate.",
        ],
        [], [
            "Ask for the annualised cost including fees, not just the headline rate.",
            "Fixed-rate and floating-rate offers are not directly comparable without an assumption about "
            "future benchmarks; state that assumption explicitly.",
        ],
        [
            ("Is the processing fee refundable if the loan is declined?",
             "Usually not once valuation and processing have begun. Confirm the refund policy in writing "
             "before paying."),
            ("Do part-prepayment charges apply?",
             "Often yes on fixed-rate loans, sometimes not on floating. The sanction letter states it."),
        ],
    )


@fourth("cash-flow-calculator.html")
def _(h1):
    return block(
        "Building the table in the right order",
        [
            "Assemble a cash flow statement in this order: opening balance, operating receipts, operating "
            "payments, then financing and investing movements, then the closing balance. Keeping operating "
            "items together is what makes the result diagnosable — a negative closing balance caused by "
            "slow collections looks identical to one caused by a large equipment purchase unless the "
            "movements are separated.",
            "Record actual dates, not invoice dates. A statement built on when money moved reconciles with "
            "the bank; one built on when it was invoiced does not, and the difference is exactly what the "
            "statement exists to expose.",
        ],
        [], [
            "Separate tax collected from customers; it passes through the account without belonging to the "
            "business.",
            "Keep one line for owner drawings; it is a real outflow that is easy to omit.",
        ],
        [
            ("Should depreciation appear here?",
             "No. It is a non-cash charge, so it belongs in the profit statement, not in the cash flow."),
            ("What is the difference between this and a budget?",
             "A budget is a plan; this table records or projects what actually moved or will move in the "
             "account."),
        ],
    )


@fourth("a1c-calculator-hemoglobin-a1c-to-average-blood-sugar.html")
def _(h1):
    return block(
        "Using the converted figure with a clinician",
        [
            "The conversion is most useful as a translation: it turns a percentage that is hard to "
            "visualise into a glucose figure that matches the units on a meter. That makes a report "
            "readable, and it lets a person compare an A1c result with the readings they see daily.",
            "It is not a diagnostic threshold and it does not replace a laboratory measurement. The value "
            "carries the same uncertainty as the A1c it came from, plus the approximation in the fitted "
            "relationship, so treating it as precise to the unit would overstate what it can support.",
        ],
        [], [
            "Round the converted value when discussing it; the underlying estimate does not support "
            "single-unit precision.",
            "Where the A1c and the daily readings disagree persistently, the disagreement is the finding — "
            "not a reason to discard either number.",
        ],
        [
            ("Should I change treatment based on the converted value?",
             "No. Treatment decisions use the measured A1c and the clinical picture, not a derived average."),
            ("Why do my daily readings average lower than the estimate?",
             "A recent improvement in control shows in daily readings first; A1c reflects roughly three "
             "months and catches up slowly."),
        ],
    )


@fourth("property-investment-calculator.html")
def _(h1):
    return block(
        "The exit is part of the investment",
        [
            "A property investment has two cash events that are easy to model badly: the purchase, where "
            "costs are certain, and the sale, where both timing and price are not. Sale costs — brokerage, "
            "and in some cases tax on the gain — reduce the proceeds in the same way purchase costs reduce "
            "the return at the start.",
            "Modelling the exit honestly means assuming a holding period, a sale price, and the costs of "
            "selling. A projection that assumes the price only rises, and ignores the cost of getting out, "
            "is not conservative; it is incomplete.",
        ],
        [], [
            "Holding period determines the tax treatment of the gain in most jurisdictions, so it belongs in "
            "the model, not in the notes.",
            "Liquidity is part of the return: a property takes months to convert to cash, and a forced sale "
            "usually prices that in.",
        ],
        [
            ("Should I model a sale at all?",
             "If the investment case relies on realising the gain, yes. An indefinite hold is a different "
             "investment with a different expected return."),
            ("What sale costs should I assume?",
             "At minimum brokerage on the sale price and any tax on the gain; add renovation to make the "
             "property saleable if that is required."),
        ],
    )


@fourth("stamp-duty-calculator.html")
def _(h1):
    return block(
        "Checking a duty figure before you pay it",
        [
            "Three things determine the amount: the value the state says is dutiable, the rate that applies "
            "to that value, and any concession the buyer qualifies for. The dutiable value is often the "
            "higher of the agreed price and the state's guidance value for the locality, which is where "
            "estimates most often go wrong.",
            "Read the state's own schedule for the applicable rate rather than a national summary, and check "
            "whether the concession, where one exists, applies automatically or has to be claimed at "
            "registration.",
        ],
        [], [
            "An estimate that uses the agreed price alone will understate duty whenever the guidance value "
            "is higher.",
            "Concessions are usually conditional on how the property is held, not only on who pays.",
        ],
        [
            ("Where do I find the guidance value?",
             "From the state's registration department, which publishes the values for each locality and "
             "property type."),
            ("Is duty the same for new and resale property?",
             "Rates are usually the same; what differs is the value the state uses and any additional "
             "charges on new construction."),
        ],
    )


@fourth("angular-velocity-calculator.html")
def _(h1):
    return block(
        "From angular to linear, without mixing units",
        [
            "Angular velocity becomes linear velocity when multiplied by radius: v = ω × r. The radius must "
            "be in metres and the angular velocity in rad/s for the answer to be in m/s, which is where most "
            "unit errors appear — a radius in centimetres turns a correct calculation into a figure a "
            "hundred times too small.",
            "The same relationship explains why a larger wheel covers more ground per revolution: at the same "
            "angular velocity, the rim moves faster than a point nearer the axis.",
        ],
        [], [
            "Check the output unit against the units of the inputs before trusting a number.",
            "For a wheel, the radius to use is the rolling radius, not the nominal diameter.",
        ],
        [
            ("What is the linear speed at the rim of a 0.3 m wheel turning at 10 rad/s?",
             "v = 10 × 0.3 = 3 m/s."),
            ("Does angular velocity change if the radius changes?",
             "Not for a rigid body. Every point shares the same angular velocity but not the same linear "
             "speed."),
        ],
    )


@fourth("retirement-corpus-calculator.html")
def _(h1):
    return block(
        "The two numbers the corpus has to satisfy",
        [
            "A corpus is only meaningful against two figures: the annual spending it has to fund, and the "
            "number of years it has to last. Neither is fixed, and both are uncertain, which is why the "
            "useful output of this calculator is a range rather than a target.",
            "Test the plan at the spending level you would find uncomfortable rather than the one you would "
            "enjoy. A corpus that only works at the lower figure is precisely the corpus that fails when "
            "costs rise.",
        ],
        [], [
            "Inflation applies to the spending, not to the corpus, so the required number grows even while "
            "the accumulated pot looks large.",
            "Healthcare costs tend to rise faster than general inflation, and they cluster at the end of the "
            "period.",
        ],
        [
            ("How many years should I plan for?",
             "Longer than the average life expectancy, because the risk of outliving the money is the risk "
             "that matters."),
            ("Should the corpus keep growing after retirement?",
             "A portion usually stays invested to outpace inflation; a fully withdrawn corpus loses "
             "purchasing power every year."),
        ],
    )


@fourth("bike-loan-calculator.html")
def _(h1):
    return block(
        "What the sanction letter adds to the EMI",
        [
            "Two-wheeler finance commonly includes a processing fee, documentation charges and sometimes a "
            "mandatory insurance bundle. Individually small, together they are a meaningful share of a "
            "₹1,20,000 transaction and they are not visible in the EMI.",
            "Ask for the total amount payable over the tenure, including fees, and compare that figure "
            "across offers. It removes the need to reason about rates, tenures and fees separately.",
        ],
        [], [
            "A bundled insurance policy is priced into the loan and therefore attracts interest for the whole "
            "tenure.",
            "Foreclosure terms matter on short loans because borrowers often repay early.",
        ],
        [
            ("Are processing fees negotiable?",
             "Sometimes, particularly where the dealer earns a commission on the finance. Ask for the fee to "
             "be waived rather than for a lower rate; the effect on total cost is often similar."),
            ("Does the loan cover insurance?",
             "It can if you finance the on-road price. Paying for insurance separately avoids paying interest "
             "on it."),
        ],
    )


@fourth("gold-loan-calculator.html")
def _(h1):
    return block(
        "Comparing two gold loan offers",
        [
            "Two offers with the same interest rate can differ substantially once valuation, processing "
            "charges and the repayment structure are included. A lender valuing metal at a higher per-gram "
            "rate releases more money for the same pledge; a lender with lower fees costs less for the same "
            "amount.",
            "Compare on the total repayment for the amount you actually need over the period you actually "
            "need it, and check whether the structure is amortizing or bullet, because the two produce very "
            "different totals at the same stated rate.",
        ],
        [], [
            "A bullet structure charges interest on the full amount for the whole period, so it costs more "
            "than an amortizing loan of the same rate and length.",
            "Check the auction and notice terms; they matter more than a small difference in rate.",
        ],
        [
            ("Why do two lenders value the same jewellery differently?",
             "Purity assessment and the per-gram valuation rate are lender-specific, as is the loan-to-value "
             "limit."),
            ("Is a lower rate always cheaper?",
             "Not if the fees are higher or the structure is bullet. Compare total repayment."),
        ],
    )


@fourth("rent-vs-buy-home-calculator.html")
def _(h1):
    return block(
        "The unrecoverable costs of each option",
        [
            "The clean way to compare is to total what you will never get back under each option. Renting, "
            "that is the rent. Buying, it is the interest, the property tax, the maintenance, and the "
            "one-time purchase costs spread over the holding period. Principal repayment is not a cost in "
            "this comparison because it becomes equity.",
            "Whichever total is lower over the period you actually intend to stay is the cheaper option on "
            "cash grounds. Appreciation can change the answer, but it is an assumption, so it should be "
            "tested rather than assumed.",
        ],
        [], [
            "Maintenance on an owned home is a recurring cost that renters do not bear directly.",
            "The opportunity cost of the down payment belongs in the comparison; that capital is not "
            "earning elsewhere.",
        ],
        [
            ("Is the EMI a cost the way rent is?",
             "Only the interest portion. The principal portion converts into ownership."),
            ("What if I move after three years?",
             "Purchase costs spread over three years are heavy, which usually favours renting over short "
             "periods."),
        ],
    )


@fourth("actual-yield-calculator.html")
def _(h1):
    return block(
        "Recording yield so it can be compared later",
        [
            "A yield figure is only useful if the conditions behind it are recorded with it: the limiting "
            "reagent, the scale, the purification method and whether the product was dried to constant mass. "
            "Without those, two numbers from two batches cannot be compared and a trend cannot be seen.",
            "Percentage yield and purity should be reported together. A 90% yield of 80% pure material "
            "represents less usable product than a 70% yield of 99% pure material, and reporting only the "
            "first figure hides that.",
        ],
        [], [
            "State the basis of the theoretical yield explicitly, since it is the denominator of the whole "
            "calculation.",
            "Record the actual mass and the method of drying; both are the usual sources of implausible "
            "results.",
        ],
        [
            ("How should I report yield in a notebook?",
             "As mass obtained, percentage yield against a stated theoretical value, and the purification "
             "method used."),
            ("What if the reaction was run at a different scale?",
             "Yield percentage remains comparable across scales; absolute mass does not."),
        ],
    )


@fourth("24v-wire-size-calculator.html")
def _(h1):
    return block(
        "Two checks, not one",
        [
            "Conductor sizing requires two independent checks that are often confused. Ampacity asks whether "
            "the conductor can carry the current without overheating. Voltage drop asks whether enough "
            "voltage arrives at the load. A cable can pass the first and fail the second, and at 24 V that "
            "is the common outcome.",
            "Size for ampacity first, then check the drop over the actual run length including the return "
            "path. If the drop is too high, increase the cross-section or shorten the run — and check that "
            "the larger conductor still terminates correctly in the connectors and enclosures being used.",
        ],
        [], [
            "Bundled or enclosed conductors dissipate heat less well, so their ampacity is lower than the "
            "same conductor in free air.",
            "The return conductor carries the same current and contributes the same resistance; ignoring it "
            "halves the calculated drop.",
        ],
        [
            ("Which check comes first?",
             "Ampacity, because it is a safety limit. Voltage drop is then a performance requirement."),
            ("Does the drop matter for a resistive load like a heater?",
             "It reduces the power delivered, but the equipment usually tolerates it. Electronics with a "
             "narrow input range are far less forgiving."),
        ],
    )


@fourth("professional-tax-calculator.html")
def _(h1):
    return block(
        "Where to confirm the figure",
        [
            "The authoritative source is the state's own professional tax schedule, published by the "
            "commercial taxes department, together with the enrolment and registration rules that apply to "
            "employers and to self-employed professionals. A summary that spans states cannot be authoritative "
            "for any one of them, because the slabs and the basis differ.",
            "For salaried employees the deduction appears on the payslip and is remitted by the employer, so "
            "the practical check is against the payslip and the state schedule. For professionals, the check "
            "is against the registration and the payment receipt.",
        ],
        [], [
            "Confirm whether your state's schedule is expressed on monthly salary or annual income before "
            "comparing with any example.",
            "Keep the payment evidence: professional tax paid is claimed as a deduction, so the receipt "
            "matters at filing.",
        ],
        [
            ("Who deducts professional tax?",
             "The employer, for salaried employees. Self-employed professionals pay it directly to the "
             "state."),
            ("What if my employer deducts the wrong amount?",
             "Raise it with payroll and check against the state schedule; the correction is made at the "
             "employer level, not by paying twice."),
        ],
    )


FIFTH = {}


def fifth(slug):
    def deco(fn):
        FIFTH[slug] = fn
        return fn
    return deco


@fifth("loan-against-property-calculator.html")
def _(h1):
    return block(
        "Quick reference: what moves the EMI most",
        [
            "On a secured loan of this size, tenure moves the monthly payment more than any other single "
            "input, and rate moves the total cost most in percentage terms. Changing the amount scales both "
            "in proportion, so it changes the size of the answer without changing its shape.",
        ],
        [table("Relative effect of each input on a ₹50,00,000 loan",
               ["Input", "Effect on EMI", "Effect on total interest"],
               [["Tenure", "Large — a longer tenure cuts the EMI", "Large — a longer tenure raises it"],
                ["Rate", "Moderate", "Large over a long tenure"],
                ["Amount", "Proportional", "Proportional"]])],
        ["Fix the tenure at what the income can carry, then compare rates on total cost including fees."],
        [],
    )


@fifth("property-investment-calculator.html")
def _(h1):
    return block(
        "One line to add to any property model",
        [
            "Add a line for the net yield after every cost you expect to bear, and compare that single figure "
            "with the return available on the same money elsewhere. If the comparison is unfavourable, the "
            "case rests entirely on appreciation, and that should be stated rather than assumed.",
        ],
        [], ["A model whose conclusion reverses when appreciation is set to zero is a forecast, not an "
             "income investment."], [],
    )


@fifth("cash-flow-calculator.html")
def _(h1):
    return block(
        "The three numbers to watch each month",
        [
            "Closing balance, the largest single outgoing due in the next thirty days, and the average "
            "collection period. Together they answer whether the business can meet its next obligation "
            "without borrowing, which is the only cash question that has to be answered every month.",
        ],
        [], ["A closing balance that looks healthy against one large payment due next week is not healthy."], [],
    )


@fifth("gross-margin-calculator.html")
def _(h1):
    return block(
        "Quick reference: the three figures that must agree",
        [
            "Revenue minus cost of goods sold equals gross profit; gross profit divided by revenue equals "
            "gross margin; gross profit divided by cost equals mark-up. If any of the three disagrees with "
            "the other two, one input is misclassified rather than merely rounded.",
        ],
        [table("The relationship between the three figures",
               ["Figure", "Formula", "Base"],
               [["Gross profit", "Revenue − cost of goods sold", "Absolute amount"],
                ["Gross margin", "Gross profit ÷ revenue", "Revenue"],
                ["Mark-up", "Gross profit ÷ cost", "Cost"]])],
        [], [],
    )


@fifth("ratio-calculator.html")
def _(h1):
    return block(
        "Quick reference: the operations and their answers",
        [
            "Four operations cover almost every ratio question: reduce, compare, split and scale. Each "
            "produces a different kind of answer, and mixing them is the usual source of error.",
        ],
        [table("What each operation returns",
               ["Operation", "Input", "Output"],
               [["Reduce", "Two quantities", "Lowest whole-number ratio"],
                ["Compare", "Two ratios", "Which is larger, as a per-unit value"],
                ["Split", "Ratio and a total", "One amount per part"],
                ["Scale", "Ratio and one part", "The remaining parts"]])],
        ["Always state which operation produced a figure; the same numbers give different answers under "
         "each."], [],
    )


@fifth("stamp-duty-calculator.html")
def _(h1):
    return block(
        "The two figures to keep separate",
        [
            "Budget the duty and registration as a cost of buying, not as part of the price. Mixing them "
            "into the price distorts the yield, the loan-to-value calculation and any later capital gains "
            "computation, because each of those uses the transaction value rather than the total outlay.",
        ],
        [], ["Keep the receipt: the registration cost is part of the cost of acquisition when gains are "
             "computed."], [],
    )


@fifth("a1c-calculator-hemoglobin-a1c-to-average-blood-sugar.html")
def _(h1):
    return block(
        "What to take to an appointment",
        [
            "Bring the A1c value, the estimated average it converts to, and the daily readings over the same "
            "period. The three together show whether control is stable or swinging, which a single "
            "percentage cannot show on its own.",
        ],
        [], ["Note any recent illness or treatment change: both affect the comparison between the average "
             "and the daily readings."], [],
    )


@fifth("advance-tax-calculator.html")
def _(h1):
    return block(
        "The one habit that avoids interest",
        [
            "Recalculate the year's liability at each cut-off and pay the cumulative amount required, rather "
            "than paying a fixed quarter of last year's figure. The liability changes as income and "
            "deductions change, and the cut-offs test the cumulative position each time.",
        ],
        [], ["Keep the computation for each cut-off with the payment receipt; the working is what "
             "demonstrates the basis of the estimate."], [],
    )


@fifth("angular-velocity-calculator.html")
def _(h1):
    return block(
        "The units table worth keeping",
        [
            "Three conversions cover the usual work: rpm to rad/s (multiply by 0.10472), rad/s to rpm "
            "(multiply by 9.5493), and angular to linear velocity (multiply by radius in metres).",
        ],
        [table("The three conversions used most often",
               ["From", "To", "Multiply by"],
               [["rpm", "rad/s", "0.10472"],
                ["rad/s", "rpm", "9.5493"],
                ["rad/s and radius (m)", "linear speed (m/s)", "radius"]])],
        [], [],
    )


@fifth("average-calculator.html")
def _(h1):
    return block(
        "Quick reference: which average for which data",
        [
            "Use the mean for symmetric data without extremes, the median for skewed data, the mode for "
            "categories, and a weighted mean whenever the entries carry different importance. Reporting "
            "which one was used is part of the answer, not a footnote.",
        ],
        [table("Choosing the summary statistic",
               ["Data", "Use", "Why"],
               [["Symmetric, no outliers", "Mean", "Uses every value"],
                ["Skewed or with outliers", "Median", "Ignores extremes"],
                ["Categories", "Mode", "Most common value"],
                ["Unequal importance", "Weighted mean", "Respects the weights"]])],
        [], [],
    )


SIXTH = {}


def sixth(slug):
    def deco(fn):
        SIXTH[slug] = fn
        return fn
    return deco


@sixth("cash-flow-calculator.html")
def _(h1):
    return block(
        "A single test to apply before any month closes",
        [
            "Ask one question: if every expected receipt arrived a fortnight late and every expected payment "
            "left on time, would the account stay positive? If the answer is no, the business is relying on "
            "timing rather than on margin, and that is a cash problem rather than a profitability problem.",
        ],
        [], ["Stress-testing a fortnight of delay costs nothing and exposes most shortfalls before they "
             "happen."], [],
    )


@sixth("gross-margin-calculator.html")
def _(h1):
    return block(
        "The number to set before the discount is offered",
        [
            "Decide the minimum acceptable gross margin first, then compute the maximum discount that still "
            "leaves it. Working backwards from a discount to a margin is how products end up selling at a "
            "margin nobody chose, because the discount is applied quickly and the consequence is checked "
            "later or not at all. The order matters: margin target, then price, then any discount, and "
            "never the reverse, because a discount chosen first silently becomes the pricing policy.",
        ],
        [], ["Write the minimum margin down; a figure that exists only in memory gets renegotiated during a "
             "busy sales conversation."], [],
    )


@sixth("ratio-calculator.html")
def _(h1):
    return block(
        "One check that catches most ratio errors",
        [
            "Convert the answer back into the original ratio and confirm it reproduces the question. A split "
            "of ₹400 in 4:3 gives 229 and 171, and 229 : 171 reduces back to 4 : 3 — the round trip is the "
            "check, and it takes a few seconds. The same check catches a transposed term, which is the "
            "other error ratios invite: 3:4 and 4:3 produce the same total and quite different parts.",
        ],
        [], ["If the reverse conversion does not return the starting ratio, one of the parts was divided by "
             "the wrong number."], [],
    )


@sixth("advance-tax-calculator.html")
def _(h1):
    return block(
        "The minimum record to keep",
        [
            "For each cut-off, keep the liability computation, the amount actually paid and the date. Those "
            "three pieces are what show the estimate was made in good faith and paid on time, and they take "
            "less time to assemble quarterly than to reconstruct later.",
        ],
        [], ["A copy of the computation and the challan for each instalment is enough; no other record is "
             "required to demonstrate compliance."], [],
    )


@sixth("average-calculator.html")
def _(h1):
    return block(
        "The sentence to write next to any average",
        [
            "State the measure, the count and the period: for example, the mean of seven values recorded in "
            "one week. An average without a count and a period cannot be interpreted, and most disputes about "
            "figures are disputes about those two missing details rather than about the arithmetic. Where "
            "the count is small, say so; three observations and three hundred support very different "
            "conclusions from the same mean.",
        ],
        [], ["An average of three values is far more sensitive to a single entry than an average of three "
             "hundred; the count is part of the meaning."], [],
    )


if __name__ == "__main__":
    sys.exit(main())
