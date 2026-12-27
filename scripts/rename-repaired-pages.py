#!/usr/bin/env python3
"""Point every reference at the rebuilt pages and retire the old thin URLs.

Three of the four repaired calculators changed slug so that no restricted
content term remains in a URL. This script rewrites every link, label, search
key and sitemap entry that mentioned the old slugs, then deletes the retired
page files. Historical records under docs/ are left untouched on purpose.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

PAIRS = [
    ("addiction-calculator", "addiction calculator", "Addiction Calculator",
     "daily-habit-cost-calculator", "daily habit cost calculator", "Daily Habit Cost Calculator"),
    ("bullet-energy-calculator", "bullet energy calculator", "Bullet Energy Calculator",
     "projectile-kinetic-energy-calculator", "projectile kinetic energy calculator",
     "Projectile Kinetic Energy Calculator"),
    ("matched-betting-calculator", "matched betting calculator", "Matched Betting Calculator",
     "two-outcome-hedge-calculator", "two-outcome hedge calculator", "Two-Outcome Hedge Calculator"),
]

RETIRED = [
    "calculators/addiction-calculator.html",
    "calculators/bullet-energy-calculator.html",
    "calculators/matched-betting-calculator.html",
    "hi/calculators/addiction-calculator.html",
    "hi/calculators/bullet-energy-calculator.html",
    "hi/calculators/coin-toss-streak-probability-calculator.html",
    "hi/calculators/matched-betting-calculator.html",
]


def main(argv: list[str]) -> int:
    list_file = Path(argv[1]) if len(argv) > 1 else ROOT.parent / "refs2.txt"
    targets = [line.strip() for line in list_file.read_text(encoding="utf-8").splitlines() if line.strip()]
    changed, scanned, skipped = [], 0, 0
    for rel in targets:
        if rel.startswith("docs/"):
            skipped += 1
            continue
        path = ROOT / rel
        if not path.is_file():
            continue
        scanned += 1
        try:
            text = path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        original = text
        for old_slug, old_low, old_title, new_slug, new_low, new_title in PAIRS:
            text = text.replace(old_slug, new_slug)
            # Case-aware label swap: keep the casing pattern the file already uses.
            def swap(match: re.Match[str], new_low: str = new_low, new_title: str = new_title) -> str:
                found = match.group(0)
                return new_title if found[:1].isupper() else new_low
            text = re.sub(re.escape(old_low), swap, text, flags=re.I)
        if text != original:
            path.write_text(text, encoding="utf-8")
            changed.append(rel)
    print(f"scanned {scanned} files, rewrote {len(changed)}, skipped {skipped} docs records")
    removed = []
    for rel in RETIRED:
        path = ROOT / rel
        if path.is_file():
            path.unlink()
            removed.append(rel)
    print(f"removed {len(removed)} retired files")
    for rel in removed:
        print("   -", rel)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
