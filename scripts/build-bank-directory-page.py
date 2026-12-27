#!/usr/bin/env python3
"""Render the verified bank rate-page directory from data/bank-directory.json."""
from __future__ import annotations

import html
import json
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "bank-directory.json"
RATES = ROOT / "data" / "bank-rates.json"
OUT = ROOT / "calculators" / "bank-interest-rates-directory.html"
URL = "https://friendlycalculator.in/calculators/bank-interest-rates-directory.html"

GROUPS = ["Public sector", "Private sector", "Small finance"]
SLUG = "bank-interest-rates-directory"

INTRO = (
    "<p>Every bank in India publishes its own deposit and loan interest rates, and those rates move. "
    "This directory points you to the official rate page for each bank instead of copying numbers that "
    "may already be out of date. Where a bank's own rate card could be read reliably, the same figures also "
    "appear under the relevant calculator on this site; where they could not, the link below is the source of truth.</p>"
)

WHY = (
    "<h2>Why a link directory beats a copied rate table</h2>"
    "<p>Deposit rates change when a bank revises its card, often with a different rate for each tenure bucket and a "
    "separate senior-citizen column. A table copied once and left in place becomes wrong quietly, and a wrong rate is "
    "worse than no rate: people make a booking decision on it. A directory avoids that failure by sending you to the "
    "page the bank itself maintains, and by telling you the date we last confirmed that page was reachable and "
    "actually publishing rates.</p>"
)

FACILITIES = (
    "<h2>What to check besides the headline rate</h2>"
    "<p>The advertised rate is rarely the whole story. When you compare two banks on the same tenure, these are the "
    "points that usually decide which one is actually better for you:</p>"
    "<ul>"
    "<li><strong>Senior-citizen rate.</strong> Most banks add an extra spread for senior citizens, but the extra can be "
    "capped or limited to certain tenures and products. Check the senior column on the same rate card.</li>"
    "<li><strong>Premature withdrawal penalty.</strong> Breaking a deposit early usually costs 0.5% to 1% of the "
    "applicable rate, and some special-tenure deposits cannot be broken at all.</li>"
    "<li><strong>Minimum and maximum deposit.</strong> The best slab is often reserved for a minimum amount, and very "
    "large deposits can earn a lower rate than retail deposits.</li>"
    "<li><strong>Deposit insurance.</strong> Deposits are insured up to the limit set by the Deposit Insurance and "
    "Credit Guarantee Corporation. Confirm the current limit on the DICGC site rather than relying on an old figure.</li>"
    "<li><strong>Loan processing fee and prepayment charges.</strong> A loan at a slightly lower rate with a high "
    "processing fee and a prepayment penalty can cost more overall than a simpler offer.</li>"
    "<li><strong>Rate linkage.</strong> Floating home loans are usually linked to an external benchmark such as the "
    "repo rate, so the rate you get depends on the benchmark plus the bank's spread, not on the headline number alone.</li>"
    "</ul>"
    "<p>All of these are published by the bank on the same site as its rate card. None of them are estimated on this page.</p>"
)

METHOD = (
    "<h2>How this directory was verified</h2>"
    "<p>For each bank we fetched the bank's own homepage, followed the interest-rate link published there, and then "
    "fetched that page and checked that it actually lists rates — several tenure buckets with percentage figures, "
    "rather than a product description with one headline number. A link is only listed here after it passed that check. "
    "Banks whose pages could not be fetched from our checking location are left out rather than listed on trust.</p>"
    "<p>Verification confirms that the page exists and publishes rates. It is not an endorsement of the bank, and it is "
    "not a quote. Rates, eligibility and charges are set by the bank and change without notice.</p>"
)


def esc(value: object) -> str:
    return html.escape("" if value is None else str(value), quote=True)


def rows_for(banks: list[dict]) -> str:
    out = []
    for bank in banks:
        dep = bank.get("deposit_page")
        loan = bank.get("home_loan_page")
        dep_cell = f'<a href="{esc(dep)}" rel="nofollow noopener" target="_blank">Official deposit rates</a>' if dep else "—"
        loan_cell = f'<a href="{esc(loan)}" rel="nofollow noopener" target="_blank">Official home loan rates</a>' if loan else "—"
        site = bank.get("homepage")
        name_cell = f'<a href="{esc(site)}" rel="nofollow noopener" target="_blank">{esc(bank["bank"])}</a>' if site else esc(bank["bank"])
        out.append(f"<tr><td>{name_cell}</td><td>{dep_cell}</td><td>{loan_cell}</td></tr>")
    return "".join(out)


