/* Sirjee: local preview site. No trackers, no network calls. */
(function () {
  'use strict';

  var cfg = window.SIRJEE_CONFIG || {};
  var doc = document;
  var root = doc.documentElement;
  var mq = function (q) { return window.matchMedia ? window.matchMedia(q).matches : false; };
  var reduceMotion = mq('(prefers-reduced-motion: reduce)');
  var finePointer = mq('(pointer: fine)');

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function get(path) {
    return path.split('.').reduce(function (o, k) { return o != null && o[k] != null ? o[k] : undefined; }, cfg);
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function observe(els, cb, opts) {
    if (!('IntersectionObserver' in window)) { els.forEach(function (el) { cb(el, true); }); return null; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { cb(en.target, en.isIntersecting, io); });
    }, opts || {});
    els.forEach(function (el) { io.observe(el); });
    return io;
  }

  /* ---------- 1. Content from config ---------- */
  $$('[data-cfg]').forEach(function (el) {
    var v = get(el.getAttribute('data-cfg'));
    if (v === undefined || String(v).trim() === '') {
      el.textContent = '';
      var chip = doc.createElement('span');
      chip.className = 'pending';
      chip.textContent = el.getAttribute('data-pending') || 'Pending verification';
      el.appendChild(chip);
    } else {
      el.textContent = v;
    }
  });
  $$('[data-cfg-href]').forEach(function (el) {
    var v = get(el.getAttribute('data-cfg-href'));
    if (v) { el.setAttribute('href', v); }
    else { el.removeAttribute('href'); el.setAttribute('title', 'Pending'); el.setAttribute('aria-disabled', 'true'); }
  });
  var apk = get('app.file'), apkName = get('app.fileName');
  $$('[data-download]').forEach(function (a) {
    if (apk) a.setAttribute('href', apk);
    if (apkName) a.setAttribute('download', apkName);
  });
  if (cfg.draft === false) $$('[data-draft-only]').forEach(function (el) { el.parentNode.removeChild(el); });
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- 2. Age gate ---------- */
  var gate = $('[data-gate]');
  var behindGate = $$('.skip, .draft-bar, .site-header, main, .footer');
  function setInert(on) { behindGate.forEach(function (el) { if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert'); }); }
  if (gate) {
    var yes = $('[data-gate-yes]', gate), no = $('[data-gate-no]', gate), msg = $('[data-gate-msg]', gate);
    if (root.classList.contains('gate-open')) {
      setInert(true);
      setTimeout(function () { if (yes) yes.focus(); }, 60);
    }
    if (yes) yes.addEventListener('click', function () {
      root.classList.remove('gate-open');
      setInert(false);
      try { sessionStorage.setItem('sj-age', 'ok'); } catch (e) { /* storage blocked: gate shows again next visit */ }
    });
    if (no) no.addEventListener('click', function () {
      if (msg) msg.hidden = false;
      yes.disabled = true; no.disabled = true;
    });
    gate.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = $$('button:not([disabled])', gate);
      if (!f.length) { e.preventDefault(); return; }
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* ---------- 3. Header ---------- */
  var header = $('[data-header]');
  function onScroll() { if (header) header.classList.toggle('is-scrolled', window.scrollY > 24); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 4. Guilloche (banknote-style line work) ---------- */
  function wavePoints(s, copy, scale) {
    var ph = (copy / s.copies) * Math.PI * 2 / (s.div || 1);
    var pts = new Float32Array((s.steps + 1) * 2);
    for (var i = 0; i <= s.steps; i++) {
      var t = (i / s.steps) * Math.PI * 2;
      var r = s.rho + s.amp * Math.sin(s.n * t + ph) + (s.amp2 ? s.amp2 * Math.sin(s.n2 * t - ph) : 0);
      pts[i * 2] = r * Math.cos(t) * scale;
      pts[i * 2 + 1] = r * Math.sin(t) * scale;
    }
    return pts;
  }

  var CANVAS_PRESETS = {
    hero: [
      { rho: 440, amp: 20, n: 54, copies: 9, steps: 900, color: '#C9A35B', alpha: .32 },
      { rho: 352, amp: 30, n: 36, copies: 12, steps: 720, amp2: 6, n2: 108, color: '#C9A35B', alpha: .26 },
      { rho: 232, amp: 70, n: 18, copies: 14, steps: 560, div: 2, color: '#F2A33A', alpha: .2 },
      { rho: 112, amp: 48, n: 10, copies: 10, steps: 360, color: '#E2C58C', alpha: .28 }
    ],
    finale: [
      { rho: 452, amp: 24, n: 60, copies: 10, steps: 960, color: '#C9A35B', alpha: .26 },
      { rho: 330, amp: 40, n: 24, copies: 12, steps: 640, div: 2, color: '#F2A33A', alpha: .18 },
      { rho: 200, amp: 26, n: 40, copies: 10, steps: 640, color: '#C9A35B', alpha: .24 }
    ]
  };

  function drawGuilloche(canvas, animate) {
    var specs = CANVAS_PRESETS[canvas.getAttribute('data-guilloche')];
    var size = canvas.clientWidth;
    if (!specs || !size) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, (size * dpr) / 2, (size * dpr) / 2);
    var density = window.innerWidth < 700 ? .6 : 1;
    var scale = size / 1000, paths = [];
    specs.forEach(function (s) {
      var copies = Math.max(4, Math.round(s.copies * density));
      var spec = Object.assign({}, s, { copies: copies });
      for (var c = 0; c < copies; c++) paths.push({ pts: wavePoints(spec, c, scale), color: s.color, alpha: s.alpha });
    });
    function draw(p) {
      ctx.clearRect(-size / 2, -size / 2, size, size);
      ctx.lineWidth = .7;
      for (var k = 0; k < paths.length; k++) {
        var P = paths[k], n = P.pts.length / 2, upto = Math.max(2, Math.ceil(n * p));
        ctx.strokeStyle = P.color;
        ctx.globalAlpha = P.alpha;
        ctx.beginPath();
        ctx.moveTo(P.pts[0], P.pts[1]);
        for (var i = 1; i < upto; i++) ctx.lineTo(P.pts[i * 2], P.pts[i * 2 + 1]);
        ctx.stroke();
      }
    }
    if (!animate || reduceMotion) { draw(1); return; }
    var start = null, dur = 2600;
    (function frame(ts) {
      if (start === null) start = ts;
      var p = Math.min(1, (ts - start) / dur);
      draw(1 - Math.pow(1 - p, 3));
      if (p < 1) requestAnimationFrame(frame);
    })(performance.now());
  }

  var canvases = $$('canvas[data-guilloche]');
  var drawnOnce = typeof WeakSet === 'function' ? new WeakSet() : null;
  observe(canvases, function (el, visible, io) {
    if (!visible) return;
    drawGuilloche(el, true);
    if (drawnOnce) drawnOnce.add(el);
    if (io) io.unobserve(el);
  }, { rootMargin: '200px 0px' });
  var lastW = window.innerWidth, resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (Math.abs(window.innerWidth - lastW) < 40) return;
      lastW = window.innerWidth;
      canvases.forEach(function (c) { if (!drawnOnce || drawnOnce.has(c)) drawGuilloche(c, false); });
    }, 250);
  });

  var SVG_PRESETS = {
    mini: [
      { rho: 80, amp: 10, n: 18, copies: 8, steps: 360, color: '#DD7A1E', alpha: .34 },
      { rho: 46, amp: 18, n: 8, copies: 8, steps: 240, color: '#C9A35B', alpha: .4 }
    ],
    card: [
      { rho: 84, amp: 8, n: 24, copies: 8, steps: 360, color: '#C9A35B', alpha: .5 },
      { rho: 50, amp: 20, n: 10, copies: 8, steps: 240, color: '#F2A33A', alpha: .32 }
    ],
    seal: [
      { rho: 86, amp: 6, n: 30, copies: 6, steps: 360, color: 'currentColor', alpha: .75 },
      { rho: 62, amp: 14, n: 14, copies: 8, steps: 300, color: 'currentColor', alpha: .5 }
    ],
    ticket: [
      { rho: 88, amp: 8, n: 36, copies: 8, steps: 420, color: '#DD7A1E', alpha: .28 },
      { rho: 60, amp: 22, n: 14, copies: 10, steps: 360, color: '#C9A35B', alpha: .36 },
      { rho: 28, amp: 12, n: 8, copies: 8, steps: 200, color: '#DD7A1E', alpha: .3 }
    ]
  };
  var SVGNS = 'http://www.w3.org/2000/svg';
  $$('svg[data-guilloche-svg]').forEach(function (svg) {
    var specs = SVG_PRESETS[svg.getAttribute('data-guilloche-svg')];
    if (!specs) return;
    specs.forEach(function (s) {
      var g = doc.createElementNS(SVGNS, 'g');
      g.setAttribute('fill', 'none');
      g.setAttribute('stroke', s.color);
      g.setAttribute('stroke-opacity', s.alpha);
      g.setAttribute('stroke-width', '.6');
      for (var c = 0; c < s.copies; c++) {
        var pts = wavePoints(s, c, 1), d = '';
        for (var i = 0; i < pts.length; i += 2) d += (i ? 'L' : 'M') + pts[i].toFixed(1) + ' ' + pts[i + 1].toFixed(1);
        var p = doc.createElementNS(SVGNS, 'path');
        p.setAttribute('d', d + 'Z');
        p.setAttribute('vector-effect', 'non-scaling-stroke');
        g.appendChild(p);
      }
      svg.appendChild(g);
    });
  });

  /* ---------- 5. Decorative QR-style codes ---------- */
  function seeded(str) {
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    };
  }
  function qrMarkup(seed) {
    var N = 21, rnd = seeded(seed), cells = '', ink = '#13203F';
    for (var y = 0; y < N; y++) {
      for (var x = 0; x < N; x++) {
        var inFinder = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
        if (!inFinder && rnd() > .5) cells += '<rect x="' + x + '" y="' + y + '" width="1.04" height="1.04"/>';
      }
    }
    function finder(x, y) {
      return '<rect x="' + x + '" y="' + y + '" width="7" height="7" fill="' + ink + '"/>' +
             '<rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="5" height="5" fill="#fff"/>' +
             '<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" fill="' + ink + '"/>';
    }
    return '<svg viewBox="-1 -1 23 23" shape-rendering="crispEdges" aria-hidden="true">' +
           '<rect x="-1" y="-1" width="23" height="23" fill="#fff"/>' +
           '<g fill="' + ink + '">' + cells + '</g>' + finder(0, 0) + finder(14, 0) + finder(0, 14) + '</svg>';
  }
  $$('[data-qr]').forEach(function (el) { el.innerHTML = qrMarkup(el.getAttribute('data-qr')); });

  /* ---------- 6. Mini number grid in the hero phone ---------- */
  $$('[data-mini-grid]').forEach(function (el) {
    var sel = (el.getAttribute('data-sel') || '').split(',').map(Number), html = '';
    for (var n = 1; n <= 60; n++) html += '<i' + (sel.indexOf(n) > -1 ? ' class="is-on"' : '') + '>' + pad(n) + '</i>';
    el.innerHTML = html;
  });

  /* ---------- 7. 3D tilt ---------- */
  var area = $('[data-tilt]'), stage = $('[data-tilt-stage]');
  if (area && stage && !reduceMotion) {
    var cur = { rx: 6, ry: -14 }, tgt = { rx: 6, ry: -14 }, pointerActive = false, running = false, t0 = performance.now();
    area.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      var r = area.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
      tgt.ry = -10 + px * 30; tgt.rx = 5 - py * 20; pointerActive = true;
    });
    area.addEventListener('pointerleave', function () { pointerActive = false; });
    var loop = function (now) {
      if (!running) return;
      if (!pointerActive) {
        var t = (now - t0) / 1000;
        tgt.ry = -12 + Math.sin(t * .45) * 8;
        tgt.rx = 6 + Math.cos(t * .37) * 4;
      }
      cur.rx += (tgt.rx - cur.rx) * .07;
      cur.ry += (tgt.ry - cur.ry) * .07;
      stage.style.transform = 'rotateX(' + cur.rx.toFixed(2) + 'deg) rotateY(' + cur.ry.toFixed(2) + 'deg)';
      stage.style.setProperty('--foil', (40 + cur.ry * 2.6).toFixed(1) + '%');
      requestAnimationFrame(loop);
    };
    observe([area], function (el, visible) {
      if (visible && !running) { running = true; requestAnimationFrame(loop); }
      else if (!visible) running = false;
    });
  }
  var tiltCard = $('[data-tilt-card]');
  if (tiltCard && finePointer && !reduceMotion) {
    tiltCard.addEventListener('pointermove', function (e) {
      var r = tiltCard.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
      tiltCard.style.setProperty('--ry', (px * 10).toFixed(2) + 'deg');
      tiltCard.style.setProperty('--rx', (-py * 8).toFixed(2) + 'deg');
      tiltCard.style.setProperty('--foil', (20 + (px + .5) * 60).toFixed(1) + '%');
    });
    tiltCard.addEventListener('pointerleave', function () {
      tiltCard.style.setProperty('--ry', '0deg');
      tiltCard.style.setProperty('--rx', '0deg');
    });
  }

  /* ---------- 8. Split-flap Dubai clock ---------- */
  var clockEl = $('[data-flapclock]'), clockSr = $('[data-clock-sr]');
  if (clockEl) {
    var fmt = null;
    try { fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); } catch (e) { fmt = null; }
    var dubaiDigits = function () {
      if (fmt) return fmt.format(new Date()).replace(/\D/g, '').slice(0, 4);
      var d = new Date(Date.now() + (240 + new Date().getTimezoneOffset()) * 60000);
      return pad(d.getHours()) + pad(d.getMinutes());
    };
    var makeFlap = function (v) {
      var el = doc.createElement('span');
      el.className = 'flap';
      el.innerHTML =
        '<span class="flap__half flap__half--top"><span></span></span>' +
        '<span class="flap__half flap__half--bottom"><span></span></span>' +
        '<span class="flap__leaf"><span class="flap__face flap__face--front"><span></span></span>' +
        '<span class="flap__face flap__face--back"><span></span></span></span>';
      var top = $('.flap__half--top span', el), bottom = $('.flap__half--bottom span', el),
          front = $('.flap__face--front span', el), back = $('.flap__face--back span', el);
      var value = v;
      top.textContent = bottom.textContent = v;
      el.addEventListener('animationend', function () { bottom.textContent = value; el.classList.remove('is-flipping'); });
      return {
        el: el,
        set: function (nv) {
          if (nv === value) return;
          var old = value; value = nv;
          if (reduceMotion) { top.textContent = bottom.textContent = nv; return; }
          front.textContent = old; back.textContent = nv;
          top.textContent = nv; bottom.textContent = old;
          el.classList.remove('is-flipping');
          void el.offsetWidth;
          el.classList.add('is-flipping');
        }
      };
    };
    var flaps = [];
    for (var fi = 0; fi < 4; fi++) {
      var f = makeFlap('0');
      flaps.push(f);
      clockEl.appendChild(f.el);
      if (fi === 1) {
        var colon = doc.createElement('span');
        colon.className = 'flap-colon';
        colon.textContent = ':';
        clockEl.appendChild(colon);
      }
    }
    var tick = function () {
      var s = dubaiDigits();
      flaps.forEach(function (f, i) { setTimeout(function () { f.set(s.charAt(i)); }, reduceMotion ? 0 : i * 90); });
      if (clockSr) clockSr.textContent = 'The time in Dubai is ' + s.slice(0, 2) + ':' + s.slice(2) + '.';
    };
    var started = false;
    observe([clockEl], function (el, visible, io) {
      if (!visible || started) return;
      started = true;
      if (io) io.unobserve(el);
      tick();
      setInterval(tick, 1000);
    }, { threshold: .1 });
  }

  /* ---------- 9. Quick Play slots (feature card) ---------- */
  var slots = $$('[data-slot]');
  if (slots.length && !reduceMotion) {
    var spinTimer = null;
    var spin = function () {
      slots.forEach(function (slot, i) {
        var strip = slot.firstElementChild, H = slot.clientHeight || 64;
        var last = strip.lastElementChild ? strip.lastElementChild.textContent : '07';
        var count = 7 + i * 2, html = '<span>' + last + '</span>';
        for (var k = 1; k < count; k++) html += '<span>' + pad(1 + Math.floor(Math.random() * 60)) + '</span>';
        html += '<span>' + pad(1 + Math.floor(Math.random() * 60)) + '</span>';
        strip.style.transition = 'none';
        strip.style.transform = 'translateY(0)';
        strip.innerHTML = html;
        void strip.offsetHeight;
        strip.style.transition = 'transform ' + (1.1 + i * .16).toFixed(2) + 's cubic-bezier(.12,.82,.2,1)';
        strip.style.transform = 'translateY(' + (-count * H) + 'px)';
      });
    };
    observe([slots[0].parentNode], function (el, visible) {
      if (visible && !spinTimer) { spin(); spinTimer = setInterval(spin, 3800); }
      else if (!visible && spinTimer) { clearInterval(spinTimer); spinTimer = null; }
    }, { threshold: .3 });
  }

  /* ---------- 10. Install stepper ---------- */
  var steps = $$('[data-step]'), screens = $$('.install__phone [data-screen]');
  var setStep = function (i) {
    screens.forEach(function (s) { s.classList.toggle('is-on', +s.getAttribute('data-screen') === i); });
    steps.forEach(function (s) { s.classList.toggle('is-active', +s.getAttribute('data-step') === i); });
  };
  observe(steps, function (el, visible) { if (visible) setStep(+el.getAttribute('data-step')); }, { rootMargin: '-48% 0px -48% 0px' });
  var phoneTpl = $('.install__phone .phone');
  if (phoneTpl) {
    $$('[data-mini]').forEach(function (holder) {
      var i = +holder.closest('[data-step]').getAttribute('data-step');
      var clone = phoneTpl.cloneNode(true);
      $$('[data-screen]', clone).forEach(function (s) { s.classList.toggle('is-on', +s.getAttribute('data-screen') === i); });
      holder.appendChild(clone);
    });
  }

  /* ---------- 11. Reveal on scroll ---------- */
  var reveals = $$('.reveal');
  if (reduceMotion) reveals.forEach(function (el) { el.classList.add('is-in'); });
  else observe(reveals, function (el, visible, io) {
    if (!visible) return;
    el.classList.add('is-in');
    if (io) io.unobserve(el);
  }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });

  /* ---------- 12. Copy buttons ---------- */
  $$('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var value = get(btn.getAttribute('data-copy')) || '';
      var label = btn.textContent;
      var done = function () {
        btn.textContent = 'Copied';
        btn.classList.add('is-done');
        setTimeout(function () { btn.textContent = label; btn.classList.remove('is-done'); }, 1600);
      };
      var fallback = function () {
        var ta = doc.createElement('textarea');
        ta.value = value;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        doc.body.appendChild(ta);
        ta.select();
        try { if (doc.execCommand('copy')) done(); } catch (e) { /* ignore */ }
        doc.body.removeChild(ta);
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(value).then(done, fallback);
      else fallback();
    });
  });
})();
