'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const mode = process.argv.includes('--write') ? 'write' : 'check';
const directories = ['tools', 'free-tools'];
const stylesheet = '<link rel="stylesheet" href="/assets/site-shell.css">';
const shellScript = '<script src="/assets/site-shell.js" defer></script>';
const changed = [];
const missing = [];

for (const directory of directories) {
  const absolute = path.join(root, directory);
  if (!fs.existsSync(absolute)) throw new Error('Missing directory: ' + directory);
  const entries = fs.readdirSync(absolute, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.toLowerCase().endsWith('.html')) continue;
    const file = path.join(absolute, entry.name);
    let html = fs.readFileSync(file, 'utf8');
    const original = html;
    if (!html.includes('/assets/site-shell.css')) {
      if (!/<\\/head>/i.test(html)) throw new Error('Cannot safely add shared CSS: ' + path.relative(root, file));
      html = html.replace(/<\\/head>/i, '  ' + stylesheet + '\\n</head>');
    }
    if (!html.includes('/assets/site-shell.js')) {
      if (!/<\\/body>/i.test(html)) throw new Error('Cannot safely add shared shell: ' + path.relative(root, file));
      html = html.replace(/<\\/body>/i, '  ' + shellScript + '\\n</body>');
    }
    if (html !== original) {
      changed.push(path.relative(root, file).split(path.sep).join('/'));
      if (mode === 'write') fs.writeFileSync(file, html);
    }
    if (!html.includes('/assets/site-shell.css') || !html.includes('/assets/site-shell.js')) {
      missing.push(path.relative(root, file));
    }
  }
}

if (missing.length) {
  console.error('Shared shell still missing from: ' + missing.join(', '));
  process.exitCode = 1;
} else if (mode === 'check' && changed.length) {
  console.error(changed.length + ' legacy pages still need the shared shell: ' + changed.join(', '));
  process.exitCode = 1;
} else {
  console.log(mode === 'write'
    ? 'Shared shell added to ' + changed.length + ' legacy tool pages.'
    : 'All legacy tool pages load the shared header/footer shell.');
}