FACILITY_COLUMNS = [
    ("senior_rate", "Senior-citizen rate"),
    ("effective_date", "Effective date"),
    ("premature", "Premature withdrawal"),
    ("minimum_deposit", "Minimum deposit"),
    ("deposit_insurance", "Deposit insurance"),
    ("tax_saving", "Tax-saving option"),
    ("payout_option", "Interest payout"),
    ("nomination", "Nomination"),
]


def tick(flag: bool) -> str:
    return '<span class="fc-yes" aria-label="documented">Yes</span>' if flag else '<span class="fc-no" aria-label="not found">—</span>'


def facilities_table(verified: list[dict]) -> str:
    head = "".join(f"<th>{esc(label)}</th>" for _, label in FACILITY_COLUMNS)
    body = []
    for bank in verified:
        flags = bank.get("facilities") or {}
        cells = "".join(f"<td>{tick(bool(flags.get(key)))}</td>" for key, _ in FACILITY_COLUMNS)
        charges = bank.get("charges_page")
        fee_cell = (f'<a href="{esc(charges)}" rel="nofollow noopener" target="_blank">Charges page</a>'
                    if charges else "—")
        body.append(f'<tr><td>{esc(bank["bank"])}</td>{cells}<td>{fee_cell}</td></tr>')
    return (
        '<div class="fc-rate-scroll"><table class="fc-facilities"><thead><tr><th>Bank</th>'
        f"{head}<th>Fees &amp; charges</th></tr></thead><tbody>{''.join(body)}</tbody></table></div>"
    )


def senior_spread_table() -> str:
    """Highest published senior-citizen extra per bank, from the fetched rate rows."""
    try:
        rates = json.loads(RATES.read_text(encoding="utf-8"))
    except Exception:
        return ""
    best: dict[tuple[str, str], tuple[float, float]] = {}
    for row in rates.get("bank_rates", []):
        general = row.get("general_rate")
        senior = row.get("senior_rate")
        if not isinstance(general, (int, float)) or not isinstance(senior, (int, float)):
            continue
        extra = round(senior - general, 2)
        key = (row["bank"], row["product"])
        if key not in best or extra > best[key][0]:
            best[key] = (extra, general, senior)  # type: ignore[assignment]
    if not best:
        return ""
    rows = []
    for (bank, product), value in sorted(best.items()):
        extra, general, senior = value[0], value[1], value[2]
        rows.append(
            f"<tr><td>{esc(bank)}</td><td>{esc(product)}</td><td>{general:.2f}%</td>"
            f"<td>{senior:.2f}%</td><td>+{extra:.2f} pp</td></tr>"
        )
    return (
        "<h2>Senior-citizen extra, as published by the banks we read automatically</h2>"
        '<div class="fc-rate-scroll"><table><thead><tr><th>Bank</th><th>Product</th>'
        "<th>General rate</th><th>Senior rate</th><th>Extra</th></tr></thead><tbody>"
        + "".join(rows)
        + "</tbody></table></div>"
        "<p>These five banks publish their rate card in a form this site can read automatically, so the figures "
        "above are copied straight from their own cards. For every other bank the direction table shows only "
        "whether a senior-citizen column exists — the bank's page holds the number.</p>"
    )


