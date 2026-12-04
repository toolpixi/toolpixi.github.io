/* ToolPixi — Barcode generator (JsBarcode, self-hosted) */
(function () {
  var panel = document.getElementById("bc-gen");
  if (!panel) return;
  var lastText = "", lastFormat = "";

  var HINTS = {
    "CODE128": "Code 128 में अक्षर, अंक और चिह्न आते हैं — लगभग 60 अक्षर तक।",
    "EAN13": "EAN-13 में सिर्फ़ अंक होते हैं: 12 अंक टाइप करें और चेक डिजिट आपके लिए जोड़ दिया जाएगा, या सभी 13 टाइप करें और वह सत्यापित हो जाएगा।",
    "UPC": "UPC-A में सिर्फ़ अंक होते हैं: 11 अंक टाइप करें और चेक डिजिट आपके लिए जोड़ दिया जाएगा, या सभी 12 टाइप करें और वह सत्यापित हो जाएगा।",
    "CODE39": "Code 39 में बड़े अक्षर, अंक और - . $ / + % चिह्न तथा स्पेस आते हैं।",
    "ITF14": "ITF-14 में सिर्फ़ अंक होते हैं: 13 अंक टाइप करें और चेक डिजिट आपके लिए जोड़ दिया जाएगा, या सभी 14 टाइप करें और वह सत्यापित हो जाएगा।"
  };

  function validate(text, format) {
    if (!text) return "पहले वह नंबर या टेक्स्ट टाइप करें जो आपके बारकोड में होना चाहिए।";
    if (format === "EAN13") {
      if (!/^\d+$/.test(text)) return "EAN-13 में सिर्फ़ अंक होते हैं — अक्षर या चिह्न हटा दें।";
      if (text.length !== 12 && text.length !== 13)
        return "EAN-13 के लिए 12 अंक चाहिए (चेक डिजिट आपके लिए जोड़ दिया जाता है) या पूरे 13 अंक। आपने टाइप किए " + text.length + ".";
    }
    if (format === "UPC") {
      if (!/^\d+$/.test(text)) return "UPC-A में सिर्फ़ अंक होते हैं — अक्षर या चिह्न हटा दें।";
      if (text.length !== 11 && text.length !== 12)
        return "UPC-A के लिए 11 अंक चाहिए (चेक डिजिट आपके लिए जोड़ दिया जाता है) या पूरे 12 अंक। आपने टाइप किए " + text.length + ".";
    }
    if (format === "ITF14") {
      if (!/^\d+$/.test(text)) return "ITF-14 में सिर्फ़ अंक होते हैं — अक्षर या चिह्न हटा दें।";
      if (text.length !== 13 && text.length !== 14)
        return "ITF-14 के लिए 13 अंक चाहिए (चेक डिजिट आपके लिए जोड़ दिया जाता है) या पूरे 14 अंक। आपने टाइप किए " + text.length + ".";
    }
    if (format === "CODE39") {
      if (!/^[0-9A-Z\-. $/+%]+$/.test(text.toUpperCase()))
        return "Code 39 में यह अक्षर नहीं आ सकता। इसमें बड़े अक्षर, अंक और - . $ / + % तथा स्पेस आते हैं।";
    }
    if (format === "CODE128" && text.length > 80)
      return "एक बारकोड के लिए यह बहुत लंबा है — लगभग 80 अक्षरों के बाद स्कैनर को दिक्कत होती है। हो सके तो छोटा करें।";
    return "";
  }

  function draw() {
    tpHideError("bc-err");
    if (typeof JsBarcode === "undefined") {
      tpShowError("bc-err", "बारकोड इंजन लोड नहीं हो सका। अपना इंटरनेट कनेक्शन जाँचें और पेज रिफ़्रेश करें।");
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
      tpShowError("bc-err", "इस टेक्स्ट को इस रूप में एन्कोड नहीं किया जा सकता: " + format + " बारकोड। " + HINTS[format]);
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
      note = "एन्कोड किया गया मान: " + full + " — अंतिम चेक डिजिट (" + full.slice(-1) + ") आपके लिए गणना करके जोड़ दिया गया।";
    else if (/^\d+$/.test(full) && full === text)
      note = "एन्कोड किया गया मान: " + full + " — चेक डिजिट सत्यापित हो गया।";
    if (!note) note = "एन्कोड किया गया मान: " + text + " (" + format + ").";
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
