#!/usr/bin/env python3
# prints nodes of a page not covered by hi-common.json
import json,sys,subprocess,os,re
C=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'hi-common.json'),encoding='utf8'))
for f in sys.argv[1:]:
    print('#####',f)
    h=open(f,encoding='utf8').read()
    print('TITLE:',re.search(r'<title>([^<]*)',h).group(1)); print('DESC:',re.search(r'name="description" content="([^"]*)',h).group(1))
    for n in json.loads(subprocess.check_output(['python3','scripts/hi-extract.py',f])):
        t=n['t']
        if t in C or t.startswith('Review checklist for') or t in('Home','Calculate'): continue
        print(n['i'],'|',t)
