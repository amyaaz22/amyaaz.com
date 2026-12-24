import {
  WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, Float32BufferAttribute, PlaneGeometry, BoxGeometry, Mesh, Points,
  ShaderMaterial, TextureLoader, Texture, WebGLRenderTarget, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping,
  ClampToEdgeWrapping, NoColorSpace, DoubleSide, BackSide, AdditiveBlending, Vector2, Vector3, Matrix4,
} from 'three';
import { fair } from './fair';
import { sound } from './sound';

/* The hall is measured in metres. x runs across it, y up, and -z is ahead of you as you arrive.
   Its light was path traced once and stored; this file only hangs the work, moves the visitor and
   reflects the ceiling in the floor. */
const A = '/assets/hall/';
const H = 11, DEPTH = 1.5, CX = 5.125, CZ = (r) => 11.55 - r * 7.7;
/* Seven bays hold work and the eighth is open. With more than seven projects the visitor keeps walking the
   same loop, and the bays out of sight are rehung with what comes next. */
const BAYS = [{ x: -CX, z: CZ(2) }, { x: -CX, z: CZ(3) }, { x: CX, z: CZ(3) }, { x: CX, z: CZ(2) }, { x: CX, z: CZ(1) }, { x: CX, z: CZ(0) }, { x: -CX, z: CZ(0) }];
const SKY = { x: -CX, z: CZ(1) }, POOL = { x: -0.3, z: CZ(1) - 0.6 };

