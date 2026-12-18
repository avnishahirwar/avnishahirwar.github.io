#!/usr/bin/env python3
"""Idempotent: turns three unverified dose pages into plain unit converters and adds a safety notice to other medicine-dose pages. --check supported."""
import re,glob,json,sys
check='--check' in sys.argv
NOTE_MARK='<!--fc-med-safety-->'
def notice(extra=''):
    return NOTE_MARK+'<section class="content" role="note" aria-label="Medical safety notice" style="border:2px solid #b42318;background:#fff5f4"><h2>Medical safety notice</h2><p><strong>This page does not tell you what dose to take or give.</strong> Doses depend on age, weight, health conditions and other medicines, and must come from the prescriber, pharmacist or the product label. '+extra+'Do not start, stop or change a medicine based on this page. For an overdose, an allergic reaction or any emergency, get medical help immediately.</p></section>'
def fld(lab,name,k):return '<label><span>%s</span><input name="%s" id="eq-%d" type="number" step="any" inputmode="decimal" placeholder="Enter value"></label>'%(lab,name,k)
CONV={
 'ibuprofen-dosage-calculator':('Ibuprofen Dose Converter (mg to mL and Tablets)','Ibuprofen Dose Converter','The ibuprofen dosage calculator finds the normal and maximum safe dose of ibuprofen for a child.','This unit converter turns a dose that a doctor, pharmacist or the product label has already given you (in mg) into millilitres of liquid or a number of tablets. It does not recommend or check a dose, and it does not calculate a safe dose for children.','Children’s doses are set by weight and age by a health professional; follow the label and never exceed it. '),
 'infant-tylenol-dosage-calculator':('Infant Medicine Dose Converter (mg to mL)','Infant Medicine Dose Converter','Check the infant Tylenol dosage calculator to find out how much Tylenol you should give to your little one.','This unit converter turns a dose that a doctor, pharmacist or the product label has already given you (in mg) into millilitres of liquid medicine. It does not tell you how much to give a baby or child.','Do not give medicine to a baby without asking a doctor, especially in the first months of life, and use the measuring device supplied with the product. '),
 'gabapentin-dosage-calculator':('Gabapentin Tablet and Capsule Count Calculator','Gabapentin Tablet and Capsule Count Calculator','The gabapentin dosage calculator provides access to different gabapentin dosage regimens and computes its correct dose.','This calculator divides a dose your prescriber has already set by the capsule or tablet strength to show how many units that dose uses. It does not provide dosing regimens or work out a correct dose.','Gabapentin is a prescription medicine; do not stop it suddenly or change the amount without the prescriber. ')}
def cfg_conv(tablets=True):
    v=["dose","concentration","volume","tabletStrength","tabletCount"] if tablets else ["dose","tabletStrength","tabletCount"]
    eq=([{"lhs":"volume","rhs":["dose","concentration"],"formula":"dose/concentration"},{"lhs":"dose","rhs":["volume","concentration"],"formula":"volume*concentration"},{"lhs":"concentration","rhs":["dose","volume"],"formula":"dose/volume"}] if tablets else [])+[{"lhs":"tabletCount","rhs":["dose","tabletStrength"],"formula":"dose/tabletStrength"},{"lhs":"dose","rhs":["tabletCount","tabletStrength"],"formula":"tabletCount*tabletStrength"},{"lhs":"tabletStrength","rhs":["dose","tabletCount"],"formula":"dose/tabletCount"}]
    return {"variables":v,"equations":eq}
changed=0
def write(f,s,o):
    global changed
    if s!=o:
        changed+=1
        if not check:open(f,'w',encoding='utf-8').write(s)
