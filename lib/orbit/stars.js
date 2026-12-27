import { BufferGeometry, BufferAttribute, Points, ShaderMaterial, AdditiveBlending, Vector3 } from 'three';
import { STAR_V, STAR_F } from './shaders';

const LOGO = 'M 77.476 71.750 C 65.521 95.263, 49.910 125.862, 42.786 139.750 L 29.833 165 44.908 165 L 59.983 165 65.500 154 C 68.534 147.950, 71.476 143, 72.038 143 C 73.792 143, 114.484 136.841, 114.802 136.528 C 115.214 136.121, 104.636 130.294, 92.257 124.107 L 82.013 118.988 90.743 101.494 C 95.545 91.872, 99.746 84, 100.078 84 C 100.411 84, 103.639 90.188, 107.252 97.750 C 110.865 105.313, 119.774 123.537, 127.051 138.250 L 140.281 165 155.222 165 L 170.164 165 155.709 136.750 C 147.759 121.213, 132.160 90.613, 121.044 68.750 C 109.928 46.887, 100.468 29, 100.023 29 C 99.577 29, 89.431 48.237, 77.476 71.750';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (u) => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

/* One set of stars for the whole site. They are the logo first, then the sky, then his face, and they can always be pushed about. */
export function makeStars(n, face) {
  const dir = new Float32Array(n * 3), rnd = new Float32Array(n * 4), ox = new Float32Array(n), oy = new Float32Array(n), vx = new Float32Array(n), vy = new Float32Array(n), lg = new Float32Array(n * 2), pos = new Float32Array(n * 3), att = new Float32Array(n * 4);
  let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const band = new Vector3(0.35, 0.62, 0.7).normalize(), q = new Vector3();
  for (let i = 0; i < n; i++) { do { q.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); } while (q.lengthSq() > 1 || q.lengthSq() < 0.01); q.normalize(); if (r() < 0.42) { const k = q.dot(band); q.addScaledVector(band, -k * (0.72 + 0.25 * r())).normalize(); } dir.set([q.x, q.y, q.z], i * 3); rnd.set([r(), r(), r(), r()], i * 4); }
  { const c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d', { willReadFrequently: true }); x.fill(new Path2D(LOGO), 'evenodd'); const d = x.getImageData(0, 0, 200, 200).data, on = []; for (let i = 0; i < 40000; i++) if (d[i * 4 + 3] > 128) on.push(i); for (let i = 0; i < n; i++) { const k = on[Math.floor(r() * on.length)]; lg[i * 2] = ((k % 200) + r() - 100) / 200; lg[i * 2 + 1] = (Math.floor(k / 200) + r() - 97) / 200; } }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3).setUsage(35048)); g.setAttribute('s', new BufferAttribute(att, 4).setUsage(35048));
  const m = new ShaderMaterial({ vertexShader: STAR_V, fragmentShader: STAR_F, uniforms: { uPx: { value: 1 } }, blending: AdditiveBlending, depthTest: false, depthWrite: false }), mesh = new Points(g, m); mesh.frustumCulled = false; mesh.renderOrder = -5;
  const F = face.length / 3;
  /* o: view matrix, size, gather and burst of the logo, how much of the face, brightness, pointer */
  function step(dt, now, o) {
    const e = o.vp, w = o.w, h = o.h, min = Math.min(w, h), L = Math.min(min * 0.44, 340), P = o.ptr, k = Math.min(dt, 0.033), rad = P.down ? 230 : 135, rad2 = rad * rad, calm = Math.exp(-k * 3.6);
    for (let i = 0; i < n; i++) {
      const a = i * 3, b = i * 4, x = dir[a], y = dir[a + 1], z = dir[a + 2], cw = e[3] * x + e[7] * y + e[11] * z; let sx, sy, al, sz, warm = rnd[b + 1] > 0.8 ? 0.15 : 0.55 + 0.45 * rnd[b + 2], seen = cw > 0.02;
      if (seen) { sx = ((e[0] * x + e[4] * y + e[8] * z) / cw * 0.5 + 0.5) * w; sy = (0.5 - (e[1] * x + e[5] * y + e[9] * z) / cw * 0.5) * h; } else { sx = rnd[b] * w; sy = rnd[b + 3] * h; }
      const br = Math.pow(rnd[b + 3], 7); sz = 1.5 + br * 3.6 + rnd[b] * 0.7; al = (0.16 + 0.34 * rnd[b + 2] + br * 0.9) * o.light * (0.86 + 0.14 * Math.sin(now * (0.6 + rnd[b] * 1.6) + i)); if (!seen) al = 0;
      if (o.burst < 1) { /* the logo */
        const u = ease(clamp((o.gather - rnd[b + 1] * 0.45) / 0.55)), tx = w / 2 + lg[i * 2] * L, ty = h / 2 + lg[i * 2 + 1] * L, ang = rnd[b] * 6.283 + (1 - u) * 1.6, far = (0.5 + rnd[b + 3]) * min * 0.75, gx = w / 2 + Math.cos(ang) * far, gy = h / 2 + Math.sin(ang) * far, px = gx + (tx - gx) * u, py = gy + (ty - gy) * u, c = ease(clamp((o.burst - rnd[b + 2] * 0.3) / 0.7)), la = (0.25 + 0.6 * rnd[b + 2]) * clamp(o.gather * 3 - rnd[b + 1]);
        const mx = tx + (tx - w / 2) * 2.6 * Math.sin(c * Math.PI), my = ty + (ty - h / 2) * 2.6 * Math.sin(c * Math.PI); sx = c > 0 ? mx + (sx - tx) * c : px; sy = c > 0 ? my + (sy - ty) * c : py; al = la + (al - la) * c; sz = 1.7 + (sz - 1.7) * c;
      }
      if (o.face > 0 && i < F) { const fi = Math.floor(rnd[b] * 1000) / 1000, u = ease(clamp((o.face - fi * 0.35) / 0.65)); if (u > 0) { const fb = face[a + 2], tx = o.fx + face[a] * o.fs, ty = o.fy + face[a + 1] * o.fs, s = Math.sin(u * Math.PI) * 60 * (rnd[b + 1] - 0.5); sx = (seen ? sx : tx + (rnd[b] - 0.5) * 300) * (1 - u) + tx * u + s; sy = (seen ? sy : ty + (rnd[b + 3] - 0.5) * 300) * (1 - u) + ty * u + s; al = al * (1 - u) + (0.22 + 0.95 * fb) * u; sz = sz * (1 - u) + (1.25 + 1.75 * fb) * o.fd * u; warm = warm * (1 - u) + (0.35 + 0.6 * fb) * u; } } else if (o.face > 0) al *= 1 - 0.55 * o.face;
      /* the pointer pushes them. Held down, it gathers them. Let go, they fly */
      let X = sx + ox[i], Y = sy + oy[i], ax = -ox[i] * 9, ay = -oy[i] * 9;
      if (P.on) { const dx = X - P.x, dy = Y - P.y, d2 = dx * dx + dy * dy; if (d2 < rad2) { const d = Math.sqrt(d2) + 0.01, f = 1 - d / rad; if (P.down) { ax += -dx * 26 * f - dy * 14 * f; ay += -dy * 26 * f + dx * 14 * f; } else { const p = (o.face > 0.5 ? 700 : 1100) * f * f; ax += dx / d * p + P.vx * 1.7 * f; ay += dy / d * p + P.vy * 1.7 * f; } } if (P.fling && d2 < 90000) { const d = Math.sqrt(d2) + 1; vx[i] += dx / d * 620 * (1 - d / 300) * (0.5 + rnd[b]); vy[i] += dy / d * 620 * (1 - d / 300) * (0.5 + rnd[b + 1]); } }
      vx[i] = (vx[i] + ax * k) * calm; vy[i] = (vy[i] + ay * k) * calm; ox[i] += vx[i] * k; oy[i] += vy[i] * k; X = sx + ox[i]; Y = sy + oy[i]; const sp = Math.min(1, (Math.abs(vx[i]) + Math.abs(vy[i])) / 260); al *= 1 + sp * 1.1;
      pos[a] = X / w * 2 - 1; pos[a + 1] = 1 - Y / h * 2; att[b] = sz * 2.1; att[b + 1] = al; att[b + 2] = warm; att[b + 3] = 0;
    }
    P.fling = false; g.attributes.position.needsUpdate = true; g.attributes.s.needsUpdate = true;
  }
  return { mesh, step, free() { g.dispose(); m.dispose(); } };
}
