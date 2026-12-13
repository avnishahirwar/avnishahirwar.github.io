import glob

updated = 0
for path in glob.glob('**/*.html', recursive=True):
    if '.bolt' in path:
        continue
    with open(path, encoding='utf-8', errors='replace') as f:
        s = f.read()
    if 'data-fc-hold="untranslated-locale"' not in s:
        continue
    orig = s
    lines = s.split('\n')
    lines = [ln for ln in lines if 'noindex' not in ln.lower() or 'data-fc-hold' not in ln]
    s = '\n'.join(lines)
    s = s.replace(' data-fc-hold="untranslated-locale"', '')
    if s != orig:
        with open(path, 'w', encoding='utf-8') as f:
            f.write(s)
        updated += 1

print('pages updated:', updated)
