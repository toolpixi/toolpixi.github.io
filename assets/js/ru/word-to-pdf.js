/* ToolPixi — Word to PDF: render a .docx the way Word lays it out and
   print that rendering to a paginated PDF, entirely in the browser.
   The document is rendered locally with docx-preview (styles, fonts,
   tables, images and page breaks preserved), each rendered page is
   captured with html2canvas and placed on its own PDF page by jsPDF.
   Nothing is uploaded. Honest scope: .docx only — the old binary .doc
   format cannot be read in a browser; save it as .docx first. */
(function () {
  var panel = document.getElementById("word-to-pdf");
  if (!panel) return;
  function el(id) { return document.getElementById(id); }
  var file = null;
  var DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

  function isDocx(f) {
    return /\.docx$/i.test(f.name) ||
      f.type === DOCX_MIME;
  }
  function isOldDoc(f) {
    return /\.doc$/i.test(f.name) && !/\.docx$/i.test(f.name);
  }

  tpDropzone("w2p-drop", "w2p-file", { accept: ".docx," + DOCX_MIME,
    onFiles: function (files) {
      if (!files.length) return;
      var f = files[0];
      tpHideError("w2p-err");
      el("w2p-result").classList.remove("show");
      if (isOldDoc(f)) {
        file = null;
        el("w2p-go").disabled = true;
        tpShowError("w2p-err", "Это файл старого формата .doc. Браузеры не могут читать двоичный формат .doc — откройте его в Word, Google Docs или LibreOffice, сохраните как .docx и преобразуйте этот файл.");
        return;
      }
      if (!isDocx(f)) {
        file = null;
        el("w2p-go").disabled = true;
        tpShowError("w2p-err", "Этот файл — не документ Word .docx. Этот конвертер читает файлы .docx — формат, в котором по умолчанию сохраняют Word, Google Docs и LibreOffice.");
        return;
      }
      if (f.size > 30 * 1024 * 1024) {
        file = null;
        el("w2p-go").disabled = true;
        tpShowError("w2p-err", "Размер этого документа превышает 30 МБ. Очень большие документы исчерпывают память браузера при отображении — попробуйте разделить его или сжать изображения внутри, а затем преобразуйте снова.");
        return;
      }
      file = f;
      tpFileList("w2p-list", [file]);
      el("w2p-go").disabled = false;
    } });

  function setProgress(pct, note) {
    var bar = el("w2p-progress");
    bar.style.display = "block";
    bar.value = pct;
    if (note) el("w2p-status").textContent = note;
  }
  function clearProgress() {
    el("w2p-progress").style.display = "none";
    el("w2p-progress").value = 0;
    el("w2p-status").textContent = "";
  }

  el("w2p-go").addEventListener("click", function () {
    if (!file) { tpShowError("w2p-err", "Сначала выберите документ .docx."); return; }
    // Engine guard: if a library failed to load, say so honestly instead of
    // letting the failure surface as "возможно, ваш документ повреждён".
    if (typeof docx === "undefined" || typeof JSZip === "undefined" ||
        typeof html2canvas === "undefined" || typeof window.jspdf === "undefined") {
      tpShowError("w2p-err", "Не удалось загрузить движок преобразования. Проверьте подключение, обновите страницу и попробуйте снова.");
      return;
    }
    var btn = el("w2p-go");
    tpHideError("w2p-err");
    el("w2p-result").classList.remove("show");
    btn.disabled = true; btn.textContent = "Преобразование…";
    setProgress(5, "Чтение документа…");

    var stage = el("w2p-stage");
    stage.innerHTML = "";

    file.arrayBuffer().then(function (buf) {
      return docx.renderAsync(buf, stage, null, {
        inWrapper: false,
        ignoreWidth: false,
        ignoreHeight: false,
        ignoreFonts: false,
        breakPages: true,
        experimental: true,
        useBase64URL: false,
        renderHeaders: true,
        renderFooters: true
      });
    }).then(function () {
      fixListBullets();
      var sections = stage.querySelectorAll("section.docx");
      if (!sections.length) throw new Error("empty-render");
      return waitForImages(stage).then(function () { return sections; });
    }).then(function (sections) {
      var mode = el("w2p-size").value; // auto | a4 | letter
      var jsPDF = window.jspdf.jsPDF;
      var pdf = null;
      var chain = Promise.resolve();
      var total = sections.length;
      sections.forEach(function (section, i) {
        chain = chain.then(function () {
          setProgress(10 + Math.round(85 * i / total),
            "Отрисовка страницы " + (i + 1) + " из " + total + "…");
          return html2canvas(section, {
            scale: 2, backgroundColor: "#ffffff", logging: false
          }).then(function (canvas) {
            var pxW = section.offsetWidth, pxH = section.offsetHeight;
            var docW = pxW / 96 * 25.4, docH = pxH / 96 * 25.4;
            var pageW = docW, pageH = docH;
            if (mode === "a4") { pageW = 210; pageH = 297; }
            if (mode === "letter") { pageW = 215.9; pageH = 279.4; }
            var orient = pageH >= pageW ? "portrait" : "landscape";
            if (!pdf) {
              pdf = new jsPDF({ unit: "mm", format: [pageW, pageH], orientation: orient });
            } else {
              pdf.addPage([pageW, pageH], orient);
            }
            // Fit the rendered page inside the chosen sheet, centred,
            // never stretched — aspect is always preserved.
            var scale = Math.min(pageW / docW, pageH / docH);
            var imgW = docW * scale, imgH = docH * scale;
            var x = (pageW - imgW) / 2, y = (pageH - imgH) / 2;
            pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", x, y, imgW, imgH);
          });
        });
      });
      return chain.then(function () { return { pdf: pdf, pages: total }; });
    }).then(function (res) {
      setProgress(100, "Создание PDF…");
      var outName = tpStripExt(file.name) + ".pdf";
      res.pdf.save(outName);
      el("w2p-done").textContent = "Готово — " + outName + " скачано: " + res.pages +
        (res.pages === 1 ? " страница" : " страниц") +
        ", преобразован на вашем устройстве. Ваш документ никуда не загружался.";
      el("w2p-result").classList.add("show");
      clearProgress();
      stage.innerHTML = "";
      btn.disabled = false; btn.textContent = "Конвертировать Word в PDF";
    }).catch(function (e) {
      clearProgress();
      stage.innerHTML = "";
      if (e && e.message === "empty-render") {
        tpShowError("w2p-err", "Документ отобразился как пустая страница — возможно, он повреждён или создан так, что этот инструмент не может его прочитать. Ваш исходный файл не тронут.");
      } else {
        tpShowError("w2p-err", "Не удалось преобразовать этот документ — возможно, он повреждён, защищён паролем или слишком сложен для отображения в браузере. Ваш исходный файл не тронут.");
      }
      btn.disabled = false; btn.textContent = "Конвертировать Word в PDF";
    });
  });

  /* Word writes bullet glyphs as private-use characters (e.g. U+F0B7) in
     the Symbol font. Devices without that font show nothing at all, so
     swap any private-use list-marker glyph for a real bullet character
     in the renderer's generated stylesheet. Numbered labels are plain
     ASCII and are left untouched. */
  function fixListBullets() {
    try {
      for (var s = 0; s < document.styleSheets.length; s++) {
        var rules;
        try { rules = document.styleSheets[s].cssRules; } catch (e) { continue; }
        if (!rules) continue;
        for (var i = 0; i < rules.length; i++) {
          var rule = rules[i];
          if (!rule.selectorText || rule.selectorText.indexOf("::before") === -1) continue;
          var content = rule.style && rule.style.content;
          if (content && /[\uF000-\uF8FF]/.test(content)) {
            rule.style.content = content.replace(/[\uF000-\uF8FF]/g, "\u2022");
            rule.style.fontFamily = "";
          }
        }
      }
    } catch (e) { /* cosmetic fix only — never block a conversion */ }
  }

  function waitForImages(root) {
    var imgs = root.querySelectorAll("img");
    var waits = [];
    imgs.forEach(function (img) {
      if (img.complete) return;
      waits.push(new Promise(function (res) {
        img.addEventListener("load", res);
        img.addEventListener("error", res);
        setTimeout(res, 3000);
      }));
    });
    return Promise.all(waits);
  }
})();
