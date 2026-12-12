/* Minecraft Circle Generator — ToolPixi (added 2026-12-01).
   Rasterises circles and ellipses onto a block grid: outline and filled
   counts, per-row block counts and a PNG download. Plain canvas maths —
   no game artwork or assets. Runs entirely in the browser. */
(function () {
  "use strict";

  /* ---- pure logic (also exported for testing) ---- */
  // A cell is filled when its centre, normalised by the radii, lies inside
  // the ellipse: (dx/(w/2))^2 + (dy/(h/2))^2 <= 1, with dx/dy measured from
  // the grid centre. A filled cell is "outline" when any 4-neighbour is
  // not filled (outside the grid counts as not filled).
  function buildGrid(w, h) {
    var cx = (w - 1) / 2, cy = (h - 1) / 2;
    var filled = [], x, y, dx, dy;
    for (y = 0; y < h; y++) {
      filled.push([]);
      for (x = 0; x < w; x++) {
        dx = x - cx; dy = y - cy;
        filled[y].push((dx * dx) / ((w / 2) * (w / 2)) + (dy * dy) / ((h / 2) * (h / 2)) <= 1);
      }
    }
    var outline = [], rowsFilled = [], rowsOutline = [], nFilled = 0, nOutline = 0;
    function isF(xx, yy) {
      return xx >= 0 && yy >= 0 && xx < w && yy < h && filled[yy][xx];
    }
    for (y = 0; y < h; y++) {
      outline.push([]);
      var rf = 0, ro = 0;
      for (x = 0; x < w; x++) {
        var f = filled[y][x];
        var o = f && !(isF(x + 1, y) && isF(x - 1, y) && isF(x, y + 1) && isF(x, y - 1));
        outline[y].push(o);
        if (f) { rf++; nFilled++; }
        if (o) { ro++; nOutline++; }
      }
      rowsFilled.push(rf); rowsOutline.push(ro);
    }
    return { w: w, h: h, filled: filled, outline: outline,
             rowsFilled: rowsFilled, rowsOutline: rowsOutline,
             filledCount: nFilled, outlineCount: nOutline };
  }

  var api = { buildGrid: buildGrid };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.TP_MINECIRCLE = api;
  if (typeof document === "undefined") return;

  /* ---- page wiring ---- */
  var panel = document.getElementById("minecraft-circle-generator");
  if (!panel) return;
  var shape = "circle", view = "outline";
  var circBtn = document.getElementById("mc-shape-circle");
  var ellBtn = document.getElementById("mc-shape-ellipse");
  var dWrap = document.getElementById("mc-d-wrap");
  var whWrap = document.getElementById("mc-wh-wrap");
  var dEl = document.getElementById("mc-diameter");
  var wEl = document.getElementById("mc-width");
  var hEl = document.getElementById("mc-height");
  var canvas = document.getElementById("mc-canvas");
  var ctx = canvas.getContext("2d");
  var countsEl = document.getElementById("mc-counts");
  var rowsEl = document.getElementById("mc-rows");
  var grid = null;

  function stacks(n) { return Math.ceil(n / 64); }
  function draw() {
    if (!grid) return;
    var cell = Math.max(2, Math.floor(600 / Math.max(grid.w, grid.h)));
    canvas.width = grid.w * cell;
    canvas.height = grid.h * cell;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    var dark = "#2f9e44", light = "#a9d8b4", line = "rgba(20,40,25,0.14)";
    for (var y = 0; y < grid.h; y++) {
      for (var x = 0; x < grid.w; x++) {
        var show = view === "outline" ? grid.outline[y][x] : grid.filled[y][x];
        if (!show) continue;
        ctx.fillStyle = grid.outline[y][x] ? dark : light;
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
    if (cell >= 6) {
      ctx.strokeStyle = line; ctx.lineWidth = 1;
      ctx.beginPath();
      for (var gx = 0; gx <= grid.w; gx++) { ctx.moveTo(gx * cell + 0.5, 0); ctx.lineTo(gx * cell + 0.5, canvas.height); }
      for (var gy = 0; gy <= grid.h; gy++) { ctx.moveTo(0, gy * cell + 0.5); ctx.lineTo(canvas.width, gy * cell + 0.5); }
      ctx.stroke();
    }
  }
  function run() {
    tpHideError("mc-err");
    var w, h;
    if (shape === "circle") {
      w = h = parseInt(dEl.value, 10);
    } else {
      w = parseInt(wEl.value, 10); h = parseInt(hEl.value, 10);
    }
    if (isNaN(w) || isNaN(h) || w < 3 || h < 3 || w > 200 || h > 200) {
      tpShowError("mc-err", "Gib eine Größe zwischen 3 und 200 Blöcken ein.");
      countsEl.textContent = ""; rowsEl.textContent = "";
      return;
    }
    grid = buildGrid(w, h);
    draw();
    var main = view === "outline" ? grid.outlineCount : grid.filledCount;
    var rows = view === "outline" ? grid.rowsOutline : grid.rowsFilled;
    countsEl.innerHTML = "<strong>" + main + " Blöcke</strong> für den " + view +
      " (" + stacks(main) + (stacks(main) === 1 ? " stack" : " stacks") + " von 64) · " +
      grid.outlineCount + " Umriss · " + grid.filledCount + " gefüllt · Raster " + w + " × " + h;
    var parts = [];
    for (var i = 0; i < rows.length; i++) parts.push("Reihe " + (i + 1) + ": " + rows[i]);
    rowsEl.textContent = parts.join("   ·   ");
  }
  function setShape(s) {
    shape = s;
    circBtn.classList.toggle("on", s === "circle");
    ellBtn.classList.toggle("on", s === "ellipse");
    dWrap.style.display = s === "circle" ? "" : "none";
    whWrap.style.display = s === "ellipse" ? "" : "none";
    run();
  }
  circBtn.addEventListener("click", function () { setShape("circle"); });
  ellBtn.addEventListener("click", function () { setShape("ellipse"); });
  panel.querySelectorAll("[data-view]").forEach(function (b) {
    b.addEventListener("click", function () {
      view = b.getAttribute("data-view");
      panel.querySelectorAll("[data-view]").forEach(function (x) {
        x.classList.toggle("on", x === b);
      });
      run();
    });
  });
  [dEl, wEl, hEl].forEach(function (el) { el.addEventListener("input", run); });
  document.getElementById("mc-download").addEventListener("click", function () {
    if (!grid) return;
    if (canvas.toBlob) {
      canvas.toBlob(function (blob) {
        tpDownload(blob, "minecraft-" + (shape === "circle" ? "circle-" + grid.w : "ellipse-" + grid.w + "x" + grid.h) + "-" + view + ".png");
      });
    }
  });
  run();
})();
