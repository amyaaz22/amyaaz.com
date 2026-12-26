import {
  WebGLRenderer, Scene, Group, PerspectiveCamera, OrthographicCamera, BufferGeometry, Float32BufferAttribute, BoxGeometry, PlaneGeometry, CylinderGeometry, SphereGeometry, Mesh,
  ShaderMaterial, TextureLoader, Texture, WebGLRenderTarget, WebGLCubeRenderTarget, CubeCamera, DepthTexture, FloatType, HalfFloatType, NearestFilter, LinearFilter, LinearMipmapLinearFilter,
  RepeatWrapping, NoColorSpace, CanvasTexture, InstancedMesh, InstancedBufferAttribute, DoubleSide, Color, Vector2, Vector3, Vector4, Matrix4, Quaternion,
} from 'three';
import { timeline, BALL, SLOPE, PAPER, PAGE } from './timeline';
import { paint } from './paper';
import { sound } from './sound';

const A = '/assets/push/', SUN = new Vector3(-0.50, 0.70, 0.52).normalize();
/* one material, one day: chalk in the morning, clay by late afternoon, ink at night */
const DAY = [
  { c: '#cdc8bf', sun: 0.86, sky: 0.86, w: [1.00, 0.955, 0.88], s: [0.86, 0.93, 1.00], glow: 0.62 },
  { c: '#c98a30', sun: 0.92, sky: 0.80, w: [1.00, 0.94, 0.84], s: [0.92, 0.95, 1.00], glow: 0.66 },
  { c: '#c4552c', sun: 1.05, sky: 0.80, w: [1.00, 0.88, 0.72], s: [0.96, 0.92, 0.96], glow: 0.70 },
  { c: '#c06a7c', sun: 1.00, sky: 0.80, w: [1.00, 0.84, 0.70], s: [0.96, 0.90, 0.98], glow: 0.74 },
  { c: '#96241f', sun: 1.10, sky: 0.78, w: [1.00, 0.78, 0.58], s: [0.96, 0.86, 0.92], glow: 0.80 },
  { c: '#5a1c22', sun: 1.08, sky: 0.90, w: [1.00, 0.84, 0.66], s: [0.96, 0.90, 0.94], glow: 0.90 },
  { c: '#2a272c', sun: 0.95, sky: 1.25, w: [1.00, 0.78, 0.60], s: [0.86, 0.88, 1.00], glow: 1.00 },
];
const COMMON = /* glsl */ `
  precision highp float; varying vec3 vP, vN; varying vec2 vU;
  uniform float uLinear, uSun, uSky, uShR; uniform vec3 uW, uS, uDir, uBall, uC0, uC1, uC2; uniform float uX, uL; uniform mat4 uSm; uniform highp sampler2D tSh; uniform sampler2D tG; uniform vec4 uFog;
  vec3 air(vec3 c){ return mix(c, uFog.rgb, .9 * smoothstep(uFog.a, uFog.a + 62., length(vP - cameraPosition))); }
  float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  vec4 finish(vec3 c){ if (uLinear > .5) return vec4(c, 1.); c *= 1.02; c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); return vec4(c + (ign(gl_FragCoord.xy + 7.) - .5) / 220., 1.); }
  float shade(vec3 p, vec3 n){
    vec3 c = (uSm * vec4(p + n * .035 + uDir * .01, 1.)).xyz * .5 + .5; if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1.) return 1.;
    float a = ign(gl_FragCoord.xy) * 6.2832, bl = 0., k = 0.; vec2 o;
    for (int i = 0; i < 6; i++) { float r = sqrt((float(i) + .5) / 6.), t = a + float(i) * 2.39996; o = vec2(cos(t), sin(t)) * r * uShR * 11.; float z = textureLod(tSh, c.xy + o, 0.).r; if (z < c.z - .0006) { bl += z; k++; } }
    if (k < .5) return 1.; float w = clamp((c.z - bl / k) * 130., 1.1, 16.), s = 0.;
    for (int i = 0; i < 14; i++) { float r = sqrt((float(i) + .5) / 14.), t = a + float(i) * 2.39996; o = vec2(cos(t), sin(t)) * r * uShR * w; s += step(c.z - .0005, textureLod(tSh, c.xy + o, 0.).r); }
    return s / 14.;
  }
  vec3 tint(float x){ float u = clamp((x - uX) / uL, 0., 1.); return u < .5 ? mix(uC0, uC1, smoothstep(-.5, .5, u)) : mix(uC1, uC2, smoothstep(.5, 1.5, u)); }
  float under(vec3 p, vec3 n){ vec3 d = uBall - p; float l = length(d); return 1. - clamp(dot(n, d / l), 0., 1.) * min(1., .19 / (l * l)) * .95; }
  vec3 plaster(vec2 q, inout vec3 n, vec3 tx, vec3 ty, vec3 T){ vec3 g = texture2D(tG, q / 5.3).rgb, h = texture2D(tG, q / 1.3).rgb; float e = .012; vec2 b = vec2(texture2D(tG, q / 1.3 + vec2(e, 0.)).g - h.g, texture2D(tG, q / 1.3 + vec2(0., e)).g - h.g); n = normalize(n - (tx * b.x + ty * b.y) * .34); return T * (1. + (g.b - .5) * .20 + (h.g - .5) * .10) * (1. - .20 * h.r); }
`;
const PIN = 'attribute vec2 pn; uniform float uWave; float pin(){ float u = max(0., uWave - pn.y); if (u <= 0.) return 0.; return pn.x * 1.25 * (1. - exp(-4.2 * u) * cos(6. * u)) + .10 * exp(-4. * u) * sin(u * 9.); }';
const VERT = /* glsl */ `
  #ifdef USE_INSTANCING
    ${PIN}
  #endif
  attribute float im; varying vec3 vP, vN; varying vec2 vU; varying float vI, vW; void main(){ vec3 q = position; vW = 1.;
  #ifdef USE_INSTANCING
    vW = smoothstep(0., .35, uWave - pn.y); q = (instanceMatrix * vec4(position, 1.)).xyz; q.z += pin();
  #endif
  vec4 w = modelMatrix * vec4(q, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vU = uv; vI = im; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SET_F = COMMON + /* glsl */ `
  uniform sampler2D tL; void main(){
    vec3 n = normalize(vN), a = abs(n), T = tint(vP.x), tx, ty; vec2 q; if (a.z > .7) { q = vP.xy; tx = vec3(1,0,0); ty = vec3(0,1,0); } else if (a.y > .7) { q = vP.xz; tx = vec3(1,0,0); ty = vec3(0,0,1); } else { q = vP.zy; tx = vec3(0,0,1); ty = vec3(0,1,0); }
    vec3 lm = texture2D(tL, vU).rgb; lm *= lm; vec3 m = n, c = plaster(q, m, tx, ty, T); float d = max(dot(m, uDir), 0.) * step(0., dot(n, uDir)), s = d > 0. ? shade(vP, n) : 0., o = under(vP, n);
    gl_FragColor = finish(air(c * (uW * uSun * (2.35 * d * s + 3.0 * lm.g * o * pow(T, vec3(.55))) + uS * uSky * .62 * lm.r * o)));
  }`;
const PART_F = COMMON + /* glsl */ `
  varying float vI, vW; uniform vec3 uWall; uniform sampler2D tI; uniform float uCut, uGlow, uAmb, uInk, uBare, uOld, uLen; uniform vec2 uClip; void main(){ if (vP.x < uClip.x || vP.x > uClip.y) discard;
    vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 T = tint(vP.x), a = abs(n), tx = a.x > .7 ? vec3(0,0,1) : vec3(1,0,0), ty = a.y > .7 ? vec3(0,0,1) : vec3(0,1,0); vec2 q = vec2(dot(vP, tx), dot(vP, ty));
    float d = max(dot(n, uDir), 0.), s = d > 0. ? shade(vP, n) : 0., o = under(vP, n), am = uAmb * (.72 + .28 * n.y) * (.55 + .45 * max(n.z, 0.));
    bool pic = vI > .5 && vI < 1.5 && gl_FrontFacing && vU.x > 0. && vU.x < 1. && vU.y > 0. && vU.y < 1.;
    if (pic) { vec2 u = vec2(vU.x, 1. - (1. - vU.y) * uCut); vec3 c = pow(texture2D(tI, u).rgb, vec3(2.2)); vec3 l = uW * uSun * 1.25 * d * s + uS * uSky * .5 * am; if (uLinear > .5) gl_FragColor = vec4(c * mix(l, vec3(1.), uGlow), 1.); else gl_FragColor = vec4(pow(clamp(c * mix(l * 1.15, vec3(1.), uGlow), 0., 1.), vec3(1. / 2.2)), 1.); return; }
    vec3 m = n, c = plaster(q, m, tx, ty, T); d = max(dot(m, uDir), 0.);
    if (vI > 1.5 && vI < 2.5) { float k = texture2D(tI, vec2(vU.x, 1. - (1. - vU.y) * uCut)).r; if (uBare > .5) { if (k < .02) discard; gl_FragColor = finish(vec3(uInk) * (.6 + .4 * s)); gl_FragColor.a = k; return; } k *= 1. - smoothstep(uOld, uOld + .9, vU.y * uLen); c = mix(c, vec3(uInk), k); } if (vI > 2.5) { float l = vI - 3.; c = mix(c / max(T, vec3(.001)) * uWall, c * mix(.035, 1.3, smoothstep(.02, .86, l) * (.35 + .65 * l)), vW); }
    gl_FragColor = finish(air(c * (uW * uSun * (2.35 * d * s + .16 * pow(T, vec3(.55)) * o) + uS * uSky * .62 * am * o)));
  }`;
const BALL_F = COMMON + /* glsl */ `
  uniform samplerCube tC; uniform mat4 uInv; void main(){
    vec3 n = normalize(vN), v = normalize(vP - cameraPosition), l = normalize((uInv * vec4(n, 0.)).xyz); float g1 = abs(l.y), g2 = abs(l.x), w = fwidth(l.y) * 1.2 + .004;
    float cut = 1. - min(smoothstep(.022, .022 + w, g1), smoothstep(.022, .022 + w, g2)); vec3 r = reflect(v, n); r = normalize(r + (texture2D(tG, l.xy * .7).rgb - .5) * .012);
    float f = .74 + .26 * pow(1. - max(dot(-v, n), 0.), 4.); vec3 c = textureLod(tC, vec3(-r.x, r.y, r.z), .6).rgb * (1. - .62 * smoothstep(.25, .9, r.z) * smoothstep(-.35, .15, r.y)) * f * vec3(.97, .96, .95); float s = shade(vP, n);
    c += uW * uSun * s * (26. * pow(max(dot(r, uDir), 0.), 900.) + .5 * pow(max(dot(r, uDir), 0.), 24.)); c = mix(c, textureLod(tC, vec3(-n.x, n.y, n.z), 5.).rgb * .16, cut * .85); gl_FragColor = finish(c);
  }`;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const settle = (t, a = 5.2, b = 6.5) => t <= 0 ? 0 : 1 - Math.exp(-a * t) * Math.cos(b * t);

const rise = (u) => { u = clamp(u) - 1; return 1 + 1.9 * u * u * u + 0.9 * u * u; };

export function start() {
  const root = document.getElementById('ps'), canvas = document.getElementById('ps-c'); if (!root || !canvas) return () => {};
  let gl; try { gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { root.classList.add('flat'); return () => {}; }
  root.classList.add('live'); document.documentElement.classList.add('ps-on'); gl.outputColorSpace = 'srgb-linear';
  const TL = timeline(JSON.parse(root.dataset.run)), M = TL.mods, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
  const scene = new Scene(), cam = new PerspectiveCamera(30, 1, 1, 120), all = cam.layers.enable(1), V = (value) => ({ value }), blank = new Texture();
  /* the day, spread over however many projects there are */
  const lin = (h) => new Vector3(...[0, 1, 2].map((k) => Math.pow(parseInt(h.slice(1 + k * 2, 3 + k * 2), 16) / 255, 2.2))); const D = DAY.map((d) => ({ ...d, c: new Vector3(...new Color().setStyle(d.c, 'srgb').toArray()) })); D.forEach((d, i) => { const h = DAY[i].c, f = (k) => Math.pow(parseInt(h.slice(1 + k * 2, 3 + k * 2), 16) / 255, 2.2); d.c.set(f(0), f(1), f(2)); });
  const day = (f) => { f = clamp(f) * (D.length - 1); const i = Math.min(D.length - 2, Math.floor(f)), t = f - i, a = D[i], b = D[i + 1], o = { c: a.c.clone().lerp(b.c, t) }; for (const k of ['sun', 'sky', 'glow']) o[k] = mix(a[k], b[k], t); for (const k of ['w', 's']) o[k] = a[k].map((v, j) => mix(v, b[k][j], t)); return o; };
  const last = M.length - 1, hue = (i) => day(i / last).c;
  const SH = touch ? 1536 : 2048, SPAN = 38, sh = new WebGLRenderTarget(SH, SH, { minFilter: NearestFilter, magFilter: NearestFilter }); sh.depthTexture = new DepthTexture(SH, SH, FloatType);
  const sc = new OrthographicCamera(-SPAN / 2, SPAN / 2, SPAN / 2, -SPAN / 2, 1, 90), WAVE = { value: 0 }, depth = new ShaderMaterial({ uniforms: { uWave: WAVE }, vertexShader: '#ifdef USE_INSTANCING\n' + PIN + '\n#endif\nvoid main(){ vec3 q = position;\n#ifdef USE_INSTANCING\nq = (instanceMatrix * vec4(position, 1.)).xyz; q.z += pin();\n#endif\ngl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }', side: DoubleSide });
  const cube = new WebGLCubeRenderTarget(touch ? 96 : 160, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter }), cc = new CubeCamera(0.3, 60, cube); cc.coordinateSystem = gl.coordinateSystem; cc.updateCoordinateSystem();
  const U = { uLinear: V(0), uSun: V(1), uSky: V(1), uW: V(new Vector3(1, 1, 1)), uS: V(new Vector3(1, 1, 1)), uDir: V(SUN), uBall: V(new Vector3()), uSm: V(new Matrix4()), tSh: V(sh.depthTexture), tG: V(blank), uShR: V(1 / SPAN * 0.032), uGlow: V(0.6), uClip: V(new Vector2(-1e5, 1e5)), uWave: WAVE, uBare: V(0), uOld: V(1e5), uLen: V(1), uWall: V(new Vector3()), uFog: V(new Vector4(1, 1, 1, 40)) };
  const disp = [], mk = (f, u, o = {}) => { const m = new ShaderMaterial({ vertexShader: VERT, fragmentShader: f, uniforms: { ...U, uC0: V(new Vector3()), uC1: V(new Vector3()), uC2: V(new Vector3()), uX: V(0), uL: V(1), ...u }, side: DoubleSide, ...o }); return m; };
  const loader = new TextureLoader(), load = (f, rep) => new Promise((ok, no) => loader.load(f, (t) => { t.colorSpace = NoColorSpace; t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy()); if (rep) t.wrapS = t.wrapT = RepeatWrapping; ok(t); }, undefined, no));
  let dead = false, raf = 0, ready = false; const sets = {}, snd = sound();
  const boxImg = (w, h, d, u0, u1, v0, v1) => { const g = new BoxGeometry(w, h, d), im = new Float32Array(24); for (let i = 16; i < 20; i++) im[i] = 1; const uv = g.attributes.uv; for (let i = 16; i < 20; i++) uv.setXY(i, mix(u0, u1, uv.getX(i)), mix(v0, v1, uv.getY(i))); g.setAttribute('im', new Float32BufferAttribute(im, 1)); disp.push(g); return g; };
  const plain = (g) => { g.setAttribute('im', new Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1)); disp.push(g); return g; };
  const G = { slabs: Array.from({ length: 8 }, (_, i) => boxImg(1.003, 5, 0.11, i / 8, (i + 1) / 8, 0, 1)), tiles: Array.from({ length: 40 }, (_, k) => { const i = k % 8, j = Math.floor(k / 8); return boxImg(1.003, 1.003, 0.11, i / 8, (i + 1) / 8, j / 5, (j + 1) / 5); }), shaft: plain(new BoxGeometry(1.003, 12, 0.5)), cols: Array.from({ length: 8 }, (_, i) => boxImg(1.003, 5, 0.5, i / 8, (i + 1) / 8, 0, 1)), roll: plain(new CylinderGeometry(1, 1, 8, 40, 1).rotateZ(Math.PI / 2)), board: plain(new BoxGeometry(1.5, 0.09, 1.7).translate(0.75, 0, 0)) };
  const sheet = new PlaneGeometry(8, 1).translate(0, -0.5, 0); sheet.setAttribute('im', new Float32BufferAttribute([1, 1, 1, 1], 1)); disp.push(sheet); G.sheet = sheet;
  G.slip = new PlaneGeometry(6.4, 1).translate(0, -0.5, 0); G.slip.setAttribute('im', new Float32BufferAttribute([2, 2, 2, 2], 1)); G.tag = new PlaneGeometry(3.7, 0.4); G.tag.setAttribute('im', new Float32BufferAttribute([2, 2, 2, 2], 1)); disp.push(G.slip, G.tag); G.small = boxImg(3.7, 2.3125, 0.1, 0, 1, 0, 1);
  { const side = (h) => { const q = new BoxGeometry(0.26, h, 3.6), im = new Float32Array(24); for (let i = 4; i < 8; i++) im[i] = 2; q.setAttribute('im', new Float32BufferAttribute(im, 1)); disp.push(q); return q; }; G.page = side(5.2); G.cover = side(6.4); }
  G.disc = plain(new CylinderGeometry(4.9, 4.9, 0.4, 96).rotateX(Math.PI / 2)); G.plate = boxImg(8, 5, 0.08, 0, 1, 0, 1); G.fin = plain(new BoxGeometry(1.0, 0.1, 1.5)); G.hub = plain(new CylinderGeometry(0.5, 0.5, 1.4, 32).rotateX(Math.PI / 2));
  G.fan = Array.from({ length: 24 }, (_, k) => { const a = (-90 + 15 * k + 7.5) * Math.PI / 180, h = 7.56 * Math.PI / 180, r = 4.95 / Math.cos(h), P = [[0, 0], [r * Math.cos(h), -r * Math.sin(h)], [r * Math.cos(h), r * Math.sin(h)]], g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(P.flatMap(([x, y]) => [x, y, 0]), 3)); g.setAttribute('normal', new Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute('uv', new Float32BufferAttribute(P.flatMap(([x, y]) => [(x * Math.cos(a) - y * Math.sin(a) + 4) / 8, (x * Math.sin(a) + y * Math.cos(a) + 2.5) / 5]), 2)); g.setAttribute('im', new Float32BufferAttribute([1, 1, 1], 1)); disp.push(g); return g; });
  G.rows = Array.from({ length: 5 }, (_, i) => boxImg(8, 1.003, 0.1, 0, 1, (4 - i) / 5, (5 - i) / 5)); G.shelf = plain(new BoxGeometry(9.2, 0.07, 1.05)); G.deck = plain(new BoxGeometry(2.3, 0.2, 2.2)); G.weight = plain(new BoxGeometry(2.0, 1.5, 0.4));
  { const g = new BoxGeometry(9.3, 1.0, 1.0), im = new Float32Array(24); for (let i = 8; i < 12; i++) im[i] = 2; g.setAttribute('im', new Float32BufferAttribute(im, 1)); disp.push(g); G.word = g; }
  /* words are painted on, like shop signs */
  const words = new Map(), sign = (key, w, h, fn) => { if (!words.has(key)) { const q = new CanvasTexture(paint(w, h, fn)); q.colorSpace = NoColorSpace; q.anisotropy = 8; words.set(key, q); disp.push(q); } return words.get(key); }, name = (t, note) => sign('n' + t + (tall ? '' : note || ''), 1860, 200, (x) => x.label(t, tall ? '' : note));

  /* pieces are put up just before the ball reaches them and struck once it is well past */
  let pins = null; const live = new Map(), pics = new Map(); const picture = (f) => { if (!pics.has(f)) pics.set(f, load('/assets/works/' + f + '.webp').then(async (t) => { if (t.image.decode) await t.image.decode().catch(() => {}); gl.initTexture(t); return t; }).catch(() => blank)); return pics.get(f); };
  function build(m) {
    const g = new Group(); g.position.set(m.x, m.y, 0); const c0 = hue(Math.max(0, m.i - 1)), c1 = hue(m.i), c2 = hue(Math.min(last, m.i + 1)), tint = (u) => { u.uC0.value = c0; u.uC1.value = c1; u.uC2.value = c2; u.uX.value = m.x; u.uL.value = m.w; };
    const ms = mk(SET_F, { tL: V(sets[m.k].lm) }), mp = mk(PART_F, { tI: V(blank), uCut: V(1), uInk: V(0), uAmb: V('ADGLP'.includes(m.k) ? 0.7 : 0.95) }); tint(ms.uniforms); tint(mp.uniforms); const set = new Mesh(sets[m.k].g, ms); g.add(set);
    const o = { g, m, ms, mp, more: [], up: () => {} }, more = o.more, add = (geo, x, y, z) => { const e = new Mesh(geo, mp); e.position.set(x, y, z); g.add(e); return e; };
    if (m.k === 'A') { const s = G.slabs.map((q, i) => add(q, 5.5 + i, 3.4, -0.6)); o.up = (t) => s.forEach((e, i) => { e.rotation.y = -Math.PI * (1 - settle(t - m.cue[i], 4.6, 5.4)); }); }
    if (m.k === 'D') { const s = G.tiles.map((q, k) => add(q, 5.5 + (k % 8), 1.4 + Math.floor(k / 8), -0.6)), b = add(G.board, 3.4, 0.05, 1.6); o.up = (t) => { s.forEach((e) => { const d = Math.hypot(e.position.x - 9, e.position.y - 3.4); const a = settle(t - m.cue[1] - d * 0.085, 4.8, 5.6); e.rotation.x = Math.PI * (1 - a); e.position.z = -0.6 - 0.35 * Math.exp(-3 * Math.max(0, t - m.cue[1] - d * 0.085)) * (t > m.cue[1] + d * 0.085 ? Math.sin(Math.min(Math.PI, (t - m.cue[1] - d * 0.085) * 7)) : 0); }); const k = t - m.cue[0]; b.rotation.z = k < -0.06 ? 0 : 0.62 * Math.exp(-4 * Math.max(0, k)) * Math.cos(16 * Math.max(0, k)) * ss(-0.06, 0.02, k); }; }
    if (m.k === 'C') { const s = G.cols.map((q, i) => [add(q, 5.5 + i, 0, 0.4), add(G.shaft, 5.5 + i, 0, 0.4)]); o.up = (t) => s.forEach(([a, b], i) => { const y = (1 - rise((t - m.cue[i] + 0.02) / 0.48)) * (5.7 + 0.6 * (i + 1)); a.position.y = 3 - y; b.position.y = -5.5 - y; }); }
    if (m.k === 'B') { const f = add(G.sheet, 9, -0.2, 0.62), r = add(G.roll, 9, 0, 0.7), bar = add(G.roll, 9, 0, 0.62); o.up = (t) => { const k = t - m.cue[0], full = 1.02; let L = k <= 0 ? 0.02 : Math.min(5, 4.8 * k * k + 0.02); if (k > full) L = 5 - 0.32 * Math.abs(Math.sin((k - full) * 6)) * Math.exp(-3.6 * (k - full)); const rad = Math.sqrt(0.0049 + 0.022 * (5 - L)); f.scale.y = L; mp.uniforms.uCut.value = L / 5; r.scale.set(1, rad, rad); r.position.set(9, -0.2 - L, 0.62 + rad * 0.9); r.rotation.x = L * 3; bar.scale.set(1.02, 0.085, 0.085); bar.position.y = -0.2 - L; }; }
    if (m.k === 'F') { const w = new Group(); w.position.set(10.2, -5.3, 0); g.add(w); const put = (q, x, y, z, a = 0) => { const e = new Mesh(q, mp); e.position.set(x, y, z); e.rotation.z = a; w.add(e); }; put(G.disc, 0, 0, 0.75); put(G.plate, 0, 0, 0.98); put(G.hub, 0, 0, 0.1); const a = m.a1 - 5.4 * Math.PI / 180; put(G.fin, 5.32 * Math.cos(a), 5.32 * Math.sin(a), 1.55, a); o.up = (t) => { w.rotation.z = m.ang(t) - m.a1; }; }
    if (m.k === 'H') { const s = G.fan.map((q, k) => { const e = add(q, 11, 6.03, 0.72); e.rotation.order = 'ZXY'; e.rotation.z = (-90 + 15 * k + 7.5) * Math.PI / 180; return e; }), b = add(G.board, 1.2, 0.05, 1.7); o.up = (t) => { s.forEach((e, i) => { e.rotation.x = Math.PI * (1 - settle(t - m.cue[i], 5.5, 5)); }); const k = t - m.kick; b.rotation.z = k < -0.05 ? 0 : 0.5 * Math.exp(-4 * Math.max(0, k)) * Math.cos(16 * Math.max(0, k)) * ss(-0.05, 0.02, k); }; }
    if (m.k === 'G') { const k5 = mk(PART_F, { tI: mp.uniforms.tI, uCut: V(1), uInk: V(0), uAmb: V(0.7), uClip: V(new Vector2(m.x + 3.9, m.x + 14.1)) }); tint(k5.uniforms); more.push(k5); const s = G.rows.map((q, i) => { const e = add(q, 9, -1.5 - i, -0.6); e.material = k5; return e; }), h = m.rows.map((_, i) => add(G.shelf, i % 2 ? 9.5 : 8.5, -2.035 - i, 0.02)); o.up = (t) => { s.forEach((q, i) => { const [a, b] = m.rows[i], x = m.at(clamp(t, a, b))[0], u = i % 2 ? clamp((13.4 - x) / 8.6) : clamp((x - 4.6) / 8.6); q.position.x = 9 + (i % 2 ? 9.3 : -9.3) * (1 - u); }); h.forEach((q, i) => { q.position.z = 0.02 - 1.3 * ss(0, 0.26, t - m.rows[i][1]); }); }; }
    if (m.k === 'L') { const L = m.run.items, s = L.map((w, i) => { const q = mk(PART_F, { tI: V(name(w[0], w[1])), uCut: V(1), uAmb: V(0.85), uInk: V(0) }); tint(q.uniforms); const lum = 0.3 * c1.x + 0.59 * c1.y + 0.11 * c1.z; q.uniforms.uInk.value = lum > 0.15 ? 0.012 : 0.85; more.push(q); const e = new Mesh(G.word, q); e.position.set(7.3, 1.26 + i * 1.62, -0.72); g.add(e); return e; }), d = add(G.deck, 14.5, -0.1, 1.6), w = add(G.weight, 14.5, 10, -0.7); o.up = (t) => { s.forEach((e, i) => { e.rotation.x = Math.PI / 2 * settle(t - m.cue[i], 4.6, 6.5); }); const y = m.lift(t); d.position.y = y - 0.1; w.position.y = 10.4 - y; }; }
    const lumi = 0.3 * c1.x + 0.59 * c1.y + 0.11 * c1.z, ink = lumi > 0.15 ? 0.012 : 0.85, bone = lin('#e8e2d6'), paper = (tx) => { const q = mk(PART_F, { tI: V(tx), uCut: V(1), uInk: V(0.01), uAmb: V(1), uC0: V(bone), uC1: V(bone), uC2: V(bone) }); more.push(q); return q; };
    if (m.k === 'R') { const pm = paper(sign('receipt', 1024, 3568, (x) => x.receipt())), f = add(G.slip, 8, 0, 0), q = add(G.roll, 8, 0, 0); pm.uniforms.uOld = V(tall ? 7.4 : 1e5); pm.uniforms.uLen = V(1); f.material = pm; q.material = pm; const y0 = -6 * (4.6 - 3.2) / 23.6 + 0.035; f.position.set(8, y0, 4.6); f.rotation.x = -Math.PI / 2 + SLOPE; o.up = (t) => { const z = m.at(clamp(t, m.cue[0], m.cue[0] + 5.6))[2], L = clamp((z - 4.6) / Math.cos(SLOPE) + 0.5, 0.02, PAPER), rad = Math.sqrt(0.03 + 0.032 * (PAPER - L)); f.scale.y = L; pm.uniforms.uCut.value = L / PAPER; pm.uniforms.uLen.value = L; q.scale.set(0.8, rad, rad); q.position.set(8, y0 - Math.sin(SLOPE) * L + rad * 0.97, 4.6 + Math.cos(SLOPE) * L + rad * 0.24); q.rotation.x = L * 2; }; }
    if (m.k === 'M') { const s = m.run.items.slice(0, 6).map((w, i) => { const at = tall ? [2.6 + (i % 2) * 4.75 + 1.6, 8.1 - Math.floor(i / 2) * 3.35] : [3.4 + i * 3.9, i % 2 ? 7.5 : 3.7], q = mk(PART_F, { tI: V(blank), uCut: V(1), uInk: V(0), uAmb: V(1) }); tint(q.uniforms); more.push(q); picture(w.img).then((t) => { q.uniforms.tI.value = t; }); const e = new Mesh(G.small, q); e.position.set(at[0], at[1], 0.95); g.add(e); const u = mk(PART_F, { tI: V(name(w.name)), uCut: V(1), uInk: V(ink), uAmb: V(1), uBare: V(1) }, { transparent: true }); tint(u.uniforms); more.push(u); const n = new Mesh(G.tag, u); n.layers.set(1); n.position.set(at[0], at[1] - 1.42, 0.98); g.add(n); return e; }); o.up = (t) => s.forEach((e, i) => { const u = clamp((t - m.cue[i]) / 1.7), k = 1 - Math.pow(1 - u, 2.6); e.rotation.y = -Math.PI * 5 * (1 - k); }); }
    if (m.k === 'N') { const n = m.run.items.length, H = PAGE.h, pg = m.run.items.map((w, i) => { const lastOne = i === n - 1, piv = new Group(); piv.position.set(PAGE.x + i * PAGE.gap, 0, 2.2); g.add(piv); const e = new Mesh(lastOne ? G.cover : G.page, paper(sign('p' + w[0], 720, 1040, (x) => x.page(w[0], w[1], lastOne)))); e.position.set(-0.13, (lastOne ? 6.4 : H) / 2, 0); piv.add(e); return piv; });
      const rest = Array(n).fill(0); for (let i = n - 2; i >= 0; i--) { let a = 0, b = 1.5; for (let k = 0; k < 40; k++) { const q = (a + b) / 2, tx = H * Math.sin(q), ty = H * Math.cos(q); tx < PAGE.gap - 0.27 / Math.cos(rest[i + 1]) + ty * Math.tan(rest[i + 1]) ? a = q : b = q; } rest[i] = a; }
      o.up = (t) => pg.forEach((e, i) => { if (i === n - 1) { const u = t - m.cue[n - 2] - 0.62; e.rotation.z = u > 0 ? -0.035 * Math.exp(-3 * u) * Math.sin(u * 13) : 0; return; } const u = clamp((t - m.cue[i]) / (0.62 + (n - i) * 0.05)); e.rotation.z = -rest[i] * u * u * (u < 1 ? 1 : 1); }); }
    if (m.k === 'P') { const N = pins.n, stone = lin('#cfc4b4'), pm = mk(PART_F, { tI: V(blank), uCut: V(1), uInk: V(0), uAmb: V(0.8), uWall: V(c1), uC0: V(stone), uC1: V(stone), uC2: V(stone) }), q = new InstancedMesh(pins.g, pm, N), M4 = q.instanceMatrix.array; q.frustumCulled = false; for (let i = 0; i < N; i++) { const c = i % 72, r = Math.floor(i / 72), b = i * 16; M4[b] = M4[b + 5] = M4[b + 10] = M4[b + 15] = 1; M4[b + 12] = 5.05 + c * 0.1; M4[b + 13] = 9.95 - r * 0.1; } more.push(pm); g.add(q); for (let i = 0; i < N; i++) M4[i * 16 + 14] = -1.18; q.instanceMatrix.needsUpdate = true; o.up = (t) => { WAVE.value = clamp(t - m.cue[0], 0, m.span + 6); }; o.free = () => q.dispose(); }
    const w = m.run.img; if (w) { picture(w).then((t) => { mp.uniforms.tI.value = t; o.pic = true; }); } else o.pic = true;
    scene.add(g); return o;
  }
  function stage(i, wide) { const a = i - 1, b = i + (wide ? 2 : 1); for (let k = a; k <= b; k++) if (k >= 0 && k <= last && !live.has(k)) live.set(k, build(M[k])); for (const [k, o] of live) if (k < a - 1 || k > b + 1) { scene.remove(o.g); o.ms.dispose(); o.mp.dispose(); o.more.forEach((q) => q.dispose()); if (o.free) o.free(); live.delete(k); [M[k].run.img, ...(M[k].k === 'M' ? M[k].run.items.map((q) => q.img) : [])].forEach((w) => { if (w && pics.has(w)) { pics.get(w).then((t) => t !== blank && t.dispose()); pics.delete(w); } }); } }
  const ball = new Mesh(plain(new SphereGeometry(BALL, 72, 48)), mk(BALL_F, { tC: V(cube.texture), uInv: V(new Matrix4()) })); scene.add(ball);

  /* time: a push lets it run to the next project, where it holds its breath */
  let t = calm ? TL.stops[0] : 0, goal = 0, rate = 1, act = -2, vw = 1, vh = 1, tall = false, prev = null, quick = 0, pt = 0, black = 1, wrap = false, mx = 0, my = 0, sx = 0, sy = 0, vis = !document.hidden, lt = 0, frame = 0;
  const caps = [...root.querySelectorAll('.ps-t')], dlg = root.querySelector('dialog'), nx = root.querySelector('.ps-next'), bar = [...root.querySelectorAll('[data-i]')];
  const end = TL.stops.length - 1;
  const go = (i) => { i = Math.max(0, Math.min(end, i)); if (i === goal && Math.abs(t - TL.stops[i]) < 0.02) return; quick = Math.abs(TL.stops[i] - t) > 9 ? Math.abs(TL.stops[i] - t) / 2.6 : 0; goal = i; if (calm) { t = TL.stops[i]; quick = 0; } };
  const push = () => { if (wrap || !ready) return; if (goal === end && Math.abs(t - TL.stops[end]) < 0.05) { wrap = true; return; } if (Math.abs(t - TL.stops[goal]) > 0.12 && t < TL.stops[goal]) { if (TL.stops[goal] - t < 0.5) go(goal + 1); else quick = Math.max(quick, 2.4); } else go(goal + 1); };
  const back = () => { if (wrap || !ready) return; go(t < TL.stops[goal] - 0.12 ? goal - 1 : goal - 1); };
  let lock = 0, acc = 0, ld = 0; const onWheel = (e) => { if (dlg.open) return; e.preventDefault(); const n = performance.now(), d = e.deltaY * (e.deltaMode ? 30 : 1); if (n - ld > 180) acc = 0; ld = n; if (n < lock) return; acc += d; if (Math.abs(acc) > 24) { acc > 0 ? push() : back(); acc = 0; lock = n + 750; } };
  let ty = null, tx = 0; const onTS = (e) => { if (dlg.open || e.target.closest('a,button')) { ty = null; return; } ty = e.touches[0].clientY; tx = e.touches[0].clientX; }, onTE = (e) => { if (ty == null) return; const d = ty - e.changedTouches[0].clientY; ty = null; if (d < -40) back(); else if (d > 24 || Math.abs(d) < 10) push(); };
  const onKey = (e) => { if (dlg.open || e.altKey || e.ctrlKey || e.metaKey) return; const b = /^(A|BUTTON)$/.test(e.target.tagName) && /^( |Enter)$/.test(e.key); if (b) return; if (['ArrowDown', 'ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); push(); } if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); back(); } if (e.key === 'Home') go(0); if (e.key === 'End') go(end); };
  const onMove = (e) => { if (e.pointerType === 'mouse') { mx = e.clientX / vw * 2 - 1; my = e.clientY / vh * 2 - 1; } }; const onClick = () => { if (!touch) push(); };
  root.querySelectorAll('.ps-push').forEach((b) => b.addEventListener('click', push)); root.querySelectorAll('.ps-x').forEach((b) => b.addEventListener('click', () => { dlg.showModal(); const e = b.dataset.to && document.getElementById(b.dataset.to); if (e) e.scrollIntoView(); else dlg.scrollTop = 0; })); dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); bar.forEach((b) => b.addEventListener('click', () => { dlg.close(); go(+b.dataset.i); }));
  const sb = root.querySelector('.ps-n'); sb.addEventListener('click', () => { const v = snd.toggle(); sb.setAttribute('aria-pressed', v); sb.textContent = v ? 'Sound on' : 'Sound off'; }); root.querySelector('.ps-m').addEventListener('click', (e) => { e.preventDefault(); go(0); });

  /* a slower machine gets a softer picture, never a stutter */
  let q = 1, slow = 0, seen = 0; const pace = (ms) => { if (ms > 200) return; if (++seen < 30) return; slow = ms > 21 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 24 && q > 0.45) { q *= 0.82; slow = 0; seen = 0; const k = prev; size(); prev = k; } };
  function size() { vw = innerWidth; vh = canvas.clientHeight || innerHeight; tall = vw / vh < 0.9; gl.setPixelRatio(Math.min(devicePixelRatio || 1, touch ? 1.75 : 1.75, Math.sqrt(3.2e6 / (vw * vh))) * q); gl.setSize(vw, vh, false); cam.aspect = vw / vh; prev = null; }
  const T1 = Math.tan(15 * Math.PI / 180), fit = (w, h) => Math.max(w / (2 * T1 * cam.aspect), h / (2 * T1));
  /* the camera runs with the ball, then steps back to look */
  function frameAt(s) {
    const m = TL.find(s), l = s - m.t0, p = m.at(l), q = m.shot, fy = -m.d * ss(m.fall[0], m.fall[1], l), k = ss(q.in[0], q.in[1], l) * (1 - ss(m.stop + 0.06, m.stop + (m.dur - m.stop) * 0.98 + 0.05, l)), w = tall ? q.pw || 9.3 : q.w, ch = m.chase || { yaw: -0.17, d: 1, p: 0.115 }, lead = tall ? 0.6 : 2.2;
    const F = { x: p[0] + lead, y: fy + (tall ? 2.2 : 2.35), d: fit(tall ? 8.6 : 14.5, 8.8) * ch.d, yaw: ch.yaw, p: ch.p }, Q = { x: tall ? q.px : q.x, y: tall && q.py ? q.py : q.y - (tall ? 0.6 : 0), d: fit(w, tall ? 9 : q.h), yaw: tall ? q.yaw * 0.6 : q.yaw, p: 0.115 };
    const o = {}; for (const a in F) o[a] = mix(F[a], Q[a], k); o.z = 0; if (m.eye) { const e = m.eye(l, p, tall), g = e.k; for (const a in o) o[a] = mix(o[a], e[a], g); } o.x += m.x; o.y += m.y; return o;
  }
  const rot = new Quaternion(), dq = new Quaternion(), ax = new Vector3(), bp = new Vector3(), lp = new Vector3(), tmp = new Vector3();
  function draw(now, dt) {
    /* clock */
    if (wrap) { t += dt; black += dt * 1.15; if (black >= 1 || t >= TL.end - 0.02) { black = 1; t = 0; goal = 0; wrap = false; prev = null; lp.set(0, 99, 0); } }
    else {
      black = Math.max(0, black - dt * 1.1); const g = TL.stops[goal], left = Math.abs(g - t), dir = Math.sign(g - t), top = quick || (dir < 0 ? 2.3 : 1); rate += (top - rate) * (1 - Math.exp(-dt * 5));
      if (left < 0.0005) { t = g; quick = 0; rate = 0.2; } else { const v = Math.min(rate, quick ? left / 0.32 + 0.02 : left / 0.17 + 0.012); t += dir * Math.min(left, v * dt); }
    }
    const m = TL.find(t), l = t - m.t0; stage(m.i, quick > 0); live.forEach((o) => { const s = t - o.m.t0; o.up(s); });
    const p = m.at(l); bp.set(m.x + p[0], m.y + p[1], p[2]); tmp.copy(bp).sub(lp); const mv = tmp.length(); if (mv < 6 && mv > 0) { ax.set(tmp.z, 0, -tmp.x); const a = ax.length(); if (a > 1e-5) { dq.setFromAxisAngle(ax.divideScalar(a), a / BALL); rot.premultiply(dq); } } if (Math.abs(t - TL.stops[goal]) < 0.004 && goal > 0) { dq.setFromAxisAngle(ax.set(0.2, 0.3, -1).normalize(), dt * 0.35); rot.premultiply(dq); } lp.copy(bp);
    ball.position.copy(bp); ball.quaternion.copy(rot).normalize(); ball.updateMatrixWorld(); ball.material.uniforms.uInv.value.copy(ball.matrixWorld).invert(); U.uBall.value.copy(bp);
    /* sound follows contact */
    snd.roll(m.ground(l) === 1 && !wrap ? clamp(mv / Math.max(dt, 0.004) / 5) : 0); if (t > pt && t - pt < 0.4) M.forEach((o) => { if (Math.abs(o.i - m.i) > 1) return; o.hits.forEach(([h, k]) => { const x = o.t0 + h; if (x > pt && x <= t) snd.hit(k); }); (o.cue || []).forEach((h, i) => { const x = o.t0 + h; if (x > pt && x <= t && o.k !== 'D' && o.k !== 'F') snd.cue(o.k, i); }); }); pt = t;
    /* light */
    const f = clamp((m.i + l / m.dur - (m.i ? 0.5 : 0.5)) / last), d = day(f); U.uSun.value = d.sun; U.uSky.value = d.sky; U.uW.value.set(...d.w); U.uS.value.set(...d.s); U.uGlow.value = d.glow;
    /* camera */
    const w = frameAt(t); if (!prev) prev = { ...w }; const kf = 1 - Math.exp(-dt * (quick ? 9 : 5.5)); for (const a in w) prev[a] += (w[a] - prev[a]) * kf; sx += (mx - sx) * (1 - Math.exp(-dt * 3)); sy += (my - sy) * (1 - Math.exp(-dt * 3));
    const yaw = prev.yaw + sx * 0.045, pit = prev.p - sy * 0.03; cam.position.set(prev.x + Math.sin(yaw) * Math.cos(pit) * prev.d, prev.y + Math.sin(pit) * prev.d, prev.z + Math.cos(yaw) * Math.cos(pit) * prev.d); cam.lookAt(prev.x, prev.y, prev.z); cam.near = Math.max(1, prev.d - 14); cam.far = prev.d + 90; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    /* sun shadow, then the ball's own view of the room, then the room */
    const span = tall ? 26 : SPAN; sc.left = -span / 2; sc.right = span / 2; sc.top = span / 2; sc.bottom = -span / 2; sc.updateProjectionMatrix(); U.uShR.value = 0.032 / span; tmp.set(prev.x - 1, prev.y + 1, prev.z); sc.position.copy(tmp).addScaledVector(SUN, 45); sc.lookAt(tmp); sc.updateMatrixWorld(); U.uSm.value.multiplyMatrices(sc.projectionMatrix, sc.matrixWorldInverse);
    scene.overrideMaterial = depth; gl.setRenderTarget(sh); gl.clear(); gl.render(scene, sc); scene.overrideMaterial = null;
    U.uLinear.value = 1; ball.visible = false; live.forEach((o) => { if (o.free) o.g.children[o.g.children.length - 1].visible = false; }); { const h = hue(m.i), k = 0.20 * d.sky, q = 0.55 * d.sun; gl.setClearColor(new Color(k * d.s[0] + q * h.x * d.w[0], k * d.s[1] + q * h.y * d.w[1], k * d.s[2] + q * h.z * d.w[2]), 1); } cc.position.copy(bp); cc.updateMatrixWorld(); const n = still ? 6 : 2; for (let i = 0; i < n; i++) { const s = still ? i : (frame * 2 + i) % 6; cube.texture.generateMipmaps = i === n - 1; gl.setRenderTarget(cube, s); gl.render(scene, cc.children[s]); } frame++; gl.setRenderTarget(null); ball.visible = true; live.forEach((o) => { if (o.free) o.g.children[o.g.children.length - 1].visible = true; }); U.uLinear.value = 0;
    { const h = hue(m.i), F = U.uFog.value, f = (j, k) => k * (1.25 * d.sun * d.w[j] + 0.5 * d.sky * d.s[j]); F.set(f(0, h.x), f(1, h.y), f(2, h.z), prev.d + 16); const film = (x) => { x *= 1.02; return Math.pow(clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)), 1 / 2.2); }; sky.setRGB(film(F.x), film(F.y), film(F.z)); gl.setClearColor(sky, 1); } gl.render(scene, cam); const op = (1 - black).toFixed(3); if (canvas.style.opacity !== op) canvas.style.opacity = op;
    /* words */
    const at = !wrap && Math.abs(t - TL.stops[goal]) < (goal ? 0.1 : 0.25) && !(quick > 0 && Math.abs(t - TL.stops[goal]) > 0.05) ? goal : -1; if (at !== act) { act = at; caps.forEach((c, i) => { c.classList.toggle('in', i === at); c.inert = i !== at; }); nx.classList.toggle('in', at > 0); if (at > 0) nx.textContent = at === end ? 'Again' : 'Next'; }
    const c = day(m.i / last).c, lum = 0.3 * c.x + 0.59 * c.y + 0.11 * c.z, dk = lum > 0.15; if (root.classList.contains('day') !== dk) root.classList.toggle('day', dk);
  }
  const sky = new Color(), still = location.hash === '#still';
  function loop(now) { if (dead) return; raf = requestAnimationFrame(loop); if (!vis || !ready || still) return; const dt = clamp((now - (lt || now)) / 1000, 0, 0.05); if (lt) pace(now - lt); lt = now; draw(now, dt); }
  (async () => {
    const [grain, face] = await Promise.all([load('/assets/hall/grain.webp', true), load(A + 'pins.png'), document.fonts ? document.fonts.load('560 100px "Archivo Variable"').catch(() => {}) : 0, ...[...new Set(M.map((m) => m.k))].map(async (k) => { const [j, lm] = await Promise.all([fetch(A + k + '.json').then((r) => r.json()), load(A + k + '.webp')]); lm.generateMipmaps = false; lm.minFilter = LinearFilter; const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(j.p, 3)); g.setAttribute('normal', new Float32BufferAttribute(j.n, 3)); g.setAttribute('uv', new Float32BufferAttribute(j.u, 2)); g.setAttribute('im', new Float32BufferAttribute(new Float32Array(j.p.length / 3), 1)); sets[k] = { g, lm }; disp.push(g, lm); })]);
    if (dead) return; U.tG.value = grain;
    { const c = document.createElement('canvas'); c.width = 72; c.height = 90; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(face.image, 0, 0); const d = x.getImageData(0, 0, 72, 90).data, n = 6480, h = new Float32Array(n), l = new Float32Array(n); for (let i = 0; i < n; i++) { l[i] = 3 + d[i * 4] / 256; h[i] = d[i * 4 + 1] / 255; } const g = new BoxGeometry(0.098, 0.098, 1.6); g.setAttribute('im', new InstancedBufferAttribute(l, 1)); const pn = new Float32Array(n * 2); for (let i = 0; i < n; i++) { pn[i * 2] = h[i]; pn[i * 2 + 1] = (i % 72) / 72 * 2.3 + (90 - Math.floor(i / 72)) * 0.004; } g.setAttribute('pn', new InstancedBufferAttribute(pn, 2)); pins = { g, h, n }; disp.push(g); } size(); stage(0, true); lp.set(M[0].at(0)[0], 99, 0); if (gl.compileAsync) await gl.compileAsync(scene, cam).catch(() => {}); if (dead) return;
    /* everything the run will need is drawn once behind the curtain, so nothing has to be prepared mid-flight */
    { const wm = mk(PART_F, { tI: V(blank), uCut: V(1), uInk: V(0), uAmb: V(1) }), wq = new InstancedMesh(pins.g, wm, pins.n), M4 = wq.instanceMatrix.array; for (let i = 0; i < pins.n; i++) { M4[i * 16] = M4[i * 16 + 5] = M4[i * 16 + 10] = M4[i * 16 + 15] = 1; M4[i * 16 + 12] = 5 + (i % 72) * 0.1; M4[i * 16 + 13] = 9 - Math.floor(i / 72) * 0.1; } wq.frustumCulled = false; scene.add(wq); disp.push(wm); for (const k of 'RLNP') { const w = M.find((x) => x.k === k); if (w && !live.has(w.i)) live.set(w.i, build(w)); }
      const tm = [...live.values()].map((o) => o.g.position.clone()); live.forEach((o) => o.g.position.set(0, 0, 0)); if (gl.compileAsync) await gl.compileAsync(scene, cam).catch(() => {}); if (dead) return; draw(performance.now(), 0); gl.getContext().finish(); [...live.values()].forEach((o, i) => tm[i] && o.g.position.copy(tm[i])); scene.remove(wq); wq.dispose(); prev = null; t = calm ? TL.stops[0] : 0; }
    ready = true; root.classList.add('on'); loop(performance.now());
    if (still) window.__push = { TL, at(s) { t = s; goal = TL.stops.reduce((b, x, i) => Math.abs(x - s) < Math.abs(TL.stops[b] - s) ? i : b, 0); prev = null; black = 0; for (let k = 0; k < 2; k++) { draw(0, 0); prev = null; } }, pics: () => [...live.values()].every((o) => o.pic) };
  })().catch((e) => { console.error(e); root.classList.remove('live'); document.documentElement.classList.remove('ps-on'); root.classList.add('flat'); });
  const onVis = () => { vis = !document.hidden; lt = 0; snd.pause(document.hidden); };
  addEventListener('resize', size); addEventListener('wheel', onWheel, { passive: false }); addEventListener('touchstart', onTS, { passive: true }); addEventListener('touchend', onTE, { passive: true }); addEventListener('keydown', onKey); addEventListener('pointermove', onMove, { passive: true }); canvas.addEventListener('click', onClick); document.addEventListener('visibilitychange', onVis);
  return () => { dead = true; cancelAnimationFrame(raf); document.documentElement.classList.remove('ps-on'); removeEventListener('resize', size); removeEventListener('wheel', onWheel); removeEventListener('touchstart', onTS); removeEventListener('touchend', onTE); removeEventListener('keydown', onKey); removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', onVis); snd.close(); disp.forEach((x) => x.dispose()); live.forEach((o) => { o.ms.dispose(); o.mp.dispose(); }); sh.dispose(); cube.dispose(); gl.dispose(); };
}
