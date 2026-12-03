#!/usr/bin/env python3
"""Build reproducible browser-specific Friendly Calculator extension ZIPs."""
from __future__ import annotations

import json
import pathlib
import re
import shutil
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


def package(browser: str, manifest_name: str, version: str) -> pathlib.Path:
    manifest = json.loads((ROOT / manifest_name).read_text(encoding="utf-8"))
    target = OUT / f"friendly-calculator-{browser}-{version}.zip"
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
        required = {"manifest.json", "background.js", "popup.html", "popup.css", "popup.js", "icons/icon128.png", "LICENSE"}
        if not required.issubset(names):
            raise RuntimeError(f"Package missing files: {sorted(required - names)}")
        parsed = json.loads(archive.read("manifest.json"))
        if parsed["manifest_version"] != 3 or parsed["version"] != version:
            raise RuntimeError("Unexpected manifest version")
        if browser == "chrome" and "service_worker" not in parsed.get("background", {}):
            raise RuntimeError("Chrome package must use a service worker")
        if browser == "firefox" and "scripts" not in parsed.get("background", {}):
            raise RuntimeError("Firefox package must use background scripts")
    return target


def main() -> None:
    chrome = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    firefox = json.loads((ROOT / "manifest.firefox.json").read_text(encoding="utf-8"))
    version = chrome.get("version", "")
    if not re.fullmatch(r"\d+(?:\.\d+){1,3}", version):
        raise RuntimeError(f"Invalid extension version: {version!r}")
    if firefox.get("version") != version:
        raise RuntimeError("Chrome and Firefox manifests must use the same version")
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)
    for browser, manifest in (("chrome", "manifest.json"), ("edge", "manifest.json"), ("firefox", "manifest.firefox.json")):
        target = package(browser, manifest, version)
        print(f"Built {target} ({target.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
