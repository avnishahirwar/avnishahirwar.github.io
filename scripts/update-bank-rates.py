successfully downloaded text file (SHA: b4c04b09c9fe0c75b18dcb68b9c3fb77a28b4cfe)
#!/usr/bin/env python3
"""Fetch publicly displayed deposit and RBI benchmark rates from official pages.

The parser is deliberately conservative: it maps rates by their column headings,
selects explicitly revised/public and senior-citizen columns, and skips ambiguous
tables instead of guessing. Failed sources retain last-known rows marked stale.
"""
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import Request, urlopen
import json
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "data" / "bank-rates.json"
SOURCES = [
    {"bank": "State Bank of India", "product": "FD", "url": "https://sbi.bank.in/web/interest-rates/deposit-rates/retail-domestic-term-deposits"},
    {"bank": "ICICI Bank", "product": "FD", "url": "https://www.icici.bank.in/personal-banking/deposits/fixed-deposit/fd-interest-rates"},
    {"bank": "Axis Bank", "product": "RD", "url": "https://www.axis.bank.in/deposits/recurring-deposits/interest-rates"},
    {"bank": "HDFC Bank", "product": "FD", "url": "https://www.hdfc.bank.in/fixed-deposit/fd-interest-rate"},
    {"bank": "Punjab National Bank", "product": "FD", "url": "https://pnb.bank.in/Interest-Rates-Deposit.html"},
    {"bank": "State Bank of India", "product": "Savings", "url": "https://sbi.bank.in/web/interest-rates/savings-bank-deposits"},
    {"bank": "ICICI Bank", "product": "Savings", "url": "https://www.icici.bank.in/personal-banking/accounts/savings-account/interest-rates"},
    {"bank": "HDFC Bank", "product": "Savings", "url": "https://www.hdfc.bank.in/savings-account/savings-interest-rate"},
    {"bank": "Axis Bank", "product": "Savings", "url": "https://www.axis.bank.in/accounts/savings-account/savings-account-interest-rate"},
]
RBI_URL = "https://www.rbi.org.in/?id=12656"
LOAN_RATE_SOURCES = [
    {"bank": "State Bank of India", "url": "https://sbi.bank.in/web/interest-rates/interest-rates/loan-schemes-interest-rates/home-loans-interest-rates-current", "product": "Home Loan"},
    {"bank": "ICICI Bank", "url": "https://www.icici.bank.in/personal-banking/loans/home-loan/interest-rates", "product": "Home Loan"},
    {"bank": "Axis Bank", "url": "https://www.axis.bank.in/loans/home-loan/interest-rates-charges", "product": "Home Loan"},
    {"bank": "HDFC Bank", "url": "https://homeloans.hdfc.bank.in/checklist/home-loan-interest-rates", "product": "Home Loan"},
    {"bank": "State Bank of India", "url": "https://sbi.bank.in/web/interest-rates/interest-rates/loan-schemes-interest-rates/auto-loans", "product": "Car Loan"},
    {"bank": "ICICI Bank", "url": "https://www.icici.bank.in/personal-banking/loans/car-loan/interest-rate", "product": "Car Loan"},
    {"bank": "State Bank of India", "url": "https://sbi.bank.in/web/interest-rates/interest-rates/loan-schemes-interest-rates/education-loan-scheme", "product": "Education Loan"},
    {"bank": "ICICI Bank", "url": "https://www.icici.bank.in/personal-banking/loans/education-loan/interest-rates", "product": "Education Loan"},
    {"bank": "ICICI Bank", "url": "https://www.icici.bank.in/personal-banking/loans/personal-loan/personal-loan-interest-rates", "product": "Personal Loan"},
]
TENURE_RE = re.compile(r"(?:\b\d+\s*(?:(?:to|-|–|—)\s*)?\d*\s*(?:days?|months?|years?|weeks?)\b|\b\d+\s*(?:days?|months?|years?)\b|\b\d+\s*(?:years?|months?)\s*\d*\s*days?\b)", re.I)
RATE_RE = re.compile(r"(?<![\d.])(\d{1,2}(?:\.\d{1,2})?)\s*%?")


class TableParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.tables, self.table, self.row, self.cell = [], None, None, None

    def handle_starttag(self, tag, attrs):
        tag = tag.lower()
        if tag == "table":
            self.table = []
        elif tag == "tr" and self.table is not None:
            self.row = []
        elif tag in ("td", "th") and self.row is not None:
            self.cell = {"text": "", "header": tag == "th"}

    def handle_data(self, data):
        if self.cell is not None:
            self.cell["text"] += data

    def handle_endtag(self, tag):
        tag = tag.lower()
        if tag in ("td", "th") and self.cell is not None:
            self.cell["text"] = clean(self.cell["text"])
            self.row.append(self.cell)
            self.cell = None
        elif tag == "tr" and self.row is not None:
            if self.row:
                self.table.append(self.row)
            self.row = None
        elif tag == "table" and self.table is not None:
            self.tables.append(self.table)
            self.table = None


class TextParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []

    def handle_data(self, data):
        self.parts.append(data)


def clean(value):
    return re.sub(r"\s+", " ", value or "").replace("\u00a0", " ").strip()


def fetch(url):
    agents = [
        "FriendlyCalculatorRateBot/1.1 (+https://friendlycalculator.in; public-rate-page-monitor)",
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    ]
    last_exc = None
    for ua in agents:
        try:
            request = Request(url, headers={"User-Agent": ua, "Accept": "text/html,application/xhtml+xml,*/*"})
            with urlopen(request, timeout=25) as response:
                if response.status != 200:
                    raise RuntimeError(f"HTTP {response.status}")
                return response.read().decode("utf-8", "replace")
        except Exception as exc:
            last_exc = exc
    raise last_exc


def extract_text(html):
    parser = TextParser()
    parser.feed(html)
    return clean(" ".join(parser.parts))


def page_updated_date(text):
    """Return the source page's own revision date, distinct from a rate's effective date."""
    patterns = [
        r"last\\s+updated\\s+on\\s*[:.]?\\s*(?:[A-Za-z]+,\\s*)?(\\d{1,2})[./-](\\d{1,2})[./-](\\d{4})",
        r"last\\s+updated\\s+on\\s*[:.]?\\s*([A-Za-z]{3,9}\\s+\\d{1,2},?\\s+\\d{4})",
    ]
    for pattern in patterns:
        match = re.search(pattern, text, re.I)
        if match:
            if len(match.groups()) == 3:
                day, month, year = match.groups()
                return f"{int(day):02d}/{int(month):02d}/{year}"
            return clean(match.group(1))
    return None


def effective_date(text):
    patterns = [
        r"(?:last\s+updated\s+on|applicable\s+from|effective\s+from|revised\s+rates?\s+(?:for\s+)?(?:public\s+)?w\.?e\.?f\.?|w\.?e\.?f\.?\s+(?:from\s+)?|from\s+)\s*[:.]?\s*([A-Za-z]{3,9}\s+\d{1,2}(?:st|nd|rd|th)?,?\s+\d{4})",
        r"(?:last\s+updated\s+on|applicable\s+from|effective\s+from|w\.?e\.?f\.?)\s*[:.]?\s*(\d{1,2}[./-]\d{1,2}[./-]\d{4})",
        r"(?:last\s+updated\s+on|applicable\s+from|effective\s+from|w\.?e\.?f\.?)\s*[:.]?\s*(\d{1,2}(?:st|nd|rd|th)?\s+[A-Za-z]{3,9},?\s*['’]?\s*\d{4})",
    ]
    for pattern in patterns:
        match = re.search(pattern, text, re.I)
        if match:
            return clean(match.group(1))
    return None


def is_tenure(value):
    value = clean(value)
    if not value or re.search(r"\b(?:tenure|period|maturity|particulars|sl\.?\s*no)\b", value, re.I):
        return False
    return bool(TENURE_RE.search(value))


def header_text(rows, column, end_index):
    parts = []
    for row in rows[:end_index]:
        if column < len(row):
            value = row[column]["text"]
            if value and (row[column]["header"] or re.search(r"tenure|period|general|public|senior|citizen|rate|revised|existing|w\.?e\.?f", value, re.I)):
                parts.append(value)
    return clean(" ".join(parts)).lower()


