from pathlib import Path
import html
import json
import re

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'calculators'
SITE = 'https://friendlycalculator.in'

TOOLS = [
    {
        'slug': 'top500-performance-ratio-calculator',
        'name': 'TOP500 Rmax / Rpeak Ratio Calculator',
        'desc': 'Compare user-entered TOP500 HPL Rmax and theoretical Rpeak values, convert PFLOP/s to TFLOP/s, and understand the limits of a dated benchmark result.',
        'keywords': 'TOP500 supercomputer Rmax Rpeak HPL benchmark supercomputer efficiency PFLOP/s TFLOP/s HPC ranking dated edition',
        'kind': 'top500',
        'section': 'tech-computer-hardware',
        'card_desc': 'Compare reported HPL Rmax with theoretical Rpeak and convert throughput units. This is not a universal application-speed score.',
        'fields': '<label>HPL Rmax (PFLOP/s)<input data-field="rmax" type="number" min="0" step="any" value="1.1" required></label><label>Theoretical Rpeak (PFLOP/s)<input data-field="rpeak" type="number" min="0" step="any" value="1.5" required></label>',
        'formula': 'Observed-to-peak ratio = Rmax ÷ Rpeak × 100. Unit conversion uses decimal SI prefixes: 1 PFLOP/s = 1,000 TFLOP/s = 10¹⁵ FLOP/s. Rmax is a reported HPL result; Rpeak is a theoretical peak value. The ratio is an HPL-specific indicator, not a prediction for a different scientific, business or AI workload.',
        'example': 'With Rmax = 1.1 PFLOP/s and Rpeak = 1.5 PFLOP/s, the ratio is about 73.33%, the difference is 0.4 PFLOP/s, and Rmax is 1,100 TFLOP/s.',
        'body': '''<h2>Using published supercomputer results responsibly</h2><p>TOP500 is a periodically published, edition-dated benchmark list, not a real-time feed or a complete inventory of every machine in every country. Its official description says it lists the 500 most powerful commercially available systems known to its editors. A particular edition can omit systems that were not submitted or otherwise were not included. The official record should therefore be cited with its edition month and year, not simply called “the current global list” without checking the latest release.</p><p>Rmax is associated with achieved LINPACK/HPL performance, while Rpeak is a theoretical peak. TOP500 ranks primarily by Rmax, but a row’s reporting method and completeness may vary. HPL measures a specific dense linear-algebra problem in double precision on distributed-memory systems. It does not measure every AI, database, weather, storage, memory-bandwidth or network workload. Two records should not be compared without checking their edition, precision, configuration and source details.</p><h2>What the ratio can and cannot say</h2><p>The percentage expresses the relationship between two entered numbers. It can help explain why theoretical peak and a benchmark result differ, or flag a possible unit or transcription mismatch. It does not establish that a machine will achieve that percentage on your code. An output over 100% is deliberately not blocked; it is a prompt to check whether the values use matching units, precision, benchmark and configuration.</p><p>For an audit trail, keep the official record URL, system name and edition with the values. Do not use this arithmetic as a ranking of vendors, a procurement recommendation, a verified TOP500 submission or a guarantee of application throughput. Results are calculated locally in your browser from the values you enter; no live machine connection or automatic TOP500 download occurs.</p>''',
        'sources': [
            ('TOP500 Description and methodology', 'https://top500.org/project/top500_description/'),
            ('TOP500 November 2026 edition (dated list)', 'https://top500.org/lists/top500/2026/11/'),
            ('HPL benchmark method (Netlib)', 'https://www.netlib.org/benchmark/hpl/')
        ],
        'disclaimer': 'A ratio from entered values is not a certified HPL result, complete worldwide inventory, current rank, general-purpose machine score or application performance forecast.'
    },
    {
        'slug': 'hpc-parallel-scaling-calculator',
        'name': 'HPC Parallel Scaling Calculator',
        'desc': 'Explore idealized strong and weak parallel scaling, Amdahl speedup, Gustafson scaled speedup, efficiency and estimated runtime from stated assumptions.',
        'keywords': 'HPC parallel scaling Amdahl Gustafson strong scaling weak scaling parallel efficiency processor workers runtime supercomputer',
        'kind': 'hpc-scaling',
        'section': 'tech-computer-hardware',
        'card_desc': 'Explore idealized Amdahl strong-scaling and Gustafson weak-scaling scenarios from user-entered runtime and parallel fraction.',
        'fields': '<label>One-worker baseline runtime (hours)<input data-field="baselineHours" type="number" min="0" step="any" value="1" required></label><label>Workers in target run<input data-field="workers" type="number" min="1" step="1" value="16" required></label><label>Parallelizable fraction (%)<input data-field="parallelPct" type="number" min="0" max="100" step="any" value="95" required></label><label>Scenario to highlight<select data-field="mode"><option value="strong">Strong scaling (fixed total work)</option><option value="weak">Weak scaling (fixed work per worker)</option></select></label>',
        'formula': 'For strong scaling, speedup S = 1 ÷ [(1 − p) + p ÷ N], where p is the parallel fraction and N is worker count. Runtime estimate = baseline runtime ÷ S; efficiency = S ÷ N. For idealized weak scaling, Gustafson speedup = s + (1 − s)N, where s = 1 − p. These are different workload assumptions.',
        'example': 'For a 1-hour baseline, p = 95%, and N = 16, the idealized strong-scaling speedup is about 9.14×, runtime is about 6.56 minutes, and efficiency is about 57.14%. The weak-scaling model gives 15.25× under its growing-workload assumption.',
        'body': '''<h2>Strong scaling versus weak scaling</h2><p>Strong scaling keeps the total problem size fixed while adding workers. It asks how much faster the same job might finish if parallel work is distributed across more resources. Amdahl’s law makes the serial fraction visible: if part of a job cannot run in parallel, that part limits the speedup no matter how many processors are added. This calculator reports an idealized curve with no extra communication, synchronization or imbalance cost.</p><p>Weak scaling holds the amount of work per worker approximately fixed, so the total problem grows as more workers are added. The Gustafson model is a way to discuss that different question. Its output should not be compared directly with strong-scaling runtime as if both described the same fixed job. Select the workload model that matches the question you are exploring.</p><h2>Workers and baseline matter</h2><p>“Worker” may mean a core, process, accelerator or node in a particular experiment. Record that definition, the one-worker or baseline run, problem size and software configuration. A nominal count of GPUs is not necessarily the same as a count of independent workers, especially when the program uses multiple processes per device or communication-heavy algorithms.</p><p>Real code can scale worse or occasionally behave differently because of memory bandwidth, network latency and bandwidth, input/output, cache effects, load balance, startup costs, contention, compiler choices and algorithm changes. Use measurements at multiple sizes to fit or check a model. This tool is for learning and scenario comparison, not a prediction of any particular cluster, HPL score or production runtime. A zero-overhead result is an optimistic mathematical baseline, not a promise.</p>''',
        'sources': [
            ('LLNL Introduction to Parallel Computing tutorial', 'https://hpc.llnl.gov/documentation/tutorials/introduction-parallel-computing-tutorial'),
            ('HPL benchmark scope and limitations (Netlib)', 'https://www.netlib.org/benchmark/hpl/'),
            ('NVIDIA HPC benchmark suite (distinct benchmark workloads)', 'https://docs.nvidia.com/nvidia-hpc-benchmarks/')
        ],
        'disclaimer': 'Idealized scaling laws do not guarantee speedup; actual applications depend on measured code behavior, communication, memory, software and system contention.'
    },
    {
        'slug': 'n-plus-one-server-capacity-planner',
        'name': 'N+1 Server Capacity Planner',
        'desc': 'Estimate per-node capacity needed to cover projected workload after a selected number of node failures, with explicit growth and utilization assumptions.',
        'keywords': 'server capacity planning N+1 failover node failure redundancy utilization workload growth cluster capacity data center',
        'kind': 'n-plus-one',
        'section': 'tech-computer-hardware',
        'card_desc': 'Size equal-capacity nodes for an explicit node-failure scenario, growth allowance and target utilization. Validate with your workload.',
        'fields': '<label>Observed peak workload demand (arbitrary consistent units)<input data-field="demand" type="number" min="0" step="any" value="500" required></label><label>Growth allowance (%)<input data-field="growthPct" type="number" min="0" step="any" value="20" required></label><label>Equal-capacity nodes installed<input data-field="nodes" type="number" min="1" step="1" value="4" required></label><label>Nodes unavailable in scenario<input data-field="failures" type="number" min="0" step="1" value="1" required></label><label>Target utilization ceiling (%)<input data-field="utilizationPct" type="number" min="0.01" max="100" step="any" value="75" required></label>',
        'formula': 'Projected demand = observed peak demand × (1 + growth allowance). Required capacity per node = projected demand ÷ [(installed nodes − failed nodes) × utilization ceiling]. Installed capacity = required per-node capacity × all installed nodes. All demand and capacity values must use the same workload unit.',
        'example': 'If demand is 500 units, growth allowance is 20%, four equal nodes are installed, one node may fail, and the target utilization ceiling is 75%, projected demand is 600 units. Three surviving nodes must each provide at least 266.67 units under this simplified model.',
        'body': '''<h2>Define what “capacity” measures</h2><p>This planner does not convert a server name, core count or benchmark rank into a universal workload capacity. Enter a demand unit that matches a measured service metric, such as normalized requests per second, jobs per hour or a repeatable application benchmark score. A capacity unit is meaningful only when the demand and per-node capacity refer to the same workload, software version and service-quality target.</p><p>The calculation makes a simple equal-node assumption. It first applies the growth allowance to observed peak demand, then asks how much each surviving node must handle after the declared failures while staying at or below the target utilization ceiling. A one-node failure across four nodes is an N+1-style scenario. A larger failure count can model a more conservative scenario, but the arithmetic does not prove the architecture can actually fail over.</p><h2>What this model leaves out</h2><p>Production capacity also depends on workload skew, state replication, recovery time, licensing, storage and network bottlenecks, CPU throttling, memory pressure, autoscaling delays, correlated rack or zone failures and maintenance policy. A node can be “available” but unable to serve the same demand if its data, connections or dependencies are not ready. CPU utilization alone may not reveal tail latency or memory saturation.</p><p>Use representative load tests and measured peak intervals to validate the estimate. Keep the selected growth horizon, failure boundary, utilization policy and source measurements with the result. This tool gives a transparent first-pass calculation, not a server purchasing recommendation, service-level guarantee or substitute for resilient-system design review.</p>''',
        'sources': [
            ('Microsoft Learn: capacity planning and failure tolerance (scenario-specific)', 'https://learn.microsoft.com/en-us/windows-server/administration/performance-tuning/role/active-directory-server/capacity-planning-for-active-directory-domain-services'),
            ('SPEC CPU overview: benchmark scope and workload comparability', 'https://www.spec.org/cpu2026/docs/overview.html'),
            ('TOP500 LINPACK scope warning', 'https://top500.org/project/linpack/')
        ],
        'disclaimer': 'No universal cores-per-user ratio or utilization ceiling is assumed. Verify application capacity and failover behavior with representative testing and disclosed workload metrics.'
    },
    {
        'slug': 'data-center-pue-energy-calculator',
        'name': 'Data-Centre PUE & Energy Calculator',
        'desc': 'Estimate IT energy, total facility energy, non-IT overhead, electricity cost and user-factor emissions from an entered IT load, interval and PUE.',
        'keywords': 'data center data centre PUE power usage effectiveness IT energy facility energy electricity cooling emissions calculator worldwide',
        'kind': 'pue-energy',
        'section': 'tech-computer-hardware',
        'card_desc': 'Estimate facility energy from IT load and PUE; use your own price and emissions factor and match measurement boundaries.',
        'fields': '<label>Average IT equipment load (kW)<input data-field="itKw" type="number" min="0" step="any" value="100" required></label><label>Measurement interval (hours)<input data-field="hours" type="number" min="0" step="any" value="24" required></label><label>PUE for the same boundary and interval<input data-field="pue" type="number" min="1" step="any" value="1.4" required></label><label>Electricity price per kWh (input currency)<input data-field="tariff" type="number" min="0" step="any" value="0.15" required></label><label>Emission factor (kg CO₂e/kWh)<input data-field="emissionFactor" type="number" min="0" step="any" value="0.4" required></label>',
        'formula': 'IT energy (kWh) = average IT load (kW) × hours. PUE = total facility energy ÷ IT equipment energy for a consistent boundary and interval. Estimated facility energy = IT energy × PUE; non-IT overhead = facility energy − IT energy. Cost and emissions multiply facility electricity by your entered price and emissions factor.',
        'example': 'At 100 kW IT load for 24 hours, IT energy is 2,400 kWh. With PUE 1.4, estimated facility electricity is 3,360 kWh and overhead is 960 kWh. At 0.15 currency units/kWh, cost is 504 units. With a 0.4 kg CO₂e/kWh factor, the estimate is 1,344 kg CO₂e.',
        'body': '''<h2>Match the meter boundary</h2><p>Power is measured in kW; energy over time is measured in kWh. The calculator first multiplies average IT equipment load by the entered number of hours. PUE is dimensionless and is meaningful only when facility energy and IT equipment energy use the same reporting interval and a consistent boundary. Facility energy includes IT energy plus the included facility overhead according to the measurement definition in use.</p><p>PUE is useful for describing facility overhead relative to IT equipment energy, but it is not a complete sustainability score. It does not, by itself, show absolute energy use, carbon intensity, water use, renewable electricity share, useful computing output or equipment efficiency. A lower PUE at one site does not automatically mean it uses less total electricity than a smaller or more efficient workload at another site.</p><h2>Price and emissions are user-supplied scenarios</h2><p>Electricity prices vary by contract, geography, time-of-use, taxes and demand charges. The price field is a simple per-kWh input and does not model those billing structures. Emission factors also vary by region, year, inventory method and accounting boundary. Select a factor that matches the grid and period you intend to describe, and preserve its source with the result. This page does not fetch live grid data or provide a universal factor.</p><p>Use measured meter values where possible. For a rough scenario, label inputs as assumptions and revisit them as equipment, load, climate and operating hours change. The result is an educational arithmetic estimate, not an audited energy inventory, carbon disclosure, compliance determination or operational control. Follow the relevant current PUE measurement standard when reporting actual facility performance.</p>''',
        'sources': [
            ('ISO/IEC 30134-2:2026, Power Usage Effectiveness (PUE)', 'https://www.iso.org/standard/30134-2'),
            ('IEA: data-centre energy demand and scenario framing', 'https://www.iea.org/reports/energy-and-ai/energy-demand-from-ai'),
            ('GHG Protocol Scope 2 Guidance', 'https://ghgprotocol.org/scope-2-guidance')
        ],
        'disclaimer': 'PUE is not a carbon or water-efficiency metric. Cost and emissions depend on the user-entered regional tariff and factor; no live grid feed is used.'
    },
    {
        'slug': 'ai-training-runtime-energy-estimator',
        'name': 'AI Training Runtime & Energy Estimator',
        'desc': 'Estimate AI training runtime, accelerator-hours, facility electricity and electricity cost from total work and effective sustained accelerator throughput.',
        'keywords': 'AI artificial intelligence training compute FLOPs runtime GPU accelerator hours energy electricity PUE cost infrastructure estimator',
        'kind': 'ai-training',
        'section': 'tech-artificial-intelligence-machine-learning',
        'card_desc': 'Estimate a training scenario from total FLOPs and effective sustained throughput, then add power, PUE and energy-price assumptions.',
        'fields': '<label>Total training compute (FLOPs)<input data-field="totalFlops" type="number" min="0" step="any" value="2.4e21" required></label><label>Effective sustained throughput per accelerator (TFLOP/s)<input data-field="sustainedTflops" type="number" min="0" step="any" value="100" required></label><label>Accelerator count<input data-field="devices" type="number" min="1" step="1" value="8" required></label><label>Average accelerator power (W)<input data-field="powerW" type="number" min="0" step="any" value="700" required></label><label>Facility PUE (same boundary, scenario estimate)<input data-field="pue" type="number" min="1" step="any" value="1.5" required></label><label>Electricity price per kWh (input currency)<input data-field="tariff" type="number" min="0" step="any" value="0.15" required></label>',
        'formula': 'Runtime seconds = total training FLOPs ÷ [effective sustained throughput per accelerator (TFLOP/s) × 10¹² × accelerator count]. Accelerator energy (kWh) = average accelerator power (W) × count × runtime hours ÷ 1,000. Facility energy estimate = accelerator energy × entered PUE. The effective throughput input must already reflect the chosen workload and achieved sustained rate; it is not a manufacturer peak specification.',
        'example': 'For 2.4 × 10²¹ FLOPs, eight accelerators each sustaining an effective 100 TFLOP/s, runtime is about 3,000,000 seconds or 34.72 days. At 700 W average per accelerator and PUE 1.5, estimated facility electricity is about 7,000 kWh. The estimate excludes work not captured in the entered compute total.',
        'body': '''<h2>Use sustained, workload-relevant throughput</h2><p>FLOP/s is a rate; FLOPs without “per second” is a total amount of arithmetic work. This estimate divides a total-work assumption by the aggregate effective sustained throughput of the accelerator group. Use a measured throughput representative of the actual model, precision, sequence length, parallelism and software stack when available. If you only have a theoretical peak, the result can be highly optimistic. Do not enter a peak number and call it measured performance.</p><p>For a dense Transformer, a common rough training-work heuristic is approximately 6 × parameter count × training-token count. That approximation is not universal: model architecture, attention pattern, mixture-of-experts routing, recomputation, padding, optimizer operations, precision and implementation can change the work. The calculator therefore asks for total compute directly instead of silently assuming a model architecture or counting rule.</p><h2>Energy is not the same as accelerator power</h2><p>Average device power multiplied by runtime produces an accelerator-energy estimate. PUE can scale that estimate to facility electricity only when its boundary is appropriate and the accelerator power estimate represents the IT equipment basis you intend to model. Hosts, networking, storage, idle periods and other devices may add energy. A board power limit or one-second telemetry sample is not a full-job average. For an audited result, integrate time-series power readings and document what equipment was included.</p><p>The price is a user-supplied simple per-kWh assumption, not a provider quote; it omits demand charges, contract terms, taxes and scheduling fees. Results are scenarios, not a hardware purchasing recommendation, benchmark claim, guaranteed completion time or live connection to an AI cluster. Keep measured values, assumptions and the measurement boundary separate.</p>''',
        'sources': [
            ('PaLM paper: training FLOP heuristic and MFU definition', 'https://arxiv.org/html/2204.02311v5'),
            ('NVIDIA SMI: utilization and power telemetry definitions', 'https://docs.nvidia.com/deploy/nvidia-smi/index.html'),
            ('DeepSpeed: training memory requirements and additional activations', 'https://deepspeed.readthedocs.io/en/latest/memory.html')
        ],
        'disclaimer': 'AI throughput, runtime and energy depend on the workload and measurement boundary. Peak specifications, GPU activity and MFU are not interchangeable; this is not live cluster monitoring.'
    },
    {
        'slug': 'network-payload-transfer-estimator',
        'name': 'Network Line-Rate Payload Transfer Estimator',
        'desc': 'Estimate useful payload throughput and file-transfer time from nominal network line rate and an explicit, user-selected payload-efficiency assumption.',
        'keywords': 'network high speed line rate payload goodput transfer time throughput efficiency bandwidth Mbps MB/s TCP data movement',
        'kind': 'network-payload',
        'section': 'tech-internet-networking',
        'card_desc': 'Convert an advertised link rate into an assumed payload rate and transfer duration without treating line rate as measured TCP goodput.',
        'fields': '<label>File size (decimal GB)<input data-field="sizeGb" type="number" min="0" step="any" value="4" required></label><label>Nominal line rate (Mbps)<input data-field="lineMbps" type="number" min="0" step="any" value="1000" required></label><label>Assumed payload efficiency (%)<input data-field="efficiencyPct" type="number" min="0.01" max="100" step="any" value="80" required></label>',
        'formula': 'Estimated payload rate = nominal line rate × entered payload efficiency. Estimated duration in seconds = file size in decimal bytes × 8 ÷ estimated payload bits per second. Decimal GB means 1,000,000,000 bytes; Mbps means 1,000,000 bits per second. MB/s here is decimal megabytes per second.',
        'example': 'A 4 GB file over a 1,000 Mbps link at an assumed 80% payload efficiency gives an estimated payload rate of 800 Mbps (100 MB/s) and an idealized transfer time of about 40 seconds.',
        'body': '''<h2>Line rate is not end-to-end goodput</h2><p>A contracted or advertised link rate describes a nominal physical or service capacity. The useful application payload rate can be lower because of framing, protocol headers, acknowledgements, tunnels, retransmissions, congestion, TCP behavior, endpoint limits, storage performance and competing traffic. This estimator asks you to supply one combined efficiency assumption rather than hiding a universal overhead percentage inside the formula.</p><p>Use matching units: Mbps is megabits per second, while MB/s is megabytes per second. The byte-to-bit conversion is eight bits per byte. This page uses decimal network units and decimal GB, where a GB is 1,000,000,000 bytes. A binary GiB is different. Check the unit convention on your device, service plan or file-size display before comparing outputs.</p><h2>How to choose an assumption</h2><p>If you have measured application throughput on the actual path, use the measured payload rate directly in an existing transfer-time tool rather than estimating an efficiency ratio. For early planning, use a clearly labeled range of plausible efficiency scenarios and compare the resulting times. Do not treat the default as a measured property of Ethernet, Wi-Fi, a carrier link or a cloud region.</p><p>This arithmetic does not model RTT, congestion-window startup, packet loss, retransmission, path asymmetry, protocol configuration or disk speed. RFC 6349 describes a broader framework for TCP throughput testing and distinguishes bottleneck capacity from achieved throughput. A production or service-level commitment should be validated with representative end-to-end tests, not inferred from nominal line rate alone.</p>''',
        'sources': [
            ('IETF RFC 6349: Framework for TCP Throughput Testing', 'https://www.rfc-editor.org/rfc/rfc6349'),
            ('IETF RFC 2681: Round-trip delay metric', 'https://www.rfc-editor.org/rfc/rfc2681'),
            ('NIST SP 330: SI decimal and binary prefixes', 'https://www.nist.gov/pml/special-publication-330/sp-330-section-3')
        ],
        'disclaimer': 'The efficiency value is your assumption, not a universal protocol overhead or live network measurement. Congestion, loss, latency, storage and endpoints may change actual transfer time.'
    }
]

