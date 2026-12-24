/* One line of N points. Every drawing, rule and underline on the page is the same line, in the same order;
   it only ever moves from one shape to the next. */
const N = 16000, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (t) => t * t * (3 - 2 * t);
const ASPECT = { name: 1440 / 700, face: 960 / 1200, isle: 800 / 1000 };

export function start() {
  const html = document.documentElement, root = document.getElementById('ln'), cv = document.getElementById('ln-c'); if (!root || !cv) return () => { };
  const g = cv.getContext('2d'), off = [], on = (t, e, f, o) => { t.addEventListener(e, f, o); off.push(() => t.removeEventListener(e, f, o)); };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  html.classList.add('ln-on');
  const S = [...root.querySelectorAll('[data-line]')].map((el) => ({ el, kind: el.dataset.line, sec: el.closest('section'), p: null, key: '' }));
  let W = 0, H = 0, dpr = 1, alive = true, raf = 0, dirty = true;

  /* spread N points evenly along a path given as straight pieces */
  const spread = (P) => {
    const out = new Float32Array(N * 2), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const T = L[L.length - 1] || 1; let k = 0;
    for (let i = 0; i < N; i++) { const d = i / (N - 1) * T; while (k < P.length - 2 && L[k + 1] < d) k++; const u = clamp((d - L[k]) / (L[k + 1] - L[k] || 1)); out[i * 2] = P[k][0] + (P[k + 1][0] - P[k][0]) * u; out[i * 2 + 1] = P[k][1] + (P[k + 1][1] - P[k][1]) * u; }
    return out;
  };
  const arc = (P, cx, cy, r, a0, a1, n = 14) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; P.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };

  /* shapes are kept relative to their element, so they travel with the page */
  const raw = {};
  const shape = (s) => {
    const r = s.el.getBoundingClientRect(), key = [s.kind, r.width | 0, r.height | 0, W, raw[s.kind] ? 1 : 0].join(); if (key === s.key) return; 
    if (ASPECT[s.kind]) {
      const src = raw[s.kind]; if (!src) return; const a = ASPECT[s.kind]; let w = r.width, h = w / a; if (h > r.height) { h = r.height; w = h * a; }
      const x = (r.width - w) / 2, y = s.kind === 'name' ? (r.height - h) / 2 : (r.height - h) / 2; s.p = new Float32Array(N * 2); for (let i = 0; i < N; i++) { s.p[i * 2] = x + src[i * 2] / 65535 * w; s.p[i * 2 + 1] = y + src[i * 2 + 1] / 65535 * h; }
      if (s.kind === 'isle') { const pl = s.el.querySelector('.ln-pl'); pl.style.left = x + .406 * w + 'px'; pl.style.top = y + .358 * h + 'px'; s.dot = [x + .406 * w, y + .358 * h]; }
    } else if (s.kind === 'rows') {
      const ys = [0]; [...s.el.children].forEach((c) => { const q = c.getBoundingClientRect(); ys.push(q.bottom - r.top); });
      const ro = 14, m = Math.min(18, r.left * .6), L = -m, R = r.width + m, P = [[-r.left - 40, 0]];
      ys.forEach((y, i) => { const right = i % 2 === 0, nx = ys[i + 1]; P.push([right ? R - ro : L + ro, y]); if (nx != null) { if (right) { arc(P, R - ro, y + ro, ro, -Math.PI / 2, 0); arc(P, R - ro, nx - ro, ro, 0, Math.PI / 2); } else { arc(P, L + ro, y + ro, ro, -Math.PI / 2, -Math.PI); arc(P, L + ro, nx - ro, ro, Math.PI, Math.PI / 2); } } else P.push([right ? W - r.left + 40 : -r.left - 40, y]); });
      s.p = spread(P);
    } else if (s.kind === 'loops') {
      const it = [...s.el.querySelectorAll('i')].map((c) => { const q = c.getBoundingClientRect(); return [q.left - r.left + q.width / 2, q.top - r.top + q.height / 2, q.width / 2]; }), vert = it[1][1] - it[0][1] > 40, P = [];
      if (!vert) { const y = it[0][1] + it[0][2]; P.push([-r.left - 40, y]); it.forEach(([x, cy, R], k) => { for (let t = 0; t <= k; t++) arc(P, x, y - R * (1 - t * .16), R * (1 - t * .16), Math.PI / 2, Math.PI / 2 - TAU, 72); }); P.push([W - r.left + 40, y]); }
      else { const x = it[0][0] - it[0][2]; P.push([x, -22]); it.forEach(([, cy, R], k) => { for (let t = 0; t <= k; t++) arc(P, x + R * (1 - t * .16), cy, R * (1 - t * .16), Math.PI, Math.PI - TAU, 60); }); P.push([x, r.height + 60]); }
      s.p = spread(P);
    } else if (s.kind === 'flat') s.p = spread([[-r.left - 40, r.height + 4], [W - r.left + 40, r.height + 4]]);
    s.key = key; dirty = true;
  };
  const resize = () => { W = html.clientWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr; S.forEach(shape); dirty = true; };
  resize(); on(window, 'resize', resize);
  const ro = new ResizeObserver(() => { S.forEach(shape); }); S.forEach((s) => ro.observe(s.el)); if (document.fonts) document.fonts.ready.then(() => { S.forEach((s) => { s.key = ''; shape(s); }); });

  let t0 = 0; Promise.all(['name', 'face', 'isle'].map((k) => fetch(`/assets/line/${k}.bin`).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((b) => { raw[k] = new Uint16Array(b); }))).then(() => { S.forEach(shape); t0 = performance.now(); }).catch(() => html.classList.remove('ln-on'));

  root.querySelectorAll('a[href^="#"]').forEach((a) => on(a, 'click', (e) => { e.preventDefault(); const id = a.getAttribute('href').slice(1), el = document.getElementById(id); scrollTo({ top: id === 'top' ? 0 : el.getBoundingClientRect().top + scrollY, behavior: reduce ? 'auto' : 'smooth' }); history.replaceState(null, '', id === 'top' ? location.pathname : '#' + id); if (id !== 'top') { el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); } }));
  const now = document.getElementById('ln-now'), tick = () => { now.textContent = `It is ${new Intl.DateTimeFormat('en-GB', { timeZone: 'Indian/Mauritius', hour: '2-digit', minute: '2-digit' }).format(new Date())} on the island.`; }; tick(); const ck = setInterval(tick, 10000);
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('in', e.isIntersecting)), { threshold: .12 }); root.querySelectorAll('.ln-s').forEach((s) => io.observe(s));

  const mouse = { x: -999, y: -999, r: 0, tr: 0 }; on(window, 'pointermove', (e) => { if (e.pointerType === 'touch') return; mouse.x = e.clientX; mouse.y = e.clientY; mouse.tr = 1; dirty = true; }, { passive: true }); on(document, 'pointerleave', () => { mouse.tr = 0; });

  /* how far down the page we are, counted in shapes */
  const where = () => { let f = 0; for (let k = 1; k < S.length; k++) { const top = S[k].el.getBoundingClientRect().top, h = Math.min(H * .5, S[k].el.offsetHeight * .5), c = top + h * .6; f += clamp((H * 1.12 - c) / (H * .62)); } return f; };
  const X = new Float32Array(N * 2); let fs = where(), last = performance.now(), lastY = -1, lastF = -1;
  const LAG = 1.6;
  const frame = (t) => {
    if (!alive) return; raf = requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000); last = t; if (!t0 || document.hidden) return;
    const f = where(); fs += (f - fs) * (reduce ? 1 : 1 - Math.exp(-dt * 7)); if (Math.abs(f - fs) < .0004) fs = f; mouse.r += (mouse.tr - mouse.r) * (1 - Math.exp(-dt * 6));
    const intro = reduce ? 1 : clamp((t - t0 - 250) / 3400);
    if (!dirty && intro >= 1 && scrollY === lastY && fs === lastF) return; lastY = scrollY; lastF = fs; dirty = mouse.tr > 0 && mouse.r < .99;
    const k = clamp(Math.floor(fs), 0, S.length - 1), u = clamp(fs - k), A = S[k], B = S[Math.min(S.length - 1, k + 1)]; if (!A.p || !B.p) return;
    const ra = A.el.getBoundingClientRect(), rb = B.el.getBoundingClientRect(), hy = H * .5, opening = k === 0 && intro < 1 && u < .001;
    for (let i = 0; i < N; i++) {
      const q = i / N; let x = A.p[i * 2] + ra.left, y = A.p[i * 2 + 1] + ra.top;
      if (opening) { let v = clamp(intro * (1 + LAG) - q * LAG); v = ease(v); const a = Math.sin(v * Math.PI), fx = -20 + q * (W + 40); x = fx + (x - fx) * v; y = hy + (y - hy) * v + a * Math.sin(q * 90) * H * .05; }
      else if (u > 0) { let v = clamp(u * (1 + LAG) - q * LAG); if (v > 0) { v = ease(v); const bx = B.p[i * 2] + rb.left, by = B.p[i * 2 + 1] + rb.top, a = Math.sin(v * Math.PI); x += (bx - x) * v + a * Math.cos(q * 130) * W * .035; y += (by - y) * v + a * Math.sin(q * 170) * H * .05; } }
      if (mouse.r > .01) { const dx = x - mouse.x, dy = y - mouse.y, d2 = dx * dx + dy * dy; if (d2 < 8100) { const d = Math.sqrt(d2) || 1, z = 1 - d / 90, w = z * z * 34 * mouse.r; x += dx / d * w; y += dy / d * w; } }
      X[i * 2] = x; X[i * 2 + 1] = y;
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.strokeStyle = '#16150f'; g.lineJoin = 'round'; g.lineCap = 'round';
    const wOf = (s) => ({ name: clamp(s.el.offsetWidth / 1100, .55, 1.25), face: clamp(s.el.offsetHeight / 640, .8, 1.5), isle: clamp(s.el.offsetHeight / 800, .7, 1.1) })[s.kind] || 1.35; g.lineWidth = wOf(A) + (wOf(B) - wOf(A)) * u;
    /* short pieces draw far faster than one enormous path; anything off screen is skipped */
    const calm = u < .001 ? !ASPECT[A.kind] : u > .999 && !ASPECT[B.kind];
    if (calm) { g.beginPath(); g.moveTo(X[0], X[1]); for (let j = 4; j < N; j += 4) g.lineTo(X[j * 2], X[j * 2 + 1]); g.stroke(); }
    else for (let i = 0; i < N - 1; i += 250) { const e = Math.min(N - 1, i + 250); let lo = 1e9, hi = -1e9; for (let j = i; j <= e; j += 1) { const y = X[j * 2 + 1]; if (y < lo) lo = y; if (y > hi) hi = y; } if (hi < -20 || lo > H + 20) continue; g.beginPath(); g.moveTo(X[i * 2], X[i * 2 + 1]); for (let j = i + 1; j <= e; j++) g.lineTo(X[j * 2], X[j * 2 + 1]); g.stroke(); }
    S.forEach((s, i) => { s.el.classList.toggle('drawn', Math.abs(fs - i) < .12); });
  };
  raf = requestAnimationFrame(frame);
  if (location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) requestAnimationFrame(() => { el.scrollIntoView({ behavior: 'instant' }); fs = where(); }); }
  if (/debug/.test(location.search)) window.__ln = { f: () => fs, S };
  return () => { alive = false; cancelAnimationFrame(raf); clearInterval(ck); io.disconnect(); ro.disconnect(); off.forEach((x) => x()); html.classList.remove('ln-on'); };
}
