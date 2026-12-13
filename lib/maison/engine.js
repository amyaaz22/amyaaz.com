import * as THREE from 'three';
import { initFlow } from './flow';
import { playIntro, INTRO_MS } from './intro';

const IW = 2720, IH = 1536, IASP = IW / IH;
/* label rectangles painted into the photograph (image pixels), left to right */
const LABELS = [[394, 786, 208, 244], [699, 511, 185, 220], [958, 788, 206, 243], [1263, 511, 186, 221], [1540, 787, 206, 244], [1823, 511, 185, 221], [2112, 787, 206, 244]];
const BOTTLES = [
  { n: ['Ambre', 'Noir'], s: 'ABOUT' }, { n: ['Safran', 'Royal'], s: 'SERVICES' }, { n: ['Oud', 'Impérial'], s: 'PROCESS' },
  { n: ['Musc', 'Méridien'], s: 'REACH' }, { n: ['Bois', "d'Encre"], s: 'WRITING' }, { n: ['Cardamome', 'Sèche'], s: 'QUESTIONS' }, { n: ['Rose', 'Attar'], s: 'CONTACT' },
].map((b, i) => {
  const [x, y, w, h] = LABELS[i], front = y > 600, cx = x + w / 2;
  return Object.assign(b, {
    front, cx, id: ['about', 'services', 'process', 'reach', 'writing', 'questions', 'contact'][i],
    box: front ? [cx - 210, 437, cx + 210, 1275] : [cx - 195, 204, cx + 195, 935],
    cap: [cx, front ? y - 240 : y - 200],
    focus: front ? 0.82 : 0.56,
  });
});

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tImg, tDepth, tIds, tLabel, tSmoke; uniform vec3 uRip1, uRip2;
uniform vec2 uRes, uMouse, uCenter, uSpot, uPl; uniform vec4 uFit;
uniform float uTime, uFocus, uFocusAmt, uHover, uHoverAmt, uZoom, uIntro, uSmokeOn, uSpotR, uLit, uFlash;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
vec3 T(vec2 u, float b){ return texture2D(tImg, u, b).rgb; }
vec3 ripple(vec2 uv, vec3 r){
  if (r.z < 0.) return vec3(0.);
  vec2 dl = (uv - r.xy)*vec2(1.77, 1.);
  float dist = length(dl), rad = r.z*.13;
  float w = exp(-pow((dist - rad)/.016, 2.)), w2 = exp(-pow((dist - rad*.62)/.012, 2.))*.6;
  float amp = (w + w2)*exp(-r.z*.9);
  return vec3(normalize(dl + vec2(1e-5))*amp*.007, amp);
}
void main(){
  vec2 iuv = (vUv - .5)*uFit.xy + .5 + uFit.zw;
  iuv = uCenter + (iuv - uCenter)/uZoom;
  float inside = smoothstep(0., .05, iuv.x)*smoothstep(1., .95, iuv.x)*smoothstep(0., .05, iuv.y)*smoothstep(1., .95, iuv.y);
  vec2 m = uMouse*vec2(.016, .010);
  float d0 = texture2D(tDepth, iuv).r;
  float led = 1. - smoothstep(.34, .41, iuv.y);
  vec3 ra = (ripple(iuv, uRip1) + ripple(iuv, uRip2))*led;
  vec2 u2 = iuv + ra.xy + m*(d0 - .45);
  float d = texture2D(tDepth, u2).r;
  float idv = floor(texture2D(tIds, u2).r*255./30. + .5);
  float bias = clamp(abs(d - uFocus)*6.0*uFocusAmt, 0., 4.5);
  vec3 col;
  if (bias > .35) {
    float o = .0009*(1. + bias);
    col = (T(u2, bias) + T(u2 + vec2(o, o*.6), bias) + T(u2 - vec2(o, o*.6), bias))*.3333;
  } else col = T(u2, bias);
  float lum = dot(col, vec3(.3, .59, .11));
  vec4 lb = texture2D(tLabel, u2);
  col = mix(col, vec3(.09, .06, .04), lb.a*.93);
  /* low key light: a single warm pool follows the camera, everything else sits in shadow */
  vec2 q = (iuv - uSpot)*vec2(2720./1536., 1.)/uSpotR;
  float spot = exp(-dot(q, q)*1.1);
  float bd = smoothstep(.18, .5, d);
  float amb = mix(.05, .16, bd);
  float L = amb + (1. - amb)*spot*uLit;
  col = max(col - .012, 0.)*L*(1.05 + .25*spot);
  col *= mix(vec3(1.), vec3(1.07, .96, .82), spot*.7);
  col = pow(col, vec3(1.14));
  /* hover warms the bottle under the pointer */
  float hv = step(.5, uHover)*(1. - step(.5, abs(idv - uHover)));
  col += hv*uHoverAmt*(vec3(.10, .055, .014)*(.3 + lum));
  /* glass catches the light as the camera passes */
  float sw = fract(uTime*.05);
  float band = exp(-pow((iuv.x*.9 + iuv.y*.45 - (sw*2.2 - .3))/.03, 2.));
  float glass = step(.5, idv)*smoothstep(.3, .8, lum);
  col += vec3(1., .78, .5)*glass*(band*.22*spot + uFlash*.35*spot);
  col += vec3(1., .72, .36)*ra.z*.55*(.2 + spot);
  /* smoke, kept to the sides of the frame and lit by the same pool */
  float sk = .8;
  vec2 c1 = vec2((vUv.x - uPl.x)/sk + .5, vUv.y*1.05 - .02);
  vec2 c2 = vec2(.5 - (vUv.x - uPl.y)/(sk*.88), vUv.y*1.18 - .07);
  float in1 = step(0., c1.x)*step(c1.x, 1.)*step(0., c1.y)*step(c1.y, 1.);
  float in2 = step(0., c2.x)*step(c2.x, 1.)*step(0., c2.y)*step(c2.y, 1.);
  vec3 s1 = texture2D(tSmoke, c1).rgb*in1;
  vec3 s2 = texture2D(tSmoke, c2).rgb*in2;
  float smask = smoothstep(.04, .3, vUv.y)*(1. - .8*step(.5, idv))*(.35 + .65*spot);
  vec3 sm = (s1 + s2*.85)*smask*uSmokeOn*.62;
  col = 1. - (1. - col)*(1. - clamp(sm, 0., 1.));
  /* motes of dust drifting through the light */
  vec3 dust = vec3(0.);
  for (int k = 0; k < 3; k++) {
    float fk = float(k);
    vec2 g = vUv*vec2(uRes.x/uRes.y, 1.)*(9. + fk*7.) + uMouse*(fk + 1.)*.35;
    g.y -= uTime*(.05 + .03*fk); g.x += sin(uTime*.2 + fk*2.)*.4;
    vec2 id = floor(g), f = fract(g) - .5;
    float h = hash(id + fk*19.7);
    vec2 o = (vec2(hash(id*1.7 + fk), hash(id*2.3 + fk)) - .5)*.6;
    float r = length(f - o);
    float tw = .55 + .45*sin(uTime*(.7 + h*2.) + h*40.);
    dust += step(.78, h)*smoothstep(.05 + .025*fk, 0., r)*tw*vec3(1., .78, .5)*(1. - .25*fk);
  }
  col += dust*(.05 + .75*spot)*uLit*.55;
  float vg = smoothstep(1.15, .2, length((vUv - .5)*vec2(1.2, 1.)));
  col *= mix(.25, 1., vg);
  col += (hash(vUv*uRes + fract(uTime)*91.) - .5)*.02;
  col *= inside*uIntro;
  gl_FragColor = vec4(col, 1.);
}`;

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export function start() {
  const html = document.documentElement;
  const root = document.getElementById('sc'), canvas = document.getElementById('sc-gl');
  if (!root || !canvas) return () => { };
  html.classList.add('sc-on');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hits = [...document.querySelectorAll('#mz-hit button')];
  const chips = [...root.querySelectorAll('.sc-chips button')];
  const hint = document.getElementById('mz-hint');
  const panels = [...document.querySelectorAll('.mz-doc .pb-p')];
  const hero = document.getElementById('mz-hero');

  /* ---- framing: where the active bottle sits on screen, and how close we are */
  const fit = { x: 1, y: 1 }, view = { side: true, xs: .77, ys: .5, z: 1.7 };
  const layout = () => {
    const asp = innerWidth / innerHeight;
    if (asp > IASP) { fit.x = 1; fit.y = IASP / asp; } else { fit.x = asp / IASP; fit.y = 1; }
    if (asp < 1.45) { fit.x = 1; fit.y = IASP / asp; }
    view.side = asp >= 1.05;
    if (view.side) { view.xs = .77; view.ys = .5; view.z = Math.max(1.55, 1.7 * fit.y); }
    else { view.xs = .5; view.ys = .76; view.z = Math.max(1.5, .55 * fit.y); }
  };
  layout();
  const viewFor = (i) => {
    if (i < 0) return { cx: .5, cy: .52, z: 1, sx: .5, sy: .5, sr: 1.0, lit: .55 };
    const b = BOTTLES[i], bx = b.cx / IW, by = 1 - (b.front ? 800 : 540) / IH, z = view.z;
    const baseX = (view.xs - .5) * fit.x + .5, baseY = (view.ys - .5) * fit.y + .5;
    return { cx: (z * bx - baseX) / (z - 1), cy: (z * by - baseY) / (z - 1), z, sx: bx, sy: by, sr: .34, lit: 1 };
  };

  /* ---- chapters: where each section sits in the page */
  const geo = { bnd: [], w: 300, tops: [] };
  const measure = () => {
    if (!panels.length) return;
    const y = scrollY, R = panels.map((p) => p.getBoundingClientRect());
    geo.tops = R.map((r) => r.top + y);
    geo.bnd = [R[0].top + y];
    for (let k = 0; k < panels.length - 1; k++) geo.bnd.push((R[k].bottom + R[k + 1].top) / 2 + y);
    geo.w = innerHeight * .3;
  };
  const fAt = (y) => {
    const a = y + innerHeight * .5; let f = -1;
    for (let k = 0; k < geo.bnd.length; k++) f += sm(0, 1, (a - (geo.bnd[k] - geo.w)) / (2 * geo.w));
    return f;
  };
  const goTo = (i) => { const top = geo.tops[i]; if (top == null) return; scrollTo({ top: Math.max(0, top - (view.side ? innerHeight * .06 : 0)), behavior: reduce ? 'auto' : 'smooth' }); };
  hits.forEach((b, i) => {
    b.addEventListener('click', () => goTo(i));
    b.addEventListener('pointerenter', () => { hover.idx = i + 1; });
    b.addEventListener('pointerleave', () => { if (hover.idx === i + 1) hover.idx = 0; });
    b.addEventListener('focus', () => { hover.idx = i + 1; goTo(i); });
    b.addEventListener('blur', () => { if (hover.idx === i + 1) hover.idx = 0; });
  });
  const hover = { idx: 0, amt: 0 };
  chips.forEach((c) => c.addEventListener('click', () => goTo(Math.max(0, BOTTLES.findIndex((b) => b.id === c.getAttribute('data-open'))))));
  const flow = initFlow({ originOf: (i) => { const r = hits[i].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * .3]; } });

  /* ---- three */
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  } catch (e) { html.classList.add('sc-flat'); html.classList.add('sc-ready'); html.classList.add('mz-introdone'); const ic = document.getElementById('mz-intro'); if (ic) ic.style.display = 'none'; return () => { flow.dispose(); }; }
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const tl = new THREE.TextureLoader();
  const loadTex = (url, opt) => new Promise((res, rej) => tl.load(url, (t) => { Object.assign(t, opt); t.needsUpdate = true; res(t); }, undefined, rej));
  const MIP = { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: Math.min(8, maxAniso) };
  const LIN = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
  const NEAR = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false };

  const lw = 2720, lh = 1536;
  const labelCv = document.createElement('canvas'); labelCv.width = lw; labelCv.height = lh;
  const drawLabels = () => {
    const g = labelCv.getContext('2d'); g.clearRect(0, 0, lw, lh); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const serif = "'Newsreader', 'Cormorant Garamond', Georgia, serif", mono = "'JetBrains Mono', ui-monospace, Menlo, monospace";
    BOTTLES.forEach((b, i) => {
      const [x, y, w, h] = LABELS[i], cx = x + w / 2;
      g.font = `500 ${w * .052}px ${mono}`; g.letterSpacing = `${w * .02}px`; g.fillText('AMYAAZ AUMEER', cx + w * .01, y + h * .15);
      g.letterSpacing = '0px';
      const fs = w * (b.n[0].length > 8 || b.n[1].length > 7 ? .165 : .19);
      g.font = `italic 400 ${fs}px ${serif}`;
      g.fillText(b.n[0], cx, y + h * .43); g.fillText(b.n[1], cx, y + h * .43 + fs * 1.04);
      g.fillRect(cx - w * .14, y + h * .72, w * .28, Math.max(1.5, w * .006));
      g.font = `500 ${w * .056}px ${mono}`; g.letterSpacing = `${w * .028}px`; g.fillText(b.s, cx + w * .014, y + h * .84);
      g.letterSpacing = '0px';
    });
  };

  const V = {};
  const mkVideo = (src) => {
    const v = document.createElement('video'); v.muted = true; v.defaultMuted = true; v.playsInline = true; v.loop = true; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.src = v.canPlayType('video/mp4; codecs="avc1.42E01E"') ? src + '.mp4' : src + '.webm';
    v.style.cssText = 'position:fixed;left:-9999px;width:2px;height:2px;opacity:0;pointer-events:none';
    root.appendChild(v); return v;
  };
  const vtex = (v) => { const t = new THREE.VideoTexture(v); t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; };

  let raf = 0, alive = true, ready = false, T0 = performance.now();
  const introEl = document.getElementById('mz-intro'); let stopIntro = null, introAt = performance.now();
  const noIntro = /[?&]nointro/.test(location.search);
  if (introEl && !reduce && !noIntro) {
    introAt = performance.now() + 150 + INTRO_MS;
    stopIntro = playIntro(introEl, { done() { html.classList.add('mz-introdone'); }, skip() { introAt = Math.min(introAt, performance.now() + 500); if (ready) T0 = Math.min(T0, performance.now()); } });
  } else { if (introEl) introEl.style.display = 'none'; html.classList.add('mz-introdone'); }
  const rips = [{ x: 0, y: 0, t0: 0, on: false }, { x: 0, y: 0, t0: 0, on: false }]; let ripN = 0, nextRip = 0;
  const addRip = (x, y) => { const r = rips[ripN++ % 2]; r.x = x; r.y = y; r.t0 = performance.now(); r.on = true; };
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
  const U = {
    tImg: { value: blank }, tDepth: { value: blank }, tIds: { value: blank }, tLabel: { value: blank }, tSmoke: { value: blank }, uRip1: { value: new THREE.Vector3(.5, .3, -1) }, uRip2: { value: new THREE.Vector3(.5, .3, -1) },
    uRes: { value: new THREE.Vector2(1, 1) }, uPl: { value: new THREE.Vector2(.1, .9) }, uMouse: { value: new THREE.Vector2() }, uCenter: { value: new THREE.Vector2(.5, .5) }, uSpot: { value: new THREE.Vector2(.5, .5) },
    uFit: { value: new THREE.Vector4(1, 1, 0, 0) }, uTime: { value: 0 }, uFocus: { value: .82 }, uFocusAmt: { value: 0 }, uHover: { value: 0 }, uHoverAmt: { value: 0 },
    uZoom: { value: 1 }, uIntro: { value: 0 }, uSmokeOn: { value: 0 }, uSpotR: { value: 1 }, uLit: { value: 0 }, uFlash: { value: 0 },
  };
  const scene = new THREE.Scene(), camO = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U, depthTest: false, depthWrite: false })));

  let dpr = Math.min(devicePixelRatio || 1, innerWidth < 800 ? 1.5 : 1.25);
  const resize = () => {
    renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false);
    U.uRes.value.set(innerWidth * dpr, innerHeight * dpr);
    layout(); U.uFit.value.set(fit.x, fit.y, 0, 0); measure();
  };
  resize(); addEventListener('resize', resize);
  const ro = new ResizeObserver(() => measure()); const doc = document.getElementById('mz-doc'); if (doc) ro.observe(doc);
  panels.forEach((p) => ro.observe(p));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  const onMove = (e) => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = 1 - (e.clientY / innerHeight) * 2; };
  addEventListener('pointermove', onMove);
  const onOrient = (e) => { if (e.gamma == null) return; mouse.x = clamp(e.gamma / 25, -1, 1); mouse.y = clamp(((e.beta || 45) - 45) / -25, -1, 1); };
  addEventListener('deviceorientation', onOrient);

  Promise.all([
    loadTex('/assets/maison/shelf.jpg', MIP), loadTex('/assets/maison/depth.png', LIN), loadTex('/assets/maison/ids.png', NEAR),
    document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve(),
  ]).then(([img, dep, ids]) => {
    if (!alive) return;
    U.tImg.value = img; U.tDepth.value = dep; U.tIds.value = ids;
    drawLabels(); const lt = new THREE.CanvasTexture(labelCv); lt.minFilter = THREE.LinearMipmapLinearFilter; lt.generateMipmaps = true; lt.anisotropy = Math.min(8, maxAniso); lt.needsUpdate = true; U.tLabel.value = lt;
    html.classList.add('sc-ready'); T0 = Math.max(performance.now(), introAt); ready = true; measure();
    V.a = mkVideo('/assets/maison/smoke_loop');
    U.tSmoke.value = vtex(V.a);
    { const pr = V.a.play(); if (pr && pr.catch) pr.catch(() => { }); }
    const kick = () => { if (V.a.paused) V.a.play().catch(() => { }); };
    addEventListener('pointerdown', kick); addEventListener('wheel', kick, { passive: true }); addEventListener('touchstart', kick, { passive: true }); addEventListener('keydown', kick); addEventListener('scroll', kick, { passive: true });
    if (document.fonts) document.fonts.load("italic 400 40px Newsreader").then(() => { drawLabels(); lt.needsUpdate = true; }).catch(() => { });
  }).catch(() => { html.classList.add('sc-flat'); });

  /* hit areas follow the camera */
  const cam = { cx: .5, cy: .52, z: 1, sx: .5, sy: .5, sr: 1, lit: .55, f: -1 };
  const place = () => {
    const W = innerWidth, H = innerHeight;
    const toS = (px, py) => {
      const ix = px / IW, iy = 1 - py / IH;
      const bx = cam.cx + (ix - cam.cx) * cam.z, by = cam.cy + (iy - cam.cy) * cam.z;
      return [((bx - .5) / fit.x + .5) * W, (1 - ((by - .5) / fit.y + .5)) * H];
    };
    hits.forEach((b, i) => {
      const bx = BOTTLES[i].box, a = toS(bx[0], bx[1]), z = toS(bx[2], bx[3]);
      b.style.transform = `translate(${a[0]}px,${a[1]}px)`; b.style.width = (z[0] - a[0]) + 'px'; b.style.height = (z[1] - a[1]) + 'px';
      b.style.pointerEvents = (z[0] < 0 || a[0] > W || z[1] < 0 || a[1] > H) ? 'none' : '';
    });
  };

  let last = performance.now(), slow = 0, frames = 0, lastChip = -2, fs = -1;
  const loop = (nowMs) => {
    if (!alive) return; raf = requestAnimationFrame(loop);
    const dt = Math.min(.05, (nowMs - last) / 1000); last = nowMs;
    const t = (nowMs - T0) / 1000;
    if (!ready) return;
    frames++;
    if (dt > .026) slow++; else slow = Math.max(0, slow - 1);
    if (slow > 24 && dpr > .75) { dpr = Math.max(.75, dpr - .15); slow = 0; resize(); }
    const mk = 1 - Math.exp(-dt * 3);
    mouse.sx += (mouse.x - mouse.sx) * mk; mouse.sy += (mouse.y - mouse.sy) * mk;
    const f = geo.bnd.length ? fAt(scrollY) : -1;
    fs += (f - fs) * (1 - Math.exp(-dt * 9));
    const i0 = Math.floor(fs), tt = fs - i0;
    const A = viewFor(Math.max(-1, i0)), B = viewFor(Math.min(6, i0 + 1));
    const tg = i0 >= 6 ? A : { cx: lerp(A.cx, B.cx, tt), cy: lerp(A.cy, B.cy, tt), z: lerp(A.z, B.z, tt), sx: lerp(A.sx, B.sx, tt), sy: lerp(A.sy, B.sy, tt), sr: lerp(A.sr, B.sr, tt), lit: lerp(A.lit, B.lit, tt) };
    cam.cx = tg.cx; cam.cy = tg.cy; cam.z = tg.z; cam.sx = tg.sx; cam.sy = tg.sy; cam.sr = tg.sr; cam.lit = tg.lit; cam.f = fs;
    const intro = reduce ? 1 : sm(0, 2.8, t);
    const breathe = reduce ? 0 : Math.sin(t * .35) * .006;
    U.uZoom.value = cam.z * (1 + (1 - intro) * .08 + breathe);
    U.uCenter.value.set(cam.cx, cam.cy);
    U.uSpot.value.set(cam.sx, cam.sy); U.uSpotR.value = cam.sr; U.uLit.value = cam.lit;
    U.uIntro.value = sm(0, 1.8, t);
    U.uSmokeOn.value = /[?&]nosmoke/.test(location.search) ? 0 : sm(1, 4, t);
    U.uPl.value.set(view.side ? .5 : .1, view.side ? 1.0 : .9);
    U.uMouse.value.set(mouse.sx + (reduce ? 0 : Math.sin(t * .23) * .3), mouse.sy + (reduce ? 0 : Math.cos(t * .17) * .2));
    U.uTime.value = t;
    const wt = sm(-1, -.2, fs), bi = clamp(Math.round(fs), 0, 6);
    U.uFocus.value += (BOTTLES[bi].focus - U.uFocus.value) * (1 - Math.exp(-dt * 5));
    U.uFocusAmt.value = /[?&]nofocus/.test(location.search) ? 0 : .8 * wt;
    hover.amt += ((hover.idx ? 1 : 0) - hover.amt) * (1 - Math.exp(-dt * 6));
    if (hover.idx) U.uHover.value = hover.idx; else if (hover.amt < .02) U.uHover.value = 0;
    U.uHoverAmt.value = hover.amt;
    U.uFlash.value = 0;
    if (wt > .5 && nowMs > nextRip) { nextRip = nowMs + 3200 + Math.random() * 2600; addRip((BOTTLES[bi].cx + (Math.random() - .5) * 260) / IW, .22 + Math.random() * .12); }
    rips.forEach((r, k) => { const age = r.on ? (nowMs - r.t0) / 1000 : -1; if (age > 7) r.on = false; (k ? U.uRip2 : U.uRip1).value.set(r.x, r.y, r.on ? age : -1); });
    if (V.a && V.a.paused && frames % 30 === 0) V.a.play().catch(() => { });
    if (frames % 2 === 0) place();
    if (bi !== lastChip) { lastChip = bi; chips.forEach((c, k) => c.classList.toggle('on', k === bi && fs > -.4)); }
    if (hint) hint.style.opacity = scrollY < 40 ? 1 : 0;
    renderer.render(scene, camO);
  };
  raf = requestAnimationFrame(loop);

  window.__mz = { goTo, U, state: () => ({ f: fs, dpr, tops: geo.tops, side: view.side }) };
  return () => {
    alive = false; cancelAnimationFrame(raf); removeEventListener('resize', resize); removeEventListener('pointermove', onMove); removeEventListener('deviceorientation', onOrient);
    if (stopIntro) stopIntro(); flow.dispose(); ro.disconnect(); renderer.dispose();
  };
}
