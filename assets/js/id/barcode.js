/* ToolPixi — Barcode generator (JsBarcode, self-hosted) */
(function () {
  var panel = document.getElementById("bc-gen");
  if (!panel) return;
  var lastText = "", lastFormat = "";

  var HINTS = {
    "CODE128": "Code 128 menerima huruf, angka, dan simbol — hingga sekitar 60 karakter.",
    "EAN13": "EAN-13 hanya menerima angka: ketik 12 digit dan digit pemeriksaan akan ditambahkan untuk Anda, atau ketik semua 13 digit dan digit tersebut akan diverifikasi.",
    "UPC": "UPC-A hanya menerima angka: ketik 11 digit dan digit pemeriksaan akan ditambahkan untuk Anda, atau ketik semua 12 digit dan digit tersebut akan diverifikasi.",
    "CODE39": "Code 39 menerima huruf kapital, angka, dan simbol - . $ / + % serta spasi.",
    "ITF14": "ITF-14 hanya menerima angka: ketik 13 digit dan digit pemeriksaan akan ditambahkan untuk Anda, atau ketik semua 14 digit dan digit tersebut akan diverifikasi."
  };

  function validate(text, format) {
    if (!text) return "Ketik terlebih dahulu angka atau teks yang harus dimuat barcode Anda.";
    if (format === "EAN13") {
      if (!/^\d+$/.test(text)) return "EAN-13 hanya angka — hapus huruf atau simbol apa pun.";
      if (text.length !== 12 && text.length !== 13)
        return "EAN-13 membutuhkan 12 digit (digit pemeriksaan ditambahkan untuk Anda) atau 13 digit penuh. Anda mengetik " + text.length + ".";
    }
    if (format === "UPC") {
      if (!/^\d+$/.test(text)) return "UPC-A hanya angka — hapus huruf atau simbol apa pun.";
      if (text.length !== 11 && text.length !== 12)
        return "UPC-A membutuhkan 11 digit (digit pemeriksaan ditambahkan untuk Anda) atau 12 digit penuh. Anda mengetik " + text.length + ".";
    }
    if (format === "ITF14") {
      if (!/^\d+$/.test(text)) return "ITF-14 hanya angka — hapus huruf atau simbol apa pun.";
      if (text.length !== 13 && text.length !== 14)
        return "ITF-14 membutuhkan 13 digit (digit pemeriksaan ditambahkan untuk Anda) atau 14 digit penuh. Anda mengetik " + text.length + ".";
    }
    if (format === "CODE39") {
      if (!/^[0-9A-Z\-. $/+%]+$/.test(text.toUpperCase()))
        return "Code 39 tidak dapat memuat karakter tersebut. Code 39 menerima huruf kapital, angka, dan - . $ / + % serta spasi.";
    }
    if (format === "CODE128" && text.length > 80)
      return "Itu sangat panjang untuk satu barcode — pemindai kesulitan membaca lebih dari sekitar 80 karakter. Persingkat jika Anda bisa.";
    return "";
  }

  function draw() {
    tpHideError("bc-err");
    if (typeof JsBarcode === "undefined") {
      tpShowError("bc-err", "Mesin barcode tidak dapat dimuat. Periksa koneksi internet Anda dan muat ulang halaman.");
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
      tpShowError("bc-err", "Teks tersebut tidak dapat dikodekan sebagai " + format + " barcode. " + HINTS[format]);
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
      note = "Nilai yang dikodekan: " + full + " — digit pemeriksaan terakhir (" + full.slice(-1) + ") telah dihitung dan ditambahkan untuk Anda.";
    else if (/^\d+$/.test(full) && full === text)
      note = "Nilai yang dikodekan: " + full + " — digit pemeriksaan terverifikasi.";
    if (!note) note = "Nilai yang dikodekan: " + text + " (" + format + ").";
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
