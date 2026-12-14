/*!
 * Friendly Calculator - generic tool renderer.
 * A page defines window.FC_TOOL = { fields, compute, note } before this script
 * runs. The renderer builds the form, validates input, computes results and
 * writes them into the page's result panel. Nothing is sent anywhere: every
 * calculation happens in the browser.
 */
(function () {
  "use strict";

  var fmt = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
  var money = new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0
  });

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "text") node.textContent = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (child) { node.appendChild(child); });
    return node;
  }

  function readValue(input, field) {
    var raw = String(input.value).trim();
    if (raw === "") return field && field.type === "date" ? "" : NaN;
    if (field && field.type === "date") return raw;
    if (field && field.type === "select") return Number(raw);
    var number = Number(raw.replace(/,/g, ""));
    return isFinite(number) ? number : NaN;
  }

  function buildField(field) {
    var id = "fc-f-" + field.id;
    var wrap = el("div", { "class": "fc-field" });
    var label = el("label", { "for": id, text: field.label + (field.unit ? " (" + field.unit + ")" : "") });
    var input;
    if (field.type === "select") {
      input = el("select", { id: id, name: field.id });
      (field.options || []).forEach(function (option) {
        var node = el("option", { value: String(option[0]), text: option[1] });
        if (String(field.value) === String(option[0])) node.selected = true;
        input.appendChild(node);
      });
    } else {
      input = el("input", {
        id: id, name: field.id,
        type: field.type === "date" ? "date" : "number",
        inputmode: field.type === "date" ? undefined : "decimal",
        step: field.step || "any",
        value: field.value !== undefined ? String(field.value) : ""
      });
      if (field.min !== undefined) input.setAttribute("min", String(field.min));
      if (field.max !== undefined) input.setAttribute("max", String(field.max));
      input.required = true;
    }
    wrap.appendChild(label);
    wrap.appendChild(input);
    if (field.help) wrap.appendChild(el("p", { "class": "fc-muted fc-help", text: field.help }));
    return wrap;
  }

  function render(config) {
    var form = document.getElementById("fc-tool-form");
    var out = document.getElementById("fc-tool-out");
    if (!form || !out) return;
    var host = document.getElementById("fc-tool-fields");
    config.fields.forEach(function (field) { host.appendChild(buildField(field)); });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var values = {};
      config.fields.forEach(function (field) {
        var input = document.getElementById("fc-f-" + field.id);
        values[field.id] = readValue(input, field);
      });
      out.innerHTML = "";

      var invalid = config.fields.filter(function (field) {
        var value = values[field.id];
        if (field.type === "date") return !value;
        return !isFinite(value) || (field.min !== undefined && value < field.min) ||
          (field.max !== undefined && value > field.max);
      });
      if (invalid.length) {
        out.appendChild(el("p", { "class": "fc-error", role: "alert",
          text: "Enter a valid " + invalid[0].label.toLowerCase() + "." }));
        return;
      }

      var result;
      try {
        result = config.compute(values, { fmt: fmt, money: money });
      } catch (error) {
        out.appendChild(el("p", { "class": "fc-error", role: "alert",
          text: "These values cannot be calculated. Check the inputs." }));
        return;
      }
      if (!result) return;

      var head = el("div", { "class": "fc-result" });
      head.appendChild(el("p", { "class": "fc-muted", text: result.label }));
      head.appendChild(el("p", { "class": "fc-result-value", text: result.value }));
      out.appendChild(head);

      (result.rows || []).forEach(function (row) {
        var line = el("div", { "class": "fc-result-row" });
        line.appendChild(el("span", { text: row[0] }));
        line.appendChild(el("strong", { text: row[1] }));
        out.appendChild(line);
      });

      if (result.steps && result.steps.length) {
        var box = el("div", { "class": "fc-steps" });
        box.appendChild(el("h3", { text: "How this was calculated" }));
        var list = el("ol", null, result.steps.map(function (step) {
          return el("li", { text: step });
        }));
        box.appendChild(list);
        out.appendChild(box);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { render(window.FC_TOOL || {}); });
  } else {
    render(window.FC_TOOL || {});
  }
})();
