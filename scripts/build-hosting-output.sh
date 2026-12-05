#!/usr/bin/env sh
set -eu

# Create a public-only static artifact for a secondary Render preview.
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

find . -mindepth 1 -maxdepth 1 \
  ! -name "$output_dir" \
  ! -name ".git" \
  ! -name ".github" \
  ! -name ".gitignore" \
  ! -name ".env" \
  ! -name ".env.*" \
  ! -name ".firebaserc" \
  ! -name "firebase.json" \
  ! -name "CNAME" \
  ! -name "node_modules" \
  ! -name "tests" \
  ! -name "scripts" \
  ! -name "functions" \
  ! -name "supabase" \
  ! -name "workers" \
  ! -name "mcp-server" \
  ! -name "render.yaml" \
  ! -name "README.md" \
  ! -name "TODO.md" \
  ! -name "LICENSE" \
  ! -name "*.zip" \
  ! -name "*.log" \
  -exec cp -a {} "$output_dir"/ \;

find "$output_dir" -type f \( -name ".env" -o -name ".env.*" -o -name "*.log" \) -delete
find "$output_dir" -type d \( -name ".git" -o -name ".github" -o -name "node_modules" \) -prune -exec rm -rf {} +
test -f "$output_dir/index.html"
