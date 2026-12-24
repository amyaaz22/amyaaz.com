import { InstancedBufferGeometry, InstancedBufferAttribute, Float32BufferAttribute, Mesh, ShaderMaterial, CanvasTexture, AdditiveBlending, DoubleSide, LinearFilter, DynamicDrawUsage, Plane, Raycaster, Vector2, Vector3 } from 'three';

/* The food fair, drawn on the floor of the hall at real size. Plan coordinates are metres:
   px runs along the hall (30.8), py across it (20.5), exactly as in the plotter. */
export const STALLS = [];
for (const y of [0.6, 17.5]) for (let i = 0; i < 9; i++) STALLS.push([1 + i * 3.2, y, 3, 2.4]);
for (const y of [5.75, 12.35]) for (let i = 0; i < 6; i++) STALLS.push([10.6 + i * 3.2, y, 3, 2.4]);
const MAX = 60, SEG = 16, TILE = 0.6, wx = (py) => py - 10.25, wz = (px) => 15.4 - px;
const LINE_V = /* glsl */ `
  attribute vec3 a, b; attribute vec4 k; attribute vec2 c; uniform vec2 uRes; uniform float uDraw, uRise, uT; varying vec2 vC; varying float vS, vL, vF; varying vec3 vK;
  float e(float x){ x = clamp(x, 0., 1.); return x * x * (3. - 2. * x); }
  void main(){
    float up = e((uRise - k.z * .55) / .45); if (k.w > .5) up = 1.; vec3 A = a, B = b; A.y *= up; B.y *= up; A.y += .012; B.y += .012;
    float on = k.w > 1.5 ? 1. : clamp((uDraw - k.x) / (k.y - k.x), 0., 1.); if (max(a.y, b.y) > .01 && k.w < 1.5) on = step(.002, up);
    vec4 p = viewMatrix * vec4(A, 1.), q = viewMatrix * vec4(B, 1.);
    float n = -.12; if (p.z > n && q.z > n) { gl_Position = vec4(2., 2., 2., 1.); return; }
    if (p.z > n) p = mix(q, p, (n - q.z) / (p.z - q.z)); if (q.z > n) q = mix(p, q, (n - p.z) / (q.z - p.z));
    vec4 P = projectionMatrix * p, Q = projectionMatrix * q; vec2 s = P.xy / P.w * uRes, t = Q.xy / Q.w * uRes, d = t - s; float len = max(length(d), .001); d /= len; vec2 m = vec2(-d.y, d.x);
    vec4 R = c.x < .5 ? P : Q; float z = c.x < .5 ? -p.z : -q.z; float w = clamp(uRes.y * .013 / z, 1.25, 3.4) * 7.; vec2 o = m * (c.y - .5) * 2. * w + d * (c.x < .5 ? -w : w);
    R.xy += o / uRes * R.w; R.z -= .0009 * R.w; gl_Position = R; vC = vec2(c.x, (c.y - .5) * 2.); vS = on; vL = len; vF = smoothstep(.4, 1.6, z) * mix(1., .62, smoothstep(6., 26., z)); vK = vec3(max(a.y, b.y) * up, w, 0.);
  }`;
const LINE_F = /* glsl */ `precision highp float; varying vec2 vC; varying float vS, vL, vF; varying vec3 vK; uniform float uShow; uniform vec3 uCol;
  void main(){ if (vS <= 0. || vC.x > vS) discard; float r = abs(vC.y) * 7., g = exp(-r * r * 1.1) + .16 * exp(-r * .75); float h = vS < .999 ? exp(-abs(vS - vC.x) * vL / 26.) : 0.;
    vec3 col = mix(uCol, vec3(1., .96, .9), exp(-r * r * 3.) * .7) * g * (1.05 + h * 6.); gl_FragColor = vec4(col * vF * uShow, 1.); }`;
const POOL_V = /* glsl */ `attribute vec4 r; attribute vec2 k; attribute vec2 c; uniform float uDraw, uRise; varying vec2 vC, vR; varying float vOn, vUp, vI; void main(){ vC = c; vec2 g = vec2(1.7); vR = r.zw; vec2 q = r.xy - g + c * (r.zw + 2. * g); vOn = k.x < 0. ? 1. : smoothstep(k.x, k.x + .012, uDraw); vUp = k.x < 0. ? 1. : smoothstep(0., 1., clamp((uRise - k.x * .55) / .45, 0., 1.)); vI = k.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(q.y - 10.25, .008, 15.4 - q.x, 1.); gl_Position.z -= .0006 * gl_Position.w; }`;
const POOL_F = /* glsl */ `precision highp float; varying vec2 vC, vR; varying float vOn, vUp, vI; uniform float uShow; uniform vec3 uCol; uniform sampler2D tN; void main(){ vec2 p = (vC - .5) * (vR + 3.4), h = vR * .5, d = abs(p) - h; float o = length(max(d, 0.)), in_ = step(max(d.x, d.y), 0.);
  float l = length(p / (h + .6)); vec3 c = uCol * (in_ * mix(.085, .03, vUp) + vUp * (.17 * exp(-l * l * 1.5) + .045 * exp(-o * 2.2)));
  vec2 u = vec2(p.y, p.x) / 1.15 + .5; if (vI >= 0. && u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) { vec2 g = vec2(mod(vI, 8.), floor(vI / 8.)); c += vec3(1., .93, .84) * texture2D(tN, vec2((g.x + u.x) / 8., 1. - (g.y + 1. - u.y) / 8.)).r * (1. - .7 * vUp) * 1.; }
  gl_FragColor = vec4(c * vOn * uShow, 1.); }`;
