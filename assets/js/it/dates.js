/* ToolPixi — date tools: age calculator, days between, days until */
// ==== PURE ====
/* Parse "YYYY-MM-DD" as a LOCAL date (avoids UTC off-by-one). Returns null if invalid. */
function tpParseYMD(str) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str || "");
  if (!m) return null;
  var y = +m[1], mo = +m[2], d = +m[3];
  var dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return dt;
}
function tpStartOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function tpDaysBetween(a, b) {
  var MS = 86400000;
  return Math.round((tpStartOfDay(b) - tpStartOfDay(a)) / MS);
}
/* Age as years/months/days from dob to "on" (both Date objects). */
function tpAgeYMD(dob, on) {
  var y = on.getFullYear() - dob.getFullYear();
  var m = on.getMonth() - dob.getMonth();
  var d = on.getDate() - dob.getDate();
  if (d < 0) {
    m -= 1;
    var prevMonthDays = new Date(on.getFullYear(), on.getMonth(), 0).getDate();
    d += prevMonthDays;
  }
  if (m < 0) { y -= 1; m += 12; }
  return { years: y, months: m, days: d };
}
function tpNextBirthday(dob, from) {
  var nb = new Date(from.getFullYear(), dob.getMonth(), dob.getDate());
  if (nb < tpStartOfDay(from)) nb = new Date(from.getFullYear() + 1, dob.getMonth(), dob.getDate());
  return nb;
}
function tpFmtDate(d) {
  return d.toLocaleDateString("it-IT", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}

// ==== DOM helpers ====
function tpCountdownCells(prefix, target) {
  function tick() {
    var now = new Date();
    var diff = target - now;
    var dEl = document.getElementById(prefix + "-d"), hEl = document.getElementById(prefix + "-h"),
        mEl = document.getElementById(prefix + "-m"), sEl = document.getElementById(prefix + "-s");
    if (!dEl) return;
    if (diff <= 0) {
      dEl.textContent = "0"; hEl.textContent = "0"; mEl.textContent = "0"; sEl.textContent = "0";
      var done = document.getElementById(prefix + "-done");
      if (done) done.style.display = "block";
      return;
    }
    // Days = CALENDAR days between today and the target date — the number
    // people mean by "giorni a" (and what tpDaysBetween / the generic
    // Days Until tool report). A plain floor(diff/86400000) reads one less
    // for most of every day. Fixed 2026-11-16.
    var days = tpDaysBetween(now, target);
    // Hours/min/sec = what is left of today (or, when the target falls
    // later today, the exact time left to it).
    var rem = days <= 0 ? diff : 86400000 - (now - tpStartOfDay(now)) - 1;
    var hrs = Math.floor(rem / 3600000);
    var min = Math.floor(rem / 60000) % 60;
    var sec = Math.floor(rem / 1000) % 60;
    dEl.textContent = days; hEl.textContent = hrs; mEl.textContent = min; sEl.textContent = sec;
    setTimeout(tick, 500);
  }
  tick();
}

// ==== DOM: Age calculator (mode: today | specific date) ====
(function () {
  var panel = document.getElementById("age-calc");
  if (!panel) return;
  var fixedMode = panel.getAttribute("data-mode") === "on-date";
  function currentOnDate() {
    if (fixedMode) return tpParseYMD(document.getElementById("ag-ondate").value);
    var v = document.getElementById("ag-ondate") ? document.getElementById("ag-ondate").value : "";
    return v ? tpParseYMD(v) : new Date();
  }
  function run() {
    tpHideError("ag-err");
    // D-3 (2026-11-23 audit): hide any previous result before validating, so
    // a validation error can never sit next to a stale computed result (the
    // auto-run on field change made that pairing possible: compute once,
    // then clear/shorten the 'on' date and the error appeared above the
    // old answer).
    document.getElementById("ag-result").classList.remove("show");
    var dob = tpParseYMD(document.getElementById("ag-dob").value);
    var on = currentOnDate();
    if (!dob) { tpShowError("ag-err", "Scegli una data di nascita."); return; }
    if (!on) { tpShowError("ag-err", "Scegli la data in cui calcolare l'età."); return; }
    if (tpStartOfDay(on) < tpStartOfDay(dob)) { tpShowError("ag-err", "La data 'al' è prima della data di nascita — invertile e riprova."); return; }
    var age = tpAgeYMD(dob, on);
    var totalDays = tpDaysBetween(dob, on);
    var totalMonths = age.years * 12 + age.months;
    var nb = tpNextBirthday(dob, on);
    document.getElementById("ag-headline").textContent =
      age.years + " anni, " + age.months + " mesi, " + age.days + " giorni";
    document.getElementById("ag-total-days").textContent = totalDays.toLocaleString() + " giorni";
    document.getElementById("ag-total-weeks").textContent = Math.floor(totalDays / 7).toLocaleString() + " settimane";
    document.getElementById("ag-total-months").textContent = totalMonths + " mesi";
    document.getElementById("ag-hours").textContent = (totalDays * 24).toLocaleString() + " ore";
    document.getElementById("ag-born").textContent = tpFmtDate(dob);
    document.getElementById("ag-next").textContent = tpFmtDate(nb) + " (" + tpDaysBetween(on, nb) + " giorni di distanza)";
    document.getElementById("ag-result").classList.add("show");
  }
  document.getElementById("ag-go").addEventListener("click", run);
  var od = document.getElementById("ag-ondate");
  if (od && !fixedMode) { /* optional today-default field */ }
  if (od) od.addEventListener("change", function () { if (document.getElementById("ag-dob").value) run(); });
  document.getElementById("ag-dob").addEventListener("change", function () { if (this.value) run(); });
})();

// ==== DOM: Days between dates ====
(function () {
  var panel = document.getElementById("days-between");
  if (!panel) return;
  function run() {
    tpHideError("db-err");
    var a = tpParseYMD(document.getElementById("db-from").value);
    var b = tpParseYMD(document.getElementById("db-to").value);
    if (!a || !b) { tpShowError("db-err", "Scegli entrambe le date."); return; }
    var diff = tpDaysBetween(a, b);
    var incl = document.getElementById("db-inclusive").checked;
    var days = Math.abs(diff) + (incl ? 1 : 0);
    document.getElementById("db-headline").textContent = days.toLocaleString() + " giorni";
    document.getElementById("db-weeks").textContent = (days / 7).toFixed(1) + " settimane";
    document.getElementById("db-months").textContent = (days / 30.44).toFixed(1) + " mesi";
    document.getElementById("db-years").textContent = (days / 365.25).toFixed(2) + " anni";
    document.getElementById("db-hours").textContent = (days * 24).toLocaleString() + " ore";
    document.getElementById("db-dir").textContent = diff >= 0
      ? tpFmtDate(b) + " è dopo " + tpFmtDate(a)
      : tpFmtDate(a) + " è dopo " + tpFmtDate(b);
    document.getElementById("db-result").classList.add("show");
  }
  document.getElementById("db-go").addEventListener("click", run);
  ["db-from", "db-to", "db-inclusive"].forEach(function (id) {
    document.getElementById(id).addEventListener("change", function () {
      if (document.getElementById("db-from").value && document.getElementById("db-to").value) run();
    });
  });
})();

// ==== DOM: Fixed-event countdown pages (Christmas / New Year / Ramadan) ====
(function () {
  var panel = document.getElementById("days-until-fixed");
  if (!panel) return;
  var kind = panel.getAttribute("data-event");
  var now = new Date(), y = now.getFullYear(), target;
  if (kind === "christmas") {
    target = new Date(y, 11, 25);
    if (target < tpStartOfDay(now)) target = new Date(y + 1, 11, 25);
    document.getElementById("du-date-label").textContent = "Giorno di Natale — " + tpFmtDate(target);
  } else if (kind === "new-year") {
    target = new Date(y + 1, 0, 1);
    document.getElementById("du-date-label").textContent = "Capodanno — " + tpFmtDate(target);
  } else if (kind === "eid") {
    // 1 Shawwal 1448 AH expected 9 Mar 2027 (Umm al-Qura calendar; may shift a day by moon sighting).
    target = new Date(2027, 2, 9);
    if (target < tpStartOfDay(now)) target = new Date(2028, 1, 27); // ~1 Shawwal 1449, tabular estimate
    document.getElementById("du-date-label").textContent = "Eid al-Fitr previsto — " + tpFmtDate(target);
  } else if (kind === "ramadan") {
    // 1 Ramadan 1448 AH = 7 Feb 2027 (tabular calendar; may shift a day by moon sighting).
    target = new Date(2027, 1, 7);
    if (target < tpStartOfDay(now)) target = new Date(2028, 0, 27); // ~1 Ramadan 1449, tabular estimate
    document.getElementById("du-date-label").textContent = "Inizio previsto del Ramadan — " + tpFmtDate(target);
  } else if (kind === "halloween") {
    target = new Date(y, 9, 31);
    if (target < tpStartOfDay(now)) target = new Date(y + 1, 9, 31);
    document.getElementById("du-date-label").textContent = "Halloween — " + tpFmtDate(target);
  } else if (kind === "thanksgiving") {
    // US Thanksgiving = the fourth Thursday of November, computed per year.
    function fourthThursday(yr) {
      var nov1 = new Date(yr, 10, 1);
      var firstThu = 1 + ((4 - nov1.getDay() + 7) % 7);
      return new Date(yr, 10, firstThu + 21);
    }
    target = fourthThursday(y);
    if (target < tpStartOfDay(now)) target = fourthThursday(y + 1);
    document.getElementById("du-date-label").textContent = "Ringraziamento USA — " + tpFmtDate(target);
  } else if (kind === "diwali") {
    // Diwali (Lakshmi Puja) follows the Hindu lunar calendar. Verified dates:
    // 2026-11-08 (Sun), 2027-10-29, 2028-10-17, 2029-11-05, 2030-10-26.
    var diwaliDates = [new Date(2026, 10, 8), new Date(2027, 9, 29), new Date(2028, 9, 17),
                       new Date(2029, 10, 5), new Date(2030, 9, 26)];
    target = null;
    for (var i = 0; i < diwaliDates.length; i++) {
      if (diwaliDates[i] >= tpStartOfDay(now)) { target = diwaliDates[i]; break; }
    }
    if (!target) {
      document.getElementById("du-date-label").textContent =
        "Il nostro elenco di date Diwali arriva fino al 2030 — questa pagina verrà aggiornata con le date future.";
    } else {
      document.getElementById("du-date-label").textContent = "Diwali (Lakshmi Puja) — " + tpFmtDate(target);
    }
  } else if (kind === "eid-adha") {
    // 10 Dhu al-Hijjah 1448 AH expected 16 May 2027 (tabular calendar; may shift a day by moon sighting).
    target = new Date(2027, 4, 16);
    if (target < tpStartOfDay(now)) target = new Date(2028, 4, 4); // ~10 Dhu al-Hijjah 1449, tabular estimate
    document.getElementById("du-date-label").textContent = "Eid al-Adha previsto — " + tpFmtDate(target);
  } else if (kind === "easter") {
    // Western Easter Sunday, computed with the Anonymous Gregorian algorithm.
    // Verified: 2026-04-05, 2027-03-28, 2028-04-16, 2029-04-01, 2030-04-21.
    function easterSunday(yr) {
      var a = yr % 19, b = Math.floor(yr / 100), c = yr % 100,
          d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
          g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
          i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7,
          m = Math.floor((a + 11 * h + 22 * l) / 451);
      var month = Math.floor((h + l - 7 * m + 114) / 31);
      var day = ((h + l - 7 * m + 114) % 31) + 1;
      return new Date(yr, month - 1, day);
    }
    target = easterSunday(y);
    if (target < tpStartOfDay(now)) target = easterSunday(y + 1);
    document.getElementById("du-date-label").textContent = "Domenica di Pasqua — " + tpFmtDate(target);
  } else if (kind === "valentine") {
    target = new Date(y, 1, 14);
    if (target < tpStartOfDay(now)) target = new Date(y + 1, 1, 14);
    document.getElementById("du-date-label").textContent = "San Valentino — " + tpFmtDate(target);
  } else if (kind === "mothers-day" || kind === "fathers-day" || kind === "black-friday") {
    // Nth weekday of a month: mothers = 2nd Sunday of May, fathers = 3rd Sunday of June,
    // black-friday = day after the 4th Thursday of November.
    function nthWeekday(yr, month, weekday, n) {
      var first = new Date(yr, month, 1);
      var day = 1 + ((weekday - first.getDay() + 7) % 7) + (n - 1) * 7;
      return new Date(yr, month, day);
    }
    if (kind === "mothers-day") {
      target = nthWeekday(y, 4, 0, 2);
      if (target < tpStartOfDay(now)) target = nthWeekday(y + 1, 4, 0, 2);
      document.getElementById("du-date-label").textContent = "Festa della Mamma — " + tpFmtDate(target);
    } else if (kind === "fathers-day") {
      target = nthWeekday(y, 5, 0, 3);
      if (target < tpStartOfDay(now)) target = nthWeekday(y + 1, 5, 0, 3);
      document.getElementById("du-date-label").textContent = "Festa del Papà — " + tpFmtDate(target);
    } else {
      target = nthWeekday(y, 10, 4, 4);
      target.setDate(target.getDate() + 1); // day after Thanksgiving
      if (target < tpStartOfDay(now)) {
        target = nthWeekday(y + 1, 10, 4, 4);
        target.setDate(target.getDate() + 1);
      }
      document.getElementById("du-date-label").textContent = "Black Friday — " + tpFmtDate(target);
    }
  } else if (kind === "independence-day") {
    target = new Date(y, 6, 4);
    if (target < tpStartOfDay(now)) target = new Date(y + 1, 6, 4);
    document.getElementById("du-date-label").textContent = "Giorno dell'Indipendenza — " + tpFmtDate(target);
  } else if (kind === "hanukkah") {
    // Hanukkah (25 Kislev – 2/3 Tevet). First candle lit the evening before
    // the first day. Verified first-candle evenings (Chabad/Hebcal):
    // 2026-12-04 (Fri), 2027-12-24 (Fri), 2028-12-12 (Tue),
    // 2029-12-01 (Sat), 2030-12-20 (Fri).
    var hanukkahDates = [new Date(2026, 11, 4), new Date(2027, 11, 24), new Date(2028, 11, 12),
                         new Date(2029, 11, 1), new Date(2030, 11, 20)];
    target = null;
    for (var i = 0; i < hanukkahDates.length; i++) {
      if (hanukkahDates[i] >= tpStartOfDay(now)) { target = hanukkahDates[i]; break; }
    }
    if (!target) {
      document.getElementById("du-date-label").textContent =
        "Il nostro elenco di date Hanukkah arriva fino al 2030 — questa pagina verrà aggiornata con le date future.";
    } else {
      document.getElementById("du-date-label").textContent = "Prima candela di Hanukkah — " + tpFmtDate(target) + " (sera)";
    }
  } else if (kind === "st-patricks-day") {
    target = new Date(y, 2, 17);
    if (target < tpStartOfDay(now)) target = new Date(y + 1, 2, 17);
    document.getElementById("du-date-label").textContent = "San Patrizio — " + tpFmtDate(target);
  } else if (kind === "chinese-new-year") {
    // Chinese New Year (Spring Festival, 1st day of the 1st lunar month).
    // Verified dates (Hong Kong Observatory tables):
    // 2026-02-17 (Tue, Horse), 2027-02-06 (Sat, Goat), 2028-01-26 (Wed, Monkey),
    // 2029-02-13 (Tue, Rooster), 2030-02-03 (Sun, Dog).
    var cnyDates = [new Date(2026, 1, 17), new Date(2027, 1, 6), new Date(2028, 0, 26),
                    new Date(2029, 1, 13), new Date(2030, 1, 3)];
    target = null;
    for (var i = 0; i < cnyDates.length; i++) {
      if (cnyDates[i] >= tpStartOfDay(now)) { target = cnyDates[i]; break; }
    }
    if (!target) {
      document.getElementById("du-date-label").textContent =
        "Il nostro elenco di date del Capodanno cinese arriva fino al 2030 — questa pagina verrà aggiornata con le date future.";
    } else {
      document.getElementById("du-date-label").textContent = "Capodanno cinese — " + tpFmtDate(target);
    }
  } else if (kind === "summer") {
    // First day of summer = the June solstice (Northern Hemisphere).
    // Solstice instants in UTC (timeanddate / NREL solar position):
    // 2026-06-21 08:24, 2027-06-21 14:10, 2028-06-20 20:01,
    // 2029-06-21 01:48, 2030-06-21 07:31. The calendar date can be 20 June
    // in the Americas in 2028 and 2029, so the label shows the local date
    // of the instant and the page table lists the UTC times.
    var solstices = [Date.UTC(2026, 5, 21, 8, 24), Date.UTC(2027, 5, 21, 14, 10),
                     Date.UTC(2028, 5, 20, 20, 1), Date.UTC(2029, 5, 21, 1, 48),
                     Date.UTC(2030, 5, 21, 7, 31)];
    target = null;
    for (var i = 0; i < solstices.length; i++) {
      if (solstices[i] >= now.getTime()) { target = new Date(solstices[i]); break; }
    }
    if (!target) {
      document.getElementById("du-date-label").textContent =
        "Il nostro elenco dei solstizi arriva fino al 2030 — questa pagina verrà aggiornata con le date future.";
    } else {
      document.getElementById("du-date-label").textContent = "Primo giorno d'estate (solstizio di giugno) — " + tpFmtDate(target);
    }
  }
  if (target) tpCountdownCells("du", target);
})();

// ==== DOM: generic Days Until [any date] ====
(function () {
  var panel = document.getElementById("days-until-any");
  if (!panel) return;
  var timer = null;
  document.getElementById("dua-go").addEventListener("click", function () {
    tpHideError("dua-err");
    var d = tpParseYMD(document.getElementById("dua-date").value);
    if (!d) { tpShowError("dua-err", "Scegli una data."); return; }
    var name = document.getElementById("dua-name").value.trim();
    document.getElementById("dua-title").textContent = name ? "Giorni a " + name : "Conto alla rovescia";
    document.getElementById("dua-date-label").textContent = tpFmtDate(d);
    document.getElementById("dua-days").textContent = tpDaysBetween(new Date(), d) + " giorni";
    document.getElementById("dua-result").classList.add("show");
    if (timer) clearTimeout(timer);
    tpCountdownCells("dua", d);
  });
})();

// ==== PURE: add/subtract days + age difference ====
function tpAddDays(date, n) {
  var d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() + n);
  return d;
}
/* Gap between two birth dates: who is older, by how much (y/m/d + total days). */
function tpAgeDiff(a, b) {
  var total = tpDaysBetween(a, b); // signed: b after a -> positive
  if (total === 0) return { same: true, aOlder: false, ymd: { years: 0, months: 0, days: 0 }, totalDays: 0 };
  var older = total > 0 ? a : b, younger = total > 0 ? b : a;
  return { same: false, aOlder: total > 0, ymd: tpAgeYMD(older, younger), totalDays: Math.abs(total) };
}

