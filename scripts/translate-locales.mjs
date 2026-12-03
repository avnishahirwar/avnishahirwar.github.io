#!/usr/bin/env node
/**
 * Generate review-only HTML translation drafts for any configured non-English locale.
 * This script never writes into public locale folders and never changes catalogue
 * availability or publishes machine-translated pages.
 *
 * Provider: any OpenAI-compatible Chat Completions endpoint configured via
 * TRANSLATION_API_BASE, TRANSLATION_API_KEY and TRANSLATION_MODEL.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CATALOGUE = path.join(ROOT, 'config/language-catalogue.json');
const DRAFTS = path.join(ROOT, 'translation-drafts');
const SKIP_TAGS = new Set(['script', 'style', 'noscript', 'template', 'code', 'pre', 'kbd', 'samp', 'textarea', 'svg', 'math']);
const TOKEN_RE = /\{\{[^{}]+\}\}|\$\{[^{}]+\}|\{[A-Za-z_][\w.-]*\}|\bhttps?:\/\/[^\s<>]+|\b[A-Z][A-Z0-9_]{1,}\b|\b\d+(?:[.,]\d+)*(?:%|\b)/g;
const HTML_TOKEN_RE = /<!--[\s\S]*?-->|<![^>]*>|<\?[\s\S]*?\?>|<\/?[A-Za-z][^>]*>/g;

export async function loadTranslationLocales(cataloguePath = CATALOGUE) {
  const catalogue = JSON.parse(await fs.readFile(cataloguePath, 'utf8'));
  if (!Array.isArray(catalogue.locales) || catalogue.total !== catalogue.locales.length) {
    throw new Error('Language catalogue is malformed or its total does not match its locale list.');
  }
  return catalogue.locales.filter(x => x.code !== catalogue.defaultLocale);
}

export function protectedText(text) {
  const kept = [];
  const input = text.replace(TOKEN_RE, value => {
    const key = `ZXQKEEP${kept.length}QXZ`;
    kept.push([key, value]);
    return key;
  });
  return { input, kept };
}

export function restoreProtectedText(text, kept) {
  let result = text;
  for (const [key, value] of kept) {
    const count = result.split(key).length - 1;
    if (count !== 1) throw new Error(`Translation did not preserve protected token ${key} exactly once.`);
    result = result.replace(key, value);
  }
  if (/ZXQKEEP\d+QXZ/.test(result)) throw new Error('Translation returned an unknown protected token.');
  return result;
}

/** Split at markup boundaries and replace only eligible text nodes. */
export function tokenizeHtml(html) {
  const pieces = [];
  let cursor = 0;
  let skip = [];
  for (const match of html.matchAll(HTML_TOKEN_RE)) {
    if (match.index > cursor) {
      const raw = html.slice(cursor, match.index);
      const eligible = skip.length === 0 && raw.trim().length > 0 && !/^\s*$/.test(raw);
      pieces.push({ type: eligible ? 'text' : 'raw', value: raw });
    }
    const rawTag = match[0];
    pieces.push({ type: 'raw', value: rawTag });
    const parsed = rawTag.match(/^<\s*(\/?)\s*([\w:-]+)/);
    if (parsed) {
      const closing = parsed[1] === '/';
      const tag = parsed[2].toLowerCase();
      if (closing) {
        const index = skip.lastIndexOf(tag);
        if (index >= 0) skip = skip.slice(0, index);
      } else if (SKIP_TAGS.has(tag) && !/\/\s*>$/.test(rawTag)) {
        skip.push(tag);
      }
    }
    cursor = match.index + rawTag.length;
  }
  if (cursor < html.length) {
    const raw = html.slice(cursor);
    pieces.push({ type: skip.length === 0 && raw.trim() ? 'text' : 'raw', value: raw });
  }
  return pieces;
}

