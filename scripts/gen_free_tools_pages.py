#!/usr/bin/env python3
"""Generate /free-tools/ category pages (English) for Friendly Calculator,
patch the Hindi hub with category links + India-gov section, and add the
new URLs to sitemap.xml and sitemap-en.xml. Idempotent: skips existing files.
Every tool URL below was verified via web search on 2026-12-07.
"""
import html as H
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "free-tools")
BASE = "https://friendlycalculator.in"
HUB = BASE + "/free-tools/"
TODAY = "2026-12-07"

# (slug, en_title_h1, en_title, meta_desc, [(name,url,tier,platform,oneline)])
CATS = [
 ("ai-chatbots", "Free AI Chatbots & Assistants",
  "Free AI Chatbots and Assistants (2026) | Friendly Calculator",
  "Verified free AI assistants: ChatGPT, Google Gemini, Claude, Perplexity, Hugging Face and GitHub Copilot Free, with official links, free-tier limits and platforms.",
  [("ChatGPT", "https://chatgpt.com/", "Free plan", "Web, Android, iOS",
    "General-purpose AI chat for writing, learning and quick answers; free plan has daily usage limits."),
   ("Google Gemini", "https://gemini.google.com/", "Free plan", "Web, Android, iOS",
    "Google's assistant that works with a Google account, handles images and documents, and answers well in Hindi."),
   ("Claude", "https://claude.ai/", "Free plan", "Web, Android, iOS",
    "Strong at long documents and clear writing; the free plan allows a limited number of messages per day."),
   ("Perplexity", "https://www.perplexity.ai/", "Free plan", "Web, Android, iOS",
    "AI answer engine that cites its sources — useful for research and fact-checking."),
   ("Hugging Face", "https://huggingface.co/", "Free account", "Web",
    "Open-source AI models, datasets and Spaces for learning and running models in your own projects."),
   ("GitHub Copilot Free", "https://github.com/features/copilot", "Free tier", "VS Code, JetBrains, Web",
    "AI code completions and chat inside your editor; the free tier includes a monthly completion and chat limit.")]),
 ("office-docs", "Free Office Suites & Documents",
  "Free Office Suites: Docs, Sheets and Slides (2026) | Friendly Calculator",
  "Free office software verified from official sites: Google Docs, Sheets and Slides, LibreOffice, Notion and ONLYOFFICE — what each free plan includes.",
  [("Google Docs, Sheets, Slides", "https://docs.google.com/", "Free (15 GB storage)", "Web, Android, iOS",
    "The easiest office suite with real-time collaboration and 15 GB of free Google storage."),
   ("LibreOffice", "https://www.libreoffice.org/", "Open source", "Windows, macOS, Linux",
    "Full installable office suite — Writer, Calc, Impress — no internet needed and no cost."),
   ("Notion", "https://www.notion.com/", "Free plan", "Web, Windows, macOS, Android, iOS",
    "Notes, tasks and databases in one place; the personal free plan is enough for most users."),
   ("ONLYOFFICE", "https://www.onlyoffice.com/", "Free plan", "Web, Windows, Linux, Android, iOS",
    "Document editor with good Word/Excel file compatibility and a self-hostable free option.")]),
 ("design-photo-video", "Free Design, Photo & Graphics Tools",
  "Free Design, Photo and Graphics Tools (2026) | Friendly Calculator",
  "Verified free design software: Canva, Figma, GIMP, Photopea, Blender, DaVinci Resolve, Krita and Inkscape with official links and free-tier notes.",
  [("Canva", "https://www.canva.com/", "Free plan", "Web, Android, iOS",
    "Posters, social posts and presentations without design training; the free plan has plenty of templates."),
   ("Figma", "https://www.figma.com/", "Free plan", "Web, Desktop",
    "App and website design; the free plan allows a limited number of files and projects."),
   ("GIMP", "https://www.gimp.org/", "Open source", "Windows, macOS, Linux",
    "Photoshop-style open-source image editor — completely free and offline."),
   ("Photopea", "https://www.photopea.com/", "Free in browser", "Web",
    "Browser-based photo editor that even opens PSD files — nothing to install."),
   ("Blender", "https://www.blender.org/", "Open source", "Windows, macOS, Linux",
    "3D modelling, animation and video editing at studio level, fully open source."),
   ("DaVinci Resolve", "https://www.blackmagicdesign.com/products/davinciresolve", "Free version", "Windows, macOS, Linux",
    "Professional video editing and colour grading; the free version covers most needs."),
   ("Krita", "https://krita.org/", "Open source", "Windows, macOS, Linux, Android",
    "Professional free digital-painting program made by artists."),
   ("Inkscape", "https://inkscape.org/", "Open source", "Windows, macOS, Linux",
    "Free and open-source vector graphics editor (SVG) for illustrations and logos.")]),
 ("developer-tools", "Free Developer Tools",
  "Free Developer Tools (2026) | Friendly Calculator",
  "Verified free programming tools from official sites: VS Code, GitHub, Git, Python, Node.js, Docker, Postman, Hoppscotch and PostgreSQL.",
  [("Visual Studio Code", "https://code.visualstudio.com/", "Free", "Windows, macOS, Linux, Web",
    "The most popular free code editor with thousands of extensions — light and fast."),
   ("GitHub", "https://github.com/", "Free plan", "Web, Desktop, CLI",
    "Code hosting, version control and collaboration; the free plan includes unlimited public and private repositories."),
   ("Git", "https://git-scm.com/", "Open source", "Windows, macOS, Linux",
    "The free and open-source version-control system every developer uses."),
   ("Python", "https://www.python.org/", "Open source", "Windows, macOS, Linux",
    "The official home of the Python programming language — free to download and learn."),
   ("Node.js", "https://nodejs.org/", "Open source", "Windows, macOS, Linux",
    "Free, open-source JavaScript runtime for servers, web apps and command-line tools."),
   ("Docker", "https://www.docker.com/", "Free for personal use", "Windows, macOS, Linux",
    "Containers that run an app the same way on any computer; personal use is free."),
   ("Postman", "https://www.postman.com/", "Free plan", "Web, Windows, macOS, Linux",
    "The widely used platform for building and testing APIs; the free plan covers individual developers."),
   ("Hoppscotch", "https://hoppscotch.io/", "Open source", "Web",
    "Lightweight open-source API tester that runs entirely in the browser — an open Postman alternative."),
   ("PostgreSQL", "https://www.postgresql.org/", "Open source", "Windows, macOS, Linux",
    "The free, reliable open-source database behind many of the world's largest apps.")]),
 ("education-learning", "Free Education & Courses",
  "Free Education, Courses and Learning (2026) | Friendly Calculator",
  "Verified free learning platforms: Khan Academy, MIT OpenCourseWare, NPTEL, SWAYAM, freeCodeCamp, Duolingo, Wikipedia, Project Gutenberg and more.",
  [("Khan Academy", "https://www.khanacademy.org/", "Always free", "Web, Android, iOS",
    "Maths, science and exam preparation — free forever, available in Hindi too."),
   ("MIT OpenCourseWare", "https://ocw.mit.edu/", "Always free", "Web",
    "Virtually all MIT course content, published openly for the whole world."),
   ("NPTEL", "https://nptel.ac.in/", "Free courses", "Web, Android",
    "Learn free from the IITs and IISc; optional certification exams cost extra."),
   ("SWAYAM", "https://swayam.gov.in/", "Free courses", "Web, Android",
    "Government of India's free platform for school to post-graduate courses."),
   ("freeCodeCamp", "https://www.freecodecamp.org/", "Always free", "Web",
    "Complete free web-development curriculum with certifications, run by an NGO."),
   ("Coursera (Audit)", "https://www.coursera.org/", "Free audit", "Web, Android, iOS",
    "University courses; the audit option gives free access to lectures, certificates are paid."),
   ("edX", "https://www.edx.org/", "Free audit", "Web, Android, iOS",
    "MIT, Harvard and more; many courses can be audited free."),
   ("OpenLearn", "https://www.open.edu/openlearn/", "Always free", "Web",
    "Thousands of free courses from The Open University with free badges."),
   ("Duolingo", "https://www.duolingo.com/", "Free plan", "Web, Android, iOS",
    "The world's most popular way to learn languages — 100% free with optional ads."),
   ("Wikipedia", "https://www.wikipedia.org/", "Free encyclopedia", "Web, Apps",
    "The free encyclopedia in hundreds of languages, written and maintained by volunteers."),
   ("Project Gutenberg", "https://www.gutenberg.org/", "Free library", "Web, ePub, Kindle",
    "Over 75,000 free eBooks — no fees, no registration, no ads.")]),
 ("finance-accounting", "Free Finance & Accounting Tools",
  "Free Finance and Accounting Tools (2026) | Friendly Calculator",
  "Verified free accounting software and calculators: Wave, GnuCash, Zoho Books free plan and Friendly Calculator's own free finance tools.",
  [("Wave", "https://www.waveapps.com/", "Free plan", "Web, Android, iOS",
    "Free accounting, invoicing and receipts for small businesses; revenue comes from paid services."),
   ("GnuCash", "https://www.gnucash.org/", "Open source", "Windows, macOS, Linux, Android",
    "Desktop accounting software, fully open source and offline."),
   ("Zoho Books", "https://www.zoho.com/books/", "Free plan", "Web, Android, iOS",
    "Accounting for small businesses; the free plan allows limited invoices per month."),
   ("Friendly Calculator — Finance", BASE + "/calculator/finance-calculators.html", "Free", "Web",
    "EMI, SIP, GST, income-tax and interest calculators — free, right on this site.")]),
 ("security-privacy", "Free Security & Privacy Tools",
  "Free Security and Privacy Tools (2026) | Friendly Calculator",
  "Verified free security software: Bitwarden, KeePassXC, Proton Mail, Malwarebytes Free and Signal — official links and free-tier limits.",
  [("Bitwarden", "https://bitwarden.com/", "Free plan / Open source", "Web, all platforms",
    "Open-source password manager; the free plan has unlimited passwords and devices."),
   ("KeePassXC", "https://keepassxc.org/", "Open source", "Windows, macOS, Linux",
    "Completely offline password vault — your data stays on your computer."),
   ("Proton Mail", "https://proton.me/mail", "Free plan", "Web, Android, iOS",
    "Encrypted email; the free account includes 1 GB of storage."),
   ("Malwarebytes Free", "https://www.malwarebytes.com/", "Free version", "Windows, macOS, Android, iOS",
    "Free malware scanning; real-time protection is part of the paid plan."),
   ("Signal", "https://signal.org/", "Free / Open source", "Android, iOS, Desktop",
    "Private messenger with state-of-the-art end-to-end encryption — free and open source."),
   ("Telegram", "https://telegram.org/", "Free / Open API", "All platforms, Web",
    "Cloud-synced messenger with free chats, large groups, calls and channels.")]),
 ("hosting-cloud", "Free Hosting & Cloud",
  "Free Hosting and Cloud Tiers (2026) | Friendly Calculator",
  "Verified free hosting: GitHub Pages, Cloudflare, Vercel Hobby, Netlify Free, Supabase and Google Sites — official links and what each free tier includes.",
  [("GitHub Pages", "https://pages.github.com/", "Free", "Static sites",
    "Host static websites free with a custom domain and HTTPS — this very site runs on it."),
   ("Cloudflare", "https://www.cloudflare.com/", "Free plan", "Global network",
    "Free SSL, CDN, DNS and DDoS protection for your site."),
   ("Vercel", "https://vercel.com/", "Hobby plan (free)", "Frontend + serverless",
    "Deploy frontends and serverless functions free for personal, non-commercial use."),
   ("Netlify", "https://www.netlify.com/", "Free plan", "Static + functions",
    "Deploy from Git with free HTTPS and generous bandwidth for static sites."),
   ("Supabase", "https://supabase.com/", "Free plan", "Backend as a service",
    "Open-source Firebase alternative — Postgres database, auth and storage on a free tier."),
   ("Google Sites", "https://sites.google.com/", "Free", "Web",
    "Build and host simple websites free with a Google account — no hosting fees.")]),
 ("productivity-automation", "Free Productivity & Automation",
  "Free Productivity and Automation Tools (2026) | Friendly Calculator",
  "Verified free productivity apps: Trello, Zoom, Google Drive, Todoist, n8n, Zapier and IFTTT — official links and free-plan limits.",
  [("Google Drive", "https://drive.google.com/", "Free (15 GB)", "Web, Android, iOS, Desktop",
    "Secure cloud storage with 15 GB free for file sharing and backups."),
   ("Trello", "https://trello.com/", "Free plan", "Web, Android, iOS",
    "Visual boards, lists and cards to organise projects; free for up to 10 collaborators."),
   ("Zoom", "https://zoom.us/", "Basic (free)", "All platforms, Web",
    "Free video meetings for up to 100 participants with a 40-minute group-meeting limit."),
   ("Todoist", "https://www.todoist.com/", "Free plan", "All platforms, Web",
    "Tasks and reminders; the free plan has limited projects and filters."),
   ("n8n", "https://n8n.io/", "Open source", "Self-hosted, Cloud",
    "Open-source workflow automation you can run on your own server without limits."),
   ("Zapier", "https://zapier.com/", "Free plan", "Web",
    "Connect two apps so work happens automatically; the free plan has limited tasks per month."),
   ("IFTTT", "https://ifttt.com/", "Free plan", "Web, Android, iOS",
    "Simple if-this-then-that automations; free with limited applets.")]),
 ("media-audio-video", "Free Media, Audio & Video Tools",
  "Free Media, Audio and Video Tools (2026) | Friendly Calculator",
  "Verified free media software: OBS Studio, Audacity, HandBrake, VLC, Kdenlive and Shotcut — official links, all open source.",
  [("OBS Studio", "https://obsproject.com/", "Open source", "Windows, macOS, Linux",
    "The most trusted free tool for screen recording and live streaming."),
   ("Audacity", "https://www.audacityteam.org/", "Open source", "Windows, macOS, Linux",
    "Audio recording and editing for podcasts and cleaning up voice tracks."),
   ("HandBrake", "https://handbrake.fr/", "Open source", "Windows, macOS, Linux",
    "Shrink video file sizes and convert formats for free."),
   ("VLC", "https://www.videolan.org/vlc/", "Open source", "All platforms",
    "Plays almost every media format, completely ad-free."),
   ("Kdenlive", "https://kdenlive.org/", "Open source", "Windows, macOS, Linux",
    "KDE's free non-linear video editor with multi-track timeline and effects."),
   ("Shotcut", "https://shotcut.org/", "Open source", "Windows, macOS, Linux",
    "Free, cross-platform, open-source video editor with wide format support.")]),
 ("web-knowledge", "Free Web, Knowledge & Open Source",
  "Free Web, Knowledge and Open-Source Platforms (2026) | Friendly Calculator",
  "Verified free knowledge and open-source platforms: Mozilla Firefox, Ubuntu, OpenStreetMap, Internet Archive and the Wayback Machine.",
  [("Mozilla Firefox", "https://www.firefox.com/", "Free / Open source", "Windows, macOS, Linux, Android, iOS",
    "The independent, privacy-focused browser backed by non-profit Mozilla."),
   ("Ubuntu", "https://ubuntu.com/", "Free / Open source", "Desktop, Server, IoT",
    "The free Linux operating system — free to download, use and share."),
   ("OpenStreetMap", "https://www.openstreetmap.org/", "Free / Open data", "Web, API",
    "A map of the whole world created by volunteers, free to use under an open license."),
   ("Internet Archive", "https://archive.org/", "Free non-profit", "Web",
    "A digital library with free universal access to texts, movies, music and software."),
   ("Wayback Machine", "https://web.archive.org/", "Free", "Web",
    "A digital archive of the web — see how any website looked in the past.")]),
 ("india-gov-services", "Free Government Digital Services (India)",
  "Free Government Digital Services in India (2026) | Friendly Calculator",
  "Official free Government of India digital services: DigiLocker, UMANG, income-tax e-filing, UIDAI, EPFO, GST portal, PM-Kisan, PM Vishwakarma, Udyam and MyGov.",
  [("DigiLocker", "https://www.digilocker.gov.in/", "Free (Govt of India)", "Web, Android, iOS",
    "Store and instantly verify government documents — Aadhaar, licences, marksheets and more."),
   ("UMANG", "https://web.umang.gov.in/", "Free (Govt of India)", "Web, Android, iOS",
    "One app for pan-India e-gov services — EPFO, PAN, DigiLocker documents and more."),
   ("Income Tax e-Filing", "https://www.incometax.gov.in/", "Free (Govt of India)", "Web",
    "The official portal for filing income-tax returns and related services."),
   ("UIDAI (Aadhaar)", "https://uidai.gov.in/", "Free (Govt of India)", "Web",
    "Official authority for Aadhaar enrolment, updates and verification services."),
   ("EPFO", "https://www.epfo.gov.in/", "Free (Govt of India)", "Web, UMANG",
    "Activate UAN, view passbook, check PF balance and file claims online."),
   ("GST Portal", "https://www.gst.gov.in/", "Free (Govt of India)", "Web",
    "The official GST portal for registration, returns, ledgers and refunds."),
   ("PM-Kisan", "https://pmkisan.gov.in/", "Free (Govt of India)", "Web",
    "Income support of Rs 6,000 a year for farmers — registration and beneficiary status."),
   ("PM Vishwakarma", "https://pmvishwakarma.gov.in/", "Free (Govt of India)", "Web",
    "Registration and support for traditional artisans and craftspeople."),
   ("Udyam Registration", "https://udyamregistration.gov.in/", "Free (Govt of India)", "Web",
    "The official MSME registration portal for micro and small enterprises."),
   ("MyGov", "https://www.mygov.in/", "Free (Govt of India)", "Web, Android, iOS",
    "The Government of India's citizen-engagement platform for governance participation.")]),
]

