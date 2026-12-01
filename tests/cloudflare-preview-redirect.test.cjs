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

async function invokeMiddleware(requestUrl, nextResponse = new Response('served by Pages', { status: 200 })) {
  const { onRequest } = await middlewareModule;
  let nextCalls = 0;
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

test('strips legacy GA4 scripts from every Cloudflare QA preview HTML response', async () => {
  const html = [
    '<!doctype html><html><head>',
    '<script async src="https://www.googletagmanager.com/gtag/js?id=G-QVWQSEDRGL"></script>',
    '<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","G-QVWQSEDRGL");</script>',
    '</head><body><main>Preview content stays available.</main></body></html>'
  ].join('');
  const nextResponse = new Response(html, {
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8', 'content-length': String(html.length) }
  });
  const { response, nextCalls } = await invokeMiddleware(
    'https://feature-branch.friendly-calculator.pages.dev/calculators/mortgage-calculator.html?fc-preview=1',
    nextResponse
  );
  const body = await response.text();
  assert.equal(response.status, 200);
  assert.equal(nextCalls, 1);
  assert.match(body, /Preview content stays available/);
  assert.ok(!body.includes('googletagmanager.com/gtag/js'));
  assert.ok(!body.includes('gtag("config"') && !body.includes("gtag('config'"));
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('content-length'), null);
});

test('does not strip GA4 scripts from canonical production HTML', async () => {
  const html = '<script async src="https://www.googletagmanager.com/gtag/js?id=G-QVWQSEDRGL"></script>';
  const nextResponse = new Response(html, {
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8' }
  });
  const { response } = await invokeMiddleware('https://friendlycalculator.in/calculators/mortgage-calculator.html', nextResponse);
  assert.equal(await response.text(), html);
});


test('preserves preview HTML pages that do not contain legacy GA4 snippets', async () => {
  const html = '<!doctype html><html><body><main>Non-analytics preview page remains intact.</main></body></html>';
  const nextResponse = new Response(html, {
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8' }
  });
  const { response } = await invokeMiddleware(
    'https://feature-branch.friendly-calculator.pages.dev/about.html?fc-preview=1',
    nextResponse
  );
  assert.equal(response.status, 200);
  assert.equal(await response.text(), html);
});
