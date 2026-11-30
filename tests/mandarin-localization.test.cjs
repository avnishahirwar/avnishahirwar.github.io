'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const extract = (html, regex, label) => {
  const match = html.match(regex);
  assert.ok(match, 'Missing ' + label);
  return match[1].trim();
};
const sitemap = read('sitemap-zh.xml');
const urls = [...sitemap.matchAll(/<loc>https:\/\/friendlycalculator\.in(.*?)<\/loc>/g)]
  .map(match => match[1]);
const localePages = urls.map(url => url.replace(/^\//, ''));

test('Mandarin sitemap has one homepage and 21 existing calculator routes', () => {
  assert.equal(localePages.length, 22);
  assert.ok(localePages.includes('zh/index.html'));
  assert.equal(localePages.filter(file => file.startsWith('zh/calculators/')).length, 21);
  for (const file of localePages) assert.ok(fs.existsSync(path.join(root, file)), 'Missing sitemap file: ' + file);
});

test('Every published Mandarin page has clean Chinese metadata and its own canonical URL', () => {
  for (const file of localePages) {
    const html = read(file);
    const title = extract(html, /<title>([\s\S]*?)<\/title>/i, file + ' title');
    const description = extract(html, /<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i, file + ' meta description');
    const h1 = extract(html, /<h1\b[^>]*>([\s\S]*?)<\/h1>/i, file + ' H1').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const canonical = extract(html, /<link\s+rel=["']canonical["']\s+href=["']([^"']*)["']/i, file + ' canonical');
    assert.match(title, /[\u3400-\u9fff]/, file + ' SEO title must include Simplified Chinese');
    assert.match(h1, /[\u3400-\u9fff]/, file + ' H1 must include Simplified Chinese');
    assert.doesNotMatch(title, /中文（普通话）|\[中文/i, file + ' must not expose translation marker');
    assert.doesNotMatch(description, /中文（普通话）|\[中文|on Friendly Calculator|— .* on Friendly Calculator/i, file + ' must not expose placeholder or template suffix');
    assert.match(description, /[\u3400-\u9fff]/, file + ' description must contain Chinese copy');
    const expected = 'https://friendlycalculator.in/' + file;
    assert.equal(canonical, expected, file + ' canonical must keep existing route');
    assert.match(html, /<html\s+lang=["']zh["']/i, file + ' must use the configured zh document language');
    const ogTitle = html.match(/<meta\s+property=["']og:title["']\s+content=["']([^"']*)["']/i);
    const ogDescription = html.match(/<meta\s+property=["']og:description["']\s+content=["']([^"']*)["']/i);
    const twitterTitle = html.match(/<meta\s+name=["']twitter:title["']\s+content=["']([^"']*)["']/i);
    const twitterDescription = html.match(/<meta\s+name=["']twitter:description["']\s+content=["']([^"']*)["']/i);
    if (ogTitle) assert.equal(ogTitle[1], title, file + ' Open Graph title must match title');
    if (ogDescription) assert.equal(ogDescription[1], description, file + ' Open Graph description must match description');
    if (twitterTitle) assert.equal(twitterTitle[1], title, file + ' Twitter title must match title');
    if (twitterDescription) assert.equal(twitterDescription[1], description, file + ' Twitter description must match description');
    assert.match(html, /\/assets\/site-shell\.js(?:[?#"'])/i, file + ' must load the shared site shell');
  }
});

test('Published Mandarin calculator pages do not leave common section headings in English', () => {
  const untranslatedHeadings = [
    'What is an age calculator?',
    'How to use this age calculator',
    'Formula and calculation method',
    'Worked example',
    'Important information',
    'Frequently asked questions',
    'More free calculators',
    'Inputs explained',
    'Common mistakes and practical use',
    'What is a GST calculator?',
    'How to use this GST calculator',
    'What is a loan EMI calculator?',
    'How to use this loan EMI calculator',
    'What is a fixed deposit calculator?',
    'How to use this fixed deposit calculator',
    'What is an EPF calculator?',
    'How to use this EPF calculator',
    'Who should use this GST calculator?',
    'Who should use this SIP calculator?',
    'Who should use an FD calculator?',
    'Related industry calculators'
  ];
  for (const file of localePages) {
    const html = read(file);
    const headings = [...html.matchAll(/<h[23]\\b[^>]*>([\\s\\S]*?)<\\/h[23]>/gi)]
      .map(match => match[1].replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' ').trim());
    for (const heading of untranslatedHeadings) {
      assert.ok(!headings.includes(heading), file + ' still has untranslated heading: ' + heading);
    }
  }
});

test('Simplified Chinese homepage has useful links, clear limitations and consistent metadata', () => {
  const html = read('zh/index.html');
  const title = extract(html, /<title>([\s\S]*?)<\/title>/i, 'homepage title');
  const description = extract(html, /<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i, 'homepage description');
  assert.equal(title, '免费在线计算器 | Friendly Calculator');
  assert.match(description, /免费在线计算器/);
  assert.match(description, /计算公式/);
  assert.doesNotMatch(description, /Use your own inputs/);
  assert.match(html, /<html lang=["']zh["'] dir=["']ltr["']/i);
  assert.match(html, /name=["']robots["'] content=["']index,follow/i);
  for (const phrase of ['金融与储蓄','税务与薪资','商业工具','日常实用工具','常见问题','计算方法与结果说明']) {
    assert.ok(html.includes(phrase), 'Missing homepage section: ' + phrase);
  }
  const internalChineseLinks = [...html.matchAll(/href=["'](\/zh\/calculators\/[^"'#?]+)["']/g)]
    .map(match => match[1]);
  assert.ok(internalChineseLinks.length >= 10, 'Homepage should link to localized calculators');
  for (const href of internalChineseLinks) assert.ok(fs.existsSync(path.join(root, href.slice(1))), 'Broken Chinese calculator link: ' + href);
  assert.match(html, /<link\s+rel=["']alternate["']\s+hreflang=["']zh["']\s+href=["']https:\/\/friendlycalculator\.in\/zh\/index\.html["']/i);
  assert.match(html, /"inLanguage":"zh"/);
});

test('Shared UI localizes Chinese navigation, settings, and partial-English destinations honestly', () => {
  const shell = read('assets/site-shell.js');
  assert.doesNotThrow(() => new vm.Script(shell), 'Shared site shell must remain valid JavaScript');
  for (const phrase of [
    "zh:{home:'首页'",
    "zh:'主导航'",
    "zh:'菜单'",
    "zh:'关闭菜单'",
    "zh:'跳转到主要内容'",
    "currentLocale==='zh'?'更多':'More'",
    "currentLocale==='zh'?'显示货币':'Display currency'",
    "currentLocale==='zh'?'国家/地区与格式':'Country &amp; format'",
    "currentLocale==='zh'?'选择国家/地区和格式':'Choose country and format'",
    "currentLocale==='zh'?'日期格式':'Date format'",
    "currentLocale==='zh'?'单位系统':'Units'",
    "currentLocale==='zh'?'测量单位系统':'Measurement unit system'",
    "currentLocale==='zh'?'公制':'Metric'",
    "currentLocale==='zh'?'英制':'Imperial'",
    "formatLocaleZh",
    "currencyNameZh",
    "countryNameZh",
    "经济学（英文）",
    "保险（英文）",
    "关于我们（英文）"
  ]) assert.ok(shell.includes(phrase), 'Missing localized shared UI string: ' + phrase);
});

test('All Chinese routes load the safe form-label translation layer', () => {
  const script = read('assets/locale-zh.js');
  assert.doesNotThrow(() => new vm.Script(script), 'Mandarin UI script must remain valid JavaScript');
  for (const phrase of ['金额 (₹)','已核实的 GST 税率 (%)','每月投资金额 (₹)','计算 GST','计算 SIP 估算','每月月末','重置','年龄计算器','什么是年龄计算器？','如何使用年龄计算器','分步计算']) {
    assert.ok(script.includes(phrase), 'Missing calculator control translation: ' + phrase);
  }
  for (const file of localePages) {
    assert.match(read(file), /\/assets\/locale-zh\.js(?:[?#"'])/i, file + ' must load the Mandarin UI translation script');
  }
});

test('High-use Mandarin calculator fields and buttons are localized in static HTML', () => {
  const expectations = {
    'zh/calculators/gst-calculator.html': ['金额 (₹)', '已核实的 GST 税率 (%)', '计算 GST', '加 GST', '拆分 GST'],
    'zh/calculators/ctc-salary-calculator.html': ['年度 CTC (₹)', '员工 PF（基本工资的百分比）', '计算实发工资'],
    'zh/calculators/currency-converter-calculator.html': ['要换算的金额', '源货币', '目标货币', '刷新参考汇率'],
    'zh/calculators/electricity-bill-calculator.html': ['电价类别', '居民用电 LV-1.2 — 标准电表计费', '估算中央邦电费'],
    'zh/calculators/hra-calculator.html': ['年度 HRA 收入 (₹)', '计算免税额'],
    'zh/calculators/loan-comparison-calculator.html': ['贷款金额 (₹)', '方案 A 年利率 (%)', '比较贷款方案'],
    'zh/calculators/professional-tax-calculator.html': ['邦 / 联邦属地', '安得拉邦', '中央邦 — 已核实员工税档', '马哈拉施特拉邦 — 已核实员工税档']
  };
  for (const [file, phrases] of Object.entries(expectations)) {
    const html = read(file);
    for (const phrase of phrases) assert.ok(html.includes(phrase), file + ' missing static Chinese control: ' + phrase);
  }
});

test('Mandarin localization keeps existing calculator names, URLs, and language selector code', () => {
  const shell = read('assets/site-shell.js');
  const html = read('zh/calculators/loan-emi-calculator.html');
  assert.match(html, /<h1[^>]*>贷款 EMI 计算器<\/h1>/i);
  assert.match(html, /https:\/\/friendlycalculator\.in\/zh\/calculators\/loan-emi-calculator\.html/);
  assert.match(shell, /zh:'\/zh\/index\.html'/);
  assert.match(shell, /zh:'中文（普通话）'/);
  assert.match(shell, /fc-language-select/);
});