CSS = """:root{--navy:#101c2c;--navy2:#1b3047;--gold:#d8bd82;--ink:#172638;--muted:#596b7c;--line:#e0e5ea;--paper:#f5f6f8}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.7 system-ui,-apple-system,'Segoe UI',sans-serif}
.wrap{width:min(900px,92%);margin:auto}.top{background:var(--navy);color:#fff;padding:14px 0}
.brand{font-weight:850;letter-spacing:.06em;color:#fff;text-decoration:none}.brand b{color:var(--gold)}
.crumb{font-size:.85rem;color:#dce5ed;margin-top:4px}.crumb a{color:#dce5ed}
h1{font-size:clamp(1.6rem,4vw,2.3rem);line-height:1.2;margin:26px 0 8px}.lede{color:var(--muted);margin:0 0 8px}
.tool{background:#fff;border:1px solid var(--line);border-radius:12px;padding:16px 18px;margin:14px 0}
.tool h2{font-size:1.08rem;margin:0 0 4px}.tool h2 a{color:var(--navy);text-decoration:none}.tool h2 a:hover{text-decoration:underline}
.tag{display:inline-block;background:#eef4ee;color:#1d6b38;border:1px solid #cfe6d4;border-radius:20px;padding:1px 10px;font-size:.78rem;font-weight:700;margin-left:6px;vertical-align:middle}
.plat{color:var(--muted);font-size:.85rem;margin:2px 0 6px}
.tool p{margin:0;color:#33414e}
.note{background:#fff;border:1px dashed var(--line);border-radius:12px;padding:14px 18px;margin:20px 0;color:var(--muted);font-size:.92rem}
.foot{border-top:1px solid var(--line);margin-top:26px;padding:18px 0 40px;color:var(--muted);font-size:.9rem}
.foot a{color:var(--navy)}"""


