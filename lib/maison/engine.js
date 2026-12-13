import * as THREE from 'three';
import { initSections } from './sections';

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
uniform sampler2D tImg, tDepth, tIds, tLabel, tSmokeA, tSmokeB, tSpray;
uniform vec2 uRes, uMouse, uCenter, uSprayO; uniform vec4 uFit;
uniform float uTime, uFocus, uFocusAmt, uHover, uHoverAmt, uZoom, uWA, uWB, uSprayA, uSprayDir, uIntro, uSmokeOn;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
vec3 T(vec2 u, float b){ return texture2D(tImg, u, b).rgb; }
void main(){
  vec2 iuv = (vUv - .5)*uFit.xy + .5 + uFit.zw;
  iuv = uCenter + (iuv - uCenter)/uZoom;
  float inside = step(0., iuv.x)*step(iuv.x, 1.)*step(0., iuv.y)*step(iuv.y, 1.);
  vec2 m = uMouse*vec2(.017, .011);
  float d0 = texture2D(tDepth, iuv).r;
  vec2 u1 = iuv + m*(d0 - .45);
  float d1 = texture2D(tDepth, u1).r;
  vec2 u2 = iuv + m*(d1 - .45);
  float d = texture2D(tDepth, u2).r;
  float idv = floor(texture2D(tIds, u2).r*255./30. + .5);
  float bias = clamp(abs(d - uFocus)*5.5*uFocusAmt, 0., 4.2);
  float o = .0007*(1. + bias);
  vec3 col = (T(u2, bias) + T(u2 + vec2(o, 0.), bias) + T(u2 - vec2(o, 0.), bias) + T(u2 + vec2(0., o), bias) + T(u2 - vec2(0., o), bias))*.2;
  float lum = dot(col, vec3(.3, .59, .11));
  /* labels: sharp, ink pressed into the paper */
  vec4 lb = texture2D(tLabel, u2);
  col = mix(col, vec3(.10, .07, .045), lb.a*.93);
  /* hover: the chosen bottle warms and lifts */
  float hv = step(.5, uHover)*(1. - step(.5, abs(idv - uHover)));
  col += hv*uHoverAmt*(col*.16 + vec3(.11, .06, .015)*(.3 + lum));
  /* a slow light drifting over the glass, and the pointer's own glint */
  float sw = fract(uTime*.045);
  float band = exp(-pow((iuv.x*.9 + iuv.y*.45 - (sw*2.2 - .3))/.03, 2.));
  vec2 pm = vec2(uMouse.x*.5 + .5, uMouse.y*.5 + .5);
  float pg = exp(-dot(u2 - pm*vec2(1., 1.), u2 - pm)*18.);
  float glass = step(.5, idv)*smoothstep(.28, .75, lum);
  col += vec3(1., .78, .5)*glass*(band*.30 + pg*.10*uFocusAmt);
  /* smoke drifting between the bottles */
  vec2 su = iuv + m*(.33 - .45);
  float kk = .95;
  vec2 c1 = vec2((su.x - .15)/kk + .5, (su.y - .30)/kk);
  vec2 c2 = vec2(.5 - (su.x - .86)/kk, (su.y - .30)/kk);
  float in1 = step(0., c1.x)*step(c1.x, 1.)*step(0., c1.y)*step(c1.y, 1.);
  float in2 = step(0., c2.x)*step(c2.x, 1.)*step(0., c2.y)*step(c2.y, 1.);
  vec3 s1 = (texture2D(tSmokeA, c1).rgb*uWA + texture2D(tSmokeB, c1).rgb*uWB)*in1;
  vec3 s2 = (texture2D(tSmokeA, c2).rgb*uWB + texture2D(tSmokeB, c2).rgb*uWA)*in2;
  float smask = smoothstep(.30, .46, su.y)*(1. - .72*step(.5, idv));
  vec3 sm = (s1 + s2*.85)*smask*uSmokeOn*.85;
  col = 1. - (1. - col)*(1. - clamp(sm, 0., 1.));
  /* the spray, fired from the pressed bottle's cap */
  if (uSprayA > .001){
    vec2 sp = iuv + m*(.7 - .45);
    float sc = .9;
    float dx = (uSprayO.x - sp.x)*uSprayDir;
    vec2 cu = vec2(1. - dx/sc, .5 + (sp.y - uSprayO.y)/sc);
    float inn = step(0., cu.x)*step(cu.x, 1.)*step(0., cu.y)*step(cu.y, 1.);
    vec3 spv = texture2D(tSpray, cu).rgb*inn*uSprayA;
    col = 1. - (1. - col)*(1. - clamp(spv*1.05, 0., 1.));
    col *= 1. + .05*uSprayA;
  }
  float vg = smoothstep(1.25, .25, length((vUv - .5)*vec2(1.25, 1.)));
  col *= mix(.5, 1., vg);
  col += (hash(vUv*uRes + fract(uTime)*91.) - .5)*.022;
  col *= inside*uIntro;
  gl_FragColor = vec4(col, 1.);
}`;

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const easeIO = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function start() {
  const html = document.documentElement;
  const root = document.getElementById('sc'), canvas = document.getElementById('sc-gl'), imgEl = document.getElementById('mz-img');
  if (!root || !canvas) return () => { };
  html.classList.add('sc-on');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hitHost = document.getElementById('mz-hit');
  const hits = [...hitHost.querySelectorAll('button')];
  const chips = [...root.querySelectorAll('.sc-chips button')];

  /* ---- layout: where the photograph sits, and where each bottle is on screen */
  const fit = { x: 1, y: 1, contain: false };
  const toScreen = (px, py) => [((px / IW - .5) / fit.x + .5) * innerWidth, ((py / IH - .5) / fit.y + .5) * innerHeight];
  const layout = () => {
    const asp = innerWidth / innerHeight;
    fit.contain = asp < 1.45;
    if (fit.contain) { fit.x = 1; fit.y = IASP / asp; } else if (asp > IASP) { fit.x = 1; fit.y = IASP / asp; } else { fit.x = asp / IASP; fit.y = 1; }
    root.classList.toggle('contain', fit.contain);
    hits.forEach((b, i) => {
      const bx = BOTTLES[i].box, a = toScreen(bx[0], bx[1]), z = toScreen(bx[2], bx[3]);
      Object.assign(b.style, { left: a[0] + 'px', top: a[1] + 'px', width: (z[0] - a[0]) + 'px', height: (z[1] - a[1]) + 'px', zIndex: BOTTLES[i].front ? 2 : 1 });
    });
  };
  layout();

  /* ---- sections */
  const camera = { zoom: 1, tz: 1, cx: .5, cy: .5, tcx: .5, tcy: .5 };
  const spray = { on: false, t0: 0, closing: -1, o: [.5, .5], dir: 1 };
  let pressed = -1, openTimer = 0;
  const sec = initSections(root, {
    close() { camera.tz = 1; camera.tcx = .5; camera.tcy = .5; spray.closing = performance.now(); },
    closed() { pressed = -1; },
  });
  const press = (i) => {
    if (pressed >= 0) return; pressed = i;
    const b = BOTTLES[i], z = 1.85;
    camera.tz = z; camera.tcx = b.cx / IW; camera.tcy = 1 - (b.front ? b.cap[1] + 230 : b.cap[1] + 200) / IH;
    spray.dir = b.cx > IW * .5 ? 1 : -1; spray.o = [(b.cap[0] + spray.dir * -1 * 0) / IW, 1 - (b.cap[1] + 20) / IH];
    spray.on = true; spray.closing = -1; spray.t0 = performance.now();
    if (V.spray) { try { V.spray.currentTime = 0; V.spray.play(); } catch (e) { } }
    const sp = toScreen(b.cx, b.front ? b.cap[1] + 300 : b.cap[1] + 260);
    clearTimeout(openTimer);
    openTimer = setTimeout(() => sec.open(b.id, innerWidth / 2 + (sp[0] - innerWidth / 2) * 0.3, innerHeight / 2 + (sp[1] - innerHeight / 2) * 0.3), reduce ? 0 : 950);
  };
  const onHitClick = (i) => () => press(i);
  hits.forEach((b, i) => {
    b.addEventListener('click', onHitClick(i));
    b.addEventListener('pointerenter', () => { hover.idx = i + 1; });
    b.addEventListener('pointerleave', () => { if (hover.idx === i + 1) hover.idx = 0; });
    b.addEventListener('focus', () => { hover.idx = i + 1; });
    b.addEventListener('blur', () => { if (hover.idx === i + 1) hover.idx = 0; });
  });
  chips.forEach((c) => c.addEventListener('click', () => press(Math.max(0, BOTTLES.findIndex((b) => b.id === c.getAttribute('data-open'))))));
  const hover = { idx: 0, amt: 0, focus: .82, famt: 0 };

  /* ---- three */
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  } catch (e) { html.classList.add('sc-flat'); html.classList.add('sc-ready'); return () => { sec.dispose(); }; }
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const tl = new THREE.TextureLoader();
  const loadTex = (url, opt) => new Promise((res, rej) => tl.load(url, (t) => { Object.assign(t, opt); t.needsUpdate = true; res(t); }, undefined, rej));
  const MIP = { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: Math.min(8, maxAniso) };
  const LIN = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
  const NEAR = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false };

  /* labels, set in ink on a transparent sheet laid over the painted paper */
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
  const mkVideo = (src, loop) => {
    const v = document.createElement('video'); v.muted = true; v.defaultMuted = true; v.playsInline = true; v.loop = loop; v.preload = 'auto'; v.crossOrigin = 'anonymous';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.src = v.canPlayType('video/mp4; codecs="avc1.42E01E"') ? src + '.mp4' : src + '.webm'; v.style.cssText = 'position:fixed;left:-9999px;width:2px;height:2px;opacity:0;pointer-events:none';
    root.appendChild(v); return v;
  };
  const vtex = (v) => { const t = new THREE.VideoTexture(v); t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; };

  let raf = 0, alive = true, tex = null, material = null, T0 = performance.now();
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
  const U = {
    tImg: { value: blank }, tDepth: { value: blank }, tIds: { value: blank }, tLabel: { value: blank }, tSmokeA: { value: blank }, tSmokeB: { value: blank }, tSpray: { value: blank },
    uRes: { value: new THREE.Vector2(1, 1) }, uMouse: { value: new THREE.Vector2() }, uCenter: { value: new THREE.Vector2(.5, .5) }, uSprayO: { value: new THREE.Vector2(.5, .5) },
    uFit: { value: new THREE.Vector4(1, 1, 0, 0) }, uTime: { value: 0 }, uFocus: { value: .82 }, uFocusAmt: { value: 0 }, uHover: { value: 0 }, uHoverAmt: { value: 0 },
    uZoom: { value: 1.1 }, uWA: { value: 1 }, uWB: { value: 0 }, uSprayA: { value: 0 }, uSprayDir: { value: 1 }, uIntro: { value: 0 }, uSmokeOn: { value: 0 },
  };
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  material = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U, depthTest: false, depthWrite: false });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.6);
    renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false);
    U.uRes.value.set(innerWidth * dpr, innerHeight * dpr);
    layout(); U.uFit.value.set(fit.x, fit.y, 0, 0);
  };
  resize(); addEventListener('resize', resize);

  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  const onMove = (e) => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = 1 - (e.clientY / innerHeight) * 2; };
  addEventListener('pointermove', onMove);
  const onOrient = (e) => { if (e.gamma == null) return; mouse.x = Math.max(-1, Math.min(1, e.gamma / 25)); mouse.y = Math.max(-1, Math.min(1, ((e.beta || 45) - 45) / -25)); };
  addEventListener('deviceorientation', onOrient);

  const ready = Promise.all([
    loadTex('/assets/maison/shelf.jpg', MIP), loadTex('/assets/maison/depth.png', LIN), loadTex('/assets/maison/ids.png', NEAR),
    document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve(),
  ]);
  ready.then(([img, dep, ids]) => {
    if (!alive) return;
    U.tImg.value = img; U.tDepth.value = dep; U.tIds.value = ids;
    drawLabels(); const lt = new THREE.CanvasTexture(labelCv); lt.minFilter = THREE.LinearMipmapLinearFilter; lt.generateMipmaps = true; lt.anisotropy = Math.min(8, maxAniso); lt.needsUpdate = true; U.tLabel.value = lt;
    html.classList.add('sc-ready'); T0 = performance.now(); tex = true;
    /* the footage arrives after the first frame, so nothing waits on it */
    V.a = mkVideo('/assets/maison/smoke', true); V.b = mkVideo('/assets/maison/smoke', true); V.spray = mkVideo('/assets/maison/spray', false);
    U.tSmokeA.value = vtex(V.a); U.tSmokeB.value = vtex(V.b); U.tSpray.value = vtex(V.spray);
    V.b.addEventListener('loadedmetadata', () => { V.b.currentTime = (V.b.duration || 10) / 2; }, { once: true });
    [V.a, V.b].forEach((v) => { const p = v.play(); if (p && p.catch) p.catch(() => { }); });
    const kick = () => { [V.a, V.b].forEach((v) => v.paused && v.play().catch(() => { })); removeEventListener('pointerdown', kick); };
    addEventListener('pointerdown', kick);
    if (document.fonts) document.fonts.load("italic 400 40px Newsreader").then(() => { drawLabels(); lt.needsUpdate = true; }).catch(() => { });
  }).catch(() => { html.classList.add('sc-flat'); });

  let last = performance.now();
  const loop = (nowMs) => {
    if (!alive) return; raf = requestAnimationFrame(loop);
    const dt = Math.min(.05, (nowMs - last) / 1000); last = nowMs;
    const t = (nowMs - T0) / 1000;
    if (!tex) return;
    const k = 1 - Math.exp(-dt * 3.2);
    mouse.sx += (mouse.x - mouse.sx) * k; mouse.sy += (mouse.y - mouse.sy) * k;
    const drift = reduce ? 0 : 1;
    U.uMouse.value.set(mouse.sx*.8 + Math.sin(t*.23)*.28*drift, mouse.sy*.8 + Math.cos(t*.17)*.18*drift);
    U.uTime.value = t;
    /* camera push to the pressed bottle */
    const ck = 1 - Math.exp(-dt * (camera.tz > 1 ? 2.6 : 3.2));
    const intro = reduce ? 1 : sm(0, 2.6, t);
    camera.zoom += (camera.tz - camera.zoom) * ck; camera.cx += (camera.tcx - camera.cx) * ck; camera.cy += (camera.tcy - camera.cy) * ck;
    U.uZoom.value = camera.zoom * (1 + (1 - intro) * .10); U.uCenter.value.set(camera.cx, camera.cy);
    U.uIntro.value = sm(0, 1.6, t);
    U.uSmokeOn.value = sm(.8, 3.5, t);
    /* hover: rack focus between rows */
    hover.amt += ((hover.idx ? 1 : 0) - hover.amt) * (1 - Math.exp(-dt * 6));
    if (hover.idx) hover.focus += (BOTTLES[hover.idx - 1].focus - hover.focus) * (1 - Math.exp(-dt * 7));
    const pf = pressed >= 0 ? 1 : hover.amt;
    if (pressed >= 0) hover.focus += (BOTTLES[pressed].focus - hover.focus) * (1 - Math.exp(-dt * 7));
    U.uFocus.value = hover.focus; U.uFocusAmt.value = pf * (pressed >= 0 ? .75 : 1);
    if (hover.idx) { U.uHover.value = hover.idx; }
    else if (pressed >= 0) U.uHover.value = pressed + 1;
    else if (hover.amt < .02) U.uHover.value = 0;
    U.uHoverAmt.value = pressed >= 0 ? 1 : hover.amt;
    root.style.cursor = hover.idx ? 'pointer' : '';
    /* footage */
    if (V.a && V.a.duration) {
      const d = V.a.duration, wa = Math.pow(Math.sin(Math.PI * (V.a.currentTime % d) / d), 2), wb = Math.pow(Math.sin(Math.PI * (V.b.currentTime % d) / d), 2);
      const s = wa + wb || 1; U.uWA.value = wa / s; U.uWB.value = wb / s;
    }
    if (spray.on && V.spray && V.spray.duration) {
      const st = V.spray.currentTime, d = V.spray.duration;
      let a = sm(0, .4, st) * (1 - sm(d - 1.8, d - .2, st));
      if (spray.closing > 0) a *= 1 - sm(0, 700, nowMs - spray.closing);
      U.uSprayA.value = a; U.uSprayDir.value = spray.dir; U.uSprayO.value.set(spray.o[0], spray.o[1]);
      if (st >= d - .05 || (spray.closing > 0 && nowMs - spray.closing > 800)) { spray.on = false; U.uSprayA.value = 0; }
    } else U.uSprayA.value = 0;
    renderer.render(scene, cam);
  };
  raf = requestAnimationFrame(loop);

  window.__mz = { press, state: () => ({ pressed, hover: hover.idx, zoom: camera.zoom }), setMouse(x, y) { mouse.x = x; mouse.y = y; } };
  return () => {
    alive = false; cancelAnimationFrame(raf); removeEventListener('resize', resize); removeEventListener('pointermove', onMove); removeEventListener('deviceorientation', onOrient);
    clearTimeout(openTimer); sec.dispose(); renderer.dispose();
  };
}