STYLE = '''<style>
:root{--ink:#172638;--muted:#5b6b7a;--line:#dfe5eb;--accent:#174f82;--paper:#f5f6f8}*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.68 system-ui,-apple-system,Segoe UI,sans-serif}.wrap{width:min(960px,92%);margin:auto;padding:24px 0 54px}nav{font-size:.92rem}.panel,.content{background:#fff;border:1px solid var(--line);border-radius:14px;padding:22px;margin:18px 0}.fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.fields label{display:grid;gap:6px;font-weight:650}.fields input,.fields select{font:inherit;padding:10px;border:1px solid #b8c5d0;border-radius:8px;min-width:0}.fields button{grid-column:1/-1;padding:12px 16px;border:0;border-radius:8px;background:var(--accent);color:#fff;font:inherit;font-weight:700;cursor:pointer}.result{margin-top:14px;padding:14px;background:#eef5fa;border:1px solid #d6e5ee;border-radius:8px;white-space:pre-wrap}.muted{color:var(--muted)}.refs li{margin:6px 0}.callout{background:#fff8e8;border-left:4px solid #bb7410;padding:12px 16px;margin:18px 0}@media(max-width:620px){.fields{grid-template-columns:1fr}.panel,.content{padding:16px}}
</style>'''


def esc(value):
    return html.escape(str(value), quote=True)


