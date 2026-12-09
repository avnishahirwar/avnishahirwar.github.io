#!/usr/bin/env python3
"""Cluster near-duplicate calculator pages by collapsing unit words.

Groups calculators/*.html whose slug AND title become identical once unit
tokens (day/days/week/month/year/hour/minute/second ...) are normalised.
Union-find merges slug-groups and title-groups that share a member.
Writes reports/thin-content-clusters.json and prints a summary.
"""
import json
import os
import re
from html import unescape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAL = os.path.join(ROOT, "calculators")
UNIT = re.compile(
    r"\b(days?|weeks?|months?|years?|hours?|minutes?|seconds?)\b", re.I)
NUMWORD = {"one": "1", "two": "2", "three": "3", "ten": "10"}


def norm(text):
    t = UNIT.sub(" #unit ", text.lower())
    for w, n in NUMWORD.items():
        t = re.sub(rf"\b{w}\b", n, t)
    t = re.sub(r"[^a-z0-9#]+", " ", t)
    return re.sub(r"\s+", " ", t).strip()


pages = {}
for f in sorted(os.listdir(CAL)):
    if f.endswith(".html"):
        src = open(os.path.join(CAL, f), encoding="utf-8", errors="ignore").read(20000)
        m = re.search(r"<title[^>]*>([^<]*)</title>", src)
        pages[f] = unescape(m.group(1)).strip() if m else f[:-5]

by_slug, by_title = {}, {}
for slug, title in pages.items():
    by_slug.setdefault(norm(slug), []).append(slug)
    by_title.setdefault(norm(title), []).append(slug)

parent = {}
def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x
def union(a, b):
    for x in (a, b):
        parent.setdefault(x, x)
    ra, rb = find(a), find(b)
    if ra != rb:
        parent[rb] = ra

for groups in (by_slug, by_title):
    for members in groups.values():
        if len(members) > 1:
            for m in members[1:]:
                union(members[0], m)

families = {}
for slug in pages:
    if slug in parent:
        families.setdefault(find(slug), []).append(slug)

clusters = []
for members in families.values():
    if len(members) < 2:
        continue
    # primary: no unit token in slug, else shortest slug
    primary = min(members, key=lambda s: ("#" if UNIT.search(s.replace("-", " ")) else "", len(s), s))
    clusters.append({
        "primary": primary,
        "primary_title": pages[primary],
        "variants": sorted(s for s in members if s != primary),
    })
clusters.sort(key=lambda c: -len(c["variants"]))

os.makedirs(os.path.join(ROOT, "reports"), exist_ok=True)
out = {
    "generated": "2026-12-09",
    "calculator_pages_total": len(pages),
    "clusters": len(clusters),
    "variant_pages": sum(len(c["variants"]) for c in clusters),
    "detail": clusters,
}
with open(os.path.join(ROOT, "reports", "thin-content-clusters.json"), "w") as f:
    json.dump(out, f, indent=1)

for c in clusters:
    n = 1 + len(c["variants"])
    print("[%d] %s  <-  %s" % (n, c["primary"], ", ".join(c["variants"])))
print("clusters:", len(clusters), "| variant pages:", out["variant_pages"])
