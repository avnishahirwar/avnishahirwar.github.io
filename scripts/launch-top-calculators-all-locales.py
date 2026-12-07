#!/usr/bin/env python3
"""Build a localization review queue. Never publish English-copy placeholders as translations."""
import argparse
import hashlib
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CATALOGUE_PATH = os.path.join(ROOT, "config", "language-catalogue.json")

EXTRA_TOP = [
    "basic-calculator.html",
    "percentage-calculator.html",
    "age-calculator.html",
    "bmi-calculator.html",
    "home-loan-emi-calculator.html",
    "car-loan-calculator.html",
    "gst-calculator.html",
    "sip-calculator.html",
    "compound-interest-calculator.html",
    "simple-interest-calculator.html",
    "discount-calculator.html",
    "unit-converter.html",
    "calorie-calculator.html",
    "salary-calculator.html",
    "cpu-performance-calculator.html",
    "uptime-sla-calculator.html",
    "ai-inference-cost-calculator.html",
    "neural-network-parameter-calculator.html",
    "robot-battery-runtime-calculator.html",
    "robot-gear-ratio-calculator.html",
    "ip-address-calculator.html",
    "cidr-subnet-calculator.html",
    "latency-bandwidth-product-calculator.html",
    "api-rate-limit-calculator.html",
]


def get_core_calculators(root):
    slugs = set(EXTRA_TOP)
    es_dir = os.path.join(root, "es", "calculators")
    if os.path.isdir(es_dir):
        for filename in os.listdir(es_dir):
            if filename.endswith(".html"):
                slugs.add(filename)
    return sorted(slugs)


def build_review_queue(root=ROOT, catalogue_path=None):
    catalogue_file = catalogue_path or os.path.join(root, "config", "language-catalogue.json")
    with open(catalogue_file, "r", encoding="utf-8") as handle:
        catalogue = json.load(handle)

    locales = catalogue.get("locales")
    default_locale = catalogue.get("defaultLocale")
    if not isinstance(locales, list) or not locales:
        raise ValueError("Language catalogue must contain a non-empty locales array.")
    codes = [item.get("code") for item in locales]
    if len(codes) != len(set(codes)) or default_locale not in codes:
        raise ValueError("Language catalogue has duplicate locale codes or an invalid default locale.")
    if catalogue.get("total") is not None and catalogue["total"] != len(locales):
        raise ValueError("Language catalogue total does not match the locale list.")

    source_slugs = []
    for slug in get_core_calculators(root):
        source_path = os.path.join(root, "calculators", slug)
        if os.path.isfile(source_path):
            with open(source_path, "rb") as handle:
                source_bytes = handle.read()
            source_slugs.append({
                "slug": slug,
                "sourcePath": "calculators/" + slug,
                "sourceSha256": hashlib.sha256(source_bytes).hexdigest(),
            })

    entries = []
    locale_summaries = []
    for locale in locales:
        code = locale["code"]
        if code == default_locale:
            continue
        existing_count = 0
        missing_count = 0
        for source in source_slugs:
            target_path = code + "/" + source["sourcePath"]
            target_exists = os.path.isfile(os.path.join(root, target_path))
            status = "existing-page-needs-review" if target_exists else "missing-localization"
            if target_exists:
                existing_count += 1
            else:
                missing_count += 1
            entries.append({
                "locale": code,
                "language": locale.get("name", code),
                "nativeName": locale.get("nativeName", code),
                "direction": locale.get("direction", "ltr"),
                "sourcePath": source["sourcePath"],
                "sourceSha256": source["sourceSha256"],
                "targetPath": target_path,
                "targetStatus": status,
                "humanReviewRequired": True,
            })
        locale_summaries.append({
            "locale": code,
            "language": locale.get("name", code),
            "existingPagesNeedingReview": existing_count,
            "missingLocalizations": missing_count,
        })

    return {
        "schemaVersion": 1,
        "status": "review-queue-only",
        "defaultLocale": default_locale,
        "languageCount": len(locales),
        "nonDefaultLocaleCount": len(locales) - 1,
        "sourceCalculatorCount": len(source_slugs),
        "plannedLocalePageCount": len(entries),
        "existingPagesNeedingReview": sum(item["existingPagesNeedingReview"] for item in locale_summaries),
        "missingLocalizations": sum(item["missingLocalizations"] for item in locale_summaries),
        "publicationAllowed": False,
        "policy": "No locale HTML files are created or modified. Existing pages require genuine localized copy and page-level review before indexation.",
        "locales": locale_summaries,
        "entries": entries,
    }


def main(argv=None):
    parser = argparse.ArgumentParser(description="Create a read-only 50-language localization review queue.")
    parser.add_argument("--plan", action="store_true", help="Print a JSON review queue; do not write website files.")
    parser.add_argument("--write", action="store_true", help=argparse.SUPPRESS)
    parser.add_argument("--root", default=ROOT, help=argparse.SUPPRESS)
    args = parser.parse_args(argv)

    if args.write:
        print(
            "Refusing to create locale HTML from English copy. Use --plan; only reviewed localized content may be published.",
            file=sys.stderr,
        )
        return 2
    if not args.plan:
        parser.error("Use --plan to generate the review queue. No website files are written.")
    queue = build_review_queue(args.root)
    json.dump(queue, sys.stdout, ensure_ascii=False, indent=2)
    sys.stdout.write("\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
