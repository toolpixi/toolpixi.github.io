/* PayPal Fee Calculator — ToolPixi (added 2026-12-01).
   Rates are PayPal's published US merchant fees (paypal.com business fees
   page, checked 2026-12-01): PayPal Checkout 3.49% + fixed fee, standard
   card payments 2.99% + fixed fee, Goods & Services 2.99% with no fixed
   fee, QR code 2.29% + QR fixed fee, Pay Later 4.99% + fixed fee, and a
   +1.50% uplift on international commercial transactions. The fixed fee
   depends on the currency received. Runs entirely in the browser. */
(function () {
  "use strict";

  /* ---- data + pure logic (also exported for testing) ---- */
  // c = fixed fee for commercial transactions, q = fixed fee for QR code
  // transactions, both in the currency named.
  var FIXED = {
    USD: { n: "US-Dollar", c: 0.49, q: 0.09 }, EUR: { n: "Euro", c: 0.39, q: 0.07 },
    GBP: { n: "Britisches Pfund", c: 0.39, q: 0.07 }, AUD: { n: "Australischer Dollar", c: 0.59, q: 0.12 },
    CAD: { n: "Kanadischer Dollar", c: 0.59, q: 0.11 }, CHF: { n: "Schweizer Franken", c: 0.49, q: 0.08 },
    JPY: { n: "Japanischer Yen", c: 49, q: 9 }, HKD: { n: "Hongkong-Dollar", c: 3.79, q: 0.70 },
    SGD: { n: "Singapur-Dollar", c: 0.69, q: 0.12 }, NZD: { n: "Neuseeland-Dollar", c: 0.69, q: 0.13 },
    SEK: { n: "Schwedische Krone", c: 4.09, q: 0.76 }, DKK: { n: "Dänische Krone", c: 2.90, q: 0.56 },
    NOK: { n: "Norwegische Krone", c: 3.90, q: 0.77 }, PLN: { n: "Polnischer Złoty", c: 1.89, q: 0.34 },
    CZK: { n: "Tschechische Krone", c: 9.00, q: 1.90 }, HUF: { n: "Ungarischer Forint", c: 149, q: 29 },
    ILS: { n: "Israelischer Schekel", c: 1.60, q: 0.30 }, MXN: { n: "Mexikanischer Peso", c: 9.00, q: 1.79 },
    BRL: { n: "Brasilianischer Real", c: 2.90, q: 0.50 }, MYR: { n: "Malaysischer Ringgit", c: 2.00, q: 0.40 },
    PHP: { n: "Philippinischer Peso", c: 25.00, q: 4.40 }, THB: { n: "Thailändischer Baht", c: 15.00, q: 2.90 },
    TWD: { n: "Taiwan-Dollar", c: 14.00, q: 3.00 }, RUB: { n: "Russischer Rubel", c: 39.00, q: 6.90 }
  };
  var TYPES = {
    checkout: { label: "PayPal Checkout (inkl. Gast-Checkout & Venmo)", rate: 3.49, fixed: "c" },
    card:     { label: "Standard-Kredit-/Debitkartenzahlung", rate: 2.99, fixed: "c" },
    goods:    { label: "Waren & Dienstleistungen (Geld senden / empfangen)", rate: 2.99, fixed: null },
    qr:       { label: "QR-Code-Zahlung (vor Ort)", rate: 2.29, fixed: "q" },
    paylater: { label: "PayPal Pay Later", rate: 4.99, fixed: "c" },
    custom:   { label: "Eigener Satz", rate: null, fixed: null }
  };
  var INTL_UPLIFT = 1.50;

  function fixedFor(typeKey, currency) {
    var t = TYPES[typeKey], f = FIXED[currency];
    if (!t || !f || !t.fixed) return 0;
    return f[t.fixed];
  }
  // Forward: fee taken from a payment of `amount`.
  function forward(amount, ratePct, fixed) {
    var fee = amount * ratePct / 100 + fixed;
    return { fee: fee, net: amount - fee };
  }
  // Reverse: the amount to charge so that, after fees, `target` remains.
  function reverse(target, ratePct, fixed) {
    var charge = (target + fixed) / (1 - ratePct / 100);
    return { charge: charge, fee: charge - target };
  }

  var api = { FIXED: FIXED, TYPES: TYPES, INTL_UPLIFT: INTL_UPLIFT,
              fixedFor: fixedFor, forward: forward, reverse: reverse };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.TP_PAYPAL = api;
  if (typeof document === "undefined") return;

  /* ---- page wiring ---- */
  var panel = document.getElementById("paypal-fee-calculator");
  if (!panel) return;
  var mode = "fwd";
  var fwdBtn = document.getElementById("pp-mode-fwd");
  var revBtn = document.getElementById("pp-mode-rev");
  var amountEl = document.getElementById("pp-amount");
  var amountLabel = document.getElementById("pp-amount-label");
  var curEl = document.getElementById("pp-currency");
  var typeEl = document.getElementById("pp-type");
  var intlEl = document.getElementById("pp-intl");
  var customBox = document.getElementById("pp-custom");
  var rateEl = document.getElementById("pp-rate");
  var fixedEl = document.getElementById("pp-fixed");
  var bigEl = document.getElementById("pp-big");
  var resultEl = document.getElementById("pp-result");
  var bigLabel = document.getElementById("pp-big-label");
  var feeEl = document.getElementById("pp-fee");
  var noteEl = document.getElementById("pp-note");

  Object.keys(FIXED).forEach(function (code) {
    var o = document.createElement("option");
    o.value = code; o.textContent = code + " — " + FIXED[code].n;
    curEl.appendChild(o);
  });
  curEl.value = "USD";
  Object.keys(TYPES).forEach(function (k) {
    var o = document.createElement("option");
    o.value = k; o.textContent = TYPES[k].label;
    typeEl.appendChild(o);
  });
  typeEl.value = "checkout";

  function money(n, code) {
    try {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: code }).format(n);
    } catch (e) {
      return code + " " + (Math.round(n * 100) / 100);
    }
  }
  function setMode(m) {
    mode = m;
    fwdBtn.classList.toggle("on", m === "fwd");
    revBtn.classList.toggle("on", m === "rev");
    amountLabel.textContent = m === "fwd" ? "Zahlungsbetrag" : "Betrag, den du erhalten möchtest";
    bigLabel.textContent = m === "fwd" ? "Du erhältst" : "Vom Käufer zu verlangen";
    run();
  }
  function run() {
    tpHideError("pp-err");
    if (resultEl) resultEl.classList.remove("show");
    var code = curEl.value, tk = typeEl.value;
    var isCustom = tk === "custom";
    customBox.style.display = isCustom ? "" : "none";
    var rate, fixed;
    if (isCustom) {
      rate = parseFloat(rateEl.value);
      fixed = parseFloat(fixedEl.value);
      if (isNaN(fixed)) fixed = 0;
    } else {
      rate = TYPES[tk].rate;
      fixed = fixedFor(tk, code);
    }
    if (intlEl.checked && !isCustom) rate += INTL_UPLIFT;
    var amt = parseFloat(amountEl.value);
    if (isNaN(amt) || amt <= 0) { bigEl.textContent = "—"; feeEl.textContent = ""; noteEl.textContent = ""; return; }
    if (isNaN(rate) || rate < 0 || rate >= 100) {
      tpShowError("pp-err", "Gib einen Prozentsatz zwischen 0 und 100 ein.");
      bigEl.textContent = "—"; feeEl.textContent = ""; noteEl.textContent = "";
      return;
    }
    var rateTxt = (Math.round(rate * 100) / 100) + "%";
    if (resultEl) resultEl.classList.add("show");
    if (mode === "fwd") {
      var r = forward(amt, rate, fixed);
      bigEl.textContent = money(r.net, code);
      feeEl.innerHTML = "PayPal-Gebühr: <strong>" + money(r.fee, code) + "</strong> bei " + money(amt, code);
      noteEl.textContent = "Verwendeter Satz: " + rateTxt + (fixed ? " + " + money(fixed, code) + " Festgebühr" : ", keine Festgebühr") +
        (intlEl.checked && !isCustom ? " (inklusive +1,50 % Aufschlag für internationale Zahlungen)" : "") + ".";
    } else {
      var rv = reverse(amt, rate, fixed);
      bigEl.textContent = money(rv.charge, code);
      feeEl.innerHTML = "PayPal-Gebühr auf diesen Betrag: <strong>" + money(rv.fee, code) + "</strong> — dir bleiben genau " + money(amt, code);
      noteEl.textContent = "Verwendeter Satz: " + rateTxt + (fixed ? " + " + money(fixed, code) + " Festgebühr" : ", keine Festgebühr") +
        (intlEl.checked && !isCustom ? " (inklusive +1,50 % Aufschlag für internationale Zahlungen)" : "") +
        ". Formel: (" + money(amt, code) + " + Festgebühr) ÷ (1 − Satz).";
    }
  }
  fwdBtn.addEventListener("click", function () { setMode("fwd"); });
  revBtn.addEventListener("click", function () { setMode("rev"); });
  [amountEl, rateEl, fixedEl].forEach(function (el) { el.addEventListener("input", run); });
  [curEl, typeEl].forEach(function (el) { el.addEventListener("change", run); });
  intlEl.addEventListener("change", run);
  document.getElementById("pp-go").addEventListener("click", run);
  run();
})();
