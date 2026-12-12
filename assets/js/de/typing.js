/* ToolPixi — Typing Speed Test.
   Pure JS: a passage of common words, a real input to type into, live
   WPM + accuracy from the characters actually typed. Nothing leaves
   the device; there is nothing to upload. */
(function () {
  var panel = document.getElementById("typing-speed-test");
  if (!panel) return;
  function el(id) { return document.getElementById(id); }

  var WORDS = ("der die das und ist ein eine ich nicht es von zu den mit sich des auf für an bei " +
    "ist im dem als auch werden aus er hat dass sie noch wie einem über einen so zum haben " +
    "oder aber vor sehr bis mehr durch man sein war sei hier zur wenn doch einmal schon " +
    "oliv türkisblau hellrot dunkelblau hellgrün dunkelrot sonnig wolkig regnerisch windig frostig heiß warm kühl trocken feucht " +
    "heute immer dann jetzt dort wo gut groß klein neu alt jung stark schwach schnell langsam " +
    "hell dunkel warm kalt name wort satz frage antwort zeit tag nacht welt leben hand auge kopf " +
    "herz stadt land haus tür fenster tisch stuhl buch brief geld preis arbeit schule drei " +
    "zwei vier fünf sechs sieben acht neun zehn elf zwölf hundert tausend nimm " +
    "gib geh komm sieh hör sprich lies schreib denk fühl leb lieb lach bild pferd " +
    "vogel fisch baum blume garten fluss berg meer sonne mond stern buchstabe immer nie " +
    "oft bald morgen gestern anfang ende mitte dorf wald feld weg brücke markt laden küche " +
    "zimmer bleib steh sitz lauf spring schwimm fahr flieg sing tanz spiel lern " +
    "arbeite beide paar gruppe team braun fuchs springt faul hund katze maus " +
    "kuh schwein ziege schaf huhn ente gans biene ameise schmetterling regen schnee wind " +
    "wolke himmel erde feuer wasser luft licht schatten farbe rot blau grün gelb weiß " +
    "montag dienstag mittwoch donnerstag freitag samstag sonntag januar februar märz april mai " +
    "schwarz grau rosa violett orange braun silber golden hellblau dunkelgrün türkis beige lila ").split(" ");

  var duration = 30;         // seconds, set by the mode chips
  var passage = "";          // target text
  var startedAt = null;      // ms timestamp of first keystroke
  var timerInt = null;
  var finished = false;

  function newPassage() {
    var words = [];
    var last = "";
    for (var i = 0; i < 45; i++) {
      var w = WORDS[Math.floor(Math.random() * WORDS.length)];
      if (w === last) { i--; continue; }
      words.push(w); last = w;
    }
    return words.join(" ");
  }

  function renderPassage() {
    var typed = el("tt-input").value;
    var html = "";
    for (var i = 0; i < passage.length; i++) {
      var cls = "tt-ch";
      if (i < typed.length) cls += typed[i] === passage[i] ? " ok" : " bad";
      else if (i === typed.length) cls += " cur";
      html += '<span class="' + cls + '">' + (passage[i] === " " ? "&nbsp;" : passage[i]) + "</span>";
    }
    el("tt-passage").innerHTML = html;
  }

  function stats() {
    var typed = el("tt-input").value;
    var correct = 0;
    for (var i = 0; i < typed.length && i < passage.length; i++) {
      if (typed[i] === passage[i]) correct++;
    }
    var elapsed = startedAt ? (Date.now() - startedAt) / 1000 : 0;
    var wpm = elapsed > 1 ? Math.round((correct / 5) / (elapsed / 60)) : 0;
    var acc = typed.length ? Math.round((correct / typed.length) * 100) : 100;
    return { typed: typed.length, correct: correct, elapsed: elapsed, wpm: wpm, acc: acc };
  }

  function tick() {
    var s = stats();
    var left = Math.max(0, duration - s.elapsed);
    el("tt-time").textContent = Math.ceil(left) + "s";
    el("tt-wpm").textContent = s.wpm;
    el("tt-acc").textContent = s.acc + "%";
    if (left <= 0 || s.typed >= passage.length) finish();
  }

  function finish() {
    if (finished) return;
    finished = true;
    if (timerInt) clearInterval(timerInt);
    var s = stats();
    el("tt-input").disabled = true;
    el("tt-final-wpm").textContent = s.wpm;
    el("tt-final-acc").textContent = s.acc + "%";
    el("tt-final-chars").textContent = s.correct + " / " + s.typed;
    el("tt-result").style.display = "block";
    el("tt-verdict").textContent =
      s.wpm >= 60 ? "Professionelle Geschwindigkeit — schneller als die meisten Schreibkräfte." :
      s.wpm >= 40 ? "Solide Alltagsgeschwindigkeit — ungefähr der Durchschnitt." :
      s.wpm >= 25 ? "Es wird — zuerst Genauigkeit, die Geschwindigkeit folgt." :
                    "Noch am Anfang — langsamer tippen, die richtigen Tasten treffen, dann kommt die Geschwindigkeit von selbst.";
  }

  function reset() {
    if (timerInt) clearInterval(timerInt);
    passage = newPassage();
    startedAt = null;
    finished = false;
    var input = el("tt-input");
    input.value = "";
    input.disabled = false;
    el("tt-time").textContent = duration + "s";
    el("tt-wpm").textContent = "0";
    el("tt-acc").textContent = "100%";
    el("tt-result").style.display = "none";
    renderPassage();
  }

  panel.querySelectorAll("[data-dur]").forEach(function (chip) {
    chip.addEventListener("click", function () {
      panel.querySelectorAll("[data-dur]").forEach(function (c) { c.classList.remove("on"); });
      chip.classList.add("on");
      duration = parseInt(chip.getAttribute("data-dur"), 10) || 30;
      reset();
      el("tt-input").focus();
    });
  });

  el("tt-input").addEventListener("input", function () {
    if (finished) return;
    if (!startedAt) {
      startedAt = Date.now();
      timerInt = setInterval(tick, 200);
    }
    // No pasting a passage in: cap the input at the passage length.
    var v = el("tt-input").value;
    if (v.length > passage.length) el("tt-input").value = v.slice(0, passage.length);
    renderPassage();
    tick();
  });
  el("tt-passage").addEventListener("click", function () { el("tt-input").focus(); });
  el("tt-restart").addEventListener("click", function () { reset(); el("tt-input").focus(); });
  var again = el("tt-again");
  if (again) again.addEventListener("click", function () { reset(); el("tt-input").focus(); });

  reset();
})();
