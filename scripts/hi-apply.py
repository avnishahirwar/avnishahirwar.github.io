#!/usr/bin/env python3
# Applies Hindi translations: python3 hi-apply.py translations.json
# translations.json: {"hi/x.html": {"title":"..","desc":"..","nodes":{"6":"हिंदी"}}}  (node index from hi-extract.py)
import re,sys,json,html
COMMON={'Home':'होम','Calculate':'गणना करें','Enter your values':'अपने मान दर्ज करें','Formula and methodology':'सूत्र और विधि','Important assumptions':'महत्वपूर्ण मान्यताएँ','Frequently asked questions':'अक्सर पूछे जाने वाले प्रश्न','Calculation methodology':'गणना की विधि','Disclaimer':'अस्वीकरण','FRIENDLY CALCULATOR · FREE ONLINE TOOL':'फ्रेंडली कैलकुलेटर · निःशुल्क ऑनलाइन टूल','Are the results official?':'क्या ये परिणाम आधिकारिक हैं?','Does this calculator save my entries?':'क्या यह कैलकुलेटर मेरी दर्ज की गई जानकारी सहेजता है?','No server submission is built into this calculator. Avoid entering sensitive personal information.':'इस कैलकुलेटर में सर्वर पर कुछ भेजने की व्यवस्था नहीं है। फिर भी संवेदनशील व्यक्तिगत जानकारी दर्ज न करें।','Calculations are performed in your browser. This tool does not access government databases, utility accounts or university records. Outputs are preliminary estimates, not official certificates, assessments, legal records, subsidy approvals or guaranteed savings.':'सभी गणनाएँ आपके ब्राउज़र में होती हैं। यह टूल सरकारी डेटाबेस, बिजली/उपयोगिता खातों या विश्वविद्यालय के रिकॉर्ड तक नहीं पहुँचता। परिणाम केवल प्रारंभिक अनुमान हैं; ये आधिकारिक प्रमाणपत्र, मूल्यांकन, कानूनी अभिलेख, सब्सिडी की स्वीकृति या बचत की गारंटी नहीं हैं।','No. Verify details with the relevant municipal body, registration department, RGPV or government portal before relying on a result.':'नहीं। परिणाम पर भरोसा करने से पहले संबंधित नगर निकाय, पंजीयन विभाग, RGPV या सरकारी पोर्टल से जानकारी की पुष्टि करें।','India calculators':'भारत के कैलकुलेटर','Explore India calculators':'भारत के अन्य कैलकुलेटर देखें'}
import os
CJ=os.path.join(os.path.dirname(os.path.abspath(__file__)),'hi-common.json')
COMMON.update({k:v for k,v in json.load(open(CJ,encoding='utf8')).items() if v})
tr=json.load(open(sys.argv[1],encoding='utf8'))
for p,t in tr.items():
    h=open(p,encoding='utf8').read()
    m=re.search(r'<main[\s\S]*?</main>',h) or re.search(r'<body[\s\S]*?</body>',h); body=m.group(0); i=0; out=[]; last=0; nodes={int(k):v for k,v in t.get('nodes',{}).items()}
    eng={}
    def rep(mm):
        global i
        if mm.group(1): return mm.group(0)
        s=mm.group(2); idx=i; i+=1
        st=html.unescape(s.strip())
        if idx not in nodes and st.startswith('Review checklist for ') and t.get('name'):
            nodes[idx]='समीक्षा चेकलिस्ट: '+t['name']
        if idx in nodes or (s.strip() and html.unescape(s.strip()) in COMMON):
            v=nodes.get(idx) or COMMON[html.unescape(s.strip())]
            eng[html.unescape(s.strip())]=v
            lead=s[:len(s)-len(s.lstrip())]; trail=s[len(s.rstrip()):]
            return '>'+lead+html.escape(v,quote=False)+trail+'<'
        return mm.group(0)
    # count every text node identically to hi-extract (including whitespace-only)
    i=0
    nb=re.sub(r'(<script[\s\S]*?</script>|<style[\s\S]*?</style>)|>([^<>]+)<',rep,body)
    # attribute labels equal to translated English
    for e,v in eng.items():
        nb=nb.replace('aria-label="%s"'%html.escape(e,quote=True),'aria-label="%s"'%html.escape(v,quote=True)).replace('aria-label="%s"'%e,'aria-label="%s"'%html.escape(v,quote=True))
    h=h.replace(body,nb)
    if t.get('title'):
        h=re.sub(r'<title>[^<]*</title>','<title>%s</title>'%html.escape(t['title'],quote=False),h,1)
        h=re.sub(r'(property="og:title" content=")[^"]*','\\g<1>'+html.escape(t['title']),h)
        h=re.sub(r'(name="twitter:title" content=")[^"]*','\\g<1>'+html.escape(t['title']),h)
    if t.get('desc'):
        for pat in (r'(name="description" content=")[^"]*',r'(property="og:description" content=")[^"]*',r'(name="twitter:description" content=")[^"]*'):
            h=re.sub(pat,'\\g<1>'+html.escape(t['desc']),h)
    if t.get('name') or t.get('desc'):
        first=[True]
        def ld(mm):
            j=mm.group(0)
            if '"headline"' in j:
                if t.get('name'): j=re.sub(r'("headline":")[^"]*',lambda m:m.group(1)+t['name'],j,count=1)
                if t.get('desc'): j=re.sub(r'("description":")[^"]*',lambda m:m.group(1)+t['desc'],j,count=1)
            elif first[0]:
                if t.get('name'): j=re.sub(r'("name":")[^"]*',lambda m:m.group(1)+t['name'],j,count=1)
                if t.get('desc'): j=re.sub(r'("description":")[^"]*',lambda m:m.group(1)+t['desc'],j,count=1)
            first[0]=False
            for e,v in sorted(eng.items(),key=lambda kv:-len(kv[0])):
                if len(e)>3 and not e.startswith('/'): j=j.replace(json.dumps(e,ensure_ascii=False)[1:-1],json.dumps(v,ensure_ascii=False)[1:-1])
            j=j.replace('"name":"Home"','"name":"होम"').replace('"name":"Blog"','"name":"ब्लॉग"')
            return j.replace('"inLanguage":"en"','"inLanguage":"hi"')
        h=re.sub(r'<script type="application/ld\+json">[\s\S]*?</script>',ld,h)
    open(p,'w',encoding='utf8').write(h)
    print('ok',p)
