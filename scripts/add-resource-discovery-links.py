from pathlib import Path

root = Path('/home/ubuntu/friendlycalculator-repo')

# Homepage: advertise the resource hub in the initial HTML and expose RSS discovery.
for rel, language, block in [
    ('index.html', 'en', '''<section class="home-learning fc-resource-hub" aria-labelledby="fc-resource-hub-title">
<h2 id="fc-resource-hub-title">Extensions, plugins, API and calculator resources</h2>
<p>Find official Friendly Calculator connection options in one place. Users can open the browser extension guide, connect the MCP/plugin resources, use the documented API, subscribe to RSS updates or open the MCA health calculator.</p>
<p><a href="/integrations/"><strong>Open the integrations directory</strong></a> · <a href="/extension/">Browser extension</a> · <a href="/calculator/api.html">REST API</a> · <a href="/rss.xml">RSS feed</a> · <a href="/calculators/mca-calculator.html">MCA Calculator</a></p>
</section>

'''),
    ('hi/index.html', 'hi', '''<section class="home-learning fc-resource-hub" aria-labelledby="fc-resource-hub-title">
<h2 id="fc-resource-hub-title">एक्सटेंशन, प्लगइन, API और कैलकुलेटर संसाधन</h2>
<p>Friendly Calculator के सभी connection options एक जगह पाएँ। ब्राउज़र एक्सटेंशन, MCP/plugin resources, documented API, RSS updates और MCA health calculator के official links यहाँ से खोलें।</p>
<p><a href="/hi/integrations/"><strong>एकीकरण निर्देशिका खोलें</strong></a> · <a href="/hi/extension/">ब्राउज़र एक्सटेंशन</a> · <a href="/hi/calculator/api.html">REST API</a> · <a href="/rss.xml">RSS फ़ीड</a> · <a href="/hi/calculators/mca-calculator.html">MCA कैलकुलेटर</a></p>
</section>

'''),
]:
    path = root / rel
    text = path.read_text()
    marker = '<section class="home-note fc-home-faq"' if rel == 'index.html' else '</main><script'
    if 'fc-resource-hub' not in text:
        assert marker in text, f'{marker} missing in {rel}'
        text = text.replace(marker, block + marker, 1)
    rss = '<link rel="alternate" type="application/rss+xml" title="Friendly Calculator: New Calculators and News" href="/rss.xml">'
    if rss not in text:
        head_marker = '<link rel="canonical"'
        pos = text.find(head_marker)
        assert pos >= 0, f'canonical missing in {rel}'
        line_end = text.find('\n', pos)
        text = text[:line_end + 1] + rss + '\n' + text[line_end + 1:]
    path.write_text(text)

# Integration directory: make RSS and MCA discoverable alongside API/extension/MCP links.
for rel, section in [
    ('integrations/index.html', '''<section aria-labelledby="calculator-resources">
<h2 id="calculator-resources">Calculator pages and RSS updates</h2>
<p class="section-intro">Users can open the health calculator and subscribe to public updates without creating an account. Each link points to a crawlable Friendly Calculator page or feed.</p>
<div class="grid">
<article class="card"><h3>MCA Calculator</h3><p>Open the English MCA health calculator. It is an informational arithmetic tool, not a diagnosis or a substitute for clinical care.</p><div class="links"><a href="/calculators/mca-calculator.html">Open MCA Calculator</a><a href="/hi/calculators/mca-calculator.html">हिन्दी संस्करण</a></div></article>
<article class="card"><h3>RSS feeds</h3><p>Subscribe to new calculators and Friendly Calculator news in an RSS reader.</p><div class="links"><a href="/rss.xml">New calculators RSS</a><a href="/news/rss.xml">News RSS</a></div></article>
</div>
</section>

'''),
    ('hi/integrations/index.html', '''<section aria-labelledby="calculator-resources">
<h2 id="calculator-resources">कैलकुलेटर पेज और RSS अपडेट</h2>
<p class="section-intro">User बिना account बनाए health calculator खोल सकते हैं और public updates subscribe कर सकते हैं। ये official crawlable pages और feeds हैं।</p>
<div class="grid">
<article class="card"><h3>MCA कैलकुलेटर</h3><p>हिन्दी MCA health calculator खोलें। यह जानकारी और arithmetic tool है; diagnosis या clinical care का विकल्प नहीं है।</p><div class="links"><a href="/hi/calculators/mca-calculator.html">MCA कैलकुलेटर खोलें</a><a href="/calculators/mca-calculator.html">English version</a></div></article>
<article class="card"><h3>RSS फ़ीड</h3><p>नए calculators और Friendly Calculator news को RSS reader में subscribe करें।</p><div class="links"><a href="/rss.xml">New calculators RSS</a><a href="/news/rss.xml">News RSS</a></div></article>
</div>
</section>

'''),
]:
    path = root / rel
    text = path.read_text()
    if 'id="calculator-resources"' not in text:
        marker = '<section aria-labelledby="api">'
        assert marker in text, f'{marker} missing in {rel}'
        text = text.replace(marker, section + marker, 1)
    path.write_text(text)

print('Resource discovery links updated.')
