#!/usr/bin/env sh
set -eu

# Build a clean, public-only artifact for secondary static hosts.
# Usage: sh scripts/build-hosting-output.sh <output-directory>
output_dir="${1:?Usage: build-hosting-output.sh <output-directory>}"

case "$output_dir" in
  ""|"/"|"."|".." )
    echo "Refusing unsafe output directory: $output_dir" >&2
    exit 1
    ;;
esac

rm -rf "$output_dir"
mkdir -p "$output_dir"

# Copy the website tree, excluding repository metadata, developer notes,
# build/test tooling, credentials/config files, and non-site archives.
find . -mindepth 1 -maxdepth 1 \
  ! -name "$output_dir" \
  ! -name ".git" \
  ! -name ".github" \
  ! -name ".gitignore" \
  ! -name ".env*" \
  ! -name "node_modules" \
  ! -name "tests" \
  ! -name "scripts" \
  ! -name ".gitlab-ci.yml" \
  ! -name "render.yaml" \
  ! -name "README.md" \
  ! -name "TODO.md" \
  ! -name "LICENSE" \
  ! -name "CNAME" \
  ! -name "*.zip" \
  ! -name "*.log" \
  -exec cp -a {} "$output_dir"/ \;

# This Render service is a retired preview hostname. Redirect its entry page
# to the canonical production domain while preserving query strings/fragments.
cat > "$output_dir/index.html" <<'HTML'
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex,follow">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <link rel="canonical" href="https://friendlycalculator.in/">
  <meta http-equiv="refresh" content="0;url=https://friendlycalculator.in/">
  <title>Redirecting to Friendly Calculator</title>
  <script>
    (function () {
      var destination = new URL("https://friendlycalculator.in/");
      destination.search = window.location.search;
      destination.hash = window.location.hash;
      window.location.replace(destination.toString());
    })();
  </script>
</head>
<body>
  <p>This preview has moved. <a href="https://friendlycalculator.in/">Continue to Friendly Calculator</a>.</p>
</body>
</html>
HTML
