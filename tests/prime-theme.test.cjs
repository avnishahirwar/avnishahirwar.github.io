const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
const theme = fs.readFileSync(path.join(root, 'assets/prime-theme.css'), 'utf8');
const directoryBuilder = fs.readFileSync(path.join(root, 'scripts/build-site-directory.cjs'), 'utf8');
const directory = fs.readFileSync(path.join(root, 'calculator/site-directory.html'), 'utf8');

test('shared shell preserves the original page styling and does not force-load the Prime theme', () => {
  const shellCss = fs.readFileSync(path.join(root, 'assets/site-shell.css'), 'utf8');
  const homepage = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const hindiHomepage = fs.readFileSync(path.join(root, 'hi/index.html'), 'utf8');
  assert.doesNotMatch(shell, /data-fc-prime-theme|prime-theme\.css/);
  assert.doesNotMatch(shellCss, /@import[^;]*prime-theme\.css/);
  assert.doesNotMatch(homepage, /prime-theme\.css|data-fc-prime-theme/);
  assert.match(shellCss, /--fc-navy:#101c2c/);
  assert.match(shellCss, /--fc-shell-blue:#d8bd82/);
  assert.ok(hindiHomepage.includes('background:linear-gradient(135deg,#101c2c,#174f82)'));
  assert.match(hindiHomepage, /color:#fff;padding:48px 0/);
});

test('Prime theme keeps main hero copy readable and nested light cards intact', () => {
  assert.match(theme, /--fc-brand-navy:#101c2c/);
  assert.match(theme, /--fc-brand-gold:#d8bd82/);
  assert.ok(theme.includes('.hero > :is(h1,h2,h3,strong)'));
  assert.ok(theme.includes('.hero > p'));
  assert.ok(theme.includes(':not(.card)'));
  assert.ok(theme.includes('body :where(.hero,.page-hero,.fc-hero,.hero-section,.directory-hero) .card a{color:var(--fc-link)}'));
  assert.ok(theme.includes('body :where(h1,h2,h3,h4){color:var(--fc-text)'));
});

test('Prime theme preserves responsive and reduced-motion behavior', () => {
  assert.match(theme, /@media\(max-width:700px\)/);
  assert.match(theme, /prefers-reduced-motion:reduce/);
});

test('directory builder and published HTML include the measured LCP hero image preload', () => {
  const preload = '<link rel="preload" as="image" href="/assets/friendly-calculator-brand-illustration.svg" type="image/svg+xml" fetchpriority="high">';
  const head = directory.slice(0, directory.indexOf('</head>'));
  assert.ok(directoryBuilder.includes(preload));
  assert.ok(head.includes(preload));
  const imageTag = directory.match(/<img[^>]*friendly-calculator-brand-illustration\.svg[^>]*>/);
  assert.ok(imageTag, 'directory hero illustration should be present');
  assert.match(imageTag[0], /fetchpriority="high"/);
  assert.match(imageTag[0], /loading="eager"/);
  assert.match(imageTag[0], /decoding="async"/);
});

test('directory defers offscreen category rendering while retaining crawlable calculator links', () => {
  const style = (directoryBuilder.match(/<style>([\s\S]*?)<\/style>/) || [])[1] || '';
  assert.match(style, /\.calculator-category\{content-visibility:auto;contain-intrinsic-size:auto var\(--fc-directory-section-size,1200px\)\}/);
  assert.match(style, /--fc-directory-section-size-mobile/);
  assert.match(directoryBuilder, /style="--fc-directory-section-size:/);
  assert.match(directory, /content-visibility:auto/);
  assert.match(directory, /href="\/calculators\/basic-calculator\.html"/);
  assert.match(directory, /id="siteSearch"/);
  assert.match(directory, /data-search="/);
});



test('Lighthouse rejects hosted previews whose critical assets redirect to production', () => {
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/lighthouse.yml'), 'utf8');
  assert.ok(workflow.includes('preview_shell_css_final=') && workflow.includes('$candidate/assets/site-shell.css'));
  assert.ok(workflow.includes('preview_brand_image_final=') && workflow.includes('$candidate/assets/friendly-calculator-brand-illustration.svg'));
  assert.match(workflow, /Hosted preview stylesheet redirected away from its branch host/);
  assert.match(workflow, /Hosted preview LCP image redirected away from its branch host/);
});

test('Lighthouse uses the explicit QA query when testing hosted preview deployments', () => {
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/lighthouse.yml'), 'utf8');
  assert.match(workflow, /candidate\/\?fc-preview=1/);
  assert.match(workflow, /candidate\/calculators\/income-tax-calculator\.html\?fc-preview=1/);
  assert.match(workflow, /preview_query='\?fc-preview=1'/);
  assert.match(workflow, /url="\$\{BASE_URL\}\$\{path\}\$\{preview_query\}"/);
});


test('Lighthouse probes critical hosted-preview assets at their actual unqueried paths', () => {
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/lighthouse.yml'), 'utf8');
  assert.match(workflow, /preview_shell_css_final=.*assets\/site-shell\.css"/);
  assert.match(workflow, /preview_brand_image_final=.*friendly-calculator-brand-illustration\.svg"/);
  assert.match(workflow, /Hosted preview stylesheet redirected away from its branch host/);
  assert.match(workflow, /Hosted preview LCP image redirected away from its branch host/);
});

test('local Lighthouse preview mirrors production text compression for fair LCP measurements', () => {
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/lighthouse.yml'), 'utf8');
  assert.ok(workflow.includes('import gzip'));
  assert.ok(workflow.includes('gzip.compress(payload, compresslevel=6, mtime=0)'));
  assert.ok(workflow.includes('self.send_header("Content-Encoding", "gzip")'));
  assert.ok(workflow.includes('self.send_header("Vary", "Accept-Encoding")'));
});

test('Lighthouse rejects critical preview assets when their HTTP requests fail', () => {
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/lighthouse.yml'), 'utf8');
  assert.ok(workflow.includes("2>/dev/null)\" || preview_shell_css_final=''"));
  assert.ok(workflow.includes("2>/dev/null)\" || preview_brand_image_final=''"));
});


test('local Lighthouse preview removes production GA4 snippets before serving HTML', () => {
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/lighthouse.yml'), 'utf8');
  assert.match(workflow, /if target\.suffix\.lower\(\) == "\.html":/);
  assert.match(workflow, /googletagmanager\.com\/gtag\/js\?id=G-QVWQSEDRGL/);
  assert.match(workflow, /gtag\(.*config.*G-QVWQSEDRGL/);
});
