#!/usr/bin/env python3
"""Build a verified directory of official bank rate pages.

Only URLs that were actually fetched and recognised as rate pages are written.
Nothing is guessed: the entry point for each bank is its homepage, and the rate
links are discovered from that homepage's own anchors.
"""
from __future__ import annotations

import json
import re
import time
import ssl
import sys
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "data" / "bank-directory.json"
UA = (
    "Mozilla/5.0 (compatible; FriendlyCalculatorRateBot/1.2; "
    "+https://friendlycalculator.in; public-rate-page-directory)"
)
TIMEOUT = 25

BANKS = [
    # (display name, group, [official homepages to probe, in order])
    ("State Bank of India", "Public sector", ["https://sbi.bank.in/"]),
    ("Punjab National Bank", "Public sector", ["https://pnb.bank.in/", "https://www.pnbindia.in/"]),
    ("Bank of Baroda", "Public sector", ["https://bankofbaroda.bank.in/"]),
    ("Canara Bank", "Public sector", ["https://www.canarabank.bank.in/"]),
    ("Union Bank of India", "Public sector", ["https://www.unionbankofindia.co.in/", "https://www.unionbankofindia.bank.in/"]),
    ("Bank of India", "Public sector", ["https://bankofindia.co.in/", "https://www.bankofindia.co.in/"]),
    ("Bank of Maharashtra", "Public sector", ["https://bankofmaharashtra.in/", "https://www.bankofmaharashtra.in/"]),
    ("Central Bank of India", "Public sector", ["https://www.centralbankofindia.co.in/", "https://centralbankofindia.co.in/"]),
    ("Indian Bank", "Public sector", ["https://www.indianbank.in/"]),
    ("Indian Overseas Bank", "Public sector", ["https://www.iob.bank.in/"]),
    ("UCO Bank", "Public sector", ["https://www.ucobank.com/", "https://ucobank.com/"]),
    ("Punjab and Sind Bank", "Public sector", ["https://punjabandsindbank.co.in/", "https://www.punjabandsindbank.co.in/"]),
    ("HDFC Bank", "Private sector", ["https://www.hdfc.bank.in/"]),
    ("ICICI Bank", "Private sector", ["https://www.icici.bank.in/"]),
    ("Axis Bank", "Private sector", ["https://www.axis.bank.in/"]),
    ("Kotak Mahindra Bank", "Private sector", ["https://www.kotak.bank.in/"]),
    ("IndusInd Bank", "Private sector", ["https://www.indusind.bank.in/"]),
    ("Yes Bank", "Private sector", ["https://www.yes.bank.in/", "https://www.yesbank.in/"]),
    ("Federal Bank", "Private sector", ["https://www.federal.bank.in/"]),
    ("IDFC FIRST Bank", "Private sector", ["https://www.idfcfirst.bank.in/"]),
    ("Bandhan Bank", "Private sector", ["https://www.bandhan.bank.in/", "https://www.bandhanbank.com/"]),
    ("South Indian Bank", "Private sector", ["https://www.southindianbank.com/", "https://southindianbank.com/"]),
    ("Karur Vysya Bank", "Private sector", ["https://www.kvb.bank.in/", "https://www.kvb.co.in/"]),
    ("City Union Bank", "Private sector", ["https://www.cityunionbank.bank.in/"]),
    ("RBL Bank", "Private sector", ["https://www.rbl.bank.in/"]),
    ("DBS Bank India", "Private sector", ["https://www.dbs.bank.in/", "https://www.dbs.com/in/index/default.page"]),
    ("CSB Bank", "Private sector", ["https://www.csb.bank.in/"]),
    ("AU Small Finance Bank", "Small finance", ["https://www.au.bank.in/", "https://www.aubank.in/"]),
    ("Equitas Small Finance Bank", "Small finance", ["https://www.equitas.bank.in/", "https://www.equitasbank.com/"]),
    ("Ujjivan Small Finance Bank", "Small finance", ["https://www.ujjivan.bank.in/", "https://www.ujjivansfb.in/"]),
    ("Jana Small Finance Bank", "Small finance", ["https://www.jana.bank.in/"]),
]

