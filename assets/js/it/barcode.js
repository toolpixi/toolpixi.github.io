/* ToolPixi — Barcode generator (JsBarcode, self-hosted) */
(function () {
  var panel = document.getElementById("bc-gen");
  if (!panel) return;
  var lastText = "", lastFormat = "";

  var HINTS = {
    "CODE128": "Code 128 accetta lettere, numeri e simboli — fino a circa 60 caratteri.",
    "EAN13": "EAN-13 accetta solo cifre: scrivi 12 cifre e la cifra di controllo viene aggiunta per te, oppure scrivi tutte e 13 e viene verificata.",
    "UPC": "UPC-A accetta solo cifre: scrivi 11 cifre e la cifra di controllo viene aggiunta per te, oppure scrivi tutte e 12 e viene verificata.",
    "CODE39": "Code 39 accetta lettere maiuscole, numeri e i simboli - . $ / + % e spazi.",
    "ITF14": "ITF-14 accetta solo cifre: scrivi 13 cifre e la cifra di controllo viene aggiunta per te, oppure scrivi tutte e 14 e viene verificata."
  };

  function validate(text, format) {
    if (!text) return "Prima scrivi il numero o il testo che il codice a barre deve contenere.";
    if (format === "EAN13") {
      if (!/^\d+$/.test(text)) return "EAN-13 accetta solo numeri — rimuovi lettere o simboli.";
      if (text.length !== 12 && text.length !== 13)
        return "EAN-13 richiede 12 cifre (la cifra di controllo viene aggiunta per te) o tutte le 13 cifre. Hai scritto " + text.length + ".";
    }
    if (format === "UPC") {
      if (!/^\d+$/.test(text)) return "UPC-A accetta solo numeri — rimuovi lettere o simboli.";
      if (text.length !== 11 && text.length !== 12)
        return "UPC-A richiede 11 cifre (la cifra di controllo viene aggiunta per te) o tutte le 12 cifre. Hai scritto " + text.length + ".";
    }
    if (format === "ITF14") {
      if (!/^\d+$/.test(text)) return "ITF-14 accetta solo numeri — rimuovi lettere o simboli.";
      if (text.length !== 13 && text.length !== 14)
        return "ITF-14 richiede 13 cifre (la cifra di controllo viene aggiunta per te) o tutte le 14 cifre. Hai scritto " + text.length + ".";
    }
    if (format === "CODE39") {
      if (!/^[0-9A-Z\-. $/+%]+$/.test(text.toUpperCase()))
        return "Code 39 non può contenere quel carattere. Accetta lettere maiuscole, numeri e - . $ / + % e spazi.";
    }
    if (format === "CODE128" && text.length > 80)
      return "È molto lungo per un solo codice a barre — gli scanner faticano oltre circa 80 caratteri. Accorcialo se puoi.";
    return "";
  }

  function draw() {
    tpHideError("bc-err");
    if (typeof JsBarcode === "undefined") {
      tpShowError("bc-err", "Impossibile caricare il motore dei codici a barre. Controlla la connessione internet e aggiorna la pagina.");
      return;
    }
    var format = document.getElementById("bc-format").value;
    var text = document.getElementById("bc-text").value.trim();
    if (format === "CODE39") text = text.toUpperCase();
    var problem = validate(text, format);
    if (problem) {
      tpShowError("bc-err", problem);
      document.getElementById("bc-result").classList.remove("show");
      return;
    }
    var svg = document.getElementById("bc-svg");
    try {
      JsBarcode(svg, text, {
        format: format,
        width: parseInt(document.getElementById("bc-width").value, 10) || 2,
        height: parseInt(document.getElementById("bc-height").value, 10) || 70,
        displayValue: document.getElementById("bc-showtext").checked,
        background: document.getElementById("bc-bg").value || "#ffffff",
        lineColor: document.getElementById("bc-fg").value || "#111111",
        margin: 12,
        fontSize: 16,
        textMargin: 4
      });
    } catch (e) {
      tpShowError("bc-err", "Questo testo non può essere codificato come codice a barre di tipo " + format + ". " + HINTS[format]);
      document.getElementById("bc-result").classList.remove("show");
      return;
    }
    lastText = text; lastFormat = format;
    // Report the full encoded value (JsBarcode may have appended a check
    // digit). EAN/UPC draw the value across several <text> elements, so
    // join them all before comparing.
    var joined = "";
    svg.querySelectorAll("text").forEach(function (t) { joined += t.textContent; });
    var full = joined.replace(/\s/g, "");
    var note = "";
    if (/^\d+$/.test(full) && full.length === text.length + 1 && full.indexOf(text) === 0)
      note = "Valore codificato: " + full + " — la cifra di controllo finale (" + full.slice(-1) + ") è stata calcolata e aggiunta per te.";
    else if (/^\d+$/.test(full) && full === text)
      note = "Valore codificato: " + full + " — cifra di controllo verificata.";
    if (!note) note = "Valore codificato: " + text + " (" + format + ").";
    document.getElementById("bc-dims").textContent = note;
    document.getElementById("bc-result").classList.add("show");
  }

  function svgString() {
    var svg = document.getElementById("bc-svg");
    var clone = svg.cloneNode(true);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    return new XMLSerializer().serializeToString(clone);
  }

  document.getElementById("bc-go").addEventListener("click", draw);
  document.getElementById("bc-text").addEventListener("keydown", function (e) { if (e.key === "Enter") draw(); });
  ["bc-format", "bc-width", "bc-height", "bc-fg", "bc-bg", "bc-showtext"].forEach(function (id) {
    document.getElementById(id).addEventListener("change", function () {
      if (lastText) draw();
    });
  });
  document.getElementById("bc-format").addEventListener("change", function () {
    document.getElementById("bc-hint").textContent = HINTS[document.getElementById("bc-format").value];
  });

  document.getElementById("bc-png").addEventListener("click", function () {
    if (!lastText) return;
    var str = svgString();
    var img = new Image();
    img.onload = function () {
      var scale = 3;
      var canvas = document.createElement("canvas");
      canvas.width = img.width * scale; canvas.height = img.height * scale;
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = document.getElementById("bc-bg").value || "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(function (b) { if (b) tpDownload(b, "barcode-" + lastFormat.toLowerCase() + ".png"); }, "image/png");
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(str);
  });

  document.getElementById("bc-svgdl").addEventListener("click", function () {
    if (!lastText) return;
    var blob = new Blob([svgString()], { type: "image/svg+xml;charset=utf-8" });
    tpDownload(blob, "barcode-" + lastFormat.toLowerCase() + ".svg");
  });
})();
