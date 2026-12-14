/* ToolPixi — Barcode generator (JsBarcode, self-hosted) */
(function () {
  var panel = document.getElementById("bc-gen");
  if (!panel) return;
  var lastText = "", lastFormat = "";

  var HINTS = {
    "CODE128": "يقبل Code 128 الحروف والأرقام والرموز — حتى نحو 60 حرفًا.",
    "EAN13": "يقبل EAN-13 الأرقام فقط: اكتب 12 رقمًا وسيُضاف رقم التحقق نيابةً عنك، أو اكتب الأرقام الـ13 كلها وسيتم التحقق منها.",
    "UPC": "يقبل UPC-A الأرقام فقط: اكتب 11 رقمًا وسيُضاف رقم التحقق نيابةً عنك، أو اكتب الأرقام الـ12 كلها وسيتم التحقق منها.",
    "CODE39": "يقبل Code 39 الحروف الكبيرة والأرقام والرموز - . $ / + % والمسافات.",
    "ITF14": "يقبل ITF-14 الأرقام فقط: اكتب 13 رقمًا وسيُضاف رقم التحقق نيابةً عنك، أو اكتب الأرقام الـ14 كلها وسيتم التحقق منها."
  };

  function validate(text, format) {
    if (!text) return "اكتب أولًا الرقم أو النص الذي يجب أن يحتويه الباركود.";
    if (format === "EAN13") {
      if (!/^\d+$/.test(text)) return "EAN-13 أرقام فقط — احذف أي حروف أو رموز.";
      if (text.length !== 12 && text.length !== 13)
        return "يحتاج EAN-13 إلى 12 رقمًا (يُضاف رقم التحقق نيابةً عنك) أو الأرقام الـ13 كاملة. لقد كتبت " + text.length + ".";
    }
    if (format === "UPC") {
      if (!/^\d+$/.test(text)) return "UPC-A أرقام فقط — احذف أي حروف أو رموز.";
      if (text.length !== 11 && text.length !== 12)
        return "يحتاج UPC-A إلى 11 رقمًا (يُضاف رقم التحقق نيابةً عنك) أو الأرقام الـ12 كاملة. لقد كتبت " + text.length + ".";
    }
    if (format === "ITF14") {
      if (!/^\d+$/.test(text)) return "ITF-14 أرقام فقط — احذف أي حروف أو رموز.";
      if (text.length !== 13 && text.length !== 14)
        return "يحتاج ITF-14 إلى 13 رقمًا (يُضاف رقم التحقق نيابةً عنك) أو الأرقام الـ14 كاملة. لقد كتبت " + text.length + ".";
    }
    if (format === "CODE39") {
      if (!/^[0-9A-Z\-. $/+%]+$/.test(text.toUpperCase()))
        return "لا يمكن أن يحتوي Code 39 على هذا الحرف. يقبل الحروف الكبيرة والأرقام و - . $ / + % والمسافات.";
    }
    if (format === "CODE128" && text.length > 80)
      return "هذا طويل جدًّا لباركود واحد — تواجه الماسحات صعوبة بعد نحو 80 حرفًا. اختصره إن استطعت.";
    return "";
  }

  function draw() {
    tpHideError("bc-err");
    if (typeof JsBarcode === "undefined") {
      tpShowError("bc-err", "تعذّر تحميل محرك الباركود. تحقق من اتصالك بالإنترنت وحدّث الصفحة.");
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
      tpShowError("bc-err", "لا يمكن ترميز هذا النص بصيغة " + format + " باركود. " + HINTS[format]);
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
      note = "القيمة المرمّزة: " + full + " — رقم التحقق الأخير (" + full.slice(-1) + ") حُسب وأُضيف نيابةً عنك.";
    else if (/^\d+$/.test(full) && full === text)
      note = "القيمة المرمّزة: " + full + " — تم التحقق من رقم التحقق.";
    if (!note) note = "القيمة المرمّزة: " + text + " (" + format + ").";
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