def make_page(tool):
    url = f"{SITE}/calculators/{tool['slug']}.html"
    sources = '\n'.join(f'<li><a href="{esc(href)}" rel="noopener noreferrer">{esc(label)}</a></li>' for label, href in tool['sources'])
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{esc(tool['name'])} | Friendly Calculator</title><meta name="description" content="{esc(tool['desc'])}"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="{url}"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/assets/site-shell.css">{STYLE}<meta property="og:type" content="website"><meta property="og:site_name" content="Friendly Calculator"><meta property="og:title" content="{esc(tool['name'])}"><meta property="og:description" content="{esc(tool['desc'])}"><meta property="og:url" content="{url}"><meta property="og:image" content="https://friendlycalculator.in/og-friendly-calculator.png"><meta property="og:image:alt" content="Friendly Calculator — online calculators and practical tools"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{esc(tool['name'])}"><meta name="twitter:description" content="{esc(tool['desc'])}"><meta name="twitter:image" content="https://friendlycalculator.in/og-friendly-calculator.png"><meta name="twitter:image:alt" content="Friendly Calculator — online calculators and practical tools"><script type="application/ld+json">{{"@context":"https://schema.org","@type":"WebApplication","name":"{esc(tool['name'])}","applicationCategory":"EducationalApplication","operatingSystem":"Any","isAccessibleForFree":true,"url":"{url}","description":"{esc(tool['desc'])}"}}</script></head><body><main class="wrap"><nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/calculator/site-directory.html">All calculators</a> / <a href="/calculator/technology-calculators.html">Technology</a> / {esc(tool['name'])}</nav><header><p class="muted">FRIENDLY CALCULATOR · TECHNOLOGY, COMPUTING &amp; AI</p><h1>{esc(tool['name'])}</h1><p>{esc(tool['desc'])}</p></header><section class="panel"><h2>Enter your values</h2><form class="fields" data-calc-kind="{esc(tool['kind'])}">{tool['fields']}<button type="submit">Calculate estimate</button></form><div class="result" data-calc-result aria-live="polite" hidden></div></section><section class="content"><h2>Formula and method</h2><p>{esc(tool['formula'])}</p><h3>Worked example</h3><p>{esc(tool['example'])}</p>{tool['body']}<div class="callout"><strong>Limitations:</strong> {esc(tool['disclaimer'])} Values are processed in your browser; this page does not connect to remote machines or retrieve live infrastructure telemetry.</div><h2>References and source notes</h2><p>Use the linked source to verify its edition, date, scope, units and measurement method before citing or comparing values. These references explain methodology; they do not mean Friendly Calculator has a live partnership or data feed from the listed organizations.</p><ul class="refs">{sources}</ul><p><a href="/calculator/technology-calculators.html">Browse technology calculators</a> · <a href="/calculator/methodology.html">Methodology</a> · <a href="/calculator/disclaimer.html">Disclaimer</a></p></section></main><script src="/assets/hpc-ai-calculators.js" defer></script><script src="/assets/site-shell.js?v=20261201-dynamic-count-v1" defer></script></body></html>'''


