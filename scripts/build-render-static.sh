#!/usr/bin/env sh
set -eu

# Build a public-only static artifact for Render Static Sites.
# This script is intentionally restricted to a dedicated output directory.
output_dir="${1:-render-publish}"

if [ "$output_dir" != "render-publish" ]; then
  echo "Refusing unexpected output directory: $output_dir" >&2
  echo "Expected: render-publish" >&2
  exit 1
fi

if [ ! -f index.html ]; then
  echo "Run this script from the repository root (index.html not found)." >&2
  exit 1
fi

# The output directory is generated and must never overlap source content.
rm -rf -- "$output_dir"
mkdir -p "$output_dir"

# Copy the static website while excluding repository metadata, local tooling,
# server runtimes, private/admin surfaces, and non-public build/report files.
find . -mindepth 1 -maxdepth 1 \
  ! -name "$output_dir" \
  ! -name ".git" \
  ! -name ".github" \
  ! -name ".cursor-plugin" \
  ! -name ".v0-cms" \
  ! -name ".gitignore" \
  ! -name ".gitmodules" \
  ! -name ".assetsignore" \
  ! -name ".plugandship" \
  ! -name ".env" \
  ! -name ".env.*" \
  ! -name "admin" \
  ! -name "agents" \
  ! -name "docs" \
  ! -name "functions" \
  ! -name "mcp-server" \
  ! -name "netlify" \
  ! -name "node_modules" \
  ! -name "reports" \
  ! -name "scripts" \
  ! -name "supabase" \
  ! -name "tests" \
  ! -name "workers" \
  ! -name "firebase.json" \
  ! -name ".firebaserc" \
  ! -name "CNAME" \
  ! -name "render.yaml" \
  ! -name "package.json" \
  ! -name "package-lock.json" \
  ! -name "v0-cms.config.ts" \
  ! -name "README.md" \
  ! -name "AGENTS.md" \
  ! -name "PERFORMANCE_RULES.md" \
  ! -name "TODO.md" \
  ! -name "roadmap.md" \
  ! -name "changelog.md" \
  ! -name "LICENSE" \
  ! -name "*.zip" \
  ! -name "*.log" \
  -exec cp -a {} "$output_dir"/ \;

# Remove any nested credential/log files defensively after copying.
find "$output_dir" -type f \( -name ".env" -o -name ".env.*" -o -name "*.log" \) -delete
find "$output_dir" -type d \( -name ".git" -o -name ".github" -o -name "node_modules" \) -prune -exec rm -rf {} +

# Fail closed if core public entry points are missing.
for required_file in index.html robots.txt sitemap.xml ads.txt; do
  if [ ! -f "$output_dir/$required_file" ]; then
    echo "Required public file missing from artifact: $required_file" >&2
    exit 1
  fi
done

# Guard against accidental inclusion of known server-only directories.
for forbidden_path in admin functions mcp-server netlify supabase workers; do
  if [ -e "$output_dir/$forbidden_path" ]; then
    echo "Server-only path leaked into static artifact: $forbidden_path" >&2
    exit 1
  fi
done

echo "Render static artifact prepared at $output_dir"
echo "Files: $(find "$output_dir" -type f | wc -l | tr -d ' ')"
