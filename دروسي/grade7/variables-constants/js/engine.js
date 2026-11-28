/* Engine: beats, navigation, keys, overlays, presenter link.
 * The whole show is one paused GSAP timeline. A beat is a stop that waits for a click.
 * Authoring lives in deck.js via Deck.start(function (B) { ... }).
 */
(function () {
  'use strict';
  var params = new URLSearchParams(location.search);
  var MODE = params.get('mode') || 'show';        // show | mirror | preview | thumb
  // phones and tablets get the light version automatically (fewer dots, no blur filters, no grain); ?full forces the full one
  var TOUCH = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  var LITE = params.has('lite') || (TOUCH && !params.has('full'));
  if (LITE) document.documentElement.classList.add('lite');
  // phones: no WebGL background at all (iPhone Safari runs out of memory otherwise); ?full forces it back
  var PHONE = LITE && TOUCH && Math.min(screen.width, screen.height) < 700 && !params.has('full');
  if (PHONE) document.documentElement.classList.add('phone');
  // light version: never promote elements to 3D layers (each one costs GPU memory on iOS)
  if (LITE) gsap.config({ force3D: false });
  var EMBED = MODE !== 'show';
  document.documentElement.classList.add('mode-' + MODE);

  var Deck = (window.Deck = window.Deck || {});
  Deck.mode = MODE; Deck.lite = LITE; Deck.phone = PHONE;
  Deck.extras = Deck.extras || []; Deck.slots = Deck.slots || {};
  // keep real time even when frames are slow (phones, background tabs): never stretch animations
  gsap.ticker.lagSmoothing(0);
  var tl = gsap.timeline({ paused: true });
  Deck.tl = tl;
  var beats = [], scenes = [];
  Deck.beats = beats; Deck.scenes = scenes;

  var $ = function (s) { return document.querySelector(s); };

  /* ---------------- watchers ---------------- */
  var watchers = [], frameFns = [];
  Deck.watch = function (obj, fn) { watchers.push({ obj: obj, fn: fn, last: null }); return obj; };
  Deck.everyFrame = function (fn) { frameFns.push(fn); };
  function sig(o) { var s = ''; for (var k in o) { var v = o[k]; s += k + ':' + (typeof v === 'number' ? v.toFixed(4) : String(v)) + '|'; } return s; }
  function runWatchers() { for (var i = 0; i < watchers.length; i++) { var w = watchers[i], s = sig(w.obj); if (s !== w.last) { w.last = s; w.fn(w.obj); } } }
  function frame(now) {
    runWatchers();
    for (var i = 0; i < frameFns.length; i++) frameFns[i](now);
    if (window.Particles) Particles.render(now);
    requestAnimationFrame(frame);
  }

  /* ---------------- helpers ---------------- */
  var AR = /[؀-ۿ]/;
  // Split into words (never letters for Arabic: keeps letter joining intact). Latin words too.
  Deck.split = function (el) {
    if (el._words) return el._words;
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (tn) {
      var parts = tn.nodeValue.split(/(\s+)/), frag = document.createDocumentFragment();
      parts.forEach(function (p) {
        if (!p) return;
        if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(p));
        else { var sp = document.createElement('span'); sp.className = 'w'; sp.textContent = p; frag.appendChild(sp); }
      });
      tn.parentNode.replaceChild(frag, tn);
    });
    el._words = el.querySelectorAll('.w');
    return el._words;
  };
  // Typer: reveals by clip-path, never changes layout. Returns a state {p:0..1}.
  Deck.typer = function (el) {
    var st = { p: 0 }, ltr = getComputedStyle(el).direction === 'ltr';
    return Deck.watch(st, function () {
      var c = (1 - st.p) * 100;
      el.style.clipPath = ltr ? 'inset(-10% ' + c + '% -10% 0)' : 'inset(-10% 0 -10% ' + c + '%)';
    });
  };
  // Decode: Latin scramble, Arabic word-blur reveal. Returns state {p}.
  Deck.decode = function (el) {
    var final = el.textContent, st = { p: 0 }, G = '!<>-_/[]{}=+*^?#01';
    if (AR.test(final)) {
      var ws = Deck.split(el);
      return Deck.watch(st, function () {
        for (var i = 0; i < ws.length; i++) { var k = Math.max(0, Math.min(1, st.p * ws.length - i)); ws[i].style.opacity = k; ws[i].style.filter = 'blur(' + (1 - k) * 8 + 'px)'; }
      });
    }
    return Deck.watch(st, function () {
      var n = Math.floor(st.p * final.length), out = final.slice(0, n);
      for (var i = n; i < final.length; i++) out += st.p > 0 && final[i] !== ' ' ? G[(i * 7 + Math.floor(st.p * 40)) % G.length] : (st.p > 0 ? ' ' : '');
      el.textContent = st.p >= 1 ? final : out;
    });
  };
  Deck.counter = function (el, format) {
    var st = { v: 0 };
    return Deck.watch(st, function () { el.textContent = format ? format(st.v) : String(Math.round(st.v)); });
  };

  /* ---------------- builder ---------------- */
  var cur = -1;
  var B = {
    tl: tl,
    scene: function (title) { scenes.push({ title: title, beats: [] }); cur = scenes.length - 1; },
    beat: function (name, notes) {
      var t = tl.duration();
      if (beats.length && t - beats[beats.length - 1].time < 0.05) { tl.to({}, { duration: 0.05 }); t = tl.duration(); }
      var b = { name: name, notes: notes || '', time: t, scene: cur, index: beats.length };
      beats.push(b); scenes[cur].beats.push(b.index);
    },
    t: function () { return tl.duration(); },
    slot: function (name) { if (Deck.slots[name]) Deck.slots[name](B); }
  };

  Deck.start = function (build) {
    B.scene('البداية');
    B.beat('start', 'شاشة البداية. اضغطي للبدء.');
    build(B);
    Deck.extras.forEach(function (fn) { fn(B); });
    boot();
  };

  /* ---------------- stage scaling ---------------- */
  var stage, canvas, scale = 1;
  function fit() {
    var w = innerWidth, h = innerHeight;
    scale = Math.min(w / 1920, h / 1080);
    stage.style.transform = 'translate(' + (w - 1920 * scale) / 2 + 'px,' + (h - 1080 * scale) / 2 + 'px) scale(' + scale + ')';
    var dpr = Math.min(window.devicePixelRatio || 1, LITE || EMBED ? 1 : 1.5);
    var cw = Math.round(1920 * scale * dpr), ch = Math.round(1080 * scale * dpr);
    if (MODE === 'thumb') { cw = 1920; ch = 1080; }
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  }

  /* ---------------- navigation ---------------- */
  var idx = 0, anim = null, blank = '', presenter = null;
  function clamp(i) { return Math.max(0, Math.min(beats.length - 1, i)); }
  function setIdx(i) {
    idx = i;
    if (MODE === 'show') { try { history.replaceState(null, '', '#' + encodeURIComponent(beats[i].name)); } catch (e) { } }
    updateUI(); sendState();
  }
  function finish() { if (anim) { var a = anim; anim = null; a.progress(1); a.kill(); } }
  function hardSet(i) { finish(); i = clamp(i); tl.time(beats[i].time, false); runWatchers(); setIdx(i); }
  function jump(i) {
    i = clamp(i); finish();
    if (MODE !== 'show') { hardSet(i); return; }
    var f = $('#flash');
    gsap.killTweensOf(f);
    gsap.to(f, { opacity: 1, duration: 0.14, ease: 'power1.in', onComplete: function () { hardSet(i); gsap.to(f, { opacity: 0, duration: 0.3, delay: 0.05 }); } });
  }
  function playTo(i) {
    i = clamp(i); if (i === idx && !anim) return;
    finish();
    var target = beats[i].time, from = tl.time(), fwd = target >= from;
    var dur = Math.abs(target - from) / (fwd ? 1 : 1.8);
    setIdx(i);
    anim = gsap.to(tl, { time: target, duration: dur, ease: 'none', onComplete: function () { anim = null; } });
  }
  function go(i) { i = clamp(i); if (Math.abs(i - idx) > 1) jump(i); else playTo(i); }
  function next() { if (restoreBlank()) return; finish(); if (idx < beats.length - 1) playTo(idx + 1); }
  function back() { if (restoreBlank()) return; finish(); if (idx > 0) playTo(idx - 1); }
  Deck.next = next; Deck.back = back; Deck.go = go;
  Deck.index = function () { return idx; };

  function setBlank(kind) {
    var el = $('#blank');
    blank = blank === kind ? '' : kind;
    el.className = blank;
    gsap.to(el, { opacity: blank ? 1 : 0, duration: 0.35 });
    sendState();
  }
  function restoreBlank() { if (blank) { setBlank(blank); return true; } return false; }

  /* ---------------- UI ---------------- */
  function pageOf(i) { return beats[i] ? beats[i].scene : 0; }
  function updateUI() {
    var p = pageOf(idx), pn = $('#pageno');
    if (pn) pn.textContent = p > 0 ? String(p) : '';
    var pr = $('#progress i'); if (pr) pr.style.transform = 'scaleX(' + (beats.length > 1 ? idx / (beats.length - 1) : 0) + ')';
    if (overviewOpen) markOverview();
  }

  var digits = '', digitTimer = null;
  function showJump() {
    var j = $('#jumpbox');
    j.textContent = digits ? 'انتقال إلى صفحة ' + digits : '';
    j.style.opacity = digits ? 1 : 0;
  }
  function jumpPage(p) {
    p = parseInt(p, 10); if (isNaN(p)) return;
    if (p === 0) { go(0); return; }
    var sc = scenes[p]; if (!sc || !sc.beats.length) return;
    go(sc.beats[0]);
  }

  /* overlays */
  var overviewOpen = false, ovSel = 0;
  function toggle(id, on) {
    var el = $(id), show = on === undefined ? !el.classList.contains('on') : on;
    el.classList.toggle('on', show);
    if (id === '#overview') { overviewOpen = show; if (show) buildOverview(); }
  }
  function anyOverlay() { return $('#help').classList.contains('on') || overviewOpen; }
  function buildOverview() {
    var ov = $('#overview'), th = window.THUMBS || {}, html = '<div class="ov-head">نظرة عامة · الأسهم للتنقل · Enter للانتقال · Esc للإغلاق</div>';
    scenes.forEach(function (sc, si) {
      html += '<section><h3><b>' + si + '</b> ' + sc.title + ' <em>' + sc.beats.length + ' نقرة</em></h3><div class="ov-grid">';
      sc.beats.forEach(function (bi) {
        var b = beats[bi], img = th[b.name];
        html += '<button class="tile" data-i="' + bi + '">' + (img ? '<img src="' + img + '" alt="">' : '<span class="nothumb">' + b.name + '<small>لا توجد صورة — شغّلي tools/make-thumbnails</small></span>') + '<i>' + (bi) + ' · ' + b.name + '</i></button>';
      });
      html += '</div></section>';
    });
    ov.innerHTML = html;
    ovSel = idx; markOverview();
    ov.querySelectorAll('.tile').forEach(function (t) { t.addEventListener('click', function (e) { e.stopPropagation(); var i = +t.dataset.i; toggle('#overview', false); go(i); }); });
  }
  function markOverview() {
    var ts = document.querySelectorAll('#overview .tile');
    ts.forEach(function (t) { var i = +t.dataset.i; t.classList.toggle('cur', i === idx); t.classList.toggle('sel', i === ovSel); });
    var s = document.querySelector('#overview .tile.sel'); if (s) s.scrollIntoView({ block: 'nearest' });
  }
  function ovMove(d) { ovSel = clamp(ovSel + d); markOverview(); }
  function ovCols() { var g = document.querySelector('#overview .ov-grid'); if (!g) return 4; return Math.max(1, getComputedStyle(g).gridTemplateColumns.split(' ').length); }

  var keytest = false;
  function logKey(k, what) {
    if (!keytest) return;
    var box = $('#keytest');
    var row = document.createElement('div'); row.innerHTML = '<b>' + k + '</b> → ' + what;
    box.insertBefore(row, box.firstChild);
    while (box.children.length > 6) box.removeChild(box.lastChild);
  }

  function fullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(function () { });
    else document.exitFullscreen && document.exitFullscreen();
  }

  function openPresenter() {
    presenter = window.open('presenter.html', 'deck-presenter', 'width=1400,height=860');
  }

  /* ---------------- input ---------------- */
  function onKey(e) {
    if (EMBED) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    var k = e.key, act = 'غير مربوط';
    if (overviewOpen) {
      var cols = ovCols();
      if (k === 'Escape' || k === 'g' || k === 'G' || k === 'o' || k === 'O') { toggle('#overview', false); act = 'إغلاق'; }
      else if (k === 'ArrowLeft' || k === 'PageDown') { ovMove(1); act = 'التالي'; }
      else if (k === 'ArrowRight' || k === 'PageUp') { ovMove(-1); act = 'السابق'; }
      else if (k === 'ArrowDown') { ovMove(cols); act = 'تحت'; }
      else if (k === 'ArrowUp') { ovMove(-cols); act = 'فوق'; }
      else if (k === 'Enter' || k === ' ') { toggle('#overview', false); go(ovSel); act = 'انتقال'; }
      e.preventDefault(); logKey(k, act); return;
    }
    if (/^[0-9]$/.test(k)) {
      digits += k; showJump(); clearTimeout(digitTimer); digitTimer = setTimeout(function () { digits = ''; showJump(); }, 3000);
      logKey(k, 'رقم'); e.preventDefault(); return;
    }
    switch (k) {
      case 'Enter':
        if (digits) { jumpPage(digits); digits = ''; showJump(); act = 'انتقال لصفحة'; } else { next(); act = 'التالي'; }
        break;
      case 'ArrowRight': case 'ArrowDown': case 'PageDown': case ' ': case 'n': case 'N':
        next(); act = 'التالي'; break;
      case 'ArrowLeft': case 'ArrowUp': case 'PageUp': case 'Backspace':
        back(); act = 'السابق'; break;
      case 'f': case 'F': case 'F5': fullscreen(); act = 'ملء الشاشة'; break;
      case 'b': case 'B': case '.': setBlank('black'); act = 'شاشة سوداء'; break;
      case 'w': case 'W': case ',': setBlank('white'); act = 'شاشة بيضاء'; break;
      case 'p': case 'P': openPresenter(); act = 'عرض المقدّمة'; break;
      case 'g': case 'G': case 'o': case 'O': toggle('#overview'); act = 'نظرة عامة'; break;
      case 'Home': go(0); act = 'البداية'; break;
      case 'End': go(beats.length - 1); act = 'النهاية'; break;
      case 'h': case 'H': case '?': toggle('#help'); act = 'المساعدة'; break;
      case 'd': case 'D': keytest = !keytest; $('#keytest').classList.toggle('on', keytest); act = 'فاحص المفاتيح'; break;
      case 'l': case 'L': $('#progress').classList.toggle('on'); act = 'خط التقدّم'; break;
      case 'Escape':
        if (anyOverlay()) { toggle('#help', false); toggle('#overview', false); act = 'إغلاق'; } else act = 'لا شيء';
        break;
      default: logKey(k, act); return;
    }
    e.preventDefault(); logKey(k, act);
  }

  var idleT = null;
  function wake() { document.body.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(function () { document.body.classList.add('idle'); }, 2000); }

  /* ---------------- presenter link ---------------- */
  function sendState() {
    if (MODE !== 'show' || !presenter) return;
    try {
      presenter.postMessage({
        app: 'deck', type: 'state', idx: idx, blank: blank,
        beats: beats.map(function (b) { return { name: b.name, notes: b.notes, scene: b.scene }; }),
        scenes: scenes.map(function (s) { return s.title; })
      }, '*');
    } catch (e) { presenter = null; }
  }
  function onMessage(e) {
    var d = e.data || {}; if (d.app !== 'deck') return;
    if (MODE === 'show') {
      presenter = e.source;
      if (d.type === 'hello') sendState();
      else if (d.type === 'cmd') {
        if (d.cmd === 'next') next(); else if (d.cmd === 'back') back();
        else if (d.cmd === 'black') setBlank('black'); else if (d.cmd === 'white') setBlank('white');
        else if (d.cmd === 'go') go(d.i);
      }
    } else if (MODE === 'mirror' || MODE === 'preview') {
      if (d.type === 'goto') {
        var i = clamp(MODE === 'preview' ? d.i + 1 : d.i);
        if (d.animate && Math.abs(i - idx) === 1) playTo(i); else hardSet(i);
        document.body.classList.toggle('pv-black', MODE === 'mirror' && d.blank === 'black');
        document.body.classList.toggle('pv-white', MODE === 'mirror' && d.blank === 'white');
      }
    }
  }

  /* ---------------- boot ---------------- */
  function waitAssets(cb) {
    var done = false, fin = function () { if (!done) { done = true; cb(); } };
    var fontP = new Promise(function (r) { if (document.fonts && document.fonts.ready) document.fonts.ready.then(r); else r(); setTimeout(r, 5000); });
    var imgs = Array.prototype.slice.call(document.images).filter(function (im) { return !im.closest('#overview'); });
    var imgP = Promise.all(imgs.map(function (im) { return im.complete ? 1 : new Promise(function (r) { im.onload = im.onerror = r; }); }));
    var imgT = new Promise(function (r) { setTimeout(r, 8000); });
    Promise.all([fontP, Promise.race([imgP, imgT])]).then(fin);
    setTimeout(fin, 9000);
  }

  function boot() {
    stage = $('#stage'); canvas = $('#cloud');
    fit(); addEventListener('resize', fit);
    var count = MODE === 'mirror' || MODE === 'preview' ? 6000 : (LITE ? (TOUCH ? 5000 : 9000) : 30000);
    if (PHONE) count = 0;
    if (window.Particles && count) { Particles.boost = count < 10000 ? 1.8 : 1; Particles.init(canvas, count); }
    // fonts must be in before word-splitting measures anything
    waitAssets(function () {
      tl.time(0); runWatchers();
      var h = decodeURIComponent((location.hash || '').slice(1)), start = 0;
      if (h && MODE === 'show') beats.forEach(function (b, i) { if (b.name === h) start = i; });
      hardSet(start);
      requestAnimationFrame(frame);
      gsap.to('#loader', { opacity: 0, duration: 0.6, onComplete: function () { var l = $('#loader'); if (l) l.style.display = 'none'; } });
      if (MODE === 'mirror' || MODE === 'preview') { try { parent.postMessage({ app: 'deck', type: 'ready', mode: MODE }, '*'); } catch (e) { } }
      window.__deckReady = true;
    });
    addEventListener('message', onMessage);
    if (!EMBED) {
      addEventListener('keydown', onKey, true);
      addEventListener('pointerdown', function (e) {
        if (e.target.closest && e.target.closest('#overview, #help')) return;
        if (anyOverlay()) return;
        // touch: tap the left quarter to go back, anywhere else to go forward
        if (e.pointerType === 'touch') { if (e.clientX < innerWidth * 0.25) back(); else next(); return; }
        if (e.button === 0) next(); else if (e.button === 2) back();
      });
      addEventListener('contextmenu', function (e) { e.preventDefault(); });
      addEventListener('mousemove', wake); wake();
      $('#help').addEventListener('mousedown', function () { toggle('#help', false); });
    }
  }

  /* ---------------- hooks for tools (snapshot maker / checks) ---------------- */
  window.__deck = {
    count: function () { return beats.length; },
    dump: function () { return beats.map(function (b) { return { name: b.name, notes: b.notes, scene: b.scene }; }); },
    names: function () { return beats.map(function (b) { return b.name; }); },
    pages: function () { return scenes.map(function (s, i) { return { page: i, title: s.title, beats: s.beats.map(function (b) { return beats[b].name; }) }; }); },
    set: function (i) { hardSet(i); },
    play: function (i) { return new Promise(function (res) { playTo(i); var w = function () { if (!anim) res(); else setTimeout(w, 50); }; w(); }); },
    sig: function () {
      runWatchers();
      var out = [];
      document.querySelectorAll('#scenes *').forEach(function (el) {
        var cs = getComputedStyle(el);
        out.push((+cs.opacity).toFixed(2) + cs.transform.replace(/(\d+\.\d{2})\d+/g, '$1') + (el.style.clipPath || '') + (el.classList.contains('w') ? '' : el.textContent.length));
      });
      var s = window.Particles ? Particles.state : {};
      out.push(s.from + s.to + (+s.m).toFixed(2) + (+s.x).toFixed(0) + (+s.o).toFixed(2) + (+s.hue).toFixed(2) + (+s.s).toFixed(2));
      return out.join(';');
    }
  };
})();