def make_card(tool):
    return f'<a class="card" href="/calculators/{tool["slug"]}.html"><h3>{esc(tool["name"])}</h3><p>{esc(tool["card_desc"])}</p><span>Technology, Computing &amp; AI · Open calculator →</span></a>'


def update_hub(path, is_hindi=False):
    text = path.read_text()
    old = text
    # Update hub totals and the three affected section totals in the current technology directory.
    text = re.sub(r'\b191\b', '197', text)
    text = text.replace('Internet &amp; Networking (46)', 'Internet &amp; Networking (47)')
    text = text.replace('Computer &amp; Hardware (88)', 'Computer &amp; Hardware (92)')
    text = text.replace('Computer &amp; Hardware (91)', 'Computer &amp; Hardware (92)')
    text = text.replace('Artificial Intelligence &amp; Machine Learning (8)', 'Artificial Intelligence &amp; Machine Learning (9)')
    text = text.replace('46 calculators.', '47 calculators.')
    text = text.replace('88 calculators.', '92 calculators.')
    text = text.replace('91 calculators.', '92 calculators.')
    text = text.replace('8 calculators.', '9 calculators.')
    groups = {
        'tech-internet-networking': [t for t in TOOLS if t['section'] == 'tech-internet-networking'],
        'tech-computer-hardware': [t for t in TOOLS if t['section'] == 'tech-computer-hardware'],
        'tech-artificial-intelligence-machine-learning': [t for t in TOOLS if t['section'] == 'tech-artificial-intelligence-machine-learning']
    }
    for section_id, tools in groups.items():
        if not tools:
            continue
        pattern = re.compile(r'(<section class="tech-section" id="' + re.escape(section_id) + r'".*?<div class="grid">.*?)(</div></section>)', re.S)
        match = pattern.search(text)
        if not match:
            raise RuntimeError(f'Could not find technology hub section {section_id} in {path}')
        cards = ''.join(
            make_card(tool) for tool in tools
            if f'href="/calculators/{tool["slug"]}.html"' not in match.group(1)
        )
        text = text[:match.start()] + match.group(1) + cards + match.group(2) + text[match.end():]
    if is_hindi:
        links = ''.join(f'<a href="/calculators/{t["slug"]}.html">{esc(t["name"])}</a>' for t in TOOLS)
        block = '<div class="quick-links" id="hpc-ai-infrastructure"><h2>वैश्विक HPC, सर्वर, नेटवर्क और AI इन्फ्रास्ट्रक्चर</h2><p>ये browser-based estimates और dated benchmark methods हैं; website किसी remote supercomputer, server या network से live जुड़ी नहीं है।</p>' + links + '<p><a href="https://top500.org/" rel="noopener noreferrer">TOP500 official list</a> · <a href="https://top500.org/lists/green500/" rel="noopener noreferrer">Green500 editions</a></p></div>'
    else:
        links = ''.join(f'<a href="/calculators/{t["slug"]}.html">{esc(t["name"])}</a>' for t in TOOLS)
        block = '<div class="quick-links" id="hpc-ai-infrastructure"><h2>HPC, supercomputers, servers, networks &amp; AI infrastructure</h2><p>Explore six browser-based estimates plus dated benchmark references. These pages do not connect to remote machines or provide a live global inventory.</p>' + links + '<p><a href="https://top500.org/" rel="noopener noreferrer">TOP500 official list</a> · <a href="https://top500.org/lists/green500/" rel="noopener noreferrer">Green500 editions</a></p></div>'
    if 'id="hpc-ai-infrastructure"' not in text:
        marker = '</div><section class="tools-panel">'
        if marker not in text:
            raise RuntimeError(f'Could not find quick-links insertion point in {path}')
        text = text.replace(marker, '</div>' + block + '<section class="tools-panel">', 1)
    if text != old:
        path.write_text(text)


def main():
    OUT.mkdir(exist_ok=True)
    for tool in TOOLS:
        (OUT / f"{tool['slug']}.html").write_text(make_page(tool))
    additions_file = ROOT / 'assets/calculator-search-index-additions.json'
    entries = json.loads(additions_file.read_text())
    for tool in TOOLS:
        url = f"/calculators/{tool['slug']}.html"
        entry = {'name': tool['name'], 'url': url, 'category': 'Technology, Computing & AI', 'keywords': tool['keywords'], 'description': tool['desc']}
        entries = [item for item in entries if item.get('url') != url]
        target = entry['name'].lower()
        insert_at = next((index for index, item in enumerate(entries) if item.get('name', '').lower() > target), len(entries))
        entries.insert(insert_at, entry)
    additions_file.write_text(json.dumps(entries, ensure_ascii=False, indent=2) + '\n')
    update_hub(ROOT / 'calculator/technology-calculators.html')
    update_hub(ROOT / 'hi/calculator/technology-calculators.html', is_hindi=True)
    print(f'Generated {len(TOOLS)} infrastructure calculators, updated search additions, and linked both technology hubs.')

if __name__ == '__main__':
    main()
