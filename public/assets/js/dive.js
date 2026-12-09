/* Dive: one continuous scroll. Eight scenes, each a set of type statements that morph as you scroll.
   Between scenes the camera falls through a dot: the next scene opens inside it and zooms to fill the screen.
   Everything is derived from scroll position, so it plays backwards too. No dependencies. */
(function () {
  'use strict';
  var dv = document.getElementById('dv'); if (!dv) return;
  var html = document.documentElement;
  var stage = document.getElementById('dv-stage'), spacer = document.getElementById('dv-spacer');
  var scs = [].slice.call(stage.querySelectorAll('.sc'));
  var N = scs.length;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var inOut = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var PL = 'Indian/Mauritius';
  var flat = matchMedia('(prefers-reduced-motion: reduce)').matches || window.innerHeight < 520;

  /* ---------------------------------------------------------- clocks and map */
  function hm(tz) { try { return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz }).format(new Date()); } catch (e) { return ''; } }
  function offMin(tz) {
    try {
      var d = new Date(), p = {};
      new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(d).forEach(function (x) { p[x.type] = +x.value; });
      return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(d.getTime() / 1000) * 1000) / 60000);
    } catch (e) { return 0; }
  }
  var HUBS = [['Dubai', 'Asia/Dubai'], ['Riyadh', 'Asia/Riyadh'], ['Cairo', 'Africa/Cairo'], ['Nairobi', 'Africa/Nairobi'], ['Johannesburg', 'Africa/Johannesburg'], ['Lagos', 'Africa/Lagos'], ['Casablanca', 'Africa/Casablanca']];
  function tick() { $$('#rc-clock li[data-tz]').forEach(function (li) { var t = $('.t', li); if (t) t.textContent = hm(li.getAttribute('data-tz')); }); }
  function clockList() {
    var host = document.getElementById('rc-clock'); if (!host) return;
    var base = offMin(PL), s = '<li data-tz="' + PL + '"><span class="c">Port Louis</span><span class="d">UTC+4</span><span class="t"></span></li>';
    HUBS.forEach(function (h, i) {
      var d = Math.round((offMin(h[1]) - base) / 6) / 10, lab = d === 0 ? 'Same time' : (d > 0 ? '+' : '') + String(d).replace(/\.0$/, '') + ' h';
      s += '<li data-i="' + i + '" data-tz="' + h[1] + '"><span class="c">' + h[0] + '</span><span class="d">' + lab + '</span><span class="t"></span></li>';
    });
    host.innerHTML = s; tick();
  }
  var mapRefs = null;
  function buildMap() {
    var host = document.getElementById('rc-map'); if (!host) return;
    fetch('/assets/data/map-paths.json').then(function (r) { return r.json(); }).then(function (d) {
      var mu = d.mu, i, s = '<svg viewBox="40 80 540 550" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Map of the Middle East and Africa with routes from Port Louis"><g class="land">';
      d.c.forEach(function (c) { if (c.m) s += '<path d="' + c.d + '"/>'; });
      s += '</g>';
      var hubs = HUBS.map(function (h) { return d.hubs.filter(function (x) { return x.n === h[0]; })[0]; }).filter(Boolean);
      hubs.forEach(function (h, k) {
        var cx = (mu[0] + h.p[0]) / 2, cy = Math.min(mu[1], h.p[1]) - Math.hypot(mu[0] - h.p[0], mu[1] - h.p[1]) * .24;
        s += '<path class="rt" data-k="' + k + '" pathLength="1" d="M' + mu[0] + ' ' + mu[1] + 'Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + h.p[0] + ' ' + h.p[1] + '"/>';
      });
      hubs.forEach(function (h, k) { s += '<g class="hub" data-k="' + k + '"><circle cx="' + h.p[0] + '" cy="' + h.p[1] + '" r="3"/><text x="' + (h.p[0] + 7) + '" y="' + (h.p[1] - 5) + '">' + h.n + '</text></g>'; });
      s += '<g class="pl" transform="translate(' + mu[0] + ' ' + mu[1] + ')"><circle class="anc" data-anchor r="15"/><circle class="dot" r="4.5"/><text x="-22" y="30" text-anchor="end">Port Louis</text></g></svg>';
      host.innerHTML = s;
      mapRefs = { routes: $$('.rt', host), hubs: $$('.hub', host), n: hubs.length };
      if (!flat) { measure(); }
    }).catch(function () { });
  }

  /* ---------------------------------------------------------- text splitting */
  function split(el, chars) {
    var k = 0;
    (function walk(n) {
      [].slice.call(n.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var f = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (t) {
            if (!t) return;
            if (/^\s+$/.test(t)) { f.appendChild(document.createTextNode(' ')); return; }
            var mk = function (txt) { var w = document.createElement('span'), i = document.createElement('span'); w.className = 'w'; i.className = 'wi'; i.style.setProperty('--k', k++); i.textContent = txt; w.appendChild(i); return w; };
            if (chars) { var wd = document.createElement('span'); wd.className = 'wd'; t.split('').forEach(function (ch) { wd.appendChild(mk(ch)); }); f.appendChild(wd); }
            else f.appendChild(mk(t));
          });
          n.replaceChild(f, c);
        } else if (c.nodeType === 1) walk(c);
      });
    })(el);
  }

  /* ---------------------------------------------------------- scenes */
  var SPEC = [{ w: 90, n: 2 }, { w: 130, n: 3 }, { w: 220, n: 6 }, { w: 150, n: 4 }, { w: 130, n: 2 }, { w: 130, n: 3 }, { w: 150, n: 5 }, { w: 50, n: 1 }];
  var DIVE = 80, LN = Math.log(5.5);
  scs.forEach(function (sc) { sc._in = $('.in', sc); sc._sts = $$('.st', sc); sc._dive = $('.dive', sc); if (sc._dive) sc._in.appendChild(sc._dive); sc._xf = [sc._in]; });

  function setStm(i, w, intro) {
    var sc = scs[i], sts = sc._sts, n = sts.length;
    if (sc._w !== w) { sc._w = w; sc.style.setProperty('--w', w.toFixed(4)); }
    var x = clamp(w, 0, 1) * n; if (x >= n) x = n - 1e-6;
    sts.forEach(function (st, k) {
      var vi = k === 0 ? 1 : clamp((x - k) / .22, 0, 1);
      if (k === 0 && i === 0 && intro !== undefined) vi = intro;
      var vo = k < n - 1 ? clamp((x - (k + 1) + .22) / .22, 0, 1) : 0;
      if (st._i !== vi) { st._i = vi; st.style.setProperty('--in', vi.toFixed(3)); }
      if (st._o !== vo) { st._o = vo; st.style.setProperty('--out', vo.toFixed(3)); }
      var act = vi > .7 && vo < .05; if (st._a !== act) { st._a = act; st.classList.toggle('act', act); }
    });
    return Math.min(n - 1, Math.floor(x));
  }
  var MODS = {
    2: function (el, k) {
      if (el._k === k) return; el._k = k;
      var set = (SERV[k] || '').split(' ');
      $$('.nd g[data-k]', el).forEach(function (g) { g.classList.toggle('on', set.indexOf(g.getAttribute('data-k')) > -1); });
      $$('.ed line', el).forEach(function (l) { var p = l.getAttribute('data-e').split(' '); l.classList.toggle('on', set.indexOf(p[0]) > -1 && set.indexOf(p[1]) > -1); });
    },
    4: function (el, k, w) {
      if (!mapRefs) return;
      var n = mapRefs.n, last = -1, st = .06, span = .86 / n;
      mapRefs.routes.forEach(function (r, j) {
        var p = clamp((w - st - j * span) / span, 0, 1);
        r.style.strokeDashoffset = (1 - inOut(p)).toFixed(4);
        if (p > .02) last = j;
        mapRefs.hubs[j].classList.toggle('on', p > .85);
      });
      $$('#rc-clock li[data-i]', el).forEach(function (li) { li.classList.toggle('on', +li.getAttribute('data-i') === last); });
    }
  };
  var SERV = ['creator deluge', 'books mra deluge', 'books mra', 'flow deluge creator', 'catalyst apis creator crm books', 'catalyst creator'];
  function scene(i, w, intro) { var k = setStm(i, w, intro); sceneMods(i, k, w); }
  function sceneMods(i, k, w) { if (MODS[i]) MODS[i](scs[i], k, w); }

  /* ---------------------------------------------------------- timeline and anchors */
  var segs = [], total = 0, vh = 8, anch = [];
  function layout() {
    vh = window.innerHeight / 100;
    var y = 0; segs = [];
    SPEC.forEach(function (c, i) {
      c.ds = y; c.dl = c.w * vh; segs.push({ t: 'dwell', i: i, s: y, l: c.dl }); y += c.dl;
      if (i < N - 1) { segs.push({ t: 'dive', i: i, s: y, l: DIVE * vh }); y += DIVE * vh; }
    });
    total = y; spacer.style.height = Math.ceil(total + window.innerHeight) + 'px';
  }
  function locate(y) { for (var k = 0; k < segs.length; k++) { var s = segs[k]; if (y < s.s + s.l || k === segs.length - 1) return s; } }
  function measure() {
    scs.forEach(function (sc, i) {
      sc._xf.forEach(function (e) { e.style.transform = ''; });
      if (i === N - 1) return;
      setStm(i, 1);
      var a = $('[data-anchor]', sc); if (!a) { anch[i] = { x: innerWidth / 2, y: innerHeight / 2, r: 30 }; return; }
      var r = a.getBoundingClientRect(); anch[i] = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.max(12, r.width / 2) };
    });
    cache.mode = -1;
  }

  /* ---------------------------------------------------------- render */
  var cache = { mode: -1 };
  function clearXf(i) { var sc = scs[i]; if (sc._xfd) { sc._xf.forEach(function (e) { e.style.transform = ''; e.style.transformOrigin = ''; }); sc.style.clipPath = ''; sc._xfd = false; } }
  function show(list) { scs.forEach(function (sc, i) { var on = list.indexOf(i) > -1; if (on !== !!sc._on) { sc._on = on; sc.classList.toggle('on', on); } }); }
  var introT = 0, introStart = 0;
  function render(y) {
    var s = locate(y), t = clamp((y - s.s) / (s.l || 1), 0, 1), i = s.i;
    var intro = introT < 1 ? 1 - Math.pow(1 - introT, 3) : undefined;
    if (s.t === 'dwell') {
      show([i]); clearXf(i); scene(i, t, i === 0 ? intro : undefined);
      scs[i].classList.toggle('live-end', t > .88);
      for (var q = 0; q < N; q++) if (q !== i) { clearXf(q); scs[q].classList.remove('live-end'); }
    } else {
      var A = anch[i] || { x: innerWidth / 2, y: innerHeight / 2, r: 30 }, W = innerWidth, H = innerHeight;
      var e = inOut(t), sc = Math.exp(LN * e), tx = (W / 2 - A.x) * e, ty = (H / 2 - A.y) * e, a = scs[i], b = scs[i + 1];
      show([i, i + 1]); scene(i, 1); scene(i + 1, 0); a.classList.remove('live-end'); b.classList.remove('live-end');
      a._xf.forEach(function (el) { el.style.transformOrigin = A.x.toFixed(1) + 'px ' + A.y.toFixed(1) + 'px'; el.style.transform = 'translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0) scale(' + sc.toFixed(4) + ')'; });
      a._xfd = true;
      var cx = A.x + tx, cy = A.y + ty, maxR = Math.hypot(W, H) / 2 + 10, r0 = A.r * sc, R = r0 + (maxR - r0) * Math.pow(e, 2.2);
      b.style.clipPath = 'circle(' + R.toFixed(1) + 'px at ' + cx.toFixed(1) + 'px ' + cy.toFixed(1) + 'px)';
      b._in.style.transformOrigin = '50% 50%';
      b._in.style.transform = 'translate3d(' + (cx - W / 2).toFixed(2) + 'px,' + (cy - H / 2).toFixed(2) + 'px,0) scale(' + Math.exp(LN * (e - 1)).toFixed(4) + ')';
      b._xfd = true;
      for (var z = 0; z < N; z++) if (z !== i && z !== i + 1) clearXf(z);
    }
  }

  /* ---------------------------------------------------------- scrolling */
  var cur = 0, anim = null, idleT = 0, last = 0, noSettle = /[?&]nosettle/.test(location.search);
  function animateTo(y) { var from = window.pageYOffset, d = Math.abs(y - from); if (d < 2) return; anim = { from: from, y: y, dur: clamp(500 + d * .3, 600, 2600), t0: performance.now() }; }
  function settle() {
    if (anim || noSettle) return;
    var y = window.pageYOffset, s = locate(y); if (!s) return;
    if (s.t === 'dive') { var t = (y - s.s) / s.l; if (t > 0 && t < 1) animateTo(t < .5 ? s.s : s.s + s.l); return; }
    var n = SPEC[s.i].n; if (n < 2) return;
    var w = (y - s.s) / s.l, x = w * n, k = Math.min(n - 1, Math.floor(x)), f = x - k, tk = -1;
    if (k < n - 1 && f > .74) tk = k + 1; else if (k > 0 && f < .26) tk = k;
    if (tk > -1) animateTo(s.s + s.l * (tk + .5) / n);
  }
  function frame(now) {
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    if (introT < 1) introT = clamp((now - introStart) / 1900, 0, 1);
    if (anim) { var p = clamp((now - anim.t0) / anim.dur, 0, 1); window.scrollTo(0, anim.from + (anim.y - anim.from) * inOut(p)); if (p >= 1) anim = null; }
    var target = window.pageYOffset;
    if (Math.abs(target - cur) > .05) cur += (target - cur) * (1 - Math.exp(-dt * 11)); else cur = target;
    render(cur);
    requestAnimationFrame(frame);
  }
  var cancel = function () { anim = null; };
  window.addEventListener('wheel', cancel, { passive: true });
  window.addEventListener('touchstart', cancel, { passive: true });
  window.addEventListener('keydown', function (e) { if (/^(Arrow|Page|Home|End)/.test(e.key) || e.key === ' ') cancel(); });
  window.addEventListener('scroll', function () { clearTimeout(idleT); idleT = setTimeout(settle, 260); }, { passive: true });
  stage.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-go="next"]'); if (!b) return;
    var i = scs.indexOf(b.closest('.sc')); if (i > -1 && i < N - 1) animateTo(SPEC[i + 1].ds + 2);
  });

  /* ---------------------------------------------------------- start */
  clockList(); setInterval(tick, 15000); buildMap();
  if (flat) { html.classList.add('dv-flat'); scs.forEach(function (sc, i) { sc.classList.add('on'); }); return; }
  $$('.sp', stage).forEach(function (el) { split(el, el.classList.contains('ch')); });
  layout(); measure();
  cur = window.pageYOffset; introStart = performance.now() + 200; if (cur > 40) introT = 1;
  last = performance.now(); render(cur); requestAnimationFrame(frame);
  var rt = 0;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { var f = total ? window.pageYOffset / total : 0; layout(); measure(); window.scrollTo(0, f * total); cur = window.pageYOffset; }, 140); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); });
  window.__dive = { snap: function () { cur = window.pageYOffset; render(cur); }, segs: function () { return { segs: segs, total: total, spec: SPEC }; } };
})();
