(function (root) {
  "use strict";
  function calculate(inductanceMilliHenry, capacitanceMicroFarad) {
    const inductance = Number(inductanceMilliHenry);
    const capacitance = Number(capacitanceMicroFarad);
    if (!Number.isFinite(inductance) || inductance <= 0) throw new RangeError("Inductance must be a finite value greater than zero.");
    if (!Number.isFinite(capacitance) || capacitance <= 0) throw new RangeError("Capacitance must be a finite value greater than zero.");
    const inductanceHenry = inductance * 1e-3;
    const capacitanceFarad = capacitance * 1e-6;
    const frequencyHz = 1 / (2 * Math.PI * Math.sqrt(inductanceHenry * capacitanceFarad));
    const angularFrequency = 2 * Math.PI * frequencyHz;
    const periodMilliseconds = 1000 / frequencyHz;
    if (![frequencyHz, angularFrequency, periodMilliseconds].every(Number.isFinite)) {
      throw new RangeError("These values are outside the supported calculation range.");
    }
    return { frequencyHz, frequencyKHz: frequencyHz / 1000, angularFrequency, periodMilliseconds };
  }
  if (typeof module !== "undefined" && module.exports) module.exports = { calculate };
  root.FCLCResonance = { calculate };
  if (typeof document === "undefined") return;
  const form = document.getElementById("calcForm");
  const output = document.getElementById("result");
  const inductanceField = document.getElementById("inductance");
  const capacitanceField = document.getElementById("capacitance");
  if (!form || !output || !inductanceField || !capacitanceField) return;
  function render() {
    if (!inductanceField.value.trim() || !capacitanceField.value.trim()) {
      output.hidden = true;
      output.replaceChildren();
      return;
    }
    try {
      const result = calculate(inductanceField.value, capacitanceField.value);
      output.replaceChildren();
      const heading = document.createElement("h3");
      heading.textContent = "Calculated resonance";
      output.appendChild(heading);
      const rows = [
        ["Resonant frequency", result.frequencyHz, "Hz"],
        ["Resonant frequency", result.frequencyKHz, "kHz"],
        ["Angular frequency", result.angularFrequency, "rad/s"],
        ["Period", result.periodMilliseconds, "ms"]
      ];
      rows.forEach(([label, value, unit]) => {
        const paragraph = document.createElement("p");
        const strong = document.createElement("strong");
        strong.textContent = label + ": ";
        paragraph.appendChild(strong);
        paragraph.appendChild(document.createTextNode(value.toLocaleString(undefined, { maximumFractionDigits: 6 }) + " " + unit));
        output.appendChild(paragraph);
      });
      output.hidden = false;
    } catch (error) {
      output.replaceChildren();
      const message = document.createElement("p");
      message.textContent = error.message;
      output.appendChild(message);
      output.hidden = false;
    }
  }
  form.addEventListener("submit", (event) => { event.preventDefault(); render(); });
  form.addEventListener("input", render);
  render();
})(typeof window !== "undefined" ? window : globalThis);
