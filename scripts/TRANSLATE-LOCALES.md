# Multilingual translation draft generator

`scripts/translate-locales.mjs` can target **all 49 non-English locales** in
`config/language-catalogue.json`, regardless of the current public-status flag.
The default is all configured non-English locales; use `--locale` to run a
smaller batch.

## Requirements

- Node.js 18+ (uses built-in `fetch`; no npm dependencies).
- Access to an OpenAI-compatible Chat Completions endpoint and a model selected
  for translation.
- Environment variables: `TRANSLATION_API_BASE`,
  `TRANSLATION_API_KEY`, and `TRANSLATION_MODEL`.

Never put API keys in this repository or in command-line arguments. Keep them
in local environment variables or an encrypted secret store. Translation
requests may incur provider charges; use a provider and budget approved by the
site owner. No provider is enabled or called by this script until all three
environment variables are present.

## Run a small batch first

```sh
node scripts/translate-locales.mjs --source index.html --dry-run

TRANSLATION_API_BASE="https://your-provider.example/v1" \
TRANSLATION_API_KEY="$TRANSLATION_API_KEY" \
TRANSLATION_MODEL="$TRANSLATION_MODEL" \
node scripts/translate-locales.mjs \
  --source index.html \
  --locale hi,es,fr,de,pt,ar,id,bn,ta \
  --output /tmp/friendly-translation-drafts
```

To target every non-English locale for a given source page, omit `--locale`.
Repeat `--source` for more pages. Use `--batch-size` and `--concurrency`
to control request size and concurrency.

## Review and publication gate

Every output is written outside public locale folders by default and is marked
with the target `lang` and text direction, `noindex,nofollow`, and the comment
`MACHINE-TRANSLATED REVIEW DRAFT: DO NOT PUBLISH`. Existing drafts are never
overwritten.

This version translates eligible HTML text nodes only. It preserves markup,
scripts, CSS, executable/code-like contents and protected placeholders, URLs,
IDs, numbers and common units. It does **not** yet translate metadata attributes
(meta descriptions, Open Graph/Twitter text, alt/aria labels), JavaScript
messages, or embedded JSON-LD. Therefore the output is a starting draft, not a
complete SEO-ready localized page.

Before publishing any page, a competent reviewer must verify the visible copy,
metadata, FAQ/schema parity, calculator labels and validation messages,
currency/number/date conventions, jurisdiction-specific assumptions, formula
behavior, canonical URL, reciprocal hreflang, accessibility and mobile layout.
A draft must remain noindex until those checks are complete. Do not mark a
locale fully supported merely because its route exists.