DEPOSIT_HINTS = (
    "term-deposit", "fixed-deposit", "fd-interest", "deposit-interest",
    "interest-rate", "interest-rate", "savings-rate", "deposit-rate",
    "deposit-rates", "fd-rate", "rates", "interestrates", "interest-rates",
)
LOAN_HINTS = ("home-loan", "housing-loan", "home loan", "loan-interest", "loan-rates")


class Anchors(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.links: list[tuple[str, str]] = []
        self._href: str | None = None
        self._text: list[str] = []
        self.title = ""
        self._in_title = False

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            for key, value in attrs:
                if key == "href" and value:
                    self._href = value
                    self._text = []
        elif tag == "title":
            self._in_title = True

    def handle_endtag(self, tag):
        if tag == "a" and self._href:
            self.links.append((self._href, " ".join("".join(self._text).split())))
            self._href = None
            self._text = []
        elif tag == "title":
            self._in_title = False

    def handle_data(self, data):
        if self._in_title:
            self.title += data
        if self._href is not None:
            self._text.append(data)


def fetch(url: str) -> tuple[int, str, str]:
    last: Exception | None = None
    for attempt in range(2):
        try:
            return _fetch_once(url)
        except Exception as exc:  # noqa: BLE001 - retry once, then report
            last = exc
            time.sleep(1.5 * (attempt + 1))
    raise last  # type: ignore[misc]


def _fetch_once(url: str) -> tuple[int, str, str]:
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    req = urllib.request.Request(url, headers={
        "User-Agent": UA,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-IN,en-GB;q=0.9,en;q=0.8",
        "Accept-Encoding": "identity",
        "Connection": "close",
        "Upgrade-Insecure-Requests": "1",
    })
    with urllib.request.urlopen(req, timeout=TIMEOUT, context=ctx) as response:
        raw = response.read(900_000)
        charset = response.headers.get_content_charset() or "utf-8"
        return response.status, response.geturl(), raw.decode(charset, "replace")


TENURE_ROW = re.compile(r"\b\d{1,3}\s*(?:day|days|month|months|year|years)\b", re.I)
PERCENT = re.compile(r"\d{1,2}(?:\.\d{1,2})?\s*%")
FEE_HINTS = ("charges", "service-charges", "fees", "tariff", "schedule-of-charges", "service_charges")

FACILITY_PATTERNS = {
    "senior_rate": re.compile(r"senior\s*citizen", re.I),
    "effective_date": re.compile(r"effective\s*(?:from|date)|w\.?e\.?f\b|with effect from", re.I),
    "premature": re.compile(r"premature", re.I),
    "minimum_deposit": re.compile(r"minimum\s*(?:amount|deposit|balance)", re.I),
    "deposit_insurance": re.compile(r"dicgc|deposit\s*insurance", re.I),
    "tax_saving": re.compile(r"tax\s*sav(?:ing|ings)|80c", re.I),
    "payout_option": re.compile(r"payout|monthly\s*interest|interest\s*pay", re.I),
    "nomination": re.compile(r"nomination|nominee", re.I),
}

NRI_ONLY = re.compile(r"\b(?:nre|nro|nri|nris)\b|\bnri-", re.I)
AGAINST = re.compile(r"\bagainst\b|loan-against|overdraft-against", re.I)


def rate_card_quality(text: str, kind: str) -> int:
    """Count independent signals that this is a published rate card.

    A product landing page can mention one headline percentage; a real rate card
    lists several tenures with several rates, which is what we require.
    """
    lowered = text.lower()
    rows = len(set(TENURE_ROW.findall(text)))
    percents = len(PERCENT.findall(text))
    score = 0
    if rows >= 4:
        score += 2
    if percents >= 4:
        score += 2
    if re.search(r"effective\s*(?:from|date)|w\.e\.f|wef", lowered):
        score += 1
    if re.search(r"senior\s*citizen", lowered):
        score += 1
    if kind == "loan" and re.search(r"\bloan\s+against\b", lowered):
        score -= 3
    if "terms and conditions" in lowered and percents < 3:
        score -= 2
    return score


def looks_like_rate_page(text: str, kind: str = "deposit") -> bool:
    lowered = text.lower()
    if "interest" not in lowered:
        return False
    if not re.search(r"\d{1,2}(?:\.\d{1,2})?\s*%", text):
        return False
    if kind == "fees":
        if "charge" in haystack or "fee" in haystack or "tariff" in haystack:
            score += 3
    elif kind == "deposit":
        if not re.search(r"(fixed|term)\s*deposit|recurring\s*deposit|savings", lowered):
            return False
    else:
        if not re.search(r"(home|housing)\s*loan", lowered):
            return False
    return True


NEGATIVE_FOR_DEPOSIT = ("loan", "property", "mortgage", "small-savings", "post-office",
                        "sukanya", "ppf", "nsc", "kvp", "mutual-fund", "insurance", "card")


def score_link(href: str, label: str, hints: tuple[str, ...], kind: str = "deposit") -> int:
    haystack = f"{href} {label}".lower()
    score = sum(1 for hint in hints if hint in haystack)
    if "fixed-deposit" in haystack or "term-deposit" in haystack or "fd-interest" in haystack:
        score += 6
    if "deposit" in haystack:
        score += 3
    if kind == "fees":
        if "charge" in haystack or "fee" in haystack or "tariff" in haystack:
            score += 3
    elif kind == "deposit":
        score -= sum(6 for word in NEGATIVE_FOR_DEPOSIT if word in haystack)
    else:
        if "home-loan" in haystack or "housing-loan" in haystack:
            score += 6
        if "loan" in haystack:
            score += 2
    return score


def pick(page: Anchors, base: str, hints: tuple[str, ...], limit: int = 3,
         kind: str = "deposit") -> list[str]:
    scored = []
    for href, label in page.links:
        absolute = urllib.parse.urljoin(base, href)
        if not absolute.startswith("http"):
            continue
        score = score_link(href, label, hints, kind)
        if score > 0:
            scored.append((score, absolute))
    scored.sort(key=lambda item: (-item[0], len(item[1])))
    seen, result = set(), []
    for _, url in scored:
        if url in seen:
            continue
        seen.add(url)
        result.append(url)
        if len(result) >= limit:
            break
    return result


def detect_facilities(text: str) -> dict:
    """Report only what the bank's own page actually says.

    These are presence flags, not values: each True means the phrase appears on
    the fetched page, which tells a buyer where the bank documents the point.
    """
    return {key: bool(pattern.search(text)) for key, pattern in FACILITY_PATTERNS.items()}


def probe(bank: str, group: str, homepages: list[str]) -> dict:
    entry = {"bank": bank, "group": group, "homepage": None, "deposit_page": None,
             "home_loan_page": None, "status": "unverified", "note": ""}
    for homepage in homepages:
        try:
            status, final, html = fetch(homepage)
        except Exception as exc:  # noqa: BLE001 - record the reason, never guess
            entry["note"] = f"homepage fetch failed: {type(exc).__name__}"
            continue
        if status != 200:
            entry["note"] = f"homepage returned HTTP {status}"
            continue
        parser = Anchors()
        parser.feed(html)
        title = parser.title.strip()
        token = re.sub(r"[^a-z]", "", bank.lower())[:10]
        if token and token not in re.sub(r"[^a-z]", "", title.lower()):
            # Fall back to the page body before rejecting: several banks use a
            # marketing title such as "SBI - Loans, Accounts, Cards ...".
            body = re.sub(r"[^a-z]", "", html[:400000].lower())
            if token not in body:
                entry["note"] = f"homepage did not identify the bank: {title[:60]!r}"
                continue
            entry["identity"] = "page body"
        entry["homepage"] = final
        entry["bank_title"] = title[:120]

        for candidate in pick(parser, final, DEPOSIT_HINTS, limit=5, kind="deposit"):
            try:
                cstatus, cfinal, chtml = fetch(candidate)
            except Exception:
                continue
            if cstatus == 200 and looks_like_rate_page(chtml, "deposit"):
                quality = rate_card_quality(chtml, "deposit")
                reject = (NRI_ONLY.search(candidate) or AGAINST.search(candidate)
                          or "business-banking" in candidate)
                # A product landing page is only acceptable when its rate card is
                # unmistakable; otherwise require the URL to be a rates page.
                if not re.search(r"rate|interest", candidate) and quality < 5:
                    reject = True
                if not reject and (entry.get("_dep") is None or quality > entry["_dep"]["quality"]):
                    text = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", chtml))
                    entry["_dep"] = {"url": cfinal, "quality": quality,
                                     "facilities": detect_facilities(text)}
                if entry.get("_dep") and entry["_dep"]["quality"] >= 5:
                    break

        for candidate in pick(parser, final, LOAN_HINTS, limit=5, kind="loan"):
            try:
                cstatus, cfinal, chtml = fetch(candidate)
            except Exception:
                continue
            if cstatus == 200 and looks_like_rate_page(chtml, "loan"):
                quality = rate_card_quality(chtml, "loan")
                reject = (NRI_ONLY.search(candidate) or AGAINST.search(candidate)
                          or "deposit" in candidate or "mortgage" in candidate)
                if not reject and quality >= 2:
                    entry["_loan"] = {"url": cfinal, "quality": quality}
                    break

        if entry.get("_dep"):
            entry["deposit_page"] = entry["_dep"]["url"]
            entry["deposit_quality"] = entry["_dep"]["quality"]
            entry["facilities"] = entry["_dep"]["facilities"]
        if entry.get("_loan") and entry.get("_dep") and entry["_loan"]["url"] == entry["_dep"]["url"]:
            entry["_loan"] = None
        if entry.get("_loan"):
            entry["home_loan_page"] = entry["_loan"]["url"]
            entry["home_loan_quality"] = entry["_loan"]["quality"]
        entry.pop("_dep", None)
        entry.pop("_loan", None)
        for candidate in pick(parser, final, FEE_HINTS, limit=3, kind="fees"):
            if "loan" in candidate:
                continue
            try:
                fstatus, ffinal, fhtml = fetch(candidate)
            except Exception:
                continue
            ftext = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", fhtml)).lower()
            if fstatus == 200 and ("charge" in ftext or "fee" in ftext) and len(ftext) > 2000:
                entry["charges_page"] = ffinal
                break

        if entry["deposit_page"] or entry["home_loan_page"]:
            entry["status"] = "verified"
            entry["verified_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        elif not entry["note"]:
            entry["note"] = "no official rate page was discovered from the homepage"
        break
    return entry


def main() -> int:
    previous: dict[str, dict] = {}
    if OUT.exists():
        try:
            for row in json.loads(OUT.read_text(encoding="utf-8")).get("banks", []):
                if row.get("status") == "verified":
                    previous[row["bank"]] = row
        except Exception:
            previous = {}

    with ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(lambda row: probe(*row), BANKS))

    # A bank that answered last time but timed out now keeps its verified links,
    # stamped with the date they were actually confirmed. A failed fetch today is
    # not evidence that the page stopped existing.
    for index, row in enumerate(results):
        if row["status"] == "verified":
            continue
        kept = previous.get(row["bank"])
        if kept:
            kept = dict(kept)
            kept["carried_from"] = kept.get("verified_at")
            kept["note"] = f"kept from the last successful check ({kept.get('verified_at')}); this run could not reach the bank"
            results[index] = kept

    verified = [r for r in results if r["status"] == "verified"]
    payload = {
        "generated_at": datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
        "method": (
            "Each bank's own homepage was fetched, an official interest-rate page was "
            "discovered from that homepage's links, and the page was then fetched and "
            "checked for published percentage rates. Banks whose pages could not be "
            "confirmed are listed as unverified and carry no rate figure."
        ),
        "verified_count": len(verified),
        "total_count": len(results),
        "banks": results,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"verified {len(verified)}/{len(results)} banks -> {OUT.relative_to(OUT.parent.parent)}")
    for row in results:
        if row["status"] != "verified":
            print(f"  UNVERIFIED {row['bank']}: {row['note']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
