/* GPA to Percentage Calculator — ToolPixi (added 2026-12-01).
   The 4.0-scale page: converts GPA to percentage (and back) with BOTH
   standard North American references — the linear scale (GPA × 25) and
   the College Board-style letter-grade bands — plus Australia's 7.0
   scale and the CGPA board presets shared with the CGPA calculator.
   Runs entirely in the browser; nothing is uploaded. */
(function () {
  "use strict";

  /* ---- pure logic (also exported for testing) ---- */
  // Bands published by Pakistan's HEC for the 4.00 scale.
  var HEC_BANDS = [
    [4.00, 4.00, 90, 100], [3.70, 3.99, 85, 89], [3.30, 3.69, 80, 84],
    [3.00, 3.29, 75, 79], [2.70, 2.99, 70, 74], [2.30, 2.69, 65, 69],
    [2.00, 2.29, 60, 64], [1.70, 1.99, 55, 59], [1.30, 1.69, 50, 54],
    [1.00, 1.29, 45, 49], [0.00, 0.99, 0, 44]
  ];
  // The standard US letter-grade bands: [grade points, letter, % low, % high].
  var US_BANDS = [
    [4.0, "A", 93, 100], [3.7, "A−", 90, 92], [3.3, "B+", 87, 89],
    [3.0, "B", 83, 86], [2.7, "B−", 80, 82], [2.3, "C+", 77, 79],
    [2.0, "C", 73, 76], [1.7, "C−", 70, 72], [1.3, "D+", 67, 69],
    [1.0, "D", 65, 66], [0.0, "F", 0, 64]
  ];
  // The band a GPA belongs to: the highest band whose grade points it
  // reaches (3.5 reaches the B+ band's 3.3, so it reads as B+, 87–89%).
  function bandForGpa(g) {
    for (var i = 0; i < US_BANDS.length; i++) {
      if (g >= US_BANDS[i][0]) { var b = US_BANDS[i]; return { points: b[0], letter: b[1], lo: b[2], hi: b[3] }; }
    }
    var f = US_BANDS[US_BANDS.length - 1];
    return { points: f[0], letter: f[1], lo: f[2], hi: f[3] };
  }
  // The band a percentage belongs to: the band whose range contains it;
  // a percentage in the one-point gaps between bands reads as the band
  // below it (92.5% reads as A−, not A).
  function bandForPct(p) {
    for (var i = 0; i < US_BANDS.length; i++) {
      var b = US_BANDS[i];
      if (p >= b[2] && p <= b[3]) return { points: b[0], letter: b[1], lo: b[2], hi: b[3] };
    }
    for (var j = 0; j < US_BANDS.length; j++) {
      var c = US_BANDS[j];
      if (p >= c[2]) return { points: c[0], letter: c[1], lo: c[2], hi: c[3] };
    }
    var f = US_BANDS[US_BANDS.length - 1];
    return { points: f[0], letter: f[1], lo: f[2], hi: f[3] };
  }

  var PRESETS = {
    scale4: { label: "USA & Canada — 4.0 GPA scale", scale: 4, formula: "Pourcentage = GPA × 25",
              fwd: function (c) { return c * 25; }, rev: function (p) { return p / 25; } },
    au:     { label: "Australia — 7.0 GPA scale", scale: 7, formula: "Pourcentage = (GPA ÷ 7) × 100",
              fwd: function (c) { return c / 7 * 100; }, rev: function (p) { return p / 100 * 7; } },
    cbse:   { label: "CBSE / CISCE (India, 10-point CGPA)", scale: 10, formula: "Percentage = CGPA × 9.5",
              fwd: function (c) { return c * 9.5; }, rev: function (p) { return p / 9.5; } },
    vtu:    { label: "VTU — Visvesvaraya Technological University", scale: 10, formula: "Percentage = (CGPA − 0.75) × 10",
              fwd: function (c) { return (c - 0.75) * 10; }, rev: function (p) { return p / 10 + 0.75; } },
    anna:   { label: "Anna University", scale: 10, formula: "Pourcentage = CGPA × 10",
              fwd: function (c) { return c * 10; }, rev: function (p) { return p / 10; } },
    aktu:   { label: "AKTU — Dr. A.P.J. Abdul Kalam Technical University", scale: 10, formula: "Pourcentage = CGPA × 10",
              fwd: function (c) { return c * 10; }, rev: function (p) { return p / 10; } },
    gtu:    { label: "GTU — Gujarat Technological University", scale: 10, formula: "Percentage = (CGPA − 0.5) × 10",
              fwd: function (c) { return (c - 0.5) * 10; }, rev: function (p) { return p / 10 + 0.5; } },
    jntu:   { label: "JNTU — Jawaharlal Nehru Technological University", scale: 10, formula: "Percentage = (CGPA − 0.5) × 10",
              fwd: function (c) { return (c - 0.5) * 10; }, rev: function (p) { return p / 10 + 0.5; } },
    mu:     { label: "Mumbai University", scale: 10, formula: "Percentage = 7.1 × CGPA + 11",
              fwd: function (c) { return 7.1 * c + 11; }, rev: function (p) { return (p - 11) / 7.1; } },
    hec:    { label: "HEC Pakistan (4.00 scale — band table)", scale: 4, bands: true,
              formula: "Tableau des tranches HEC (une tranche CGPA correspond à une plage de pourcentage)" },
    custom: { label: "Multiplicateur personnalisé", scale: 10, custom: true,
              formula: "Pourcentage = (valeur − soustraction) × multiplicateur" }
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
  // convert(mode, presetKey, value, mult, sub) — same contract as the
  // CGPA calculator: {value} for point results, {lo, hi, mid, band} for HEC.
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

  var api = { PRESETS: PRESETS, HEC_BANDS: HEC_BANDS, US_BANDS: US_BANDS, convert: convert,
              bandForGpa: bandForGpa, bandForPct: bandForPct,
              hecForward: hecForward, hecReverse: hecReverse };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.TP_GPA_PCT = api;
  if (typeof document === "undefined") return;

  /* ---- page wiring ---- */
  var panel = document.getElementById("gpa-to-percentage-calculator");
  if (!panel) return;
  var mode = "fwd";
  var fwdBtn = document.getElementById("gp-mode-fwd");
  var revBtn = document.getElementById("gp-mode-rev");
  var presetEl = document.getElementById("gp-preset");
  var valueEl = document.getElementById("gp-value");
  var valueLabel = document.getElementById("gp-value-label");
  var customBox = document.getElementById("gp-custom");
  var multEl = document.getElementById("gp-mult");
  var subEl = document.getElementById("gp-sub");
  var bigEl = document.getElementById("gp-big");
  var resultEl = document.getElementById("gp-result");
  var bandEl = document.getElementById("gp-band");
  var noteEl = document.getElementById("gp-note");

  Object.keys(PRESETS).forEach(function (k) {
    var o = document.createElement("option");
    o.value = k; o.textContent = PRESETS[k].label;
    presetEl.appendChild(o);
  });
  presetEl.value = "scale4";

  function fmt(n, dp) {
    return String(Math.round(n * Math.pow(10, dp)) / Math.pow(10, dp));
  }
  function shortLabel(P) { return P.label.replace(/ scale$/, ""); }
  function setMode(m) {
    mode = m;
    fwdBtn.classList.toggle("on", m === "fwd");
    revBtn.classList.toggle("on", m === "rev");
    valueLabel.innerHTML = m === "fwd" ? "Votre GPA" : "Your percentage <span class=\"hint\">(0–100)</span>";
    valueEl.placeholder = m === "fwd" ? "e.g. 3.5" : "e.g. 90";
    run();
  }
  function run() {
    tpHideError("gp-err");
    if (resultEl) resultEl.classList.remove("show");
    var key = presetEl.value;
    var P = PRESETS[key];
    customBox.style.display = P.custom ? "" : "none";
    bandEl.style.display = "none";
    var v = parseFloat(valueEl.value);
    if (isNaN(v)) { bigEl.textContent = "—"; noteEl.textContent = ""; return; }
    var max = mode === "fwd" ? P.scale : 100;
    if (v < 0 || v > max) {
      tpShowError("gp-err", mode === "fwd"
        ? "Saisissez un GPA entre 0 et " + P.scale + " for this scale."
        : "Enter a percentage between 0 and 100.");
      bigEl.textContent = "—"; noteEl.textContent = "";
      return;
    }
    var mult = parseFloat(multEl.value), sub = parseFloat(subEl.value);
    if (P.custom && (isNaN(mult) || mult === 0)) {
      tpShowError("gp-err", "Enter a multiplier (for example 9.5).");
      bigEl.textContent = "—"; noteEl.textContent = "";
      return;
    }
    var r = convert(mode, key, v, isNaN(mult) ? 9.5 : mult, isNaN(sub) ? 0 : sub);
    if (!r) { bigEl.textContent = "—"; noteEl.textContent = ""; return; }
    if (resultEl) resultEl.classList.add("show");
    if (mode === "fwd") {
      if (r.band) {
        bigEl.textContent = fmt(r.lo, 0) + "–" + fmt(r.hi, 0) + "%";
        noteEl.textContent = "La HEC publie des tranches, pas un chiffre unique : un GPA de " + fmt(v, 2) +
          " se situe dans la tranche " + fmt(r.lo, 0) + "–" + fmt(r.hi, 0) + "% band (midpoint " + fmt(r.mid, 1) + "%). " + P.formula + ".";
      } else {
        bigEl.textContent = fmt(r.value, 2) + "%";
        if (key === "scale4") {
          var b = bandForGpa(v);
          bandEl.style.display = "";
          bandEl.innerHTML = "Letter-grade band: <strong>" + b.letter + " — " + b.lo + "–" + b.hi + "%</strong>";
          noteEl.textContent = "Échelle linéaire : " + fmt(v, 2) + " × 25 = " + fmt(r.value, 2) + "%. " +
            "Échelle par tranches : un GPA de " + fmt(v, 2) + " atteint la tranche " + b.letter + " (" + b.lo + "–" + b.hi + "%). " +
            "No official US conversion exists, so this page shows both standard references — the explanation is below.";
        } else {
          noteEl.textContent = P.formula + "  →  " + fmt(v, 2) + " = " + fmt(r.value, 2) + "% on the " + shortLabel(P) + " scale.";
        }
      }
    } else {
      if (r.band) {
        bigEl.textContent = fmt(r.lo, 2) + "–" + fmt(r.hi, 2);
        noteEl.textContent = "Un pourcentage de " + fmt(v, 1) + "% falls in the HEC band for GPA " +
          fmt(r.lo, 2) + "–" + fmt(r.hi, 2) + ". " + P.formula + ".";
      } else {
        bigEl.textContent = fmt(r.value, 2);
        if (key === "scale4") {
          var bb = bandForPct(v);
          bandEl.style.display = "";
          bandEl.innerHTML = "Letter-grade band: <strong>" + bb.letter + " — " + fmt(bb.points, 1) + " GPA</strong>";
          noteEl.textContent = "Échelle linéaire : " + fmt(v, 1) + " ÷ 25 = " + fmt(r.value, 2) + ". " +
            "Échelle par tranches : " + fmt(v, 1) + "% is a " + bb.letter + ", qui correspond à " + fmt(bb.points, 1) + " grade points. " +
            "Les évaluateurs qui convertissent par tranches enregistreraient " + fmt(bb.points, 1) + " ; un formulaire utilisant l'échelle linéaire demande " + fmt(r.value, 2) + ".";
        } else {
          noteEl.textContent = P.formula + "  →  " + fmt(v, 2) + "% = a GPA of " + fmt(r.value, 2) + " sur l'échelle " + shortLabel(P) + " scale.";
        }
      }
    }
  }
  fwdBtn.addEventListener("click", function () { setMode("fwd"); });
  revBtn.addEventListener("click", function () { setMode("rev"); });
  presetEl.addEventListener("change", run);
  valueEl.addEventListener("input", run);
  multEl.addEventListener("input", run);
  subEl.addEventListener("input", run);
  document.getElementById("gp-go").addEventListener("click", run);
  run();
})();
