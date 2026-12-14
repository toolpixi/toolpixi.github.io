/* ToolPixi — Typing Speed Test.
   Pure JS: a passage of common words, a real input to type into, live
   WPM + accuracy from the characters actually typed. Nothing leaves
   the device; there is nothing to upload. */
(function () {
  var panel = document.getElementById("typing-speed-test");
  if (!panel) return;
  function el(id) { return document.getElementById(id); }

  var WORDS = ("في من إلى على أن ما لا هذا هو هي كان يكون عند بعد قبل بين لدى غير كل أي " +
    "ذات نفس عن مع ثم أو لم لن قد لقد إن إذا لو حتى كي لكي كما كأن لكن بل " +
    "يوم عام وقت شيء رجل امرأة طفل بيت مدرسة عمل كتاب قلم باب نافذة طريق مدينة قرية بلد " +
    "كتاب مكتبة حديقة سوق شارع جسر قصر مسجد كنيسة متحف مطار ميناء محطة فندق مطعم مقهى " +
    "ماء طعام خبز شاي قهوة سكر ملح فاكهة خضار لحم سمك حليب بيض أرز زيت عسل تمر " +
    "شمس قمر نجم سماء أرض بحر نهر جبل شجرة زهرة ورد عشب مطر ريح ثلج نار نور ظلام " +
    "حب سلام أمل فرح حزن خوف قوة ضعف حق عدل حرية كرامة صدق وفاء صبر شكر حمد " +
    "أب أم أخ أخت ابن بنت جد جدة صديق جار ضيف أهل عائلة قوم ناس بشر إنسان قلب " +
    "يد عين أذن رأس وجه شعر فم أنف رقبة كتف ذراع ساق قدم إصبع ظهر صدر بطن دم " +
    "كبير صغير طويل قصير جديد قديم سريع بطيء قوي ضعيف جميل حسن سهل صعب قريب بعيد " +
    "أول آخر قبل بعد فوق تحت أمام خلف يمين يسار داخل خارج بين حول عند لدى نحو " +
    "ذهب جاء قال فعل رأى سمع عرف علم كتب قرأ درس عمل لعب نام قام جلس وقف " +
    "أكل شرب مشى جرى ركب سافر وصل رجع خرج دخل فتح أغلق أخذ أعطى وضع حمل " +
    "صباح مساء ليل نهار فجر ظهر عصر مغرب عشاء أسبوع شهر سنة ساعة دقيقة ثانية لحظة " +
    "أحمر أزرق أخضر أصفر أبيض أسود رمادي بني وردي ذهبي فضي لون شكل حجم وزن طول عرض " +
    "سيارة حافلة قطار طائرة سفينة دراجة حصان جمل كلب قطة طائر سمكة " +
    "ثعلب سريع بني يقفز فوق كلب كسول نائم قرب نهر هادئ تحت شجرة عالية خضراء").split(" ");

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
      s.wpm >= 60 ? "سرعة احترافية — أسرع من معظم الكاتبين." :
      s.wpm >= 40 ? "سرعة يومية متينة — حول متوسط الكاتب تمامًا." :
      s.wpm >= 25 ? "تقترب — الدقة أولًا، والسرعة تتبع." :
                    "الأيام الأولى — أبطئ، واضغط المفاتيح الصحيحة، وتأتي السرعة من تلقاء نفسها.";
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
