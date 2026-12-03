# Alternative translation API setup

The Hindi page translator supports any OpenAI-compatible chat-completions endpoint without storing credentials in the repository.

Set these environment variables in the shell or CI secret store:

```bash
export TRANSLATION_API_BASE="https://your-provider.example/v1"
export TRANSLATION_API_KEY="<provider-key>"
export TRANSLATION_MODEL="<provider-model-id>"
```

Then run:

```bash
manus-node "/absolute/path/to/friendly-site/scripts/translate-hindi-pages-pilot.mjs" --apply
```

The translator processes only pages marked `data-locale-publication="fallback"`. It preserves HTML tags, scripts, formulas, units, numbers, URLs and protected tokens. A page is written atomically only after its complete translation succeeds; successful pages become `data-locale-publication="translated"` and switch to `index,follow`. Failed or untouched pages remain `noindex,follow`.

Do not commit `.env` files or keys. Use the provider's secret store or CI encrypted secrets. The repository does not contain a provider key.