// ==== DOM: Date calculator (add or subtract days) ====
(function () {
  var panel = document.getElementById("date-calc");
  if (!panel) return;
  var dir = 1;
  panel.querySelectorAll("[data-dir]").forEach(function (b) {
    b.addEventListener("click", function () {
      panel.querySelectorAll("[data-dir]").forEach(function (x) { x.classList.remove("on"); });
      b.classList.add("on");
      dir = parseInt(b.getAttribute("data-dir"), 10);
      run();
    });
  });
  panel.querySelectorAll("[data-days]").forEach(function (chip) {
    chip.addEventListener("click", function () {
      panel.querySelectorAll("[data-days]").forEach(function (c) { c.classList.remove("on"); });
      chip.classList.add("on");
      document.getElementById("dc-days").value = chip.getAttribute("data-days");
      run();
    });
  });
  function isoToday() {
    var n = new Date();
    function p(x) { return (x < 10 ? "0" : "") + x; }
    return n.getFullYear() + "-" + p(n.getMonth() + 1) + "-" + p(n.getDate());
  }
  var dateIn = document.getElementById("dc-date");
  if (dateIn && !dateIn.value) dateIn.value = isoToday();
  function run() {
    tpHideError("dc-err");
    var base = tpParseYMD(dateIn.value);
    var n = parseInt(document.getElementById("dc-days").value, 10);
    if (!base) { tpShowError("dc-err", "Scegli una data di inizio."); return; }
    if (isNaN(n)) { tpShowError("dc-err", "Scrivi quanti giorni aggiungere o sottrarre."); return; }
    var out = tpAddDays(base, dir * n);
    document.getElementById("dc-out").textContent = tpFmtDate(out);
    document.getElementById("dc-note").textContent = Math.abs(n) + " giorno/i" + (Math.abs(n) === 1 ? "" : "") +
      (dir > 0 ? " dopo " : " prima di ") + tpFmtDate(base) + " cade di " + tpFmtDate(out) + ".";
    document.getElementById("dc-result").classList.add("show");
  }
  document.getElementById("dc-go").addEventListener("click", run);
  ["dc-date", "dc-days"].forEach(function (id) {
    document.getElementById(id).addEventListener("change", run);
  });
})();

