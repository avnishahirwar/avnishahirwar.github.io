(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.FriendlyHpcCalculators = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const number = (values, key) => {
    const raw = values[key];
    if (raw === undefined || raw === null || String(raw).trim() === '') throw new Error('Enter every required value.');
    const n = Number(raw);
    if (!Number.isFinite(n)) throw new Error('Enter valid finite numbers.');
    return n;
  };
  const positive = (n, label) => { if (n <= 0) throw new Error(label + ' must be greater than zero.'); return n; };
  const nonnegative = (n, label) => { if (n < 0) throw new Error(label + ' cannot be negative.'); return n; };
  const whole = (n, label, min) => { if (!Number.isInteger(n) || n < min) throw new Error(label + ' must be a whole number of at least ' + min + '.'); return n; };
  const fmt = n => new Intl.NumberFormat(undefined, { maximumFractionDigits: 4 }).format(n);
  const duration = seconds => {
    if (seconds < 60) return fmt(seconds) + ' seconds';
    if (seconds < 3600) return fmt(seconds / 60) + ' minutes';
    if (seconds < 86400) return fmt(seconds / 3600) + ' hours';
    return fmt(seconds / 86400) + ' days';
  };
  const result = rows => rows.map(([label, value]) => ({ label, value }));

  function calculate(kind, v) {
    if (kind === 'top500') {
      const rmax = positive(number(v, 'rmax'), 'Rmax');
      const rpeak = positive(number(v, 'rpeak'), 'Rpeak');
      const ratio = rmax / rpeak * 100;
      const gap = rpeak - rmax;
      const rows = [
        ['Rmax ÷ Rpeak', fmt(ratio) + '%'],
        ['Difference (Rpeak − Rmax)', fmt(gap) + ' PFLOP/s'],
        ['Rmax in TFLOP/s', fmt(rmax * 1000) + ' TFLOP/s']
      ];
      if (ratio > 100) rows.push(['Check', 'Rmax exceeds Rpeak; verify edition, units, precision and source record.']);
      return result(rows);
    }
    if (kind === 'hpc-scaling') {
      const baseline = positive(number(v, 'baselineHours'), 'Baseline runtime');
      const workers = whole(number(v, 'workers'), 'Worker count', 1);
      const p = number(v, 'parallelPct');
      if (p < 0 || p > 100) throw new Error('Parallel fraction must be from 0 to 100%.');
      const parallel = p / 100;
      const serial = 1 - parallel;
      const strong = 1 / (serial + parallel / workers);
      const weak = serial + parallel * workers;
      const mode = String(v.mode || 'strong');
      const selectedSpeedup = mode === 'weak' ? weak : strong;
      const rows = [
        ['Strong-scaling speedup (Amdahl idealized)', fmt(strong) + '×'],
        ['Strong-scaling runtime estimate', duration(baseline * 3600 / strong)],
        ['Strong-scaling efficiency', fmt(strong / workers * 100) + '%'],
        ['Weak-scaling speedup (Gustafson model)', fmt(weak) + '×'],
        ['Selected model', mode === 'weak' ? 'Weak scaling (fixed work per worker)' : 'Strong scaling (fixed total workload)'],
        ['Selected speedup', fmt(selectedSpeedup) + '×']
      ];
      return result(rows);
    }
    if (kind === 'n-plus-one') {
      const demand = positive(number(v, 'demand'), 'Peak workload demand');
      const growth = number(v, 'growthPct');
      const utilization = number(v, 'utilizationPct');
      const nodes = whole(number(v, 'nodes'), 'Node count', 1);
      const failures = whole(number(v, 'failures'), 'Simultaneous failed nodes', 0);
      if (growth < 0) throw new Error('Growth allowance cannot be negative.');
      if (utilization <= 0 || utilization > 100) throw new Error('Target utilization must be above 0% and at most 100%.');
      if (failures >= nodes) throw new Error('At least one node must remain after the selected failure scenario.');
      const future = demand * (1 + growth / 100);
      const survivors = nodes - failures;
      const perNode = future / (survivors * utilization / 100);
      return result([
        ['Planning demand including growth', fmt(future) + ' workload units'],
        ['Surviving nodes in failure scenario', fmt(survivors)],
        ['Required capacity per node', fmt(perNode) + ' workload units'],
        ['Installed capacity across all nodes', fmt(perNode * nodes) + ' workload units'],
        ['Declared failure scenario', fmt(failures) + ' node(s) unavailable']
      ]);
    }
    if (kind === 'pue-energy') {
      const itKw = positive(number(v, 'itKw'), 'Average IT load');
      const hours = positive(number(v, 'hours'), 'Measurement interval');
      const pue = number(v, 'pue');
      const tariff = nonnegative(number(v, 'tariff'), 'Electricity price');
      const factor = nonnegative(number(v, 'emissionFactor'), 'Emission factor');
      if (pue < 1) throw new Error('PUE cannot be below 1 when total facility energy includes IT energy.');
      const itKwh = itKw * hours;
      const facilityKwh = itKwh * pue;
      const overheadKwh = facilityKwh - itKwh;
      return result([
        ['IT energy', fmt(itKwh) + ' kWh'],
        ['Estimated facility energy', fmt(facilityKwh) + ' kWh'],
        ['Estimated non-IT overhead energy', fmt(overheadKwh) + ' kWh'],
        ['Estimated electricity cost', fmt(facilityKwh * tariff) + ' (input currency)'],
        ['Estimated emissions', fmt(facilityKwh * factor) + ' kg CO₂e']
      ]);
    }
    if (kind === 'ai-training') {
      const work = positive(number(v, 'totalFlops'), 'Total training work');
      const perDevice = positive(number(v, 'sustainedTflops'), 'Effective sustained throughput per accelerator');
      const devices = whole(number(v, 'devices'), 'Accelerator count', 1);
      const power = nonnegative(number(v, 'powerW'), 'Average power per accelerator');
      const pue = number(v, 'pue');
      const tariff = nonnegative(number(v, 'tariff'), 'Electricity price');
      if (pue < 1) throw new Error('PUE must be at least 1.');
      const seconds = work / (perDevice * 1e12 * devices);
      const deviceKwh = power * devices * seconds / 3600000;
      const facilityKwh = deviceKwh * pue;
      return result([
        ['Estimated elapsed compute time', duration(seconds)],
        ['Accelerator-hours', fmt(devices * seconds / 3600) + ' accelerator-hours'],
        ['Accelerator electricity estimate', fmt(deviceKwh) + ' kWh'],
        ['Facility electricity estimate using entered PUE', fmt(facilityKwh) + ' kWh'],
        ['Estimated electricity cost', fmt(facilityKwh * tariff) + ' (input currency)']
      ]);
    }
    if (kind === 'network-payload') {
      const sizeGb = positive(number(v, 'sizeGb'), 'File size');
      const lineMbps = positive(number(v, 'lineMbps'), 'Nominal line rate');
      const efficiency = number(v, 'efficiencyPct');
      if (efficiency <= 0 || efficiency > 100) throw new Error('Payload efficiency must be above 0% and at most 100%.');
      const effectiveMbps = lineMbps * efficiency / 100;
      const bytes = sizeGb * 1e9;
      const seconds = bytes * 8 / (effectiveMbps * 1e6);
      return result([
        ['Assumed payload rate', fmt(effectiveMbps) + ' Mbps'],
        ['Approximate payload rate', fmt(effectiveMbps / 8) + ' MB/s (decimal)'],
        ['Estimated transfer duration', duration(seconds)],
        ['Nominal link rate', fmt(lineMbps) + ' Mbps']
      ]);
    }
    throw new Error('Unknown calculator.');
  }

  function attach() {
    document.querySelectorAll('form[data-calc-kind]').forEach(form => {
      const output = form.parentElement.querySelector('[data-calc-result]');
      form.addEventListener('submit', event => {
        event.preventDefault();
        try {
          const values = {};
          form.querySelectorAll('[data-field]').forEach(input => { values[input.dataset.field] = input.value; });
          output.textContent = calculate(form.dataset.calcKind, values).map(row => row.label + ': ' + row.value).join('\n');
        } catch (error) {
          output.textContent = error.message;
        }
        output.hidden = false;
      });
    });
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', attach);
    else attach();
  }
  return { calculate, formatDuration: duration };
});