const ROOF_V = /* glsl */ `attribute vec4 r; attribute vec2 k; attribute vec3 c; uniform float uRise; varying float vH, vUp, vZ; void main(){ vUp = k.x < 0. ? 1. : smoothstep(0., 1., clamp((uRise - k.x * .55) / .45, 0., 1.)); vec2 q = r.xy + c.xy * r.zw; vH = c.z; vec4 v = viewMatrix * vec4(q.y - 10.25, mix(2.3, 3.05, c.z) * vUp, 15.4 - q.x, 1.); vZ = -v.z; gl_Position = projectionMatrix * v; }`;
const ROOF_F = /* glsl */ `precision highp float; varying float vH, vUp, vZ; uniform float uShow; uniform vec3 uCol; void main(){ gl_FragColor = vec4(uCol * (.05 + .34 * vH * vH) * vUp * uShow * smoothstep(.5, 2., vZ), 1.); }`;

export function fair(scene, res, onChange) {
  const U = { uRes: { value: res }, uDraw: { value: 0 }, uRise: { value: 0 }, uT: { value: 0 }, uShow: { value: 0 }, uCol: { value: new Vector3(1, 0.60, 0.30) } };
  const o = { blending: AdditiveBlending, transparent: true, depthWrite: false, side: DoubleSide };
  const N = MAX + 1, total = N * SEG + 4, A = new Float32Array(total * 3), B = new Float32Array(total * 3), K = new Float32Array(total * 4), R = new Float32Array(N * 4), Q = new Float32Array(N * 2); K.fill(9); Q.fill(9);
  const set = (i, a, b, k) => { A.set(a, i * 3); B.set(b, i * 3); K.set(k, i * 4); };
  const own = []; let count = STALLS.length;
  /* one stall: its outline is traced first, then posts, eaves and roof stand up */
  const put = (n, [px, py, w, d], t0, t1, mode) => {
    const c = [[px, py], [px + w, py], [px + w, py + d], [px, py + d]].map(([x, y]) => [wx(y), wz(x)]), m = [wx(py + d / 2), wz(px + w / 2)], s = n * SEG, P = w + d; let g = 0; const u = [w, d, w, d].map((l) => { const v = g; g += l / 2 / P; return v; });
    for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4], e = u[i + 1] ?? 1; set(s + i, [p[0], 0, p[1]], [q[0], 0, q[1]], [t0 + (t1 - t0) * u[i], t0 + (t1 - t0) * e, t0, mode]); const k = [t0, t1, t0, mode]; const off = mode === 3; const Y = off ? 0 : 2.3, Z = off ? 0 : 3.05; set(s + 4 + i, [p[0], 0, p[1]], [p[0], Y, p[1]], k); set(s + 8 + i, [p[0], Y, p[1]], [q[0], Y, q[1]], k); set(s + 12 + i, [p[0], Y, p[1]], [m[0], Z, m[1]], k); }
    R.set([px, py, w, d], n * 4); Q.set([mode === 0 ? t0 : -1, mode === 3 ? -1 : n], n * 2);
  };
  STALLS.forEach((r, i) => { const t = 0.10 + 0.86 * i / STALLS.length; put(i, r, t, t + 0.05, 0); });
  const X = 10.25, Z = 15.4, h = [[-X, Z], [-X, -Z], [X, -Z], [X, Z]]; h.forEach((p, i) => { const q = h[(i + 1) % 4]; set(N * SEG + i, [p[0] * 0.985, 0, p[1] * 0.99], [q[0] * 0.985, 0, q[1] * 0.99], [i * 0.025, (i + 1) * 0.025, 0, 1]); });
  const inst = (arr, n) => { const a = new InstancedBufferAttribute(arr, n); a.setUsage(DynamicDrawUsage); return a; };
  const g = new InstancedBufferGeometry(); g.setAttribute('c', new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); g.setAttribute('position', new Float32BufferAttribute(new Float32Array(18), 3)); const ia = inst(A, 3), ib = inst(B, 3), ik = inst(K, 4); g.setAttribute('a', ia); g.setAttribute('b', ib); g.setAttribute('k', ik); g.instanceCount = total;
  const lines = new Mesh(g, new ShaderMaterial({ vertexShader: LINE_V, fragmentShader: LINE_F, uniforms: U, ...o }));
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const x = cv.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024); x.fillStyle = '#fff'; x.font = '600 74px "Archivo Variable", Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 64; i++) x.fillText(String(i + 1), (i % 8) * 128 + 64, Math.floor(i / 8) * 128 + 68);
  const tN = new CanvasTexture(cv); tN.minFilter = LinearFilter; tN.generateMipmaps = false;
  const ir = inst(R, 4), iq = inst(Q, 2);
  const pg = new InstancedBufferGeometry(); pg.setAttribute('c', new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); pg.setAttribute('position', new Float32BufferAttribute(new Float32Array(18), 3)); pg.setAttribute('r', ir); pg.setAttribute('k', iq); pg.instanceCount = N;
  const pools = new Mesh(pg, new ShaderMaterial({ vertexShader: POOL_V, fragmentShader: POOL_F, uniforms: { ...U, tN: { value: tN } }, ...o }));
  const rv = []; [[0, 0], [1, 0], [1, 1], [0, 1]].forEach((p, i, l) => { const q = l[(i + 1) % 4]; rv.push(p[0], p[1], 0, q[0], q[1], 0, 0.5, 0.5, 1); });
  const rg = new InstancedBufferGeometry(); rg.setAttribute('c', new Float32BufferAttribute(rv, 3)); rg.setAttribute('position', new Float32BufferAttribute(new Float32Array(36), 3)); rg.setAttribute('r', ir); rg.setAttribute('k', iq); rg.instanceCount = N;
  const roofs = new Mesh(rg, new ShaderMaterial({ vertexShader: ROOF_V, fragmentShader: ROOF_F, uniforms: U, ...o }));
  [pools, roofs, lines].forEach((m, i) => { m.frustumCulled = false; m.renderOrder = 7 + i; m.visible = false; scene.add(m); });
  const flag = () => { ia.needsUpdate = ib.needsUpdate = ik.needsUpdate = ir.needsUpdate = iq.needsUpdate = true; };
  /* the visitor's own stall */
  const ray = new Raycaster(), pl = new Plane(new Vector3(0, 1, 0), 0), v2 = new Vector2(), hit = new Vector3(); let from = null, live = null;
  const at = (nx, ny, cam) => { v2.set(nx, ny); ray.setFromCamera(v2, cam); if (!ray.ray.intersectPlane(pl, hit)) return null; const px = 15.4 - hit.z, py = hit.x + 10.25; return px < 0 || py < 0 || px > 30.8 || py > 20.5 ? null : [px, py]; };
  const snap = (v, m) => Math.min(m, Math.max(0, Math.round(v / TILE) * TILE));
  const clash = (r) => [...STALLS, ...own].some((s) => r[0] < s[0] + s[2] - 0.01 && r[0] + r[2] > s[0] + 0.01 && r[1] < s[1] + s[3] - 0.01 && r[1] + r[3] > s[1] + 0.01);
  const rect = (a, b) => { const x0 = snap(Math.min(a[0], b[0]), 30.6), x1 = snap(Math.max(a[0], b[0]), 30.6), y0 = snap(Math.min(a[1], b[1]), 20.4), y1 = snap(Math.max(a[1], b[1]), 20.4); return [x0, y0, x1 - x0, y1 - y0]; };
  const hide = (n) => { for (let i = 0; i < SEG; i++) K.set([9, 10, 9, 0], (n * SEG + i) * 4); R.set([0, 0, 0, 0], n * 4); Q.set([9, -1], n * 2); };
  hide(MAX); for (let i = STALLS.length; i < MAX; i++) hide(i);
  const commit = (r) => { if (count >= MAX || r[2] < 1.1 || r[3] < 1.1 || clash(r)) return false; own.push(r); put(count, r, 0, 1, 2); count++; flag(); onChange && onChange(); return true; };
  return {
    U, meshes: [pools, roofs, lines],
    show(v, draw, rise) { const on = v > 0.003; pools.visible = roofs.visible = lines.visible = on; U.uShow.value = v; U.uDraw.value = draw; U.uRise.value = rise; },
    total() { return { n: count, area: [...STALLS, ...own].reduce((s, r) => s + r[2] * r[3], 0) }; },
    drawn(d) { return STALLS.filter((_, i) => d >= 0.15 + 0.86 * i / STALLS.length).length + own.length; },
    area(n) { return [...STALLS.slice(0, Math.max(0, n - own.length)), ...own].reduce((s, r) => s + r[2] * r[3], 0); },
    start(nx, ny, cam) { from = at(nx, ny, cam); return !!from; },
    move(nx, ny, cam) { if (!from) return null; const t = at(nx, ny, cam); if (!t) return live; live = rect(from, t); if (live[2] < 0.5 || live[3] < 0.5) { hide(MAX); flag(); return null; } const bad = clash(live); put(MAX, live, 0, 1, 3); flag(); return { w: live[2], d: live[3], bad }; },
    end() { const r = live; from = live = null; hide(MAX); flag(); return r ? commit(r) : false; },
    tap(nx, ny, cam) { const t = at(nx, ny, cam); if (!t) return false; return commit([snap(t[0] - 1.2, 28.2), snap(t[1] - 1.2, 18), 2.4, 2.4]); },
    dispose() { [g, pg, rg, tN].forEach((x) => x.dispose()); [lines, pools, roofs].forEach((m) => m.material.dispose()); },
  };
}
