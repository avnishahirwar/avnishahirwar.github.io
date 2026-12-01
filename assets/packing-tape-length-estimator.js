(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.FriendlyPackingTapeEstimator = api;

  if (typeof document !== 'undefined') {
    const start = function () {
      const container = document.querySelector('[data-packing-tape-calculator]');
      if (!container) return;
      const form = container.querySelector('#packing-tape-form');
      const error = container.querySelector('#packing-tape-error');
      const output = container.querySelector('#packing-tape-result');
      if (!form || !error || !output) return;

      const format = value => new Intl.NumberFormat('en', {maximumFractionDigits: 3}).format(value);
      const addRow = (list, label, value) => {
        const term = document.createElement('dt');
        const detail = document.createElement('dd');
        term.textContent = label;
        detail.textContent = value;
        list.append(term, detail);
      };

      form.addEventListener('submit', event => {
        event.preventDefault();
        error.textContent = '';
        output.replaceChildren();
        try {
          const values = new FormData(form);
          const result = api.calculate({
            length: values.get('length'),
            width: values.get('width'),
            unit: values.get('unit'),
            boxes: values.get('boxes'),
            wraps: values.get('wraps'),
            overlap: values.get('overlap')
          });
          const list = document.createElement('dl');
          list.className = 'fc-result-list';
          addRow(list, 'Tape per complete loop', format(result.tapePerLoop) + ' ' + result.unit);
          addRow(list, 'Tape per box', format(result.tapePerBox) + ' ' + result.unit);
          addRow(list, 'Total tape estimate', format(result.totalLength) + ' ' + result.unit);
          addRow(list, 'Metric equivalent', format(result.totalMetres) + ' m');
          addRow(list, 'Imperial equivalent', format(result.totalFeet) + ' ft');
          output.append(list);
        } catch (cause) {
          error.textContent = cause && cause.message ? cause.message : 'Check the entered values and try again.';
        }
      });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once: true});
    else start();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function calculate(input) {
    const length = Number(input.length);
    const width = Number(input.width);
    const boxes = Number(input.boxes);
    const wraps = Number(input.wraps);
    const overlap = Number(input.overlap);
    const unit = input.unit;

    if (![length, width, boxes, wraps, overlap].every(Number.isFinite)) {
      throw new Error('Enter numeric values for every field.');
    }
    if (length <= 0 || width <= 0) throw new Error('Box length and width must be greater than zero.');
    if (!Number.isSafeInteger(boxes) || boxes < 1) throw new Error('Box count must be a whole number of at least 1.');
    if (!Number.isSafeInteger(wraps) || wraps < 1) throw new Error('Wraps per box must be a whole number of at least 1.');
    if (overlap < 0) throw new Error('Lap overlap cannot be negative.');
    if (unit !== 'cm' && unit !== 'in') throw new Error('Choose centimetres or inches as the measurement unit.');

    const tapePerLoop = 2 * (length + width) + overlap;
    const tapePerBox = tapePerLoop * wraps;
    const totalLength = tapePerBox * boxes;
    const centimetres = totalLength * (unit === 'cm' ? 1 : 2.54);
    const totalMetres = centimetres / 100;
    const totalFeet = centimetres / 30.48;
    if (![tapePerLoop, tapePerBox, totalLength, totalMetres, totalFeet].every(Number.isFinite)) {
      throw new Error('The result is too large to represent reliably; reduce the entered values.');
    }

    return {unit, tapePerLoop, tapePerBox, totalLength, totalMetres, totalFeet};
  }

  return {calculate};
});
