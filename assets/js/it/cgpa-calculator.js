/* CGPA to Percentage Calculator — ToolPixi (added 2026-12-01).
   Converts CGPA to percentage (and back) using the published formula for
   each board/university, plus HEC Pakistan's band table and a custom
   multiplier. Runs entirely in the browser; nothing is uploaded. */
(function () {
  "use strict";

  /* ---- pure logic (also exported for testing) ---- */
  // Bands published by Pakistan's HEC for the 4.00 scale: a CGPA falls in a
  // band and the percentage is a range, not a single figure.
  var HEC_BANDS = [
    [4.00, 4.00, 90, 100], [3.70, 3.99, 85, 89], [3.30, 3.69, 80, 84],
    [3.00, 3.29, 75, 79], [2.70, 2.99, 70, 74], [2.30, 2.69, 65, 69],
    [2.00, 2.29, 60, 64], [1.70, 1.99, 55, 59], [1.30, 1.69, 50, 54],
    [1.00, 1.29, 45, 49], [0.00, 0.99, 0, 44]
  ];
  var PRESETS = {
    cbse:   { label: "CBSE / CISCE (India, 10 punti)", scale: 10, formula: "Percentuale = CGPA × 9.5",
              fwd: function (c) { return c * 9.5; }, rev: function (p) { return p / 9.5; } },
    scale4: { label: "USA e Canada — scala GPA 4.0", scale: 4, formula: "Percentuale = GPA × 25",
              fwd: function (c) { return c * 25; }, rev: function (p) { return p / 25; } },
    au:     { label: "Australia — scala GPA 7.0", scale: 7, formula: "Percentuale = (GPA ÷ 7) × 100",
              fwd: function (c) { return c / 7 * 100; }, rev: function (p) { return p / 100 * 7; } },
    vtu:    { label: "VTU — Visvesvaraya Technological University", scale: 10, formula: "Percentuale = (CGPA − 0.75) × 10",
              fwd: function (c) { return (c - 0.75) * 10; }, rev: function (p) { return p / 10 + 0.75; } },
    anna:   { label: "Anna University", scale: 10, formula: "Percentuale = CGPA × 10",
              fwd: function (c) { return c * 10; }, rev: function (p) { return p / 10; } },
    aktu:   { label: "AKTU — Dr. A.P.J. Abdul Kalam Technical University", scale: 10, formula: "Percentuale = CGPA × 10",
              fwd: function (c) { return c * 10; }, rev: function (p) { return p / 10; } },
    gtu:    { label: "GTU — Gujarat Technological University", scale: 10, formula: "Percentuale = (CGPA − 0.5) × 10",
              fwd: function (c) { return (c - 0.5) * 10; }, rev: function (p) { return p / 10 + 0.5; } },
    jntu:   { label: "JNTU — Jawaharlal Nehru Technological University", scale: 10, formula: "Percentuale = (CGPA − 0.5) × 10",
              fwd: function (c) { return (c - 0.5) * 10; }, rev: function (p) { return p / 10 + 0.5; } },
    mu:     { label: "Mumbai University", scale: 10, formula: "Percentuale = 7.1 × CGPA + 11",
              fwd: function (c) { return 7.1 * c + 11; }, rev: function (p) { return (p - 11) / 7.1; } },
    hec:    { label: "HEC Pakistan (scala 4.00 — tabella delle fasce)", scale: 4, bands: true,
              formula: "Tabella delle fasce HEC (una fascia CGPA corrisponde a un intervallo percentuale)" },
    custom: { label: "Moltiplicatore personalizzato", scale: 10, custom: true,
              formula: "Percentuale = (CGPA − valore da sottrarre) × moltiplicatore" }
  };

  function hecForward(c) {
    for (var i = 0; i < HEC_BANDS.length; i++) {
      var b = HEC_BANDS[i];
      if (c >= b[0] && c <= b[1]) return { lo: b[2], hi: b[3], mid: (b[2] + b[3]) / 2 };
    }
    return null;
  }
  function hecReverse(p) {
    for (var i = 0; i < HEC_BANDS.length; i++) {
      var b = HEC_BANDS[i];
      if (p >= b[2] && p <= b[3]) return { lo: b[0], hi: b[1], mid: (b[0] + b[1]) / 2 };
    }
    return null;
  }
  // convert(mode, presetKey, value, mult, sub)
  // mode "fwd": CGPA -> percentage. mode "rev": percentage -> CGPA.
  // Returns {value} for point results or {lo, hi, mid} for band results.
  function convert(mode, key, value, mult, sub) {
    var P = PRESETS[key];
    if (!P) return null;
    if (P.bands) {
      var r = mode === "fwd" ? hecForward(value) : hecReverse(value);
      return r ? { lo: r.lo, hi: r.hi, mid: r.mid, band: true } : null;
    }
    if (P.custom) {
      if (mode === "fwd") return { value: (value - sub) * mult };
      return { value: value / mult + sub };
    }
    return { value: mode === "fwd" ? P.fwd(value) : P.rev(value) };
  }

  var api = { PRESETS: PRESETS, HEC_BANDS: HEC_BANDS, convert: convert,
              hecForward: hecForward, hecReverse: hecReverse };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.TP_CGPA = api;
  if (typeof document === "undefined") return;

  /* ---- page wiring ---- */
  var panel = document.getElementById("cgpa-to-percentage-calculator");
  if (!panel) return;
  var mode = "fwd";
  var fwdBtn = document.getElementById("cg-mode-fwd");
  var revBtn = document.getElementById("cg-mode-rev");
  var presetEl = document.getElementById("cg-preset");
  var valueEl = document.getElementById("cg-value");
  var valueLabel = document.getElementById("cg-value-label");
  var customBox = document.getElementById("cg-custom");
  var multEl = document.getElementById("cg-mult");
  var subEl = document.getElementById("cg-sub");
  var bigEl = document.getElementById("cg-big");
  var resultEl = document.getElementById("cg-result");
  var noteEl = document.getElementById("cg-note");

  Object.keys(PRESETS).forEach(function (k) {
    var o = document.createElement("option");
    o.value = k; o.textContent = PRESETS[k].label;
    presetEl.appendChild(o);
  });
  presetEl.value = "cbse";

  function fmt(n, dp) {
    return String(Math.round(n * Math.pow(10, dp)) / Math.pow(10, dp));
  }
  function shortLabel(P) { return P.label.replace(/ scale$/, ""); }
  function setMode(m) {
    mode = m;
    fwdBtn.classList.toggle("on", m === "fwd");
    revBtn.classList.toggle("on", m === "rev");
    valueLabel.innerHTML = m === "fwd" ? "Il tuo CGPA" : "La tua percentuale <span class=\"hint\">(0–100)</span>";
    valueEl.placeholder = m === "fwd" ? "es. 8.5" : "es. 80.75";
    run();
  }
  function run() {
    tpHideError("cg-err");
    if (resultEl) resultEl.classList.remove("show");
    var key = presetEl.value;
    var P = PRESETS[key];
    customBox.style.display = P.custom ? "" : "none";
    var v = parseFloat(valueEl.value);
    if (isNaN(v)) { bigEl.textContent = "—"; noteEl.textContent = ""; return; }
    var max = mode === "fwd" ? P.scale : 100;
    if (v < 0 || v > max) {
      tpShowError("cg-err", mode === "fwd"
        ? "Inserisci un CGPA tra 0 e " + P.scale + " per questa scala."
        : "Inserisci una percentuale tra 0 e 100.");
      bigEl.textContent = "—"; noteEl.textContent = "";
      return;
    }
    var mult = parseFloat(multEl.value), sub = parseFloat(subEl.value);
    if (P.custom && (isNaN(mult) || mult === 0)) {
      tpShowError("cg-err", "Inserisci un moltiplicatore (per esempio 9.5).");
      bigEl.textContent = "—"; noteEl.textContent = "";
      return;
    }
    var r = convert(mode, key, v, isNaN(mult) ? 9.5 : mult, isNaN(sub) ? 0 : sub);
    if (!r) { bigEl.textContent = "—"; noteEl.textContent = ""; return; }
    if (resultEl) resultEl.classList.add("show");
    if (mode === "fwd") {
      if (r.band) {
        bigEl.textContent = fmt(r.lo, 0) + "–" + fmt(r.hi, 0) + "%";
        noteEl.textContent = "HEC pubblica fasce, non un singolo valore: un CGPA di " + fmt(v, 2) +
          " si trova nella fascia " + fmt(r.lo, 0) + "–" + fmt(r.hi, 0) + "% (punto medio " + fmt(r.mid, 1) + "%). " + P.formula + ".";
      } else {
        bigEl.textContent = fmt(r.value, 2) + "%";
        noteEl.textContent = P.formula + "  →  " + fmt(v, 2) + " CGPA = " + fmt(r.value, 2) + "% sulla scala " + shortLabel(P) + ".";
      }
    } else {
      if (r.band) {
        bigEl.textContent = fmt(r.lo, 2) + "–" + fmt(r.hi, 2);
        noteEl.textContent = "Una percentuale di " + fmt(v, 1) + "% rientra nella fascia HEC per CGPA " +
          fmt(r.lo, 2) + "–" + fmt(r.hi, 2) + ". " + P.formula + ".";
      } else {
        bigEl.textContent = fmt(r.value, 2);
        noteEl.textContent = P.formula + "  →  " + fmt(v, 2) + "% = un CGPA di " + fmt(r.value, 2) + " sulla scala " + shortLabel(P) + ".";
      }
    }
  }
  fwdBtn.addEventListener("click", function () { setMode("fwd"); });
  revBtn.addEventListener("click", function () { setMode("rev"); });
  presetEl.addEventListener("change", run);
  valueEl.addEventListener("input", run);
  multEl.addEventListener("input", run);
  subEl.addEventListener("input", run);
  document.getElementById("cg-go").addEventListener("click", run);
  run();
})();
