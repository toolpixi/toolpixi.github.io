/* ToolPixi — Barcode generator (JsBarcode, self-hosted) */
(function () {
  var panel = document.getElementById("bc-gen");
  if (!panel) return;
  var lastText = "", lastFormat = "";

  var HINTS = {
    "CODE128": "Code 128 nimmt Buchstaben, Zahlen und Symbole — bis zu etwa 60 Zeichen.",
    "EAN13": "EAN-13 nimmt nur Ziffern: Gib 12 Ziffern ein und die Prüfziffer wird ergänzt, oder gib alle 13 ein und sie wird verifiziert.",
    "UPC": "UPC-A nimmt nur Ziffern: Gib 11 Ziffern ein und die Prüfziffer wird ergänzt, oder gib alle 12 ein und sie wird verifiziert.",
    "CODE39": "Code 39 nimmt Großbuchstaben, Zahlen und die Symbole - . $ / + % sowie Leerzeichen.",
    "ITF14": "ITF-14 nimmt nur Ziffern: Gib 13 Ziffern ein und die Prüfziffer wird ergänzt, oder gib alle 14 ein und sie wird verifiziert."
  };

  function validate(text, format) {
    if (!text) return "Gib zuerst die Zahl oder den Text ein, den dein Barcode enthalten soll.";
    if (format === "EAN13") {
      if (!/^\d+$/.test(text)) return "EAN-13 besteht nur aus Zahlen — entferne Buchstaben oder Symbole.";
      if (text.length !== 12 && text.length !== 13)
        return "EAN-13 braucht 12 Ziffern (die Prüfziffer wird für dich ergänzt) oder alle 13 Ziffern. Du hast eingegeben: " + text.length + ".";
    }
    if (format === "UPC") {
      if (!/^\d+$/.test(text)) return "UPC-A besteht nur aus Zahlen — entferne Buchstaben oder Symbole.";
      if (text.length !== 11 && text.length !== 12)
        return "UPC-A braucht 11 Ziffern (die Prüfziffer wird für dich ergänzt) oder alle 12 Ziffern. Du hast eingegeben: " + text.length + ".";
    }
    if (format === "ITF14") {
      if (!/^\d+$/.test(text)) return "ITF-14 besteht nur aus Zahlen — entferne Buchstaben oder Symbole.";
      if (text.length !== 13 && text.length !== 14)
        return "ITF-14 braucht 13 Ziffern (die Prüfziffer wird für dich ergänzt) oder alle 14 Ziffern. Du hast eingegeben: " + text.length + ".";
    }
    if (format === "CODE39") {
      if (!/^[0-9A-Z\-. $/+%]+$/.test(text.toUpperCase()))
        return "Code 39 kann dieses Zeichen nicht enthalten. Er nimmt Großbuchstaben, Zahlen und - . $ / + % sowie Leerzeichen.";
    }
    if (format === "CODE128" && text.length > 80)
      return "Das ist sehr lang für einen Barcode — Scanner haben ab etwa 80 Zeichen Schwierigkeiten. Kürze es, wenn du kannst.";
    return "";
  }

  function draw() {
    tpHideError("bc-err");
    if (typeof JsBarcode === "undefined") {
      tpShowError("bc-err", "Die Barcode-Engine konnte nicht geladen werden. Prüfe deine Internetverbindung und lade die Seite neu.");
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
      tpShowError("bc-err", "Dieser Text lässt sich nicht als " + format + " Barcode. " + HINTS[format]);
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
      note = "Kodierter Wert: " + full + " — die letzte Prüfziffer (" + full.slice(-1) + ") wurde berechnet und für dich ergänzt.";
    else if (/^\d+$/.test(full) && full === text)
      note = "Kodierter Wert: " + full + " — Prüfziffer verifiziert.";
    if (!note) note = "Kodierter Wert: " + text + " (" + format + ").";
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