def choose_rate_columns(rows, data_index, tenure_index):
    width = max(len(row) for row in rows[:data_index + 1])
    general, senior = [], []
    for column in range(width):
        if column == tenure_index:
            continue
        heading = header_text(rows, column, data_index)
        if re.search(r"\b(?:general|public)\b", heading) or ("interest rate" in heading and "senior" not in heading):
            score = (3 if "revised" in heading else 0) + (2 if "w.e.f" in heading or "w.e.f." in heading else 0) - (4 if "existing" in heading else 0)
            general.append((score, column))
        if "senior" in heading and "citizen" in heading:
            score = (3 if "revised" in heading else 0) + (2 if "w.e.f" in heading or "w.e.f." in heading else 0) - (4 if "existing" in heading else 0)
            senior.append((score, column))
    if not general:
        return None, None
    # For multiple general/senior columns (e.g. ICICI's withdrawal options),
    # the first equally ranked column represents the standard/withdrawable product.
    general_index = sorted(general, key=lambda item: (-item[0], item[1]))[0][1]
    senior_index = sorted(senior, key=lambda item: (-item[0], item[1]))[0][1] if senior else None
    return general_index, senior_index


def cell_rate(row, index):
    if index is None or index >= len(row):
        return None
    value = clean(row[index]["text"])
    if not value or re.search(r"\b(?:na|not applicable|nil)\b", value, re.I):
        return None
    if re.search(r"(?:above card rate|premium|spread|penalty|bps|non-callable)", value, re.I):
        return None
    match = RATE_RE.search(value)
    if not match:
        return None
    rate = float(match.group(1))
    return rate if 0 < rate <= 20 else None


def parse_savings_rates(html, bank, url):
    """Extract only explicit domestic savings-account balance/rate rows."""
    parser = TableParser()
    parser.feed(html)
    page_text = extract_text(html)
    page_date = effective_date(page_text)
    records = []
    for table in parser.tables:
        table_text = " ".join(cell["text"] for row in table for cell in row).lower()
        if not re.search(r"savings", table_text) and not re.search(r"savings", page_text, re.I):
            continue
        for data_index, row in enumerate(table):
            if len(row) < 2 or data_index == 0:
                continue
            balance_label = clean(row[0]["text"])
            if not re.search(
                r"(?:across all account balances|less than.*crores?|balance.*(?:all|below|less)|below.*crores?)",
                balance_label, re.I
            ):
                continue
            rate_columns = [
                index for index in range(1, len(row))
                if re.search(r"(?:interest rate|rate of interest|applicable rate)", header_text(table, index, data_index), re.I)
            ]
            if not rate_columns:
                continue
            rate = cell_rate(row, rate_columns[0])
            if rate is None:
                continue
            records.append({
                "bank": bank,
                "product": "Savings",
                "tenure": balance_label,
                "general_rate": rate,
                "senior_rate": None,
                "source": url,
                "effective_date": page_date,
            })
    # Some official pages surface the rate as a single text statement rather
    # than a proper HTML table. Accept only explicit balance labels and rates.
    if not records:
        patterns = [
            r"(?:across all account balances|across all balances)\s*[:|]?\s*(\d{1,2}(?:\.\d{1,2})?)\s*%",
            r"less than\s*(?:₹|rs\.?)?\s*2,000\s*crores?\s*[:|]?\s*(\d{1,2}(?:\.\d{1,2})?)\s*%",
        ]
        for pattern in patterns:
            match = re.search(pattern, page_text, re.I)
            if match:
                label = "Less than ₹2,000 Crores" if "2,000" in pattern else "Across all account balances"
                records.append({
                    "bank": bank, "product": "Savings", "tenure": label,
                    "general_rate": float(match.group(1)), "senior_rate": None,
                    "source": url, "effective_date": page_date,
                })
    unique = {}
    for item in records:
        unique.setdefault(item["tenure"].lower(), item)
    return list(unique.values())


