/* ToolPixi — Typing Speed Test.
   Pure JS: a passage of common words, a real input to type into, live
   WPM + accuracy from the characters actually typed. Nothing leaves
   the device; there is nothing to upload. */
(function () {
  var panel = document.getElementById("typing-speed-test");
  if (!panel) return;
  function el(id) { return document.getElementById(id); }

  var WORDS = ("le la les de des du un une et est dans que qui pour pas plus par au aux ce il " +
    "être avoir faire dire pouvoir aller voir savoir venir falloir devoir vouloir trouver donner tenir aimer " +
    "mettre demander tenir laisser suivre penser sentir montrer tomber ouvrir répondre vivre mourir partir regarder " +
    "then them these so some her would make like him into time has look two more " +
    "aimer jouer entendre répondre rendre connaître passer regarder aimer porter parler montrer continuer penser " +
    "jour nuit temps maison main oeil tête monde vie enfant femme homme chose travail pays " +
    "grand petit bon nouveau premier dernier jeune autre même tel chaque aucun certain tout " +
    "deux trois quatre cinq six sept huit neuf dix cent mille nom mot phrase question " +
    "réponse temps jour nuit monde main oeil tête vie terre soleil lune étoile arbre fleur " +
    "jardin rivière montagne mer ciel nuage pluie neige vent feu eau air lumière ombre " +
    "couleur rouge bleu vert jaune blanc noir gris rose violet orange marron argent doré " +
    "chat chien oiseau poisson cheval vache mouton poule canard abeille fourmi papillon grenouille " +
    "école livre lettre table chaise porte fenêtre chambre cuisine rue ville village forêt " +
    "champ pont marché magasin bureau hôtel gare aéroport plage île lac vallée colline " +
    "matin soir hier demain semaine mois année heure minute seconde toujours jamais souvent " +
    "might close something seem next hard open example begin life always those " +
    "bientôt déjà encore aussi très bien mal vite lentement ici là où quand comment pourquoi").split(" ");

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
      s.wpm >= 60 ? "Professional speed — faster than most typists." :
      s.wpm >= 40 ? "Solid everyday speed — right around the average typist." :
      s.wpm >= 25 ? "Getting there — accuracy first, speed follows." :
                    "Early days — slow down, hit the right keys, and speed comes on its own.";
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
