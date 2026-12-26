const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

test('Verified Partner lookup has no invented or pre-approved partners', () => {
  const registry = JSON.parse(fs.readFileSync(path.join(root, 'assets/verified-partners.json'), 'utf8'));
  const page = fs.readFileSync(path.join(root, 'partners/verify/index.html'), 'utf8');
  const adminGuide = fs.readFileSync(path.join(root, 'docs/partner-verification.md'), 'utf8');
  assert.equal(registry.version, 1);
  assert.deepEqual(registry.partners, []);
  assert.match(page, /name="robots" content="noindex,follow"/);
  assert.match(page, /assets\/verified-partners\.json/);
  assert.match(page, /item\.status==='active'/);
  assert.match(page, /No active verification record was found/);
  assert.match(page, /result\.hidden=true/);
  assert.match(page, /if\(result\.hidden\|\|!code\.value\)return/);
  assert.match(page, /official public registry/);
  assert.match(page, /history\.replaceState/);
  assert.match(page, /does not technically restrict where an image can be displayed/i);
  assert.match(adminGuide, /manual review and written approval/i);
  assert.match(adminGuide, /registry is intentionally empty/i);
  assert.match(adminGuide, /status.*active/i);
});

test('Verified Partner badge code is released only for an active, complete registry record', () => {
  const page = fs.readFileSync(path.join(root, 'partners/verify/index.html'), 'utf8');
  assert.match(page, /const record=partners\.find\(item=>item&&item\.id===id&&item\.status==='active'\)/);
  assert.match(page, /if\(!name\|\|!domain\|\|!approved\|\|!/);
  assert.match(page, /partners\/verify\/\?id=/);
  assert.match(page, /verified-partner-badge\.svg/);
  assert.match(page, /Approved website:/);
  assert.match(page, /Approval scope:/);
  assert.match(page, /Approved on:/);
  assert.match(page, /target="_blank" rel="noopener noreferrer"/);
});

test('public attribution page links to the official verification lookup', () => {
  const page = fs.readFileSync(path.join(root, 'partners/badges/index.html'), 'utf8');
  assert.match(page, /\/partners\/verify\//);
  assert.doesNotMatch(page, /no self-service verified-code generator/i);
});
