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
    USD: { n: "Dólar americano", c: 0.49, q: 0.09 }, EUR: { n: "Euro", c: 0.39, q: 0.07 },
    GBP: { n: "Libra esterlina", c: 0.39, q: 0.07 }, AUD: { n: "Dólar australiano", c: 0.59, q: 0.12 },
    CAD: { n: "Dólar canadense", c: 0.59, q: 0.11 }, CHF: { n: "Franco suíço", c: 0.49, q: 0.08 },
    JPY: { n: "Iene japonês", c: 49, q: 9 }, HKD: { n: "Dólar de Hong Kong", c: 3.79, q: 0.70 },
    SGD: { n: "Dólar de Singapura", c: 0.69, q: 0.12 }, NZD: { n: "Dólar neozelandês", c: 0.69, q: 0.13 },
    SEK: { n: "Coroa sueca", c: 4.09, q: 0.76 }, DKK: { n: "Coroa dinamarquesa", c: 2.90, q: 0.56 },
    NOK: { n: "Coroa norueguesa", c: 3.90, q: 0.77 }, PLN: { n: "Zloty polonês", c: 1.89, q: 0.34 },
    CZK: { n: "Coroa tcheca", c: 9.00, q: 1.90 }, HUF: { n: "Forint húngaro", c: 149, q: 29 },
    ILS: { n: "Shekel israelense", c: 1.60, q: 0.30 }, MXN: { n: "Peso mexicano", c: 9.00, q: 1.79 },
    BRL: { n: "Real brasileiro", c: 2.90, q: 0.50 }, MYR: { n: "Ringgit malaio", c: 2.00, q: 0.40 },
    PHP: { n: "Peso filipino", c: 25.00, q: 4.40 }, THB: { n: "Baht tailandês", c: 15.00, q: 2.90 },
    TWD: { n: "Dólar taiwanês", c: 14.00, q: 3.00 }, RUB: { n: "Rublo russo", c: 39.00, q: 6.90 }
  };
  var TYPES = {
    checkout: { label: "PayPal Checkout (incl. Guest Checkout e Venmo)", rate: 3.49, fixed: "c" },
    card:     { label: "Pagamento padrão com cartão de crédito / débito", rate: 2.99, fixed: "c" },
    goods:    { label: "Bens e serviços (enviar / receber dinheiro)", rate: 2.99, fixed: null },
    qr:       { label: "Pagamento por QR code (presencial)", rate: 2.29, fixed: "q" },
    paylater: { label: "PayPal Pay Later", rate: 4.99, fixed: "c" },
    custom:   { label: "Taxa personalizada", rate: null, fixed: null }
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
      return new Intl.NumberFormat("pt-BR", { style: "currency", currency: code }).format(n);
    } catch (e) {
      return code + " " + (Math.round(n * 100) / 100);
    }
  }
  function setMode(m) {
    mode = m;
    fwdBtn.classList.toggle("on", m === "fwd");
    revBtn.classList.toggle("on", m === "rev");
    amountLabel.textContent = m === "fwd" ? "Valor do pagamento" : "Valor que você quer receber";
    bigLabel.textContent = m === "fwd" ? "Você recebe" : "Cobrar do comprador";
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
      tpShowError("pp-err", "Digite uma taxa percentual entre 0 e 100.");
      bigEl.textContent = "—"; feeEl.textContent = ""; noteEl.textContent = "";
      return;
    }
    var rateTxt = (Math.round(rate * 100) / 100) + "%";
    if (resultEl) resultEl.classList.add("show");
    if (mode === "fwd") {
      var r = forward(amt, rate, fixed);
      bigEl.textContent = money(r.net, code);
      feeEl.innerHTML = "Taxa do PayPal: <strong>" + money(r.fee, code) + "</strong> em " + money(amt, code);
      noteEl.textContent = "Taxa usada: " + rateTxt + (fixed ? " + " + money(fixed, code) + " de taxa fixa" : ", sem taxa fixa") +
        (intlEl.checked && !isCustom ? " (inclui o acréscimo internacional de +1,50%)" : "") + ".";
    } else {
      var rv = reverse(amt, rate, fixed);
      bigEl.textContent = money(rv.charge, code);
      feeEl.innerHTML = "Taxa do PayPal sobre essa cobrança: <strong>" + money(rv.fee, code) + "</strong> — restando exatamente " + money(amt, code);
      noteEl.textContent = "Taxa usada: " + rateTxt + (fixed ? " + " + money(fixed, code) + " de taxa fixa" : ", sem taxa fixa") +
        (intlEl.checked && !isCustom ? " (inclui o acréscimo internacional de +1,50%)" : "") +
        ". Formula: (" + money(amt, code) + " + taxa fixa) ÷ (1 − taxa).";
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
