const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');

for (const rel of ['calculator/monetization.html', 'hi/calculator/monetization.html']) {
  test(`${rel} is indexable, canonical and linked to the other language`, () => {
    const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.match(html, /<meta name="robots" content="index,follow">/i);
    assert.match(html, /rel="canonical" href="https:\/\/friendlycalculator\.in\//i);
    assert.match(html, /hreflang="en"/i);
    assert.match(html, /hreflang="hi"/i);
    assert.match(html, /No channel guarantees income|कोई भी channel आय.*guarantee नहीं/i);
  });
}

test('monetization page does not invent payment or affiliate credentials', () => {
  const html = fs.readFileSync(path.join(ROOT, 'calculator/monetization.html'), 'utf8');
  assert.doesNotMatch(html, /YOUR_(AFFILIATE|RAZORPAY|PAYMENT)|rzp_live_[A-Za-z0-9]+|tag=[A-Za-z0-9-]+/i);
  assert.match(html, /payment account, refund policy, tax information/i);
});

test('business pages link to the transparent monetization status', () => {
  for (const rel of ['calculator/business.html', 'hi/calculator/business.html']) {
    const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.match(html, /monetization\.html/);
  }
});
