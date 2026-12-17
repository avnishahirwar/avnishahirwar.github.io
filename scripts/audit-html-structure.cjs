#!/usr/bin/env node
/**
 * Structural integrity audit for every published HTML page.
 *
 * Catches the three defect classes that made real calculator pages unusable
 * even though they returned HTTP 200:
 *   1. Unbalanced tags (a stray </section>, a <details> where </details> was
 *      meant) that cascade into <main>/<body>/<html> and break layout.
 *   2. Inline scripts that do not parse (typically a lost "(()=>{" opener),
 *      which renders the whole script body as visible text on the page.
 *   3. JSON-LD blocks that are not valid JSON, which silently drops structured
 *      data instead of failing loudly.
 *
 * HTML5 optional end tags (p, li, option, td, tr, th, thead, tbody, tfoot, dt,
 * dd, colgroup, rt, rp) are intentionally allowed to close implicitly, and
 * void elements are never pushed on the stack, so no false positives.
 *
 * Scope: by default the English site that is published and indexable — the
 * root pages plus calculators/ (about 4.2k files, a few seconds). Pass --all to
 * walk every directory including the 40+ locale trees (~62k files, minutes).
 *
 * Usage: node scripts/audit-html-structure.cjs [--quiet] [--all]
 * Exit code 1 when any page fails, so CI can gate on it.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const VOID = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta",
  "param", "source", "track", "wbr",
]);
const OPTIONAL = new Set([
  "option", "li", "p", "td", "tr", "th", "thead", "tbody", "tfoot", "dt", "dd",
  "colgroup", "rt", "rp",
]);

const ROOT = path.resolve(__dirname, "..");
const SKIP_DIRS = new Set([
  ".git", "node_modules", "_site", "assets", "scripts", "tests", "supabase",
  "config", "functions", "public", "docs",
]);

function collectHtmlFiles(dir, out) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      collectHtmlFiles(path.join(dir, entry.name), out);
    } else if (entry.name.endsWith(".html")) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

function auditScripts(html, problems) {
  const re = /<script([^>]*)>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = re.exec(html))) {
    const attrs = match[1] || "";
    const body = match[2] || "";
    if (/\bsrc\s*=/.test(attrs)) continue;
    const type = (attrs.match(/type="([^"]+)"/) || [])[1] || "text/javascript";
    if (!body.trim()) continue;
    if (/json/i.test(type)) {
      try {
        JSON.parse(body);
      } catch (err) {
        problems.push(`invalid ${type} block: ${err.message.slice(0, 80)}`);
      }
      continue;
    }
    try {
      new vm.Script(body, { filename: "inline-script.js" });
    } catch (err) {
      problems.push(`inline script does not parse: ${err.message.split("\n")[0].slice(0, 90)}`);
    }
  }
}

function auditTags(html, problems) {
  const clean = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "");

  const stack = [];
  const tagRe = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([^>]*?)(\/?)>/g;
  let match;
  while ((match = tagRe.exec(clean))) {
    const isClose = match[1] === "/";
    const name = match[2].toLowerCase();
    const selfClosing = match[4] === "/";
    if (VOID.has(name) || selfClosing) continue;

    if (!isClose) {
      stack.push(name);
      continue;
    }

    while (
      stack.length &&
      stack[stack.length - 1] !== name &&
      OPTIONAL.has(stack[stack.length - 1])
    ) {
      stack.pop();
    }
    if (stack.length && stack[stack.length - 1] === name) {
      stack.pop();
      continue;
    }
    if (OPTIONAL.has(name)) continue;

    const line = clean.slice(0, match.index).split("\n").length;
    const open = stack.slice(-3).join(" > ");
    problems.push(`stray </${name}> near line ${line}${open ? ` inside <${open}>` : ""}`);
    return;
  }

  const leftover = stack.filter((name) => !OPTIONAL.has(name));
  if (leftover.length) {
    problems.push(`unclosed <${leftover.slice(-4).join(">, <")}>`);
  }
}

function auditHeadTags(html, problems) {
  // Two <title> or two description tags send conflicting signals to search
  // engines and to the browser tab; each page must carry exactly one.
  const titleCount = (html.match(/<title\b/gi) || []).length;
  if (titleCount > 1) problems.push(`${titleCount} <title> elements`);
  const descCount = (html.match(/<meta[^>]+name=["']description["']/gi) || []).length;
  if (descCount > 1) problems.push(`${descCount} meta description tags`);
}

function auditFile(file) {
  const html = fs.readFileSync(file, "utf8");
  const problems = [];
  auditHeadTags(html, problems);
  auditTags(html, problems);
  auditScripts(html, problems);
  // A script body that lost its IIFE opener shows up as code after a section.
  if (/<\/section>\s*(?:const |let |var |function |\(\(\)\s*=>)/.test(html)) {
    problems.push("JavaScript text is visible outside a script element");
  }
  return problems;
}

function main() {
  const quiet = process.argv.includes("--quiet");
  const walkAll = process.argv.includes("--all");
  const files = (walkAll
    ? collectHtmlFiles(ROOT, [])
    : [
        ...fs.readdirSync(ROOT).filter((name) => name.endsWith(".html")).map((name) => path.join(ROOT, name)),
        ...collectHtmlFiles(path.join(ROOT, "calculators"), []),
        ...collectHtmlFiles(path.join(ROOT, "calculator"), []),
        // The Hindi catalogue is hand-authored and not part of the English tree,
        // so it needs the same structural audit.
        ...collectHtmlFiles(path.join(ROOT, "hi"), []),
      ]
  ).sort();
  const failures = [];

  for (const file of files) {
    const problems = auditFile(file);
    if (problems.length) {
      failures.push({ file: path.relative(ROOT, file), problems });
    }
  }

  if (!quiet) {
    for (const failure of failures) {
      console.log(`FAIL ${failure.file}`);
      for (const problem of failure.problems) console.log(`     - ${problem}`);
    }
  }

  console.log(
    `HTML structure audit: ${files.length} pages checked, ${failures.length} with problems.`
  );
  process.exit(failures.length ? 1 : 0);
}

main();
