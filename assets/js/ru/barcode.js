/* ToolPixi — Barcode generator (JsBarcode, self-hosted) */
(function () {
  var panel = document.getElementById("bc-gen");
  if (!panel) return;
  var lastText = "", lastFormat = "";

  var HINTS = {
    "CODE128": "Code 128 принимает буквы, цифры и символы — примерно до 60 знаков.",
    "EAN13": "EAN-13 принимает только цифры: введите 12 цифр, и контрольная цифра добавится автоматически, или введите все 13 — тогда она будет проверена.",
    "UPC": "UPC-A принимает только цифры: введите 11 цифр, и контрольная цифра добавится автоматически, или введите все 12 — тогда она будет проверена.",
    "CODE39": "Code 39 принимает заглавные буквы, цифры и символы - . $ / + % и пробелы.",
    "ITF14": "ITF-14 принимает только цифры: введите 13 цифр, и контрольная цифра добавится автоматически, или введите все 14 — тогда она будет проверена."
  };

  function validate(text, format) {
    if (!text) return "Сначала введите число или текст, который должен содержать штрих-код.";
    if (format === "EAN13") {
      if (!/^\d+$/.test(text)) return "EAN-13 — только цифры: уберите все буквы и символы.";
      if (text.length !== 12 && text.length !== 13)
        return "Для EAN-13 нужно 12 цифр (контрольная цифра добавится автоматически) или все 13 цифр. Вы ввели " + text.length + ".";
    }
    if (format === "UPC") {
      if (!/^\d+$/.test(text)) return "UPC-A — только цифры: уберите все буквы и символы.";
      if (text.length !== 11 && text.length !== 12)
        return "UPC-A needs 11 digits (the check digit is added for you) or the full 12 digits. You typed " + text.length + ".";
    }
    if (format === "ITF14") {
      if (!/^\d+$/.test(text)) return "ITF-14 — только цифры: уберите все буквы и символы.";
      if (text.length !== 13 && text.length !== 14)
        return "Для ITF-14 нужно 13 цифр (контрольная цифра добавится автоматически) или все 14 цифр. Вы ввели " + text.length + ".";
    }
    if (format === "CODE39") {
      if (!/^[0-9A-Z\-. $/+%]+$/.test(text.toUpperCase()))
        return "Code 39 не поддерживает этот символ. Он принимает заглавные буквы, цифры и символы - . $ / + % и пробелы.";
    }
    if (format === "CODE128" && text.length > 80)
      return "Это очень длинно для одного штрих-кода — сканеры с трудом читают более 80 знаков. Если можете, сократите текст.";
    return "";
  }

  function draw() {
    tpHideError("bc-err");
    if (typeof JsBarcode === "undefined") {
      tpShowError("bc-err", "Не удалось загрузить движок штрих-кодов. Проверьте подключение к интернету и обновите страницу.");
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
      tpShowError("bc-err", "Этот текст нельзя закодировать как " + format + " штрих-код. " + HINTS[format]);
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
      note = "Закодированное значение: " + full + " — последняя контрольная цифра (" + full.slice(-1) + ") была вычислена и добавлена для вас.";
    else if (/^\d+$/.test(full) && full === text)
      note = "Закодированное значение: " + full + " — контрольная цифра проверена.";
    if (!note) note = "Закодированное значение: " + text + " (" + format + ").";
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
