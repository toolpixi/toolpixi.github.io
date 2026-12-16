/* ToolPixi — image tools: exact-KB compressor + format converter (canvas based) */
// ==== PURE ====
/* Decide the next (scale, quality) attempt for target-size compression. */
function tpKbPlan(history, targetBytes) {
  // history: array of {scale, quality, size}. Returns next attempt or null when converged.
  var best = null;
  for (var i = 0; i < history.length; i++) {
    var h = history[i];
    if (h.size <= targetBytes && (!best || h.size > best.size)) best = h;
  }
  return best;
}
function tpLoadImageFromFile(file) {
  return new Promise(function (resolve, reject) {
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () { resolve({ img: img, url: url }); };
    img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("Impossibile leggere quel file come immagine.")); };
    img.src = url;
  });
}
function tpCanvasToBlob(canvas, type, quality) {
  return new Promise(function (resolve) { canvas.toBlob(resolve, type, quality); });
}
/* Render image to a canvas at given scale; JPEG gets a white background (no alpha). */
function tpDrawScaled(img, scale, asJpeg) {
  var w = Math.max(1, Math.round(img.naturalWidth * scale));
  var h = Math.max(1, Math.round(img.naturalHeight * scale));
  var c = document.createElement("canvas"); c.width = w; c.height = h;
  var ctx = c.getContext("2d");
  if (asJpeg) { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h); }
  ctx.drawImage(img, 0, 0, w, h);
  return c;
}
/* Core compressor: binary-search JPEG quality at full size; if even the lowest sensible
   quality is too big, shrink dimensions and search again. Returns {blob, meta, history}
   with the best blob at/under target, or the smallest readable result if none fits. */
async function tpCompressToKB(img, targetBytes, onProgress) {
  var history = [], bestBlob = null, bestMeta = null, scale = 1, encodes = 0;
  for (var round = 0; round < 6; round++) {
    var lo = 0.04, hi = 0.95, localBest = null, localMeta = null;
    for (var step = 0; step < 7; step++) {
      var q = (lo + hi) / 2;
      var canvas = tpDrawScaled(img, scale, true);
      var blob = await tpCanvasToBlob(canvas, "image/jpeg", q);
      encodes++;
      if (onProgress) onProgress(encodes);
      if (!blob) continue;
      history.push({ scale: scale, quality: q, size: blob.size });
      if (blob.size <= targetBytes) { localBest = blob; localMeta = history[history.length - 1]; lo = q; }
      else { hi = q; }
      if (blob.size <= targetBytes && blob.size > targetBytes * 0.92) break;
    }
    if (localBest) { bestBlob = localBest; bestMeta = localMeta; break; }
    var smallest = null;
    history.forEach(function (h) { if (!smallest || h.size < smallest.size) smallest = h; });
    if (!smallest || scale <= 0.09) break;
    var next = scale * Math.sqrt(targetBytes / Math.max(smallest.size, 1)) * 0.92;
    if (!(next < scale)) break;
    scale = next;
  }
  if (!bestBlob) {
    var minH = null;
    history.forEach(function (h) { if (!minH || h.size < minH.size) minH = h; });
    if (minH) {
      var c2 = tpDrawScaled(img, minH.scale, true);
      bestBlob = await tpCanvasToBlob(c2, "image/jpeg", minH.quality);
      bestMeta = minH;
    }
  }
  return bestBlob ? { blob: bestBlob, meta: bestMeta, history: history } : null;
}

// ==== DOM: Image Compressor to exact KB ====
(function () {
  var panel = document.getElementById("kb-compressor");
  if (!panel) return;
  var file = null, loaded = null, targetKB = 50;
  var outBlob = null, outName = null;

  var chips = panel.querySelectorAll("[data-kb]");
  // 2026-11-18: the default target follows the chip marked "on" in the page
  // HTML, so a preset page (50KB / 100KB) compresses to its own size with no
  // click. Falls back to 50 when no chip is marked (generic compressor).
  var _onChip = panel.querySelector(".chip.on");
  if (_onChip) { var _v = parseInt(_onChip.getAttribute("data-kb"), 10); if (_v > 0) targetKB = _v; }
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      chips.forEach(function (c) { c.classList.remove("on"); });
      chip.classList.add("on");
      var v = chip.getAttribute("data-kb");
      var custom = document.getElementById("kb-custom");
      if (v === "custom") { custom.style.display = "block"; custom.focus(); }
      else { custom.style.display = "none"; targetKB = parseInt(v, 10); }
    });
  });
  document.getElementById("kb-custom").addEventListener("input", function (e) {
    var v = parseInt(e.target.value, 10);
    if (v > 0) targetKB = v;
  });

  tpDropzone("kb-drop", "kb-file", {
    accept: "image/*", multiple: false,
    onFiles: function (files) {
      tpHideError("kb-err");
      file = files[0];
      tpFileList("kb-list", [file]);
      document.getElementById("kb-go").disabled = false;
      tpLoadImageFromFile(file).then(function (r) {
        if (loaded) URL.revokeObjectURL(loaded.url);
        loaded = r;
      }).catch(function (err) { tpShowError("kb-err", err.message); });
    }
  });

  document.getElementById("kb-go").addEventListener("click", async function () {
    tpHideError("kb-err");
    if (!file || !loaded) { tpShowError("kb-err", "Scegli prima un'immagine."); return; }
    var btn = this; btn.disabled = true; btn.textContent = "Compressione…";
    var bar = document.getElementById("kb-progress"); bar.style.display = "block"; bar.value = 10;
    try {
      var target = targetKB * 1024;
      var res = document.getElementById("kb-result");
      // D-1 guard (2026-11-23 audit): never "compress" a file into a bigger
      // one. If the original already fits the target — or even the best
      // re-encode cannot beat it — hand the original back unchanged and say
      // so plainly, instead of claiming a saving that never happened.
      function showOriginal(note) {
        outBlob = file; outName = file.name;
        bar.value = 100;
        res.classList.add("show");
        document.getElementById("kb-orig-size").textContent = tpFormatBytes(file.size);
        document.getElementById("kb-new-size").textContent = tpFormatBytes(file.size) + " (il tuo originale, invariato)";
        document.getElementById("kb-saved").textContent = "Nessuna compressione necessaria";
        document.getElementById("kb-preview").src = URL.createObjectURL(file);
        document.getElementById("kb-note").textContent = note;
      }
      if (file.size <= target) {
        showOriginal("La tua immagine è già più piccola di " + targetKB + " KB (" + tpFormatBytes(file.size) +
          "), quindi non c'è nulla da comprimere — ricodificarla renderebbe solo il file più grande. " +
          "Il download qui sotto ti dà il tuo file originale, invariato.");
        return;
      }
      var packed = await tpCompressToKB(loaded.img, target, function (n) {
        bar.value = Math.min(95, 10 + n * 6);
      });
      if (!packed) throw new Error("Compressione non riuscita per questa immagine. Prova un obiettivo più piccolo o una foto diversa.");
      var bestBlob = packed.blob;
      if (bestBlob.size >= file.size) {
        showOriginal("Non siamo riusciti a rendere questa immagine più piccola senza rovinarla — anche la ricompressione più spinta " +
          "è risultata più grande del tuo originale. Il download qui sotto ti dà il tuo file originale, invariato.");
        return;
      }
      outBlob = bestBlob; outName = tpStripExt(file.name) + "-compressed.jpg";
      bar.value = 100;
      res.classList.add("show");
      document.getElementById("kb-orig-size").textContent = tpFormatBytes(file.size);
      document.getElementById("kb-new-size").textContent = tpFormatBytes(bestBlob.size);
      document.getElementById("kb-saved").textContent =
        Math.round((1 - bestBlob.size / file.size) * 100) + "% più piccola";
      var prev = document.getElementById("kb-preview");
      prev.src = URL.createObjectURL(bestBlob);
      document.getElementById("kb-note").textContent = bestBlob.size <= target
        ? "Fatto — la tua immagine è pari o inferiore a " + targetKB + " KB, pronta per i moduli di caricamento."
        : "Questo è il risultato pulito più piccolo che siamo riusciti a raggiungere; le foto molto dettagliate hanno un limite di qualità. Prova un obiettivo leggermente più grande se il modulo lo consente.";
    } catch (err) {
      tpShowError("kb-err", err.message || "Qualcosa è andato storto durante la compressione.");
    } finally {
      btn.disabled = false; btn.textContent = "Comprimi immagine";
      setTimeout(function () { bar.style.display = "none"; }, 600);
    }
  });

  document.getElementById("kb-download").addEventListener("click", function () {
    if (outBlob) tpDownload(outBlob, outName || (tpStripExt(file.name) + "-compressed.jpg"));
  });
})();

