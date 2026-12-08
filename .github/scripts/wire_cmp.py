import glob
import os
import re

TAG = '<script src="/assets/fc-cmp.js?v=20261208-cmp-v1" defer></script>'
updated = 0

for path in glob.glob('**/*.html', recursive=True):
    if '.bolt' in path:
        continue
    with open(path, encoding='utf-8', errors='replace') as f:
        s = f.read()
    orig = s
    if 'fc-cmp.js' not in s and '</head>' in s.lower():
        s = re.sub(r'</head>', '  ' + TAG + '\n</head>', s, count=1, flags=re.I)
    s = s.replace('avnishahirwar420@gmail.com', 'avnishahirwar415@gmail.com')
    if s != orig:
        with open(path, 'w', encoding='utf-8') as f:
            f.write(s)
        updated += 1

print('pages updated:', updated)

if os.path.exists('robots.txt'):
    with open('robots.txt', encoding='utf-8', errors='replace') as f:
        s = f.read()
    s = s.replace('User-agent: Kagibot', 'User-agent: KagiBot')
    with open('robots.txt', 'w', encoding='utf-8') as f:
        f.write(s)
    print('robots.txt processed')
