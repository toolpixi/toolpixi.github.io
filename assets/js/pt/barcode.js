/* ToolPixi — Barcode generator (JsBarcode, self-hosted) */
(function () {
  var panel = document.getElementById("bc-gen");
  if (!panel) return;
  var lastText = "", lastFormat = "";

  var HINTS = {
    "CODE128": "O Code 128 aceita letras, números e símbolos — até cerca de 60 caracteres.",
    "EAN13": "O EAN-13 aceita só dígitos: digite 12 dígitos e o dígito verificador é adicionado para você, ou digite os 13 e ele é conferido.",
    "UPC": "O UPC-A aceita só dígitos: digite 11 dígitos e o dígito verificador é adicionado para você, ou digite os 12 e ele é conferido.",
    "CODE39": "O Code 39 aceita letras maiúsculas, números e os símbolos - . $ / + % e espaços.",
    "ITF14": "O ITF-14 aceita só dígitos: digite 13 dígitos e o dígito verificador é adicionado para você, ou digite os 14 e ele é conferido."
  };

  function validate(text, format) {
    if (!text) return "Digite primeiro o número ou texto que o código de barras deve conter.";
    if (format === "EAN13") {
      if (!/^\d+$/.test(text)) return "O EAN-13 aceita só números — remova letras ou símbolos.";
      if (text.length !== 12 && text.length !== 13)
        return "O EAN-13 precisa de 12 dígitos (o dígito verificador é adicionado para você) ou dos 13 dígitos completos. Você digitou " + text.length + ".";
    }
    if (format === "UPC") {
      if (!/^\d+$/.test(text)) return "O UPC-A aceita só números — remova letras ou símbolos.";
      if (text.length !== 11 && text.length !== 12)
        return "O UPC-A precisa de 11 dígitos (o dígito verificador é adicionado para você) ou dos 12 dígitos completos. Você digitou " + text.length + ".";
    }
    if (format === "ITF14") {
      if (!/^\d+$/.test(text)) return "O ITF-14 aceita só números — remova letras ou símbolos.";
      if (text.length !== 13 && text.length !== 14)
        return "O ITF-14 precisa de 13 dígitos (o dígito verificador é adicionado para você) ou dos 14 dígitos completos. Você digitou " + text.length + ".";
    }
    if (format === "CODE39") {
      if (!/^[0-9A-Z\-. $/+%]+$/.test(text.toUpperCase()))
        return "O Code 39 não aceita esse caractere. Ele aceita letras maiúsculas, números e - . $ / + % e espaços.";
    }
    if (format === "CODE128" && text.length > 80)
      return "Isso é muito longo para um código de barras — os leitores têm dificuldade acima de 80 caracteres. Encurte se puder.";
    return "";
  }

  function draw() {
    tpHideError("bc-err");
    if (typeof JsBarcode === "undefined") {
      tpShowError("bc-err", "O mecanismo de código de barras não pôde ser carregado. Verifique sua conexão com a internet e atualize a página.");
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
      tpShowError("bc-err", "Esse texto não pode ser codificado como " + format + " código de barras. " + HINTS[format]);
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
      note = "Valor codificado: " + full + " — o dígito verificador final (" + full.slice(-1) + ") foi calculado e adicionado para você.";
    else if (/^\d+$/.test(full) && full === text)
      note = "Valor codificado: " + full + " — dígito verificador conferido.";
    if (!note) note = "Valor codificado: " + text + " (" + format + ").";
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