def eligible_deposit_table(table, bank):
    table_text = " ".join(cell["text"] for row in table for cell in row).lower()
    # Do not let penalty, premature-closure penalty, or non-callable premium
    # schedules get mixed with the standard retail deposit card rates.
    if any(term in table_text for term in ("penalty", "penal rate", "non-callable", "above card rate", "premium over card")):
        return False
    if bank == "State Bank of India":
        return "revised rates for public" in table_text and "senior citizen" in table_text and "tenor" in table_text
    if bank == "ICICI Bank":
        return "with premature withdrawal facility" in table_text and "tenure" in table_text
    if bank == "Axis Bank":
        return "recurring deposit" in table_text and "senior citizen" in table_text and "general" in table_text
    if bank == "HDFC Bank":
        has_retail_bucket = bool(re.search(r"(?:<\s*(?:₹|rs\.?)?\s*3\s*crores?|less than\s*(?:₹|rs\.?)?\s*3\s*crores?|below\s*(?:₹|rs\.?)?\s*3\s*crores?)", table_text))
        return has_retail_bucket and "senior citizen" in table_text
    if bank == "Punjab National Bank":
        return ("period" in table_text and "revised rates" in table_text
                and "public" in table_text and "senior citizen" in table_text
                and not re.search(r"3\s*cr(?:ore)?\s*(?:to|and above)", table_text))
    return False


def parse_rates(html, bank, product, url):
    if product == "Savings":
        return parse_savings_rates(html, bank, url)
    parser = TableParser()
    parser.feed(html)
    page_text = extract_text(html)
    page_date = effective_date(page_text)
    # Require page-level evidence that the source is publishing deposit
    # interest rates, not merely a table of penalties or generic percentages.
    if not re.search(r"(?:interest|deposit).{0,100}rates?|rates?.{0,100}(?:%\s*p\.?a\.?|per annum)", page_text, re.I):
        return []
    for table in parser.tables:
        if not eligible_deposit_table(table, bank):
            continue
        records = []
        for data_index, row in enumerate(table):
            tenure_index = next((i for i, cell in enumerate(row) if is_tenure(cell["text"])), None)
            if tenure_index is None or data_index == 0:
                continue
            general_index, senior_index = choose_rate_columns(table, data_index, tenure_index)
            if general_index is None:
                continue
            general_heading = header_text(table, general_index, data_index)
            senior_heading = header_text(table, senior_index, data_index) if senior_index is not None else ""
            general_rate = cell_rate(row, general_index)
            if general_rate is None:
                continue
            senior_rate = cell_rate(row, senior_index)
            selected_date = effective_date(general_heading) or effective_date(senior_heading) or page_date
            records.append({
                "bank": bank,
                "product": product,
                "tenure": clean(row[tenure_index]["text"]),
                "general_rate": general_rate,
                "senior_rate": senior_rate,
                "source": url,
                "effective_date": selected_date,
            })
        # The first source-qualified public retail table is the intended rate
        # card; later tables can be premium, large-ticket or alternative products.
        if records:
            return list({item["tenure"].lower(): item for item in records}.values())

    # ICICI's current public FD page exposes the headline maximums as text rather
    # than a crawlable tenure table. Preserve the "up to" qualification in the
    # row label; never infer a tenure from a headline maximum.
    if bank == "ICICI Bank":
        general_match = re.search(
            r"\bgeneral citizens?\b[^.!?;]{0,180}?\brates? up to\s*(\d{1,2}(?:\.\d{1,2})?)\s*%",
            page_text, re.I
        )
        senior_match = re.search(
            r"\bsenior citizens?\b[^.!?;]{0,180}?\brates? up to\s*(\d{1,2}(?:\.\d{1,2})?)\s*%",
            page_text, re.I
        )
        if general_match:
            return [{
                "bank": bank,
                "product": product,
                "tenure": "Maximum published rate (tenure-dependent)",
                "general_rate": float(general_match.group(1)),
                "senior_rate": float(senior_match.group(1)) if senior_match else None,
                "source": url,
                "effective_date": page_date,
            }]
    return []

