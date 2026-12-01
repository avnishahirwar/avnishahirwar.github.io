(() => {
  'use strict';

  const signs = [
    { value: 'Aries', en: 'Aries', hi: 'मेष', element: 'Fire', modality: 'Cardinal' },
    { value: 'Taurus', en: 'Taurus', hi: 'वृषभ', element: 'Earth', modality: 'Fixed' },
    { value: 'Gemini', en: 'Gemini', hi: 'मिथुन', element: 'Air', modality: 'Mutable' },
    { value: 'Cancer', en: 'Cancer', hi: 'कर्क', element: 'Water', modality: 'Cardinal' },
    { value: 'Leo', en: 'Leo', hi: 'सिंह', element: 'Fire', modality: 'Fixed' },
    { value: 'Virgo', en: 'Virgo', hi: 'कन्या', element: 'Earth', modality: 'Mutable' },
    { value: 'Libra', en: 'Libra', hi: 'तुला', element: 'Air', modality: 'Cardinal' },
    { value: 'Scorpio', en: 'Scorpio', hi: 'वृश्चिक', element: 'Water', modality: 'Fixed' },
    { value: 'Sagittarius', en: 'Sagittarius', hi: 'धनु', element: 'Fire', modality: 'Mutable' },
    { value: 'Capricorn', en: 'Capricorn', hi: 'मकर', element: 'Earth', modality: 'Cardinal' },
    { value: 'Aquarius', en: 'Aquarius', hi: 'कुंभ', element: 'Air', modality: 'Fixed' },
    { value: 'Pisces', en: 'Pisces', hi: 'मीन', element: 'Water', modality: 'Mutable' }
  ];
  const placements = ['sun', 'moon', 'rising', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
  const labels = {
    en: {
      elements: { Fire: 'Fire', Earth: 'Earth', Air: 'Air', Water: 'Water' },
      modalities: { Cardinal: 'Cardinal', Fixed: 'Fixed', Mutable: 'Mutable' },
      error: 'Choose at least one valid sign placement.',
      dominant: 'Most represented element',
      modality: 'Most represented modality',
      breakdown: 'Element counts (share of entered placements)',
      qualities: 'Modality counts (share of entered placements)',
      total: 'Placements counted',
      calculated: 'Calculated in your browser. Your entries are not sent to a server.'
    },
    hi: {
      elements: { Fire: 'अग्नि', Earth: 'पृथ्वी', Air: 'वायु', Water: 'जल' },
      modalities: { Cardinal: 'चर', Fixed: 'स्थिर', Mutable: 'द्विस्वभाव' },
      error: 'कम-से-कम एक मान्य राशि चुनें।',
      dominant: 'सबसे अधिक दर्शाया गया तत्व',
      modality: 'सबसे अधिक दर्शाया गया गुण',
      breakdown: 'तत्वों की गिनती (दर्ज स्थितियों का हिस्सा)',
      qualities: 'गुणों की गिनती (दर्ज स्थितियों का हिस्सा)',
      total: 'गिनी गई स्थितियाँ',
      calculated: 'गणना आपके ब्राउज़र में हुई। दर्ज मान सर्वर पर नहीं भेजे जाते।'
    }
  };

  const form = document.getElementById('tool-form');
  if (!form) return;
  const locale = document.body.dataset.locale === 'hi' ? 'hi' : 'en';
  const text = labels[locale];
  const get = id => document.getElementById(id);

  for (const id of placements) {
    const select = get(id);
    if (!select) continue;
    for (const sign of signs) {
      const option = document.createElement('option');
      option.value = sign.value;
      option.textContent = sign[locale];
      select.add(option);
    }
  }

  const countGroups = (selected, key) => {
    const counts = Object.fromEntries([...new Set(signs.map(sign => sign[key]))].map(value => [value, 0]));
    for (const sign of selected) counts[sign[key]] += 1;
    const maximum = Math.max(...Object.values(counts));
    return { counts, leaders: Object.keys(counts).filter(value => counts[value] === maximum) };
  };
  const percent = (count, total) => (count * 100 / total).toFixed(1).replace(/\.0$/, '') + '%';

  form.addEventListener('submit', event => {
    event.preventDefault();
    const selected = placements.map(id => signs.find(sign => sign.value === get(id)?.value)).filter(Boolean);
    const result = get('result');
    const status = get('status');
    if (!selected.length) {
      result.textContent = '—';
      status.textContent = text.error;
      return;
    }
    const total = selected.length;
    const elements = countGroups(selected, 'element');
    const modalities = countGroups(selected, 'modality');
    const rows = values => Object.entries(values.counts).map(([key, count]) =>
      `${locale === 'hi' ? text.elements[key] || text.modalities[key] : key}: ${count} (${percent(count, total)})`
    ).join('\n');
    const elementLeaders = elements.leaders.map(value => text.elements[value]).join(locale === 'hi' ? ' / ' : ' / ');
    const modalityLeaders = modalities.leaders.map(value => text.modalities[value]).join(' / ');
    result.textContent = `${text.dominant}: ${elementLeaders}\n${text.modality}: ${modalityLeaders}\n\n${text.breakdown}\n${rows(elements)}\n\n${text.qualities}\n${rows(modalities)}\n\n${text.total}: ${total}`;
    status.textContent = text.calculated;
  });
})();
