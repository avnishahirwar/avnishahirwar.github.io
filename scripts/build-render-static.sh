#!/usr/bin/env sh
set -eu

# Prepare a public-only Render Static Site artifact.
# Run from the repository root. Output is isolated from source content.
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

rm -rf -- "$output_dir"
mkdir -p "$output_dir"

# Keep public website routes and assets, including the CMS admin route and
# .well-known AI discovery files. Exclude build tooling and server runtimes.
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
  ! -name ".render-redirect-pruning-report.json" \
  ! -name ".env" \
  ! -name ".env.*" \
  ! -name "docs" \
  ! -name "functions" \
  ! -name "mcp-server" \
  ! -name "node_modules" \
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

# Match the repository's static-hosting policy for non-public source files.
find "$output_dir" -type f \( -name "*.md" -o -name ".env" -o -name ".env.*" -o -name "*.log" -o -name "*.zip" \) -delete
find "$output_dir" -type d \( -name ".git" -o -name ".github" -o -name "node_modules" \) -prune -exec rm -rf {} +

# Honor existing 301 aliases only when the source page's canonical URL confirms
# the exact destination. This prunes from the generated artifact only; Git files
# remain untouched. Conflicting or same-file routes are retained for review.
node scripts/prune-render-redirect-aliases.cjs "$output_dir"

# Fail closed if key public entry points or AI discovery documents are missing.
for required_file in index.html robots.txt sitemap.xml ads.txt .well-known/ai-integration.json .well-known/mcp/server-card.json; do
  if [ ! -f "$output_dir/$required_file" ]; then
    echo "Required public file missing from artifact: $required_file" >&2
    exit 1
  fi
done

# Server-only source trees must never be published.
for forbidden_path in docs functions mcp-server scripts supabase tests workers node_modules; do
  if [ -e "$output_dir/$forbidden_path" ]; then
    echo "Non-public source path leaked into static artifact: $forbidden_path" >&2
    exit 1
  fi
done

echo "Render static artifact prepared at $output_dir"
echo "Files: $(find "$output_dir" -type f | wc -l | tr -d ' ')"
echo "HTML pages: $(find "$output_dir" -type f -name '*.html' | wc -l | tr -d ' ')"
du -sh "$output_dir"