// ==== DOM: Age difference calculator ====
(function () {
  var panel = document.getElementById("age-diff");
  if (!panel) return;
  function run() {
    tpHideError("ad-err");
    var a = tpParseYMD(document.getElementById("ad-a").value);
    var b = tpParseYMD(document.getElementById("ad-b").value);
    if (!a || !b) { tpShowError("ad-err", "Scegli entrambe le date di nascita."); return; }
    var d = tpAgeDiff(a, b);
    if (d.same) {
      document.getElementById("ad-headline").textContent = "Nati lo stesso giorno — nessuna differenza di età.";
    } else {
      document.getElementById("ad-headline").textContent =
        d.ymd.years + " anni, " + d.ymd.months + " mesi, " + d.ymd.days + " giorni di distanza";
    }
    document.getElementById("ad-total").textContent = d.totalDays.toLocaleString() + " giorni";
    document.getElementById("ad-born-a").textContent = tpFmtDate(a);
    document.getElementById("ad-born-b").textContent = tpFmtDate(b);
    document.getElementById("ad-older").textContent = d.same
      ? "Stessa età, esattamente."
      : (d.aOlder ? "La Persona 1 è la più grande delle due." : "La Persona 2 è la più grande delle due.");
    document.getElementById("ad-result").classList.add("show");
  }
  document.getElementById("ad-go").addEventListener("click", run);
  ["ad-a", "ad-b"].forEach(function (id) {
    document.getElementById(id).addEventListener("change", function () {
      if (document.getElementById("ad-a").value && document.getElementById("ad-b").value) run();
    });
  });
})();

