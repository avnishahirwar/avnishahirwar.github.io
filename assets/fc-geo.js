(function () {
  'use strict';

  var countryKey = 'fc-preferred-country';
  var hubs = { IN: '/in/', US: '/us/', GB: '/uk/', CA: '/ca/', AU: '/au/', AE: '/ae/', SA: '/sa/', BD: '/international/bangladesh/', BR: '/international/brazil/', ES: '/international/spain/' };
  var names = { IN: 'India', US: 'United States', GB: 'United Kingdom', CA: 'Canada', AU: 'Australia', AE: 'United Arab Emirates', SA: 'Saudi Arabia', BD: 'Bangladesh', BR: 'Brazil', ES: 'Spain', CN: 'China' };
  var selectedCountry = '';

  function initialCountry() {
    try {
      var saved = localStorage.getItem(countryKey);
      if (/^[A-Z]{2}$/.test(saved || '')) return saved;
    } catch (_) {}
    try {
      var region = new Intl.Locale(navigator.language).region;
      if (region && /^[A-Z]{2}$/.test(region)) return region;
    } catch (_) {}
    try {
      var timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (timezone === 'Asia/Kolkata' || timezone === 'Asia/Calcutta') return 'IN';
    } catch (_) {}
    return '';
  }

  function displayName(code) {
    if (names[code]) return names[code];
    try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code; }
    catch (_) { return code; }
  }

  function addLink(parent, label, url) {
    var link = document.createElement('a');
    link.href = url;
    link.textContent = label;
    parent.appendChild(link);
  }

  function render() {
    var india = document.getElementById('top-20-calculators');
    var world = document.getElementById('world-top-20-calculators');
    if (!india || !world) return;
    india.hidden = selectedCountry !== 'IN';
    world.hidden = true;

    var panel = document.getElementById('fc-local-tools');
    if (!panel) {
      panel = document.createElement('section');
      panel.id = 'fc-local-tools';
      panel.className = 'fc-local-tools';
      panel.setAttribute('aria-labelledby', 'fc-local-tools-title');
      india.parentNode.insertBefore(panel, india);
    }
    panel.replaceChildren();
    var heading = document.createElement('h2');
    heading.id = 'fc-local-tools-title';
    heading.textContent = selectedCountry ? 'Calculators for ' + displayName(selectedCountry) : 'Choose your country';
    panel.appendChild(heading);
    var description = document.createElement('p');
    description.textContent = selectedCountry
      ? 'Country is suggested from your browser settings or your saved selection, not your physical location.'
      : 'Choose your country to see relevant tools. Your browser did not provide a country.';
    panel.appendChild(description);
    var label = document.createElement('label');
    label.htmlFor = 'fc-home-country';
    label.textContent = 'Choose your country';
    panel.appendChild(label);
    var select = document.createElement('select');
    select.id = 'fc-home-country';
    var placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Select a country';
    select.appendChild(placeholder);
    'IN US GB CA AU AE SA DE FR BR MX ID PH NG ZA PK BD ES JP CN RU TR KR VN AR CL CO SG NZ CH MY IE IT NL PT PL SE NO DK KE NP IL EG QA KW OM'.split(' ').forEach(function (code) {
      var option = document.createElement('option');
      option.value = code;
      option.textContent = displayName(code);
      select.appendChild(option);
    });
    select.value = selectedCountry;
    select.addEventListener('change', function () {
      if (window.FCLocale && window.FCLocale.setCountry) window.FCLocale.setCountry(select.value);
    });
    panel.appendChild(select);
    var links = document.createElement('div');
    links.className = 'fc-local-tools-links';
    if (hubs[selectedCountry]) addLink(links, 'Open ' + displayName(selectedCountry) + ' calculators', hubs[selectedCountry]);
    else if (selectedCountry) {
      var note = document.createElement('p');
      note.textContent = 'A dedicated country hub is not available yet. These general tools do not apply local tax or legal rules.';
      panel.appendChild(note);
    }
    addLink(links, 'Basic calculator', '/calculators/basic-calculator.html');
    addLink(links, 'Percentage calculator', '/calculators/percentage-calculator.html');
    addLink(links, 'Age calculator', '/calculators/age-calculator.html');
    panel.appendChild(links);
  }

  selectedCountry = initialCountry();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
  window.addEventListener('fc:localechange', function () {
    selectedCountry = initialCountry();
    render();
  });
  window.addEventListener('storage', function (event) {
    if (event.key === countryKey) {
      selectedCountry = /^[A-Z]{2}$/.test(event.newValue || '') ? event.newValue : initialCountry();
      render();
    }
  });
})();