def page(slug, cat):
    _slug, name, title, desc, tools = cat
    url = f"{BASE}/free-tools/{slug}.html"
    rows = []
    for t_name, t_url, tier, plat, line in tools:
        rows.append(
            f'<div class="tool"><h2><a href="{t_url}" rel="noopener" target="_blank">{H.escape(t_name)}</a>'
            f'<span class="tag">{H.escape(tier)}</span></h2>'
            f'<div class="plat">Official site: {H.escape(t_url.replace("https://", "").rstrip("/"))} &middot; Platform: {H.escape(plat)}</div>'
            f'<p>{H.escape(line)}</p></div>')
    ld = json.dumps({
        "@context": "https://schema.org",
        "@graph": [
            {"@type": "CollectionPage", "name": name + " — free tools", "url": url},
            {"@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "Home", "item": BASE + "/"},
                {"@type": "ListItem", "position": 2, "name": "Free Tools", "item": HUB},
                {"@type": "ListItem", "position": 3, "name": name, "item": url}]},
        ]}, ensure_ascii=False)
    return f"""<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="google-adsense-account" content="ca-pub-7201974268016404">
<title>{H.escape(title)}</title>
<meta name="description" content="{H.escape(desc)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="en" href="{url}">
<link rel="alternate" hreflang="hi" href="{HUB}">
<link rel="alternate" hreflang="x-default" href="{url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Friendly Calculator">
<meta property="og:title" content="{H.escape(title)}">
<meta property="og:description" content="{H.escape(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE}/og-friendly-calculator.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{H.escape(title)}">
<meta name="twitter:description" content="{H.escape(desc)}">
<meta name="twitter:image" content="{BASE}/og-friendly-calculator.png">
<script type="application/ld+json">{ld}</script>
<style>{CSS}</style>
</head><body>
<div class="top"><div class="wrap"><a class="brand" href="/">FRIENDLY <b>CALCULATOR</b></a>
<div class="crumb"><a href="/">Home</a> &rsaquo; <a href="{HUB}">Free Tools</a> &rsaquo; {H.escape(name)}</div></div></div>
<div class="wrap">
<h1>{H.escape(name)} — all free, all verified</h1>
<p class="lede">{H.escape(desc)}</p>
{''.join(rows)}
<div class="note">Free tiers change often — always confirm current limits on the official site linked above. This page lists only tools whose official websites were verified; nothing here is sponsored. For free calculators (EMI, GST, tax and more), see our <a href="/calculator/site-directory.html">calculator directory</a>.</div>
<div class="foot">Part of the <a href="{HUB}">Free Tools directory</a> &middot; <a href="/">Friendly Calculator home</a> &middot; Updated {TODAY}</div>
</div>
</body></html>"""