// ==== DOM: World clock (current time for major cities) ====
(function () {
  var panel = document.getElementById("world-clock");
  if (!panel) return;
  var CITIES = [
    ["Los Angeles", "America/Los_Angeles"],
    ["New York", "America/New_York"],
    ["Chicago", "America/Chicago"],
    ["Toronto", "America/Toronto"],
    ["São Paulo", "America/Sao_Paulo"],
    ["Londra", "Europe/London"],
    ["Parigi", "Europe/Paris"],
    ["Dubai", "Asia/Dubai"],
    ["Karachi", "Asia/Karachi"],
    ["Mumbai", "Asia/Kolkata"],
    ["Singapore", "Asia/Singapore"],
    ["Hong Kong", "Asia/Hong_Kong"],
    ["Tokyo", "Asia/Tokyo"],
    ["Sydney", "Australia/Sydney"]
  ];
  var grid = document.getElementById("wc-grid");
  if (!grid) return;
  CITIES.forEach(function (c, i) {
    var div = document.createElement("div");
    div.className = "wc-card";
    div.innerHTML = '<div class="wc-city">' + c[0] + '</div>' +
      '<div class="wc-time" id="wct-' + i + '">–</div>' +
      '<div class="wc-date" id="wcd-' + i + '">–</div>' +
      '<div class="wc-off" id="wco-' + i + '">–</div>';
    grid.appendChild(div);
  });
  function fmt(tz, opts) {
    var o = { timeZone: tz };
    for (var k in opts) o[k] = opts[k];
    return new Intl.DateTimeFormat("it-IT", o).format(new Date());
  }
  function offsetFor(tz) {
    try {
      var s = fmt(tz, { timeZoneName: "shortOffset" }); // "GMT-4"
      var m = /(GMT[+-]\d{1,2}(?::\d{2})?)/.exec(s);
      if (m) return m[1];
    } catch (e) { /* fall through */ }
    try { return fmt(tz, { timeZoneName: "short" }); } catch (e2) { /* ignore */ }
    return "";
  }
  function tick() {
    CITIES.forEach(function (c, i) {
      var t = document.getElementById("wct-" + i);
      if (!t) return;
      t.textContent = fmt(c[1], { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
      document.getElementById("wcd-" + i).textContent =
        fmt(c[1], { weekday: "long", month: "long", day: "numeric", year: "numeric" });
      document.getElementById("wco-" + i).textContent = offsetFor(c[1]);
    });
    var mine = document.getElementById("wc-mine");
    if (mine) {
      mine.textContent = "Tutti gli orari qui sopra usano l'orologio del tuo dispositivo — che è anche il modo in cui questa pagina conosce la tua ora.";
    }
    setTimeout(tick, 1000);
  }
  tick();
})();

/* ToolPixi — sunrise/sunset calculator (NOAA solar-position approximation) */
// ==== PURE ====
/* lat/lng in decimal degrees (east positive). date: a Date; its y/m/d are used.
   Returns {rise, set, noon} as UTC Date objects, or {polar:"giorno"|"night", noon}.
   Method: NOAA fractional-year equation-of-time + declination, 90.833° zenith
   (accounts for refraction and the sun's disc). Verified 2026-10-19 against
   published times for New York, London, Sydney and the equator. */
function tpSolarTimes(lat, lng, date) {
  var rad = Math.PI / 180;
  var y = date.getFullYear(), mo = date.getMonth(), d = date.getDate();
  var N = Math.floor((new Date(y, mo, d) - new Date(y, 0, 0)) / 86400000) + 1; // Jan 1 = 1
  var gamma = 2 * Math.PI / 365 * (N - 1);
  var eqtime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
    - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma)); // minutes
  var decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma)
    - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma)
    - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma); // radians
  var latR = lat * rad;
  var cosH = (Math.cos(90.833 * rad) - Math.sin(latR) * Math.sin(decl)) / (Math.cos(latR) * Math.cos(decl));
  var noonMin = 720 - 4 * lng - eqtime; // solar noon, minutes UTC
  var noon = new Date(Date.UTC(y, mo, d) + noonMin * 60000);
  if (cosH > 1) return { polar: "night", noon: noon }; // sun never rises
  if (cosH < -1) return { polar: "giorno", noon: noon };   // sun never sets
  var Hmin = Math.acos(cosH) / rad / 15 * 60; // minutes from solar noon to rise/set
  return {
    rise: new Date(Date.UTC(y, mo, d) + (noonMin - Hmin) * 60000),
    set: new Date(Date.UTC(y, mo, d) + (noonMin + Hmin) * 60000),
    noon: noon, polar: null
  };
}
var TP_SUN_CITIES = [
  ["New York", 40.71, -74.0, "America/New_York"],
  ["Los Angeles", 34.05, -118.24, "America/Los_Angeles"],
  ["Chicago", 41.88, -87.63, "America/Chicago"],
  ["Houston", 29.76, -95.37, "America/Chicago"],
  ["Londra", 51.5, -0.13, "Europe/London"],
  ["Parigi", 48.85, 2.35, "Europe/Paris"],
  ["Il Cairo", 30.04, 31.24, "Africa/Cairo"],
  ["Dubai", 25.2, 55.27, "Asia/Dubai"],
  ["Karachi", 24.86, 67.0, "Asia/Karachi"],
  ["Delhi", 28.61, 77.21, "Asia/Kolkata"],
  ["Dhaka", 23.81, 90.41, "Asia/Dhaka"],
  ["Tokyo", 35.68, 139.69, "Asia/Tokyo"],
  ["Sydney", -33.87, 151.21, "Australia/Sydney"],
  ["São Paulo", -23.55, -46.63, "America/Sao_Paulo"]
];

