const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const workerSource = fs.readFileSync(path.join(root, "workers/fc-country-geo/worker.js"), "utf8");
const experience = fs.readFileSync(path.join(root, "assets/fc-country-experience.js"), "utf8");
const geo = fs.readFileSync(path.join(root, "assets/fc-geo.js"), "utf8");
const locale = fs.readFileSync(path.join(root, "assets/global-locale.js"), "utf8");
const homepage = fs.readFileSync(path.join(root, "index.html"), "utf8");
const countries = fs.readFileSync(path.join(root, "international/countries/index.html"), "utf8");
const shell = fs.readFileSync(path.join(root, "assets/site-shell.js"), "utf8");
const privacy = fs.readFileSync(path.join(root, "privacy-policy.html"), "utf8");
const taxCollection = fs.readFileSync(path.join(root, "calculator/tax.html"), "utf8");
const financeDirectory = fs.readFileSync(path.join(root, "calculator/finance-calculators.html"), "utf8");

function loadWorker() {
  const source = workerSource.replace("export default {", "module.exports = {");
  const sandbox = { module: { exports: {} }, Set, URL, Response, JSON, Boolean };
  vm.runInNewContext(source, sandbox, { filename: "fc-country-geo-worker.js" });
  return sandbox.module.exports;
}

test("Cloudflare edge worker returns only a validated country code with private no-store responses", async () => {
  const worker = loadWorker();
  const request = {
    url: "https://geo.friendlycalculator.in/country",
    method: "GET",
    headers: { get: name => name === "Origin" ? "https://friendlycalculator.in" : null },
    cf: { country: "CN", continent: "AS", region: "Shanghai", regionCode: "SH", city: "Shanghai", timezone: "Asia/Shanghai", asn: 4134, asOrganization: "CHINANET" }
  };
  const response = await worker.fetch(request);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.countryCode, "CN");
  assert.equal(body.source, "cloudflare-edge");
  assert.equal(body.detected, true);
  assert.deepEqual(Object.keys(body).sort(), ["countryCode", "detected", "source"]);
  for (const key of ["ip", "postalCode", "latitude", "longitude", "city", "region", "regionCode", "continentCode", "asn", "asOrganization", "timezone"]) {
    assert.equal(key in body, false, key + " must not be returned to the browser");
  }
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.get("access-control-allow-origin"), "https://friendlycalculator.in");
});

test("Cloudflare pseudo-country codes and unknown locations are not treated as countries", async () => {
  const worker = loadWorker();
  for (const candidate of ["T1", "XX", "", null]) {
    const response = await worker.fetch({
      url: "https://geo.friendlycalculator.in/country",
      method: "GET",
      headers: { get: () => "https://friendlycalculator.in" },
      cf: { country: candidate }
    });
    const body = await response.json();
    assert.equal(body.countryCode, null);
    assert.equal(body.detected, false);
  }
});

test("edge lookup rejects non-site browser origins and unsupported methods", async () => {
  const worker = loadWorker();
  const denied = await worker.fetch({
    url: "https://geo.friendlycalculator.in/country",
    method: "GET",
    headers: { get: () => "https://untrusted.example" },
    cf: { country: "IN" }
  });
  assert.equal(denied.status, 403);
  const method = await worker.fetch({
    url: "https://geo.friendlycalculator.in/country",
    method: "POST",
    headers: { get: () => "https://friendlycalculator.in" },
    cf: { country: "IN" }
  });
  assert.equal(method.status, 405);
});

test("client calls the country endpoint without credentials, cookies or raw IP collection", () => {
  assert.match(experience, /https:\/\/geo\.friendlycalculator\.in\/country/);
  assert.match(experience, /credentials:\s*"omit"/);
  assert.match(experience, /cache:\s*"no-store"/);
  assert.doesNotMatch(experience, /cf-connecting-ip|x-forwarded-for|ipinfo\.io|sendBeacon/i);
  assert.doesNotMatch(workerSource, /cf-connecting-ip|x-forwarded-for|ipinfo\.io/i);
});