def parse_rbi(html, url):
    text = extract_text(html)
    labels = [
        "Policy Repo Rate", "Standing Deposit Facility Rate",
        "Marginal Standing Facility Rate", "Bank Rate",
        "Fixed Reverse Repo Rate", "Cash Reserve Ratio (CRR)",
        "Statutory Liquidity Ratio (SLR)", "Base Rate",
        "MCLR (Overnight)", "Savings Deposit Rate",
        "Term Deposit Rate > 1 Year",
    ]
    current_date = None
    date_match = re.search(r"As at\s+\d{1,2}\.\d{2}\s*pm\s+of\s+([A-Za-z]+\s+\d{1,2},?\s+\d{4})", text, re.I)
    if date_match:
        current_date = clean(date_match.group(1))
    result = []
    for label in labels:
        pattern = re.escape(label) + r"\s*(?:\|\s*)?:*\s*(\d{1,2}(?:\.\d{1,2})?%?(?:\s*(?:-|to)\s*\d{1,2}(?:\.\d{1,2})?%?)?)"
        match = re.search(pattern, text, re.I)
        if match:
            rate = clean(match.group(1))
            rate = re.sub(r"\s+to\s+", " - ", rate, flags=re.I)
            rate = re.sub(r"\s*-\s*", " - ", rate)
            if "%" not in rate:
                rate = re.sub(r"(\d+(?:\.\d+)?)", r"\1%", rate)
            result.append({"label": label, "rate": rate, "source": url, "effective_date": current_date})
    return result


def main():
    now = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    old = {}
    if OUTPUT.exists():
        try:
            old = json.loads(OUTPUT.read_text(encoding="utf-8"))
        except Exception:
            old = {}
    old_by_source = {}
    for item in old.get("bank_rates", []):
        old_by_source.setdefault(item.get("source"), []).append(item)

    bank_rates, source_status = [], []
    successful_bank_refreshes = 0
    for source in SOURCES:
        try:
            html = fetch(source["url"])
            rows = parse_rates(html, source["bank"], source["product"], source["url"])
            source_page_date = page_updated_date(extract_text(html))
            if not rows:
                raise RuntimeError("No unambiguous tenure/general/senior rate columns were found")
            bank_rates.extend(rows)
            successful_bank_refreshes += 1
            source_status.append({"url": source["url"], "bank": source["bank"], "product": source["product"], "status": "updated", "rows": len(rows), "effective_date": rows[0].get("effective_date"), "page_updated_date": source_page_date, "checked_at": now})
        except Exception as exc:
            bank_rates.extend(old_by_source.get(source["url"], []))
            source_status.append({"url": source["url"], "bank": source["bank"], "product": source["product"], "status": "stale" if old_by_source.get(source["url"]) else "unavailable", "rows": len(old_by_source.get(source["url"], [])), "checked_at": now, "error": str(exc)[:240]})

    try:
        rbi_html = fetch(RBI_URL)
        rbi_rates = parse_rbi(rbi_html, RBI_URL)
        if not rbi_rates:
            raise RuntimeError("No RBI benchmark values matched")
        rbi_status = {"url": RBI_URL, "bank": "Reserve Bank of India", "product": "benchmark", "status": "updated", "rows": len(rbi_rates), "effective_date": next((item.get("effective_date") for item in rbi_rates if item.get("effective_date")), None), "checked_at": now}
    except Exception as exc:
        rbi_rates = old.get("rbi_benchmarks", [])
        rbi_status = {"url": RBI_URL, "bank": "Reserve Bank of India", "product": "benchmark", "status": "stale" if rbi_rates else "unavailable", "rows": len(rbi_rates), "checked_at": now, "error": str(exc)[:240]}

    if successful_bank_refreshes == 0:
        print("All official bank deposit-rate sources failed; leaving the previous data file unchanged.", file=sys.stderr)
        return 1

    payload = {
        "schema_version": 1,
        "checked_at": now,
        "disclaimer": "Indicative rates transcribed from official public pages. Bank rates depend on amount, tenure, customer type, withdrawal option and booking date. RBI benchmarks are not personal loan offers. Confirm the applicable product terms directly with the institution. SIP returns are market-linked assumptions, not bank deposit rates.",
        "bank_rates": bank_rates,
        "rbi_benchmarks": rbi_rates,
        "loan_rate_sources": LOAN_RATE_SOURCES,
        "sources": source_status + [rbi_status],
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(bank_rates)} bank deposit rows and {len(rbi_rates)} RBI benchmark rows.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
