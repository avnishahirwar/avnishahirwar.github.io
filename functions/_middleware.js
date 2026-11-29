/**
 * Keep Cloudflare Pages project and preview URLs from being indexed as duplicate pages.
 * By default, pages.dev requests redirect to the canonical production domain.
 * QA can opt into the actual preview with ?fc-preview=1; _headers keeps preview
 * hostnames marked noindex so preview builds stay out of search results.
 */
const PREVIEW_ROOT = 'friendly-calculator.pages.dev';
const PREVIEW_SUFFIX = '.friendly-calculator.pages.dev';
const PRODUCTION_ORIGIN = 'https://friendlycalculator.in';

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const hostname = url.hostname.toLowerCase();
  const isPagesHost = hostname === PREVIEW_ROOT || hostname.endsWith(PREVIEW_SUFFIX);
  const hasPreviewOptIn = url.searchParams.get('fc-preview') === '1';

  if (!isPagesHost || hasPreviewOptIn) {
    return context.next();
  }

  const destination = new URL(`${url.pathname}${url.search}`, PRODUCTION_ORIGIN);
  return Response.redirect(destination.toString(), 301);
}
