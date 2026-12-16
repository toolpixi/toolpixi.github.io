/* ToolPixi — Typing Speed Test.
   Pure JS: a passage of common words, a real input to type into, live
   WPM + accuracy from the characters actually typed. Nothing leaves
   the device; there is nothing to upload. */
(function () {
  var panel = document.getElementById("typing-speed-test");
  if (!panel) return;
  function el(id) { return document.getElementById(id); }

  var WORDS = ("il di e un a in è che per con su del sono io ci ne come da ma anche " +
    "questo quello essere avere fare dire potere andare vedere sapere dare venire trovare pensare " +
    "sentire lasciare prendere guardare mettere seguire parlare portare credere tenere vivere " +
    "poi loro questi così alcuni lei vorrebbe fuoco cielo lui stella tempo ha guarda due fiore " +
    "scrivere leggere numero modo gente più prima acqua sole luna mare parte nuovo suono " +
    "solo piccolo lavoro vento posto anno fiume monte grande indietro cosa nostro proprio " +
    "nome buono frase uomo valle ponte strada dove aiutare attraverso molto porta linea " +
    "destro troppo medio vecchio ogni stesso finestra ragazzo giardino mercato volere mostrare viaggio " +
    "tre musica libro fine scuola altro bene amico deve sorella tale perché " +
    "girare qui fratello chiedere bambino uomini donna bisogno terra diverso casa noi muovere " +
    "mano foto notte giorno cambiare via giocare settimana aria lontano animale mese punto pagina " +
    "lettera madre risposta trovato studio ancora imparare dovrebbe mondo alto inverno vicino " +
    "aggiungere cibo tra estate sotto paese pianta ultimo primavera padre autunno albero mai " +
    "iniziare città pioggia occhio luce pensiero testa neve storia visto sinistro pochi mentre " +
    "entrambi carta insieme ottenuto gruppo spesso correre rapido lento forte debole chiaro " +
    "potrebbe chiudere qualcosa sembra prossimo difficile aprire esempio inizio vita sempre quelli " +
    "la volpe marrone veloce salta sopra il cane pigro").split(" ");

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
      s.wpm >= 60 ? "Velocità professionale — più veloce della maggior parte dei dattilografi." :
      s.wpm >= 40 ? "Solida velocità quotidiana — proprio intorno alla media dei dattilografi." :
      s.wpm >= 25 ? "Ci stai arrivando — prima la precisione, la velocità segue." :
                    "Primi giorni — rallenta, premi i tasti giusti, e la velocità arriva da sola.";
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