test("country detection is non-blocking and never renders a banner", () => {
  assert.match(experience, /must never add a banner or interrupt the current public URL/);
  assert.match(experience, /function renderBanner\(\) \{\}/);
  assert.doesNotMatch(experience, /fc-country-edition-banner/);
  assert.doesNotMatch(shell, /location\.replace\(localeHome\[currentLocale\]/);
  assert.doesNotMatch(shell, /fc-language-redirected/);
});

test("browser fallback checks a known regional time zone before language preference", () => {
  const timezone = experience.indexOf('const zone = Intl.DateTimeFormat().resolvedOptions().timeZone');
  const language = experience.indexOf('const locale = (navigator.languages?.[0] || navigator.language || "").toUpperCase()');
  assert.ok(timezone > -1 && language > timezone);
  assert.ok(experience.includes('"Asia/Kolkata":"IN"'));
});

test("manual country choice is rechecked after the async lookup resolves", () => {
  const guard = experience.indexOf('if (get(MANUAL_KEY) === "1") return;');
  const apply = experience.indexOf("window.FCLocale.setCountry(code)", guard + 1);
  assert.ok(guard > -1, "manual preference is checked after fetch resolution");
  assert.ok(apply > guard, "auto-detection is applied only after that guard");
  assert.match(experience, /set\(MANUAL_KEY, "1"\)/);
});

test("privacy policy discloses Cloudflare country detection and local preference storage", () => {
  assert.match(privacy, /Country detection and regional preferences/);
  assert.match(privacy, /Cloudflare/);
  assert.match(privacy, /local storage/i);
  assert.match(privacy, /page’s memory/);
  assert.match(privacy, /not written to browser storage, Friendly Calculator databases or visitor analytics/);
  assert.ok(privacy.includes("does not read or store the visitor’s raw IP address"));
});

test("regional content markers are scoped across shared pages", () => {
  assert.ok(experience.includes('[data-region="in"]'));
  assert.match(experience, /fc-india-only/);
  assert.match(experience, /data-fc-country/);
});

test("unknown locations use global content rather than defaulting every non-India visitor to the US", () => {
  assert.match(experience, /announce\(null, "global-fallback"\)/);
  assert.match(geo, /#world-top-20-calculators\{display:block!important\}/);
  assert.doesNotMatch(experience, /!\s*isIndia\s*\?\s*"US"/);
});

test("homepage shows India and US recommendations only in the matching country edition", () => {
  assert.match(homepage, /id="top-20-calculators"/);
  assert.match(homepage, /id="world-top-20-calculators"/);
  assert.match(homepage, /<article data-fc-country="US"><h3><a href="\/calculators\/401k-calculator\.html">US 401\(k\) Growth Calculator/);
  assert.match(homepage, /<section class="home-learning" data-fc-country="IN" aria-labelledby="home-learning-title">/);
  assert.match(homepage, /data-fc-country="IN" href="\/calculator\/tax\.html"/);
});

test("China has English and Simplified Chinese country hubs linked from matching country directories", () => {
  const chinaZh = fs.readFileSync(path.join(root, "zh/international/china/index.html"), "utf8");
  const chinaEn = fs.readFileSync(path.join(root, "international/china/index.html"), "utf8");
  const countriesZh = fs.readFileSync(path.join(root, "zh/international/countries/index.html"), "utf8");
  assert.ok(experience.includes('return language === "zh" ? "/zh/international/china/" : "/international/china/";'));
  assert.match(chinaZh, /<html lang="zh-CN">/);
  assert.match(chinaZh, /CNY 人民币/);
  assert.match(chinaZh, /尚未将中国个人所得税、社保、公积金/);
  assert.match(chinaZh, /meta name="robots" content="index,follow/);
  assert.match(chinaEn, /<html lang="en">/);
  assert.match(chinaEn, /CNY/);
  assert.match(chinaEn, /does not yet publish verified China-specific personal-income-tax/);
  assert.ok(countries.includes('data-name="china"><strong>China</strong><span>Country hub available</span><a href="/international/china/">Open China hub</a>'));
  assert.ok(countriesZh.includes('data-name="china"><strong>China</strong><span>已提供中国专区</span><a href="/zh/international/china/">打开中国专区</a>'));
});

test("country directory accepts a country code query and focuses that market", () => {
  assert.match(countries, /get\('country'\)/);
  assert.match(countries, /scrollIntoView\(\{block:'center'\}\)/);
  assert.match(countries, /General calculators available/);
  assert.match(countries, /Country hub available/);
});

test("manual currency, format and unit preferences are retained independently from country detection", () => {
  assert.match(locale, /fc-currency-user-selected/);
  assert.match(locale, /fc-locale-user-selected/);
  assert.match(locale, /fc-unit-user-selected/);
  assert.match(locale, /if\(localStorage\.getItem\('fc-currency-user-selected'\)!=='1'/);
});

test("country picker receives ISO country entries and country detection loads with the shared locale shell", () => {
  assert.match(locale, /COUNTRY_CODES/);
  assert.match(experience, /COUNTRY_HUBS/);
  assert.match(shell, /global-locale\.js/);
  assert.match(shell, /fc-country-experience\.js/);
  assert.ok(shell.indexOf("global-locale.js") < shell.indexOf("fc-country-experience.js"));
});
test("manual and detected country codes persist independently of available currency presets", () => {
  assert.match(experience, /set\(COUNTRY_KEY, code\)/);
  assert.match(experience, /if \(countrySelect\) countrySelect\.value = validCode/);
  assert.match(experience, /if \(window\.FCLocale\?\.setCountry\) window\.FCLocale\.setCountry\(code\)/);
});
test("homepage search exposes country-specific calculator URLs to every visitor", () => {
  assert.match(homepage, /window\.FCCountryExperience\.allowsUrl\(item\.url\)/);
  assert.match(experience, /allowsUrl: function \(\) \{\s*return true;/);
  assert.match(homepage, /data-fc-country="IN" href="\/calculators\/gst-calculator\.html"/);
  assert.match(homepage, /data-fc-country="IN" href="\/calculators\/income-tax-calculator\.html"/);
  assert.match(homepage, /data-fc-country="IN" href="\/calculators\/salary-calculator\.html"/);
});

test("country-aware homepage styling hides only manually scoped content, never auto-tagged country links", () => {
  assert.match(geo, /\[data-fc-country\]:not\(\[data-fc-country-auto\]\)/);
  assert.match(geo, /\[data-fc-country\]:not\(\[data-fc-country-auto\]\):not\(\[data-fc-country=/);
  assert.doesNotMatch(geo, /\[data-fc-country\]\{display:none!important\}/);
});

test("the public country directory lists 195 unique, globally visible markets with a preselected worldwide calculator", () => {
  const rows = [...countries.matchAll(/<li class="country" data-name="([^"]+)"([^>]*)>/g)];
  assert.equal(rows.length, 195);
  assert.equal(new Set(rows.map(row => row[1])).size, 195, "country directory entries must be unique");
  assert.ok(rows.every(row => !/\\bdata-fc-country=/.test(row[2])), "country rows must not be hidden by regional content scoping");
  assert.equal((countries.match(/class="mortgage-link" href="\/international\/global-mortgage-calculator\.html#country=/g) || []).length, 195);
});
test("country policy is available even when a saved manual preference short-circuits IP lookup", () => {
  assert.ok(experience.indexOf("window.FCCountryExperience = Object.freeze") < experience.indexOf("if (manual && valid(savedCountry))"));
  assert.match(experience, /function activeCountry\(\)/);
  assert.match(experience, /return countryForUrl\(location\.pathname\)/);
  assert.match(experience, /function tagCountryLinks\(\)/);
  assert.match(experience, /data-fc-country-auto/);
});

test("India tax collection and individual local calculators are classified by jurisdiction", () => {
  assert.match(experience, /\/calculator\/tax\.html/);
  assert.ok(experience.includes(String.raw`income-tax-calculator\.html`));
  assert.match(experience, /gst-qst-calculator-canada/);
  assert.ok(experience.includes(String.raw`income-tax-calculator\.html`));
  assert.match(experience, /income-tax-philippines/);
});
test("India tax collection is clearly labelled and country-scoped as an India edition", () => {
  assert.match(taxCollection, /<title>India Tax &amp; Salary Calculators/);
  assert.match(taxCollection, /<h1>India Tax &amp; Salary Calculators<\/h1>/);
  assert.match(taxCollection, /India edition:/);
  assert.match(experience, /\/calculator\/tax\.html/);
  assert.match(experience, /\/calculator\/indian-ca-tax-calculators\.html/);
});

test("mixed finance directory tags country-specific links without hiding global calculators", () => {
  assert.match(experience, /function tagCountryLinks\(\)/);
  assert.match(experience, /link\.setAttribute\("data-fc-country", inferred\)/);
  assert.match(experience, /data-fc-country\]:not\(\[data-fc-country-auto\]\):not\(\[data-fc-country=/);
  assert.match(financeDirectory, /href="\/calculators\/income-tax-calculator\.html"/);
  assert.match(financeDirectory, /href="\/international\/uk-student-loan-calculator\.html"/);
  assert.match(financeDirectory, /href="\/calculators\/percentage-calculator\.html"|Percentage Calculator/);
});
test("country-only geolocation never returns or persists city, region, network or precise location data", () => {
  assert.match(experience, /https:\/\/geo\.friendlycalculator\.in\/country/);
  assert.doesNotMatch(experience, /locationContext|getLocationContext|\.city|\.region|\.asn|continentCode|asOrganization/);
  assert.doesNotMatch(workerSource, /cf\.city|cf\.region|cf\.asn|cf\.continent|cf\.asOrganization|latitude|longitude|postalCode/);
  assert.match(workerSource, /countryCode/);
  assert.doesNotMatch(experience, /localStorage\.setItem\([^\n]*(?:city|region|asn|continent)/i);
});

test("homepage loads the country presentation script without blocking HTML parsing", () => {
  assert.match(homepage, /<script src="\\/assets\\/fc-geo\\.js\\?v=2" defer><\\/script>/);
});
