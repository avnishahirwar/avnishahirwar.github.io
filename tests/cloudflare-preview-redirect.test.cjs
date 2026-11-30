const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const middlewareSource = fs.readFileSync(
  path.join(__dirname, '..', 'functions', '_middleware.js'),
  'utf8',
);
const headersSource = fs.readFileSync(path.join(__dirname, '..', '_headers'), 'utf8');
const middlewareModule = import(
  `data:text/javascript;base64,${Buffer.from(middlewareSource).toString('base64')}`,
);

async function invokeMiddleware(requestUrl) {
  const { onRequest } = await middlewareModule;
  let nextCalls = 0;
  const nextResponse = new Response('served by Pages', { status: 200 });
  const response = await onRequest({
    request: new Request(requestUrl),
    next: async () => {
      nextCalls += 1;
      return nextResponse;
    },
  });
  return { response, nextCalls };
}

test('redirects an unqualified Cloudflare preview hostname to production and preserves path/query', async () => {
  const { response, nextCalls } = await invokeMiddleware(
    'https://feature-branch.friendly-calculator.pages.dev/hi/calculator?amount=42&unit=kg',
  );

  assert.equal(response.status, 301);
  assert.equal(
    response.headers.get('location'),
    'https://friendlycalculator.in/hi/calculator?amount=42&unit=kg',
  );
  assert.equal(nextCalls, 0);
});

test('serves a branch preview when the explicit QA flag is present', async () => {
  const { response, nextCalls } = await invokeMiddleware(
    'https://feature-branch.friendly-calculator.pages.dev/international/uk-mortgage-calculator.html?fc-preview=1',
  );

  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'served by Pages');
  assert.equal(nextCalls, 1);
});


test('serves public static assets from a Cloudflare preview without requiring a document query flag', async () => {
  for (const path of ['/assets/site-shell.css', '/assets/site-shell.js', '/manifest.webmanifest']) {
    const { response, nextCalls } = await invokeMiddleware('https://feature-branch.friendly-calculator.pages.dev' + path);
    assert.equal(response.status, 200, path + ' is served by the preview deployment');
    assert.equal(nextCalls, 1, path + ' does not fall through to production');
  }
});

test('does not expose the preview service worker unless QA explicitly opts in', async () => {
  const blocked = await invokeMiddleware('https://feature-branch.friendly-calculator.pages.dev/sw.js');
  assert.equal(blocked.response.status, 301);
  assert.equal(blocked.response.headers.get('location'), 'https://friendlycalculator.in/sw.js');
  assert.equal(blocked.nextCalls, 0);

  const optedIn = await invokeMiddleware('https://feature-branch.friendly-calculator.pages.dev/sw.js?fc-preview=1');
  assert.equal(optedIn.response.status, 200);
  assert.equal(optedIn.nextCalls, 1);
});

test('keeps unqualified HTML documents redirected while allowing preview assets', async () => {
  const { response, nextCalls } = await invokeMiddleware(
    'https://feature-branch.friendly-calculator.pages.dev/calculators/loan-emi-calculator.html',
  );
  assert.equal(response.status, 301);
  assert.equal(response.headers.get('location'), 'https://friendlycalculator.in/calculators/loan-emi-calculator.html');
  assert.equal(nextCalls, 0);
});

test('redirects the Cloudflare Pages project root hostname by default', async () => {
  const { response, nextCalls } = await invokeMiddleware(
    'https://friendly-calculator.pages.dev/?campaign=preview',
  );

  assert.equal(response.status, 301);
  assert.equal(response.headers.get('location'), 'https://friendlycalculator.in/?campaign=preview');
  assert.equal(nextCalls, 0);
});

test('serves the Pages project root hostname when the explicit QA flag is present', async () => {
  const { response, nextCalls } = await invokeMiddleware(
    'https://friendly-calculator.pages.dev/?fc-preview=1',
  );

  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'served by Pages');
  assert.equal(nextCalls, 1);
});

test('keeps both project-root and branch preview hostnames non-indexable', () => {
  assert.match(
    headersSource,
    /https:\/\/friendly-calculator\.pages\.dev\/\*[\s\S]*?X-Robots-Tag: noindex/,
  );
  assert.match(
    headersSource,
    /https:\/\/:version\.friendly-calculator\.pages\.dev\/\*[\s\S]*?X-Robots-Tag: noindex/,
  );
});

test('Lighthouse and shared-shell preview QA opt in to the actual Cloudflare branch preview', () => {
  const lighthouse = fs.readFileSync(path.join(__dirname, '..', '.github/workflows/lighthouse.yml'), 'utf8');
  const runtime = fs.readFileSync(path.join(__dirname, '..', 'scripts/check-site-shell-runtime.cjs'), 'utf8');
  assert.ok(lighthouse.includes('candidate/?fc-preview=1'));
  assert.ok(lighthouse.includes('candidate/calculators/income-tax-calculator.html?fc-preview=1'));
  assert.ok(lighthouse.includes('income-tax-calculator.html?fc-preview=1'));
  assert.ok(lighthouse.includes('preview_query="?fc-preview=1"'));
  assert.ok(lighthouse.indexOf('preview_query="?fc-preview=1"') < lighthouse.indexOf("while IFS='|' read -r name url; do"), 'The preview flag must be computed before the Lighthouse URL list is read.');
  assert.ok(runtime.includes("url.searchParams.set('fc-preview', '1')"));
  assert.ok(lighthouse.includes('functions/_middleware.js'), 'Changes to preview middleware must rerun Lighthouse against preview assets.');
  assert.ok(lighthouse.includes('tests/cloudflare-preview-redirect.test.cjs'), 'Preview routing regression changes must rerun Lighthouse QA.');
});

test('leaves canonical and www production hosts to the normal Pages pipeline', async (t) => {
  for (const host of ['friendlycalculator.in', 'www.friendlycalculator.in']) {
    await t.test(host, async () => {
      const { response, nextCalls } = await invokeMiddleware(`https://${host}/calculator`);
      assert.equal(response.status, 200);
      assert.equal(await response.text(), 'served by Pages');
      assert.equal(nextCalls, 1);
    });
  }
});

test('does not redirect lookalike domains outside the exact pages.dev suffix', async () => {
  const { response, nextCalls } = await invokeMiddleware(
    'https://friendly-calculator.pages.dev.attacker.example/path',
  );

  assert.equal(response.status, 200);
  assert.equal(nextCalls, 1);
});