// ==== DOM: generic image format converter (page sets data-to / data-ext / data-mime) ====
(function () {
  var panel = document.getElementById("img-convert");
  if (!panel) return;
  var toMime = panel.getAttribute("data-mime"), toExt = panel.getAttribute("data-ext");
  var qualityWrap = document.getElementById("ic-quality-wrap");
  if (toMime !== "image/jpeg" && toMime !== "image/webp" && qualityWrap) qualityWrap.style.display = "none";

  tpDropzone("ic-drop", "ic-file", {
    accept: "image/*", multiple: true,
    onFiles: async function (files) {
      tpHideError("ic-err");
      tpFileList("ic-list", files);
      var btn = document.getElementById("ic-go");
      btn.disabled = false;
      btn.onclick = async function () {
        btn.disabled = true; btn.textContent = "Conversione…";
        var q = parseFloat((document.getElementById("ic-quality") || {}).value || "0.92");
        var done = 0, failedEncode = false;
        for (var i = 0; i < files.length; i++) {
          try {
            var r = await tpLoadImageFromFile(files[i]);
            var canvas = tpDrawScaled(r.img, 1, toMime === "image/jpeg");
            var blob = await tpCanvasToBlob(canvas, toMime, q);
            URL.revokeObjectURL(r.url);
            // toBlob silently falls back to PNG for a mime the browser cannot
            // encode (e.g. image/avif in Chrome/Firefox/Safari) — a blob of
            // the wrong type must never be downloaded under the target name.
            if (blob && blob.type === toMime) { tpDownload(blob, tpStripExt(files[i].name) + "." + toExt); done++; }
            else if (blob) failedEncode = true;
          } catch (e) { /* skip unreadable file, reported below */ }
          await new Promise(function (res) { setTimeout(res, 250); });
        }
        btn.disabled = false; btn.textContent = "Converti e scarica";
        var res2 = document.getElementById("ic-result");
        res2.classList.add("show");
        res2.querySelector(".note").textContent = done === files.length
          ? "Tutte le " + done + " immagine/i convertita/e e scaricata/e."
          : failedEncode
            ? "Questo browser non può salvare immagini come " + toExt.toUpperCase() + " — prova un browser più recente. " + done + " di " + files.length + " convertita/e."
            : done + " di " + files.length + " immagini convertite — le altre non sono leggibili come immagini.";
      };
    }
  });
})();

// ==== PURE: image resizer maths ====
/* Target dims for a resize. If lock, the missing side follows the aspect ratio;
   a side of 0/null means "derive it". Both sides 0 -> original size. */
function tpResizeDims(origW, origH, wantW, wantH, lock) {
  wantW = wantW > 0 ? Math.round(wantW) : 0;
  wantH = wantH > 0 ? Math.round(wantH) : 0;
  if (!wantW && !wantH) return { w: origW, h: origH };
  if (lock) {
    if (wantW && !wantH) return { w: wantW, h: Math.max(1, Math.round(origH * wantW / origW)) };
    if (wantH && !wantW) return { w: Math.max(1, Math.round(origW * wantH / origH)), h: wantH };
    // Both given with lock on: fit inside the box, keep ratio.
    var s = Math.min(wantW / origW, wantH / origH);
    return { w: Math.max(1, Math.round(origW * s)), h: Math.max(1, Math.round(origH * s)) };
  }
  return { w: wantW || origW, h: wantH || origH };
}
function tpScaledDims(origW, origH, pct) {
  var s = pct / 100;
  return { w: Math.max(1, Math.round(origW * s)), h: Math.max(1, Math.round(origH * s)) };
}