// ==== DOM: sunrise/sunset calculator ====
(function () {
  var panel = document.getElementById("sun-calc");
  if (!panel) return;
  var citySel = document.getElementById("ss-city"), latIn = document.getElementById("ss-lat"),
      lngIn = document.getElementById("ss-lng"), dateIn = document.getElementById("ss-date");
  TP_SUN_CITIES.forEach(function (c, i) {
    var o = document.createElement("option");
    o.value = String(i); o.textContent = c[0];
    citySel.appendChild(o);
  });
  var oc = document.createElement("option");
  oc.value = "custom"; oc.textContent = "Località personalizzata…";
  citySel.appendChild(oc);
  function useCity(i) {
    var c = TP_SUN_CITIES[i];
    latIn.value = c[1]; lngIn.value = c[2];
  }
  citySel.addEventListener("change", function () {
    if (citySel.value !== "custom") useCity(parseInt(citySel.value, 10));
  });
  useCity(0);
  var t = new Date();
  dateIn.value = t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
  function fmtT(d, tz) {
    try { return d.toLocaleTimeString("it-IT", { hour: "numeric", minute: "2-digit", timeZone: tz }); }
    catch (e) { return d.toLocaleTimeString("it-IT", { hour: "numeric", minute: "2-digit", timeZone: "UTC" }); }
  }
  function run() {
    tpHideError("ss-err");
    var lat = parseFloat(latIn.value), lng = parseFloat(lngIn.value);
    var dt = tpParseYMD(dateIn.value);
    if (isNaN(lat) || lat < -90 || lat > 90) { tpShowError("ss-err", "La latitudine deve essere tra -90 e 90."); return; }
    if (isNaN(lng) || lng < -180 || lng > 180) { tpShowError("ss-err", "La longitudine deve essere tra -180 e 180."); return; }
    if (!dt) { tpShowError("ss-err", "Scegli una data."); return; }
    var custom = citySel.value === "custom";
    var tz = custom ? "UTC" : TP_SUN_CITIES[parseInt(citySel.value, 10)][3];
    var cityName = custom ? "la tua posizione" : TP_SUN_CITIES[parseInt(citySel.value, 10)][0];
    var r = tpSolarTimes(lat, lng, dt);
    document.getElementById("ss-noon").textContent = fmtT(r.noon, tz) + (custom ? " UTC" : "");
    if (r.polar) {
      document.getElementById("ss-sunrise").textContent = "—";
      document.getElementById("ss-sunset").textContent = "—";
      document.getElementById("ss-daylen").textContent = r.polar === "giorno" ? "24 ore" : "0 ore";
      document.getElementById("ss-tznote").textContent = (r.polar === "giorno" ? "Giorno polare" : "Notte polare") +
        " a " + cityName + " il " + tpFmtDate(dt) + " — il sole " +
        (r.polar === "giorno" ? "non tramonta." : "non sorge.");
    } else {
      document.getElementById("ss-sunrise").textContent = fmtT(r.rise, tz) + (custom ? " UTC" : "");
      document.getElementById("ss-sunset").textContent = fmtT(r.set, tz) + (custom ? " UTC" : "");
      var mins = Math.round((r.set - r.rise) / 60000);
      document.getElementById("ss-daylen").textContent = Math.floor(mins / 60) + " h " + (mins % 60) + " min";
      document.getElementById("ss-tznote").textContent = custom
        ? "Orari mostrati in UTC — un fuso orario non può essere ricavato solo dalle coordinate."
        : "Orari mostrati in " + cityName + " — ora locale (ora legale applicata in automatico).";
    }
    document.getElementById("ss-result").classList.add("show");
  }
  document.getElementById("ss-go").addEventListener("click", run);
  run();
})();

// ==== DOM: Weekday Calculator ====
(function () {
  var panel = document.getElementById("weekday-calc");
  if (!panel) return;
  var NAMES = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
  function run(silent) {
    tpHideError("wd-err");
    var v = document.getElementById("wd-date").value;
    if (!v) { if (!silent) tpShowError("wd-err", "Scegli una data."); return; }
    var d = tpParseYMD(v);
    if (!d) { if (!silent) tpShowError("wd-err", "Scegli una data valida."); return; }
    document.getElementById("wd-day").textContent = NAMES[d.getDay()];
    document.getElementById("wd-full").textContent = tpFmtDate(d);
    var diff = tpDaysBetween(new Date(), d);
    document.getElementById("wd-note").textContent = diff === 0
      ? "È oggi."
      : diff > 0
        ? diff + (diff === 1 ? " giorno/i" : " giorni") + " da oggi."
        : (-diff) + ((-diff) === 1 ? " giorno/i" : " giorni") + " fa.";
    document.getElementById("wd-result").classList.add("show");
  }
  document.getElementById("wd-go").addEventListener("click", function () { run(false); });
  document.getElementById("wd-date").addEventListener("change", function () { run(true); });
})();

// ==== DOM: Business Days Calculator ====
(function () {
  var panel = document.getElementById("biz-days");
  if (!panel) return;
  function run(silent) {
    tpHideError("bz-err");
    var a = tpParseYMD(document.getElementById("bz-from").value);
    var b = tpParseYMD(document.getElementById("bz-to").value);
    if (!a || !b) { if (!silent) tpShowError("bz-err", "Scegli entrambe le date."); return; }
    var inclusive = document.getElementById("bz-inclusive").checked;
    var sA = tpStartOfDay(a), sB = tpStartOfDay(b);
    var start = sA <= sB ? sA : sB, end = sA <= sB ? sB : sA;
    var cal = 0, biz = 0, d = new Date(start.getTime());
    while (d.getTime() < end.getTime()) {
      cal++;
      var wd = d.getDay();
      if (wd !== 0 && wd !== 6) biz++;
      d.setDate(d.getDate() + 1);
    }
    if (inclusive) {
      cal++;
      var wd2 = end.getDay();
      if (wd2 !== 0 && wd2 !== 6) biz++;
    }
    document.getElementById("bz-biz").textContent = biz + (biz === 1 ? " giorno lavorativo" : " giorni lavorativi");
    document.getElementById("bz-cal").textContent = cal + " di calendario " + (cal === 1 ? "giorno" : "giorni");
    document.getElementById("bz-note").textContent =
      "Conta solo lunedì–venerdì. I giorni festivi non sono esclusi — variano per paese e datore di lavoro, quindi aggiungili tu.";
    document.getElementById("bz-result").classList.add("show");
  }
  ["bz-from", "bz-to", "bz-inclusive"].forEach(function (id) {
    document.getElementById(id).addEventListener("change", function () { run(true); });
  });
  document.getElementById("bz-go").addEventListener("click", function () { run(false); });
})();

