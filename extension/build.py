#!/usr/bin/env python3
"""Build reproducible browser-specific Friendly Calculator extension ZIPs."""
from __future__ import annotations

import json
import pathlib
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / "dist"
COMMON = [
    "background.js",
    "popup.html",
    "popup.css",
    "popup.js",
    "PRIVACY.md",
    "icons/icon16.png",
    "icons/icon32.png",
    "icons/icon48.png",
    "icons/icon128.png",
]


def package(browser: str, manifest_name: str) -> pathlib.Path:
    manifest = json.loads((ROOT / manifest_name).read_text(encoding="utf-8"))
    target = OUT / f"friendly-calculator-{browser}-1.1.0.zip"
    with zipfile.ZipFile(target, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        archive.writestr("manifest.json", json.dumps(manifest, indent=2) + "\n")
        for relative in COMMON:
            source = ROOT / relative
            if not source.is_file():
                raise FileNotFoundError(source)
            archive.write(source, relative)
        # Include the repository MIT licence in every distributable ZIP.
        root_license = ROOT.parent / "LICENSE"
        if not root_license.is_file():
            raise FileNotFoundError(root_license)
        archive.write(root_license, "LICENSE")
    with zipfile.ZipFile(target) as archive:
        names = set(archive.namelist())
        required = {"manifest.json", "background.js", "popup.html", "popup.css", "popup.js", "icons/icon128.png"}
        if not required.issubset(names):
            raise RuntimeError(f"Package missing files: {sorted(required - names)}")
        parsed = json.loads(archive.read("manifest.json"))
        if parsed["manifest_version"] != 3 or parsed["version"] != "1.1.0":
            raise RuntimeError("Unexpected manifest version")
        if browser in ("chrome", "opera") and "service_worker" not in parsed.get("background", {}):
            raise RuntimeError("Chrome package must use a service worker")
        if browser == "firefox" and "scripts" not in parsed.get("background", {}):
            raise RuntimeError("Firefox package must use background scripts")
    return target


def main() -> None:
    OUT.mkdir(exist_ok=True)
    for browser, manifest in (("chrome", "manifest.json"), ("edge", "manifest.json"), ("opera", "manifest.json"), ("firefox", "manifest.firefox.json")):
        target = package(browser, manifest)
        print(f"Built {target} ({target.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
