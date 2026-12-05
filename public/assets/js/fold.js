/* Fold: scroll-driven folded paper. A fixed stage shows one chapter at a time; between chapters the outgoing sheet is
   split into vertical slices that fold like a concertina, revealing the next interface underneath.
   No dependencies. Everything is derived from scroll position, so it plays backwards too. */
(function () {
  'use strict';
  var fd = document.getElementById('fd');
  if (!fd) return;
  var html = document.documentElement;
  var stage = document.getElementById('fd-stage');
  var spacer = document.getElementById('fd-spacer');
  var foldEl = document.getElementById('fd-fold');
  var foldIn = document.getElementById('fd-fold-in');
  var dimEl = document.getElementById('fd-dim');
  var chsEl = document.getElementById('fd-chs');
  var chs = [].slice.call(chsEl.querySelectorAll('.ch'));
  var rail = [].slice.call(document.querySelectorAll('#fd-rail a'));
  var countEl = document.getElementById('fd-count');
  var timeEl = document.getElementById('fd-time');
  var narrowMQ = matchMedia('(max-width: 860px), (orientation: portrait) and (max-width: 1100px)');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || window.innerHeight < 520;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var inOut = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var PL = 'Indian/Mauritius';

  /* ------------------------------------------------------------ time helpers */
  function hm(tz) {
    try { return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz }).format(new Date()); } catch (e) { return ''; }
  }
  function offMin(tz) {
    try {
      var d = new Date(), p = {};
      new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
        .formatToParts(d).forEach(function (x) { p[x.type] = +x.value; });
      return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(d.getTime() / 1000) * 1000) / 60000);
    } catch (e) { return 0; }
  }
  var HUBS = [
    ['Dubai', 'Asia/Dubai'], ['Riyadh', 'Asia/Riyadh'], ['Cairo', 'Africa/Cairo'], ['Nairobi', 'Africa/Nairobi'],
    ['Johannesburg', 'Africa/Johannesburg'], ['Lagos', 'Africa/Lagos'], ['Casablanca', 'Africa/Casablanca']
  ];
  function tickClock() {
    if (timeEl) timeEl.innerHTML = 'Port Louis <b>' + hm(PL) + '</b>';
    $$('#rc-clock li[data-tz]').forEach(function (li) {
      var tz = li.getAttribute('data-tz'), t = $('.t', li); if (t) t.textContent = hm(tz);
    });
  }

  /* ------------------------------------------------------------ reach map + clocks */
  var mapRefs = null;
  function buildClockList() {
    var host = document.getElementById('rc-clock'); if (!host) return;
    var base = offMin(PL), s = '<li class="home" data-tz="' + PL + '"><span class="c">Port Louis</span><span class="d">UTC+4</span><span class="t"></span></li>';
    HUBS.forEach(function (h, i) {
      var d = Math.round((offMin(h[1]) - base) / 6) / 10, lab = d === 0 ? 'Same time' : (d > 0 ? '+' : '') + String(d).replace(/\.0$/, '') + ' h';
      s += '<li data-i="' + i + '" data-tz="' + h[1] + '"><span class="c">' + h[0] + '</span><span class="d">' + lab + '</span><span class="t"></span></li>';
    });
    host.innerHTML = s;
    tickClock();
  }
  function buildMap() {
    var host = document.getElementById('rc-map'); if (!host) return;
    fetch('/assets/data/map-paths.json').then(function (r) { return r.json(); }).then(function (d) {
      var mu = d.mu, i, s = '<svg viewBox="40 80 540 550" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Map of the Middle East and Africa with routes from Port Louis">';
      s += '<g stroke="currentColor" stroke-width=".5" opacity=".07" style="color:var(--fd-text)">';
      for (i = 60; i < d.w; i += 60) s += '<line x1="' + i + '" y1="0" x2="' + i + '" y2="' + d.h + '"/>';
      for (i = 60; i < d.h; i += 60) s += '<line x1="0" y1="' + i + '" x2="' + d.w + '" y2="' + i + '"/>';
      s += '</g><g class="land">';
      d.c.forEach(function (c) { if (c.m) s += '<path class="m" d="' + c.d + '"/>'; });
      s += '</g>';
      var want = {}; HUBS.forEach(function (h) { want[h[0]] = 1; });
      var hubs = HUBS.map(function (h) { return d.hubs.filter(function (x) { return x.n === h[0]; })[0]; }).filter(Boolean);
      hubs.forEach(function (h, k) {
        var cx = (mu[0] + h.p[0]) / 2, cy = Math.min(mu[1], h.p[1]) - Math.hypot(mu[0] - h.p[0], mu[1] - h.p[1]) * .24;
        s += '<path class="rt" data-k="' + k + '" pathLength="1" d="M' + mu[0] + ' ' + mu[1] + 'Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + h.p[0] + ' ' + h.p[1] + '"/>';
      });
      hubs.forEach(function (h, k) {
        s += '<g class="hub" data-k="' + k + '"><circle cx="' + h.p[0] + '" cy="' + h.p[1] + '" r="3"/><text x="' + (h.p[0] + 7) + '" y="' + (h.p[1] - 5) + '">' + h.n + '</text></g>';
      });
      s += '<g class="pl" transform="translate(' + mu[0] + ' ' + mu[1] + ')"><circle class="ring" r="6"/><circle class="ring" r="6"/><circle class="dot" r="4"/><text x="-12" y="26" text-anchor="end">Port Louis</text></g></svg>';
      host.innerHTML = s;
      mapRefs = { routes: $$('.rt', host), hubs: $$('.hub', host), n: hubs.length };
      invalidate();
      mapRefs.dirty = true;
    }).catch(function () { });
  }

  /* ------------------------------------------------------------ chapter behaviours */
  var SPEC = [
    { id: 'cover', dwell: 55, fold: 78, dir: 'left' },
    { id: 'about', dwell: 100, fold: 78, dir: 'right' },
    { id: 'services', dwell: 300, fold: 78, dir: 'center', steps: 6 },
    { id: 'process', dwell: 200, fold: 78, dir: 'left', steps: 4 },
    { id: 'reach', dwell: 170, fold: 78, dir: 'right' },
    { id: 'proof', dwell: 170, fold: 78, dir: 'center' },
    { id: 'writing', dwell: 90, fold: 78, dir: 'left' },
    { id: 'questions', dwell: 150, fold: 78, dir: 'right', steps: 5 },
    { id: 'contact', dwell: 130, fold: 0 }
  ];
  var OPEN_VH = 90;
  var stepOf = function (u, n) { return Math.min(n - 1, Math.floor(clamp(u, 0, .99999) * n)); };
  var MODS = {
    services: function (el, u) {
      var n = 6, idx = stepOf(u, n); if (el._i === idx) return; el._i = idx;
      var li = $$('.sv-list li', el); li.forEach(function (x, i) { x.classList.toggle('on', i === idx); });
      var set = (li[idx].getAttribute('data-n') || '').split(' ');
      $$('.nd g[data-k]', el).forEach(function (g) { g.classList.toggle('on', set.indexOf(g.getAttribute('data-k')) > -1); });
      $$('.ed line', el).forEach(function (l) { var p = l.getAttribute('data-e').split(' '); l.classList.toggle('on', set.indexOf(p[0]) > -1 && set.indexOf(p[1]) > -1); });
    },
    process: function (el, u) {
      var n = 4, idx = stepOf(u, n);
      if (el._i !== idx) {
        el._i = idx;
        $$('.pr-step', el).forEach(function (x, i) { x.classList.toggle('on', i === idx); x.classList.toggle('past', i < idx); });
      }
      $$('.pr-rail li', el).forEach(function (x, i) { x.classList.toggle('on', u * n >= i + .35); });
    },
    questions: function (el, u) {
      var n = 5, idx = stepOf(u, n); if (el._i === idx) return; el._i = idx;
      $$('.qa-list li', el).forEach(function (x, i) { x.classList.toggle('on', i === idx); });
      $$('.qa-a', el).forEach(function (x, i) { x.classList.toggle('on', i === idx); });
    },
    reach: function (el, u) {
      if (!mapRefs) return;
      var n = mapRefs.n, last = -1, st = .05, span = .9 / n;
      mapRefs.routes.forEach(function (r, j) {
        var p = clamp((u - st - j * span) / span, 0, 1);
        r.style.strokeDashoffset = (1 - inOut(p)).toFixed(4);
        if (p > .02) last = j;
        mapRefs.hubs[j].classList.toggle('on', p > .85);
      });
      $$('#rc-clock li[data-i]', el).forEach(function (li) { li.classList.toggle('on', +li.getAttribute('data-i') === last); });
    },
    proof: function (el, u) {
      var tf = $('.tf', el); if (!tf) return;
      tf.style.setProperty('--o1', inOut(clamp((u - .14) / .32, 0, 1)).toFixed(4));
      tf.style.setProperty('--o2', inOut(clamp((u - .5) / .32, 0, 1)).toFixed(4));
    }
  };
  function setE(i, e) { var el = chs[i]; if (el._e === e) return; el._e = e; el.style.setProperty('--e', e.toFixed(4)); }
  function split(el) {
    var k = 0;
    (function walk(n) {
      [].slice.call(n.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var f = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (t) {
            if (!t) return;
            if (/^\s+$/.test(t)) { f.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'), i = document.createElement('span');
            w.className = 'w'; i.className = 'wi'; i.style.setProperty('--k', k++); i.textContent = t; w.appendChild(i); f.appendChild(w);
          });
          n.replaceChild(f, c);
        } else if (c.nodeType === 1) walk(c);
      });
    })(el);
  }
  function setU(i, u) {
    var el = chs[i], id = SPEC[i].id;
    if (el._u === undefined || Math.abs(el._u - u) > .0004 || (u === 0 || u === 1) && el._u !== u) {
      el._u = u; el.style.setProperty('--u', u.toFixed(4));
    }
    if (MODS[id]) MODS[id](el, u);
  }

  /* ------------------------------------------------------------ timeline */
  var segs = [], total = 0, vh = 8, SL = 6;
  function layout() {
    vh = window.innerHeight / 100; SL = narrowMQ.matches ? 4 : 6;
    var y = 0; segs = [];
    segs.push({ t: 'open', i: 0, s: 0, l: OPEN_VH * vh }); y = OPEN_VH * vh;
    SPEC.forEach(function (c, i) {
      c.ds = y; c.dl = c.dwell * vh;
      segs.push({ t: 'dwell', i: i, s: y, l: c.dl }); y += c.dl;
      if (c.fold) { segs.push({ t: 'fold', i: i, s: y, l: c.fold * vh }); y += c.fold * vh; }
    });
    total = y;
    spacer.style.height = Math.ceil(total + window.innerHeight) + 'px';
  }
  function locate(y) {
    for (var k = 0; k < segs.length; k++) { var s = segs[k]; if (y < s.s + s.l || k === segs.length - 1) return s; }
  }

  /* ------------------------------------------------------------ folding */
  var cache = {}, foldFor = -1, W = 0, H = 0;
  function invalidate() { cache = {}; foldFor = -1; foldIn.textContent = ''; }
  function buildSlices(i) {
    if (cache[i]) return cache[i];
    setE(i, 1);
    setU(i, i === 0 ? 0 : 1);
    W = stage.clientWidth; H = stage.clientHeight;
    var n = SL, w = W / n, list = [];
    for (var k = 0; k < n; k++) {
      var sl = document.createElement('div'); sl.className = 'fs ' + (k & 1 ? 'o' : 'e');
      sl.style.width = (w + (k < n - 1 ? 1 : 0)).toFixed(2) + 'px';
      var inn = document.createElement('div'); inn.className = 'fs-in'; inn.style.left = (-k * w).toFixed(2) + 'px'; inn.style.width = W + 'px';
      var c = chs[i].cloneNode(true);
      c.removeAttribute('id'); c.classList.remove('is-live');
      $$('[id]', c).forEach(function (e) { e.removeAttribute('id'); });
      $$('a,button,input,textarea', c).forEach(function (e) { e.tabIndex = -1; });
      c.setAttribute('aria-hidden', 'true');
      inn.appendChild(c); sl.appendChild(inn);
      var sh = document.createElement('div'); sh.className = 'fs-sh'; sl.appendChild(sh);
      if (k) { var hg = document.createElement('div'); hg.className = 'fs-hg'; sl.appendChild(hg); }
      list.push({ el: sl, sh: sh });
    }
    cache[i] = { list: list, w: w };
    return cache[i];
  }
  function drawFold(i, theta, dir, scale, tilt, tz) {
    var f = buildSlices(i);
    if (foldFor !== i) {
      foldIn.textContent = '';
      f.list.forEach(function (o) { foldIn.appendChild(o.el); });
      foldFor = i;
    }
    foldEl.classList.add('on');
    var n = f.list.length, w = f.w, c = Math.cos(theta), s = Math.sin(theta), wf = n * w * c;
    var x0 = dir === 'left' ? 0 : dir === 'right' ? W - wf : (W - wf) / 2;
    for (var k = 0; k < n; k++) {
      var o = f.list[k], odd = k & 1, x = x0 + k * w * c, z = odd ? -w * s : 0;
      o.el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,' + z.toFixed(2) + 'px) rotateY(' + ((odd ? -theta : theta)).toFixed(4) + 'rad)';
      o.sh.style.opacity = Math.min(1, s * 1.05).toFixed(3);
    }
    foldIn.style.transform = 'translate3d(0,0,' + tz.toFixed(1) + 'px) rotateY(' + tilt.toFixed(4) + 'rad) scale(' + scale.toFixed(4) + ')';
    foldIn.style.transformOrigin = dir === 'left' ? '0% 50%' : dir === 'right' ? '100% 50%' : '50% 50%';
  }
  function hideFold() { if (foldEl.classList.contains('on')) foldEl.classList.remove('on'); dimEl.style.opacity = 0; }
  var liveIdx = -1;
  function showReal(i) {
    if (liveIdx === i) return;
    if (liveIdx > -1) chs[liveIdx].classList.remove('is-live');
    chs[i].classList.add('is-live'); liveIdx = i;
  }

  /* ------------------------------------------------------------ chrome */
  var shown = -1;
  function chrome(ci, y) {
    if (ci !== shown) {
      shown = ci;
      if (countEl) countEl.textContent = String(ci + 1).padStart(2, '0') + ' / ' + String(SPEC.length).padStart(2, '0');
      rail.forEach(function (a, k) { a.classList.toggle('on', k === ci); if (k === ci) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      if (history.replaceState && y > 40) { try { history.replaceState(null, '', ci === 0 ? location.pathname + location.search : '#' + SPEC[ci].id); } catch (e) { } }
    }
    fd.classList.toggle('scrolled', y > 24);
  }

  /* ------------------------------------------------------------ render */
  var THETA0 = 1.06, introT = 0, introStart = 0, mx = 0, mxT = 0;
  window.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') mxT = e.clientX / window.innerWidth * 2 - 1; }, { passive: true });
  function render(y) {
    var s = locate(y), t = clamp((y - s.s) / (s.l || 1), 0, 1), ci;
    var intro = introT < 1 ? 1 - inOut(introT) : 0;
    if (s.t === 'open') {
      var th = THETA0 * (1 - inOut(t));
      th = th + intro * (1.5 - th) * (y < 4 ? 1 : 0);
      if (t >= 1 && intro === 0) { hideFold(); setU(0, 0); showReal(0); }
      else {
        for (var q = 1; q < chs.length; q++) chs[q].classList.remove('is-live'); liveIdx = -1;
        var sc = .8 + .2 * inOut(t), tz = -120 * (1 - t);
        drawFold(0, th, 'center', sc, -.07 * (1 - t) + mx * .09 * (1 - t * .6), tz);
        dimEl.style.opacity = 0;
      }
      ci = 0;
    } else if (s.t === 'dwell') {
      hideFold(); setE(s.i, 1); setU(s.i, t); showReal(s.i); ci = s.i;
    } else {
      var spec = SPEC[s.i], e = inOut(t), th2 = Math.min(1.5, e * 1.5);
      setU(s.i + 1, 0); setE(s.i + 1, clamp((e - .08) / .92, 0, 1));
      if (t >= 1) { hideFold(); showReal(s.i + 1); }
      else {
        showReal(s.i + 1);
        var sign = spec.dir === 'left' ? -1 : spec.dir === 'right' ? 1 : 0;
        drawFold(s.i, th2, spec.dir, 1 - .08 * Math.sin(th2), sign * .16 * Math.sin(th2) + mx * .04, -260 * Math.sin(th2));
        dimEl.style.opacity = (.5 * (1 - e)).toFixed(3);
      }
      ci = t < .5 ? s.i : s.i + 1;
    }
    chrome(ci, y);
  }

  /* ------------------------------------------------------------ scrolling */
  var cur = 0, anim = null, idleT = 0, last = 0, userT = 0;
  function animateTo(y) {
    var from = window.pageYOffset, d = Math.abs(y - from); if (d < 2) return;
    anim = { from: from, y: y, dur: clamp(500 + d * .32, 600, 2800), t0: performance.now() };
  }
  function goChapter(id) {
    for (var i = 0; i < SPEC.length; i++) if (SPEC[i].id === id) { animateTo(i === 0 ? 0 : SPEC[i].ds + 2); return; }
  }
  var noSettle = /[?&]nosettle/.test(location.search);
  function settle() {
    if (anim || noSettle) return;
    var y = window.pageYOffset, s = locate(y); if (!s || s.t === 'dwell') return;
    var t = (y - s.s) / s.l; if (t <= 0 || t >= 1) return;
    animateTo(t < .5 ? s.s : s.s + s.l);
  }
  function frame(now) {
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    if (introT < 1) { introT = clamp((now - introStart) / 2000, 0, 1); }
    if (anim) {
      var p = clamp((now - anim.t0) / anim.dur, 0, 1);
      window.scrollTo(0, anim.from + (anim.y - anim.from) * inOut(p));
      if (p >= 1) anim = null;
    }
    var target = window.pageYOffset, k = 1 - Math.exp(-dt * 11);
    if (Math.abs(target - cur) > .05) cur += (target - cur) * k; else cur = target;
    mx += (mxT - mx) * (1 - Math.exp(-dt * 4));
    if (mapRefs && mapRefs.dirty) { mapRefs.dirty = false; }
    render(cur);
    requestAnimationFrame(frame);
  }
  function cancelAnim() { anim = null; }
  window.addEventListener('wheel', cancelAnim, { passive: true });
  window.addEventListener('touchstart', cancelAnim, { passive: true });
  window.addEventListener('keydown', function (e) { if (/^(Arrow|Page|Home|End| )/.test(e.key) || e.key === ' ') cancelAnim(); });
  window.addEventListener('scroll', function () { clearTimeout(idleT); idleT = setTimeout(settle, 240); }, { passive: true });

  /* ------------------------------------------------------------ interaction */
  stage.addEventListener('click', function (e) {
    var go = e.target.closest && e.target.closest('[data-go]');
    if (go) { e.preventDefault(); goChapter(go.getAttribute('data-go')); return; }
    var b = e.target.closest && e.target.closest('[data-step]');
    if (b) {
      var ch = b.closest('.ch'), i = chs.indexOf(ch); if (i < 0) return;
      var n = SPEC[i].steps, k = +b.getAttribute('data-step');
      animateTo(SPEC[i].ds + (k + .5) / n * SPEC[i].dl);
    }
  });
  var themeBtn = document.getElementById('fd-theme');
  function themeLabel() { if (themeBtn) themeBtn.setAttribute('aria-label', html.getAttribute('data-theme') === 'light' ? 'Switch to dark theme' : 'Switch to light theme'); }
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var next = html.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    html.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) { }
    themeLabel();
  });
  themeLabel();

  /* ------------------------------------------------------------ start */
  buildClockList();
  setInterval(tickClock, 15000);
  buildMap();

  if (reduce) {
    var fl = document.getElementById('fd-flat-css'); if (fl) fl.media = 'all';
    html.classList.add('fd-flat'); fd.classList.add('fd-ready');
    return;
  }

  $$('.hd', chsEl).forEach(split);
  layout();
  var hash = (location.hash || '').slice(1), hi = -1;
  SPEC.forEach(function (c, i) { if (c.id === hash) hi = i; });
  if (hi > 0) window.scrollTo(0, SPEC[hi].ds + 2);
  cur = window.pageYOffset;
  introStart = performance.now() + 150;
  if (cur > 40) introT = 1;
  last = performance.now();
  render(cur);
  requestAnimationFrame(function () { fd.classList.add('fd-ready'); });
  requestAnimationFrame(frame);

  var rt = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      var frac = total ? window.pageYOffset / total : 0;
      layout(); invalidate(); liveIdx = -1;
      window.scrollTo(0, frac * total); cur = window.pageYOffset;
    }, 140);
  });
  document.addEventListener('themechange', invalidate);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { invalidate(); });
  window.__fold = { snap: function () { cur = window.pageYOffset; render(cur); }, segs: function () { return { segs: segs, total: total, spec: SPEC }; }, go: goChapter };
})();
