/* The work, as stars. All one size. Each is a real button; the lines between them are springs. */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; };
export function makeNodes(root, open) {
  const box = root.querySelector('.ob-sky'), cv = box.querySelector('canvas'), x = cv.getContext('2d'), G = [...box.querySelectorAll('.ob-g')].map((el) => ({ el, name: el.querySelector('h3'), N: [...el.querySelectorAll('button')].map((b) => ({ b, x: 0, y: 0, hx: 0, hy: 0, vx: 0, vy: 0, s: hash(b.textContent), hot: 0 })) })), all = G.flatMap((g) => g.N); let w = 0, h = 0, dpr = 1, drag = null, tall = false, shown = 0;
  function size() {
    w = box.clientWidth; h = box.clientHeight; dpr = Math.min(2, devicePixelRatio || 1); cv.width = w * dpr; cv.height = h * dpr; tall = w / h < 0.95; box.classList.toggle('tall', tall);
    if (tall) { const top = h * 0.255, bot = h * 0.95, rows = all.length + G.length * 1.05, u = Math.min(52, (bot - top) / rows); let y = top; G.forEach((g) => { g.name.style.transform = `translate(22px, ${y}px)`; y += u * 1.05; g.N.forEach((n, i) => { n.hx = w * (0.13 + (i % 2 ? 0.2 : 0) + n.s * 0.13); n.hy = y; y += u; }); }); }
    else { const L = w * 0.07, W = w * 0.86, sum = G.reduce((a, g) => a + Math.max(2.4, g.N.length), 0) + (G.length - 1) * 1.1; let at = L; G.forEach((g, k) => { const gw = W * Math.max(2.4, g.N.length) / sum, step = gw / Math.max(1, g.N.length); g.N.forEach((n, i) => { n.hx = at + step * (i + 0.5); n.hy = h * (0.40 + (i % 2 ? 0.17 : 0) + (n.s - 0.5) * 0.10 + (k % 2 ? 0.045 : 0)); }); g.name.style.transform = `translate(${at + step * 0.5 - 7}px, ${h * 0.265}px)`; at += gw + W * 1.1 / sum; }); }
    all.forEach((n) => { n.x = n.hx; n.y = n.hy; });
  }
  const near = (e) => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const down = (n) => (e) => { if (e.button) return; const [a, b] = near(e); drag = { n, a, b, dx: n.x - a, dy: n.y - b, far: 0, id: e.pointerId, touch: e.pointerType === 'touch' }; if (!drag.touch) n.b.setPointerCapture(e.pointerId); };
  const move = (e) => { if (!drag || drag.id !== e.pointerId || drag.touch) return; const [a, b] = near(e); drag.far = Math.max(drag.far, Math.hypot(a - drag.a, b - drag.b)); if (drag.far > 5) { const n = drag.n, X = a + drag.dx, Y = b + drag.dy; n.vx = (X - n.x) * 22; n.vy = (Y - n.y) * 22; n.x = X; n.y = Y; } };
  const up = () => { if (drag) { const d = drag; drag = null; if (d.far > 5) { d.n.skip = true; setTimeout(() => { d.n.skip = false; }, 60); } } };
  all.forEach((n) => { n.b.addEventListener('pointerdown', down(n)); n.b.addEventListener('pointermove', move); n.b.addEventListener('pointerup', up); n.b.addEventListener('pointercancel', up); n.b.addEventListener('click', () => { if (!n.skip) open(+n.b.dataset.p); }); const hot = (v) => () => { n.hot = v; }; n.b.addEventListener('pointerenter', hot(1)); n.b.addEventListener('pointerleave', hot(0)); n.b.addEventListener('focus', hot(1)); n.b.addEventListener('blur', hot(0)); });
  function step(dt, now, vis, ptr) {
    if (Math.abs(vis - shown) > 0.002 || vis > 0) { shown = vis; box.parentElement.style.setProperty('--v', vis.toFixed(3)); } if (vis <= 0.001) return; const k = Math.min(dt, 0.033), r = box.getBoundingClientRect(), px = ptr.on ? ptr.x - r.left : -999, py = ptr.y - r.top;
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
    G.forEach((g) => {
      g.N.forEach((n, i) => { if (drag && drag.n === n && drag.far > 5) return; const t = now * 0.5 + n.s * 20; let ax = (n.hx + Math.cos(t) * 4 - n.x) * 16, ay = (n.hy + Math.sin(t * 1.3) * 4 - n.y) * 16; [g.N[i - 1], g.N[i + 1]].forEach((o) => { if (!o) return; ax += (o.x - o.hx - (n.x - n.hx)) * 26; ay += (o.y - o.hy - (n.y - n.hy)) * 26; }); n.vx = (n.vx + ax * k) * Math.exp(-k * 3.4); n.vy = (n.vy + ay * k) * Math.exp(-k * 3.4); n.x += n.vx * k; n.y += n.vy * k; });
      g.N.forEach((n, i) => { n.b.style.transform = `translate(${n.x.toFixed(1)}px, ${n.y.toFixed(1)}px)`; const o = g.N[i + 1]; if (!o) return; const draw = clamp(vis * (g.N.length + 1) - i, 0, 1); if (draw <= 0) return; const dx = o.x - n.x, dy = o.y - n.y, d = Math.hypot(dx, dy) || 1, a = 15, ex = n.x + dx * draw, ey = n.y + dy * draw, on = Math.max(n.hot, o.hot), mid = clamp(1 - Math.hypot((n.x + o.x) / 2 - px, (n.y + o.y) / 2 - py) / 220, 0, 1); if (d < 34) return; x.beginPath(); x.moveTo(n.x + dx / d * a, n.y + dy / d * a); x.lineTo(ex - dx / d * a * draw, ey - dy / d * a * draw); x.strokeStyle = `rgba(255,222,184,${(0.26 + 0.3 * mid + 0.4 * on) * clamp(vis * 2, 0, 1)})`; x.lineWidth = 1 + on * 0.6; x.stroke(); });
    });
  }
  size(); return { size, step };
}
