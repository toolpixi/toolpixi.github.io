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
  return d.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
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
    // people mean by "Tage bis" (and what tpDaysBetween / the generic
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
    if (!dob) { tpShowError("ag-err", "Bitte wähle ein Geburtsdatum."); return; }
    if (!on) { tpShowError("ag-err", "Bitte wähle das Datum, für das das Alter berechnet werden soll."); return; }
    if (tpStartOfDay(on) < tpStartOfDay(dob)) { tpShowError("ag-err", "Das Stichtagsdatum liegt vor dem Geburtsdatum — tausche sie und versuche es erneut."); return; }
    var age = tpAgeYMD(dob, on);
    var totalDays = tpDaysBetween(dob, on);
    var totalMonths = age.years * 12 + age.months;
    var nb = tpNextBirthday(dob, on);
    document.getElementById("ag-headline").textContent =
      age.years + " Jahre, " + age.months + " Monate, " + age.days + " Tage";
    document.getElementById("ag-total-days").textContent = totalDays.toLocaleString() + " Tage";
    document.getElementById("ag-total-weeks").textContent = Math.floor(totalDays / 7).toLocaleString() + " Wochen";
    document.getElementById("ag-total-months").textContent = totalMonths + " Monate";
    document.getElementById("ag-hours").textContent = (totalDays * 24).toLocaleString() + " Stunden";
    document.getElementById("ag-born").textContent = tpFmtDate(dob);
    document.getElementById("ag-next").textContent = tpFmtDate(nb) + " (" + tpDaysBetween(on, nb) + " Tage entfernt)";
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
    if (!a || !b) { tpShowError("db-err", "Bitte wähle beide Daten."); return; }
    var diff = tpDaysBetween(a, b);
    var incl = document.getElementById("db-inclusive").checked;
    var days = Math.abs(diff) + (incl ? 1 : 0);
    document.getElementById("db-headline").textContent = days.toLocaleString() + " Tage";
    document.getElementById("db-weeks").textContent = (days / 7).toFixed(1) + " Wochen";
    document.getElementById("db-months").textContent = (days / 30.44).toFixed(1) + " Monate";
    document.getElementById("db-years").textContent = (days / 365.25).toFixed(2) + " Jahre";
    document.getElementById("db-hours").textContent = (days * 24).toLocaleString() + " Stunden";
    document.getElementById("db-dir").textContent = diff >= 0
      ? tpFmtDate(b) + " liegt nach " + tpFmtDate(a)
      : tpFmtDate(a) + " liegt nach " + tpFmtDate(b);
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
    document.getElementById("du-date-label").textContent = "Weihnachtstag — " + tpFmtDate(target);
  } else if (kind === "new-year") {
    target = new Date(y + 1, 0, 1);
    document.getElementById("du-date-label").textContent = "Neujahr — " + tpFmtDate(target);
  } else if (kind === "eid") {
    // 1 Shawwal 1448 AH expected 9 Mar 2027 (Umm al-Qura calendar; may shift a day by moon sighting).
    target = new Date(2027, 2, 9);
    if (target < tpStartOfDay(now)) target = new Date(2028, 1, 27); // ~1 Shawwal 1449, tabular estimate
    document.getElementById("du-date-label").textContent = "Voraussichtliches Eid al-Fitr — " + tpFmtDate(target);
  } else if (kind === "ramadan") {
    // 1 Ramadan 1448 AH = 7 Feb 2027 (tabular calendar; may shift a day by moon sighting).
    target = new Date(2027, 1, 7);
    if (target < tpStartOfDay(now)) target = new Date(2028, 0, 27); // ~1 Ramadan 1449, tabular estimate
    document.getElementById("du-date-label").textContent = "Voraussichtlicher Beginn des Ramadan — " + tpFmtDate(target);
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
    document.getElementById("du-date-label").textContent = "Thanksgiving (USA) — " + tpFmtDate(target);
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
        "Unsere Diwali-Datumsliste reicht bis 2030 — diese Seite wird mit künftigen Daten aktualisiert.";
    } else {
      document.getElementById("du-date-label").textContent = "Diwali (Lakshmi Puja) — " + tpFmtDate(target);
    }
  } else if (kind === "eid-adha") {
    // 10 Dhu al-Hijjah 1448 AH expected 16 May 2027 (tabular calendar; may shift a day by moon sighting).
    target = new Date(2027, 4, 16);
    if (target < tpStartOfDay(now)) target = new Date(2028, 4, 4); // ~10 Dhu al-Hijjah 1449, tabular estimate
    document.getElementById("du-date-label").textContent = "Voraussichtliches Eid al-Adha — " + tpFmtDate(target);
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
    document.getElementById("du-date-label").textContent = "Ostersonntag — " + tpFmtDate(target);
  } else if (kind === "valentine") {
    target = new Date(y, 1, 14);
    if (target < tpStartOfDay(now)) target = new Date(y + 1, 1, 14);
    document.getElementById("du-date-label").textContent = "Valentinstag — " + tpFmtDate(target);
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
      document.getElementById("du-date-label").textContent = "Muttertag — " + tpFmtDate(target);
    } else if (kind === "fathers-day") {
      target = nthWeekday(y, 5, 0, 3);
      if (target < tpStartOfDay(now)) target = nthWeekday(y + 1, 5, 0, 3);
      document.getElementById("du-date-label").textContent = "Vatertag — " + tpFmtDate(target);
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
    document.getElementById("du-date-label").textContent = "Unabhängigkeitstag — " + tpFmtDate(target);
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
        "Unsere Chanukka-Datumsliste reicht bis 2030 — diese Seite wird mit künftigen Daten aktualisiert.";
    } else {
      document.getElementById("du-date-label").textContent = "Erste Chanukka-Kerze — " + tpFmtDate(target) + " (abends)";
    }
  } else if (kind === "st-patricks-day") {
    target = new Date(y, 2, 17);
    if (target < tpStartOfDay(now)) target = new Date(y + 1, 2, 17);
    document.getElementById("du-date-label").textContent = "St. Patrick’s Day — " + tpFmtDate(target);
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
        "Unsere Datumsliste zum chinesischen Neujahr reicht bis 2030 — diese Seite wird mit künftigen Daten aktualisiert.";
    } else {
      document.getElementById("du-date-label").textContent = "Chinesisches Neujahr — " + tpFmtDate(target);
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
        "Unsere Liste der Sonnenwenden reicht bis 2030 — diese Seite wird mit künftigen Daten aktualisiert.";
    } else {
      document.getElementById("du-date-label").textContent = "Sommeranfang (Sommersonnenwende im Juni) — " + tpFmtDate(target);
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
    if (!d) { tpShowError("dua-err", "Bitte wähle ein Datum."); return; }
    var name = document.getElementById("dua-name").value.trim();
    document.getElementById("dua-title").textContent = name ? "Tage bis " + name : "Countdown";
    document.getElementById("dua-date-label").textContent = tpFmtDate(d);
    document.getElementById("dua-days").textContent = tpDaysBetween(new Date(), d) + " Tage";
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
    if (!base) { tpShowError("dc-err", "Bitte wähle ein Startdatum."); return; }
    if (isNaN(n)) { tpShowError("dc-err", "Bitte gib ein, wie viele Tage addiert oder subtrahiert werden sollen."); return; }
    var out = tpAddDays(base, dir * n);
    document.getElementById("dc-out").textContent = tpFmtDate(out);
    document.getElementById("dc-note").textContent = Math.abs(n) + " Tag" + (Math.abs(n) === 1 ? "" : "s") +
      (dir > 0 ? " nach " : " vor ") + tpFmtDate(base) + " fällt auf " + tpFmtDate(out) + ".";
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
    if (!a || !b) { tpShowError("ad-err", "Bitte wähle beide Geburtsdaten."); return; }
    var d = tpAgeDiff(a, b);
    if (d.same) {
      document.getElementById("ad-headline").textContent = "Am selben Tag geboren — gar kein Altersunterschied.";
    } else {
      document.getElementById("ad-headline").textContent =
        d.ymd.years + " Jahre, " + d.ymd.months + " Monate, " + d.ymd.days + " Tage auseinander";
    }
    document.getElementById("ad-total").textContent = d.totalDays.toLocaleString() + " Tage";
    document.getElementById("ad-born-a").textContent = tpFmtDate(a);
    document.getElementById("ad-born-b").textContent = tpFmtDate(b);
    document.getElementById("ad-older").textContent = d.same
      ? "Genau gleich alt."
      : (d.aOlder ? "Person 1 ist die ältere der beiden." : "Person 2 ist die ältere der beiden.");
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
    ["London", "Europe/London"],
    ["Paris", "Europe/Paris"],
    ["Dubai", "Asia/Dubai"],
    ["Karatschi", "Asia/Karachi"],
    ["Mumbai", "Asia/Kolkata"],
    ["Singapur", "Asia/Singapore"],
    ["Hongkong", "Asia/Hong_Kong"],
    ["Tokio", "Asia/Tokyo"],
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
    return new Intl.DateTimeFormat("en-US", o).format(new Date());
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
      mine.textContent = "Alle Zeiten oben nutzen die Uhr deines Geräts — so kennt diese Seite auch deine eigene Zeit.";
    }
    setTimeout(tick, 1000);
  }
  tick();
})();

