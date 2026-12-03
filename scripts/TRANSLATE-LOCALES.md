# Multilingual translation draft generator

`scripts/translate-locales.mjs` can target all 49 configured non-English locales,
regardless of the catalogue status flag. It supports direct page paths or batches
of all indexable English source pages discovered from `sitemap-en.xml`.

## Default free-tier provider: Gemini API

The script is preconfigured for Google's OpenAI-compatible Gemini API endpoint
and the `gemini-3.8-flash` model. Google's current pricing page lists standard
Gemini 3.8 Flash input and output as free of charge on the Free tier, subject to
that tier's limits. Free-tier content may be used by Google to improve products.
The website source being translated is public; do not use this workflow for
private customer information or confidential data.

1. Create an API key in [Google AI Studio](https://aistudio.google.com/app/apikey).
2. In the GitHub repository, open
   [Settings → Secrets and variables → Actions](https://github.com/avnishahirwar/avnishahirwar.github.io/settings/secrets/actions).
3. Create one repository Actions secret named `GEMINI_API_KEY` and paste the key
   directly into GitHub's secret field. Never paste it into chat or commit it.
4. Open [Actions → Generate multilingual translation drafts](https://github.com/avnishahirwar/avnishahirwar.github.io/actions/workflows/translate-locale-drafts.yml)
   and run a small batch first (recommended: 1–2 source pages, all locales).

The default endpoint is
`https://generativelanguage.googleapis.com/v1beta/openai` and default model is
`gemini-3.8-flash`; no other provider secrets are required. Optional environment
overrides are `TRANSLATION_API_BASE`, `TRANSLATION_API_KEY`, and
`TRANSLATION_MODEL`. The script accepts `GEMINI_API_KEY` or the legacy
`TRANSLATION_API_KEY` name.

The free tier is quota-limited, not an unlimited bulk-translation commitment.
Keep the Google project on the Free tier with billing disabled to prevent paid
usage; when quota is reached the batch should stop and be resumed later. Do not
enable paid billing for this job.

## Run a small batch

```sh
node scripts/translate-locales.mjs --all-indexable --limit 2 --offset 0 --dry-run

GEMINI_API_KEY="$GEMINI_API_KEY" \
node scripts/translate-locales.mjs --all-indexable --limit 2 --offset 0
```

Change `--offset` to process later source-page batches. The source-page list is
built from English sitemap entries that resolve to local HTML, have a self
canonical URL and are not marked noindex. Non-English locale folders are excluded.
You can also supply one or more `--source FILE` paths instead of `--all-indexable`.

The selected source pages are translated into all 49 non-English locales by default.
Use `--locale hi,es,fr` to target a subset, and `--batch-size` / `--concurrency`
to control request size and parallel page jobs.

## What is translated

- Eligible visible HTML text nodes, including headings, paragraphs, labels,
  buttons, options and FAQ copy.
- User-facing attributes: `alt`, `title`, `placeholder`, `aria-label`,
  `aria-description`, `aria-placeholder` and `aria-valuetext`.
- SEO and social metadata: meta description, Open Graph title/description/image
  alt text, and Twitter title/description/image alt text.
- JSON-LD page names, descriptions, article headlines/body, FAQ question/answer
  text and supported text properties; Organization, Person, Brand, Product and
  WebSite names are kept unchanged. JSON-LD `inLanguage` is set to the target
  language code.
- Canonical and Open Graph URL paths point to the corresponding locale draft route.

Scripts, styles, executable strings, code samples, formulas, IDs and URLs are
preserved. Common placeholders, identifiers, numbers, units and currency tokens
are protected from translation.

## Review and publication gate

All outputs go to a separate `translation-drafts/` folder (or the selected
output directory) and are marked `noindex,nofollow` with a
`MACHINE-TRANSLATED REVIEW DRAFT: DO NOT PUBLISH` marker. Existing drafts are
never overwritten. The script never writes to public locale folders or changes
catalogue availability.

Before publishing, a competent reviewer must verify copy accuracy, formula
behavior, localized financial/tax assumptions, number/date/currency conventions,
FAQ/schema parity, translated internal navigation, accessibility, responsive
layout, canonical URLs and reciprocal hreflang. Drafts must stay noindex until
all checks pass. This is not a fully automatic publish switch.
