#!/usr/bin/env python3
"""Remove hreflang links whose target is missing, noindex, or non-reciprocal."""
from __future__ import annotations
import argparse, re, json
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://friendlycalculator.in'
ALT_RE = re.compile(r'<link\b(?=[^>]*\brel=["\']alternate["\'])(?=[^>]*\bhreflang=["\']([^"\']+)["\'])(?=[^>]*\bhref=["\']([^"\']+)["\'])[^>]*>\s*', re.I)
HEAD_RE = re.compile(r'<head\b.*?</head>', re.I | re.S)
NOINDEX_RE = re.compile(r'<meta\b(?=[^>]*\b(?:name|property)=["\'](?:robots|googlebot)["\'])(?=[^>]*\bcontent=["\'][^"\']*\bnoindex\b)[^>]*>', re.I)

def local_path(url: str) -> Path | None:
    u = urlparse(url)
    if u.netloc and u.netloc != 'friendlycalculator.in': return None
    p = u.path or '/'
    if p == '/': return ROOT / 'index.html'
    rel = p.lstrip('/')
    if rel.endswith('/'): rel += 'index.html'
    return ROOT / rel

def indexable(path: Path) -> bool:
    if not path.is_file(): return False
    head = HEAD_RE.search(path.read_text(errors='ignore'))
    return not (head and NOINDEX_RE.search(head.group(0)))

def main() -> None:
    ap = argparse.ArgumentParser(); ap.add_argument('--dry-run', action='store_true'); args = ap.parse_args()
    files = list(ROOT.rglob('*.html'))
    existing = {p.resolve() for p in files}
    indexable_paths = {p.resolve() for p in files if indexable(p)}
    alternates: dict[Path, list[tuple[str,str]]] = {}
    for p in files:
        text = p.read_text(errors='ignore')
        head = HEAD_RE.search(text)
        alternates[p] = ALT_RE.findall(head.group(0)) if head else []
    valid_reciprocal: dict[Path, set[tuple[str,str]]] = {}
    for p, links in alternates.items():
        keep = set()
        for lang, url in links:
            target = local_path(url)
            if lang == 'x-default':
                if target and target.resolve() in indexable_paths: keep.add((lang,url))
                continue
            if not target or target.resolve() not in indexable_paths: continue
            target_links = alternates.get(target, [])
            source_url = BASE + '/' + str(p.relative_to(ROOT)).replace('\\','/')
            if source_url.endswith('/index.html'): source_url = source_url[:-10]
            # Accept reciprocal URL with or without trailing index.html normalization.
            reciprocal = any(turl.rstrip('/') == source_url.rstrip('/') for _, turl in target_links)
            if reciprocal: keep.add((lang,url))
        valid_reciprocal[p] = keep
    changed = removed = 0; reasons = {'missing':0,'noindex':0,'non_reciprocal':0}
    for p, links in alternates.items():
        if not links: continue
        keep = valid_reciprocal[p]
        if len(keep) == len(links): continue
        text = p.read_text(errors='ignore'); head = HEAD_RE.search(text)
        if not head: continue
        old_head = head.group(0)
        def repl(m):
            pair=(m.group(1),m.group(2))
            if pair in keep: return m.group(0)
            target=local_path(pair[1])
            if not target or target.resolve() not in existing: reasons['missing'] += 1
            elif target.resolve() not in indexable_paths: reasons['noindex'] += 1
            else: reasons['non_reciprocal'] += 1
            return ''
        new_head = ALT_RE.sub(repl, old_head)
        if new_head != old_head:
            changed += 1; removed += len(links)-len(keep)
            if not args.dry_run: p.write_text(text[:head.start()]+new_head+text[head.end():])
    print(json.dumps({'files':len(files),'changed_files':changed,'removed_links':removed,'reasons':reasons,'mode':'check' if args.dry_run else 'write'}, ensure_ascii=False))

if __name__ == '__main__': main()
