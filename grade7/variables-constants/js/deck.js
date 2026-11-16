/* Choreography: every beat, transition and speaker note.
 * Rules: initial states set up front with gsap.set; on the master timeline only .to() / .set().
 */
(function () {
  'use strict';
  var P = Particles.state;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  /* ---------- initial states ---------- */
  gsap.set('.scene > *', { opacity: 0, y: 40, filter: 'blur(10px)' });
    gsap.set('#start-hint', { opacity: 1, y: 0, filter: 'none' });
  gsap.set('.opt', { opacity: 0, y: 40, filter: 'blur(10px)' });
  gsap.set(P, { from: 'helix', to: 'helix', m: 1, x: 0, y: 0, s: 0.95, o: 0.85, hue: 0, tilt: 0.32, spin: 0.12, noise: 1, wave: 0, burst: 0, size: 1 });

  var shapeNow = 'helix';
  function morph(B, to, extra, dur) {
    var at = B.t(); dur = dur || 2.4;
    if (to !== shapeNow) {
      B.tl.set(P, { from: shapeNow, to: to, m: 0 }, at);
      B.tl.to(P, { m: 1, duration: dur, ease: 'power2.inOut' }, at);
      shapeNow = to;
    }
    extra = Object.assign({ face: 0 }, extra || {});
    B.tl.to(P, Object.assign({ duration: dur, ease: 'power2.inOut' }, extra), at);
  }
  function cloud(B, extra, dur, at) { B.tl.to(P, Object.assign({ duration: dur || 1.2, ease: 'power2.inOut' }, extra), at === undefined ? B.t() : at); }
  function bg(B, k, at) {
    at = at === undefined ? B.t() : at;
    for (var i = 1; i <= 4; i++) B.tl.to('#bg' + i, { opacity: i === k ? 1 : 0, duration: 2, ease: 'sine.inOut' }, at);
  }
  function inn(B, els, at, o) {
    o = o || {};
    B.tl.to(els, { opacity: o.opacity === undefined ? 1 : o.opacity, y: 0, filter: 'blur(0px)', duration: o.d || 0.9, stagger: o.st || 0.08, ease: 'power3.out' }, at === undefined ? B.t() : at);
  }
  function out(B, els, at, d) {
    B.tl.to(els, { opacity: 0, y: -30, filter: 'blur(8px)', duration: d || 0.55, ease: 'power2.in', stagger: 0.03 }, at === undefined ? B.t() : at);
  }
  // words: container shows instantly, words arrive one by one (Arabic is split by words only)
  var wordsPrepared = [];
  function words(B, el, at, st) {
    if (typeof el === 'string') el = $(el);
    var ws = Deck.split(el);
    if (wordsPrepared.indexOf(el) < 0) { gsap.set(ws, { opacity: 0, y: 30, filter: 'blur(8px)' }); gsap.set(el, { y: 0, filter: 'blur(0px)' }); wordsPrepared.push(el); }
    at = at === undefined ? B.t() : at;
    B.tl.set(el, { opacity: 1 }, at);
    B.tl.to(ws, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.8, stagger: st || 0.09, ease: 'power3.out' }, at);
  }
  // code: box fades in, then each line is typed (clip reveal, layout never shifts)
  function code(B, el, at, per) {
    if (typeof el === 'string') el = $(el);
    at = at === undefined ? B.t() : at;
    inn(B, el, at, { d: 0.6 });
    var lines = el.querySelectorAll('.ln');
    Array.prototype.forEach.call(lines, function (ln, i) {
      if (!ln._typer) ln._typer = Deck.typer(ln);
      B.tl.to(ln._typer, { p: 1, duration: per || 0.7, ease: 'none' }, at + 0.35 + i * ((per || 0.7) + 0.15));
    });
  }
  function hideScene(B, id, at) { out(B, '#' + id + ' > *', at); }

  /* ---------- Plickers timers (real seconds, restart when the beat is re-entered) ---------- */
  function timer(scene) {
    var el = $(scene + ' .timer'); Deck._timers = Deck._timers || {}; var num = el.querySelector('.tnum'), arc = el.querySelector('.arc'), st = { run: 0 }, start = null, shown = -1;
    Deck._timers[scene] = st;
    Deck.everyFrame(function (now) {
      var rem;
      if (!st.run) { start = null; rem = 60; }
      else { if (start === null) start = now; rem = Math.max(0, 60 - (now - start) / 1000); }
      var n = Math.ceil(rem);
      arc.style.strokeDashoffset = (597 * (1 - rem / 60)).toFixed(1);
      if (n !== shown) { shown = n; num.textContent = String(n); el.classList.toggle('done', st.run && rem <= 0); }
    });
    return st;
  }
  function question(B, n, notes) {
    var s = '#s-q' + n, T = timer(s), opts = $$(s + ' .opt'), ok = $(s + ' .ok-me');
    B.scene('Plickers · السؤال ' + n);
    morph(B, 'quad', { x: -600, y: -0, s: 0.95, o: 0.16, hue: 4, tilt: 0, spin: 0.05, face: 1 });
    bg(B, 4);
    var at = B.t();
    words(B, s + ' .qtext', at + 0.2);
    inn(B, s + ' .qbadge', at);
    if ($(s + ' .qcode')) code(B, s + ' .qcode', at + 0.5, 0.5);
    B.tl.set(s + ' .opts', { opacity: 1, y: 0, filter: 'blur(0px)' }, at + 1.1);
    inn(B, opts, at + 1.1, { st: 0.12 });
    inn(B, s + ' .timer', at + 1.2);
    B.tl.set(T, { run: 1 }, at + 1.6);
    cloud(B, { o: 0.24, wave: 0.6 }, 0.8, at + 1.6);
    B.beat('q' + n, notes.q + '\n' + notes.timer);
    var a2 = B.t();
    opts.forEach(function (o) { if (o !== ok) B.tl.to(o, { opacity: 0.28, duration: 0.6 }, a2); });
    B.tl.to(ok, { borderColor: '#6dffb8', backgroundColor: 'rgba(109,255,184,0.14)', scale: 1.03, duration: 0.7, ease: 'back.out(2)' }, a2);
    B.tl.to(ok.querySelector('b'), { backgroundColor: '#6dffb8', duration: 0.6 }, a2);
    B.tl.to(s + ' .timer', { opacity: 0.25, duration: 0.6 }, a2);
    inn(B, s + ' .ans', a2 + 0.2);
    cloud(B, { hue: 3, wave: 0, o: 0.2 }, 1, a2);
    B.beat('q' + n + '-answer', notes.ans);
    hideScene(B, 's-q' + n);
    B.tl.set(T, { run: 0 }, B.t() + 0.05);
  }

  function step(B, els, at) { // reveal a list one by one (they must already be prepared)
    B.tl.to(els, { opacity: 1, x: 0, y: 0, duration: 0.6, stagger: 0.3, ease: 'power3.out' }, at === undefined ? B.t() : at);
  }
  function guestIn(B, el, at) { B.tl.to(el, { opacity: 1, scale: 1, y: 0, duration: 0.7, ease: 'back.out(1.8)' }, at); }
  function guestOut(B, el, at) { B.tl.to(el, { opacity: 0, y: -120, scale: 0.8, duration: 0.6, ease: 'power2.in' }, at); }

  gsap.set('.guest', { opacity: 0, scale: 0.6, y: 60 });
  gsap.set(['.lock', '.nc i', '.nc em'], { opacity: 0 });
  gsap.set('.ist, .nrules > div, .pcard, .lc, .tri3 > div, .pr', { opacity: 0, x: 60 });
  gsap.set('.wcloud span', { opacity: 0, scale: 0.6 });
  gsap.set('.ann', { opacity: 0, x: -30 });

  Deck.start(function (B) {
    var a;
    /* ===== القوانين الصفية ===== */
    B.scene('القوانين الصفية');
    a = B.t();
    B.tl.to('#start-hint', { opacity: 0, duration: 0.4 }, a);
    morph(B, 'net', { x: -700, y: 40, s: 0.7, tilt: 0.3, spin: 0.08, hue: 3, o: 0.6 });
    inn(B, '#s-rules .kicker', a + 0.5);
    words(B, '#s-rules .h2', a + 0.7);
    B.tl.set('#s-rules .rules', { opacity: 1, y: 0, filter: 'blur(0px)' }, a + 1);
    gsap.set('#s-rules .rule', { opacity: 0, x: 60 });
    B.tl.to('#s-rules .rule', { opacity: 1, x: 0, duration: 0.6, stagger: 0.35, ease: 'power3.out' }, a + 1.1);
    B.beat('rules', 'القوانين الصفية: اقرئيها مع الطالبات، واطلبي من طالبة أن تقرأ القاعدة الأولى بصوت مرتفع. ذكّريهن بأن رفع بطاقة Plickers بالاتجاه الصحيح هو ما يجعل الإجابة تُحتسب.');
    hideScene(B, 's-rules');

    /* ===== العنوان ===== */
    B.scene('المتغيرات والثوابت');
    a = B.t();
    morph(B, 'chip', { x: -560, y: 40, s: 0.85, o: 1, hue: 0, tilt: 0.55, spin: 0.1 });
    inn(B, '#s-title .kicker', a + 0.6);
    words(B, '#s-title .h1', a + 0.8);
    words(B, '#s-title .sub', a + 1.4, 0.06);
    B.beat('title', 'عنوان الدرس: الدرس الثاني من وحدة البرمجة مع بايثون (الكتاب ص130). اطرحي السؤال: كيف يتذكّر الحاسب ما نعطيه؟ لا تجيبي الآن.');
    hideScene(B, 's-title');

    /* ===== التمهيد: فندق الذاكرة ===== */
    gsap.set('.hmap > div', { opacity: 0, x: 60 });
    gsap.set('#h-body', { backgroundImage: 'linear-gradient(180deg, rgb(43, 29, 14), rgb(22, 14, 6))' });
    B.scene('تمهيد: فندق الذاكرة');
    a = B.t();
    morph(B, 'hotel', { x: -350, y: 40, s: 1.25, tilt: 0.12, spin: 0.0, hue: 1, o: 0.12, face: 1 });
    bg(B, 2, a);
    inn(B, '#s-hotel .kicker', a + 0.4);
    words(B, '#h-t1', a + 0.6);
    inn(B, '#h-bld', a + 0.5, { d: 1.2 });
    words(B, '#h-rule', a + 1.4);
    B.beat('hotel', 'تخيّلن فندقًا من فنادق مكة المكرمة أو المدينة المنورة يستقبل ضيوف الرحمن. لكل غرفة لوحة باسمها لا تتغير، أما النزلاء فيتغيّرون كل موسم.\nأكّدي: هذه غرف مفردة، كل غرفة لنزيل واحد فقط.');
    a = B.t();
    guestIn(B, '#g10', a);
    B.beat('h-g10', 'وصل نزيل إلى غرفة score، قيمته 10. اسألي: أين يسكن الرقم 10؟ في الغرفة التي اسمها score.');
    a = B.t();
    words(B, '#hc1', a);
    guestOut(B, '#g10', a + 0.3);
    guestIn(B, '#g25', a + 0.8);
    B.beat('h-g25', 'قبل النقرة اسألي: وصل نزيل جديد اسمه 25 إلى الغرفة نفسها، فماذا يحدث للنزيل 10؟ (الغرفة مفردة: يغادر).\nفرق مهم عن الفندق الحقيقي: في الحاسب لا يذهب 10 إلى مكان آخر، بل يُمسح نهائيًا.');
    a = B.t();
    out(B, '#hc1', a);
    guestIn(B, '#gsara', a + 0.3);
    words(B, '#hc2', a + 0.6);
    B.beat('h-name', 'غرفة name نزيلتها نص: سارة. لاحظن «حقيبة» علامتي التنصيص: النص يدخل دائمًا بين علامتين.');
    a = B.t();
    out(B, '#hc2', a);
    guestIn(B, '#gpi', a + 0.3);
    B.tl.to('#h-lock', { opacity: 1, duration: 0.6 }, a + 0.9);
    words(B, '#hc3', a + 0.9);
    B.beat('h-pi', 'غرفة PI: نزيل دائم لا يغادر أبدًا، قيمته 3.14. سنعرف اسمه لاحقًا: الثابت.');
    a = B.t();
    out(B, ['#hc3', '#h-rule'], a);
    // the hotel becomes memory
    B.tl.to('#hs1', { opacity: 0, y: -30, duration: 0.6, ease: 'power2.in' }, a + 0.2);
    B.tl.to('#hs2', { opacity: 1, duration: 0.8 }, a + 0.7);
    B.tl.to('.hsign', { borderColor: '#6dffb8', backgroundColor: 'rgba(6, 34, 22, 0.9)', duration: 1 }, a + 0.5);
    B.tl.to('#h-body', { borderColor: 'rgba(109, 255, 184, 0.6)', backgroundImage: 'linear-gradient(180deg, rgb(13, 51, 36), rgb(7, 26, 18))', duration: 1.4 }, a + 0.5);
    B.tl.to('.hwins i', { backgroundColor: 'rgba(30, 30, 30, 0.95)', borderColor: 'rgba(109, 255, 184, 0.35)', borderRadius: 4, duration: 1, stagger: 0.04 }, a + 0.7);
    B.tl.to('#h-pins', { opacity: 1, duration: 1 }, a + 1.2);
    B.tl.to('#h-t1', { opacity: 0, duration: 0.5 }, a + 0.2);
    words(B, '#h-t2', a + 0.8);
    morph(B, 'chip', { x: -350, y: 380, s: 0.9, tilt: 0.9, spin: 0.0, hue: 3, o: 0.35, face: 1 });
    B.tl.set('#h-map', { opacity: 1, y: 0, filter: 'blur(0px)' }, a + 1.4);
    step(B, '#h-map > div', a + 1.5);
    B.beat('h-mem', 'التحوّل: الفندق في الحقيقة هو ذاكرة الحاسب. الغرفة = المتغير، ولوحة الغرفة = اسم المتغير، والنزيل = القيمة. اسم الغرفة ثابت والنزيل يتغيّر. اكتبي الثلاثية على السبورة لتعودي إليها طوال الدرس.');
    hideScene(B, 's-hotel');

    /* ===== لغز ===== */
    B.scene('لغز: من أين جاء 35؟');
    a = B.t();
    morph(B, 'ide', { x: -620, y: -330, s: 0.42, tilt: 0.25, spin: 0.08, hue: 0, o: 0.3, face: 1 });
    bg(B, 1, a);
    inn(B, '#s-puz .kicker', a + 0.3);
    code(B, '#pz-code', a + 0.5, 0.45);
    words(B, '#pz-q', a + 3);
    B.beat('puzzle', 'اكتبي هذا المقطع على جهازك أمامهن دون أي شرح. اسألي: ماذا سيظهر على الشاشة؟ تكتب كل طالبة توقّعها على ورقة.');
    a = B.t();
    out(B, '#pz-q', a);
    inn(B, '#pz-n', a + 0.4);
    words(B, '#pz-note', a + 1);
    cloud(B, { burst: 0.08, o: 0.6 }, 1, a + 0.4);
    B.beat('puzzle-35', 'شغّلي (F5). يظهر 35. اسألي: من أين جاء؟ لم نكتب 35 في أي مكان! اتركي السؤال مفتوحًا، وسنحلّه بعد قليل بجدول التتبع.');
    hideScene(B, 's-puz');

    /* ===== معايير النجاح ===== */
    B.scene('معايير النجاح');
    a = B.t();
    morph(B, 'target', { x: -520, y: 0, s: 0.95, tilt: 0.25, spin: 0.06, hue: 3, o: 0.8, burst: 0 });
    bg(B, 0, a);
    inn(B, '#s-crit .kicker', a + 0.4);
    words(B, '#s-crit .h2', a + 0.6);
    B.beat('crit', 'اقرئي معايير النجاح معهن، وسنعود إليها في بطاقة الخروج.');
    inn(B, '#cr1'); B.beat('crit-1', 'المعيار الأول: أميّز اسم المتغير الصحيح من الخاطئ.');
    inn(B, '#cr2'); B.beat('crit-2', 'المعيار الثاني: أتوقّع الناتج قبل التشغيل، مثل لغز 35.');
    inn(B, '#cr3'); B.beat('crit-3', 'المعيار الثالث: المتغير النصي والتعليق والثابت pi.');
    hideScene(B, 's-crit');

    /* ===== من دروسنا السابقة ===== */
    B.scene('من دروسنا السابقة');
    a = B.t();
    morph(B, 'chip', { x: 0, y: 420, s: 0.7, tilt: 0.9, spin: 0.05, hue: 0, o: 0.14 });
    inn(B, '#s-prior .kicker', a + 0.4);
    words(B, '#s-prior .h2', a + 0.5);
    inn(B, '#s-prior .prior', a + 0.8);
    B.beat('prior', 'اسألي: أين توجد هذه الذاكرة داخل الحاسب؟ تذكّرن درس أجهزة الحاسب.');
    step(B, '#pc1');
    B.beat('prior-ram', 'من درس أجهزة الحاسب (ص16): ذاكرة الوصول العشوائي RAM، وبياناتها تُفقد عند إيقاف الجهاز. لذلك تضيع قيم المتغيرات عند إغلاق البرنامج.');
    step(B, '#pc2');
    B.beat('prior-prog', 'من درس ما البرنامج؟ (ص121–129): المدخلات والمعالجة والمخرجات، ومثال الطول والعرض والمساحة، ومرحلة كتابة المقطع البرمجي. اليوم نكتب المقطع فعلًا ونحفظ المدخلات في متغيرات.');
    hideScene(B, 's-prior');

    /* ===== لغة بايثون ===== */
    B.scene('لغة بايثون');
    a = B.t();
    morph(B, 'helix', { x: 560, y: 120, s: 0.7, tilt: 0.32, spin: 0.1, hue: 0, o: 0.12, rot: 0 });
    bg(B, 1, a);
    inn(B, '#s-py .kicker', a + 0.3);
    words(B, '#s-py .h2', a + 0.5);
    B.tl.set('#py-cloud', { opacity: 1, y: 0, filter: 'blur(0px)' }, a + 0.8);
    B.tl.to('#py-cloud span', { opacity: 1, scale: 1, duration: 0.6, stagger: 0.2, ease: 'back.out(1.8)' }, a + 0.9);
    inn(B, '#py-hist', a + 2);
    B.beat('py-feat', 'مراجعة من الدرس الأول (ص121): بايثون لغة عالمية عالية المستوى مفتوحة المصدر وسهلة التعلم، وتُعد سهلة وممتعة للمبتدئين. ومفتوحة المصدر تعني أنها متاحة مجانًا. أنشأها جويدو فان روسوم عام 1991.');
    a = B.t();
    out(B, ['#py-hist'], a);
    B.tl.to('#py-cloud', { opacity: 0.35, scale: 0.8, x: -60, duration: 0.8 }, a);
    inn(B, '#py-hl', a + 0.3);
    B.beat('py-high', 'مهارة تفكير عليا: ما المقصود باللغات عالية المستوى؟ دعيهن يجبن ثم اكشفي (ص130): تستخدم كلمات من اللغة الاعتيادية مثل print و input، ولها كلمات خاصة مثل elif و def. وفيجوال بيسك وجافا سكريبت لغات عالية المستوى أيضًا.');
    hideScene(B, 's-py');

    /* ===== بيئة التطوير ===== */
    B.scene('فتح بيئة التطوير وإنشاء ملف');
    a = B.t();
    morph(B, 'ide', { x: -620, y: -330, s: 0.42, tilt: 0.15, spin: 0.0, hue: 0, o: 0.3, face: 1 });
    bg(B, 1, a);
    inn(B, '#s-idle .kicker', a + 0.3);
    B.tl.to('#s-idle .h2', { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.8 }, a + 0.5);
    inn(B, '#s-idle .isteps', a + 0.8);
    step(B, '#is1', a + 0.9);
    B.beat('idle-open', 'نفّذي على جهازك أمامهن: Start ثم Python 3.9 ثم IDLE. تظهر نافذة IDLE Shell (الكتاب ص130).\nإن لم يتوفر IDLE على الجهاز: موقع بديل لتشغيل بايثون من المتصفح، مثل الصدفة التفاعلية في موقع python.org/shell.');
    a = B.t();
    inn(B, '#id-win', a);
    B.tl.to('#mf', { backgroundColor: '#ffcf7a', duration: 0.3 }, a + 0.6);
    B.tl.to('#an1', { opacity: 1, x: 0, duration: 0.5 }, a + 0.7);
    B.tl.to('#ms', { backgroundColor: '#ffcf7a', duration: 0.3 }, a + 1.3);
    B.tl.to('#an2', { opacity: 1, x: 0, duration: 0.5 }, a + 1.4);
    B.tl.to('#md', { backgroundColor: '#ffcf7a', duration: 0.3 }, a + 2.0);
    B.tl.to('#an3', { opacity: 1, x: 0, duration: 0.5 }, a + 2.1);
    B.tl.to('#an4', { opacity: 1, x: 0, duration: 0.5 }, a + 2.8);
    B.beat('idle-menus', 'قوائم IDLE Shell (ص130): File لفتح البرامج والحفظ والطباعة · Shell لإعادة تعيين بيئة التعليمات البرمجية · Debug لتتبّع الأخطاء وتشخيصها · وبعد العلامة >>> نكتب. يمكن الكتابة هنا مباشرة، لكن لا يمكن تعديل ما نُفِّذ (ص131).');
    out(B, '#id-win', B.t());
    step(B, '#is2');
    B.beat('idle-new', 'File ثم New File: يفتح محرر النصوص. هنا نكتب ونعدّل ونحفظ، ونترك Shell للتشغيل فقط.');
    a = B.t();
    code(B, '#id-code', a, 0.8);
    step(B, '#is3', a + 0.6);
    B.beat('idle-save', 'اكتبي السطر، ثم File ثم Save باسم welcome.py (ص132).');
    a = B.t();
    step(B, '#is4', a);
    inn(B, '#id-out', a + 0.8);
    B.beat('idle-run', 'Run ثم Run Module أو F5. يظهر الناتج في IDLE Shell: مرحبًا بك في بايثون.');
    hideScene(B, 's-idle');

    /* ===== دالة الطباعة ===== */
    B.scene('دالة الطباعة print');
    a = B.t();
    var pTag = Deck.decode($('#p-tag'));
    B.tl.set('#p-tag', { opacity: 1, y: 0, filter: 'blur(0px)' }, a + 0.3);
    B.tl.to(pTag, { p: 1, duration: 0.9, ease: 'none' }, a + 0.3);
    words(B, '#p-rule', a + 0.9);
    inn(B, '#p-bi', a + 1.6);
    B.beat('print-rule', 'دالة الطباعة print من الدوال المدمجة في بايثون (ص133): تعرض على الشاشة، والنص يوضع داخل علامتي تنصيص.\nالدوال المدمجة يحدّدها بايثون مسبقًا ويستخدمها المبرمج مباشرة، ومنها print() و input() التي سنستخدمها في الدرس القادم.');
    a = B.t();
    inn(B, '#p-try', a);
    code(B, '#p-code', a + 0.2, 0.6);
    B.beat('print-try', '«جرّب بنفسك» من الكتاب ص133. اطلبي من طالبتين أن تمليا عليك السطرين، واكتبيهما كما تُمليان حرفيًا.');
    inn(B, '#p-out');
    B.beat('print-out', 'شغّلي. كل print تطبع في سطر جديد.');
    a = B.t();
    code(B, '#p-bug', a, 0.6);
    inn(B, '#p-err', a + 1);
    B.beat('print-bug', 'الخطأ المتعمّد: احذفي علامتي التنصيص وشغّلي، فتظهر SyntaxError. اسألي: لماذا لم يفهمها؟ بلا علامتي تنصيص يظن بايثون أن الكلام أسماء وليس نصًا.');
    hideScene(B, 's-print');

    /* ===== المتغيرات ===== */
    B.scene('المتغيرات');
    a = B.t();
    morph(B, 'hotel', { x: 0, y: 330, s: 0.4, tilt: 0.12, spin: 0.08, hue: 1, o: 0.12 });
    bg(B, 2, a);
    inn(B, '#s-var .kicker', a + 0.3);
    words(B, '#v-def', a + 0.5, 0.05);
    B.beat('var-def', 'تعريف الكتاب (ص134). اسألي: ما الكلمة في التعريف التي تشبه «النزيل يتغيّر»؟ (يمكن أن تتغيّر قيمته).');
    inn(B, '#v-num');
    B.beat('var-num', 'النوع الأول: المتغيرات العددية، وفيها أعداد صحيحة مثل 3 و 1200 وأعداد عشرية مثل 120.50.');
    inn(B, '#v-txt');
    B.beat('var-txt', 'النوع الثاني: المتغيرات النصية، وتُسمّى سلسلة نصية String كما في سكراتش. لاحظن علامتي التنصيص في كل نص.');
    hideScene(B, 's-var');

    /* ===== أسماء المتغيرات ===== */
    B.scene('أسماء المتغيرات');
    a = B.t();
    morph(B, 'tags', { x: -560, y: 0, s: 0.95, tilt: 0.1, spin: 0, rot: 0, hue: 3, o: 0.5, face: 1 });
    bg(B, 0, a);
    words(B, '#n-q', a + 0.4);
    B.beat('names-q', 'اسألي: هل تعرفين شيئًا حولك بلا اسم؟ دعيهن يحاولن. كل شيء له اسم نعرفه به وننادي به.');
    a = B.t();
    words(B, '#n-ayah', a, 0.18);
    inn(B, '#n-src', a + 1.2);
    cloud(B, { o: 0.7 }, 1, a);
    B.beat('names-ayah', 'اقرئي الآية (البقرة: 31). التسمية من أول العلم.\nثم اربطي: وفي الحاسب، كل قيمة نريد أن نعود إليها لاحقًا تحتاج اسمًا، كما لا نصل إلى النزيل إلا باسم غرفته.');
    a = B.t();
    out(B, ['#n-q', '#n-ayah', '#n-src'], a);
    cloud(B, { o: 0.1 }, 1, a);
    inn(B, '#n-k', a + 0.5);
    B.tl.set('#n-rules', { opacity: 1, y: 0, filter: 'blur(0px)' }, a + 0.6);
    step(B, '#n-rules > div', a + 0.7);
    B.beat('names-rules', 'شروط الاسم من الكتاب (ص135). مثال الفندق: إدارة الفندق لا تقبل أي لوحة.');
    a = B.t();
    B.tl.set('#n-chk', { opacity: 1, y: 0, filter: 'blur(0px)' }, a);
    gsap.set('#n-chk .nc', { opacity: 0, y: 30 });
    B.tl.to('#n-chk .nc', { opacity: 1, y: 0, duration: 0.6, stagger: 0.15 }, a + 0.1);
    B.beat('names-check', '«جرّب بنفسك» ص135: تكتب كل طالبة على ورقتها ✓ أو ✗ لكل اسم قبل الكشف.');
    B.tl.to('#n-chk .nc i, #n-chk .nc em', { opacity: 1, duration: 0.4, stagger: 0.12 }, B.t());
    B.beat('names-ans', 'الإجابات: 2AB خطأ لأنه يبدأ برقم · CourseName صحيح · GrAdE صحيح · True خطأ لأنه كلمة محجوزة.');
    inn(B, '#n-case');
    cloud(B, { o: 0 }, 0.8);
    B.beat('names-case', 'حالة الأحرف مهمة: age و Age و AGE ثلاثة متغيرات مختلفة. والكلمات المحجوزة تستعملها لغة البرمجة فعلًا، فلا نسمّي بها (معلومة ص135).');
    hideScene(B, 's-names');

    /* ===== السؤال 1 ===== */
    question(B, 1, {
      q: 'تقويم مرحلي 1 في Plickers. اقرئي السؤال فقط.',
      timer: 'المؤقت يعمل 60 ثانية. ترفع الطالبات البطاقات وتمسحينها بتطبيق Plickers.\nالمشتتات: A = لم تنتبه لشرط عدم البدء برقم · B = تظن المسافة مسموحة · D = لا تعرف الكلمات المحجوزة.\nالقرار: 80% فأكثر أكملي · من 50% إلى 80% تشرح طالبة لزميلاتها دقيقة · أقل من 50% أعيدي شروط اللوحة بمثال الفندق.',
      ans: 'الإجابة C: my_score. اطلبي من صاحبة إجابة صحيحة أن تصحّح الخيارات الثلاثة الأخرى.'
    });

    /* ===== تخصيص قيمة لمتغير ===== */
    B.scene('تخصيص قيمة لمتغير');
    a = B.t();
    morph(B, 'tags', { x: -560, y: -120, s: 0.6, tilt: 0.1, spin: 0, hue: 1, o: 0.08, face: 1 });
    bg(B, 2, a);
    var aTag = Deck.decode($('#a-tag'));
    B.tl.set('#a-tag', { opacity: 1, y: 0, filter: 'blur(0px)' }, a + 0.3);
    B.tl.to(aTag, { p: 1, duration: 0.6, ease: 'none' }, a + 0.3);
    words(B, '#a-rule', a + 0.7, 0.06);
    B.beat('assign-rule', 'علامة يساوي في البرمجة ليست كالرياضيات (ص135): x=15 تعني «ضعي 15 في الغرفة x». اقرئيها من اليمين إلى اليسار.');
    code(B, '#a-code', B.t(), 0.5);
    B.beat('assign-code', 'هذا مقطع اللغز نفسه. سنحلّه الآن سطرًا سطرًا.');
    a = B.t();
    inn(B, '#a-trace', a);
    gsap.set('#a-trace tbody tr', { opacity: 0, x: 40 });
    gsap.set('#a-trace .out', { opacity: 0 });
    B.tl.to('#a-trace tbody tr', { opacity: 1, x: 0, duration: 0.5, stagger: 0.4 }, a + 0.3);
    B.beat('assign-trace', 'جدول التتبع: بعد السطر 1 فيه x فقط، وبعد السطر 2 يُضاف y. اسألي قبل الكشف: ماذا يوضع في Total في السطر 3؟');
    a = B.t();
    B.tl.to('#a-trace .out', { opacity: 1, duration: 0.5 }, a);
    inn(B, '#a-out', a + 0.5);
    B.beat('assign-out', 'Total = 15 + 20 = 35، والسطر 4 يطبعها. حُلّ اللغز: الحاسب حسب القيمة من الغرف ووضعها في غرفة جديدة.');
    a = B.t();
    out(B, ['#a-code', '#a-trace', '#a-out', '#a-rule'], a);
    code(B, '#a-re', a + 0.5, 0.5);
    inn(B, '#a-room', a + 0.6);
    guestIn(B, '#ag10', a + 1);
    B.tl.to('#ag10', { opacity: 0, y: -120, scale: 0.8, duration: 0.5, ease: 'power2.in' }, a + 1.7);
    guestIn(B, '#ag25', a + 2.1);
    B.beat('assign-re', 'إعادة الإسناد: اسألي قبل التشغيل: ماذا سيُطبع؟ تذكّرن الغرفة المفردة.');
    inn(B, '#a-reout');
    B.beat('assign-re-out', 'يُطبع 25 فقط، فالقيمة 10 مُسحت. ومن هنا جاءت التسمية «متغير».');
    hideScene(B, 's-assign');

    /* ===== السؤال 2 ===== */
    question(B, 2, {
      q: 'تقويم مرحلي 2 في Plickers بعد الإسناد.',
      timer: 'المؤقت يعمل.\nالمشتتات: A = تظن أن القيمة الأولى تبقى · C = تجمع القيمتين · D = تظن أن المتغير يحتفظ بالقيمتين.\nمن اخترن D أو C ارجعي معهن إلى غرفة الفندق المفردة.',
      ans: 'الإجابة B: 8، لأن القيمة الجديدة تحلّ محل القديمة.'
    });

    /* ===== المتغيرات النصية ===== */
    B.scene('المتغيرات النصية');
    a = B.t();
    morph(B, 'tags', { x: -620, y: 0, s: 0.7, tilt: 0.1, spin: 0, hue: 3, o: 0, face: 1 });
    bg(B, 1, a);
    inn(B, '#s-text .kicker', a + 0.3);
    words(B, '#s-text .h2', a + 0.5);
    code(B, '#t-c1', a + 0.9, 0.5);
    B.beat('text-1', 'من الكتاب ص136. اسألي: ماذا سيُطبع؟');
    inn(B, '#t-o1');
    B.beat('text-1-out', 'يُطبع محمد: قيمة المتغير، لا اسمه.');
    a = B.t();
    code(B, '#t-c2', a, 0.6);
    inn(B, '#t-o2', a + 1);
    words(B, '#t-comma', a + 1.4);
    B.beat('text-2', 'الفاصلة تجمع نصًا ثابتًا مع متغير، فيظهر الناتج أوضح (ص136). اسألي: هل لاحظتن الاختلاف؟');
    a = B.t();
    out(B, '#t-comma', a);
    code(B, '#t-c3', a + 0.2, 0.5);
    inn(B, '#t-o3', a + 1);
    B.beat('text-bug', 'الخطأ المتعمّد: وضعنا name بين علامتي تنصيص فطُبعت كلمة name نفسها. علامتا التنصيص تحوّلان الاسم إلى نص.');
    hideScene(B, 's-text');

    /* ===== التعليقات ===== */
    B.scene('التعليقات');
    a = B.t();
    var cTag = Deck.decode($('#c-tag'));
    B.tl.set('#c-tag', { opacity: 1, y: 0, filter: 'blur(0px)' }, a + 0.3);
    B.tl.to(cTag, { p: 1, duration: 0.5, ease: 'none' }, a + 0.3);
    words(B, '#c-rule', a + 0.6);
    code(B, '#c-code', a + 1.2, 0.5);
    B.beat('comm', 'التعليقات (ص136): نكتبها بعد علامة # لنتذكّر ماذا يفعل المقطع إذا عدنا إليه، ويتجاهلها الحاسب. اسألي: كم سطرًا سيظهر؟');
    a = B.t();
    inn(B, '#c-out', a);
    words(B, '#c-note', a + 0.5);
    B.beat('comm-out', 'سطر واحد فقط، فالتعليقان لا يُنفَّذان.');
    hideScene(B, 's-comm');

    /* ===== السباق الثلاثي ===== */
    B.scene('مثال: لعبة السباق الثلاثي');
    a = B.t();
    morph(B, 'wheels', { x: -560, y: -230, s: 0.6, tilt: 0.05, spin: 0.0, rot: 0, hue: 0, o: 0.45, face: 1 });
    bg(B, 1, a);
    inn(B, '#s-tri .kicker', a + 0.3);
    words(B, '#s-tri .h2', a + 0.5);
    code(B, '#tr-code', a + 0.9, 0.35);
    B.beat('tri-code', 'مثال الكتاب ص134 وص137. السباق الثلاثي: سباحة ثم دراجة ثم جري. اسألي: ما المتغيرات هنا؟ وما التعليق؟');
    a = B.t();
    B.tl.set('#tr-3', { opacity: 1, y: 0, filter: 'blur(0px)' }, a);
    step(B, '#tr-3 > div', a + 0.1);
    B.beat('tri-vals', 'ثلاث غرف: 70 و 40 و 60. توقّعن المجموع قبل التشغيل.');
    a = B.t();
    inn(B, '#tr-n', a);
    var trN = Deck.counter($('#tr-n'), function (v) { return String(Math.round(v)); });
    gsap.set(trN, { v: 0 });
    B.tl.to(trN, { v: 170, duration: 1.4, ease: 'power2.out' }, a + 0.1);
    B.beat('tri-out', 'المجموع 170. يطبع بايثون الرقم ثم العبارة، بالترتيب المكتوب داخل print.');
    hideScene(B, 's-tri');

    /* ===== الثوابت ===== */
    B.scene('الثوابت');
    a = B.t();
    morph(B, 'disc', { x: -530, y: 40, s: 0.62, tilt: 0.0, spin: 0.0, rot: 0, hue: 4, o: 0.22, face: 1 });
    bg(B, 4, a);
    inn(B, '#s-const .kicker', a + 0.3);
    words(B, '#s-const .h2', a + 0.5);
    inn(B, '#k-lock', a + 0.9);
    B.beat('const', 'تذكّرن غرفة PI في الفندق؟ النزيل الدائم. الثابت متغير لا تتغير قيمته أبدًا (ص137).');
    a = B.t();
    words(B, '#k-rule', a, 0.05);
    code(B, '#k-code', a + 0.8, 0.6);
    B.beat('const-code', 'تُخزَّن الثوابت عادة في ملف منفصل عن المقطع الرئيس، فنستوردها: from math import pi يجلب pi من ملف الدوال الرياضية.');
    a = B.t();
    out(B, '#k-lock', a);
    inn(B, '#k-ind', a + 0.2);
    inn(B, '#k-out', a + 0.5);
    B.beat('const-out', 'الناتج 3.141592653589793 ثم العبارة. القيمة أدق من 3.14، ولن نكتبها بأيدينا كل مرة.');
    a = B.t();
    out(B, ['#k-h', '#k-rule', '#k-code', '#k-ind', '#k-out'], a);
    cloud(B, { x: 0, y: 470, s: 0.22, o: 0.2 }, 1.2, a);
    words(B, '#k-diff', a + 0.6);
    B.beat('const-diff', 'مهارة تفكير عليا: ما الفرق بين المتغير والثابت؟ دعيهن يجبن قبل الكشف.');
    a = B.t();
    B.tl.set('#k-dcols', { opacity: 1, y: 0, filter: 'blur(0px)' }, a);
    step(B, '#k-dcols .lc', a + 0.1);
    B.beat('const-diff-a', 'المتغير قيمته يمكن أن تتغيّر أثناء التنفيذ (مثل score)، والثابت قيمته لا تتغيّر أبدًا (مثل pi).');
    a = B.t();
    out(B, ['#k-diff', '#k-dcols'], a);
    words(B, '#k-life', a + 0.5);
    B.beat('life-q', 'اسألي ودعيهن يجبن قبل أي كشف: وفي حياتنا، ما الثابت الذي لا يتغير؟ وما المتغيّر؟ اكتبي إجاباتهن على السبورة.');
    a = B.t();
    B.tl.set('#k-cols', { opacity: 1, y: 0, filter: 'blur(0px)' }, a);
    step(B, '#k-cols .lc', a + 0.1);
    B.beat('life-a', 'اجمعي إجاباتهن: ثوابتنا ديننا الإسلامي وقيمنا ومبادئنا وحب وطننا والولاء له، لا تتغير مهما تغيرت الظروف. ومتغيّراتنا أعمارنا ومهاراتنا، وتطوّر التعليم في وطننا ضمن رؤية 2030، كقيمة المتغير.');
    hideScene(B, 's-const');

    /* ===== المهمة الجماعية ===== */
    B.scene('مهمة جماعية: لنطبق معًا');
    a = B.t();
    morph(B, 'net', { x: 0, y: 0, s: 1.7, tilt: 0.3, spin: 0.05, hue: 4, o: 0.2, rot: 0 });
    bg(B, 4, a);
    inn(B, '#s-task .kicker', a + 0.4);
    words(B, '#s-task .h2', a + 0.5);
    inn(B, '#s-task .tasks', a + 0.8);
    gsap.set('#s-task .tcard', { opacity: 0, y: 30 });
    B.tl.to('#s-task .tcard', { opacity: 1, y: 0, duration: 0.7, stagger: 0.15, ease: 'power3.out' }, a + 0.9);
    B.beat('task', 'تأخذ كل مجموعة بطاقة (لنطبق معًا ص138–139). الأدوار: قارئة، كاتبة، مدققة، متحدثة. 4 دقائق، ثم تملي المتحدثة الحل وأنتِ تكتبينه على جهازك وتشغّلينه.\nالدعم: بطاقة الغرف المرسومة لكتابة القيم. الإثراء: احسبي مساحة دائرة نصف قطرها 5 بالثابت pi.');
    a = B.t();
    B.tl.to('#s-task .tcard .a', { opacity: 1, duration: 0.5, stagger: 0.25 }, a);
    B.beat('task-answers', 'الإجابات: 1 print("اكتب رقمين") (الدالة input سندرسها في الدرس القادم) · 2 print(Num1, Num2) · 3 مثل myGrade=95 ثم print(myGrade) · 4 يطبع 50 ثم العبارة.');
    hideScene(B, 's-task');

    /* ===== السؤال 3 ===== */
    question(B, 3, {
      q: 'التقويم الختامي في Plickers: يجمع النص والمتغير.',
      timer: 'المؤقت يعمل.\nالمشتتات: A = لا تميّز اسم المتغير بين علامتي تنصيص · C = تظن أن علامتي التنصيص تُطبعان · D = تظن أن المقطع خطأ.',
      ans: 'الإجابة B: name، لأنها بين علامتي تنصيص فصارت نصًا.'
    });

    /* ===== بطاقة الخروج ===== */
    B.scene('بطاقة الخروج');
    a = B.t();
    morph(B, 'hotel', { x: 0, y: 0, s: 0.9, tilt: 0.12, spin: 0.05, hue: 0, o: 0.15 });
    bg(B, 0, a);
    inn(B, '#s-exit .kicker', a + 0.4);
    words(B, '#s-exit .h2', a + 0.5);
    inn(B, '#s-exit .exits', a + 0.8);
    gsap.set('#s-exit .ecard', { opacity: 0, y: 30 });
    B.tl.to('#s-exit .ecard', { opacity: 1, y: 0, duration: 0.7, stagger: 0.2, ease: 'power3.out' }, a + 0.9);
    B.beat('exit', 'ورقة فردية، 4 دقائق. التمكّن = سؤالان من 3.\nمفتاح التصحيح: (1) first_name فقط · (2) 15 · (3) from math import pi\nالواجب: تدريب 2 ص139، ثم مقطع يخزّن اسمك وعمرك في متغيرين ويطبعهما مع عبارة توضيحية.');
  });
})();
