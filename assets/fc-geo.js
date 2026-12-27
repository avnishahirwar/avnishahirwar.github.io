(function () {
  'use strict';

  var hubs = { IN: '/in/', US: '/us/', GB: '/uk/', CA: '/ca/', AU: '/au/', AE: '/ae/', SA: '/sa/', BD: '/international/bangladesh/', BR: '/international/brazil/', ES: '/international/spain/', DE: '/international/germany/', ID: '/international/indonesia/', MX: '/international/mexico/', CN: '/international/china/', SG: '/international/singapore/' };
  var countries = ('AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ ' +
    'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR ' +
    'GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP ' +
    'KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ ' +
    'NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ ' +
    'TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW').split(' ');
  var names = { IN: 'India', US: 'United States', GB: 'United Kingdom', CA: 'Canada', AU: 'Australia', AE: 'United Arab Emirates', SA: 'Saudi Arabia', BD: 'Bangladesh', BR: 'Brazil', ES: 'Spain', CN: 'China' };
  var selectedCountry = countryFromUrl();
  var explicitCountry = !!selectedCountry;

  function countryFromUrl() {
    var value = new URLSearchParams(window.location.search).get('country');
    value = value ? value.toUpperCase() : '';
    return countries.indexOf(value) !== -1 ? value : '';
  }
  function browserCountry() {
    try {
      var region = new Intl.Locale(navigator.language).region;
      if (countries.indexOf(region) !== -1) return region;
    } catch (_) {}
    try {
      var timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (timezone === 'Asia/Kolkata' || timezone === 'Asia/Calcutta') return 'IN';
    } catch (_) {}
    return '';
  }
  function setUrl(code, push) {
    var url = new URL(window.location.href);
    url.searchParams.set('country', code.toLowerCase());
    window.history[push ? 'pushState' : 'replaceState']({}, '', url.pathname + url.search + url.hash);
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
    india.hidden = false;
    world.hidden = false;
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
    description.textContent = 'Choose your country for relevant tools. Worldwide calculators remain available to everyone.';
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
    countries.slice().sort(function (a, b) { return displayName(a).localeCompare(displayName(b)); }).forEach(function (code) {
      var option = document.createElement('option');
      option.value = code;
      option.textContent = displayName(code);
      select.appendChild(option);
    });
    select.value = selectedCountry;
    select.addEventListener('change', function () {
      if (!select.value) return;
      explicitCountry = true;
      selectedCountry = select.value;
      if (window.FCLocale && typeof window.FCLocale.setCountry === 'function') window.FCLocale.setCountry(selectedCountry);
      setUrl(selectedCountry, true);
      render();
      document.getElementById('fc-home-country').focus();
    });
    panel.appendChild(select);
    var links = document.createElement('div');
    links.className = 'fc-local-tools-links';
    if (hubs[selectedCountry]) addLink(links, 'Open ' + displayName(selectedCountry) + ' calculators', hubs[selectedCountry]);
    else if (selectedCountry) {
      var note = document.createElement('p');
      note.textContent = 'A dedicated country hub is not available yet. General tools do not apply local tax or legal rules.';
      panel.appendChild(note);
    }
    addLink(links, 'Basic calculator', '/calculators/basic-calculator.html');
    addLink(links, 'Percentage calculator', '/calculators/percentage-calculator.html');
    addLink(links, 'Age calculator', '/calculators/age-calculator.html');
    addLink(links, 'Browse worldwide calculators', '/international/');
    addLink(links, 'Complete calculator directory', '/calculator/site-directory.html');
    panel.appendChild(links);
    if (typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      window.dispatchEvent(new CustomEvent('fc:homecountrychange', { detail: { country: selectedCountry } }));
    }
  }
  function applyCountry(code) {
    if (!code || explicitCountry) return;
    // Detection only prioritizes ordering and the shareable country URL.
    // It must never hide worldwide calculators or country collections.
    selectedCountry = code;
    setUrl(code, false);
    render();
  }
  function syncLocale() {
    if (window.FCLocale && typeof window.FCLocale.setCountry === 'function' && selectedCountry) window.FCLocale.setCountry(selectedCountry);
  }
  window.addEventListener('fc:country-detected', function (event) {
    if (explicitCountry) {
      // A shared ?country= link is the visitor's explicit choice; keep the
      // locale header and format controls aligned with it.
      syncLocale();
      return;
    }
    var detected = event && event.detail && event.detail.countryCode;
    detected = typeof detected === 'string' ? detected.toUpperCase() : '';
    if (detected && countries.indexOf(detected) !== -1) applyCountry(detected);
  });
  window.FCHomeCountry = { getCountry: function () { return selectedCountry; } };
  if (explicitCountry) syncLocale();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
  window.addEventListener('popstate', function () {
    selectedCountry = countryFromUrl();
    explicitCountry = !!selectedCountry;
    render();
  });
  if (!explicitCountry && /^(?:www\.)?friendlycalculator\.in$/.test(window.location.hostname) && typeof window.fetch === 'function') {
    window.fetch('/cdn-cgi/trace', { cache: 'no-store', credentials: 'same-origin' })
      .then(function (response) { return response.ok ? response.text() : ''; })
      .then(function (text) {
        var match = text.match(/^loc=([A-Z]{2})\s*$/m);
        applyCountry(match && countries.indexOf(match[1]) !== -1 ? match[1] : browserCountry());
      }).catch(function () { applyCountry(browserCountry()); });
  } else if (!explicitCountry) {
    applyCountry(browserCountry());
  }
})();
