#!/usr/bin/env python3
"""Read-only audit of required on-page SEO fields for public HTML pages."""
from __future__ import annotations
import argparse, collections, json, os
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlparse

ORIGIN = "https://friendlycalculator.in"
SKIP_DIRS = {".git", ".github", "node_modules", "tests", "admin", "avnish-ai", "supabase", "vendor"}
SKIP_FILES = {"404.html", "offline.html", "google09d3278d6d57b1a4.html"}
LANG_PREFIXES = set("am ar arz bho bn de es fa fil fr gu ha he hi id it ja jv kn ko ml mr my ne nl or pa pcm pl ps pt ro ru sd si so sw ta te th tr ur uz vi wuu yo yue zh".split())

class PageParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title=[]; self.in_title=False; self.h1_values=[]; self.in_h1=False; self.h1_current=[]
        self.html_lang=""; self.meta=collections.defaultdict(list); self.canonicals=[]; self.hreflang=[]
        self.jsonld=[]; self.in_jsonld=False; self.jsonld_current=[]; self.robots=[]
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if tag=="html": self.html_lang=(a.get("lang") or "").strip().lower()
        elif tag=="title": self.in_title=True
        elif tag=="h1": self.in_h1=True; self.h1_current=[]
        elif tag=="meta":
            key=(a.get("name") or a.get("property") or "").strip().lower()
            if key: self.meta[key].append((a.get("content") or "").strip())
            if key in ("robots","googlebot"): self.robots.append((a.get("content") or "").lower())
        elif tag=="link":
            rel=(a.get("rel") or "").lower().split()
            if "canonical" in rel: self.canonicals.append((a.get("href") or "").strip())
            if "alternate" in rel and a.get("hreflang") and a.get("href"):
                self.hreflang.append((a["hreflang"].lower(),a["href"].strip()))
        elif tag=="script" and (a.get("type") or "").lower()=="application/ld+json":
            self.in_jsonld=True; self.jsonld_current=[]
    def handle_endtag(self, tag):
        if tag=="title": self.in_title=False
        elif tag=="h1" and self.in_h1:
            self.h1_values.append(" ".join("".join(self.h1_current).split())); self.in_h1=False
        elif tag=="script" and self.in_jsonld:
            self.jsonld.append("".join(self.jsonld_current)); self.in_jsonld=False
    def handle_data(self,data):
        if self.in_title: self.title.append(data)
        if self.in_h1: self.h1_current.append(data)
        if self.in_jsonld: self.jsonld_current.append(data)

def rel_to_url(rel):
    p="/"+rel.replace(os.sep,"/")
    if p.endswith("/index.html"): p=p[:-len("index.html")]
    return ORIGIN+p

def inferred_lang(rel, html_lang):
    if html_lang: return html_lang
    first=rel.replace(os.sep,"/").split("/")[0].lower()
    return first if first in LANG_PREFIXES else "en"

def normalize_url(url):
    parsed=urlparse(urljoin(ORIGIN,url))
    path=parsed.path
    if path.endswith("/index.html"): path=path[:-len("index.html")]
    return parsed._replace(path=path.rstrip("/") or "/",query="",fragment="").geturl().rstrip("/")

def parse_page(path):
    parser=PageParser()
    try: parser.feed(path.read_text(encoding="utf-8",errors="replace")); parser.close()
    except Exception: pass
    return parser