// ==== DOM: Image Resizer (exact pixels or percentage) ====
(function () {
  var panel = document.getElementById("image-resizer");
  if (!panel) return;
  var file = null, loaded = null, outBlob = null, outName = "";
  var wIn = document.getElementById("rs-w"), hIn = document.getElementById("rs-h"),
      pctIn = document.getElementById("rs-pct"), lockIn = document.getElementById("rs-lock");

  function syncFromW() {
    if (!loaded || !lockIn.checked) return;
    var w = parseFloat(wIn.value);
    if (w > 0) hIn.value = Math.max(1, Math.round(loaded.img.naturalHeight * w / loaded.img.naturalWidth));
  }
  function syncFromH() {
    if (!loaded || !lockIn.checked) return;
    var h = parseFloat(hIn.value);
    if (h > 0) wIn.value = Math.max(1, Math.round(loaded.img.naturalWidth * h / loaded.img.naturalHeight));
  }
  wIn.addEventListener("input", function () { pctIn.value = ""; syncFromW(); });
  hIn.addEventListener("input", function () { pctIn.value = ""; syncFromH(); });
  pctIn.addEventListener("input", function () {
    if (!loaded) return;
    var p = parseFloat(pctIn.value);
    if (p > 0) {
      var d = tpScaledDims(loaded.img.naturalWidth, loaded.img.naturalHeight, p);
      wIn.value = d.w; hIn.value = d.h;
    }
  });

  tpDropzone("rs-drop", "rs-file", {
    accept: "image/*", multiple: false,
    onFiles: function (files) {
      tpHideError("rs-err");
      file = files[0];
      tpFileList("rs-list", [file]);
      document.getElementById("rs-go").disabled = false;
      tpLoadImageFromFile(file).then(function (r) {
        if (loaded) URL.revokeObjectURL(loaded.url);
        loaded = r;
        document.getElementById("rs-orig").textContent =
          "Originale: " + r.img.naturalWidth + " × " + r.img.naturalHeight + " px · " + tpFormatBytes(file.size);
        if (!wIn.value) { wIn.value = r.img.naturalWidth; hIn.value = r.img.naturalHeight; pctIn.value = 100; }
      }).catch(function (err) { tpShowError("rs-err", err.message); });
    }
  });

  document.getElementById("rs-go").addEventListener("click", async function () {
    tpHideError("rs-err");
    if (!file || !loaded) { tpShowError("rs-err", "Scegli prima un'immagine."); return; }
    var btn = this; btn.disabled = true; btn.textContent = "Ridimensionamento…";
    try {
      var ow = loaded.img.naturalWidth, oh = loaded.img.naturalHeight;
      var p = parseFloat(pctIn.value);
      var dims = (p > 0 && !wIn.value && !hIn.value)
        ? tpScaledDims(ow, oh, p)
        : tpResizeDims(ow, oh, parseFloat(wIn.value) || 0, parseFloat(hIn.value) || 0, lockIn.checked);
      var canvas = document.createElement("canvas");
      canvas.width = dims.w; canvas.height = dims.h;
      var ctx = canvas.getContext("2d");
      var fmt = document.getElementById("rs-fmt").value;
      var mime = fmt || (["image/jpeg", "image/png", "image/webp"].indexOf(file.type) >= 0 ? file.type : "image/png");
      if (mime === "image/jpeg") { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, dims.w, dims.h); }
      ctx.drawImage(loaded.img, 0, 0, dims.w, dims.h);
      var ext = mime === "image/jpeg" ? "jpg" : mime === "image/webp" ? "webp" : "png";
      var blob = await tpCanvasToBlob(canvas, mime, 0.92);
      if (!blob) throw new Error("Ridimensionamento non riuscito per questa immagine. Prova una foto diversa.");
      outBlob = blob;
      outName = tpStripExt(file.name) + "-" + dims.w + "x" + dims.h + "." + ext;
      var res = document.getElementById("rs-result");
      res.classList.add("show");
      document.getElementById("rs-new").textContent =
        "Nuova dimensione: " + dims.w + " × " + dims.h + " px · " + tpFormatBytes(blob.size) + " (" + ext.toUpperCase() + ")";
      var prev = document.getElementById("rs-preview");
      prev.src = URL.createObjectURL(blob);
    } catch (err) {
      tpShowError("rs-err", err.message || "Qualcosa è andato storto durante il ridimensionamento.");
    } finally {
      btn.disabled = false; btn.textContent = "Ridimensiona immagine";
    }
  });

  document.getElementById("rs-download").addEventListener("click", function () {
    if (outBlob) tpDownload(outBlob, outName);
  });
})();

/* ToolPixi — SVG to PNG (vector -> flat raster, canvas, local-only) */
// ==== PURE ====
function tpSvgIntrinsicSize(svgText) {
  var doc;
  try { doc = new DOMParser().parseFromString(svgText, "image/svg+xml"); }
  catch (e) { return null; }
  var svg = doc && doc.querySelector("svg");
  if (!svg) return null;
  function num(v) { var n = parseFloat(v); return isFinite(n) && n > 0 ? n : 0; }
  var w = num(svg.getAttribute("width")), h = num(svg.getAttribute("height"));
  if (w && h) return { w: w, h: h };
  var vb = (svg.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(parseFloat);
  if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) return { w: vb[2], h: vb[3] };
  return null;
}
function tpSvgWithSize(svgText, w, h) {
  var doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
  var svg = doc && doc.querySelector("svg");
  if (!svg) return null;
  svg.setAttribute("width", w);
  svg.setAttribute("height", h);
  return new XMLSerializer().serializeToString(doc);
}