const COMMON = /* glsl */ `
  precision highp float;
  uniform float uLinear, uExp;
  float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec3 film(vec3 c){ c *= uExp; c = c * c / (c + .055); c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }
  vec4 finish(vec3 c){ if (uLinear > .5) return vec4(c, 1.); return vec4(film(c) + (h12(gl_FragCoord.xy) - .5) / 160., 1.); }
  vec3 dec(vec3 c){ return c * c; }
`;
const ROOM_V = /* glsl */ `varying vec3 vP, vN; varying vec2 vU; void main(){ vP = position; vN = normal; vU = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const ROOM_F = COMMON + /* glsl */ `
  varying vec3 vP, vN; varying vec2 vU; uniform sampler2D tA, tB, tG; uniform float uA, uB;
  float line(float d, float w){ float f = fwidth(d) + 1e-5; return 1. - smoothstep(w - f, w + f, abs(d)); }
  void main(){
    vec3 n = abs(vN); vec2 p; vec2 cell;
    if (n.y > .9) { p = vec2(vP.x, vP.z + 15.4); cell = vec2(5.125, 3.85); }
    else if (n.y > .2) { p = n.x > n.z ? vec2(vP.z, vP.y) : vec2(vP.x, vP.y); cell = vec2(50.); }
    else { p = n.x > n.z ? vec2(vP.z + 15.4 - 1.925, vP.y) : vec2(vP.x + 10.25 - 2.5625, vP.y); cell = vec2(n.x > n.z ? 1.925 : 1.708, 11. / 6.); }
    vec3 g = texture2D(tG, p / 3.1).rgb, g2 = texture2D(tG, p / 11.7 + .37).rgb, g3 = texture2D(tG, p / .83).rgb;
    float alb = 1. + (g2.b - .5) * .30 + (g.b - .5) * .10 + (g3.g - .5) * .07; alb *= 1. - .35 * g.r;
    vec2 q = p / cell, id = floor(q), f = (fract(q) - .5) * cell;
    if (cell.x < 40.) {
      alb *= 1. + (h12(id + 7.3) - .5) * .11;
      vec2 e = cell * .5 - abs(f); alb *= 1. - .62 * max(line(e.x, .007), line(e.y, .007));
      vec2 t = abs(f) - (cell * .5 - .38); float r = length(t), w = fwidth(r) + .001; alb *= 1. - .55 * (1. - smoothstep(.022 - w, .022 + w, r)) * step(w, .05);
    }
    vec3 lA = dec(texture2D(tA, vU).rgb); lA = mix(vec3(dot(lA, vec3(.3, .55, .15))), lA, .55); vec3 L = lA * uA + dec(texture2D(tB, vU).rgb) * uB;
    gl_FragColor = finish(vec3(.485, .470, .450) * alb * L);
  }`;
const FLOOR_F = COMMON + /* glsl */ `
  varying vec3 vP, vN; varying vec2 vU; uniform sampler2D tA, tB, tG, tL, tR; uniform float uA, uB, uSun, uMirror, uGrid; uniform vec2 uRes; uniform vec4 uPool;
  void main(){
    vec2 p = vP.xz + vec2(10.25, 15.4), q = p / .6, id = floor(q), f = fract(q); float h = h12(id + 3.1);
    vec3 g = texture2D(tG, p / 1.7 + h * 3.).rgb, g2 = texture2D(tG, p / .47 + h).rgb;
    float alb = 1. + (g.b - .5) * .22 + (g2.g - .5) * .16 + (h - .5) * .20; alb += g.r * .22;
    vec2 e = (.5 - abs(f - .5)) * .6, w = fwidth(p) + 1e-5; float grout = 1. - min(smoothstep(.0015 - w.x, .0015 + w.x, e.x), smoothstep(.0015 - w.y, .0015 + w.y, e.y)); grout *= clamp(.006 / max(w.x, w.y), .35, 1.);
    vec3 lA = dec(texture2D(tA, vU).rgb); lA = mix(vec3(dot(lA, vec3(.3, .55, .15))), lA, .55); vec3 L = lA * uA + dec(texture2D(tB, vU).rgb) * uB;
    vec2 u = (vP.xz - uPool.xy) / uPool.zw + .5; float s = 0.;
    if (all(greaterThan(u, vec2(-.02))) && all(lessThan(u, vec2(1.02)))) s = textureLod(tL, vec2(u.x, 1. - u.y), 2.2).r * .75 + textureLod(tL, vec2(u.x, 1. - u.y), 3.8).r * .25;
    vec3 col = vec3(.080, .077, .074) * alb * (1. - .5 * grout) * (L + vec3(1., .93, .82) * s * uSun);
    col += vec3(1., .60, .30) * grout * uGrid;
    vec3 V = normalize(cameraPosition - vP); float c = clamp(V.y, 0., 1.), F = .075 + .80 * pow(1. - c, 3.6);
    if (uMirror > .5) {
      vec2 r = gl_FragCoord.xy / uRes + (vec2(h, h12(id + 9.7)) - .5) * .008 + (g2.gb - .5) * .0012; float lod = 1.1 + 1.6 * c; vec2 o = vec2(1., uRes.x / uRes.y) * .0030 * (lod + .5);
      vec3 R = textureLod(tR, r, lod).rgb * .36 + (textureLod(tR, r + o, lod).rgb + textureLod(tR, r - o, lod).rgb + textureLod(tR, r + o * vec2(1., -1.), lod).rgb + textureLod(tR, r + o * vec2(-1., 1.), lod).rgb) * .16;
      col += R * F * (1. - grout * .8);
    }
    gl_FragColor = finish(col);
  }`;
const QUAD_V = /* glsl */ `varying vec2 vU; varying vec3 vP; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const WORK_F = COMMON + /* glsl */ `
  varying vec2 vU; varying vec3 vP; uniform sampler2D t1, t2; uniform float uOn, uMix;
  void main(){
    vec3 a = texture2D(t1, vU).rgb; if (uMix > .001) a = mix(a, texture2D(t2, vU).rgb, uMix);
    vec2 e = min(vU, 1. - vU); float v = mix(.86, 1., smoothstep(0., .10, min(e.x * 1.6, e.y)));
    vec3 lin = pow(a, vec3(2.2)) * v;
    if (uLinear > .5) gl_FragColor = vec4(lin * .9 * uOn, 1.);
    else gl_FragColor = vec4(mix(vec3(.03, .028, .026), pow(lin, vec3(1. / 2.2)), uOn) + (h12(gl_FragCoord.xy) - .5) / 200., 1.);
  }`;
const PLATE_F = COMMON + /* glsl */ `
  varying vec2 vU; varying vec3 vP; uniform sampler2D tL; uniform vec4 uPlate; uniform float uSun;
  void main(){
    vec2 u = (vP.xz - uPlate.xy) / uPlate.zw + .5; u.y = 1. - u.y; float m = texture2D(tL, u).r, edge = texture2D(tL, u + vec2(.004, -.006)).r;
    vec3 sky = vec3(.34, .318, .28) * uSun * (.75 + .25 * smoothstep(1., 0., length(u - vec2(.7, .55))));
    vec3 c = mix(vec3(.020, .018, .016), vec3(.02, .017, .013) * uSun, clamp(edge - m, 0., 1.)); gl_FragColor = finish(mix(c, sky, m));
  }`;
