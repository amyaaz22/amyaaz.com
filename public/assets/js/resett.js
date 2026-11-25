/* resett.js : the second book. A recipe that turns out to be about people. */
(function () {
  'use strict';
  var root = document.getElementById('resett'); if (!root) return;
  var html = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var src = $('.rs-src', root), book = $('#rs-book', root), pgL = $('.rs-pg.l', book), pgR = $('.rs-pg.r', book);
  var prev = $('[data-rs=prev]', root), next = $('[data-rs=next]', root), dots = $$('#rs-prog .dots i', root), ptxt = $('#rs-prog .rs-pt', root);
  var KEY = 'cdx-resett', P = {}, single = false, pos = -1, busy = false, isOpen = false, opener = null, added = {}, rw = 400, rh = 555;
  $$('.rp', src).forEach(function (s) { P[s.getAttribute('data-p')] = s; });

  try { var sv = JSON.parse(sessionStorage.getItem(KEY) || '{}'); added = sv.a || {}; pos = typeof sv.p === 'number' ? sv.p : -1; } catch (e) { }
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify({ a: added, p: pos })); } catch (e) { } }
  function count() { return Object.keys(added).length; }

  /* ---- layout ---- */
  function measure() {
    var w = innerWidth, h = innerHeight; single = w < 820 || h < 520 || w / h < 1.0;
    var ph, pw;
    if (single) { pw = Math.min(w - 28, 470); ph = Math.min(h - 150, pw / .72); pw = Math.min(pw, ph * .72); ph = pw / .72; }
    else { ph = Math.min(h * .78, 760); pw = Math.min(ph * .72, (w - 48) / 2); ph = pw / .72; }
    rw = Math.round(pw); rh = Math.round(ph);
    root.style.setProperty('--rw', rw + 'px'); root.style.setProperty('--rh', rh + 'px'); root.style.setProperty('--u', (rw / 100) + 'px');
    book.classList.toggle('single', single); root.classList.toggle('single', single);
  }
  var LAST = function () { return single ? 7 : 3; };

  /* ---- what sits on each page position ---- */
  function pageFor(side, p) { // double: spread p, side l/r ; single: page p (side ignored)
    var key;
    if (single) key = p < 0 ? 'c' : String(p);
    else { if (p < 0) key = side === 'r' ? 'c' : null; else key = String(side === 'l' ? 2 * p : 2 * p + 1); }
    return key == null ? null : P[key];
  }
  function fill(el, node) { el.innerHTML = ''; if (node) el.appendChild(node.cloneNode(true)); paint(el); }
  function render(p) {
    pos = p; book.classList.toggle('closed', p < 0);
    if (single) { fill(pgR, pageFor('r', p)); pgL.innerHTML = ''; } else { fill(pgL, pageFor('l', p)); fill(pgR, pageFor('r', p)); }
    prev.disabled = p < 0; next.disabled = p >= LAST();
    addCorners(); save();
  }
  function addCorners() {
    $$('.rs-corner', book).forEach(function (c) { c.remove(); });
    if (pos < 0) return;
    if (pos < LAST()) { var r = document.createElement('button'); r.className = 'rs-corner r'; r.type = 'button'; r.setAttribute('aria-label', 'Turn the page'); r.addEventListener('click', function () { go(pos + 1); }); pgR.appendChild(r); }
    if (pos > 0 || (pos === 0 && !single)) { var host = single ? pgR : pgL; var l = document.createElement('button'); l.className = 'rs-corner l'; l.type = 'button'; l.setAttribute('aria-label', 'Previous page'); l.addEventListener('click', function () { go(pos - 1); }); host.appendChild(l); }
  }

  /* ---- ingredients and the cake ---- */
  function paint(scope) {
    scope = scope || root; var c = count(), all = c >= 7;
    $$('.ing', scope).forEach(function (li) { var on = !!added[li.getAttribute('data-k')]; li.classList.toggle('on', on); var b = $('.ing-b', li); if (b) b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $$('.ly', scope).forEach(function (g) { g.classList.toggle('on', +g.getAttribute('data-k') < c); });
    $$('.cake', scope).forEach(function (k) { k.classList.toggle('done', all); });
    var note = $('#cake-note', scope); if (note) note.textContent = all ? 'All seven are in. It is baked, and it is for sharing.' : (c ? c + ' of 7 are in. Add the rest from the earlier pages.' : 'Add the ingredients on the earlier pages to build the cake.');
    if (scope === root) { dots.forEach(function (d, i) { d.classList.toggle('on', !!added[i]); }); ptxt.textContent = c + ' of 7 ingredients'; }
  }
  function toggleIng(k, btn) {
    if (added[k]) delete added[k]; else { added[k] = 1; if (window.__cdxSfx) window.__cdxSfx('stamp'); pop(btn); }
    paint(src); paint(root); save();
    if (count() === 7 && window.__cdxSfx) window.__cdxSfx('splash');
  }
  function pop(btn) {
    if (reduce || !btn || !btn.getBoundingClientRect) return; var r = btn.getBoundingClientRect(), t = $('#rs-prog .dots', root).getBoundingClientRect();
    var d = document.createElement('i'); d.className = 'rs-pop'; d.style.left = (r.left + 24) + 'px'; d.style.top = (r.top + 24) + 'px'; document.body.appendChild(d);
    var a = d.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + (t.left + t.width / 2 - r.left - 24) + 'px,' + (t.top - r.top - 24) + 'px) scale(.4)', opacity: .2 }], { duration: 650, easing: 'cubic-bezier(.5,0,.2,1)' });
    a.onfinish = function () { d.remove(); };
  }

  /* ---- turning pages ---- */
  var DUR = 850, EASE = 'cubic-bezier(.45,.05,.25,1)';
  function mkFace(cls, node) { var f = document.createElement('div'); f.className = 'rs-pg face paper ' + cls; if (node) f.appendChild(node.cloneNode(true)); var sh = document.createElement('i'); sh.className = 'sh'; f.appendChild(sh); return f; }
  function go(to) {
    if (!isOpen || busy) return; to = Math.max(-1, Math.min(LAST(), to)); if (to === pos) return;
    var fwd = to > pos; if (reduce) { render(to); return; }
    busy = true; if (window.__cdxSfx) window.__cdxSfx('page');
    var leaf = document.createElement('div'), from = pos, a;
    leaf.className = 'rs-leaf';
    if (single) {
      leaf.style.left = '0'; leaf.style.transformOrigin = 'left center';
      if (fwd) { leaf.appendChild(mkFace('fr', pageFor('r', from))); leaf.appendChild(mkFace('bk', null)); fill(pgR, pageFor('r', to)); a = [0, -180]; }
      else { leaf.appendChild(mkFace('fr', pageFor('r', to))); leaf.appendChild(mkFace('bk', null)); a = [-180, 0]; }
      if (from < 0 && fwd) { book.classList.remove('closed'); }
    } else if (fwd) {
      leaf.style.left = rw + 'px'; leaf.style.transformOrigin = 'left center';
      leaf.appendChild(mkFace('fr', pageFor('r', from))); leaf.appendChild(mkFace('bk', pageFor('l', to)));
      fill(pgR, pageFor('r', to)); a = [0, -180]; if (from < 0) book.classList.remove('closed');
    } else {
      leaf.style.left = '0'; leaf.style.transformOrigin = 'right center';
      leaf.appendChild(mkFace('fr', pageFor('l', from))); leaf.appendChild(mkFace('bk', pageFor('r', to)));
      fill(pgL, pageFor('l', to)); a = [0, 180]; if (to < 0) book.classList.add('closed');
    }
    book.appendChild(leaf);
    var P0 = 'perspective(2200px) rotateY(', sh = $$('.sh', leaf);
    var anim = leaf.animate([{ transform: P0 + a[0] + 'deg)' }, { transform: P0 + a[1] + 'deg)' }], { duration: DUR, easing: EASE, fill: 'forwards' });
    sh.forEach(function (s) { s.animate([{ opacity: 0 }, { opacity: .8 }, { opacity: 0 }], { duration: DUR, easing: 'ease-in-out' }); });
    anim.onfinish = function () { leaf.remove(); busy = false; render(to); };
  }

  /* ---- open and close ---- */
  function open(from) {
    if (isOpen) return; opener = from || document.activeElement; measure(); isOpen = true; root.hidden = false; paint(src);
    var start = pos; render(start < 0 ? -1 : start);
    html.classList.add('rs-open'); void root.offsetWidth; root.classList.add('open');
    try { history.replaceState(null, '', '#resett'); } catch (e) { }
    if (start < 0) setTimeout(function () { if (isOpen && pos < 0) go(0); }, reduce ? 0 : 900);
    setTimeout(function () { var x = $('.rs-x', root); x && x.focus({ preventScroll: true }); }, 300);
  }
  function close() {
    if (!isOpen) return; isOpen = false; root.classList.remove('open'); html.classList.remove('rs-open');
    setTimeout(function () { if (!isOpen) root.hidden = true; }, 520);
    try { if (location.hash === '#resett') history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
    if (opener && opener.focus) try { opener.focus({ preventScroll: true }); } catch (e) { }
  }
  window.__resett = { open: open, close: close };

  /* ---- wiring ---- */
  root.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    if (t.closest('[data-rs-close]')) { close(); return; }
    var ing = t.closest('.ing'); if (ing && !t.closest('.rs-leaf')) { toggleIng(ing.getAttribute('data-k'), $('.ing-b', ing)); return; }
    var a = t.closest('[data-rs]'); if (!a) return; var k = a.getAttribute('data-rs');
    if (k === 'prev') go(pos - 1); else if (k === 'next') go(pos + 1);
    else if (k === 'reset') { added = {}; paint(src); paint(root); save(); }
    else if (k === 'share') {
      var url = location.origin + '/#resett', txt = 'Resett: Enn Bon Dimounn, by Amyaaz Aumeer';
      if (navigator.share) { navigator.share({ title: txt, url: url }).catch(function () { }); }
      else { try { navigator.clipboard.writeText(url); a.textContent = 'Link copied'; setTimeout(function () { a.textContent = 'Share this recipe'; }, 1800); } catch (x) { } }
    }
  });
  root.addEventListener('pointermove', function (e) { var f = e.target.closest && e.target.closest('.rs-pg'); if (f) { var r = f.getBoundingClientRect(); f.style.setProperty('--mx', (e.clientX - r.left) + 'px'); f.style.setProperty('--my', (e.clientY - r.top) + 'px'); } });
  addEventListener('keydown', function (e) {
    if (!isOpen) return;
    if (e.key === 'Escape') { close(); } else if (e.key === 'ArrowRight' || e.key === 'PageDown') { go(pos + 1); e.preventDefault(); } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { go(pos - 1); e.preventDefault(); }
    else if (e.key === 'Tab') { var f = $$('button', root).filter(function (b) { return !b.disabled && b.offsetParent !== null; }); if (!f.length) return; var i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { f[f.length - 1].focus(); e.preventDefault(); } else if (!e.shiftKey && i === f.length - 1) { f[0].focus(); e.preventDefault(); } }
  }, true);
  var sx = 0, sy = 0, st = 0, ok = false;
  root.addEventListener('pointerdown', function (e) { ok = e.pointerType === 'touch'; sx = e.clientX; sy = e.clientY; st = e.timeStamp; });
  root.addEventListener('pointerup', function (e) { if (!ok) return; ok = false; var dx = e.clientX - sx, dy = e.clientY - sy; if (e.timeStamp - st < 700 && Math.abs(dx) > 50 && Math.abs(dy) < 60) go(pos + (dx < 0 ? 1 : -1)); });
  var rt; addEventListener('resize', function () { if (!isOpen) return; clearTimeout(rt); rt = setTimeout(function () { var was = single; measure(); if (was !== single) { var p = pos; if (single && p >= 0) p = Math.min(7, p * 2); else if (!single && p >= 0) p = Math.min(3, Math.floor(p / 2)); render(p); } }, 150); });

  /* ---- entry points: header button, the book on the desk, #resett ---- */
  function bind() {
    var hb = document.getElementById('resett-open'); if (hb) hb.addEventListener('click', function () { open(hb); });
    var stage = document.getElementById('stage');
    if (stage && !$('.desk-recipe', stage)) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'desk-recipe'; b.setAttribute('aria-label', 'Open the recipe book: Resett, Enn Bon Dimounn');
      b.innerHTML = '<span class="dr-cover"><span class="dr-t">Resett</span><span class="dr-s">Enn Bon Dimounn</span></span><span class="dr-cap">open me</span>';
      b.addEventListener('click', function () { open(b); }); stage.appendChild(b);
    }
    if (location.hash === '#resett') { var t = 0; (function wait() { if (document.getElementById('stage') && !html.classList.contains('pre')) open(null); else if (t++ < 80) setTimeout(wait, 150); })(); }
  }
  paint(src);
  if (document.readyState === 'complete') setTimeout(bind, 60); else addEventListener('load', function () { setTimeout(bind, 60); });
})();
