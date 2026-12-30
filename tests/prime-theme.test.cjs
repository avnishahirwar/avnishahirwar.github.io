const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const shell = fs.readFileSync(path.join(root, 'assets/site-shell.js'), 'utf8');
const theme = fs.readFileSync(path.join(root, 'assets/prime-theme.css'), 'utf8');
const directoryBuilder = fs.readFileSync(path.join(root, 'scripts/build-site-directory.cjs'), 'utf8');
const directory = fs.readFileSync(path.join(root, 'calculator/site-directory.html'), 'utf8');

test('deployment injects Prime theme after generated pages and sitemap processing, before artifact upload', () => {
  const injector = path.join(root, 'scripts/inject-contrast-stylesheet.py');
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/deploy-pages.yml'), 'utf8');
  const pruneAt = workflow.indexOf('Prune noindex URLs from sitemap');
  const injectAt = workflow.indexOf('Inject Prime theme and universal contrast stylesheets');
  const uploadAt = workflow.indexOf('Upload artifact');
  assert.ok(pruneAt >= 0 && injectAt > pruneAt && uploadAt > injectAt,
    'Prime theme injection must run after sitemap pruning and before artifact upload');
  for (const generatedStep of [
    'Publish full locale calculator pages',
    'Publish locale calculator redirect pages',
    'Build reciprocal hreflang clusters for language editions',
    'Build reciprocal hreflang cluster for locale homepages',
    'Build reciprocal hreflang clusters for localized content pages',
    'Enforce consent-gated ad eligibility on the staged site'
  ]) {
    assert.ok(workflow.indexOf(generatedStep) >= 0 && workflow.indexOf(generatedStep) < injectAt,
      generatedStep + ' must complete before Prime theme injection');
  }
  assert.ok(workflow.includes('scripts/inject-contrast-stylesheet.py'));

  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-prime-theme-'));
  try {
    const fixtures = [
      ['index.html', '<!doctype html><html><head><title>Home</title><link rel="stylesheet" href="/assets/page.css"></head><body></body></html>'],
      ['calculators/demo.html', '<!doctype html><html><head><title>Demo</title><link rel="stylesheet" href="/assets/contrast-fixes.css?v=old"></head><body></body></html>'],
      ['hi/index.html', '<!doctype html><html><head><title>Hindi</title><link rel="stylesheet" href="/assets/prime-theme.css?v=old"></head><body></body></html>']
    ];
    for (const [relative, content] of fixtures) {
      const target = path.join(tempRoot, relative);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, content);
    }

    const firstRun = spawnSync('python3', [injector, tempRoot], { encoding: 'utf8' });
    assert.equal(firstRun.status, 0, firstRun.stderr);
    for (const [relative] of fixtures) {
      const output = fs.readFileSync(path.join(tempRoot, relative), 'utf8');
      const prime = 'href="/assets/prime-theme.css?v=20261218-prime-v1"';
      const contrast = 'href="/assets/contrast-fixes.css?v=20261218-contrast"';
      assert.equal(output.split(prime).length - 1, 1);
      assert.equal(output.split(contrast).length - 1, 1);
      assert.ok(output.indexOf(prime) < output.indexOf(contrast));
    }

    const secondRun = spawnSync('python3', [injector, tempRoot], { encoding: 'utf8' });
    assert.equal(secondRun.status, 0, secondRun.stderr);
    assert.match(secondRun.stdout, /normalized 0/);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test('Prime soft-blue theme preserves approved dark navigation, footer and floating Assistant', () => {
  assert.match(theme, /body header\.fc-global-header\{[^}]*background:#101c2c!important/s);
  assert.match(theme, /body footer\.fc-global-footer\{[^}]*background:#0b1928!important/s);
  assert.match(theme, /#fc-ai-lazy-launch\{[^}]*position:fixed!important/s);
  assert.match(theme, /@media\(max-width:600px\)\{\s*#fc-ai-lazy-launch/);
  assert.match(theme, /html\[data-fc-theme=/);
});

test('shared mobile navigation and Prime theme use the same 900px tablet breakpoint', () => {
  const tabletBreakpoint = 'window.matchMedia("(max-width: 900px)").matches';
  const oldBreakpoint = 'window.matchMedia("(max-width: 760px)").matches';
  assert.equal(shell.split(tabletBreakpoint).length - 1, 2,
    'Menu link selection and resize handling must both use the CSS mobile-menu breakpoint.');
  assert.equal(shell.includes(oldBreakpoint), false,
    'The previous 760px JavaScript breakpoint must not conflict with the tablet menu.');
  assert.ok(theme.includes('@media (max-width: 900px)'),
    'Prime theme must keep the navigation toggle visible through the same tablet width.');
});;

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
