#!/usr/bin/env python3
"""Fetch publicly displayed bank deposit rates from official bank pages.

This updater is deliberately fail-closed: it only publishes rows with an explicit
tenure and percentage rate. It never invents rates or substitutes an RBI policy
rate for a bank's customer lending/deposit rate.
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
    {"bank": "Axis Bank", "product": "RD", "url": "https://www.axisbank.com/retail/deposits/recurring-deposits/interest-rates"},
]
RBI_URL = "https://www.rbi.org.in/"


class TableParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tables, self.table, self.row, self.cell = [], None, None, None

    def handle_starttag(self, tag, attrs):
        if tag == "table":
            self.table = []
        elif tag == "tr" and self.table is not None:
            self.row = []
        elif tag in ("td", "th") and self.row is not None:
            self.cell = []

    def handle_data(self, data):
        if self.cell is not None:
            self.cell.append(data)

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell is not None:
            self.row.append(" ".join("".join(self.cell).split()))
            self.cell = None
        elif tag == "tr" and self.row is not None:
            if self.row:
                self.table.append(self.row)
            self.row = None
        elif tag == "table" and self.table is not None:
            self.tables.append(self.table)
            self.table = None


def fetch(url):
    request = Request(url, headers={"User-Agent": "FriendlyCalculatorRateBot/1.0 (public rate-page monitoring)"})
    with urlopen(request, timeout=25) as response:
        if response.status != 200:
            raise RuntimeError(f"HTTP {response.status}")
        return response.read().decode("utf-8", "replace")


def clean(value):
    return re.sub(r"\s+", " ", value or "").strip()


def parse_rates(html, bank, product, url):
    parser = TableParser()
    parser.feed(html)
    records = []
    for table in parser.tables:
        for row in table:
            if len(row) < 2:
                continue
            tenure = clean(row[0])
            if not re.search(r"\b(?:days?|d|months?|years?|yr|weeks?)\b|\d+\s*(?:D|days?)", tenure, re.I):
                continue
            if re.search(r"^(?:tenure|period|maturity|particulars)$", tenure, re.I):
                continue
            rates = []
            for cell in row[1:]:
                match = re.search(r"(?<![\d.])(\d{1,2}(?:\.\d{1,2})?)\s*%", cell)
                if match:
                    value = float(match.group(1))
                    if 0 < value <= 20:
                        rates.append(value)
            if not rates:
                continue
            records.append({
                "bank": bank,
                "product": product,
                "tenure": tenure,
                "general_rate": rates[0],
                "senior_rate": rates[1] if len(rates) > 1 else None,
                "source": url,
                "effective_date": None,
            })
    # Keep first occurrence of a tenure; avoid duplicate table variants.
    unique = {}
    for record in records:
        unique.setdefault(record["tenure"].lower(), record)
    return list(unique.values())


def parse_rbi(html, url):
    text = clean(re.sub(r"<[^>]+>", " ", html))
    labels = ["Policy Repo Rate", "Standing Deposit Facility Rate", "Marginal Standing Facility Rate", "Bank Rate", "Fixed Reverse Repo Rate", "Savings Deposit Rate", "Term Deposit Rate > 1 Year"]
    result = []
    for label in labels:
        pattern = re.escape(label) + r"\s*:?\s*(\d{1,2}(?:\.\d{1,2})?)\s*%"
        match = re.search(pattern, text, re.I)
        if match:
            result.append({"label": label, "rate": float(match.group(1)), "source": url})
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
    for source in SOURCES:
        try:
            rows = parse_rates(fetch(source["url"]), source["bank"], source["product"], source["url"])
            if not rows:
                raise RuntimeError("No tenure/rate rows matched the expected official-page table")
            bank_rates.extend(rows)
            source_status.append({"url": source["url"], "bank": source["bank"], "product": source["product"], "status": "updated", "rows": len(rows), "checked_at": now})
        except Exception as exc:
            # Keep the last known rows, but mark them stale; never call them live.
            bank_rates.extend(old_by_source.get(source["url"], []))
            source_status.append({"url": source["url"], "bank": source["bank"], "product": source["product"], "status": "stale" if old_by_source.get(source["url"]) else "unavailable", "rows": len(old_by_source.get(source["url"], [])), "checked_at": now, "error": str(exc)[:240]})

    try:
        rbi_html = fetch(RBI_URL)
        rbi_rates = parse_rbi(rbi_html, RBI_URL)
        if not rbi_rates:
            raise RuntimeError("No RBI benchmark values matched")
        rbi_status = {"url": RBI_URL, "bank": "Reserve Bank of India", "product": "benchmark", "status": "updated", "rows": len(rbi_rates), "checked_at": now}
    except Exception as exc:
        rbi_rates = old.get("rbi_benchmarks", [])
        rbi_status = {"url": RBI_URL, "bank": "Reserve Bank of India", "product": "benchmark", "status": "stale" if rbi_rates else "unavailable", "rows": len(rbi_rates), "checked_at": now, "error": str(exc)[:240]}

    if not bank_rates and not rbi_rates:
        print("No official rate source could be refreshed; refusing to publish an empty data set.", file=sys.stderr)
        return 1

    payload = {
        "schema_version": 1,
        "checked_at": now,
        "disclaimer": "Indicative rates transcribed from official public pages. Rates depend on amount, tenure, customer type, booking date and product conditions. Confirm with the bank before acting. SIP returns are market-linked assumptions, not bank deposit rates.",
        "bank_rates": bank_rates,
        "rbi_benchmarks": rbi_rates,
        "sources": source_status + [rbi_status],
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(bank_rates)} bank deposit rows and {len(rbi_rates)} RBI benchmark rows.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
