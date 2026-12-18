#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const outputDir = path.resolve(process.argv[2] || "render-publish");
const redirectsPath = path.resolve("_redirects");
const reportPath = path.resolve(".render-redirect-pruning-report.json");
const siteOrigin = "https://friendlycalculator.in";

function resolveArtifactFile(urlOrPath) {
  const url = new URL(urlOrPath, siteOrigin);
  const relative = decodeURIComponent(url.pathname).replace(/^\/+/, "");
  let candidate = path.join(outputDir, relative);
  if (!relative) candidate = path.join(outputDir, "index.html");
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    const indexFile = path.join(candidate, "index.html");
    if (fs.existsSync(indexFile) && fs.statSync(indexFile).isFile()) return indexFile;
  }
  if (!path.extname(relative)) {
    const htmlFile = path.join(outputDir, relative + ".html");
    if (fs.existsSync(htmlFile) && fs.statSync(htmlFile).isFile()) return htmlFile;
  }
  return null;
}

function normalizedUrl(value) {
  const url = new URL(value, siteOrigin);
  url.hash = "";
  if (url.pathname !== "/") url.pathname = url.pathname.replace(/\/+$/, "");
  return url.href;
}

if (!fs.existsSync(outputDir) || !fs.statSync(outputDir).isDirectory()) {
  throw new Error(`Artifact directory not found: ${outputDir}`);
}
if (!fs.existsSync(redirectsPath)) {
  fs.writeFileSync(reportPath, JSON.stringify({ pruned: [], skipped: [], total: 0 }, null, 2));
  process.exit(0);
}

const pruned = [];
const skipped = [];
const lines = fs.readFileSync(redirectsPath, "utf8").split(/\r?\n/);

for (const line of lines) {
  const parts = line.trim().split(/\s+/);
  if (parts.length < 2 || parts[0].startsWith("#")) continue;
  const [source, destination] = parts;

  // Dynamic rules need separate wildcard-route validation.
  if (/[*:]/.test(source) || /[*:]/.test(destination)) continue;

  const sourceFile = resolveArtifactFile(source);
  if (!sourceFile) continue;
  const targetFile = resolveArtifactFile(destination);
  if (!destination.startsWith("http") && !targetFile) {
    throw new Error(`Redirect target is absent from artifact: ${source} -> ${destination}`);
  }
  if (!targetFile || sourceFile === targetFile) {
    skipped.push({ source, destination, reason: "source and target resolve to the same artifact file" });
    continue;
  }

  const extension = path.extname(sourceFile).toLowerCase();
  if (extension !== ".html" && extension !== ".htm") {
    skipped.push({ source, destination, reason: "source is not an HTML page" });
    continue;
  }

  const html = fs.readFileSync(sourceFile, "utf8");
  const match = html.match(/<link\b[^>]*\brel=["']canonical["'][^>]*\bhref=["']([^"']+)["']/i);
  const canonical = match ? normalizedUrl(match[1]) : null;
  const expected = normalizedUrl(destination);

  // Only omit a source page from the generated artifact when its own canonical
  // explicitly identifies the redirect target. The Git source file is untouched.
  if (canonical === expected) {
    fs.unlinkSync(sourceFile);
    pruned.push({ source, destination, artifact_file: path.relative(outputDir, sourceFile) });
  } else {
    skipped.push({ source, destination, reason: "canonical does not match redirect destination" });
  }
}

const report = { total: pruned.length + skipped.length, pruned, skipped };
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
console.log(`Pruned ${pruned.length} canonical alias pages from the Render artifact; retained ${skipped.length} source paths for review.`);
for (const item of skipped) console.log(`Retained redirect source ${item.source}: ${item.reason}`);