function htmlUnescape(value) {
  return value.replace(/&(#(?:x[\da-f]+|\d+)|amp|lt|gt|quot|apos|nbsp);/gi, entity => {
    const name = entity.slice(1, -1).toLowerCase();
    if (name === 'amp') return '&';
    if (name === 'lt') return '<';
    if (name === 'gt') return '>';
    if (name === 'quot') return '"';
    if (name === 'apos') return "'";
    if (name === 'nbsp') return '\u00a0';
    if (name.startsWith('#x')) return String.fromCodePoint(parseInt(name.slice(2), 16));
    if (name.startsWith('#')) return String.fromCodePoint(parseInt(name.slice(1), 10));
    return entity;
  });
}

function htmlEscape(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function attributeEscape(value, quote) {
  const escaped = htmlEscape(value);
  return quote === "'" ? escaped.replaceAll("'", '&#39;') : escaped.replaceAll('"', '&quot;');
}

function collectAttributeSlots(pieces) {
  const slots = [];
  const general = new Set(['alt', 'title', 'placeholder', 'aria-label', 'aria-description', 'aria-placeholder', 'aria-valuetext']);
  const metaNames = new Set(['description', 'og:title', 'og:description', 'og:image:alt', 'twitter:title', 'twitter:description', 'twitter:image:alt']);
  const attrPattern = /([A-Za-z_:][\w:.-]*)\s*=\s*(["'])([\s\S]*?)\2/g;

  for (let pieceIndex = 0; pieceIndex < pieces.length; pieceIndex++) {
    const piece = pieces[pieceIndex];
    if (piece.type !== 'raw' || !/^<\s*[A-Za-z]/.test(piece.value) || /^<\s*\//.test(piece.value)) continue;
    const tagName = (piece.value.match(/^<\s*([A-Za-z][\w:-]*)/) || [])[1]?.toLowerCase();
    if (!tagName) continue;

    const attrs = new Map();
    for (const match of piece.value.matchAll(attrPattern)) attrs.set(match[1].toLowerCase(), match[3]);
    const metaKey = tagName === 'meta' ? (attrs.get('name') || attrs.get('property') || '').toLowerCase() : '';
    const inputType = (attrs.get('type') || '').toLowerCase();

    for (const match of piece.value.matchAll(attrPattern)) {
      const name = match[1].toLowerCase();
      const isGeneral = general.has(name);
      const isMetaContent = tagName === 'meta' && name === 'content' && metaNames.has(metaKey);
      const isButtonValue = name === 'value' && tagName === 'input' && ['button', 'submit', 'reset'].includes(inputType);
      if (!isGeneral && !isMetaContent && !isButtonValue) continue;

      const rawValue = match[3];
      if (!htmlUnescape(rawValue).trim()) continue;
      const quote = match[2];
      const valueStart = match.index + match[0].indexOf(quote) + 1;
      slots.push({
        kind: 'attribute',
        pieceIndex,
        valueStart,
        valueLength: rawValue.length,
        quote,
        value: htmlUnescape(rawValue)
      });
    }
  }
  return slots;
}

function collectJsonLdSlots(pieces, locale) {
  const slots = [];
  const translatableKeys = new Set([
    'name', 'description', 'headline', 'alternativeHeadline', 'articleBody',
    'abstract', 'text', 'disambiguatingDescription', 'slogan', 'educationalUse'
  ]);
  const nonTranslatableTypes = new Set(['Organization', 'Person', 'Brand', 'WebSite', 'Product', 'PostalAddress']);

  for (let i = 0; i < pieces.length - 2; i++) {
    const open = pieces[i];
    if (open.type !== 'raw' || !/^<script\b/i.test(open.value) ||
        !/type\s*=\s*["']application\/ld\+json["']/i.test(open.value)) continue;
    const content = pieces[i + 1];
    const close = pieces[i + 2];
    if (!content || content.type !== 'raw' || !close || !/^<\/script\s*>/i.test(close.value)) continue;

    let data;
    try { data = JSON.parse(content.value.trim()); } catch { continue; }

    const walk = (node, inheritedType = '') => {
      if (Array.isArray(node)) {
        for (const item of node) walk(item, inheritedType);
        return;
      }
      if (!node || typeof node !== 'object') return;
      const ownType = Array.isArray(node['@type']) ? node['@type'][0] : (node['@type'] || inheritedType);
      const blocked = nonTranslatableTypes.has(ownType);
      for (const [key, value] of Object.entries(node)) {
        if (key === 'inLanguage' && typeof value === 'string') {
          node[key] = locale.code;
        } else if (typeof value === 'string' && translatableKeys.has(key) && !blocked) {
          slots.push({ value, apply(translated) { node[key] = translated; } });
        } else if (value && typeof value === 'object') {
          walk(value, ownType);
        }
      }
    };
    walk(data);
    slots.push({ skipTranslation: true, apply() { pieces[i + 1].value = JSON.stringify(data, null, 2); } });
  }
  return slots;
}

function localizeCanonicalUrls(html, locale) {
  const updateTag = (tag, attribute) => tag.replace(
    new RegExp(`(${attribute}\\s*=\\s*)(["'])(.*?)\\2`, 'i'),
    (whole, prefix, quote, value) => {
      try {
        const url = new URL(value);
        if (url.origin !== 'https://friendlycalculator.in' || url.pathname.startsWith('/' + locale.code + '/')) return whole;
        return prefix + quote + new URL('/' + locale.code + url.pathname, url.origin).href + quote;
      } catch { return whole; }
    }
  );
  return html
    .replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi, tag => updateTag(tag, 'href'))
    .replace(/<meta\b[^>]*property=["']og:url["'][^>]*>/gi, tag => updateTag(tag, 'content'));
}

function safeDraftShell(html, locale) {
  if (!/<html\b[^>]*>/i.test(html) || !/<head\b[^>]*>/i.test(html)) {
    throw new Error('Source must contain both <html> and <head> elements so the draft can be marked noindex.');
  }
  let result = html.replace(/<html\b([^>]*)>/i, (whole, attrs) => {
    let next = attrs.replace(/\s+lang\s*=\s*(["'])[^"']*\1/i, '').replace(/\s+dir\s*=\s*(["'])[^"']*\1/i, '');
    next += ` lang="${locale.code}" dir="${locale.direction}"`;
    return `<html${next}>`;
  });
  result = localizeCanonicalUrls(result, locale);
  result = result.replace(/<meta\b(?=[^>]*\bname=["'](?:robots|googlebot)["'])[^>]*>/gi, '');
  result = result.replace(/<head\b[^>]*>/i, '$&\n<meta name="robots" content="noindex,nofollow">\n<!-- MACHINE-TRANSLATED REVIEW DRAFT: DO NOT PUBLISH -->');
  return result;
}

export async function buildDraft(html, locale, translateStrings) {
  const pieces = tokenizeHtml(html);
  const slots = [];

  for (const piece of pieces) {
    if (piece.type === 'text' && htmlUnescape(piece.value).trim()) {
      slots.push({ value: htmlUnescape(piece.value), apply(translated) { piece.value = htmlEscape(translated); } });
    }
  }
  slots.push(...collectAttributeSlots(pieces));
  slots.push(...collectJsonLdSlots(pieces, locale));

  const translatable = slots.filter(slot => !slot.skipTranslation);
  const sources = translatable.map(slot => slot.value);
  const translated = await translateStrings(sources);
  if (!Array.isArray(translated) || translated.length !== sources.length ||
      translated.some(x => typeof x !== 'string' || !x.trim())) {
    throw new Error(`Expected ${sources.length} non-empty translated strings.`);
  }
  const attributeEdits = new Map();
  translatable.forEach((slot, index) => {
    if (slot.kind === 'attribute') {
      if (!attributeEdits.has(slot.pieceIndex)) attributeEdits.set(slot.pieceIndex, []);
      attributeEdits.get(slot.pieceIndex).push({ ...slot, translated: translated[index] });
    } else {
      slot.apply(translated[index]);
    }
  });
  for (const [pieceIndex, edits] of attributeEdits) {
    edits.sort((a, b) => b.valueStart - a.valueStart);
    for (const edit of edits) {
      const piece = pieces[pieceIndex];
      piece.value = piece.value.slice(0, edit.valueStart) +
        attributeEscape(edit.translated, edit.quote) +
        piece.value.slice(edit.valueStart + edit.valueLength);
    }
  }
  slots.filter(slot => slot.skipTranslation).forEach(slot => slot.apply());
  return safeDraftShell(pieces.map(piece => piece.value).join(''), locale);
}

export async function loadIndexableSources(options = {}) {
  const root = path.resolve(options.root || ROOT);
  const sitemapPath = options.sitemapPath || path.join(root, 'sitemap-en.xml');
  const xml = await fs.readFile(sitemapPath, 'utf8');
  const catalogue = JSON.parse(await fs.readFile(path.join(root, 'config/language-catalogue.json'), 'utf8'));
  const localeCodes = new Set(catalogue.locales.map(locale => locale.code).filter(code => code !== 'en' && code !== 'uk'));
  const urls = [...xml.matchAll(/<loc>\s*([\s\S]*?)\s*<\/loc>/gi)].map(match => htmlUnescape(match[1].trim()));
  const found = new Set();
  const pages = [];

  for (const rawUrl of urls) {
    let url;
    try { url = new URL(rawUrl); } catch { continue; }
    if (url.origin !== 'https://friendlycalculator.in') continue;
    const pathname = decodeURIComponent(url.pathname);
    const firstSegment = pathname.split('/').filter(Boolean)[0] || '';
    if (localeCodes.has(firstSegment)) continue;
    if (!pathname.endsWith('/') && !pathname.toLowerCase().endsWith('.html')) continue;

    let relative = pathname.replace(/^\/+/, '');
    if (!relative || relative.endsWith('/')) relative += 'index.html';
    const absolute = path.resolve(root, relative);
    if (!absolute.startsWith(root + path.sep) || found.has(absolute)) continue;

    let html;
    try { html = await fs.readFile(absolute, 'utf8'); } catch { continue; }
    if (!/<html\b[^>]*>/i.test(html) || !/<head\b[^>]*>[\s\S]*<\/head>/i.test(html)) continue;
    const head = html.slice(0, html.toLowerCase().indexOf('</head>') + 7);
    if (/<meta\b(?=[^>]*\bname=["'](?:robots|googlebot)["'])(?=[^>]*\bcontent=["'][^"']*\bnoindex\b)[^>]*>/i.test(head)) continue;

    const canonical = head.match(/<link\b[^>]*\brel=["']canonical["'][^>]*\bhref=["']([^"']+)["'][^>]*>/i);
    if (!canonical) continue;
    try {
      const canonicalUrl = new URL(canonical[1], url.origin);
      if (canonicalUrl.origin !== url.origin) continue;
      const normalize = value => value.replace(/index\.html$/i, '').replace(/\/+$/, '') || '/';
      if (normalize(canonicalUrl.pathname) !== normalize(pathname)) continue;
    } catch { continue; }

    found.add(absolute);
    pages.push({ absolute, relative: path.relative(root, absolute), pathname });
  }

  const priority = page => {
    if (page.pathname === '/') return 0;
    if (/^\/(?:calculator|categories|finance|business|international)\//.test(page.pathname)) return 1;
    if (/^\/calculators\//.test(page.pathname)) return 2;
    if (/^\/(?:blog|news)\//.test(page.pathname)) return 3;
    return 4;
  };
  pages.sort((a, b) => priority(a) - priority(b) || a.pathname.localeCompare(b.pathname));
  return pages.map(page => page.relative);
}

function parseArgs(argv) {
  const args = { sources: [], locales: [], allIndexable: false, limit: 10, offset: 0, dryRun: false, batchSize: 24, concurrency: 2, output: DRAFTS };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const take = () => { if (!argv[i + 1]) throw new Error(`Missing value for ${arg}`); return argv[++i]; };
    if (arg === '--source') args.sources.push(take());
    else if (arg === '--all-indexable') args.allIndexable = true;
    else if (arg === '--limit') args.limit = Number(take());
    else if (arg === '--offset') args.offset = Number(take());
    else if (arg === '--locale') args.locales.push(...take().split(',').map(x => x.trim()).filter(Boolean));
    else if (arg === '--output') args.output = path.resolve(take());
    else if (arg === '--batch-size') args.batchSize = Number(take());
    else if (arg === '--concurrency') args.concurrency = Number(take());
    else if (arg === '--dry-run') args.dryRun = true;
    else if (arg === '--help' || arg === '-h') args.help = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return args;
}

function usage() {
  return `Usage:\n  node scripts/translate-locales.mjs --all-indexable --limit 10 --offset 0 [--locale hi,es]\n` +
    `  node scripts/translate-locales.mjs --source index.html [--locale ur,zh]\n\n` +
    `By default, translates selected sources to configured non-English locales, writing review-only drafts under translation-drafts/.\n` +
    `Options: --source FILE (repeatable), --all-indexable, --limit N, --offset N, --locale CODE[,CODE], --output DIR, --batch-size N, --concurrency N, --dry-run, --help\n` +
    `Provider environment: TRANSLATION_API_BASE, TRANSLATION_API_KEY, TRANSLATION_MODEL.\n` +
    `Drafts are noindex and never change public locale pages or catalogue availability.`;
}

async function translateBatch(items, locale, config) {
  const protectedItems = items.map(protectedText);
  const endpoint = `${config.base.replace(/\/+$/, '')}/chat/completions`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${config.key}` },
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: 'system', content: `Translate from English into ${locale.name} (${locale.nativeName}). Translate the supplied text strings faithfully and naturally. Return a JSON object exactly of the form {"translations":[...]} with one translated string for each input, in the same order. Keep every ZXQKEEP...QXZ token exactly once in its matching string. Do not add commentary. Do not alter numbers, units, formulas, brand names, or factual meaning. These are calculator website interface and educational text.` },
        { role: 'user', content: JSON.stringify(protectedItems.map(x => x.input)) },
      ],
      response_format: { type: 'json_object' },
    }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Translation API HTTP ${response.status}: ${JSON.stringify(body).slice(0, 500)}`);
  const content = body.choices?.[0]?.message?.content;
  if (typeof content !== 'string') throw new Error('Translation API returned no message content.');
  let decoded;
  try { decoded = JSON.parse(content); } catch { throw new Error('Translation API did not return valid JSON.'); }
  if (!Array.isArray(decoded.translations) || decoded.translations.length !== items.length) {
    throw new Error(`Translation API returned ${decoded.translations?.length ?? 'no'} strings; expected ${items.length}.`);
  }
  return decoded.translations.map((text, i) => restoreProtectedText(text, protectedItems[i].kept));
}

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const index = next++;
      if (index >= items.length) return;
      results[index] = await worker(items[index], index);
    }
  });
  await Promise.all(workers);
  return results;
}

export function getTranslationConfig(env = process.env) {
  return {
    base: (env.TRANSLATION_API_BASE || 'https://generativelanguage.googleapis.com/v1beta/openai').replace(/\\/+$/, ''),
    key: env.GEMINI_API_KEY || env.TRANSLATION_API_KEY || '',
    model: env.TRANSLATION_MODEL || 'gemini-3.8-flash',
  };
}

async function run(args) {
  if (args.help) { console.log(usage()); return; }
  if (args.allIndexable && args.sources.length) throw new Error('Use either --all-indexable or --source, not both.');
  if (!args.allIndexable && !args.sources.length) throw new Error('Provide --source FILE or --all-indexable.');
  if (!Number.isInteger(args.limit) || args.limit < 1 || args.limit > 100) throw new Error('--limit must be an integer from 1 to 100.');
  if (!Number.isInteger(args.offset) || args.offset < 0) throw new Error('--offset must be a non-negative integer.');
  if (!Number.isInteger(args.batchSize) || args.batchSize < 1 || args.batchSize > 100) throw new Error('--batch-size must be an integer from 1 to 100.');
  if (!Number.isInteger(args.concurrency) || args.concurrency < 1 || args.concurrency > 8) throw new Error('--concurrency must be an integer from 1 to 8.');

  const locales = await loadTranslationLocales();
  const selected = args.locales.length ? locales.filter(x => args.locales.includes(x.code)) : locales;
  const invalid = args.locales.filter(code => !selected.some(x => x.code === code));
  if (invalid.length) throw new Error(`These locale codes are not present as non-English locales in the catalogue: ${invalid.join(', ')}. No files changed.`);
  if (!selected.length) throw new Error('No non-English locales selected.');

  let sourcePaths = args.allIndexable
    ? await loadIndexableSources()
    : args.sources;
  if (args.allIndexable) {
    const total = sourcePaths.length;
    sourcePaths = sourcePaths.slice(args.offset, args.offset + args.limit);
    console.log(`English sitemap source pages: ${total}; selected batch: ${sourcePaths.length} (offset ${args.offset}, limit ${args.limit}).`);
    if (!sourcePaths.length) throw new Error('No source pages in this batch. Check the offset against sitemap-en.xml.');
  }

  const sources = sourcePaths.map(source => path.resolve(ROOT, source));
  for (const source of sources) {
    if (!source.startsWith(ROOT + path.sep)) throw new Error(`Source must be inside repository: ${source}`);
    const stat = await fs.stat(source);
    if (!stat.isFile() || !source.toLowerCase().endsWith('.html')) throw new Error(`Source must be an HTML file: ${source}`);
  }
  if (args.dryRun) {
    for (const source of sources) {
      const html = await fs.readFile(source, 'utf8');
      const textNodes = tokenizeHtml(html).filter(x => x.type === 'text' && htmlUnescape(x.value).trim()).length;
      console.log(`${path.relative(ROOT, source)}: ${textNodes} visible text nodes; HTML attributes and structured data are included in translation.`);
    }
    console.log(`Selected locales (${selected.length}): ${selected.map(x => x.code).join(', ')}`);
    console.log('Dry run only: no network requests or files written.');
    return;
  }

  const config = getTranslationConfig(process.env);
  if (!config.key) throw new Error('Set the GEMINI_API_KEY GitHub Actions secret (or TRANSLATION_API_KEY). No files changed.');
  const jobs = selected.flatMap(locale => sources.map(source => ({ locale, source })));
  const failures = [];
  await mapLimit(jobs, args.concurrency, async ({ locale, source }) => {
    try {
      const original = await fs.readFile(source, 'utf8');
      const draft = await buildDraft(original, locale, async values => {
        const output = [];
        for (let i = 0; i < values.length; i += args.batchSize) {
          output.push(...await translateBatch(values.slice(i, i + args.batchSize), locale, config));
        }
        return output;
      });
      const relative = path.relative(ROOT, source);
      const destination = path.join(args.output, locale.code, relative);
      await fs.mkdir(path.dirname(destination), { recursive: true });
      await fs.writeFile(destination, draft, { flag: 'wx' });
      console.log(`Draft written: ${path.relative(ROOT, destination)} (visible text, metadata attributes and JSON-LD)`);
    } catch (error) {
      failures.push(`${locale.code}/${path.relative(ROOT, source)}: ${error.message}`);
      console.error(`FAILED ${locale.code}/${path.relative(ROOT, source)}: ${error.message}`);
    }
  });
  if (failures.length) throw new Error(`${failures.length} draft(s) failed; successful drafts remain in the review-only output directory.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  run(parseArgs(process.argv.slice(2))).catch(error => { console.error(`Error: ${error.message}`); process.exitCode = 1; });
}
