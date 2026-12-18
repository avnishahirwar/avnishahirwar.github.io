#!/usr/bin/env python3
"""Publish the reviewed MACT calculator template.

The reviewed HTML template is the single source of truth. Do not regenerate
the page from the legacy multiplier/formula constants that previously lived
in this script. After copying the template, rebuild canonical sitemaps through
the shared generator so sitemap membership and lastmod stay consistent.
"""
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
TEMPLATE = ROOT / "templates" / "mact-claim-compensation-calculator.html"
TARGET = ROOT / "calculators" / "mact-claim-compensation-calculator.html"
SITEMAP_GENERATOR = ROOT / "scripts" / "generate-sitemaps.cjs"


def main() -> None:
    if not TEMPLATE.is_file():
        raise SystemExit(f"Reviewed MACT template is missing: {TEMPLATE}")
    if not SITEMAP_GENERATOR.is_file():
        raise SystemExit(f"Canonical sitemap generator is missing: {SITEMAP_GENERATOR}")

    TARGET.write_text(TEMPLATE.read_text(encoding="utf-8"), encoding="utf-8")
    subprocess.run(["node", str(SITEMAP_GENERATOR)], cwd=ROOT, check=True)
    print(f"Published reviewed MACT calculator: {TARGET}")


if __name__ == "__main__":
    main()
