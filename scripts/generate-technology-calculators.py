from pathlib import Path
import html, json

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'calculators'

TOOLS = [
    {
        'slug':'cpu-performance-calculator','name':'CPU Performance Calculator','desc':'Estimate normalized CPU performance from core count, clock speed and utilization, then compare two processor configurations.',
        'keywords':'cpu performance processor cores clock speed utilization computer calculator','formula':'A simple normalized estimate is cores × clock speed × utilization. It is a planning comparison, not a benchmark score; architecture, IPC, cache, thermal limits and workload behavior are excluded.',
        'example':'A 6-core processor at 3.2 GHz and 75% utilization gives an estimated 14.4 GHz-equivalent workload capacity under this simplified model.',
        'fields':'<label>CPU cores<input id="cores" type="number" min="1" step="1" value="6"></label><label>Clock speed (GHz)<input id="clock" type="number" min="0.000001" step="any" value="3.2"></label><label>Utilization (%)<input id="util" type="number" min="0" max="100" step="any" value="75"></label><label>Comparison CPU capacity (optional)<input id="compare" type="number" min="0" step="any" placeholder="e.g. 18"></label>',
        'calc':'const c=num("cores"),k=num("clock"),u=num("util");if(c<1||k<=0||u<0||u>100)throw Error("Use at least 1 core, positive clock speed and utilization from 0 to 100%.");const cap=c*k*u/100,raw=document.getElementById("compare").value.trim();let out=[["Estimated active capacity",fmt(cap)+" GHz-equivalent"]];if(raw){const x=Number(raw);if(!Number.isFinite(x)||x<=0)throw Error("Comparison capacity must be positive.");out.push(["Relative performance",fmt(cap/x*100)+"% of comparison"]);}return out;'
    },
    {
        'slug':'uptime-sla-calculator','name':'Uptime and SLA Downtime Calculator','desc':'Convert a service uptime percentage into allowable downtime for a day, month or year.',
        'keywords':'uptime SLA downtime service level agreement availability internet hosting calculator','formula':'Allowable downtime = period duration × (1 − uptime percentage ÷ 100). The result depends on the exact period definition and excludes maintenance-policy details unless they are included in the input.',
        'example':'A 99.9% monthly SLA over a 30-day month allows about 43.2 minutes of downtime.',
        'fields':'<label>Target uptime (%)<input id="uptime" type="number" min="0" max="100" step="any" value="99.9"></label><label>Period length<input id="period" type="number" min="0" step="any" value="30"></label><label>Period unit<select id="unit"><option value="day">Days</option><option value="hour">Hours</option><option value="minute">Minutes</option></select></label>',
        'calc':'const u=num("uptime"),p=num("period"),unit=document.getElementById("unit").value;if(u<0||u>100||p<0)throw Error("Uptime must be 0–100% and period length cannot be negative.");const minutes=p*(unit==="day"?1440:unit==="hour"?60:1),down=minutes*(1-u/100);return [["Allowable downtime",formatDuration(down)], ["Available service time",formatDuration(minutes-down)], ["Downtime percentage",fmt(100-u)+"%"]];'
    },
    {
        'slug':'ai-inference-cost-calculator','name':'AI Inference Cost Calculator','desc':'Estimate API inference cost from input tokens, output tokens, request volume and per-million-token prices.',
        'keywords':'AI API inference token cost LLM language model input output tokens calculator','formula':'Total cost = requests × [(input tokens ÷ 1,000,000 × input price) + (output tokens ÷ 1,000,000 × output price)]. Prices are user-entered estimates and may not include taxes or provider-specific charges.',
        'example':'At 10,000 requests with 1,000 input tokens, 300 output tokens, $1/M input and $3/M output, the estimated total is $19.',
        'fields':'<label>Requests<input id="requests" type="number" min="0" step="1" value="10000"></label><label>Input tokens per request<input id="inputTokens" type="number" min="0" step="any" value="1000"></label><label>Output tokens per request<input id="outputTokens" type="number" min="0" step="any" value="300"></label><label>Input price per 1M tokens<input id="inputPrice" type="number" min="0" step="any" value="1"></label><label>Output price per 1M tokens<input id="outputPrice" type="number" min="0" step="any" value="3"></label>',
        'calc':'const r=num("requests"),i=num("inputTokens"),o=num("outputTokens"),ip=num("inputPrice"),op=num("outputPrice");if([r,i,o,ip,op].some(x=>x<0))throw Error("All values must be non-negative.");const input=r*i/1e6*ip,output=r*o/1e6*op;return [["Estimated input cost",money(input)], ["Estimated output cost",money(output)], ["Estimated total",money(input+output)], ["Average cost per request",money(r? (input+output)/r:0)]];'
    },
    {
        'slug':'neural-network-parameter-calculator','name':'Neural Network Parameter Calculator','desc':'Count trainable parameters in a dense neural-network layer or a sequence of fully connected layers.',
        'keywords':'neural network parameter count machine learning AI dense layer weights bias calculator','formula':'For a dense layer, parameters = input units × output units + output units (biases). For multiple layers, sum the formula for each layer.',
        'example':'A dense layer with 784 inputs and 128 outputs has 784 × 128 + 128 = 100,480 trainable parameters.',
        'fields':'<label>Input units<input id="inputs" type="number" min="1" step="1" value="784"></label><label>Output units / neurons<input id="outputs" type="number" min="1" step="1" value="128"></label><label>Include bias terms?<select id="bias"><option value="yes">Yes</option><option value="no">No</option></select></label>',
        'calc':'const i=num("inputs"),o=num("outputs"),b=document.getElementById("bias").value==="yes"?o:0;if(i<1||o<1)throw Error("Input and output units must be positive whole-number counts.");return [["Weights",fmt(i*o)], ["Biases",fmt(b)], ["Trainable parameters",fmt(i*o+b)]];'
    },
    {
        'slug':'robot-battery-runtime-calculator','name':'Robot Battery Runtime Calculator','desc':'Estimate mobile robot runtime from battery voltage, capacity, average electrical load and usable battery fraction.',
        'keywords':'robot battery runtime autonomous robot voltage amp hour power consumption calculator','formula':'Battery energy (Wh) = voltage (V) × capacity (Ah). Estimated runtime (hours) = usable energy (Wh) ÷ average load (W). Real runtime changes with battery age, temperature, motion and peak loads.',
        'example':'A 24 V, 20 Ah battery at 80% usable capacity and 120 W average load gives about 3.2 hours.',
        'fields':'<label>Battery voltage (V)<input id="voltage" type="number" min="0.000001" step="any" value="24"></label><label>Battery capacity (Ah)<input id="capacity" type="number" min="0.000001" step="any" value="20"></label><label>Average robot load (W)<input id="load" type="number" min="0.000001" step="any" value="120"></label><label>Usable battery fraction (%)<input id="usable" type="number" min="0" max="100" step="any" value="80"></label>',
        'calc':'const v=num("voltage"),c=num("capacity"),l=num("load"),u=num("usable");if(v<=0||c<=0||l<=0||u<=0||u>100)throw Error("Voltage, capacity and load must be positive; usable fraction must be 0–100%.");const wh=v*c,usable=wh*u/100;return [["Nominal battery energy",fmt(wh)+" Wh"],["Usable energy estimate",fmt(usable)+" Wh"],["Estimated runtime",formatDuration(usable/l*60)]];'
    },
    {
        'slug':'robot-gear-ratio-calculator','name':'Robot Gear Ratio Calculator','desc':'Calculate gear ratio, output speed and ideal torque multiplication for a robot drivetrain.',
        'keywords':'robotics gear ratio motor RPM wheel speed torque drivetrain calculator','formula':'Gear ratio = motor input speed ÷ output speed. Ideal output torque = input torque × gear ratio; real systems lose torque through friction and gearbox efficiency.',
        'example':'A 3,000 RPM motor driving an output at 150 RPM has a 20:1 reduction ratio.',
        'fields':'<label>Motor speed (RPM)<input id="motor" type="number" min="0.000001" step="any" value="3000"></label><label>Output speed (RPM)<input id="output" type="number" min="0.000001" step="any" value="150"></label><label>Motor torque (N·m)<input id="torque" type="number" min="0" step="any" value="0.8"></label><label>Gearbox efficiency (%)<input id="efficiency" type="number" min="0" max="100" step="any" value="90"></label>',
        'calc':'const m=num("motor"),o=num("output"),t=num("torque"),e=num("efficiency");if(m<=0||o<=0||t<0||e<0||e>100)throw Error("Speeds must be positive; torque and efficiency must be valid.");const ratio=m/o;return [["Gear ratio",fmt(ratio)+":1 reduction"],["Ideal output torque",fmt(t*ratio)+" N·m"],["Efficiency-adjusted torque",fmt(t*ratio*e/100)+" N·m"]];'
    },
    {
        'slug':'ip-address-calculator','name':'IPv4 Address and Host Calculator','desc':'Calculate usable IPv4 hosts and address capacity from a subnet prefix length.',
        'keywords':'IPv4 IP address subnet hosts CIDR network calculator computer network','formula':'For an IPv4 prefix /n, address count = 2^(32−n). Traditional usable-host count subtracts two network and broadcast addresses for prefixes /1 through /30; /31 and /32 have special point-to-point or host semantics.',
        'example':'A /24 network contains 256 IPv4 addresses and traditionally 254 usable host addresses.',
        'fields':'<label>IPv4 prefix length (/n)<input id="prefix" type="number" min="0" max="32" step="1" value="24"></label><label>Optional IPv4 address<input id="address" type="text" value="192.168.1.10" placeholder="192.168.1.10"></label>',
        'calc':'const n=num("prefix"),addr=document.getElementById("address").value.trim();if(n<0||n>32||n%1)throw Error("Prefix length must be an integer from 0 to 32.");const count=2**(32-n),usable=n<=30?Math.max(0,count-2):count;let valid="Not checked";if(addr){const p=addr.split(".");valid=p.length===4&&p.every(x=>/^\\d+$/.test(x)&&Number(x)>=0&&Number(x)<=255)?"Valid IPv4 format":"Invalid IPv4 format";}return [["Address count",fmt(count)], ["Traditional usable hosts",fmt(usable)], ["Address format",valid]];'
    },
    {
        'slug':'cidr-subnet-calculator','name':'CIDR Subnet Calculator','desc':'Split an IPv4 network into equal-size CIDR subnets and estimate hosts per subnet.',
        'keywords':'CIDR subnetting IPv4 network prefix subnet count hosts network engineering calculator','formula':'If a network prefix changes from /p to /q, subnet count = 2^(q−p), and each subnet has 2^(32−q) addresses. Traditional usable hosts subtract two when q is /1 through /30.',
        'example':'Splitting a /24 network into /26 subnets creates 4 subnets, each with 64 addresses and traditionally 62 usable hosts.',
        'fields':'<label>Original prefix (/p)<input id="original" type="number" min="0" max="32" step="1" value="24"></label><label>New subnet prefix (/q)<input id="newprefix" type="number" min="0" max="32" step="1" value="26"></label>',
        'calc':'const p=num("original"),q=num("newprefix");if(p<0||p>32||q<0||q>32||p%1||q%1||q<p)throw Error("Use integer prefixes from 0 to 32, with new prefix at least as large as original.");const sub=2**(q-p),addresses=2**(32-q),hosts=q<=30?Math.max(0,addresses-2):addresses;return [["Equal-size subnets",fmt(sub)], ["Addresses per subnet",fmt(addresses)], ["Traditional usable hosts per subnet",fmt(hosts)]];'
    },
    {
        'slug':'latency-bandwidth-product-calculator','name':'Network Latency Bandwidth Product Calculator','desc':'Estimate data in flight from link bandwidth and round-trip or one-way latency.',
        'keywords':'network latency bandwidth delay product data in flight TCP computer internet calculator','formula':'Bandwidth-delay product = bandwidth (bits/second) × delay (seconds). Divide by 8 for bytes. Use one-way latency for one-way data in flight or RTT for a round-trip window estimate.',
        'example':'A 100 Mbps link with 40 ms latency has 4,000,000 bits, or 500,000 bytes, in flight for that delay.',
        'fields':'<label>Bandwidth (Mbps)<input id="bandwidth" type="number" min="0" step="any" value="100"></label><label>Latency (milliseconds)<input id="latency" type="number" min="0" step="any" value="40"></label>',
        'calc':'const b=num("bandwidth"),l=num("latency");if(b<0||l<0)throw Error("Bandwidth and latency cannot be negative.");const bits=b*1e6*l/1000;return [["Data in flight",fmt(bits)+" bits"],["Data in flight",fmt(bits/8)+" bytes"],["Approximate",fmt(bits/8/1024)+" KiB"]];'
    },
    {
        'slug':'api-rate-limit-calculator','name':'API Rate Limit Calculator','desc':'Estimate request throughput, daily request capacity and time needed for a batch under an API rate limit.',
        'keywords':'API rate limit requests per second quota batch internet software developer calculator','formula':'Requests per minute = requests per second × 60. Daily capacity = requests per second × 86,400. Batch duration = batch size ÷ requests per second.',
        'example':'A 10 requests-per-second limit can process 600 requests per minute and 864,000 requests per day; a 50,000-request batch takes about 83.3 minutes.',
        'fields':'<label>Rate limit (requests/second)<input id="rate" type="number" min="0.000001" step="any" value="10"></label><label>Batch size (requests)<input id="batch" type="number" min="0" step="any" value="50000"></label>',
        'calc':'const r=num("rate"),b=num("batch");if(r<=0||b<0)throw Error("Rate must be positive and batch size cannot be negative.");return [["Requests per minute",fmt(r*60)], ["Requests per day",fmt(r*86400)], ["Batch duration",formatDuration(b/r/60)]];'
    },
]