for slug,(title,h1,oldclaim,newclaim,extra) in CONV.items():
    f='calculators/%s.html'%slug;o=s=open(f,encoding='utf-8').read()
    if NOTE_MARK not in s:
        liquid=slug!='gabapentin-dosage-calculator'
        i=s.index('<form id="calc"');j=s.index('</form>',i)+7
        fields=fld('Dose given by prescriber or label (mg)','dose',0)
        if liquid:
            fields+=fld('Liquid strength on the label (mg per mL)','concentration',1)+fld('Volume (mL)','volume',2)+fld('Tablet strength (mg)','tabletStrength',3)+fld('Number of tablets','tabletCount',4)
        else:
            fields+=fld('Capsule or tablet strength (mg)','tabletStrength',1)+fld('Number of capsules or tablets','tabletCount',2)
        s=s[:i]+s[i:s.index('>',i)+1]+fields+'</form>'+s[j:]
        s=re.sub(r'window\.FC_EQUATION_CONFIG="(?:[^"\\]|\\.)*";',lambda m:'window.FC_EQUATION_CONFIG='+json.dumps(json.dumps(cfg_conv(liquid),separators=(',',':')))+';',s,count=1)
        s=s.replace('<section class="panel"><h2>Enter values</h2>',notice(extra)+'<section class="panel"><h2>Enter values</h2>',1)
        s=re.sub(r'<h1>.*?</h1>','<h1>%s</h1>'%h1,s,count=1)
        s=re.sub(r'<title>.*?</title>','<title>%s</title>'%title,s,count=1,flags=re.S)
        name=slug.replace('-',' ').title()
        s=re.sub(r'(<tr><td>Age</td>.*?)(</tbody>)',lambda m:'<tr><td>See the fields above</td><td><code>—</code></td><td>Input or result</td></tr>\n'+m.group(2),s,count=1,flags=re.S)
    s=s.replace(oldclaim,newclaim)
    write(f,s,o)
# claim replacement in locale and directory copies
for slug,(title,h1,oldclaim,newclaim,extra) in CONV.items():
    for f in glob.glob('**/*.html',recursive=True):
        if f.startswith(('node_modules/','.git/')) or f=='calculators/%s.html'%slug:continue
        s=open(f,encoding='utf-8',errors='ignore').read()
        if oldclaim in s:write(f,s.replace(oldclaim,newclaim),s)
# generic notice on other medicine dose pages
OTHER=['aleve-dosage-calculator','benadryl-dosage-calculator-for-dogs','cat-benadryl-dosage-calculator','cephalexin-for-cats-dosage-calculator','cephalexin-for-dogs-dosage-calculator','fish-oil-dosage-calculator-for-cats','hydroxychloroquine-dose-calculator','infant-paracetamol-dose-calculator','ivig-dose-calculator','levothyroxine-dosage-calculator','lidocaine-dose-calculator','metacam-dosage-calculator-for-cats','metacam-dosage-calculator-for-dogs','pet-medicine-dose-calculator','tramadol-dosage-calculator','tylenol-overdose-calculator']
for slug in OTHER:
    f='calculators/%s.html'%slug
    try:o=s=open(f,encoding='utf-8').read()
    except FileNotFoundError:continue
    if NOTE_MARK in s:continue
    extra='For pets, ask a veterinarian; many human medicines are dangerous to animals. ' if re.search(r'dog|cat|pet|metacam',slug) else ''
    s=s.replace('<section class="panel"><h2>Enter values</h2>',notice(extra)+'<section class="panel"><h2>Enter values</h2>',1)
    write(f,s,o)

# infant paracetamol: replace hard-coded 15 mg/kg recommender with a plain mg->mL converter
f='calculators/infant-paracetamol-dose-calculator.html'
o=t=open(f,encoding='utf-8').read()
if 'Dose to volume converter' not in t:
    i0='infant-paracetamol-dose-calculator-i0';i1='infant-paracetamol-dose-calculator-i1'
    a=t.index('<div class="fc-fields">');b=t.index('</div>',a)+6
    t=t[:a]+'<div class="fc-fields"><label class="fc-field" for="%s">Dose given by doctor or label (mg)<input id="%s" type="number" step="any" inputmode="decimal" required><span class="fc-muted"></span></label><label class="fc-field" for="%s">Syrup strength on the label (mg per mL)<input id="%s" type="number" step="any" inputmode="decimal" required><span class="fc-muted"></span></label></div>'%(i0,i0,i1,i1)+t[b:]
    ca=t.index('const calc=(v=>{');cb=t.index('});',ca)+3
    t=t[:ca]+'const calc=(v=>{if(!(v.v0>0)||!(v.v1>0))return "Enter both values";return (v.v0/v.v1).toFixed(2)+" mL of syrup for a "+v.v0+" mg dose. This only converts units; the dose itself must come from a doctor, pharmacist or the label.";});'+t[cb:]
    t=t.replace('const els=["infant-paracetamol-dose-calculator-i0"]','const els=["infant-paracetamol-dose-calculator-i0","infant-paracetamol-dose-calculator-i1"]')
    t=t.replace('Dose = 15 mg per kg per dose, up to four doses a day; 120 mg/5 ml syrup equals 24 mg/ml.','Dose to volume converter: millilitres = dose in mg ÷ syrup strength in mg per mL. For example 120 mg of syrup labelled 24 mg/mL (120 mg per 5 mL) is 5 mL.')
    t=t.replace('An 8 kg infant gets about 120 mg (5 ml of 24 mg/ml) per dose.','A doctor-given dose of 120 mg with syrup labelled 24 mg per mL measures 5 mL.')
    t=t.replace('Estimate a paracetamol dose by weight for infants.','Convert a doctor- or label-given paracetamol dose from mg to mL. It does not calculate a dose.')
    t=t.replace('<h1>Infant Paracetamol Dose Calculator</h1>','<h1>Infant Paracetamol Dose Converter</h1>')
    t=re.sub(r'<title>.*?</title>','<title>Infant Paracetamol mg to mL Converter (Not a Dosing Tool)</title>',t,count=1,flags=re.S)