def audit(root):
    pages={}; excluded=0
    for base,dirs,files in os.walk(root):
        dirs[:]=[d for d in dirs if d not in SKIP_DIRS and not d.startswith(".")]
        for name in files:
            if not name.lower().endswith(".html") or name in SKIP_FILES: continue
            path=Path(base)/name; rel=path.relative_to(root).as_posix()
            if rel in {"extension/popup.html", "hi/schema/_homepage.html"}:
                excluded += 1
                continue
            parsed=parse_page(path)
            if any("noindex" in r for r in parsed.robots): excluded+=1; continue
            pages[rel]={"path":path,"parsed":parsed,"url":rel_to_url(rel)}
    findings=[]; title_map=collections.defaultdict(list); desc_map=collections.defaultdict(list)
    def add(rel,field,severity,detail):
        findings.append({"path":rel,"url":pages[rel]["url"],"field":field,"severity":severity,"detail":detail})
    for rel,item in pages.items():
        p=item["parsed"]; title=" ".join("".join(p.title).split()).strip()
        descs=p.meta.get("description",[]); desc=descs[0] if descs else ""
        if not title: add(rel,"title","error","Missing or empty title.")
        else:
            title_map[title.casefold()].append(rel)
            if len(title)>65: add(rel,"title","warning",f"Title is {len(title)} characters; review truncation.")
        if len(descs)!=1 or not desc: add(rel,"meta_description","error",f"Expected one non-empty description; found {len(descs)}.")
        else:
            desc_map[desc.casefold()].append(rel)
            if len(desc)>170: add(rel,"meta_description","warning",f"Description is {len(desc)} characters; review truncation.")
        if len(p.canonicals)!=1 or not p.canonicals[0]:
            add(rel,"canonical","error",f"Expected one canonical; found {len(p.canonicals)}.")
        else:
            canonical=urljoin(ORIGIN,p.canonicals[0]); parsed_url=urlparse(canonical)
            if parsed_url.scheme!="https" or parsed_url.netloc!="friendlycalculator.in":
                add(rel,"canonical","error",f"Canonical is not on primary HTTPS host: {canonical}")
            elif canonical.rstrip("/")!=item["url"].rstrip("/"):
                add(rel,"canonical","warning",f"Canonical differs from file URL; review alias policy: {canonical}")
        if len(p.h1_values)!=1 or not p.h1_values[0]:
            add(rel,"h1","error",f"Expected one non-empty H1; found {len(p.h1_values)}.")
        elif title and p.h1_values[0].casefold() not in title.casefold() and title.casefold() not in p.h1_values[0].casefold():
            add(rel,"h1","warning","H1/title topic alignment needs manual review.")
        lang=inferred_lang(rel,p.html_lang)
        if not p.html_lang: add(rel,"html_lang","error",f"Missing html lang; inferred folder language is {lang}.")
        if not p.jsonld: add(rel,"schema","error","No JSON-LD found; select schema type based on actual page content.")
        else:
            for i,raw in enumerate(p.jsonld,1):
                try:
                    data=json.loads(raw)
                    if not isinstance(data,(dict,list)): raise ValueError("JSON-LD root must be object or array.")
                except Exception as exc: add(rel,"schema","error",f"JSON-LD block {i} invalid: {exc}")
        for key in ("og:title","og:description","og:url","og:image"):
            if len(p.meta.get(key,[]))!=1 or not p.meta[key][0]: add(rel,"open_graph","error",f"Expected one non-empty {key}.")
        for key in ("twitter:card","twitter:title","twitter:description","twitter:image"):
            if len(p.meta.get(key,[]))!=1 or not p.meta[key][0]: add(rel,"twitter","error",f"Expected one non-empty {key}.")
        if p.hreflang:
            seen={}
            for code,href in p.hreflang:
                if code in seen and seen[code]!=href: add(rel,"hreflang","error",f"Conflicting href values for hreflang={code}.")
                seen[code]=href
            if "x-default" not in seen: add(rel,"hreflang","warning","Declared hreflang cluster has no x-default; review applicability.")
    for value,rels in title_map.items():
        if len(rels)>1:
            for rel in rels: add(rel,"title_uniqueness","error",f"Duplicate title shared by {len(rels)} pages.")
    for value,rels in desc_map.items():
        if len(rels)>1:
            for rel in rels: add(rel,"description_uniqueness","warning",f"Duplicate description shared by {len(rels)} pages.")
    url_to_rel={normalize_url(v["url"]):k for k,v in pages.items()}
    for rel,item in pages.items():
        source_lang=inferred_lang(rel,item["parsed"].html_lang)
        for code,href in item["parsed"].hreflang:
            if code=="x-default": continue
            target=urljoin(ORIGIN,href); target_rel=url_to_rel.get(normalize_url(target))
            if not target_rel:
                add(rel,"hreflang","error",f"Alternate target absent from public indexable HTML inventory: {target}")
                continue
            target_links=pages[target_rel]["parsed"].hreflang
            if not any(c==source_lang and normalize_url(h)==normalize_url(item["url"]) for c,h in target_links):
                add(rel,"hreflang_reciprocity","error",f"Missing reciprocal link from {target_rel} back to this page.")
    findings.sort(key=lambda x:(x["severity"]!="error",x["path"],x["field"]))
    counts=collections.Counter(x["severity"] for x in findings); fields=collections.Counter(x["field"] for x in findings)
    return {"generated_at_utc":datetime.now(timezone.utc).isoformat(),
      "scope":"Read-only static HTML audit. Does not fetch production HTTP status, render JavaScript, validate Schema.org vocabulary semantics, or judge translation quality.",
      "summary":{"public_indexable_html_pages":len(pages),"excluded_noindex_pages":excluded,
      "findings_total":len(findings),"errors":counts.get("error",0),"warnings":counts.get("warning",0),
      "findings_by_field":dict(sorted(fields.items()))},"findings":findings}

def main():
    ap=argparse.ArgumentParser(); ap.add_argument("--root",default="."); ap.add_argument("--output",default="seo-audit-report.json")
    args=ap.parse_args(); result=audit(Path(args.root).resolve())
    Path(args.output).write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(result["summary"],ensure_ascii=False,indent=2))
if __name__=="__main__": main()
