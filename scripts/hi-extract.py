#!/usr/bin/env python3
# Lists translatable text nodes (and title/description/og/ld-json-free) of a page as JSON: [{i,text}]
import re,sys,json,html
p=sys.argv[1]; h=open(p,encoding='utf8').read()
m=re.search(r'<main[\s\S]*?</main>',h)
body=m.group(0)
out=[];i=0
for mm in re.finditer(r'(<script[\s\S]*?</script>|<style[\s\S]*?</style>)|>([^<>]+)<',body):
    if mm.group(2) is None: continue
    t=mm.group(2)
    if re.search(r'[A-Za-z]{2}',t) and t.strip():
        out.append({'i':i,'t':html.unescape(t.strip())})
    i+=1
print(json.dumps(out,ensure_ascii=False,indent=0))