if NOTE_MARK not in t:
    t=t.replace('<section class="fc-content" data-fc-native-calculator',notice('Do not give medicine to a baby without asking a doctor, especially in the first months of life. ')+'<section class="fc-content" data-fc-native-calculator',1)
write(f,t,o)
f='calculators/pet-medicine-dose-calculator.html'
o=t=open(f,encoding='utf-8').read()
if NOTE_MARK not in t:
    t=t.replace('<section class="fc-content" data-fc-native-calculator',notice('Ask a veterinarian first; many human and pet medicines are dangerous to animals. ')+'<section class="fc-content" data-fc-native-calculator',1)
write(f,t,o)

# ---- YMYL pass: official sources + honest review status; noindex unreviewed medicine pages ----
SRC_MARK='<!--fc-med-sources-->'
HUMAN=['ibuprofen-dosage-calculator','infant-tylenol-dosage-calculator','gabapentin-dosage-calculator','infant-paracetamol-dose-calculator']
PET=re.compile(r'dog|cat|pet|metacam|raisin|fish-oil')
NOINDEX=[x for x in OTHER if x not in ('infant-paracetamol-dose-calculator',)]+['dog-raisin-toxicity-calculator','tramadol-for-dogs-calculator']
def sources(pet):
    links=('<li><a href="https://www.fda.gov/animal-veterinary" rel="noopener" target="_blank">U.S. FDA: Animal and Veterinary</a></li><li><a href="https://www.aspca.org/pet-care/animal-poison-control" rel="noopener" target="_blank">ASPCA Animal Poison Control</a></li>' if pet else '<li><a href="https://www.nhs.uk/medicines/" rel="noopener" target="_blank">NHS: Medicines A to Z</a></li><li><a href="https://dailymed.nlm.nih.gov/" rel="noopener" target="_blank">DailyMed (U.S. National Library of Medicine): official drug labels</a></li><li><a href="https://www.accessdata.fda.gov/scripts/cder/daf/" rel="noopener" target="_blank">Drugs@FDA</a></li>')
    return SRC_MARK+'<section class="content" aria-label="Sources and review status"><h2>Sources and review status</h2><p>Check any medicine against the official label or a qualified professional. Official references:</p><ul>'+links+'</ul><p><strong>Review status:</strong> this page has not been reviewed by a doctor, pharmacist or veterinarian. It is general information and unit arithmetic only, not medical advice, and results are not checked against your situation.</p></section>'
for slug in sorted(set(HUMAN+NOINDEX+['dog-raisin-toxicity-calculator'])):
    f='calculators/%s.html'%slug
    try:o=t=open(f,encoding='utf-8').read()
    except FileNotFoundError:continue
    if SRC_MARK not in t:
        pet=bool(PET.search(slug))
        t=re.sub(r'(</main>)',lambda m:sources(pet)+m.group(1),t,count=1)
    if slug in NOINDEX:
        t=re.sub(r'<meta name="robots" content="[^"]*"','<meta name="robots" content="noindex,follow"',t,count=1)
    write(f,t,o)

# keep noindexed medicine pages out of the legacy English sitemap too
for sm in ('sitemap-en.xml','sitemap.xml'):
    try:o=t=open(sm,encoding='utf-8').read()
    except FileNotFoundError:continue
    for slug in set(NOINDEX+['ibuprofen-dosage-calculator']):
        t=re.sub(r'[ \t]*<url><loc>https://friendlycalculator\.in/calculators/%s\.html</loc>.*?</url>\n?'%re.escape(slug),'',t)
    write(sm,t,o)

print('files changed/needing change:',changed)
sys.exit(1 if (check and changed) else 0)