const SHAFT_F = COMMON + /* glsl */ `
  varying vec3 vP; uniform sampler2D tL; uniform vec4 uPlate, uPool; uniform float uSun, uSteps;
  void main(){
    vec3 d = vP - cameraPosition; float len = length(d); d /= len;
    float t0 = 0., t1 = len; vec3 lo = vec3(-9.2, 0., -1.2), hi = vec3(3.8, 10.98, 8.4), a = (lo - cameraPosition) / d, b = (hi - cameraPosition) / d, mn = min(a, b), mx = max(a, b);
    t0 = max(max(mn.x, mn.y), max(mn.z, 0.)); t1 = min(min(mx.x, mx.y), mx.z); if (t1 <= t0) discard;
    float st = (t1 - t0) / uSteps, t = t0 + st * h12(gl_FragCoord.xy), s = 0.;
    for (int i = 0; i < 40; i++) { if (float(i) >= uSteps) break; vec3 p = cameraPosition + d * t; float k = 1. - p.y / 12.5; vec2 c = mix(uPlate.xy, uPool.xy, k), u = (p.xz - c) / uPool.zw + .5; u.y = 1. - u.y;
      if (u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) s += textureLod(tL, u, 3.7 + k).r * (.55 + .45 * p.y / 11.); t += st; }
    float f = s * st * .0085 * uSun; gl_FragColor = vec4(vec3(1., .91, .78) * (1. - exp(-f)), 1.);
  }`;
const DUST_V = /* glsl */ `attribute float r; uniform float uT, uPx; uniform sampler2D tL; uniform vec4 uPlate, uPool; varying float vA;
  void main(){ vec3 p = position; p.x += sin(uT * .11 + r * 40.) * .5; p.z += cos(uT * .09 + r * 71.) * .5; p.y = mod(p.y - uT * (.02 + .03 * r), 10.6) + .1;
    float k = 1. - p.y / 12.5; vec2 c = mix(uPlate.xy, uPool.xy, k); p.xz += c; vec2 u = (p.xz - c) / uPool.zw + .5; float m = textureLod(tL, vec2(u.x, 1. - u.y), 2.).r;
    vec4 v = viewMatrix * vec4(p, 1.); vA = m * (.35 + .65 * r) * smoothstep(.5, 1.6, -v.z); gl_Position = projectionMatrix * v; gl_PointSize = clamp(uPx * (.007 + .008 * r) / -v.z, 1., 5.); }`;
const DUST_F = /* glsl */ `precision mediump float; varying float vA; uniform float uSun; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1., .88, .7) * vA * uSun * .55 * smoothstep(.5, .1, d), 1.); }`;

const ease = (x) => x * x * x * (x * (x * 6 - 15) + 10), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const RAD = Math.PI / 180;