// ==== DOM ====
(function () {
  var panel = document.getElementById("svg-to-png");
  if (!panel) return;
  var file = null, svgText = null, intrinsic = null, outBlob = null, outName = "";
  var wIn = document.getElementById("sv-w"), hIn = document.getElementById("sv-h");
  tpDropzone("sv-drop", "sv-file", {
    accept: ".svg,image/svg+xml",
    onFiles: function (files) {
      var f = files[0];
      if (!f) return;
      tpHideError("sv-err");
      var rd = new FileReader();
      rd.onload = function () {
        svgText = String(rd.result);
        intrinsic = tpSvgIntrinsicSize(svgText);
        file = f;
        tpFileList("sv-list", [f]);
        document.getElementById("sv-note").textContent = intrinsic
          ? "Questo SVG è " + intrinsic.w + " × " + intrinsic.h + " unità. Cambia la dimensione in pixel qui sotto se vuoi un PNG più grande o più piccolo."
          : "Questo SVG non ha informazioni sulla dimensione, quindi lo renderizzeremo alla dimensione che scrivi qui sotto.";
        if (intrinsic && !wIn.value) { wIn.value = Math.round(intrinsic.w); hIn.value = Math.round(intrinsic.h); }
        document.getElementById("sv-go").disabled = false;
      };
      rd.onerror = function () { tpShowError("sv-err", "Impossibile leggere quel file. Prova un SVG diverso."); };
      rd.readAsText(f);
    }
  });
  document.getElementById("sv-go").addEventListener("click", function () {
    tpHideError("sv-err");
    if (!file || !svgText) { tpShowError("sv-err", "Scegli prima un file SVG."); return; }
    var w = parseInt(wIn.value, 10), h = parseInt(hIn.value, 10);
    if (!w || !h || w < 1 || h < 1 || w > 8000 || h > 8000) {
      tpShowError("sv-err", "Scrivi larghezza e altezza in pixel (1–8000 ciascuna)."); return;
    }
    var btn = this; btn.disabled = true; btn.textContent = "Rendering…";
    try {
      var sized = tpSvgWithSize(svgText, w, h);
      if (!sized) throw new Error("Quel file non sembra un SVG valido.");
      var blob = new Blob([sized], { type: "image/svg+xml;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function () {
        try {
          var canvas = document.createElement("canvas");
          canvas.width = w; canvas.height = h;
          var ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(url);
          if (canvas.toBlob) {
            canvas.toBlob(function (b) {
              btn.disabled = false; btn.textContent = "Converti in PNG";
              if (!b) { tpShowError("sv-err", "Rendering non riuscito per questo SVG. Prova un file diverso."); return; }
              outBlob = b;
              outName = tpStripExt(file.name) + "-" + w + "x" + h + ".png";
              document.getElementById("sv-result").classList.add("show");
              document.getElementById("sv-new").textContent =
                "PNG pronto: " + w + " × " + h + " px · " + tpFormatBytes(b.size);
              var prev = document.getElementById("sv-preview");
              prev.src = URL.createObjectURL(b);
            }, "image/png");
          } else {
            btn.disabled = false; btn.textContent = "Converti in PNG";
            tpShowError("sv-err", "Questo browser non può esportare immagini PNG. Prova un browser moderno.");
          }
        } catch (err) {
          btn.disabled = false; btn.textContent = "Converti in PNG";
          tpShowError("sv-err", err.message || "Qualcosa è andato storto durante il rendering.");
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        btn.disabled = false; btn.textContent = "Converti in PNG";
        tpShowError("sv-err", "Impossibile disegnare l'SVG — potrebbe usare funzioni che questo browser non può renderizzare (o fare riferimento a file esterni).");
      };
      img.src = url;
    } catch (err) {
      btn.disabled = false; btn.textContent = "Converti in PNG";
      tpShowError("sv-err", err.message || "Qualcosa è andato storto durante il rendering.");
    }
  });
  document.getElementById("sv-download").addEventListener("click", function () {
    if (outBlob) tpDownload(outBlob, outName);
  });
})();

// ==== PURE: build a real multi-size .ico from frames ====
// frames: [{ size: <int>, data: <ImageData RGBA> }] for BMP-style entries, or
//         [{ size: <int>, png: <Uint8Array> }] for PNG-compressed entries
// (the modern form for 64px and up — a 256px BMP entry would be ~256 KB of
// raw pixels; PNG keeps the whole icon small and every current Windows /
// browser build reads PNG entries). Writes ICONDIR + ICONDIRENTRY table +
// per-image data (BMP: BITMAPINFOHEADER + bottom-up BGRA XOR mask + zeroed
// AND mask). Returns Blob with type "image/x-icon".
function tpBuildIco(frames) {
  var n = frames.length, i, j;
  // Bytes for each image: PNG bytes verbatim, or 40-byte header + XOR mask
  // + AND mask (rows padded to 4 bytes).
  var sizes = [], imgSize, total = 6 + 16 * n; // header + directory
  for (i = 0; i < n; i++) {
    var s = frames[i].size;
    if (frames[i].png) {
      imgSize = frames[i].png.length;
    } else {
      var andRow = Math.ceil(s / 32) * 4;         // AND-mask row bytes, 32-bit aligned
      imgSize = 40 + 4 * s * s + andRow * s;
    }
    sizes.push(imgSize);
    total += imgSize;
  }
  var buf = new ArrayBuffer(total);
  var dv = new DataView(buf);
  // --- ICONDIR (6 bytes) ---
  dv.setUint16(0, 0, true);   // reserved
  dv.setUint16(2, 1, true);   // type: icon
  dv.setUint16(4, n, true);   // count
  // --- ICONDIRENTRY table (16 bytes each) ---
  var imgOffset = 6 + 16 * n;
  for (i = 0; i < n; i++) {
    var e = 6 + 16 * i, w = frames[i].size;
    dv.setUint8(e + 0, w);        // width
    dv.setUint8(e + 1, w);        // height
    dv.setUint8(e + 2, 0);        // color count
    dv.setUint8(e + 3, 0);        // reserved
    dv.setUint16(e + 4, 1, true); // planes
    dv.setUint16(e + 6, 32, true);// bit count
    dv.setUint32(e + 8, sizes[i], true);   // bytes in resource
    dv.setUint32(e + 12, imgOffset, true); // image offset
    imgOffset += sizes[i];
  }
  // --- Image data ---
  var off = 6 + 16 * n;
  for (i = 0; i < n; i++) {
    if (frames[i].png) {
      // PNG-compressed entry: the PNG bytes ARE the image resource.
      new Uint8Array(buf, off, frames[i].png.length).set(frames[i].png);
      off += frames[i].png.length;
      continue;
    }
    var size = frames[i].size, px = frames[i].data.data; // RGBA, top-down
    // BITMAPINFOHEADER (40 bytes)
    dv.setUint32(off + 0, 40, true);        // biSize
    dv.setInt32(off + 4, size, true);       // biWidth
    dv.setInt32(off + 8, size * 2, true);   // biHeight (XOR + AND)
    dv.setUint16(off + 12, 1, true);        // biPlanes
    dv.setUint16(off + 14, 32, true);       // biBitCount
    dv.setUint32(off + 16, 0, true);        // biCompression = BI_RGB
    dv.setUint32(off + 20, 0, true);        // biSizeImage (0 OK for BI_RGB)
    dv.setUint32(off + 24, 0, true);        // biXPelsPerMeter
    dv.setUint32(off + 28, 0, true);        // biYPelsPerMeter
    dv.setUint32(off + 32, 0, true);        // biClrUsed
    dv.setUint32(off + 36, 0, true);        // biClrImportant
    off += 40;
    // XOR mask: BGRA pixels, rows bottom-up.
    for (var row = 0; row < size; row++) {
      var srcRow = (size - 1 - row) * size * 4; // image data is top-down
      for (var col = 0; col < size; col++) {
        var si = srcRow + col * 4;
        dv.setUint8(off++, px[si + 2]); // B
        dv.setUint8(off++, px[si + 1]); // G
        dv.setUint8(off++, px[si]);     // R
        dv.setUint8(off++, px[si + 3]); // A
      }
    }
    // AND mask: all zeros (opaque), rows padded to a 4-byte boundary.
    var andRowBytes = Math.ceil(size / 32) * 4;
    for (j = 0; j < andRowBytes * size; j++) dv.setUint8(off++, 0);
  }
  return new Blob([buf], { type: "image/x-icon" });
}

// The full modern icon set: BMP entries up to 48px (max compatibility),
// PNG-compressed entries from 64px up (sharp on high-DPI screens, small file).
var TP_ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];
// Draws the centre-cropped square of img at each requested size and returns
// tpBuildIco frames. Async because PNG entries come from canvas blobs.
async function tpIcoFrames(img, sx, sy, side, sizes) {
  var frames = [];
  for (var i = 0; i < sizes.length; i++) {
    var size = sizes[i];
    var c = document.createElement("canvas");
    c.width = size; c.height = size;
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
    if (size >= 64) {
      var blob = await tpCanvasToBlob(c, "image/png");
      frames.push({ size: size, png: new Uint8Array(await blob.arrayBuffer()) });
    } else {
      frames.push({ size: size, data: ctx.getImageData(0, 0, size, size) });
    }
  }
  return frames;
}

// ==== DOM: Favicon Generator ====
(function () {
  var panel = document.getElementById("favicon-gen");
  if (!panel) return;
  var file = null, loaded = null, icoBlob = null;
  var FV_SIZES = TP_ICO_SIZES;
  var preview = document.getElementById("fv-preview");
  var info = document.getElementById("fv-info");
  var goBtn = document.getElementById("fv-go");

  function resetResult() {
    icoBlob = null;
    document.getElementById("fv-result").classList.remove("show");
  }

  tpDropzone("fv-drop", "fv-file", {
    accept: "image/png,image/jpeg,image/webp", multiple: false,
    onFiles: function (files) {
      tpHideError("fv-err");
      resetResult();
      file = files[0];
      tpFileList("fv-list", [file]);
      tpLoadImageFromFile(file).then(function (r) {
        if (loaded) URL.revokeObjectURL(loaded.url);
        loaded = r;
        if (preview.src && preview.src.indexOf("blob:") === 0) URL.revokeObjectURL(preview.src);
        preview.src = URL.createObjectURL(file);
        info.textContent = "Originale: " + file.name + " — " +
          r.img.naturalWidth + "×" + r.img.naturalHeight + ", " + tpFormatBytes(file.size);
        goBtn.disabled = false;
      }).catch(function (err) {
        goBtn.disabled = true;
        tpShowError("fv-err", err.message || "Impossibile leggere quel file come immagine.");
      });
    }
  });

  goBtn.addEventListener("click", async function () {
    tpHideError("fv-err");
    resetResult();
    if (!file || !loaded) { tpShowError("fv-err", "Scegli prima un'immagine."); return; }
    var btn = this; btn.disabled = true; btn.textContent = "Generazione…";
    try {
      // Center-crop the source to a square, then scale it down per size.
      var img = loaded.img;
      var side = Math.min(img.naturalWidth, img.naturalHeight);
      var sx = Math.round((img.naturalWidth - side) / 2);
      var sy = Math.round((img.naturalHeight - side) / 2);
      var frames = await tpIcoFrames(img, sx, sy, side, FV_SIZES);
      icoBlob = tpBuildIco(frames);
      document.getElementById("fv-result").classList.add("show");
    } catch (err) {
      tpShowError("fv-err", err.message || "Qualcosa è andato storto durante la creazione del file .ico.");
    } finally {
      btn.disabled = false; btn.textContent = "Genera favicon.ico";
    }
  });

  document.getElementById("fv-download").addEventListener("click", function () {
    if (icoBlob) tpDownload(icoBlob, "favicon.ico");
  });
})();

// ==== DOM: SVG to JPG (flat raster with a white background) ====
(function () {
  var panel = document.getElementById("svg-to-jpg");
  if (!panel) return;
  var file = null, svgText = null, outBlob = null, outName = "";
  var wIn = document.getElementById("sj-w"), hIn = document.getElementById("sj-h");
  tpDropzone("sj-drop", "sj-file", {
    accept: ".svg,image/svg+xml",
    onFiles: function (files) {
      var f = files[0];
      if (!f) return;
      tpHideError("sj-err");
      document.getElementById("sj-result").classList.remove("show");
      var rd = new FileReader();
      rd.onload = function () {
        svgText = String(rd.result);
        var intrinsic = tpSvgIntrinsicSize(svgText);
        file = f;
        tpFileList("sj-list", [f]);
        document.getElementById("sj-note").textContent = intrinsic
          ? "Questo SVG è " + intrinsic.w + " × " + intrinsic.h + " unità. Cambia la dimensione in pixel qui sotto se vuoi un JPG più grande o più piccolo."
          : "Questo SVG non ha informazioni sulla dimensione, quindi lo renderizzeremo alla dimensione che scrivi qui sotto.";
        if (intrinsic && !wIn.value) { wIn.value = Math.round(intrinsic.w); hIn.value = Math.round(intrinsic.h); }
        document.getElementById("sj-go").disabled = false;
      };
      rd.onerror = function () { tpShowError("sj-err", "Impossibile leggere quel file. Prova un SVG diverso."); };
      rd.readAsText(f);
    }
  });
  document.getElementById("sj-go").addEventListener("click", function () {
    tpHideError("sj-err");
    if (!file || !svgText) { tpShowError("sj-err", "Scegli prima un file SVG."); return; }
    var w = parseInt(wIn.value, 10), h = parseInt(hIn.value, 10);
    if (!w || !h || w < 1 || h < 1 || w > 8000 || h > 8000) {
      tpShowError("sj-err", "Scrivi larghezza e altezza in pixel (1–8000 ciascuna)."); return;
    }
    var btn = this; btn.disabled = true; btn.textContent = "Rendering…";
    try {
      var sized = tpSvgWithSize(svgText, w, h);
      if (!sized) throw new Error("Quel file non sembra un SVG valido.");
      var blob = new Blob([sized], { type: "image/svg+xml;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function () {
        try {
          var canvas = document.createElement("canvas");
          canvas.width = w; canvas.height = h;
          var ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h); // JPG has no transparency
          ctx.drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(url);
          if (canvas.toBlob) {
            canvas.toBlob(function (b) {
              btn.disabled = false; btn.textContent = "Converti in JPG";
              if (!b) { tpShowError("sj-err", "Rendering non riuscito per questo SVG. Prova un file diverso."); return; }
              outBlob = b;
              outName = tpStripExt(file.name) + "-" + w + "x" + h + ".jpg";
              document.getElementById("sj-new").textContent =
                "JPG pronto: " + w + " × " + h + " px · " + tpFormatBytes(b.size);
              document.getElementById("sj-preview").src = URL.createObjectURL(b);
              document.getElementById("sj-result").classList.add("show");
            }, "image/jpeg", 0.92);
          } else {
            btn.disabled = false; btn.textContent = "Converti in JPG";
            tpShowError("sj-err", "Questo browser non può esportare immagini JPG. Prova un browser moderno.");
          }
        } catch (err) {
          btn.disabled = false; btn.textContent = "Converti in JPG";
          tpShowError("sj-err", err.message || "Qualcosa è andato storto durante il rendering.");
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        btn.disabled = false; btn.textContent = "Converti in JPG";
        tpShowError("sj-err", "Impossibile disegnare l'SVG — potrebbe usare funzioni che questo browser non può renderizzare (o fare riferimento a file esterni).");
      };
      img.src = url;
    } catch (err) {
      btn.disabled = false; btn.textContent = "Converti in JPG";
      tpShowError("sj-err", err.message || "Qualcosa è andato storto durante il rendering.");
    }
  });
  document.getElementById("sj-download").addEventListener("click", function () {
    if (outBlob) tpDownload(outBlob, outName);
  });
})();

// ==== DOM: SVG to WebP (flat raster, transparency kept — WebP has alpha) ====
(function () {
  var panel = document.getElementById("svg-to-webp");
  if (!panel) return;
  var file = null, svgText = null, outBlob = null, outName = "";
  var wIn = document.getElementById("sw-w"), hIn = document.getElementById("sw-h");
  tpDropzone("sw-drop", "sw-file", {
    accept: ".svg,image/svg+xml",
    onFiles: function (files) {
      var f = files[0];
      if (!f) return;
      tpHideError("sw-err");
      document.getElementById("sw-result").classList.remove("show");
      var rd = new FileReader();
      rd.onload = function () {
        svgText = String(rd.result);
        var intrinsic = tpSvgIntrinsicSize(svgText);
        file = f;
        tpFileList("sw-list", [f]);
        document.getElementById("sw-note").textContent = intrinsic
          ? "Questo SVG è " + intrinsic.w + " × " + intrinsic.h + " unità. Cambia la dimensione in pixel qui sotto se vuoi un WebP più grande o più piccolo."
          : "Questo SVG non ha informazioni sulla dimensione, quindi lo renderizzeremo alla dimensione che scrivi qui sotto.";
        if (intrinsic && !wIn.value) { wIn.value = Math.round(intrinsic.w); hIn.value = Math.round(intrinsic.h); }
        document.getElementById("sw-go").disabled = false;
      };
      rd.onerror = function () { tpShowError("sw-err", "Impossibile leggere quel file. Prova un SVG diverso."); };
      rd.readAsText(f);
    }
  });
  document.getElementById("sw-go").addEventListener("click", function () {
    tpHideError("sw-err");
    if (!file || !svgText) { tpShowError("sw-err", "Scegli prima un file SVG."); return; }
    var w = parseInt(wIn.value, 10), h = parseInt(hIn.value, 10);
    if (!w || !h || w < 1 || h < 1 || w > 8000 || h > 8000) {
      tpShowError("sw-err", "Scrivi larghezza e altezza in pixel (1–8000 ciascuna)."); return;
    }
    var btn = this; btn.disabled = true; btn.textContent = "Rendering…";
    try {
      var sized = tpSvgWithSize(svgText, w, h);
      if (!sized) throw new Error("Quel file non sembra un SVG valido.");
      var blob = new Blob([sized], { type: "image/svg+xml;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function () {
        try {
          var canvas = document.createElement("canvas");
          canvas.width = w; canvas.height = h;
          var ctx = canvas.getContext("2d");
          // No white fill on purpose: WebP keeps transparency, unlike JPG.
          ctx.drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(url);
          if (canvas.toBlob) {
            canvas.toBlob(function (b) {
              btn.disabled = false; btn.textContent = "Converti in WebP";
              if (!b) { tpShowError("sw-err", "Rendering non riuscito per questo SVG. Prova un file diverso."); return; }
              outBlob = b;
              outName = tpStripExt(file.name) + "-" + w + "x" + h + ".webp";
              document.getElementById("sw-new").textContent =
                "WebP pronto: " + w + " × " + h + " px · " + tpFormatBytes(b.size);
              document.getElementById("sw-preview").src = URL.createObjectURL(b);
              document.getElementById("sw-result").classList.add("show");
            }, "image/webp", 0.92);
          } else {
            btn.disabled = false; btn.textContent = "Converti in WebP";
            tpShowError("sw-err", "Questo browser non può esportare immagini WebP. Prova un browser moderno.");
          }
        } catch (err) {
          btn.disabled = false; btn.textContent = "Converti in WebP";
          tpShowError("sw-err", err.message || "Qualcosa è andato storto durante il rendering.");
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        btn.disabled = false; btn.textContent = "Converti in WebP";
        tpShowError("sw-err", "Impossibile disegnare l'SVG — potrebbe usare funzioni che questo browser non può renderizzare (o fare riferimento a file esterni).");
      };
      img.src = url;
    } catch (err) {
      btn.disabled = false; btn.textContent = "Converti in WebP";
      tpShowError("sw-err", err.message || "Qualcosa è andato storto durante il rendering.");
    }
  });
  document.getElementById("sw-download").addEventListener("click", function () {
    if (outBlob) tpDownload(outBlob, outName);
  });
})();

// ==== DOM: PNG to ICO (multi-size Windows icon built locally) ====
(function () {
  var panel = document.getElementById("png-to-ico");
  if (!panel) return;
  var file = null, loaded = null, icoBlob = null;
  var sizes = TP_ICO_SIZES.slice();
  function currentSizes() { return sizes.slice(); }
  panel.querySelectorAll("[data-sizes]").forEach(function (b) {
    b.addEventListener("click", function () {
      panel.querySelectorAll("[data-sizes]").forEach(function (x) { x.classList.remove("on"); });
      b.classList.add("on");
      var v = b.getAttribute("data-sizes");
      sizes = v === "all" ? TP_ICO_SIZES.slice() : [parseInt(v, 10)];
    });
  });
  tpDropzone("pi-drop", "pi-file", {
    accept: "image/png", multiple: false,
    onFiles: function (files) {
      tpHideError("pi-err");
      document.getElementById("pi-result").classList.remove("show");
      file = files[0];
      tpFileList("pi-list", [file]);
      tpLoadImageFromFile(file).then(function (r) {
        if (loaded) URL.revokeObjectURL(loaded.url);
        loaded = r;
        document.getElementById("pi-info").textContent = "Originale: " + file.name + " — " +
          r.img.naturalWidth + "×" + r.img.naturalHeight + ", " + tpFormatBytes(file.size);
        document.getElementById("pi-go").disabled = false;
      }).catch(function (err) {
        document.getElementById("pi-go").disabled = true;
        tpShowError("pi-err", err.message || "Impossibile leggere quel file come immagine.");
      });
    }
  });
  document.getElementById("pi-go").addEventListener("click", async function () {
    tpHideError("pi-err");
    if (!file || !loaded) { tpShowError("pi-err", "Scegli prima un'immagine PNG."); return; }
    var btn = this; btn.disabled = true; btn.textContent = "Creazione…";
    try {
      var img = loaded.img;
      var side = Math.min(img.naturalWidth, img.naturalHeight);
      var sx = Math.round((img.naturalWidth - side) / 2);
      var sy = Math.round((img.naturalHeight - side) / 2);
      var frames = await tpIcoFrames(img, sx, sy, side, currentSizes());
      icoBlob = tpBuildIco(frames);
      var lbl = currentSizes().map(function (s) { return s + "×" + s; }).join(", ");
      document.getElementById("pi-new").textContent =
        "ICO pronto: " + lbl + " px · " + tpFormatBytes(icoBlob.size);
      document.getElementById("pi-result").classList.add("show");
    } catch (err) {
      tpShowError("pi-err", err.message || "Qualcosa è andato storto durante la creazione del file .ico.");
    } finally {
      btn.disabled = false; btn.textContent = "Converti in ICO";
    }
  });
  document.getElementById("pi-download").addEventListener("click", function () {
    if (icoBlob) tpDownload(icoBlob, tpStripExt(file.name) + ".ico");
  });
})();

// ==== DOM: Image Cropper ====
(function () {
  var panel = document.getElementById("img-cropper");
  if (!panel) return;
  var loaded = null, outBlob = null, outExt = "png";
  function setBox(x, y, w, h) {
    document.getElementById("cr-x").value = x;
    document.getElementById("cr-y").value = y;
    document.getElementById("cr-w").value = w;
    document.getElementById("cr-h").value = h;
  }
  function applyPreset(kind) {
    if (!loaded) return;
    var W = loaded.img.naturalWidth, H = loaded.img.naturalHeight, w, h;
    if (kind === "full") { setBox(0, 0, W, H); return; }
    var parts = kind.split(":"), ratio = parseFloat(parts[0]) / parseFloat(parts[1]);
    if (W / H > ratio) { h = H; w = Math.round(H * ratio); }
    else { w = W; h = Math.round(W / ratio); }
    setBox(Math.round((W - w) / 2), Math.round((H - h) / 2), w, h);
  }
  panel.querySelectorAll("[data-crop]").forEach(function (b) {
    b.addEventListener("click", function () {
      panel.querySelectorAll("[data-crop]").forEach(function (x) { x.classList.remove("on"); });
      b.classList.add("on"); applyPreset(b.getAttribute("data-crop"));
    });
  });
  tpDropzone("cr-drop", "cr-file", {
    accept: "image/*", multiple: false,
    onFiles: function (files) {
      tpHideError("cr-err");
      tpFileList("cr-list", files);
      document.getElementById("cr-go").disabled = false;
      tpLoadImageFromFile(files[0]).then(function (r) {
        if (loaded) URL.revokeObjectURL(loaded.url);
        loaded = r;
        document.getElementById("cr-size").textContent =
          "Dimensione originale: " + r.img.naturalWidth + " × " + r.img.naturalHeight + " px";
        applyPreset("full");
      }).catch(function (err) { tpShowError("cr-err", err.message); });
    }
  });
  document.getElementById("cr-fmt").addEventListener("change", function (e) {
    outExt = e.target.value === "image/jpeg" ? "jpg" : e.target.value === "image/webp" ? "webp" : "png";
  });
  document.getElementById("cr-go").addEventListener("click", async function () {
    tpHideError("cr-err");
    if (!loaded) { tpShowError("cr-err", "Scegli prima una foto."); return; }
    var W = loaded.img.naturalWidth, H = loaded.img.naturalHeight;
    var x = Math.max(0, parseInt(document.getElementById("cr-x").value, 10) || 0);
    var y = Math.max(0, parseInt(document.getElementById("cr-y").value, 10) || 0);
    var w = parseInt(document.getElementById("cr-w").value, 10);
    var h = parseInt(document.getElementById("cr-h").value, 10);
    if (!w || !h || w < 1 || h < 1 || x >= W || y >= H) {
      tpShowError("cr-err", "Inserisci un riquadro di ritaglio dentro la foto (larghezza e altezza almeno 1 px).");
      return;
    }
    w = Math.min(w, W - x); h = Math.min(h, H - y);
    setBox(x, y, w, h);
    var canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
    var ctx = canvas.getContext("2d");
    var mime = document.getElementById("cr-fmt").value;
    if (mime === "image/jpeg") { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h); }
    ctx.drawImage(loaded.img, x, y, w, h, 0, 0, w, h);
    var blob = await tpCanvasToBlob(canvas, mime, 0.92);
    if (!blob) { tpShowError("cr-err", "Questo browser non può codificare quel formato. Prova PNG."); return; }
    outBlob = blob;
    document.getElementById("cr-new").textContent = "Ritagliata a " + w + " × " + h + " px.";
    document.getElementById("cr-preview").src = URL.createObjectURL(blob);
    document.getElementById("cr-result").classList.add("show");
  });
  document.getElementById("cr-download").addEventListener("click", function () {
    if (outBlob) tpDownload(outBlob, "cropped." + outExt);
  });
})();

/* ---- Image → Base64 ---- */
(function () {
  var panel = document.getElementById("img-b64");
  if (!panel) return;
  tpDropzone("b64-drop", "b64-file", {
    accept: "image/*", multiple: false,
    onFiles: function (files) {
    tpHideError("b64-err");
    var f = files && files[0];
    if (!f) return;
    if (!/^image\//.test(f.type) && !/\.svg$/i.test(f.name)) {
      tpShowError("b64-err", "Quel file non è un'immagine — scegli un PNG, JPG, WebP, GIF o SVG.");
      return;
    }
    tpFileList("b64-list", [f]);
    var reader = new FileReader();
    reader.onload = function () {
      var uri = String(reader.result || "");
      var comma = uri.indexOf(",");
      document.getElementById("b64-datauri").value = uri;
      document.getElementById("b64-raw").value = comma >= 0 ? uri.slice(comma + 1) : uri;
      document.getElementById("b64-meta").textContent =
        tpFormatBytes(f.size) + " immagine → " + tpFormatBytes(uri.length) + " di testo";
      document.getElementById("b64-result").hidden = false;
    };
    reader.onerror = function () { tpShowError("b64-err", "Impossibile leggere quell'immagine."); };
    reader.readAsDataURL(f);
    }
  });
  document.getElementById("b64-copy-uri").addEventListener("click", function () {
    var v = document.getElementById("b64-datauri").value;
    if (v) tpCopyWithFeedback(this, v);
  });
  document.getElementById("b64-copy-raw").addEventListener("click", function () {
    var v = document.getElementById("b64-raw").value;
    if (v) tpCopyWithFeedback(this, v);
  });
})();

/* ---- Base64 → Image ---- */
(function () {
  var panel = document.getElementById("b64-img");
  if (!panel) return;
  var inp = document.getElementById("b64i-text"),
      result = document.getElementById("b64i-result"),
      img = document.getElementById("b64i-preview"),
      meta = document.getElementById("b64i-meta");
  var currentSrc = "";
  document.getElementById("b64i-go").addEventListener("click", function () {
    tpHideError("b64i-err");
    result.classList.remove("show");
    var raw = inp.value.replace(/\s+/g, "");
    if (!raw) { tpShowError("b64i-err", "Prima incolla una stringa Base64 o un data URI."); return; }
    var src;
    if (/^data:/i.test(raw)) {
      src = raw;
    } else {
      if (!/^[A-Za-z0-9+/=]+$/.test(raw)) {
        tpShowError("b64i-err", "Non sembra Base64 — contiene caratteri fuori dall'alfabeto Base64.");
        return;
      }
      try { atob(raw); }
      catch (e) {
        tpShowError("b64i-err", "Impossibile decodificare quella stringa — potrebbe mancare un carattere. Copia la stringa completa e riprova.");
        return;
      }
      src = "data:image/png;base64," + raw;
    }
    var probe = new Image();
    probe.onload = function () {
      currentSrc = src;
      img.src = src;
      meta.textContent = probe.naturalWidth + " × " + probe.naturalHeight + " pixel · decodifica interamente sul tuo dispositivo";
      result.classList.add("show");
    };
    probe.onerror = function () {
      tpShowError("b64i-err", "Quei byte sono stati decodificati, ma non sono un'immagine che questo browser può mostrare — la stringa potrebbe non essere un'immagine, o il prefisso di tipo potrebbe essere sbagliato.");
    };
    probe.src = src;
  });
  document.getElementById("b64i-download").addEventListener("click", function () {
    if (!currentSrc) return;
    var im = new Image();
    im.onload = function () {
      var c = document.createElement("canvas");
      c.width = im.naturalWidth;
      c.height = im.naturalHeight;
      c.getContext("2d").drawImage(im, 0, 0);
      if (c.toBlob) c.toBlob(function (b) { if (b) tpDownload(b, "decoded-image.png"); }, "image/png");
      else tpDownload(c.toDataURL("image/png"), "decoded-image.png");
    };
    im.src = currentSrc;
  });
})();

/* ---- Image Watermark ---- */
(function () {
  var panel = document.getElementById("img-watermark");
  if (!panel) return;
  var canvas = document.getElementById("wm-canvas"), ctx = canvas.getContext("2d"),
      editor = document.getElementById("wm-editor");
  var srcImg = null, srcName = "image";
  function draw() {
    if (!srcImg) return;
    canvas.width = srcImg.naturalWidth;
    canvas.height = srcImg.naturalHeight;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(srcImg, 0, 0);
    var text = document.getElementById("wm-text").value;
    if (!text) return;
    var sizePct = parseFloat(document.getElementById("wm-size").value) || 4;
    var fontPx = Math.max(10, Math.round(canvas.width * sizePct / 100));
    var opacity = (parseFloat(document.getElementById("wm-opacity").value) || 55) / 100;
    var pos = document.getElementById("wm-pos").value;
    ctx.font = "700 " + fontPx + "px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
    ctx.globalAlpha = opacity;
    var pad = Math.round(fontPx * 0.8), tw = ctx.measureText(text).width, x, y;
    if (pos === "br") { x = canvas.width - tw - pad; y = canvas.height - pad; }
    else if (pos === "bl") { x = pad; y = canvas.height - pad; }
    else if (pos === "tr") { x = canvas.width - tw - pad; y = pad + fontPx; }
    else if (pos === "tl") { x = pad; y = pad + fontPx; }
    else { x = (canvas.width - tw) / 2; y = canvas.height / 2; }
    ctx.lineWidth = Math.max(2, fontPx / 12);
    ctx.strokeStyle = "rgba(0,0,0,0.55)";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(text, x, y);
    ctx.globalAlpha = 1;
  }
  function labels() {
    document.getElementById("wm-opacity-val").textContent = document.getElementById("wm-opacity").value + "%";
    document.getElementById("wm-size-val").textContent = document.getElementById("wm-size").value + "%";
  }
  tpDropzone("wm-drop", "wm-file", {
    accept: "image/*", multiple: false,
    onFiles: function (files) {
    tpHideError("wm-err");
    var f = files && files[0];
    if (!f) return;
    if (!/^image\//.test(f.type)) {
      tpShowError("wm-err", "Quel file non è un'immagine — scegli una foto da contrassegnare con filigrana.");
      return;
    }
    srcName = f.name.replace(/\.[^.]+$/, "") || "image";
    var im = new Image();
    im.onload = function () {
      srcImg = im;
      editor.hidden = false;
      labels();
      draw();
    };
    im.onerror = function () { tpShowError("wm-err", "Impossibile aprire quell'immagine."); };
    im.src = URL.createObjectURL(f);
    }
  });
  ["wm-text", "wm-pos", "wm-opacity", "wm-size"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", function () { labels(); draw(); });
  });
  document.getElementById("wm-download").addEventListener("click", function () {
    if (!srcImg) return;
    // Output format is the user's choice (added 2026-11-16): PNG is lossless
    // but turns a small photo into a several-times-larger file; JPG/WebP at
    // high quality keep the photo close to its original size.
    var fmtSel = document.getElementById("wm-format");
    var fmt = fmtSel ? fmtSel.value : "png";
    if (fmt === "jpg") {
      // JPG has no transparency: flatten onto white first.
      var flat = document.createElement("canvas");
      flat.width = canvas.width; flat.height = canvas.height;
      var fctx = flat.getContext("2d");
      fctx.fillStyle = "#ffffff"; fctx.fillRect(0, 0, flat.width, flat.height);
      fctx.drawImage(canvas, 0, 0);
      if (flat.toBlob) flat.toBlob(function (b) { if (b) tpDownload(b, srcName + "-watermarked.jpg"); }, "image/jpeg", 0.92);
    } else if (fmt === "webp") {
      if (canvas.toBlob) canvas.toBlob(function (b) { if (b) tpDownload(b, srcName + "-watermarked.webp"); }, "image/webp", 0.92);
    } else {
      if (canvas.toBlob) canvas.toBlob(function (b) { if (b) tpDownload(b, srcName + "-watermarked.png"); }, "image/png");
      else tpDownload(canvas.toDataURL("image/png"), srcName + "-watermarked.png");
    }
  });
})();

// ==== DOM: Passport Photo Maker ====
(function () {
  var panel = document.getElementById("passport-photo");
  if (!panel) return;
  // Exact print sizes at 300 dpi: 35×45 mm = 413×531 px, 2×2 in = 600×600 px,
  // 51×51 mm = 600×600 px (the Indian passport size).
  var SIZES = {
    "35x45": { w: 413, h: 531, label: "35 × 45 mm (413 × 531 px a 300 dpi)" },
    "2x2": { w: 600, h: 600, label: "2 × 2 pollici (600 × 600 px a 300 dpi)" },
    "51x51": { w: 600, h: 600, label: "51 × 51 mm (600 × 600 px a 300 dpi)" }
  };
  var loaded = null, outBlob = null, outExt = "jpg";
  function sizeNote() {
    var s = SIZES[document.getElementById("pp-size").value];
    document.getElementById("pp-size-note").textContent = "Risultato: " + s.label +
      " — ritagliata dal centro della tua foto, poi ridimensionata esattamente a quella dimensione.";
  }
  document.getElementById("pp-size").addEventListener("change", sizeNote);
  sizeNote();
  tpDropzone("pp-drop", "pp-file", {
    accept: "image/*", multiple: false,
    onFiles: function (files) {
      tpHideError("pp-err");
      tpFileList("pp-list", files);
      document.getElementById("pp-go").disabled = false;
      tpLoadImageFromFile(files[0]).then(function (r) {
        if (loaded) URL.revokeObjectURL(loaded.url);
        loaded = r;
        document.getElementById("pp-orig").textContent =
          "Originale: " + r.img.naturalWidth + " × " + r.img.naturalHeight + " px";
      }).catch(function (err) { tpShowError("pp-err", err.message); });
    }
  });
  document.getElementById("pp-fmt").addEventListener("change", function (e) {
    outExt = e.target.value === "image/png" ? "png" : "jpg";
  });
  document.getElementById("pp-go").addEventListener("click", async function () {
    tpHideError("pp-err");
    if (!loaded) { tpShowError("pp-err", "Scegli prima una foto."); return; }
    var s = SIZES[document.getElementById("pp-size").value];
    var W = loaded.img.naturalWidth, H = loaded.img.naturalHeight;
    var ratio = s.w / s.h, sw, sh;
    if (W / H > ratio) { sh = H; sw = Math.round(H * ratio); }
    else { sw = W; sh = Math.round(W / ratio); }
    var sx = Math.round((W - sw) / 2), sy = Math.round((H - sh) / 2);
    var canvas = document.createElement("canvas");
    canvas.width = s.w; canvas.height = s.h;
    var ctx = canvas.getContext("2d");
    var mime = document.getElementById("pp-fmt").value;
    if (mime === "image/jpeg" || document.getElementById("pp-white").checked) {
      ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, s.w, s.h);
    }
    ctx.drawImage(loaded.img, sx, sy, sw, sh, 0, 0, s.w, s.h);
    var blob = await tpCanvasToBlob(canvas, mime, 0.92);
    if (!blob) { tpShowError("pp-err", "Questo browser non può codificare quel formato. Prova PNG."); return; }
    outBlob = blob;
    document.getElementById("pp-new").textContent =
      "Pronto: " + s.w + " × " + s.h + " px (" + s.label.split("(")[0].trim() + ") — " + tpFormatBytes(blob.size) + ".";
    document.getElementById("pp-preview").src = URL.createObjectURL(blob);
    document.getElementById("pp-result").classList.add("show");
  });
  document.getElementById("pp-download").addEventListener("click", function () {
    if (outBlob) tpDownload(outBlob, "passport-photo." + outExt);
  });
})();
