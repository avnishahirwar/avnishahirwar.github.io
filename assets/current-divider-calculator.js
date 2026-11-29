(function (root) {
  "use strict";
  function calculate(totalCurrent, resistances) {
    const current = Number(totalCurrent);
    if (!Number.isFinite(current) || current < 0) throw new RangeError("Total current must be a finite, non-negative value.");
    if (!Array.isArray(resistances) || resistances.length < 2) throw new RangeError("Enter at least two branch resistances.");
    const values = resistances.map(Number);
    if (values.some((value) => !Number.isFinite(value) || value <= 0)) throw new RangeError("Every branch resistance must be a finite value greater than zero.");
    const conductanceSum = values.reduce((sum, resistance) => sum + 1 / resistance, 0);
    if (!Number.isFinite(conductanceSum) || conductanceSum <= 0) throw new RangeError("The branch conductance total is outside the supported range.");
    const currents = values.map((resistance) => current * (1 / resistance) / conductanceSum);
    return { branchCurrents: currents, totalCurrent: current, calculatedTotal: currents.reduce((sum, value) => sum + value, 0), equivalentResistance: 1 / conductanceSum };
  }
  if (typeof module !== "undefined" && module.exports) module.exports = { calculate };
  root.FCCurrentDivider = { calculate };
  if (typeof document === "undefined") return;
  const form = document.getElementById("current-divider-form");
  const output = document.getElementById("current-divider-output");
  if (!form || !output) return;
  const currentField = document.getElementById("total-current");
  const resistanceFields = Array.from(form.querySelectorAll("[data-resistance]"));
  function showMessage(message) {
    output.replaceChildren();
    const paragraph = document.createElement("p");
    paragraph.className = "result-message";
    paragraph.textContent = message;
    output.appendChild(paragraph);
  }
  function render() {
    const entered = resistanceFields.filter((field) => field.value.trim() !== "").map((field) => ({ name: field.dataset.label, value: Number(field.value) }));
    if (currentField.value.trim() === "" || entered.length < 2) {
      showMessage("Enter the total current and at least two branch resistances to calculate.");
      return;
    }
    try {
      const result = calculate(Number(currentField.value), entered.map((item) => item.value));
      output.replaceChildren();
      const summary = document.createElement("p");
      summary.className = "result-message";
      summary.textContent = "Branch currents (DC resistive parallel circuit):";
      output.appendChild(summary);
      const table = document.createElement("table");
      const caption = document.createElement("caption");
      caption.textContent = "Calculated current in each branch";
      table.appendChild(caption);
      const head = document.createElement("thead");
      head.innerHTML = "<tr><th scope=\"col\">Branch</th><th scope=\"col\">Resistance</th><th scope=\"col\">Current</th></tr>";
      table.appendChild(head);
      const body = document.createElement("tbody");
      entered.forEach((item, index) => {
        const row = document.createElement("tr");
        [item.name, item.value.toLocaleString(undefined, { maximumFractionDigits: 6 }) + " Ω", result.branchCurrents[index].toLocaleString(undefined, { maximumFractionDigits: 6 }) + " A"].forEach((value) => {
          const cell = document.createElement("td");
          cell.textContent = value;
          row.appendChild(cell);
        });
        body.appendChild(row);
      });
      table.appendChild(body);
      output.appendChild(table);
      const total = document.createElement("p");
      total.className = "result-message";
      total.textContent = "Equivalent resistance: " + result.equivalentResistance.toLocaleString(undefined, { maximumFractionDigits: 6 }) + " Ω · Sum of branch currents: " + result.calculatedTotal.toLocaleString(undefined, { maximumFractionDigits: 6 }) + " A";
      output.appendChild(total);
    } catch (error) { showMessage(error.message); }
  }
  form.addEventListener("submit", (event) => { event.preventDefault(); render(); });
  form.addEventListener("input", render);
  render();
})(typeof window !== "undefined" ? window : globalThis);