STYLE = '<style>body{margin:0;background:#f5f6f8;color:#172638;font:16px/1.65 system-ui,-apple-system,Segoe UI,sans-serif}.wrap{width:min(940px,92%);margin:auto;padding:24px 0 50px}.panel,.content{background:#fff;border:1px solid #dfe5eb;border-radius:14px;padding:20px;margin:18px 0}.fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.fields label{display:grid;gap:6px;font-weight:650}.fields input,.fields select{font:inherit;padding:10px;border:1px solid #b8c5d0;border-radius:8px}.fields button{grid-column:1/-1;padding:11px 16px;border:0;border-radius:8px;background:#174f82;color:#fff;font:inherit;cursor:pointer}.result{margin-top:14px;padding:14px;background:#eef5fa;border-radius:8px;white-space:pre-wrap}.muted{color:#5b6b7a}@media(max-width:620px){.fields{grid-template-columns:1fr}.panel,.content{padding:15px}}</style>'

def esc(x): return html.escape(str(x), quote=True)

def page(t):
    url=f'https://friendlycalculator.in/calculators/{t["slug"]}.html'
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{esc(t['name'])} | Friendly Calculator</title><meta name="description" content="{esc(t['desc'])}"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="{url}"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/assets/site-shell.css"><link rel="stylesheet" href="/assets/site-chrome.css?v=1">{STYLE}<meta property="og:type" content="website"><meta property="og:site_name" content="Friendly Calculator"><meta property="og:title" content="{esc(t['name'])}"><meta property="og:description" content="{esc(t['desc'])}"><meta property="og:url" content="{url}"><meta property="og:image" content="https://friendlycalculator.in/og-friendly-calculator.png"><script type="application/ld+json">{{"@context":"https://schema.org","@type":"WebApplication","name":"{esc(t['name'])}","applicationCategory":"EducationalApplication","operatingSystem":"Any","isAccessibleForFree":true,"url":"{url}","description":"{esc(t['desc'])}"}}</script></head><body><main class="wrap"><nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/calculator/site-directory.html">All calculators</a> / {esc(t['name'])}</nav><header><p class="muted">FRIENDLY CALCULATOR · TECHNOLOGY, COMPUTING &amp; AI</p><h1>{esc(t['name'])}</h1><p>{esc(t['desc'])}</p></header><section class="panel"><h2>Enter your values</h2><form id="calc" class="fields">{t['fields']}<button type="submit">Calculate</button></form><div id="result" class="result" aria-live="polite" hidden></div></section><section class="content"><h2>Formula and method</h2><p>{esc(t['formula'])}</p><h3>Worked example</h3><p>{esc(t['example'])}</p><h2>Important assumptions</h2><p>This calculator provides a transparent estimate from the values you enter. Real systems can differ because of hardware, network conditions, provider pricing, software behavior, measurement definitions and operating limits. Check units and assumptions before using a result in production.</p><p>Values are processed in this browser. Do not enter passwords, API keys, private IP inventories or confidential business information.</p><p><a href="/calculator/site-directory.html">Browse all calculators</a> · <a href="/calculator/methodology.html">Methodology</a> · <a href="/calculator/disclaimer.html">Disclaimer</a></p></section></main><script>(()=>{{'use strict';const form=document.getElementById('calc'),out=document.getElementById('result');const num=id=>{{const e=document.getElementById(id),n=Number(e.value);if(!e.value.trim()||!Number.isFinite(n))throw Error('Enter valid numeric values.');return n}};const fmt=n=>new Intl.NumberFormat(undefined,{{maximumFractionDigits:4}}).format(n);const money=n=>'$'+fmt(n);const formatDuration=m=>{{if(m<60)return fmt(m)+' minutes';const h=m/60;if(h<24)return fmt(h)+' hours';return fmt(h/24)+' days'}};form.addEventListener('submit',e=>{{e.preventDefault();try{{const rows=(function(){{{t['calc']}}})();out.textContent=rows.map(x=>x[0]+': '+x[1]).join('\\n');out.hidden=false}}catch(err){{out.textContent=err.message;out.hidden=false}}}})}})();</script><script src="/assets/site-shell.js?v=20261201-dynamic-count-v1" defer></script></body></html>'''

for t in TOOLS:
    (OUT / f"{t['slug']}.html").write_text(page(t))

add_path = ROOT / 'assets/calculator-search-index-additions.json'
entries = json.loads(add_path.read_text())
for t in TOOLS:
    url=f"/calculators/{t['slug']}.html"
    entry={'name':t['name'],'url':url,'category':'Technology, Computing & AI','keywords':t['keywords'],'description':t['desc']}
    entries=[e for e in entries if e.get('url') != url]
    entries.append(entry)
entries.sort(key=lambda x:(x.get('name','').lower(),x.get('url','')))
add_path.write_text(json.dumps(entries,ensure_ascii=False,indent=2)+'\n')
print(f'Generated {len(TOOLS)} technology calculators and updated search additions.')
