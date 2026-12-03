#!/usr/bin/env python3
"""Upload and submit an already-listed Chrome extension using the CWS V2 API."""
from __future__ import annotations

import json
import os
import pathlib
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

API = "https://chromewebstore.googleapis.com/v2"
OAUTH_TOKEN = "https://oauth2.googleapis.com/token"


def request(url: str, *, method: str = "GET", headers: dict | None = None,
            data: bytes | None = None, timeout: int = 60) -> dict:
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as response:
            raw = response.read()
    except urllib.error.HTTPError as error:
        body = error.read().decode("utf-8", "replace")
        raise RuntimeError(f"HTTP {error.code} from store API: {body[:2000]}") from None
    except urllib.error.URLError as error:
        raise RuntimeError(f"Store API request failed: {error.reason}") from None
    if not raw:
        return {}
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return {"responseText": raw.decode("utf-8", "replace")[:2000]}


def main() -> int:
    env_names = (
        "CWS_OAUTH_CLIENT_ID", "CWS_OAUTH_CLIENT_SECRET", "CWS_OAUTH_REFRESH_TOKEN",
        "CWS_PUBLISHER_ID", "CWS_ITEM_ID",
    )
    missing = [name for name in env_names if not os.environ.get(name)]
    if missing:
        raise RuntimeError("Missing required GitHub Actions variables/secrets: " + ", ".join(missing))

    zip_path = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path("extension/dist/friendly-calculator-chrome.zip")
    if not zip_path.is_file():
        raise RuntimeError(f"Chrome package not found: {zip_path}")

    token_form = urllib.parse.urlencode({
        "client_id": os.environ["CWS_OAUTH_CLIENT_ID"],
        "client_secret": os.environ["CWS_OAUTH_CLIENT_SECRET"],
        "refresh_token": os.environ["CWS_OAUTH_REFRESH_TOKEN"],
        "grant_type": "refresh_token",
    }).encode()
    token = request(OAUTH_TOKEN, method="POST", data=token_form,
                    headers={"Content-Type": "application/x-www-form-urlencoded"}).get("access_token")
    if not token:
        raise RuntimeError("Google OAuth refresh did not return an access token")

    publisher = urllib.parse.quote(os.environ["CWS_PUBLISHER_ID"], safe="")
    item = urllib.parse.quote(os.environ["CWS_ITEM_ID"], safe="")
    base = f"{API}/publishers/{publisher}/items/{item}"
    auth = {"Authorization": f"Bearer {token}"}

    print(f"Uploading {zip_path.name} to the configured existing Chrome Web Store item.")
    uploaded = request(f"https://chromewebstore.googleapis.com/upload/v2/publishers/{publisher}/items/{item}:upload",
                       method="POST", data=zip_path.read_bytes(),
                       headers={**auth, "Content-Type": "application/zip"}, timeout=300)
    upload_state = uploaded.get("uploadState", "UPLOAD_STATE_UNSPECIFIED")
    deadline = time.monotonic() + 600
    while upload_state in ("IN_PROGRESS", "UPLOAD_STATE_UNSPECIFIED") and time.monotonic() < deadline:
        time.sleep(10)
        status = request(f"{base}:fetchStatus", headers=auth)
        upload_state = status.get("lastAsyncUploadState", "UPLOAD_STATE_UNSPECIFIED")
        print(f"Upload processing state: {upload_state}")
    if upload_state == "FAILED":
        raise RuntimeError("Chrome Web Store reported that the package upload failed")
    if upload_state in ("IN_PROGRESS", "UPLOAD_STATE_UNSPECIFIED"):
        raise RuntimeError("Timed out while Chrome Web Store was processing the package upload")
    if upload_state != "SUCCEEDED":
        raise RuntimeError(f"Unexpected Chrome Web Store upload state: {upload_state}")

    print("Submitting the uploaded item to Chrome Web Store review.")
    request(f"{base}:publish", method="POST", headers=auth)
    deadline = time.monotonic() + 180
    while time.monotonic() < deadline:
        status = request(f"{base}:fetchStatus", headers=auth)
        submitted = status.get("submittedItemRevisionStatus") or {}
        state = submitted.get("state")
        if state:
            print(f"Chrome Web Store submission accepted; revision status: {state}.")
            print("This is submission status only; approval and publication remain subject to Google review.")
            return 0
        time.sleep(5)
    raise RuntimeError("Publish request was sent, but submitted review status did not appear within 3 minutes")


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:  # Keep errors useful without ever printing environment values.
        print(f"Chrome Web Store publishing failed: {exc}", file=sys.stderr)
        raise SystemExit(1)
