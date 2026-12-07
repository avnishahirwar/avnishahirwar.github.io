(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FriendlyCalculatorSearchMatcher = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const SYNONYMS = {
    gst: ['goods and services tax'],
    emi: ['loan installment', 'loan instalment'],
    sip: ['systematic investment plan'],
    fd: ['fixed deposit'],
    rd: ['recurring deposit'],
    ppf: ['public provident fund'],
    vat: ['value added tax'],
    bmi: ['body mass index'],
    roi: ['return on investment'],
    hra: ['house rent allowance'],
    tds: ['tax deducted at source']
  };

  // Preserve non-Latin letters and their vowel marks. The old ASCII-only
  // filter silently erased Hindi, Arabic and other non-Latin queries.
  const QUERY_ALIASES = {
    'जीएसटी': 'gst', 'ईएमआई': 'emi', 'एसआईपी': 'sip', 'बीएमआई': 'bmi',
    'कैलकुलेटर': 'calculator'
  };
  const normalize = value => String(value || '').normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim()
    .split(/\s+/).map(token => QUERY_ALIASES[token] || token).join(' ');
  const tokensFromNormalized = value => value ? value.split(/\s+/).filter(Boolean) : [];
  // Short acronyms must match whole tokens; longer words retain prefix matching.
  const tokenMatches = (token, term) => token === term || (term.length >= 4 && token.startsWith(term));
  const preparedItems = new WeakMap();

  function hasSynonym(term, normalizedField) {
    return (SYNONYMS[term] || []).some(alias => normalizedField.includes(alias));
  }

  function prepareItem(item, categoryLabel) {
    let prepared = preparedItems.get(item);
    if (!prepared) {
      const name = normalize(item.name);
      const keywords = normalize(item.keywords);
      prepared = {
        name,
        keywords,
        nameTokens: tokensFromNormalized(name),
        keywordTokens: tokensFromNormalized(keywords),
        categories: new Map()
      };
      preparedItems.set(item, prepared);
    }

    const rawCategory = categoryLabel || item.category || '';
    let categoryTokens = prepared.categories.get(rawCategory);
    if (!categoryTokens) {
      categoryTokens = tokensFromNormalized(normalize(rawCategory));
      prepared.categories.set(rawCategory, categoryTokens);
    }
    return {
      name: prepared.name,
      keywords: prepared.keywords,
      nameTokens: prepared.nameTokens,
      keywordTokens: prepared.keywordTokens,
      categoryTokens
    };
  }

  function getCalculatorMatch(item, terms, query, categoryLabel, normalizedQueryValue) {
    if (!item || typeof item !== 'object' || !Array.isArray(terms) || !terms.length) return null;

    // Calculator names, keywords and category tokens are normalized once per
    // catalogue item, not again on every keystroke.
    const fields = prepareItem(item, categoryLabel);
    const {name, keywords, nameTokens, keywordTokens, categoryTokens} = fields;

    // Every query term must be present in the calculator name, preventing
    // unrelated catalogue entries from being combined across fields.
    const nameMatch = terms.every(term =>
      nameTokens.some(token => tokenMatches(token, term)) || hasSynonym(term, name)
    );

    // Keywords are intentionally stricter: multi-word searches must be a
    // contiguous phrase, while a single acronym may use its explicit alias.
    const phrase = terms.join(' ');
    const keywordMatch = terms.length === 1
      ? keywordTokens.includes(terms[0]) || hasSynonym(terms[0], keywords)
      : keywords.includes(phrase);

    // Category search is only a fallback when all terms belong to that
    // category. Descriptions are not searched because they create noisy hits.
    const categoryMatch = terms.every(term =>
      categoryTokens.some(token => tokenMatches(token, term))
    );

    if (!nameMatch && !keywordMatch && !categoryMatch) return null;

    let score = nameMatch ? 120 * terms.length : keywordMatch ? 60 * terms.length : 25 * terms.length;
    const normalizedQuery = typeof normalizedQueryValue === 'string'
      ? normalizedQueryValue
      : normalize(query);
    if (name === normalizedQuery) score += 1000;
    else if (name.startsWith(normalizedQuery)) score += 500;
    else if (name.includes(normalizedQuery)) score += 300;
    return score;
  }

  return { normalize, getCalculatorMatch };
});
