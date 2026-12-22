(function (root) {
  'use strict';

  function calculateLongSubtraction(a, b) {
    if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 0 || b < 0) {
      throw new TypeError('Enter two non-negative whole numbers within the safe integer range.');
    }

    const minuend = Math.max(a, b);
    const subtrahend = Math.min(a, b);
    const top = String(minuend);
    const bottom = String(subtrahend).padStart(top.length, '0');
    const columns = [];
    let borrow = 0;

    for (let i = top.length - 1; i >= 0; i -= 1) {
      const topDigit = Number(top[i]);
      const bottomDigit = Number(bottom[i]);
      const borrowIn = borrow;
      let adjustedTop = topDigit - borrowIn;
      borrow = adjustedTop < bottomDigit ? 1 : 0;
      if (borrow) adjustedTop += 10;

      columns.push({
        place: top.length - i,
        topDigit,
        borrowIn,
        adjustedTop,
        bottomDigit,
        borrowOut: borrow,
        resultDigit: adjustedTop - bottomDigit
      });
    }

    columns.reverse();
    return {
      minuend,
      subtrahend,
      result: minuend - subtrahend,
      negative: a < b,
      originalA: a,
      originalB: b,
      columns
    };
  }

  const api = { calculateLongSubtraction };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.FCLongSubtraction = api;
})(typeof window !== 'undefined' ? window : globalThis);