// ==== DOM: Pregnancy Due Date Calculator (Naegele's rule) ====
(function () {
  var panel = document.getElementById("preg-due");
  if (!panel) return;
  function run(silent) {
    tpHideError("pd-err");
    var v = document.getElementById("pd-lmp").value;
    if (!v) { if (!silent) tpShowError("pd-err", "Scegli il primo giorno della tua ultima mestruazione."); return; }
    var lmp = tpParseYMD(v);
    if (!lmp) { if (!silent) tpShowError("pd-err", "Scegli una data valida."); return; }
    var due = tpAddDays(lmp, 280);
    document.getElementById("pd-due").textContent = tpFmtDate(due);
    var today = tpStartOfDay(new Date());
    if (tpStartOfDay(lmp).getTime() <= today.getTime()) {
      var days = tpDaysBetween(lmp, today);
      var weeks = Math.floor(days / 7), rem = days % 7;
      document.getElementById("pd-progress").textContent =
        "Circa " + weeks + " settimane" + (rem ? ", " + rem + " giorno/i" + (rem > 1 ? "" : "") : "") + " di gravidanza.";
      document.getElementById("pd-tri").textContent =
        weeks < 14 ? "Primo trimestre (settimane 1–13)." :
        weeks < 28 ? "Secondo trimestre (settimane 14–27)." : "Terzo trimestre (settimane 28–40).";
    } else {
      document.getElementById("pd-progress").textContent =
        "Quella data è nel futuro — la stima qui sotto la tratta come primo giorno dell'ultima mestruazione.";
      document.getElementById("pd-tri").textContent = "—";
    }
    document.getElementById("pd-conc").textContent =
      "Concepimento stimato: " + tpFmtDate(tpAddDays(lmp, 14)) +
      " (i tempi dell'ovulazione sono una stima — solo un'ecografia può datare con precisione una gravidanza).";
    document.getElementById("pd-result").classList.add("show");
  }
  document.getElementById("pd-go").addEventListener("click", function () { run(false); });
  document.getElementById("pd-lmp").addEventListener("change", function () { run(true); });
})();

// ==== DOM: Zodiac Sign Calculator ====
(function () {
  var panel = document.getElementById("zodiac-calc");
  if (!panel) return;
  // start month, start day, name, element, one-line trait
  var SIGNS = [
    [1, 20, "Acquario", "Aria", "Indipendente, curioso e un po' ribelle."],
    [2, 19, "Pesci", "Acqua", "Sognatore, gentile e profondamente immaginativo."],
    [3, 21, "Ariete", "Fuoco", "Audace, energico e primo a varcare la porta."],
    [4, 20, "Toro", "Terra", "Costante, leale e amante delle cose belle."],
    [5, 21, "Gemelli", "Aria", "Veloce, loquace e pieno di idee."],
    [6, 21, "Cancro", "Acqua", "Caloroso, protettivo e amante della casa."],
    [7, 23, "Leone", "Fuoco", "Sicuro, generoso e nato per brillare."],
    [8, 23, "Vergine", "Terra", "Preciso, riflessivo e discretamente disponibile."],
    [9, 23, "Bilancia", "Aria", "Equo, affascinante e pacificatore naturale."],
    [10, 23, "Scorpione", "Acqua", "Intenso, leale e difficile da leggere."],
    [11, 22, "Sagittario", "Fuoco", "Avventuroso, onesto e amante della libertà."],
    [12, 22, "Capricorno", "Terra", "Paziente, pratico e discretamente ambizioso."]
  ];
  var RANGES = {
    "Acquario": "20 gennaio – 18 febbraio", "Pesci": "19 febbraio – 20 marzo",
    "Ariete": "21 marzo – 19 aprile", "Toro": "20 aprile – 20 maggio",
    "Gemelli": "21 maggio – 20 giugno", "Cancro": "21 giugno – 22 luglio",
    "Leone": "23 luglio – 22 agosto", "Vergine": "23 agosto – 22 settembre",
    "Bilancia": "23 settembre – 22 ottobre", "Scorpione": "23 ottobre – 21 novembre",
    "Sagittario": "22 novembre – 21 dicembre", "Capricorno": "22 dicembre – 19 gennaio"
  };
  function signFor(m, day) {
    var cur = SIGNS[11]; // Capricorn covers 1–19 January
    for (var i = 0; i < SIGNS.length; i++) {
      var s = SIGNS[i];
      if (s[0] < m || (s[0] === m && day >= s[1])) cur = s;
    }
    return cur;
  }
  function run(silent) {
    tpHideError("zx-err");
    var v = document.getElementById("zx-dob").value;
    if (!v) { if (!silent) tpShowError("zx-err", "Scegli la tua data di nascita."); return; }
    var d = tpParseYMD(v);
    if (!d) { if (!silent) tpShowError("zx-err", "Scegli una data valida."); return; }
    var s = signFor(d.getMonth() + 1, d.getDate());
    document.getElementById("zx-sign").textContent = s[2];
    document.getElementById("zx-range").textContent = RANGES[s[2]];
    document.getElementById("zx-element").textContent = "Elemento: " + s[3];
    document.getElementById("zx-trait").textContent = s[4];
    document.getElementById("zx-result").classList.add("show");
  }
  document.getElementById("zx-go").addEventListener("click", function () { run(false); });
  document.getElementById("zx-dob").addEventListener("change", function () { run(true); });
})();

