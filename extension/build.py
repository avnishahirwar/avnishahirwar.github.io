#!/usr/bin/env python3
"""Build browser-specific Friendly Calculator WebExtension packages."""
from __future__ import annotations

import argparse
import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
COMMON_FILES = (
    "background.js",
    "popup.html",
    "popup.css",
    "popup.js",
    "PRIVACY.md",
    "icons/icon16.png",
    "icons/icon32.png",
    "icons/icon48.png",
    "icons/icon128.png",
)


def read_manifest() -> dict:
    return json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))


def make_manifest(base: dict, target: str) -> dict:
    manifest = json.loads(json.dumps(base))
    background = manifest.get("background", {})

    if target == "chromium":
        background.pop("scripts", None)
        manifest.pop("browser_specific_settings", None)
    elif target == "firefox":
        background.pop("service_worker", None)
        gecko = manifest.setdefault("browser_specific_settings", {}).setdefault("gecko", {})
        gecko["data_collection_permissions"] = {"required": ["none"]}
        manifest["browser_specific_settings"].setdefault(
            "gecko_android", {"strict_min_version": gecko.get("strict_min_version", "121.0")}
        )
    else:
        raise ValueError(f"Unsupported target: {target}")

    manifest["background"] = background
    return manifest


def build_one(target: str, output: Path, base: dict) -> Path:
    manifest = make_manifest(base, target)
    label = "chrome-edge" if target == "chromium" else "firefox"
    archive = output / f"friendly-calculator-{label}-{base['version']}.zip"
    output.mkdir(parents=True, exist_ok=True)

    with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("manifest.json", json.dumps(manifest, indent=2) + "\n")
        for relative in COMMON_FILES:
            source = ROOT / relative
            if not source.is_file():
                raise FileNotFoundError(f"Required package file missing: {relative}")
            zf.write(source, relative)

    return archive


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=ROOT / "dist")
    args = parser.parse_args()

    base = read_manifest()
    if base.get("manifest_version") != 3:
        raise SystemExit("Manifest V3 is required")
    if base.get("browser_specific_settings", {}).get("gecko", {}).get(
        "data_collection_permissions", {}
    ).get("required") != ["none"]:
        raise SystemExit("Firefox package must declare required: [none] data collection")

    for target in ("chromium", "firefox"):
        archive = build_one(target, args.output.resolve(), base)
        print(f"Built {archive}")


if __name__ == "__main__":
    main()