/* ToolPixi — sunrise/sunset calculator (NOAA solar-position approximation) */
// ==== PURE ====
/* lat/lng in decimal degrees (east positive). date: a Date; its y/m/d are used.
   Returns {rise, set, noon} as UTC Date objects, or {polar:"day"|"night", noon}.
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
  if (cosH < -1) return { polar: "day", noon: noon };   // sun never sets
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
  ["London", 51.5, -0.13, "Europe/London"],
  ["Paris", 48.85, 2.35, "Europe/Paris"],
  ["Kairo", 30.04, 31.24, "Africa/Cairo"],
  ["Dubai", 25.2, 55.27, "Asia/Dubai"],
  ["Karatschi", 24.86, 67.0, "Asia/Karachi"],
  ["Delhi", 28.61, 77.21, "Asia/Kolkata"],
  ["Dhaka", 23.81, 90.41, "Asia/Dhaka"],
  ["Tokio", 35.68, 139.69, "Asia/Tokyo"],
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
  oc.value = "custom"; oc.textContent = "Eigener Ort…";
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
    try { return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: tz }); }
    catch (e) { return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" }); }
  }
  function run() {
    tpHideError("ss-err");
    var lat = parseFloat(latIn.value), lng = parseFloat(lngIn.value);
    var dt = tpParseYMD(dateIn.value);
    if (isNaN(lat) || lat < -90 || lat > 90) { tpShowError("ss-err", "Der Breitengrad muss zwischen -90 und 90 liegen."); return; }
    if (isNaN(lng) || lng < -180 || lng > 180) { tpShowError("ss-err", "Der Längengrad muss zwischen -180 und 180 liegen."); return; }
    if (!dt) { tpShowError("ss-err", "Bitte wähle ein Datum."); return; }
    var custom = citySel.value === "custom";
    var tz = custom ? "UTC" : TP_SUN_CITIES[parseInt(citySel.value, 10)][3];
    var cityName = custom ? "dein Standort" : TP_SUN_CITIES[parseInt(citySel.value, 10)][0];
    var r = tpSolarTimes(lat, lng, dt);
    document.getElementById("ss-noon").textContent = fmtT(r.noon, tz) + (custom ? " UTC" : "");
    if (r.polar) {
      document.getElementById("ss-sunrise").textContent = "—";
      document.getElementById("ss-sunset").textContent = "—";
      document.getElementById("ss-daylen").textContent = r.polar === "day" ? "24 Stunden" : "0 Stunden";
      document.getElementById("ss-tznote").textContent = (r.polar === "day" ? "Polartag" : "Polarnacht") +
        " in " + cityName + " am " + tpFmtDate(dt) + " — die Sonne " +
        (r.polar === "day" ? "geht nicht unter." : "geht nicht auf.");
    } else {
      document.getElementById("ss-sunrise").textContent = fmtT(r.rise, tz) + (custom ? " UTC" : "");
      document.getElementById("ss-sunset").textContent = fmtT(r.set, tz) + (custom ? " UTC" : "");
      var mins = Math.round((r.set - r.rise) / 60000);
      document.getElementById("ss-daylen").textContent = Math.floor(mins / 60) + " h " + (mins % 60) + " Min.";
      document.getElementById("ss-tznote").textContent = custom
        ? "Zeiten in UTC — eine Zeitzone lässt sich aus Koordinaten allein nicht ableiten."
        : "Angezeigte Zeiten in " + cityName + " Ortszeit (Sommerzeit wird automatisch berücksichtigt).";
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
  var NAMES = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
  function run(silent) {
    tpHideError("wd-err");
    var v = document.getElementById("wd-date").value;
    if (!v) { if (!silent) tpShowError("wd-err", "Bitte wähle ein Datum."); return; }
    var d = tpParseYMD(v);
    if (!d) { if (!silent) tpShowError("wd-err", "Bitte wähle ein gültiges Datum."); return; }
    document.getElementById("wd-day").textContent = NAMES[d.getDay()];
    document.getElementById("wd-full").textContent = tpFmtDate(d);
    var diff = tpDaysBetween(new Date(), d);
    document.getElementById("wd-note").textContent = diff === 0
      ? "Das ist heute."
      : diff > 0
        ? diff + (diff === 1 ? " Tag" : " Tage") + " ab jetzt."
        : (-diff) + ((-diff) === 1 ? " Tag" : " Tage") + " her.";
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
    if (!a || !b) { if (!silent) tpShowError("bz-err", "Bitte wähle beide Daten."); return; }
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
    document.getElementById("bz-biz").textContent = biz + (biz === 1 ? " Arbeitstag" : " Arbeitstage");
    document.getElementById("bz-cal").textContent = cal + " Kalender " + (cal === 1 ? "day" : "days");
    document.getElementById("bz-note").textContent =
      "Zählt nur Montag–Freitag. Feiertage sind nicht ausgeschlossen — sie unterscheiden sich je nach Land und Arbeitgeber, berücksichtige sie also selbst.";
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
    if (!v) { if (!silent) tpShowError("pd-err", "Bitte wähle den ersten Tag deiner letzten Periode."); return; }
    var lmp = tpParseYMD(v);
    if (!lmp) { if (!silent) tpShowError("pd-err", "Bitte wähle ein gültiges Datum."); return; }
    var due = tpAddDays(lmp, 280);
    document.getElementById("pd-due").textContent = tpFmtDate(due);
    var today = tpStartOfDay(new Date());
    if (tpStartOfDay(lmp).getTime() <= today.getTime()) {
      var days = tpDaysBetween(lmp, today);
      var weeks = Math.floor(days / 7), rem = days % 7;
      document.getElementById("pd-progress").textContent =
        "Etwa " + weeks + " Wochen" + (rem ? ", " + rem + " Tag" + (rem > 1 ? "s" : "") : "") + " along.";
      document.getElementById("pd-tri").textContent =
        weeks < 14 ? "Erstes Trimester (Wochen 1–13)." :
        weeks < 28 ? "Zweites Trimester (Wochen 14–27)." : "Drittes Trimester (Wochen 28–40).";
    } else {
      document.getElementById("pd-progress").textContent =
        "Dieses Datum liegt in der Zukunft — die Schätzung unten behandelt es als ersten Tag der letzten Periode.";
      document.getElementById("pd-tri").textContent = "—";
    }
    document.getElementById("pd-conc").textContent =
      "Geschätztes Empfängnisdatum: " + tpFmtDate(tpAddDays(lmp, 14)) +
      " (der Zeitpunkt des Eisprungs ist eine Schätzung — nur ein Ultraschall datiert eine Schwangerschaft genau).";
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
    [1, 20, "Wassermann", "Luft", "Unabhängig, neugierig und ein bisschen rebellisch."],
    [2, 19, "Fische", "Wasser", "Verträumt, freundlich und sehr fantasievoll."],
    [3, 21, "Widder", "Feuer", "Mutig, energisch und als Erste:r durch die Tür."],
    [4, 20, "Stier", "Erde", "Beständig, loyal und den guten Dingen zugetan."],
    [5, 21, "Zwillinge", "Luft", "Schnell, gesprächig und voller Ideen."],
    [6, 21, "Krebs", "Wasser", "Warmherzig, beschützend und häuslich."],
    [7, 23, "Löwe", "Feuer", "Selbstbewusst, großzügig und geboren, um zu strahlen."],
    [8, 23, "Jungfrau", "Erde", "Genau, nachdenklich und still hilfsbereit."],
    [9, 23, "Waage", "Luft", "Gerecht, charmant und ein natürlicher Friedensstifter."],
    [10, 23, "Skorpion", "Wasser", "Intensiv, loyal und schwer zu durchschauen."],
    [11, 22, "Schütze", "Feuer", "Abenteuerlustig, ehrlich und freiheitsliebend."],
    [12, 22, "Steinbock", "Erde", "Geduldig, praktisch und still ehrgeizig."]
  ];
  var RANGES = {
    "Wassermann": "20. Januar – 18. Februar", "Fische": "19. Februar – 20. März",
    "Widder": "21. März – 19. April", "Stier": "20. April – 20. Mai",
    "Zwillinge": "21. Mai – 20. Juni", "Krebs": "21. Juni – 22. Juli",
    "Löwe": "23. Juli – 22. August", "Jungfrau": "23. August – 22. September",
    "Waage": "23. September – 22. Oktober", "Skorpion": "23. Oktober – 21. November",
    "Schütze": "22. November – 21. Dezember", "Steinbock": "22. Dezember – 19. Januar"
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
    if (!v) { if (!silent) tpShowError("zx-err", "Bitte wähle dein Geburtsdatum."); return; }
    var d = tpParseYMD(v);
    if (!d) { if (!silent) tpShowError("zx-err", "Bitte wähle ein gültiges Datum."); return; }
    var s = signFor(d.getMonth() + 1, d.getDate());
    document.getElementById("zx-sign").textContent = s[2];
    document.getElementById("zx-range").textContent = RANGES[s[2]];
    document.getElementById("zx-element").textContent = "Element: " + s[3];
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
  var parts = new Intl.DateTimeFormat("en-US", {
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
  if (h) bits.push(h + (h === 1 ? " Stunde" : " Stunden"));
  if (m) bits.push(m + (m === 1 ? " Minute" : " Minuten"));
  return bits.join(" ") || "0 Minuten";
}

// ==== DOM: Time Zone Converter ====
(function () {
  var panel = document.getElementById("tz-convert");
  if (!panel) return;
  var ZONES = [
    ["UTC (koordinierte Weltzeit)", "UTC"],
    ["Los Angeles (Pazifik)", "America/Los_Angeles"],
    ["Denver (Mountain)", "America/Denver"],
    ["Chicago (Central)", "America/Chicago"],
    ["New York (Eastern)", "America/New_York"],
    ["Toronto (Eastern)", "America/Toronto"],
    ["Mexiko-Stadt (Central)", "America/Mexico_City"],
    ["São Paulo", "America/Sao_Paulo"],
    ["London", "Europe/London"],
    ["Paris (Mitteleuropa)", "Europe/Paris"],
    ["Berlin (Mitteleuropa)", "Europe/Berlin"],
    ["Moskau", "Europe/Moscow"],
    ["Kairo", "Africa/Cairo"],
    ["Dubai (Golf)", "Asia/Dubai"],
    ["Karatschi (Pakistan)", "Asia/Karachi"],
    ["Kalkutta (Indien)", "Asia/Kolkata"],
    ["Dhaka (Bangladesch)", "Asia/Dhaka"],
    ["Bangkok", "Asia/Bangkok"],
    ["Singapur", "Asia/Singapore"],
    ["Hongkong", "Asia/Hong_Kong"],
    ["Shanghai (China)", "Asia/Shanghai"],
    ["Tokio (Japan)", "Asia/Tokyo"],
    ["Seoul (Korea)", "Asia/Seoul"],
    ["Sydney (Australien Ost)", "Australia/Sydney"],
    ["Auckland (Neuseeland)", "Pacific/Auckland"]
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
    if (!v) { if (!silent) tpShowError("tz-err", "Bitte wähle Datum und Uhrzeit."); return; }
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(v);
    if (!m) { if (!silent) tpShowError("tz-err", "Bitte wähle ein gültiges Datum und eine gültige Uhrzeit."); return; }
    var fromTz = fromSel.value, toTz = toSel.value;
    var utcMs;
    try {
      utcMs = tpTzWallToUtc(parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10),
        parseInt(m[4], 10), parseInt(m[5], 10), fromTz);
      var instant = new Date(utcMs);
      var timeFmt = new Intl.DateTimeFormat("en-US", { timeZone: toTz, hour: "2-digit", minute: "2-digit", hour12: true });
      var dateFmt = new Intl.DateTimeFormat("en-US", { timeZone: toTz, weekday: "long", month: "long", day: "numeric", year: "numeric" });
      document.getElementById("tz-out").textContent = timeFmt.format(instant);
      document.getElementById("tz-outdate").textContent =
        "Das sind " + dateFmt.format(instant) + " in " + zoneLabel(toTz) + ".";
      var fromOff = tpTzOffsetMinutes(instant, fromTz), toOff = tpTzOffsetMinutes(instant, toTz);
      var gap = toOff - fromOff;
      document.getElementById("tz-diff").textContent = zoneLabel(toTz) + " ist " + tpFmtGap(gap) +
        (gap >= 0 ? " vor " : " hinter ") + zoneLabel(fromTz) + " zu dieser Zeit.";
      document.getElementById("tz-offs").textContent =
        zoneLabel(fromTz) + ": " + tpFmtOffset(fromOff) + " · " +
        zoneLabel(toTz) + ": " + tpFmtOffset(toOff) + " zu dieser Zeit.";
      document.getElementById("tz-result").classList.add("show");
    } catch (e) {
      if (!silent) tpShowError("tz-err", "Diese Zeitzone wird von diesem Browser nicht unterstützt. Versuche einen modernen Browser.");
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
    return h + " Stunde" + (h === 1 ? "" : "s") + " " + m + " Minute" + (m === 1 ? "" : "s");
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
    if (s === null || e === null) { tpShowError("td-err", "Gib beide Uhrzeiten ein."); return; }
    var nextDay = document.getElementById("td-nextday").checked;
    var diff = e - s;
    var overnight = nextDay || diff < 0;
    if (nextDay) diff = e - s + 1440;
    else if (diff < 0) diff += 1440;
    if (diff === 0 && !nextDay) {
      document.getElementById("td-dur").textContent = "0 Stunden 0 Minuten";
      document.getElementById("td-mins").textContent = "0 Minuten";
      document.getElementById("td-note").textContent = "Start und Ende sind dieselbe Uhrzeit.";
    } else {
      document.getElementById("td-dur").textContent = fmtDur(diff);
      document.getElementById("td-mins").textContent = diff + " Minuten";
      document.getElementById("td-note").textContent = overnight
        ? "Diese Spanne überschreitet Mitternacht (die Endzeit ist am nächsten Tag)."
        : "Beide Uhrzeiten sind am selben Tag.";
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
      tpShowError("ta-err", "Gib eine Startzeit, Stunden (0 oder mehr) und Minuten (0–59) ein.");
      return;
    }
    var total = s + dir * (Math.round(h * 60) + Math.round(m));
    var dayShift = Math.floor(total / 1440);
    document.getElementById("ta-out").textContent = fmtClock(total);
    document.getElementById("ta-note").textContent = dayShift === 0 ? "Selber Tag."
      : dayShift > 0 ? dayShift + " Tag" + (dayShift === 1 ? "" : "s") + " later."
      : Math.abs(dayShift) + " Tag" + (dayShift === -1 ? "" : "s") + " earlier.";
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
  function fmt(d) { return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); }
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
  function fmtLocal(d) { return d.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" }); }
  function rel(d) {
    var diff = Math.round((d.getTime() - Date.now()) / 1000), a = Math.abs(diff);
    var units = [[31536000, "year"], [2592000, "month"], [604800, "week"], [86400, "day"], [3600, "hour"], [60, "minute"], [1, "second"]];
    for (var i = 0; i < units.length; i++) {
      if (a >= units[i][0]) { var n = Math.floor(a / units[i][0]); var s = n + " " + units[i][1] + (n === 1 ? "" : "s"); return diff >= 0 ? "in " + s : s + " ago"; }
    }
    return "gerade jetzt";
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
    if (!isFinite(n)) { tpShowError("ut-err", "Das ist keine Zahl — füge einen Unix-Zeitstempel ein, zum Beispiel 1767225600."); return; }
    var d = new Date(Math.abs(n) >= 100000000000 ? n : n * 1000);
    if (isNaN(d.getTime())) { tpShowError("ut-err", "Dieser Zeitstempel liegt außerhalb des Bereichs, den ein Browser anzeigen kann."); return; }
    dtEl.value = toLocalInput(d);
    show(d);
  }
  function fromDt() {
    tpHideError("ut-err");
    if (!dtEl.value) return;
    var d = new Date(dtEl.value);
    if (isNaN(d.getTime())) { tpShowError("ut-err", "Wähle ein gültiges Datum und eine gültige Uhrzeit."); return; }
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