export function start() {
  const root = document.getElementById('hl'), canvas = document.getElementById('hl-c'); if (!root || !canvas) return () => {};
  let gl; try { gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { root.classList.add('flat'); return () => {}; }
  root.classList.add('live');
  gl.outputColorSpace = 'srgb-linear'; gl.autoClear = true; gl.setClearColor(0x050504, 1);
  const WORKS = JSON.parse(root.dataset.works).map((w, i) => ({ ...BAYS[i % 7], ...w })), N = WORKS.length, LAST = 3 + N, FS = (WORKS.some((w) => w.scene === 'fair') ? WORKS.findIndex((w) => w.scene === 'fair') + 3 : -99);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
  const scene = new Scene(), cam = new PerspectiveCamera(50, 1, 0.1, 80), mcam = new PerspectiveCamera(50, 1, 0.1, 80); mcam.matrixWorldAutoUpdate = false;
  const flip = new Matrix4().makeScale(1, -1, 1);
  const rt = new WebGLRenderTarget(512, 512, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
  const V = (v) => ({ value: v }), blank = new Texture();
  const U = { uLinear: V(0), uExp: V(1.75), uA: V(0), uB: V(0), uSun: V(0), uRes: V(new Vector2(1, 1)), uMirror: V(1), uGrid: V(0), uT: V(0), uPx: V(1), uSteps: V(touch ? 22 : 28), tA: V(blank), tG: V(blank), tL: V(blank), tR: V(rt.texture) };
  const pool = V(null), plate = V(null); const P4 = (x, z) => ({ x, y: z, z: 7.4, w: 4.2, isVector4: true });
  pool.value = P4(POOL.x, POOL.z); plate.value = P4(SKY.x, SKY.z);
  const mats = [], mat = (vs, fs, u, o = {}) => { const m = new ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...U, uPool: pool, uPlate: plate, ...u }, ...o }); mats.push(m); return m; };
  const loader = new TextureLoader(), geos = [], texs = []; let dead = false, ready = false, raf = 0;
  const tex = (f, o = {}) => new Promise((ok, no) => loader.load((o.base || A) + f + '.webp', (t) => { t.colorSpace = NoColorSpace; t.anisotropy = o.an || 1; if (o.rep) t.wrapS = t.wrapT = RepeatWrapping; else t.wrapS = t.wrapT = ClampToEdgeWrapping; if (o.flat) { t.generateMipmaps = false; t.minFilter = LinearFilter; } texs.push(t); ok(t); }, undefined, no));
  const an = Math.min(8, gl.capabilities.getMaxAnisotropy());
  const panels = [], extras = [], snd = sound(); let shaft, fr = null, keys = [];

  (async () => {
    const [geo, rs, rw, fs, fw, grain, letters] = await Promise.all([fetch(A + 'room.json').then((r) => r.json()), tex('room-sun', { flat: 1 }), tex('room-works', { flat: 1 }), tex('floor-sun', { flat: 1 }), tex('floor-works', { flat: 1 }), tex('grain', { rep: 1, an }), tex('letters', { an })]);
    if (dead) return;
    U.tG.value = grain; U.tL.value = letters;
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(geo.p, 3)); g.setAttribute('normal', new Float32BufferAttribute(geo.n, 3)); g.setAttribute('uv', new Float32BufferAttribute(geo.u, 2)); geos.push(g);
    const kA = V(0), kB = V(0), fA = V(0), fB = V(0);
    const room = new Mesh(g, mat(ROOM_V, ROOM_F, { tA: V(rs), tB: V(rw), uA: kA, uB: kB }, { side: DoubleSide })); room.frustumCulled = false; scene.add(room);
    const fg = new BufferGeometry(); fg.setAttribute('position', new Float32BufferAttribute([-10.25, 0, 15.4, 10.25, 0, 15.4, 10.25, 0, -15.4, -10.25, 0, 15.4, 10.25, 0, -15.4, -10.25, 0, -15.4], 3)); fg.setAttribute('normal', new Float32BufferAttribute(Array(6).fill([0, 1, 0]).flat(), 3)); fg.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); geos.push(fg);
    const floor = new Mesh(fg, mat(ROOM_V, FLOOR_F, { tA: V(fs), tB: V(fw), uA: fA, uB: fB })); scene.add(floor);
    root._k = { kA, kB, fA, fB, floor };
    const q = new PlaneGeometry(8, 5); geos.push(q);
    BAYS.forEach((w) => { const m = mat(QUAD_V, WORK_F, { t1: V(blank), t2: V(blank), uOn: V(0), uMix: V(0) }, { side: DoubleSide }); const o = new Mesh(q, m); o.rotation.x = Math.PI / 2; o.position.set(w.x, H + DEPTH - 0.01, w.z); scene.add(o); panels.push({ o, m, n: -1, on: 0, have: false, two: false }); });
    const pl = new Mesh(q, mat(QUAD_V, PLATE_F, {}, { side: DoubleSide })); pl.rotation.x = Math.PI / 2; pl.position.set(SKY.x, H + DEPTH - 0.01, SKY.z); scene.add(pl);
    const bx = new BoxGeometry(13, 10.98, 9.6); geos.push(bx);
    shaft = new Mesh(bx, mat(QUAD_V, SHAFT_F, {}, { side: BackSide, blending: AdditiveBlending, depthTest: false, depthWrite: false, transparent: true })); shaft.position.set(-2.7, 5.49, 3.6); shaft.renderOrder = 5; scene.add(shaft); extras.push(shaft);
    const N = 420, dp = [], dr = []; for (let i = 0; i < N; i++) { dp.push((Math.random() - 0.5) * 7.2, Math.random() * 10.6, (Math.random() - 0.5) * 4); dr.push(Math.random()); }
    const dg = new BufferGeometry(); dg.setAttribute('position', new Float32BufferAttribute(dp, 3)); dg.setAttribute('r', new Float32BufferAttribute(dr, 1)); geos.push(dg);
    const dust = new Points(dg, mat(DUST_V, DUST_F, {}, { blending: AdditiveBlending, depthWrite: false, transparent: true })); dust.frustumCulled = false; dust.renderOrder = 6; scene.add(dust); extras.push(dust);
    fr = fair(scene, U.uRes.value, hudText); ready = true; size(); t0 = performance.now(); root.classList.add('on'); loop(t0);
    rehang(0);
  })().catch((e) => { console.error(e); root.classList.remove('live'); root.classList.add('flat'); });

  /* which project hangs in which bay, given the one being looked at; pictures are loaded and released as they pass */
  const cache = new Map();
  const picture = (f) => { if (!cache.has(f)) cache.set(f, tex('works/' + f, { an, base: '/assets/' }).then((t) => { gl.initTexture(t); return t; }).catch(() => null)); return cache.get(f); };
  let at7 = -1;
  function rehang(k) {
    if (k === at7) return; at7 = k; const keep = new Set();
    panels.forEach((p, b) => {
      let n = k + ((b - k) % 7 + 7) % 7; if (n - k > 3) n -= 7; if (n < 0) n += 7; if (n >= N) n -= 7; if (n < 0 || n >= N) n = -1;
      if (n >= 0) WORKS[n].img.forEach((f) => keep.add(f)); if (n === p.n) return; p.n = n; p.on = 0; p.have = p.two = false; if (n < 0) return;
      const w = WORKS[n]; picture(w.img[0]).then((t) => { if (t && p.n === n) { p.m.uniforms.t1.value = t; p.have = true; } }); if (w.img[1]) picture(w.img[1]).then((t) => { if (t && p.n === n) { p.m.uniforms.t2.value = t; p.two = true; } });
    });
    cells.forEach((c, b) => { if (b > 6) return; const n = panels[b].n; c.hidden = n < 0; if (n >= 0) { c.dataset.i = n + 3; c.firstElementChild.textContent = WORKS[n].name; } });
    for (const [f, t] of cache) if (!keep.has(f)) { cache.delete(f); t.then((x) => { if (x) { x.dispose(); texs.splice(texs.indexOf(x), 1); } }); }
  }

  /* where the visitor stands, one place per section */
  let vw = 1, vh = 1, tall = false, S = [];
  function size() {
    vw = innerWidth; vh = canvas.clientHeight || innerHeight; tall = vw / vh < 0.85;
    const dpr = Math.min(devicePixelRatio || 1, touch ? 1.6 : 1.75, Math.sqrt(3.4e6 / (vw * vh)) || 1); gl.setPixelRatio(dpr); gl.setSize(vw, vh, false); cam.aspect = vw / vh;
    U.uRes.value.set(gl.domElement.width, gl.domElement.height); U.uPx.value = gl.domElement.height; const k = 0.5; rt.setSize(Math.round(vw * dpr * k), Math.round(vh * dpr * k));
    const asp = vw / vh, wf = tall ? 74 : 50, half = Math.tan(wf * RAD / 2);
    const dist = Math.max(8 / (2 * half * asp * (tall ? 1.0 : 0.80)), 5 / (2 * half * (tall ? 0.6 : 0.69)));
    const y = Math.max(0.6, H + DEPTH - dist), off = (tall ? 0.10 : 0.092) * 2 * half * (H + DEPTH - y);
    const work = (w) => ({ x: w.x, y, z: w.z - off, p: 90, yaw: 0, f: wf });
    const fw = tall ? 86 : 46, fh = Math.tan(fw * RAD / 2) * asp, nd = 7.4 / (2 * fh * (tall ? 0.94 : 0.62));
    const pi = tall ? 58 : 47; S = [
      { x: POOL.x, y: nd * Math.sin(pi * RAD), z: POOL.z + nd * Math.cos(pi * RAD), p: -pi, yaw: 0, f: fw },
      { x: tall ? 0 : -0.3, y: 1.7, z: 14.2, p: tall ? 12 : 9, yaw: 0, f: tall ? 82 : 62 },
      { x: 0, y: 0.9, z: tall ? 5 : 8.6, p: tall ? 84 : 64, yaw: 0, f: tall ? 96 : 82 },
      ...WORKS.map(work), work(SKY),
    ];
    /* the fair: drop from the ceiling, watch it being drawn, then walk through it */
    const air = tall ? { x: 0, y: 10.6, z: 13.6, p: -54, yaw: 0, f: 84 } : { x: 0, y: 10.3, z: 15.1, p: -40, yaw: 0, f: 66 };
    keys = FS < 0 ? [] : [[0, S[FS]], [0.07, S[FS]], [0.22, air], [0.62, { ...air, y: air.y - 0.7, z: air.z - 0.6 }], [0.74, { x: 0, y: 1.65, z: 13.2, p: 3, yaw: 0, f: tall ? 80 : 60 }], [0.88, { x: 0, y: 1.65, z: 2.2, p: 5, yaw: 0, f: tall ? 80 : 60 }], [1, S[FS + 1]]];
  }
  const dlg = root.querySelector('dialog'); root.querySelector('.hl-x').addEventListener('click', () => { dlg.showModal(); }); dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  const secs = [...root.querySelectorAll('.hl-s')], caps = [...root.querySelectorAll('.hl-t')], cells = [...root.querySelectorAll('.hl-p button')], plan = root.querySelector('.hl-p');
  let tops = []; const measure = () => { tops = secs.map((s) => s.offsetTop); }; measure();
  const want = () => { const y = Math.max(0, scrollY) + 1; let i = 0; while (i < tops.length - 1 && tops[i + 1] <= y) i++; const n = tops[i + 1] ?? tops[i] + innerHeight; return Math.min(secs.length - 1, i + clamp((y - tops[i]) / (n - tops[i]))); };
  const go = (i) => scrollTo({ top: tops[i] + 2, behavior: calm ? 'auto' : 'smooth' });
  root.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.i; if (dlg.open) dlg.close(); hop = i; scrollTo({ top: tops[i] + 2, behavior: 'auto' }); }));
  /* choosing a work flies straight to it instead of passing the others */
  let hop = -1, fly = null;
  const pose = (s) => {
    if (s >= FS && s < FS + 1) { s -= FS; let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= s) i++; const [a0, a] = keys[i], [b0, b] = keys[i + 1], e = ease(clamp((s - a0) / (b0 - a0))), o = { lx: 0, ly: 0 }; for (const k of ['x', 'y', 'z', 'p', 'yaw', 'f']) o[k] = mix(a[k], b[k], e); return o; }
    const i = Math.min(S.length - 2, Math.floor(s)), f = s - i, a = S[i], b = S[Math.min(i + 1, S.length - 1)], e = ease(clamp((f - 0.42) / 0.58)), arc = Math.sin(Math.PI * e), over = i >= 3;
    const o = {}; for (const k of ['x', 'y', 'z', 'p', 'yaw', 'f']) o[k] = mix(a[k], b[k], e);
    o.y = Math.max(0.5, o.y - (over ? (tall ? 0.4 : 1.7) * arc : 0)); o.lx = over ? Math.sign(b.x - a.x) * 13 * arc : 0; o.ly = over ? -Math.sign(b.z - a.z) * 13 * arc : 0;
    return o;
  };
  const hud = root.querySelector('.hl-h'), hudN = hud.querySelector('b'), hudA = hud.querySelector('i'), tag = root.querySelector('.hl-g'), sb = root.querySelector('.hl-n'); let shown = -1;
  function hudText(n = shown) { if (n < 0) n = 0; const d = fr.drawn(fr.U.uDraw.value); hudN.textContent = d; hudA.textContent = fr.area(d).toFixed(1); }
  sb.addEventListener('click', () => { const v = snd.toggle(); sb.setAttribute('aria-pressed', v); sb.textContent = v ? 'Sound on' : 'Sound off'; });
  /* draw a stall of your own */
  let plot = false, down = null; const nx = (e) => [e.clientX / vw * 2 - 1, 1 - e.clientY / vh * 2];
  const pd = (e) => { if (!plot || e.pointerType !== 'mouse' || e.button) return; if (fr.start(...nx(e), cam)) { down = true; canvas.setPointerCapture(e.pointerId); e.preventDefault(); } };
  const pm = (e) => { if (!down) return; const m = fr.move(...nx(e), cam); tag.classList.toggle('in', !!m); if (m) { tag.style.transform = `translate(${e.clientX + 18}px, ${e.clientY + 18}px)`; tag.textContent = m.bad ? 'Already taken' : `${m.w.toFixed(1)} × ${m.d.toFixed(1)} m, ${(m.w * m.d).toFixed(1)} m²`; } };
  const pu = () => { if (!down) return; down = null; tag.classList.remove('in'); if (fr.end()) { snd.place(); hudText(); } };
  const tap = (e) => { if (!plot || !touch) return; if (fr.tap(...nx(e), cam)) { snd.place(); hudText(); } };
  canvas.addEventListener('pointerdown', pd); canvas.addEventListener('pointermove', pm); canvas.addEventListener('pointerup', pu); canvas.addEventListener('pointercancel', pu); canvas.addEventListener('click', tap);
  let risen = false, cur = -1, mx = 0, my = 0, sx = 0, sy = 0, pos = 0, t0 = 0, last = 0, lit = 0, act = -1, vis = !document.hidden;
  const tilt = { on: false, b: 0, g: 0, sb: 0, sg: 0, seen: false };
  const onMove = (e) => { if (e.pointerType === 'mouse') { mx = e.clientX / vw * 2 - 1; my = e.clientY / vh * 2 - 1; } };
  const onOri = (e) => { if (e.beta == null) return; tilt.b = e.beta; tilt.g = clamp(e.gamma || 0, -40, 40); if (!tilt.seen) { tilt.seen = true; tilt.sb = tilt.b; } };
  const btn = root.querySelector('.hl-raise');
  if (btn && touch && 'DeviceOrientationEvent' in window) {
    btn.hidden = false; btn.addEventListener('click', async () => {
      try { const D = window.DeviceOrientationEvent; if (D.requestPermission && (await D.requestPermission()) !== 'granted') return; addEventListener('deviceorientation', onOri); tilt.on = true; btn.textContent = 'Now raise your phone'; } catch (e) { btn.hidden = true; }
    });
  }
  const eul = (p, y) => { cam.rotation.set(p * RAD, y * RAD, 0, 'YXZ'); };
  function loop(now) {
    if (dead) return; raf = requestAnimationFrame(loop); if (!vis) return;
    const dt = clamp((now - (last || now)) / 1000, 0, 0.05); last = now; step(now, dt);
  }
  function step(now, dt) {
    const T = (now - t0) / 1000, w = want(); U.uT.value = T;
    if (hop >= 0) { fly = { from: { ...now_ }, to: hop, t: 0 }; pos = hop; hop = -1; }
    pos += (w - pos) * (calm ? 1 : 1 - Math.exp(-dt * 6)); if (Math.abs(w - pos) < 1e-4) pos = w;
    let o = pose(pos);
    if (fly) { fly.t += dt / (calm ? 0.01 : 1.7); const e = ease(clamp(fly.t)), a = fly.from, r = {}, arc = Math.sin(Math.PI * e); for (const k of ['x', 'y', 'z', 'p', 'yaw', 'f']) r[k] = mix(a[k], o[k], e); r.lx = Math.sign(Math.round(o.x - a.x)) * 9 * arc; r.ly = -Math.sign(Math.round(o.z - a.z)) * 9 * arc; r.y = Math.max(0.5, r.y - (a.p > 60 && o.p > 60 ? 1.6 * arc : 0)); o = r; if (fly.t >= 1) fly = null; }
    /* a phone held up is a head tilted back */
    if (tilt.on && tilt.seen) {
      tilt.sb += (tilt.b - tilt.sb) * (1 - Math.exp(-dt * 9)); tilt.sg += (tilt.g - tilt.sg) * (1 - Math.exp(-dt * 6));
      if (pos < 2.4 && !fly) { const pit = clamp(tilt.sb - 90, -60, 90), k = pit < 9 ? ss(-50, 9, pit) : 1 + ss(9, 78, pit) * 2; o = pose(clamp(k, 0, 2)); o.p = mix(o.p, pit, 0.6); if (pit > 74 && Math.abs(w - pos) < 0.05) { btn.hidden = true; hop = 3; scrollTo({ top: tops[3] + 2, behavior: 'auto' }); } }
      o.lx += clamp(-tilt.sg * 0.18, -6, 6);
    }
    now_ = o; sx += (mx - sx) * (1 - Math.exp(-dt * 3)); sy += (my - sy) * (1 - Math.exp(-dt * 3));
    cam.position.set(o.x + sx * 0.28, o.y, o.z + (o.p > 60 ? sy * 0.28 : 0)); cam.fov = o.f; eul(o.p, o.yaw); cam.rotateY((o.lx - sx * 2.2) * RAD); cam.rotateX((o.ly - sy * 1.6) * RAD); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    /* light: the sun comes out, the name lands, and the ceiling wakes as you raise your head */
    const sun = calm ? 1 : ss(0.3, 3.4, T), up = ss(-20, 40, o.p), K = root._k; lit += ((up > 0.15 || pos > 2.2 ? 1 : 0) - lit) * (1 - Math.exp(-dt * 1.6));
    rehang(clamp(Math.round(pos) - 3, 0, N - 1));
    const q = pos - FS; let sum = 0; panels.forEach((p, i) => { const d = ss(i * 0.07, i * 0.07 + 0.5, lit) * (p.have ? 1 : 0); p.on += (d - p.on) * (1 - Math.exp(-dt * 5)); p.m.uniforms.uOn.value = p.on; sum += p.on;
      const st = p.n + 3, f = pos - st; p.m.uniforms.uMix.value = p.two ? ss(0.12, 0.24, f) * (f < 1.6 ? 1 : 0) : 0; });
    const dark = fly ? 0 : ss(0.09, 0.2, q) * (1 - ss(0.88, 0.985, q)), dim = 1 - dark, draw = clamp((q - 0.17) / 0.33), rise = ss(0.6, 0.74, q);
    if (dark > 0.001) panels.forEach((p, i) => { p.m.uniforms.uOn.value = p.on * (p.n + 3 === FS ? 1 - dark * 0.8 : 1 - dark * 0.985); });
    fr.show(dark, draw, rise); U.uGrid.value = 0.085 * dark * ss(0.14, 0.3, q) * (1 - rise * 0.8); if (dark > 0) { const d = fr.drawn(draw); if (d !== shown) { if (d > shown) snd.tick(d); shown = d; hudText(); } } else shown = -1;
    if ((rise > 0.02) !== risen) { risen = rise > 0.02; if (risen) snd.thud(); }
    const pl = dark > 0.9 && q > 0.2 && q < 0.63; if (pl !== plot) { plot = pl; canvas.style.cursor = pl && !touch ? 'crosshair' : ''; hud.classList.toggle('in', pl); hud.classList.toggle('done', false); }
    hud.classList.toggle('done', draw >= 0.999);
    const wk = sum / panels.length * (1 - dark * 0.97), m = MAX; U.uSun.value = dim * sun * (8.2 + 0.9 * Math.sin(T * 0.23) + 0.6 * Math.sin(T * 0.57 + 1.3)) * (1 - 0.5 * ss(LAST - 0.8, LAST - 0.1, pos)); K.kA.value = m.rs * sun * 0.42 * (1 - dark * (0.93 - 0.10 * rise)); K.fA.value = m.fs * sun * 0.42 * (1 - dark * 0.95); K.kB.value = m.rw * wk * 0.21; K.fB.value = m.fw * wk * 0.20;
    shaft.visible = (o.p < 88 || pos > LAST - 0.6) && dim > 0.02;
    U.uMirror.value = 0;
    if (o.p < 62 || Math.abs(o.lx) + Math.abs(o.ly) > 6 && o.p < 70) {
      extras.forEach((e) => { e.userData.v = e.visible; e.visible = false; }); K.floor.visible = false; U.uLinear.value = 1; const pv = fr.meshes[0].visible; fr.meshes[0].visible = false;
      mcam.projectionMatrix.copy(cam.projectionMatrix); mcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse); mcam.matrixWorldInverse.copy(cam.matrixWorldInverse).multiply(flip); mcam.matrixWorld.copy(mcam.matrixWorldInverse).invert();
      gl.setRenderTarget(rt); gl.render(scene, mcam); gl.setRenderTarget(null); U.uLinear.value = 0; K.floor.visible = true; fr.meshes[0].visible = pv; extras.forEach((e) => { e.visible = e.userData.v; }); U.uMirror.value = 1;
    }
    gl.render(scene, cam);
    const n = Math.round(pos), near = !fly && Math.abs(pos - n) < 0.10 || (pos - Math.floor(pos) < 0.46); const c = q > 0.1 && q < 0.9 ? -1 : near ? (pos - Math.floor(pos) < 0.46 ? Math.floor(pos) : n) : -1;
    if (c !== act) { act = c; caps.forEach((e, i) => { const y = i === c; e.classList.toggle('in', y); e.inert = !y; }); }
    const cc = q >= 0 && q < 0.9 ? FS : pos >= 2.5 ? Math.round(pos) : -1; if (cc !== cur) { cur = cc; cells.forEach((b) => b.setAttribute('aria-current', +b.dataset.i === cc ? 'true' : 'false')); plan.classList.toggle('in', pos > 1.4); }
  }
  let now_ = {}; const MAX = { rs: 3.29, fs: 0.459, rw: 2.169, fw: 1.692 };
  const onSize = () => { if (touch && innerWidth === vw && Math.abs(innerHeight - vh) < 120) return; size(); measure(); };
  const onVis = () => { vis = !document.hidden; last = 0; snd.pause(document.hidden); };
  const onKey = (e) => { if (dlg.open || e.altKey || e.ctrlKey || e.metaKey) return; const d = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ' ': 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key]; if (!d || /^(A|BUTTON|INPUT)$/.test(e.target.tagName) && e.key === ' ') return; e.preventDefault(); const c = Math.floor(want() + 0.02); go(clamp(c + (e.key === ' ' && e.shiftKey ? -1 : d), 0, secs.length - 1)); };
  size(); addEventListener('resize', onSize); addEventListener('pointermove', onMove, { passive: true }); addEventListener('keydown', onKey); document.addEventListener('visibilitychange', onVis);
  if (location.hash === '#still') window.__hall = { cam, step: (ms) => { cancelAnimationFrame(raf); step(ms, 0.3); }, at: (s) => { pos = s; }, info: () => ({ ready, have: panels.filter((p) => p.have).length, names: panels.map((p) => p.n), two: panels.filter((p) => p.two).length }), t: () => t0, off: () => { cancelAnimationFrame(raf); vis = false; }, on: () => { vis = true; } };
  return () => { dead = true; cancelAnimationFrame(raf); removeEventListener('resize', onSize); removeEventListener('pointermove', onMove); removeEventListener('keydown', onKey); removeEventListener('deviceorientation', onOri); document.removeEventListener('visibilitychange', onVis); snd.close(); if (fr) fr.dispose(); geos.forEach((x) => x.dispose()); mats.forEach((x) => x.dispose()); texs.forEach((x) => x.dispose()); rt.dispose(); gl.dispose(); };
}
