#!/usr/bin/env python3
"""Static package checks for the Friendly Calculator browser extension."""
from __future__ import annotations

import json
import subprocess
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def require(condition: bool, message: str) -> None:
    if not condition:
        raise AssertionError(message)


def main() -> None:
    base = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    require(base["manifest_version"] == 3, "Manifest V3 expected")
    require(base["version"] == "1.0.1", "Unexpected release version")
    require(base["host_permissions"] == ["https://friendlycalculator.in/*"],
            "Host access must remain limited to Friendly Calculator")
    require(base["browser_specific_settings"]["gecko"]["data_collection_permissions"]["required"] == ["none"],
            "Firefox data collection declaration missing")

    popup = (ROOT / "popup.html").read_text(encoding="utf-8")
    popup_js = (ROOT / "popup.js").read_text(encoding="utf-8")
    background = (ROOT / "background.js").read_text(encoding="utf-8")
    require('src="popup.js"' in popup and 'href="popup.css"' in popup,
            "Popup must load only local scripts and styles")
    require("render(search(q.value))" in popup_js,
            "Popup must refresh results after catalogue loading")
    require("api.omnibox &&" in background,
            "Omnibox API must be feature-detected for mobile browsers")
    require("new URL(value, ORIGIN)" in background and "url.origin !== ORIGIN" in background,
            "Background navigation must validate the destination origin")
    require("https://friendlycalculator.in/assets/calculator-search-index.json" in popup_js.replace(
        "ORIGIN + '/assets/calculator-search-index.json'",
        "https://friendlycalculator.in/assets/calculator-search-index.json"
    ), "Catalogue must be fetched only from the official domain")
    require("eval(" not in popup_js and "new Function(" not in popup_js,
            "Dynamic code execution is not allowed")

    for page in ("index.html", "privacy.html"):
        html = (ROOT / page).read_text(encoding="utf-8")
        require('rel="canonical"' in html, f"{page} needs a canonical URL")
        require('property="og:image:alt"' in html and 'name="twitter:image:alt"' in html,
                f"{page} needs accessible social-image alt metadata")

    for name in ("icon16.png", "icon32.png", "icon48.png", "icon128.png"):
        require((ROOT / "icons" / name).is_file(), f"Missing {name}")

    with tempfile.TemporaryDirectory() as temp:
        subprocess.run(
            ["python3", str(ROOT / "build.py"), "--output", temp],
            check=True,
            capture_output=True,
            text=True,
        )
        chrome_zip = Path(temp) / f"friendly-calculator-chrome-edge-{base['version']}.zip"
        firefox_zip = Path(temp) / f"friendly-calculator-firefox-{base['version']}.zip"

        for archive in (chrome_zip, firefox_zip):
            require(archive.is_file(), f"Package not built: {archive.name}")
            with zipfile.ZipFile(archive) as zf:
                require(zf.testzip() is None, f"Corrupt archive: {archive.name}")
                files = set(zf.namelist())
                require("manifest.json" in files and "popup.js" in files,
                        f"Incomplete archive: {archive.name}")
                package_manifest = json.loads(zf.read("manifest.json"))

                if "chrome-edge" in archive.name:
                    require("service_worker" in package_manifest["background"],
                            "Chromium package needs a service worker")
                    require("scripts" not in package_manifest["background"],
                            "Chromium package must not include Firefox background scripts")
                    require("browser_specific_settings" not in package_manifest,
                            "Chromium package must not include Firefox-only settings")
                else:
                    require(package_manifest["background"].get("scripts") == ["background.js"],
                            "Firefox package needs background scripts")
                    require("service_worker" not in package_manifest["background"],
                            "Firefox package must not include Chromium service worker")
                    require(package_manifest["browser_specific_settings"]["gecko_android"],
                            "Firefox Android compatibility declaration missing")

    for script in ("background.js", "popup.js"):
        subprocess.run(["node", "--check", str(ROOT / script)], check=True)

    print("Friendly Calculator extension validation passed.")


if __name__ == "__main__":
    main()
