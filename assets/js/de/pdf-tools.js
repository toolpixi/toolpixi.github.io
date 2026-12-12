/* ToolPixi — PDF tools built on pdf-lib (JPG to PDF, Merge PDF, Split PDF) */
// ==== PURE ====
/* Parse "1-3, 5, 8-10" into sorted unique 0-based page indexes. total = page count. */
function tpParseRanges(text, total) {
  var pages = {}, out = [];
  String(text).split(",").forEach(function (part) {
    var m = part.trim().match(/^(\d+)\s*(?:-\s*(\d+))?$/);
    if (!m) return;
    var a = parseInt(m[1], 10), b = m[2] ? parseInt(m[2], 10) : a;
    if (b < a) { var t = a; a = b; b = t; }
    for (var p = a; p <= b; p++) {
      if (p >= 1 && p <= total && !pages[p]) { pages[p] = 1; out.push(p - 1); }
    }
  });
  return out.sort(function (x, y) { return x - y; });
}
function tpLibsReady() { return typeof PDFLib !== "undefined"; }
function tpNoLib(id) {
  tpShowError(id, "Die PDF-Engine konnte nicht geladen werden. Prüfe deine Internetverbindung und lade die Seite neu.");
}

// ==== DOM: JPG to PDF ====
(function () {
  var panel = document.getElementById("jpg-to-pdf");
  if (!panel) return;
  var files = [];
  tpDropzone("jp-drop", "jp-file", {
    accept: "image/jpeg,image/png,image/webp", multiple: true,
    onFiles: function (f) {
      tpHideError("jp-err");
      files = files.concat(f);
      tpFileList("jp-list", files);
      document.getElementById("jp-go").disabled = files.length === 0;
    }
  });
  document.getElementById("jp-clear").addEventListener("click", function () {
    files = []; tpFileList("jp-list", []); document.getElementById("jp-go").disabled = true;
  });
  document.getElementById("jp-go").addEventListener("click", async function () {
    tpHideError("jp-err");
    if (!tpLibsReady()) { tpNoLib("jp-err"); return; }
    var btn = this; btn.disabled = true; btn.textContent = "PDF wird erstellt…";
    try {
      var pdf = await PDFLib.PDFDocument.create();
      var sizeMode = document.getElementById("jp-size").value; // fit | a4
      for (var i = 0; i < files.length; i++) {
        var buf = await files[i].arrayBuffer();
        var img;
        if (files[i].type === "image/png") img = await pdf.embedPng(buf);
        else if (files[i].type === "image/webp") {
          // pdf-lib cannot embed WebP: re-encode to JPEG through a canvas.
          var r = await tpLoadImageFromFile(files[i]);
          var cv = tpDrawScaled(r.img, 1, true);
          var jb = await tpCanvasToBlob(cv, "image/jpeg", 0.92);
          URL.revokeObjectURL(r.url);
          img = await pdf.embedJpg(await jb.arrayBuffer());
        } else img = await pdf.embedJpg(buf);
        var page;
        if (sizeMode === "a4") {
          page = pdf.addPage(PDFLib.PageSizes.A4);
          var margin = 36, maxW = page.getWidth() - margin * 2, maxH = page.getHeight() - margin * 2;
          var s = Math.min(maxW / img.width, maxH / img.height, 1);
          var w = img.width * s, h = img.height * s;
          page.drawImage(img, { x: (page.getWidth() - w) / 2, y: (page.getHeight() - h) / 2, width: w, height: h });
        } else {
          page = pdf.addPage([img.width * 0.75, img.height * 0.75]); // px -> pt at 96dpi
          page.drawImage(img, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
        }
      }
      var bytes = await pdf.save();
      tpDownload(new Blob([bytes], { type: "application/pdf" }), "images-to-pdf.pdf");
      var res = document.getElementById("jp-result");
      res.classList.add("show");
      res.querySelector(".note").textContent = "PDF erstellt mit " + files.length +
        " Seite(n), " + tpFormatBytes(bytes.length) + ". Es hat dein Gerät nie verlassen.";
    } catch (e) {
      tpShowError("jp-err", "PDF konnte nicht erstellt werden. Eines der Bilder ist möglicherweise beschädigt — entferne es und wandle erneut um.");
    } finally { btn.disabled = false; btn.textContent = "PDF erstellen"; }
  });
})();

// ==== DOM: Merge PDF ====
(function () {
  var panel = document.getElementById("merge-pdf");
  if (!panel) return;
  var files = [];
  tpDropzone("mp-drop", "mp-file", {
    accept: "application/pdf", multiple: true,
    onFiles: function (f) {
      tpHideError("mp-err");
      files = files.concat(f);
      tpFileList("mp-list", files, function (x, i) { return "· Datei " + (i + 1); });
      document.getElementById("mp-go").disabled = files.length < 2;
      document.getElementById("mp-note").textContent = files.length < 2
        ? "Füge mindestens zwei PDF-Dateien zum Zusammenfügen hinzu." : "Die Dateien werden in dieser Reihenfolge von oben nach unten zusammengefügt.";
    }
  });
  document.getElementById("mp-clear").addEventListener("click", function () {
    files = []; tpFileList("mp-list", []); document.getElementById("mp-go").disabled = true;
  });
  document.getElementById("mp-go").addEventListener("click", async function () {
    tpHideError("mp-err");
    if (!tpLibsReady()) { tpNoLib("mp-err"); return; }
    var btn = this; btn.disabled = true; btn.textContent = "Wird zusammengefügt…";
    try {
      var out = await PDFLib.PDFDocument.create();
      var total = 0;
      for (var i = 0; i < files.length; i++) {
        var src = await PDFLib.PDFDocument.load(await files[i].arrayBuffer());
        var pages = await out.copyPages(src, src.getPageIndices());
        pages.forEach(function (p) { out.addPage(p); });
        total += src.getPageCount();
      }
      var bytes = await out.save();
      tpDownload(new Blob([bytes], { type: "application/pdf" }), "merged.pdf");
      var res = document.getElementById("mp-result");
      res.classList.add("show");
      res.querySelector(".note").textContent = "Es wurden " + files.length + " Dateien zu einem " +
        total + "-seitigen PDF zusammengeführt (" + tpFormatBytes(bytes.length) + ").";
    } catch (e) {
      tpShowError("mp-err", "Eines dieser PDFs konnte nicht gelesen werden (möglicherweise passwortgeschützt oder beschädigt). Entferne es und versuche es erneut.");
    } finally { btn.disabled = false; btn.textContent = "PDFs zusammenfügen"; }
  });
})();

// ==== DOM: Split PDF ====
(function () {
  var panel = document.getElementById("split-pdf");
  if (!panel) return;
  var file = null, pageCount = 0;
  tpDropzone("sp-drop", "sp-file", {
    accept: "application/pdf", multiple: false,
    onFiles: async function (f) {
      tpHideError("sp-err");
      if (!tpLibsReady()) { tpNoLib("sp-err"); return; }
      file = f[0];
      tpFileList("sp-list", [file]);
      try {
        var doc = await PDFLib.PDFDocument.load(await file.arrayBuffer());
        pageCount = doc.getPageCount();
        document.getElementById("sp-info").textContent = "Dieses PDF hat " + pageCount + " Seite(n).";
        document.getElementById("sp-go").disabled = false;
        document.getElementById("sp-all").disabled = false;
      } catch (e) {
        tpShowError("sp-err", "Dieses PDF konnte nicht gelesen werden. Es ist möglicherweise passwortgeschützt oder beschädigt.");
      }
    }
  });
  async function loadSrc() { return PDFLib.PDFDocument.load(await file.arrayBuffer()); }
  document.getElementById("sp-go").addEventListener("click", async function () {
    tpHideError("sp-err");
    var btn = this; btn.disabled = true; btn.textContent = "Wird geteilt…";
    try {
      var src = await loadSrc();
      var groups = document.getElementById("sp-ranges").value.split(";").map(function (s) { return s.trim(); }).filter(Boolean);
      if (!groups.length) groups = [document.getElementById("sp-ranges").value];
      var made = 0;
      for (var g = 0; g < groups.length; g++) {
        var idx = tpParseRanges(groups[g], pageCount);
        if (!idx.length) continue;
        var out = await PDFLib.PDFDocument.create();
        var pages = await out.copyPages(src, idx);
        pages.forEach(function (p) { out.addPage(p); });
        var bytes = await out.save();
        tpDownload(new Blob([bytes], { type: "application/pdf" }),
          tpStripExt(file.name) + "-pages-" + groups[g].replace(/[^0-9-]/g, "") + ".pdf");
        made++;
        await new Promise(function (r) { setTimeout(r, 300); });
      }
      if (!made) throw new Error("Keine gültigen Seiten in diesem Bereich. Prüfe die Seitenzahlen und versuche es erneut.");
      var res = document.getElementById("sp-result");
      res.classList.add("show");
      res.querySelector(".note").textContent = made + " PDF-Datei(en) heruntergeladen. Die Seiten sind in derselben Reihenfolge und Qualität wie im Original.";
    } catch (e) {
      tpShowError("sp-err", e.message || "Teilen fehlgeschlagen.");
    } finally { btn.disabled = false; btn.textContent = "PDF teilen"; }
  });
  document.getElementById("sp-all").addEventListener("click", async function () {
    tpHideError("sp-err");
    var btn = this; btn.disabled = true; btn.textContent = "Wird geteilt…";
    try {
      var src = await loadSrc();
      for (var p = 0; p < pageCount; p++) {
        var out = await PDFLib.PDFDocument.create();
        var pages = await out.copyPages(src, [p]);
        out.addPage(pages[0]);
        var bytes = await out.save();
        tpDownload(new Blob([bytes], { type: "application/pdf" }),
          tpStripExt(file.name) + "-page-" + (p + 1) + ".pdf");
        await new Promise(function (r) { setTimeout(r, 300); });
      }
      var res = document.getElementById("sp-result");
      res.classList.add("show");
      res.querySelector(".note").textContent = pageCount + " einseitige PDFs heruntergeladen. Dein Browser fragt möglicherweise nach Erlaubnis für mehrere Downloads.";
    } catch (e) {
      tpShowError("sp-err", "Teilen fehlgeschlagen. Die Datei ist möglicherweise passwortgeschützt.");
    } finally { btn.disabled = false; btn.textContent = "In einzelne Seiten teilen"; }
  });
})();

// ==== PURE: rotation maths ====
/* New rotation for a page whose current rotation is `current` degrees,
   after turning it `turn` more degrees clockwise. Always 0/90/180/270. */
function tpNextRotation(current, turn) {
  var c = ((current % 360) + 360) % 360, t = ((turn % 360) + 360) % 360;
  return (c + t) % 360;
}

// ==== DOM: Rotate PDF (turn every page the same way) ====
(function () {
  var panel = document.getElementById("rotate-pdf");
  if (!panel) return;
  var file = null, angle = 90;
  panel.querySelectorAll("[data-angle]").forEach(function (b) {
    b.addEventListener("click", function () {
      panel.querySelectorAll("[data-angle]").forEach(function (x) { x.classList.remove("on"); });
      b.classList.add("on");
      angle = parseInt(b.getAttribute("data-angle"), 10);
    });
  });
  tpDropzone("rp-drop", "rp-file", {
    accept: "application/pdf", multiple: false,
    onFiles: function (f) {
      tpHideError("rp-err"); file = f[0]; tpFileList("rp-list", [file]);
      document.getElementById("rp-go").disabled = false;
    }
  });
  document.getElementById("rp-go").addEventListener("click", async function () {
    tpHideError("rp-err");
    if (!tpLibsReady()) { tpNoLib("rp-err"); return; }
    var btn = this; btn.disabled = true; btn.textContent = "Wird gedreht…";
    try {
      var src = await PDFLib.PDFDocument.load(await file.arrayBuffer());
      var out = await PDFLib.PDFDocument.create();
      var pages = await out.copyPages(src, src.getPageIndices());
      pages.forEach(function (p) {
        p.setRotation(PDFLib.degrees(tpNextRotation(p.getRotation().angle, angle)));
        out.addPage(p);
      });
      var bytes = await out.save();
      tpDownload(new Blob([bytes], { type: "application/pdf" }), tpStripExt(file.name) + "-rotated.pdf");
      var res = document.getElementById("rp-result");
      res.classList.add("show");
      res.querySelector(".note").textContent = pages.length + " Seite(n) gedreht " + angle +
        "° im Uhrzeigersinn · " + tpFormatBytes(bytes.length) + ". Die Drehung ist in der Datei gespeichert, sodass jeder Betrachter sie aufrecht zeigt.";
    } catch (e) {
      tpShowError("rp-err", "Dieses PDF konnte nicht geöffnet werden. Es ist möglicherweise passwortgeschützt oder beschädigt.");
    } finally { btn.disabled = false; btn.textContent = "PDF drehen & herunterladen"; }
  });
})();

(function () {
  var panel = document.getElementById("page-numbers");
  if (!panel) return;

  var file = null;
  var resultBytes = null;
  var goBtn = document.getElementById("pn-go");
  var resultEl = document.getElementById("pn-result");
  var doneNote = document.getElementById("pn-done-note");
  var downloadBtn = document.getElementById("pn-download");
  var MARGIN = 36;
  var FONT_SIZE = 11;

  tpDropzone("pn-drop", "pn-file", {
    accept: "application/pdf",
    multiple: false,
    onFiles: function (files) {
      file = files && files[0] ? files[0] : null;
      resultBytes = null;
      tpFileList("pn-list", file ? [file] : []);
      tpHideError("pn-err");
      resultEl.classList.remove("show");
      if (goBtn) goBtn.disabled = !file;
    }
  });

  function formatLabel(format, num, total) {
    if (format === "page-n") return "Seite " + num;
    if (format === "n-of-total") return num + " von " + total;
    if (format === "dash-n-dash") return "– " + num + " –";
    return String(num);
  }

  if (goBtn) goBtn.addEventListener("click", function () {
    if (!file) return;
    if (!tpLibsReady()) {
      tpNoLib("pn-err");
      return;
    }
    tpHideError("pn-err");
    resultEl.classList.remove("show");
    goBtn.disabled = true;
    goBtn.textContent = "Wird gesetzt…";

    var position = document.getElementById("pn-position").value;
    var format = document.getElementById("pn-format").value;
    var start = parseInt(document.getElementById("pn-start").value, 10);
    if (isNaN(start) || start < 1) start = 1;
    var skipFirst = document.getElementById("pn-skip-first").checked;

    file.arrayBuffer().then(function (buf) {
      return PDFLib.PDFDocument.load(buf, { ignoreEncryption: false });
    }).then(function (src) {
      var pageCount = src.getPageCount();
      var numbered = [];
      for (var i = 0; i < pageCount; i++) {
        if (skipFirst && i === 0) continue;
        numbered.push(i);
      }
      return PDFLib.PDFDocument.create().then(function (out) {
        return out.copyPages(src, src.getPageIndices()).then(function (copies) {
          var font = null;
          var x, y, label, textWidth;
          var grey = PDFLib.rgb(0.35, 0.35, 0.35);
          return out.embedFont(PDFLib.StandardFonts.Helvetica).then(function (f) {
            font = f;
            for (var k = 0; k < copies.length; k++) {
              out.addPage(copies[k]);
            }
            var total = pageCount;
            for (var j = 0; j < numbered.length; j++) {
              var idx = numbered[j];
              var page = out.getPage(idx);
              var num = start + j;
              label = formatLabel(format, num, total);
              textWidth = font.widthOfTextAtSize(label, FONT_SIZE);
              var w = page.getWidth();
              var h = page.getHeight();
              if (position === "bottom-center") { x = (w - textWidth) / 2; y = MARGIN; }
              else if (position === "bottom-right") { x = w - MARGIN - textWidth; y = MARGIN; }
              else if (position === "bottom-left") { x = MARGIN; y = MARGIN; }
              else if (position === "top-center") { x = (w - textWidth) / 2; y = h - MARGIN - FONT_SIZE; }
              else if (position === "top-right") { x = w - MARGIN - textWidth; y = h - MARGIN - FONT_SIZE; }
              else { x = MARGIN; y = h - MARGIN - FONT_SIZE; }
              page.drawText(label, { x: x, y: y, size: FONT_SIZE, font: font, color: grey });
            }
            return out.save().then(function (bytes) {
              return { bytes: bytes, stamped: numbered.length };
            });
          });
        });
      });
    }).then(function (res) {
      resultBytes = res.bytes;
      doneNote.textContent = "Fertig — Seitenzahlen auf " + res.stamped + " Seite" + (res.stamped === 1 ? "" : "s") + ".";
      resultEl.classList.add("show");
    }).catch(function (err) {
      tpShowError("pn-err", "Dieses PDF konnte nicht verarbeitet werden. Es ist möglicherweise beschädigt oder passwortgeschützt.");
    }).then(function () {
      goBtn.disabled = false;
      goBtn.textContent = "Seitenzahlen hinzufügen";
    });
  });

  if (downloadBtn) downloadBtn.addEventListener("click", function () {
    if (!resultBytes || !file) return;
    tpDownload(new Blob([resultBytes], { type: "application/pdf" }), tpStripExt(file.name) + "-numbered.pdf");
  });
})();

// ==== DOM: Add Watermark to PDF ====
(function () {
  var panel = document.getElementById("add-watermark-to-pdf");
  if (!panel) return;
  var file = null, resultBytes = null;
  var goBtn = document.getElementById("wm-go"), downloadBtn = document.getElementById("wm-download"),
      resultEl = document.getElementById("wm-result"), doneNote = document.getElementById("wm-done"),
      opIn = document.getElementById("wm-opacity"), opVal = document.getElementById("wm-opacity-val");
  opIn.addEventListener("input", function () { opVal.textContent = opIn.value + "%"; });
  tpDropzone("wm-drop", "wm-file", {
    accept: "application/pdf", multiple: false,
    onFiles: function (files) {
      tpHideError("wm-err");
      file = files[0];
      tpFileList("wm-list", [file]);
      resultEl.classList.remove("show");
      goBtn.disabled = false;
    }
  });
  function hexRgb(hex) {
    var n = parseInt(hex.replace("#", ""), 16);
    return PDFLib.rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
  }
  goBtn.addEventListener("click", function () {
    tpHideError("wm-err");
    resultEl.classList.remove("show");
    var text = document.getElementById("wm-text").value.replace(/^\s+|\s+$/g, "");
    if (!file) { tpShowError("wm-err", "Wähle zuerst ein PDF."); return; }
    if (!text) { tpShowError("wm-err", "Gib zuerst den Wasserzeichen-Text ein."); return; }
    if (typeof PDFLib === "undefined") {
      tpShowError("wm-err", "Die PDF-Engine konnte nicht geladen werden. Prüfe deine Verbindung und lade neu.");
      return;
    }
    var size = parseInt(document.getElementById("wm-size").value, 10);
    if (isNaN(size) || size < 12 || size > 200) size = 54;
    var angle = parseInt(document.getElementById("wm-angle").value, 10) || 0;
    var opacity = Math.min(80, Math.max(5, parseInt(opIn.value, 10) || 30)) / 100;
    var color = hexRgb(document.getElementById("wm-color").value || "#808080");
    goBtn.disabled = true;
    goBtn.textContent = "Wasserzeichen wird gesetzt…";
    file.arrayBuffer().then(function (buf) {
      return PDFLib.PDFDocument.load(buf, { ignoreEncryption: true });
    }).then(function (doc) {
      return doc.embedFont(PDFLib.StandardFonts.Helvetica).then(function (font) {
        var pages = doc.getPages();
        pages.forEach(function (page) {
          var W = page.getWidth(), H = page.getHeight();
          var s = size, tw = font.widthOfTextAtSize(text, s);
          // A diagonal watermark can be longer than the page is wide:
          // shrink it until it fits across the page.
          while (angle !== 0 && tw > Math.max(W, H) * 1.25 && s > 12) {
            s -= 6; tw = font.widthOfTextAtSize(text, s);
          }
          var x, y;
          if (angle === 0) { x = (W - tw) / 2; y = (H - s) / 2; }
          else {
            // Rotate about the text origin: offset so the text's midpoint
            // lands on the page centre (cos -45° = sin 45° ≈ 0.7071).
            x = W / 2 - 0.3536 * tw;
            y = H / 2 + 0.3536 * tw;
          }
          page.drawText(text, { x: x, y: y, size: s, font: font, color: color,
            opacity: opacity, rotate: PDFLib.degrees(angle) });
        });
        return doc.save();
      });
    }).then(function (bytes) {
      resultBytes = bytes;
      doneNote.textContent = "Mit Wasserzeichen — jede Seite trägt jetzt „" + text + "“ bei " +
        Math.round(opacity * 100) + "% Deckkraft. Download unten.";
      resultEl.classList.add("show");
    }).catch(function () {
      tpShowError("wm-err", "Dieses PDF konnte nicht verarbeitet werden. Es ist möglicherweise beschädigt oder passwortgeschützt.");
    }).then(function () {
      goBtn.disabled = false;
      goBtn.textContent = "Wasserzeichen hinzufügen";
    });
  });
  if (downloadBtn) downloadBtn.addEventListener("click", function () {
    if (!resultBytes || !file) return;
    tpDownload(new Blob([resultBytes], { type: "application/pdf" }), tpStripExt(file.name) + "-watermarked.pdf");
  });
})();