def main():
    made = []
    for cat in CATS:
        slug = cat[0]
        p = os.path.join(OUT, slug + ".html")
        if not os.path.exists(p):
            with open(p, "w", encoding="utf-8") as f:
                f.write(page(slug, cat))
            made.append(slug)

    # ---- patch Hindi hub: category page links + India-gov section ----
    hp = os.path.join(OUT, "index.html")
    hub = open(hp, encoding="utf-8").read()
    if "/free-tools/india-gov-services.html" not in hub:
        links = "".join(
            f'<li><a href="{BASE}/free-tools/{c[0]}.html">{H.escape(c[1])}</a> — {len(c[4])} tools</li>'
            for c in CATS)
        gov_rows = "".join(
            f'<div class="tool"><h2><a href="{t[1]}" rel="noopener" target="_blank">{H.escape(t[0])}</a>'
            f'<span class="tag">{H.escape(t[2])}</span></h2><p>{H.escape(t[4])}</p></div>'
            for t in CATS[-1][4])
        inject = f"""
<h2>11. भारत सरकार की फ्री डिजिटल सेवाएँ</h2>
<div class="cat-note">ये सभी आधिकारिक सरकारी पोर्टल हैं — बिल्कुल फ्री। विस्तृत अंग्रेज़ी पेज: <a href="{BASE}/free-tools/india-gov-services.html">India government digital services</a>।</div>
{gov_rows}
<h2>श्रेणी-वार विस्तृत पन्ने (अंग्रेज़ी में)</h2>
<ul>{links}</ul>
"""
        hub = hub.replace('<h2>यह लिस्ट कैसे बनाई गई', inject + '<h2>यह लिस्ट कैसे बनाई गई', 1)
        open(hp, "w", encoding="utf-8").write(hub)

    # ---- sitemaps ----
    for sm in ("sitemap.xml", "sitemap-en.xml"):
        p = os.path.join(ROOT, sm)
        s = open(p, encoding="utf-8").read()
        add = ""
        for cat in CATS:
            slug = cat[0]
            u = f"{BASE}/free-tools/{slug}.html"
            if u not in s:
                entry = f'<url><loc>{u}</loc><lastmod>{TODAY}</lastmod></url>'
                add += entry
        if add:
            s = s.replace("</urlset>", add + "</urlset>")
            open(p, "w", encoding="utf-8").write(s)

    print(json.dumps({"pages_created": made, "total_tools": sum(len(c[4]) for c in CATS),
                      "categories": len(CATS)}, indent=1))


if __name__ == "__main__":
    main()
