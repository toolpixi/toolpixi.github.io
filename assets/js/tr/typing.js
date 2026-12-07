/* ToolPixi — Typing Speed Test.
   Pure JS: a passage of common words, a real input to type into, live
   WPM + accuracy from the characters actually typed. Nothing leaves
   the device; there is nothing to upload. */
(function () {
  var panel = document.getElementById("typing-speed-test");
  if (!panel) return;
  function el(id) { return document.getElementById(id); }

  var WORDS = ("ve bir de bu o sen ki ne için de var gibi ile onun onlar ben " +
    "da ol bu var önce ya da bir vardı ile kelime ama değil ne hepsi idi biz ne zaman senin yapabilir " +
    "dedi orada kullan bir her hangi o yap nasıl onların eğer olacak yukarı diğer hakkında dışarı çok " +
    "sonra onlar bunlar böyle bazı onun yapacak gibi ona içine zaman var bak iki daha " +
    "yaz git gör sayı yol yok yapabilir insanlar benim daha ilk su olmuş ara kim yağ " +
    "onun şimdi bul uzun aşağı gün yaptı al gel yaptı belki kısım üzerinde yeni ses al sadece " +
    "küçük iş bil yer yıl yaşa beni geri ver çoğu çok sonra şey bizim sadece " +
    "isim iyi cümle adam düşün söyle harika nerede yardım ile çok önce satır " +
    "doğru çok demek eski herhangi aynı söyle çocuk takip geldi iste göster ayrıca etrafında biçim " +
    "üç küçük küme koy son yapar başka iyi büyük gerek büyük hatta böyle çünkü " +
    "dön burada neden sor gitti adamlar oku gerek arazi farklı ev bizi taşı dene tür " +
    "el resim yine değiş kapalı oyna hecele hava uzakta hayvan ev nokta sayfa " +
    "mektup anne cevap buldu çalış hâlâ öğren dünya yüksek her yakın " +
    "ekle yemek arasında kendi altında ülke bitki son okul baba tut ağaç asla " +
    "başla şehir dünya göz ışık düşünce baş altında hikâye gördü sol az iken boyunca " +
    "belki kapat bir şey görünmek sonra zor aç örnek başla hayat her zaman onlar " +
    "ikisi kâğıt birlikte aldı grup sık koş hızlı kahverengi tilki atlar tembel köpek").split(" ");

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
      if (i < typed.length) cls += typed[i] === passage[i] ? " doğru" : " yanlış";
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
      s.wpm >= 60 ? "Profesyonel hız — çoğu daktilocudan daha hızlı." :
      s.wpm >= 40 ? "Sağlam bir günlük hız — ortalama daktilocuya yakın." :
      s.wpm >= 25 ? "Yaklaşıyorsunuz — önce doğruluk, hız sonra gelir." :
                    "Daha yolun başındasınız — yavaşlayın, doğru tuşlara basın, hız kendiliğinden gelir.";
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
