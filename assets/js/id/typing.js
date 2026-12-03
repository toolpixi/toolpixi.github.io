/* ToolPixi — Typing Speed Test.
   Pure JS: a passage of common words, a real input to type into, live
   WPM + accuracy from the characters actually typed. Nothing leaves
   the device; there is nothing to upload. */
(function () {
  var panel = document.getElementById("typing-speed-test");
  if (!panel) return;
  function el(id) { return document.getElementById(id); }

  var WORDS = ("yang dan di ke dari untuk pada dengan ini itu ada adalah saya kamu dia kita mereka tidak bisa akan sudah juga atau sebagai oleh dalam " +
    "saat menjadi telah ada dari atau satu oleh kata tetapi tidak apa semua kami ketika milikmu bisa " +
    "berkata sana pakai sebuah setiap yang dia lakukan bagaimana milik mereka jika akan naik lain tentang keluar banyak " +
    "kemudian mereka ini jadi beberapa dia akan buat suka dia ke dalam waktu punya lihat dua lagi " +
    "tulis pergi lihat angka tidak jalan bisa orang milikku daripada pertama air telah panggil siapa minyak " +
    "miliknya sekarang temukan panjang bawah hari lakukan dapat datang buat mungkin bagian atas baru suara ambil hanya " +
    "kecil kerja tahu tempat tahun tinggal saya kembali beri paling sangat setelah hal milik kami hanya " +
    "nama baik kalimat pria pikir kata hebat mana bantu melalui banyak sebelum garis " +
    "benar juga arti tua apa pun sama beri tahu anak laki ikuti datang ingin tunjuk juga sekitar bentuk " +
    "tiga kecil atur letak akhir lakukan lain baik besar harus besar bahkan seperti karena " +
    "belok sini mengapa tanya pergi pria baca butuh tanah berbeda rumah kami pindah coba jenis " +
    "tangan gambar lagi ubah mati main eja udara jauh hewan rumah titik halaman " +
    "surat ibu jawab temukan belajar masih pelajari harus dunia tinggi setiap dekat " +
    "tambah makanan antara milik bawah negara tanaman terakhir sekolah ayah simpan pohon tidak pernah " +
    "mulai kota bumi mata cahaya pikiran kepala bawah cerita lihat kiri sedikit sementara sepanjang " +
    "mungkin tutup sesuatu tampak berikutnya sulit buka contoh mulai hidup selalu itu " +
    "keduanya kertas bersama dapat kelompok sering lari cepat cokelat rubah melompat malas anjing").split(" ");

  var duration = 30;         // seconds, set by the mode chips
  var passage = "";          // target text
  var startedAt = null;      // ms timestamp of first keystroke
  var timerInt = null;
  var finished = false;

  function newPassage() {
    var words = [];
    var last = "";
    for (var i = 0; i < 45; i++) {
      var w = WORDS[Math.floor(Math.random() * WORDS.length)];
      if (w === last) { i--; continue; }
      words.push(w); last = w;
    }
    return words.join(" ");
  }

  function renderPassage() {
    var typed = el("tt-input").value;
    var html = "";
    for (var i = 0; i < passage.length; i++) {
      var cls = "tt-ch";
      if (i < typed.length) cls += typed[i] === passage[i] ? " ok" : " bad";
      else if (i === typed.length) cls += " cur";
      html += '<span class="' + cls + '">' + (passage[i] === " " ? "&nbsp;" : passage[i]) + "</span>";
    }
    el("tt-passage").innerHTML = html;
  }

  function stats() {
    var typed = el("tt-input").value;
    var correct = 0;
    for (var i = 0; i < typed.length && i < passage.length; i++) {
      if (typed[i] === passage[i]) correct++;
    }
    var elapsed = startedAt ? (Date.now() - startedAt) / 1000 : 0;
    var wpm = elapsed > 1 ? Math.round((correct / 5) / (elapsed / 60)) : 0;
    var acc = typed.length ? Math.round((correct / typed.length) * 100) : 100;
    return { typed: typed.length, correct: correct, elapsed: elapsed, wpm: wpm, acc: acc };
  }

  function tick() {
    var s = stats();
    var left = Math.max(0, duration - s.elapsed);
    el("tt-time").textContent = Math.ceil(left) + "s";
    el("tt-wpm").textContent = s.wpm;
    el("tt-acc").textContent = s.acc + "%";
    if (left <= 0 || s.typed >= passage.length) finish();
  }

  function finish() {
    if (finished) return;
    finished = true;
    if (timerInt) clearInterval(timerInt);
    var s = stats();
    el("tt-input").disabled = true;
    el("tt-final-wpm").textContent = s.wpm;
    el("tt-final-acc").textContent = s.acc + "%";
    el("tt-final-chars").textContent = s.correct + " / " + s.typed;
    el("tt-result").style.display = "block";
    el("tt-verdict").textContent =
      s.wpm >= 60 ? "Kecepatan profesional — lebih cepat dari sebagian besar pengetik." :
      s.wpm >= 40 ? "Kecepatan harian yang solid — tepat di sekitar rata-rata pengetik." :
      s.wpm >= 25 ? "Hampir sampai — akurasi dulu, kecepatan menyusul." :
                    "Masih tahap awal — pelan-pelan, tekan tombol yang tepat, dan kecepatan akan datang dengan sendirinya.";
  }

  function reset() {
    if (timerInt) clearInterval(timerInt);
    passage = newPassage();
    startedAt = null;
    finished = false;
    var input = el("tt-input");
    input.value = "";
    input.disabled = false;
    el("tt-time").textContent = duration + "s";
    el("tt-wpm").textContent = "0";
    el("tt-acc").textContent = "100%";
    el("tt-result").style.display = "none";
    renderPassage();
  }

  panel.querySelectorAll("[data-dur]").forEach(function (chip) {
    chip.addEventListener("click", function () {
      panel.querySelectorAll("[data-dur]").forEach(function (c) { c.classList.remove("on"); });
      chip.classList.add("on");
      duration = parseInt(chip.getAttribute("data-dur"), 10) || 30;
      reset();
      el("tt-input").focus();
    });
  });

  el("tt-input").addEventListener("input", function () {
    if (finished) return;
    if (!startedAt) {
      startedAt = Date.now();
      timerInt = setInterval(tick, 200);
    }
    // No pasting a passage in: cap the input at the passage length.
    var v = el("tt-input").value;
    if (v.length > passage.length) el("tt-input").value = v.slice(0, passage.length);
    renderPassage();
    tick();
  });
  el("tt-passage").addEventListener("click", function () { el("tt-input").focus(); });
  el("tt-restart").addEventListener("click", function () { reset(); el("tt-input").focus(); });
  var again = el("tt-again");
  if (again) again.addEventListener("click", function () { reset(); el("tt-input").focus(); });

  reset();
})();
