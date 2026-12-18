import argparse
import hashlib
import json
from datetime import datetime
from pathlib import Path

HOLD_MARKER = 'data-fc-hold="untranslated-locale"'


def sha256_file(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def valid_review_date(value):
    if not value:
        return False
    try:
        datetime.fromisoformat(value.replace("Z", "+00:00"))
        return True
    except (TypeError, ValueError):
        return False


def release_held_pages(root, manifest):
    root = Path(root).resolve()
    release_locales = sorted(set(manifest.get("releaseLocales") or []))
    required_checks = manifest.get("requiredChecks") or []
    if not release_locales:
        raise ValueError("releaseLocales is empty; refusing to remove any noindex hold.")
    if not required_checks:
        raise ValueError("requiredChecks is empty; refusing to release locale pages.")

    catalogue_path = root / "config" / "language-catalogue.json"
    if not catalogue_path.exists():
        raise ValueError("Language catalogue is missing.")
    catalogue = json.loads(catalogue_path.read_text(encoding="utf-8"))
    known_locales = {
        item["code"] for item in catalogue.get("locales", [])
        if item.get("code") != catalogue.get("defaultLocale", "en")
    }
    unknown = sorted(set(release_locales) - known_locales)
    if unknown:
        raise ValueError("Unknown release locale(s): " + ", ".join(unknown))

    approvals = {
        item.get("locale", "") + "/" + item.get("path", ""): item
        for item in manifest.get("approvals", [])
    }
    updates = []
    errors = []
    by_locale = {locale: 0 for locale in release_locales}

    for locale in release_locales:
        locale_root = root / locale
        if not locale_root.is_dir():
            errors.append(f"{locale}: locale directory is missing.")
            continue
        for target in sorted(locale_root.rglob("*.html")):
            if ".bolt" in target.parts:
                continue
            content = target.read_text(encoding="utf-8", errors="replace")
            if HOLD_MARKER not in content:
                continue

            relative = target.relative_to(root)
            source_path = Path(*relative.parts[1:]).as_posix()
            source = root / source_path
            approval = approvals.get(locale + "/" + source_path)
            if not approval:
                errors.append(f"{locale}/{source_path}: missing page-level approval.")
                continue
            if not source.is_file():
                errors.append(f"{locale}/{source_path}: English source page is missing.")
                continue
            if not approval.get("reviewer") or not valid_review_date(approval.get("reviewedAt")):
                errors.append(f"{locale}/{source_path}: reviewer or review date is missing.")
                continue
            if approval.get("sourceSha256") != sha256_file(source):
                errors.append(f"{locale}/{source_path}: English source changed since review.")
                continue
            if approval.get("targetSha256") != sha256_file(target):
                errors.append(f"{locale}/{source_path}: localized page changed since review.")
                continue
            checks = approval.get("checks") or {}
            if not all(checks.get(check) is True for check in required_checks):
                errors.append(f"{locale}/{source_path}: review checklist is incomplete.")
                continue

            new_lines = []
            removed_hold = False
            for line in content.splitlines(keepends=True):
                if HOLD_MARKER in line:
                    if "noindex" not in line.lower():
                        errors.append(f"{locale}/{source_path}: hold marker is not on a noindex line.")
                        removed_hold = False
                        break
                    removed_hold = True
                    continue
                new_lines.append(line.replace(" " + HOLD_MARKER, ""))
            if not removed_hold:
                continue
            updated = "".join(new_lines)
            if updated == content:
                errors.append(f"{locale}/{source_path}: no safe hold removal was produced.")
                continue
            updates.append((target, updated, locale))

    if errors:
        raise ValueError("Release stopped before any files were changed:\n- " + "\n- ".join(errors))

    for target, updated, locale in updates:
        target.write_text(updated, encoding="utf-8")
        by_locale[locale] += 1

    return {"updated": len(updates), "byLocale": by_locale}


def main(argv=None):
    parser = argparse.ArgumentParser(description="Release only human-approved locale pages.")
    parser.add_argument("--root", default=str(Path(__file__).resolve().parents[2]))
    parser.add_argument("--manifest", default=None)
    args = parser.parse_args(argv)
    root = Path(args.root).resolve()
    manifest_path = Path(args.manifest).resolve() if args.manifest else root / "config" / "localization-review-manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    result = release_held_pages(root, manifest)
    print("pages updated:", result["updated"])
    for locale, count in result["byLocale"].items():
        print(f"{locale}: {count}")


if __name__ == "__main__":
    main()