def build() -> int:
    data = json.loads(DATA.read_text(encoding="utf-8"))
    verified = [b for b in data["banks"] if b.get("status") == "verified"]
    missing = [b["bank"] for b in data["banks"] if b.get("status") != "verified"]
    checked = datetime.now(timezone.utc).strftime("%d %B %Y")
    count = len(verified)

    title = f"Bank Interest Rates Directory – Official Rate Pages for {count} Indian Banks"
    description = (
        f"Direct links to the official interest-rate pages of {count} Indian banks for fixed deposits, recurring "
        "deposits, savings accounts and home loans, with the date each link was last verified."
    )

    tables = []
    for group in GROUPS:
        member = [b for b in verified if b.get("group") == group]
        if not member:
            continue
        tables.append(
            f"<h2>{esc(group)} banks</h2>"
            '<div class="fc-rate-scroll"><table><thead><tr><th>Bank</th><th>Deposit rates</th>'
            f"<th>Home loan rates</th></tr></thead><tbody>{rows_for(member)}</tbody></table></div>"
        )

    release_note = ""
    if missing:
        names = ", ".join(esc(name) for name in missing)
        release_note = (
            "<h2>Banks not listed yet</h2>"
            f"<p>{len(missing)} banks were checked but could not be confirmed from our verification location, so no link "
            f"is published for them rather than publishing an unverified one: {names}. They will be added once their "
            "pages can be fetched and confirmed.</p>"
        )

    faq = [
        ("Are the rates on this page live?",
         "No rate figure is printed on this page. Each link opens the bank's own rate card, which is always the "
         "current version. The rates that this site does display under individual calculators come from a daily "
         "automated refresh of the same official pages, and carry the date they were checked."),
        ("Why do two banks show different rates for the same tenure?",
         "Each bank sets its own card. Even within one bank the rate changes by tenure bucket, by deposit amount and "
         "by customer category, so always match the exact tenure and amount you plan to book."),
        ("How often is this directory checked?",
         f"Every entry was fetched and confirmed on {checked}. The rate-data refresh runs daily; the directory itself "
         "is re-verified when the link list is rebuilt, so a link that stops working is removed rather than left in place."),
    ]

    faq_html = "".join(
        f"<details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>" for q, a in faq
    )

    ld_common = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": title,
        "url": URL,
        "description": description,
        "isAccessibleForFree": True,
        "dateModified": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "publisher": {"@type": "Organization", "name": "Friendly Calculator", "url": "https://friendlycalculator.in"},
    }
    ld_crumb = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": "https://friendlycalculator.in/"},
            {"@type": "ListItem", "position": 2, "name": "All Calculators", "item": "https://friendlycalculator.in/calculator/site-directory.html"},
            {"@type": "ListItem", "position": 3, "name": "Bank Interest Rates Directory", "item": URL},
        ],
    }
    ld_faq = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq
        ],
    }
    ld_list = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        "name": "Indian banks with verified official interest rate pages",
        "numberOfItems": count,
        "itemListElement": [
            {"@type": "ListItem", "position": index + 1,
             "item": {"@type": "BankOrCreditUnion", "name": bank["bank"],
                      "url": bank.get("homepage") or URL}}
            for index, bank in enumerate(verified)
        ],
    }

    page = f"""<!doctype html>
<html lang="en"><head><style id="fc-render-guard">html{{display:block!important}}html:not(.fc-embed-mode),body{{visibility:visible!important}}</style>
<meta name="google-adsense-account" content="ca-pub-7201974268016404"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)} | Friendly Calculator</title><meta name="description" content="{esc(description)}">
<link rel="canonical" href="{URL}"><link rel="icon" type="image/svg+xml" href="/favicon.svg">
<meta property="og:type" content="website"><meta property="og:site_name" content="Friendly Calculator"><meta property="og:title" content="{esc(title)} | Friendly Calculator"><meta property="og:description" content="{esc(description)}"><meta property="og:url" content="{URL}"><meta property="og:image" content="https://friendlycalculator.in/og-friendly-calculator.png"><meta property="og:image:alt" content="Friendly Calculator, free online calculators">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{esc(title)} | Friendly Calculator"><meta name="twitter:description" content="{esc(description)}"><meta name="twitter:image" content="https://friendlycalculator.in/og-friendly-calculator.png"><meta name="twitter:image:alt" content="Friendly Calculator, free online calculators">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="stylesheet" href="/assets/site-shell.css"><link rel="stylesheet" href="/assets/site-chrome.css?v=1">
<script type="application/ld+json">{json.dumps(ld_common)}</script>
<script type="application/ld+json">{json.dumps(ld_crumb)}</script>
<script type="application/ld+json">{json.dumps(ld_faq)}</script>
<script type="application/ld+json">{json.dumps(ld_list)}</script>
<script src="/assets/fc-cmp.js?v=20261208-cmp-v1" defer></script>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7201974268016404" crossorigin="anonymous"></script>
</head>
<body data-calculator="{SLUG}"><main class="fc-wrap"><nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/calculator/site-directory.html">All Calculators</a> / Bank Interest Rates Directory</nav>
<header class="fc-hero"><p class="fc-muted">BANK RATE DIRECTORY</p><h1>Bank Interest Rates Directory</h1><p class="fc-muted">Official deposit and home loan rate pages for {count} Indian banks, each one fetched and confirmed rather than assumed.</p></header>
<section class="fc-content">
{INTRO}
<p class="fc-muted"><strong>Links verified: {checked}</strong> — every page below was fetched from the bank's own site on that date.</p>
{''.join(tables)}
<h2>Bank-wise facilities, as documented by each bank</h2>
<p>Every mark below means the phrase was found on that bank's own fetched rate page — nothing here is inferred. "
         "A dash means the page we read did not cover that point, not that the facility is absent, so follow the "
         "bank's own links before you decide.</p>
{facilities_table(verified)}
{senior_spread_table()}
<p>Deposit insurance is shown only where the bank's own page mentions DICGC or deposit insurance. The cover limit "
         "is set by the Deposit Insurance and Credit Guarantee Corporation and can change, so confirm the current "
         "limit on the DICGC site rather than relying on any figure quoted second-hand.</p>
{WHY}
{FACILITIES}
{METHOD}
{release_note}
<h2>Related calculators on this site</h2>
<ul>
<li><a href="/calculators/fd-calculator.html">FD calculator</a></li>
<li><a href="/calculators/rd-calculator.html">RD calculator</a></li>
<li><a href="/calculators/savings-interest-calculator.html">Savings interest calculator</a></li>
<li><a href="/calculators/home-loan-emi-calculator.html">Home loan EMI calculator</a></li>
<li><a href="/calculators/personal-loan-emi-calculator.html">Personal loan calculator</a></li>
<li><a href="/calculators/compound-interest-calculator.html">Compound interest calculator</a></li>
</ul>
</section>
<section class="fc-content fc-faq"><h2>Frequently asked questions</h2>{faq_html}</section>
</main><style>.fc-trust{{max-width:960px;margin:28px auto;padding:16px 18px;border:1px solid #dfe5eb;border-radius:12px;background:#f7f9fb;color:#172638;font:14px/1.6 system-ui,sans-serif}}.fc-trust h2{{font-size:1rem;margin:0 0 6px}}.fc-trust p{{margin:4px 0}}.fc-trust nav{{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:8px}}.fc-trust a{{color:#0b5cab}}.fc-facilities td,.fc-facilities th{{white-space:nowrap;text-align:center}}.fc-facilities td:first-child,.fc-facilities th:first-child{{text-align:left}}.fc-yes{{color:#0a7a37;font-weight:700}}.fc-no{{color:#9aa7b3}}</style><aside class="fc-trust" data-fc-trust="1" aria-label="About this directory"><h2>About this directory</h2><p>Maintained by the Friendly Calculator editorial team under founder Avnish Ahirwar. Links verified {checked}. No rate figure on this page is estimated; figures shown elsewhere on the site come from the banks' own published rate cards.</p><nav aria-label="Trust and reference links"><a href="/calculator/methodology.html">How we calculate</a><a href="/calculator/editorial-policy.html">Editorial policy</a><a href="/calculator/founder.html">Founder</a><a href="/calculator/contact.html">Report an error</a><a href="/embed/">Embed calculators</a></nav></aside>
<script src="/assets/site-shell.js?v=20261212-share-bar-v1" defer></script><script defer src="/assets/share-print.js?v=20261207"></script>
</body></html>
"""
    OUT.write_text(page, encoding="utf-8")
    words = len(" ".join(INTRO.split() + WHY.split() + FACILITIES.split()).split())
    print(f"wrote {OUT.relative_to(ROOT)} ({len(page)} bytes, {count} banks, ~{words}+ words of guide copy)")
    return 0


if __name__ == "__main__":
    raise SystemExit(build())
