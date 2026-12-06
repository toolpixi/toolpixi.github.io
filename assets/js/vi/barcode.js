/* ToolPixi — Barcode generator (JsBarcode, self-hosted) */
(function () {
  var panel = document.getElementById("bc-gen");
  if (!panel) return;
  var lastText = "", lastFormat = "";

  var HINTS = {
    "CODE128": "Code 128 chấp nhận chữ cái, chữ số và ký tự — tối đa khoảng 60 ký tự.",
    "EAN13": "EAN-13 chỉ dùng chữ số: nhập 12 chữ số và chữ số kiểm tra sẽ được thêm cho bạn, hoặc nhập đủ 13 chữ số để kiểm tra.",
    "UPC": "UPC-A chỉ dùng chữ số: nhập 11 chữ số và chữ số kiểm tra sẽ được thêm cho bạn, hoặc nhập đủ 12 chữ số để kiểm tra.",
    "CODE39": "Code 39 chỉ nhận chữ hoa, số và các ký tự - . $ / + % cùng dấu cách.",
    "ITF14": "ITF-14 chỉ nhận chữ số: nhập 13 chữ số và chữ số kiểm tra sẽ được thêm cho bạn, hoặc nhập đủ 14 chữ số để kiểm tra."
  };

  function validate(text, format) {
    if (!text) return "Hãy nhập số hoặc văn bản mà mã vạch của bạn sẽ chứa trước.";
    if (format === "EAN13") {
      if (!/^\d+$/.test(text)) return "EAN-13 chỉ dùng số — hãy xóa mọi chữ cái hoặc ký tự.";
      if (text.length !== 12 && text.length !== 13)
        return "EAN-13 cần 12 chữ số (chữ số kiểm tra sẽ được thêm cho bạn) hoặc đủ 13 chữ số. Bạn đã nhập " + text.length + ".";
    }
    if (format === "UPC") {
      if (!/^\d+$/.test(text)) return "UPC-A chỉ dùng số — hãy xóa mọi chữ cái hoặc ký tự.";
      if (text.length !== 11 && text.length !== 12)
        return "UPC-A cần 11 chữ số (chữ số kiểm tra sẽ được thêm cho bạn) hoặc đủ 12 chữ số. Bạn đã nhập " + text.length + ".";
    }
    if (format === "ITF14") {
      if (!/^\d+$/.test(text)) return "ITF-14 chỉ gồm số — hãy xóa mọi chữ cái hoặc ký tự.";
      if (text.length !== 13 && text.length !== 14)
        return "ITF-14 cần 13 chữ số (chữ số kiểm tra sẽ được thêm cho bạn) hoặc đủ 14 chữ số. Bạn đã nhập " + text.length + ".";
    }
    if (format === "CODE39") {
      if (!/^[0-9A-Z\-. $/+%]+$/.test(text.toUpperCase()))
        return "Code 39 không chứa được ký tự đó. Nó chỉ chấp nhận chữ hoa, chữ số và - . $ / + % cùng dấu cách.";
    }
    if (format === "CODE128" && text.length > 80)
      return "Như vậy là rất dài cho một mã vạch — máy quét gặp khó khăn khi quá khoảng 80 ký tự. Hãy rút ngắn nếu có thể.";
    return "";
  }

  function draw() {
    tpHideError("bc-err");
    if (typeof JsBarcode === "undefined") {
      tpShowError("bc-err", "Không tải được công cụ mã vạch. Kiểm tra kết nối internet và làm mới trang.");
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
      tpShowError("bc-err", "Văn bản đó không thể mã hóa thành " + format + " mã vạch. " + HINTS[format]);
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
      note = "Giá trị đã mã hóa: " + full + " — chữ số kiểm tra cuối cùng (" + full.slice(-1) + ") đã được tính và thêm cho bạn.";
    else if (/^\d+$/.test(full) && full === text)
      note = "Giá trị đã mã hóa: " + full + " — chữ số kiểm tra đã được xác minh.";
    if (!note) note = "Giá trị đã mã hóa: " + text + " (" + format + ").";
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
