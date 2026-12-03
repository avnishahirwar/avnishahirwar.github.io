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

test('legacy singular calculator and partner URLs redirect to existing canonical pages', () => {
  const redirects = fs.readFileSync(path.join(__dirname, '..', '_redirects'), 'utf8');
  const rules = [
    '/calculator/emi-calculator.html /calculators/loan-emi-calculator.html 301',
    '/calculator/partner.html /business/partnerships.html 301',
    '/partner/ /business/partnerships.html 301',
  ];
  const broadCalculatorFallback = redirects.indexOf('/calculator/ / 301');
  for (const rule of rules) {
    const position = redirects.indexOf(rule);
    assert.ok(position >= 0, 'Missing legacy route redirect: ' + rule);
    assert.ok(position < broadCalculatorFallback, 'Specific route redirect must precede broad calculator fallback');
  }
  assert.doesNotMatch(redirects, /^\/\*\s+https:\/\/friendlycalculator\.in\/:splat\s+301$/m,
    'A host-agnostic catch-all could loop on the production custom domain');
});