/* ToolPixi — Time Zone Converter (Intl-based; DST handled by the API) */
// ==== PURE ====
// Wall-clock components in `tz` -> UTC timestamp. Iterates the Intl
// round-trip so the offset in force on that date (including DST) is used.
function tpTzParts(instant, tz) {
  var parts = new Intl.DateTimeFormat("it-IT", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
  }).formatToParts(instant);
  var map = {};
  parts.forEach(function (p) { map[p.type] = p.value; });
  return map;
}
function tpTzOffsetMinutes(instant, tz) {
  var p = tpTzParts(instant, tz);
  var h = parseInt(p.hour, 10);
  var asUtc = Date.UTC(parseInt(p.year, 10), parseInt(p.month, 10) - 1,
    parseInt(p.day, 10), h === 24 ? 0 : h, parseInt(p.minute, 10), parseInt(p.second, 10));
  if (h === 24) asUtc += 86400000; // some engines report midnight as hour 24
  return Math.round((asUtc - instant.getTime()) / 60000);
}
function tpTzWallToUtc(y, mo, d, h, mi, tz) {
  var target = Date.UTC(y, mo - 1, d, h, mi);
  var guess = target;
  for (var i = 0; i < 3; i++) {
    var p = tpTzParts(new Date(guess), tz);
    var hh = parseInt(p.hour, 10);
    var asUtc = Date.UTC(parseInt(p.year, 10), parseInt(p.month, 10) - 1,
      parseInt(p.day, 10), hh === 24 ? 0 : hh, parseInt(p.minute, 10), parseInt(p.second, 10));
    if (hh === 24) asUtc += 86400000;
    guess = target - (asUtc - guess);
  }
  return guess;
}
function tpFmtOffset(min) {
  var sign = min < 0 ? "-" : "+";
  var a = Math.abs(min);
  var h = Math.floor(a / 60), m = a % 60;
  return "UTC" + sign + h + (m ? ":" + (m < 10 ? "0" + m : m) : "");
}
function tpFmtGap(min) {
  var a = Math.abs(min);
  var h = Math.floor(a / 60), m = a % 60;
  var bits = [];
  if (h) bits.push(h + (h === 1 ? " ora/e" : " ore"));
  if (m) bits.push(m + (m === 1 ? " minuto/i" : " minuti"));
  return bits.join(" ") || "0 minuti";
}

// ==== DOM: Time Zone Converter ====
(function () {
  var panel = document.getElementById("tz-convert");
  if (!panel) return;
  var ZONES = [
    ["UTC (Tempo Coordinato Universale)", "UTC"],
    ["Los Angeles (Pacifico)", "America/Los_Angeles"],
    ["Denver (Montagne Rocciose)", "America/Denver"],
    ["Chicago (Centrale)", "America/Chicago"],
    ["New York (Orientale)", "America/New_York"],
    ["Toronto (Orientale)", "America/Toronto"],
    ["Città del Messico (Centrale)", "America/Mexico_City"],
    ["São Paulo", "America/Sao_Paulo"],
    ["Londra", "Europe/London"],
    ["Parigi (Europa centrale)", "Europe/Paris"],
    ["Berlino (Europa centrale)", "Europe/Berlin"],
    ["Mosca", "Europe/Moscow"],
    ["Il Cairo", "Africa/Cairo"],
    ["Dubai (Golfo)", "Asia/Dubai"],
    ["Karachi (Pakistan)", "Asia/Karachi"],
    ["Kolkata (India)", "Asia/Kolkata"],
    ["Dhaka (Bangladesh)", "Asia/Dhaka"],
    ["Bangkok", "Asia/Bangkok"],
    ["Singapore", "Asia/Singapore"],
    ["Hong Kong", "Asia/Hong_Kong"],
    ["Shanghai (Cina)", "Asia/Shanghai"],
    ["Tokyo (Giappone)", "Asia/Tokyo"],
    ["Seoul (Corea)", "Asia/Seoul"],
    ["Sydney (Australia orientale)", "Australia/Sydney"],
    ["Auckland (Nuova Zelanda)", "Pacific/Auckland"]
  ];
  var fromSel = document.getElementById("tz-from"), toSel = document.getElementById("tz-to");
  ZONES.forEach(function (z) {
    [fromSel, toSel].forEach(function (sel) {
      var o = document.createElement("option");
      o.value = z[1]; o.textContent = z[0]; sel.appendChild(o);
    });
  });
  var mine = null;
  try { mine = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { /* ignore */ }
  fromSel.value = ZONES.some(function (z) { return z[1] === mine; }) ? mine : "America/New_York";
  toSel.value = "Europe/London";
  var dtEl = document.getElementById("tz-dt");
  if (!dtEl.value) {
    var n = new Date();
    var pad = function (v) { return (v < 10 ? "0" : "") + v; };
    dtEl.value = n.getFullYear() + "-" + pad(n.getMonth() + 1) + "-" + pad(n.getDate()) +
      "T" + pad(n.getHours()) + ":" + pad(n.getMinutes());
  }
  function zoneLabel(tz) {
    for (var i = 0; i < ZONES.length; i++) if (ZONES[i][1] === tz) return ZONES[i][0].split(" (")[0];
    return tz;
  }
  function run(silent) {
    tpHideError("tz-err");
    var v = dtEl.value;
    if (!v) { if (!silent) tpShowError("tz-err", "Scegli una data e un'ora."); return; }
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(v);
    if (!m) { if (!silent) tpShowError("tz-err", "Scegli una data e un'ora valide."); return; }
    var fromTz = fromSel.value, toTz = toSel.value;
    var utcMs;
    try {
      utcMs = tpTzWallToUtc(parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10),
        parseInt(m[4], 10), parseInt(m[5], 10), fromTz);
      var instant = new Date(utcMs);
      var timeFmt = new Intl.DateTimeFormat("it-IT", { timeZone: toTz, hour: "2-digit", minute: "2-digit", hour12: true });
      var dateFmt = new Intl.DateTimeFormat("it-IT", { timeZone: toTz, weekday: "long", month: "long", day: "numeric", year: "numeric" });
      document.getElementById("tz-out").textContent = timeFmt.format(instant);
      document.getElementById("tz-outdate").textContent =
        "È " + dateFmt.format(instant) + " a " + zoneLabel(toTz) + ".";
      var fromOff = tpTzOffsetMinutes(instant, fromTz), toOff = tpTzOffsetMinutes(instant, toTz);
      var gap = toOff - fromOff;
      document.getElementById("tz-diff").textContent = zoneLabel(toTz) + " è " + tpFmtGap(gap) +
        (gap >= 0 ? " avanti rispetto a " : " indietro rispetto a ") + zoneLabel(fromTz) + " a quest'ora.";
      document.getElementById("tz-offs").textContent =
        zoneLabel(fromTz) + ": " + tpFmtOffset(fromOff) + " · " +
        zoneLabel(toTz) + ": " + tpFmtOffset(toOff) + " a quest'ora.";
      document.getElementById("tz-result").classList.add("show");
    } catch (e) {
      if (!silent) tpShowError("tz-err", "Quel fuso orario non è supportato da questo browser. Prova un browser moderno.");
    }
  }
  document.getElementById("tz-go").addEventListener("click", function () { run(false); });
  document.getElementById("tz-swap").addEventListener("click", function () {
    var t = fromSel.value; fromSel.value = toSel.value; toSel.value = t; run(false);
  });
  ["tz-dt", "tz-from", "tz-to"].forEach(function (id) {
    document.getElementById(id).addEventListener("change", function () { run(true); });
  });
  run(true);
})();

// ==== DOM: Time Duration Calculator ====
(function () {
  var panel = document.getElementById("time-duration");
  if (!panel) return;
  function parseHM(str) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(str || "");
    if (!m) return null;
    var h = parseInt(m[1], 10), mi = parseInt(m[2], 10);
    if (h > 23 || mi > 59) return null;
    return h * 60 + mi;
  }
  function fmtDur(totalMin) {
    var h = Math.floor(totalMin / 60), m = totalMin % 60;
    return h + " ora/e" + (h === 1 ? "" : "") + " " + m + " minuto/i" + (m === 1 ? "" : "");
  }
  function fmtClock(totalMin) {
    var t = ((totalMin % 1440) + 1440) % 1440;
    var h = Math.floor(t / 60), m = t % 60;
    var ap = h >= 12 ? "PM" : "AM", h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ":" + (m < 10 ? "0" : "") + m + " " + ap;
  }
  function runDur() {
    tpHideError("td-err");
    var s = parseHM(document.getElementById("td-start").value);
    var e = parseHM(document.getElementById("td-end").value);
    if (s === null || e === null) { tpShowError("td-err", "Inserisci entrambi gli orari."); return; }
    var nextDay = document.getElementById("td-nextday").checked;
    var diff = e - s;
    var overnight = nextDay || diff < 0;
    if (nextDay) diff = e - s + 1440;
    else if (diff < 0) diff += 1440;
    if (diff === 0 && !nextDay) {
      document.getElementById("td-dur").textContent = "0 ore 0 minuti";
      document.getElementById("td-mins").textContent = "0 minuti";
      document.getElementById("td-note").textContent = "Orario di inizio e fine coincidono.";
    } else {
      document.getElementById("td-dur").textContent = fmtDur(diff);
      document.getElementById("td-mins").textContent = diff + " minuti";
      document.getElementById("td-note").textContent = overnight
        ? "Questo intervallo attraversa la mezzanotte (l'orario di fine è il giorno dopo)."
        : "Entrambi gli orari cadono lo stesso giorno.";
    }
    document.getElementById("td-result").classList.add("show");
  }
  var dir = 1;
  function runAdd() {
    tpHideError("ta-err");
    var s = parseHM(document.getElementById("ta-start").value);
    var h = parseFloat(document.getElementById("ta-hours").value);
    var m = parseFloat(document.getElementById("ta-mins").value);
    if (s === null || isNaN(h) || isNaN(m) || h < 0 || m < 0 || m > 59) {
      tpShowError("ta-err", "Inserisci un orario di inizio, ore (0 o più) e minuti (0–59).");
      return;
    }
    var total = s + dir * (Math.round(h * 60) + Math.round(m));
    var dayShift = Math.floor(total / 1440);
    document.getElementById("ta-out").textContent = fmtClock(total);
    document.getElementById("ta-note").textContent = dayShift === 0 ? "Stesso giorno."
      : dayShift > 0 ? dayShift + " giorno/i" + (dayShift === 1 ? "" : "") + " dopo."
      : Math.abs(dayShift) + " giorno/i" + (dayShift === -1 ? "" : "") + " prima.";
    document.getElementById("ta-result").classList.add("show");
  }
  panel.querySelectorAll("[data-tadir]").forEach(function (b) {
    b.addEventListener("click", function () {
      panel.querySelectorAll("[data-tadir]").forEach(function (x) { x.classList.remove("on"); });
      b.classList.add("on"); dir = parseInt(b.getAttribute("data-tadir"), 10); runAdd();
    });
  });
  ["td-start", "td-end"].forEach(function (id) {
    document.getElementById(id).addEventListener("change", runDur);
  });
  document.getElementById("td-nextday").addEventListener("change", runDur);
  ["ta-start", "ta-hours", "ta-mins"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", runAdd);
  });
  runDur(); runAdd();
})();

// ==== DOM: date calculator — live answers for today ====
(function () {
  var tbl = document.getElementById("dc-live");
  if (!tbl) return;
  function fmt(d) { return d.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); }
  var base = new Date(); base.setHours(0, 0, 0, 0);
  var todayEl = document.getElementById("dc-today");
  if (todayEl) todayEl.textContent = fmt(base);
  var cells = tbl.querySelectorAll("[data-dc-add]");
  for (var i = 0; i < cells.length; i++) {
    var n = parseInt(cells[i].getAttribute("data-dc-add"), 10);
    var d = new Date(base); d.setDate(d.getDate() + n);
    cells[i].textContent = fmt(d);
  }
})();

// ==== DOM: unix timestamp converter ====
(function () {
  var panel = document.getElementById("unix-timestamp");
  if (!panel) return;
  var nowEl = document.getElementById("ut-now"), tsEl = document.getElementById("ut-ts"), dtEl = document.getElementById("ut-dt");
  function fmtLocal(d) { return d.toLocaleString("it-IT", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" }); }
  function rel(d) {
    var diff = Math.round((d.getTime() - Date.now()) / 1000), a = Math.abs(diff);
    var units = [[31536000, "anno/i"], [2592000, "mese/i"], [604800, "settimana/e"], [86400, "giorno"], [3600, "ora/e"], [60, "minuto/i"], [1, "secondo/i"]];
    for (var i = 0; i < units.length; i++) {
      if (a >= units[i][0]) { var n = Math.floor(a / units[i][0]); var s = n + " " + units[i][1] + (n === 1 ? "" : ""); return diff >= 0 ? "tra " + s : s + " fa"; }
    }
    return "proprio ora";
  }
  function pad(x) { return String(x).padStart(2, "0"); }
  function toLocalInput(d) {
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());
  }
  function show(d) {
    document.getElementById("ut-local").textContent = fmtLocal(d);
    document.getElementById("ut-utc").textContent = d.toUTCString();
    document.getElementById("ut-rel").textContent = rel(d);
    document.getElementById("ut-sec").textContent = String(Math.floor(d.getTime() / 1000));
    document.getElementById("ut-ms").textContent = String(d.getTime());
  }
  function fromTs() {
    tpHideError("ut-err");
    var v = tsEl.value.trim();
    if (!v) return;
    var n = Number(v);
    if (!isFinite(n)) { tpShowError("ut-err", "Non è un numero — incolla un timestamp Unix, per esempio 1767225600."); return; }
    var d = new Date(Math.abs(n) >= 100000000000 ? n : n * 1000);
    if (isNaN(d.getTime())) { tpShowError("ut-err", "Quel timestamp è fuori dall'intervallo che un browser può mostrare."); return; }
    dtEl.value = toLocalInput(d);
    show(d);
  }
  function fromDt() {
    tpHideError("ut-err");
    if (!dtEl.value) return;
    var d = new Date(dtEl.value);
    if (isNaN(d.getTime())) { tpShowError("ut-err", "Scegli una data e un'ora valide."); return; }
    tsEl.value = String(Math.floor(d.getTime() / 1000));
    show(d);
  }
  function tick() { nowEl.textContent = String(Math.floor(Date.now() / 1000)); }
  tsEl.addEventListener("input", fromTs);
  dtEl.addEventListener("input", fromDt);
  dtEl.addEventListener("change", fromDt);
  tick(); setInterval(tick, 1000);
  var now = new Date();
  tsEl.value = String(Math.floor(now.getTime() / 1000));
  dtEl.value = toLocalInput(now);
  show(now);
})();
