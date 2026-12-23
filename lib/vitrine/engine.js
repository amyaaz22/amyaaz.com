import * as THREE from 'three';
import { SECTIONS } from './data';
import { playIntro, INTRO_MS } from './intro';

/* One path-traced bottle, turned through 360 degrees, stands in for all seven.
   Liquid colour, label and light are applied live, so every bottle can turn, dim and move on its own. */

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mod = (a, n) => ((a % n) + n) % n;
const N = 7, SRC = '/assets/vitrine/';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const BOTTLE = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tA, tB, tL;
uniform mat3 hA, hB; uniform float fA, fB, uMix, uYaw, uLight, uShow, uRamp;
uniform vec3 r0, r1, r2;
vec3 ramp(float v){ return v < .42 ? mix(vec3(0.), r0, v/.42*1.0)*(.6 + .4*v/.42) : v < .72 ? mix(r0, r1, (v - .42)/.30) : mix(r1, r2, clamp((v - .72)/.28, 0., 1.)); }
vec4 shade(sampler2D t, mat3 H, float face){
  vec3 c = texture2D(t, vUv).rgb;
  c = max(c - .028, 0.)*1.03;
  vec3 w = H*vec3(vUv, 1.); vec2 l = w.xy/w.z;
  vec2 e = fwidth(l) + 1e-4;
  float on = step(.01, face)*smoothstep(-e.x, e.x, l.x)*smoothstep(-e.x, e.x, 1. - l.x)*smoothstep(-e.y, e.y, l.y)*smoothstep(-e.y, e.y, 1. - l.y);
  float hi = max(c.r, max(c.g, c.b)), lo = min(c.r, min(c.g, c.b));
  float sat = (hi - lo)/max(hi, .02);
  float collar = smoothstep(.715, .725, vUv.y);
  float k = smoothstep(.22, .55, sat)*(1. - on)*(1. - collar)*uRamp;
  c = mix(c, ramp(hi), k);
  float ink = texture2D(tL, vec2(l.x, l.y)).r*on;
  vec3 paper = c*vec3(1.13, 1.05, .93);
  c = mix(c, mix(paper, paper*vec3(.16, .12, .10), ink), on);
  return vec4(c, on);
}
float rbox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main(){
  vec4 q = mix(shade(tA, hA, fA), shade(tB, hB, fB), uMix); vec3 c = q.rgb;
  /* silhouette, so glass and cap sit in front of what is behind them */
  vec2 p = vec2((vUv.x - .5)*.75, vUv.y);
  float hw = (1.94*abs(cos(uYaw)) + .98*abs(sin(uYaw)) - .10)*.1009;
  float body = 1. - smoothstep(-.006, .001, rbox(p - vec2(0., .425), vec2(hw, .297), .03));
  float cap = 1. - smoothstep(-.005, .001, rbox(p - vec2(0., .80), vec2(.143, .155), .125) );
  cap = max(cap, 1. - smoothstep(-.005, .001, rbox(p - vec2(0., .80), vec2(.143, .055), .004)));
  float a = max(max(body*.86, cap), q.a);
  float edge = smoothstep(0., .125, vUv.y)*smoothstep(1., .985, vUv.y)*smoothstep(0., .08, vUv.x)*smoothstep(1., .92, vUv.x);
  gl_FragColor = vec4(c*uLight*edge, a*uShow*edge);
}`;
const AIR = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tS; uniform vec2 uRes; uniform vec4 pA, pB; uniform vec3 uTint, uGlow; uniform float uGlowA, uT;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
vec3 plume(vec4 q, float flip){
  vec2 px = vUv*uRes; float h = q.z;
  vec2 u = vec2((px.x - q.x)/(h*1.75)*flip + .5, (px.y - q.y)/h);
  float f = smoothstep(0., .22, u.x)*smoothstep(1., .78, u.x)*smoothstep(.06, .42, u.y)*smoothstep(1., .66, u.y);
  vec3 s = texture2D(tS, clamp(u, 0., 1.)).rgb;
  return max(s - .035, 0.)*f*q.w;
}
void main(){
  vec2 px = vUv*uRes;
  vec3 s = plume(pA, 1.) + plume(pB, -1.);
  float l = dot(s, vec3(.35, .45, .2));
  vec3 c = l*mix(vec3(1., .95, .88), uTint, .38)*1.05;
  vec2 g = (px - pA.xy - vec2(0., pA.z*.42))/pA.z;
  c += uGlow*exp(-dot(g, g)*3.4)*uGlowA;
  c += (hash(px + uT) - .5)*.010*step(.002, uGlowA);
  gl_FragColor = vec4(max(c, 0.), 0.);
}`;

/* inverse homography: screen quad -> unit square */
function homography(q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1 || 1e-9, g = (sx * dy2 - dx2 * sy) / det, h = (dx1 * sy - sx * dy1) / det;
  return new THREE.Matrix3().set(x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1).invert();
}

function drawLabel(s) {
  const W = 768, H = 910, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.textAlign = 'center';
  const D = "'Bodoni Moda Variable', 'Bodoni Moda', Didot, serif", S = "'Hanken Grotesk Variable', system-ui, sans-serif";
  g.lineWidth = 3; g.strokeRect(38, 38, W - 76, H - 76);
  g.font = `600 36px ${S}`; g.letterSpacing = '9px'; g.fillText('AMYAAZ AUMEER', W / 2 + 4, 138);
  g.letterSpacing = '0px';
  /* type is set at a small optical size and scaled up, so the thin strokes survive on the bottle */
  const o = 12, big = (t, y, k) => { g.save(); g.translate(W / 2, y); g.scale(k, k); g.fillText(t, 0, 0); g.restore(); };
  g.font = `500 ${o}px ${D}`; const w = Math.max(...s.name.map((n) => g.measureText(n).width)), k = Math.min(158 / o, (W - 130) / w), fs = k * o;
  big(s.name[0], 430, k); big(s.name[1], 430 + fs * 1.04, k);
  g.font = `600 58px ${S}`; g.letterSpacing = '3px'; g.fillText(s.label, W / 2, H - 100);
  return c;
}

export function start() {
  const html = document.documentElement, root = document.getElementById('vt'), canvas = document.getElementById('vt-gl');
  if (!root || !canvas) return () => { };
  const off = []; const on = (t, e, f, o) => { t.addEventListener(e, f, o); off.push(() => t.removeEventListener(e, f, o)); };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, qs = location.search;
  const secs = [...root.querySelectorAll('.vt-s')], pick = [...root.querySelectorAll('#vt-pick button')], nav = [...root.querySelectorAll('#vt-nav a')];
  const steps = [...root.querySelectorAll('.vt-steps li')], endEl = document.getElementById('end'), heroEl = document.getElementById('top');
  html.classList.add('vt-on');

  /* ---------- things that work without WebGL ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -18% 0px' });
  root.querySelectorAll('.vt-h, .vt-in > *:not(.vt-h), .vt-steps').forEach((n) => io.observe(n));
  const times = [...root.querySelectorAll('#vt-clock li')];
  const tick = () => times.forEach((li) => { const t = li.querySelector('time'), z = li.dataset.tz; try { t.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: z }).format(new Date()); } catch (e) { } });
  tick(); const clock = setInterval(tick, 10000);
  const form = document.getElementById('vt-form');
  if (form) on(form, 'submit', (e) => {
    e.preventDefault(); const st = form.querySelector('.vt-st'), name = form.elements.name.value.trim(), msg = form.elements.message.value.trim();
    if (!name || !msg) { st.textContent = name ? 'Add a line about what you need built.' : 'Add your name so I know who is writing.'; form.elements[name ? 'message' : 'name'].focus(); return; }
    location.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent('Project enquiry from ' + name)}&body=${encodeURIComponent(msg + '\n\n' + name)}`;
    st.textContent = `Your email app should now be open with this message. If it is not, write to ${form.dataset.to}.`;
  });

  /* ---------- geometry of the page ---------- */
  let W = innerWidth, H = innerHeight, tall = W / H < 1, geo = [];
  const measure = () => {
    W = document.documentElement.clientWidth; H = innerHeight; tall = W / H < 1;
    geo = [heroEl, ...secs, endEl].map((n) => { const r = n.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; });
  };
  measure();
  const station = (y) => { let f = -1; const a = y + H * .5, w = H * .42; for (let k = 1; k < geo.length; k++) f += sm(-w, w, a - geo[k].top); return f; };
  const local = (i, y) => clamp((y + H * .5 - geo[i + 1].top) / geo[i + 1].h);

  /* ---------- jumping to a section: no travel through everything between ---------- */
  let jumping = 0;
  const goTo = (i) => {
    const el = i < 0 ? heroEl : secs[i]; clearTimeout(jumping);
    html.classList.add('vt-jump');
    jumping = setTimeout(() => {
      html.style.scrollBehavior = 'auto'; measure(); scrollTo(0, i < 0 ? 0 : geo[i + 1].top); html.style.scrollBehavior = '';
      history.replaceState(null, '', i < 0 ? location.pathname : '#' + el.id);
      if (i >= 0) { el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
      jumping = setTimeout(() => html.classList.remove('vt-jump'), 260);
    }, reduce ? 0 : 280);
  };
  pick.forEach((b, i) => { on(b, 'click', () => goTo(i)); on(b, 'pointerenter', () => { hover = i; }); on(b, 'pointerleave', () => { if (hover === i) hover = -1; }); on(b, 'focus', () => { hover = i; }); on(b, 'blur', () => { hover = -1; }); });
  nav.forEach((a, i) => on(a, 'click', (e) => { e.preventDefault(); goTo(i); }));
  on(root.querySelector('.vt-mark'), 'click', (e) => { e.preventDefault(); goTo(-1); });
  let hover = -1;

  /* ---------- opening ---------- */
  const introEl = document.getElementById('vt-intro'); let stopIntro = null, litAt = performance.now() + 200, seen = false;
  try { seen = sessionStorage.getItem('vt-seen') === '1'; } catch (e) { }
  const introDone = () => { html.classList.add('vt-go'); try { sessionStorage.setItem('vt-seen', '1'); } catch (e) { } };
  if (reduce || seen || /nointro/.test(qs) || location.hash) { introEl.style.display = 'none'; introDone(); }
  else { litAt = performance.now() + INTRO_MS; stopIntro = playIntro(introEl, { done: introDone, skip() { litAt = performance.now() + 250; } }); }

  /* ---------- WebGL ---------- */
  let renderer;
  const dispose = [];
  const base = () => { clearInterval(clock); clearTimeout(jumping); io.disconnect(); off.forEach((f) => f()); if (stopIntro) stopIntro(); };
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); } catch (e) { html.classList.add('vt-flat'); return base; }
  renderer.setClearColor(0, 0); renderer.sortObjects = true;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(0, 1, 1, 0, -100, 100);
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
  const quad = new THREE.PlaneGeometry(1, 1);
  const PM = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation };
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const air = new THREE.Mesh(quad, new THREE.ShaderMaterial({ ...PM, vertexShader: VERT, fragmentShader: AIR, uniforms: { tS: { value: blank }, uRes: { value: new THREE.Vector2() }, pA: { value: new THREE.Vector4() }, pB: { value: new THREE.Vector4() }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uGlow: { value: new THREE.Vector3() }, uGlowA: { value: 0 }, uT: { value: 0 } } }));
  air.renderOrder = -10; scene.add(air);
  const V3 = (a) => new THREE.Vector3(...a), id3 = new THREE.Matrix3();
  const B = SECTIONS.map((s, k) => {
    const r = s.ramp || [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ ...PM, vertexShader: VERT, fragmentShader: BOTTLE, uniforms: { tA: { value: blank }, tB: { value: blank }, tL: { value: blank }, hA: { value: id3 }, hB: { value: id3 }, fA: { value: 0 }, fB: { value: 0 }, uMix: { value: 0 }, uYaw: { value: 0 }, uLight: { value: 0 }, uShow: { value: 0 }, uRamp: { value: s.ramp ? 1 : 0 }, r0: { value: V3(r[0]) }, r1: { value: V3(r[1]) }, r2: { value: V3(r[2]) } } }));
    m.visible = false; scene.add(m);
    return { m, u: m.material.uniforms, cur: null, hov: 0, col: new THREE.Color(s.hex).convertLinearToSRGB() };
  });

  let dpr = Math.min(devicePixelRatio || 1, 1.5);
  const resize = () => {
    measure(); renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    cam.right = W; cam.top = H; cam.updateProjectionMatrix(); air.scale.set(W, H, 1); air.position.set(W / 2, H / 2, 0); air.material.uniforms.uRes.value.set(W, H);
  };
  resize(); on(window, 'resize', resize);
  const ro = new ResizeObserver(measure); secs.forEach((s) => ro.observe(s));

  /* ---------- the turntable: front frames first, then coarse to fine ---------- */
  let deg = [], quads = [], tex = [], ready = false, alive = true;
  const dir = SRC + (Math.min(W, H) < 620 ? 's' : 'f');
  const loadFrame = async (i) => {
    const r = await fetch(`${dir}/${String(i).padStart(2, '0')}.webp`); if (!r.ok) throw new Error('frame ' + i);
    const bmp = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY' }); if (!alive) return;
    const t = new THREE.Texture(bmp); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true;
    renderer.initTexture(t); tex[i] = t; if (bmp.close) bmp.close();
  };
  (async () => {
    const meta = await (await fetch(SRC + 'turn.json')).json(); deg = meta.deg; quads = meta.quad.map(homography);
    if (document.fonts) await Promise.all([document.fonts.load("500 100px 'Bodoni Moda Variable'"), document.fonts.load("500 40px 'Hanken Grotesk Variable'")]).catch(() => { });
    B.forEach((b, k) => { const t = new THREE.CanvasTexture(drawLabel(SECTIONS[k])); t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = aniso; b.u.tL.value = t; });
    await loadFrame(0); if (!alive) return; ready = true; html.classList.add('vt-ready');
    const n = deg.length, order = [], used = new Set([0]);
    for (let i = 1; i <= 10; i += 1) { order.push(i, n - i); }
    for (const st of [8, 4, 2, 1]) for (let i = 0; i < n; i += st) order.push(i);
    const list = order.filter((i) => i > 0 && i < n && !used.has(i) && used.add(i));
    const worker = async () => { while (alive && list.length) { const i = list.shift(); try { await loadFrame(i); } catch (e) { } await new Promise((r) => requestAnimationFrame(r)); } };
    await Promise.all([worker(), worker(), worker()]);
    html.classList.add('vt-full');
  })().catch(() => { html.classList.add('vt-flat'); });

  /* smoke: one seamless loop, restarted if the browser ever pauses it */
  const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.className = 'vt-v'; v.setAttribute('aria-hidden', 'true');
  v.src = SRC + (v.canPlayType('video/mp4; codecs="avc1.42E01E"') ? 'smoke_loop.mp4' : 'smoke_loop.webm'); root.appendChild(v);
  const vt = new THREE.VideoTexture(v); vt.colorSpace = THREE.NoColorSpace; vt.generateMipmaps = false; vt.minFilter = THREE.LinearFilter;
  const play = () => { if (v.paused && !reduce) v.play().catch(() => { }); }; on(v, 'canplay', () => { air.material.uniforms.tS.value = vt; play(); });
  ['pointerdown', 'touchstart', 'keydown'].forEach((e) => on(window, e, play, { passive: true })); on(document, 'visibilitychange', () => { if (!document.hidden) play(); });

  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  on(window, 'pointermove', (e) => { if (e.pointerType === 'touch') return; mouse.x = e.clientX / W * 2 - 1; mouse.y = e.clientY / H * 2 - 1; }, { passive: true });

  /* ---------- choreography ---------- */
  /* x, base line and frame height, all in pixels; base is where the glass meets the floor, measured from the top */
  const rowPose = (k) => {
    const back = k % 2 === 1, c = (N - 1) / 2;
    if (tall) { const g = W * .235, h = Math.min(W * .60, H * .40); return { x: W / 2 + (k - c) * g / 2 * 1.02, base: H * .845 - (back ? h * .36 : 0), h: h * (back ? .92 : 1), z: back ? 0 : 5 }; }
    const g = Math.min(W * .124, H * .212), h = g * 2.8; return { x: W / 2 + (k - c) * g, base: H * .845 - (back ? h * .055 : 0), h: h * (back ? .88 : 1), z: back ? 0 : 5 };
  };
  const ACT = [[.765, 1.10], [.235, 1.06], [.5, 1.04], [.80, 1.42], [.215, 1.06], [.775, 1.10], [.235, 1.10]];
  const actPose = (k) => {
    if (tall) return { x: W * (k === 2 ? .5 : .5), base: H * .425, h: H * .465, z: 9 };
    const [x, s] = ACT[k], h = H * s; return { x: W * x, base: H * (s > 1.3 ? 1.09 : .955), h, z: 9 };
  };
  const poseAt = (k, s) => {
    if (s < 0 || s >= N) return { ...rowPose(k), l: .92, a: 1 };
    if (s === k) return { ...actPose(k), l: 1, a: 1 };
    const near = Math.abs(s - k) === 1 || (s === 0 && k > 0) || s === N - 1, p = actPose(k), r = rowPose(k);
    if (s === 0 || s === N - 1) return { ...r, h: r.h * .9, l: 0, a: 0 };
    return { x: p.x + (tall ? 0 : (p.x > W / 2 ? 1 : -1) * W * .05), base: p.base - p.h * .06, h: p.h * (near ? .84 : .8), z: 1, l: 0, a: 0 };
  };

  let raf = 0, last = performance.now(), slow = 0, frames = 0, lastNav = -9, lastStep = -1, cur = { glow: new THREE.Color(0, 0, 0), sx: 0 };
  const loop = (now) => {
    if (!alive) return; raf = requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - last) / 1000); last = now; frames++;
    if (!ready || document.hidden) return;
    if (dt > .024) slow++; else slow = Math.max(0, slow - 1);
    if (slow > 30 && dpr > .85) { dpr = Math.max(.85, dpr - .2); slow = 0; resize(); }
    const y = scrollY, f = station(y), s0 = Math.floor(f + 1e-6), t = clamp(f - s0);
    const inRow = f < -.5 || f > N - .5, ek = 1 - Math.exp(-dt * 3.5);
    mouse.sx += (mouse.x - mouse.sx) * ek; mouse.sy += (mouse.y - mouse.sy) * ek;
    const rate = reduce ? 1 : 1 - Math.exp(-dt * 7.5);
    B.forEach((b, k) => {
      const A = poseAt(k, s0), C = poseAt(k, Math.min(N, s0 + 1)), T = {};
      for (const key of ['x', 'base', 'h']) T[key] = lerp(A[key], C[key], sm(0, .7, t));
      T.z = t < .5 ? A.z : C.z;
      /* leave in the first half, arrive in the second, so two bottles never muddy each other */
      const out = 1 - sm(.0, .55, t), inn = sm(.42, 1, t);
      T.l = A.l && C.l ? lerp(A.l, C.l, t) : A.l * out + C.l * inn; T.a = A.a && C.a ? 1 : A.a * sm(0, .5, out) + C.a * sm(0, .5, inn);
      let yaw = 0;
      if (s0 === k - 1) yaw = -360 * (1 - t); else if (s0 >= k) yaw = s0 === k ? (k === N - 1 ? 360 : 200) * t : k === N - 1 ? 360 : 200;
      if (s0 === N || (s0 === N - 1 && k < N - 1)) yaw = -120 * (1 - t) * (s0 === N ? 0 : 1);
      const act = clamp(1 - Math.abs(f - k)), p = act > 0 ? local(k, y) : 0;
      if (k === 2) { const q = p * 4, i = Math.min(3, Math.floor(q)); yaw += act * 0 + 90 * (i + sm(.62, 1, q - i)) * (act > .2 ? 1 : 1) * (s0 >= 1 ? 1 : 0) ; if (s0 >= 3) yaw = 560; }
      else yaw += act * lerp(-15, 15, p);
      b.hov += ((inRow && hover === k ? 1 : 0) - b.hov) * (1 - Math.exp(-dt * 7));
      if (inRow) { const px = W * (mouse.sx * .5 + .5); yaw += clamp((px - T.x) / W * 46, -24, 24) * (reduce ? 0 : 1); T.h *= 1 + b.hov * .045; T.l *= hover >= 0 ? lerp(.55, 1.16, b.hov) : 1; }
      else yaw += act * mouse.sx * 9 * (reduce ? 0 : 1);
      if (tall && !inRow) T.l *= 1 - .86 * sm(.02, .30, (y - geo[k + 1].top) / H) * (k === 2 ? 0 : 1);
      T.yaw = yaw;
      if (!b.cur) b.cur = { ...T, l: 0 };
      const c = b.cur;
      if (c.a < .01 && T.a > .01 && T.l < .3) { c.x = T.x; c.base = T.base; c.h = T.h; c.yaw = T.yaw; }
      for (const key of ['x', 'base', 'h', 'yaw', 'l', 'a']) c[key] += (T[key] - c[key]) * rate;
      /* opening: the row lights one bottle at a time */
      const ig = reduce ? 1 : sm(0, 1100, now - litAt - 150 * k);
      const L = c.l * ig; b.m.visible = c.a > .004 && L > .003; b.u.uLight.value = L; b.u.uShow.value = c.a * sm(0, .35, ig);
      if (b.m.visible) {
        const w = c.h * .75; b.m.scale.set(w, c.h, 1); b.m.position.set(Math.round(c.x * dpr) / dpr, H - c.base + c.h * (.5 - .13), 0); b.m.renderOrder = T.z;
        const d = mod(c.yaw, 360); let i = deg.length - 1; while (i > 0 && deg[i] > d) i--;
        let a = i, e = (i + 1) % deg.length; const d1 = e === 0 ? 360 : deg[e]; let mx = (d - deg[i]) / (d1 - deg[i]);
        while (!tex[a]) a = mod(a - 1, deg.length); while (!tex[e]) e = mod(e + 1, deg.length);
        if (!tex[i] || !tex[(i + 1) % deg.length]) mx = sm(.3, .7, mx);
        const fc = (q) => Math.cos(deg[q] * Math.PI / 180) - .05;
        b.u.tA.value = tex[a]; b.u.tB.value = tex[e]; b.u.hA.value = quads[a]; b.u.hB.value = quads[e]; b.u.fA.value = fc(a); b.u.fB.value = fc(e); b.u.uMix.value = mx; b.u.uYaw.value = d * Math.PI / 180;
      }
    });
    /* air: smoke behind whatever is lit, tinted by it */
    const ai = clamp(Math.round(f), 0, N - 1), au = air.material.uniforms, ab = B[ai], ig = sm(300, 3600, now - litAt);
    const tc = inRow ? new THREE.Color(.95, .72, .45) : ab.col; cur.glow.lerp(tc, 1 - Math.exp(-dt * 4));
    au.uTint.value.set(cur.glow.r, cur.glow.g, cur.glow.b); au.uGlow.value.copy(au.uTint.value);
    const veil = tall && !inRow ? .45 : 1;
    if (inRow) { cur.ax = W * (tall ? .3 : .24); cur.bx = W * (tall ? .74 : .77); cur.h = H * .95; cur.a = .62; cur.g = .05; } else { cur.ax = ab.cur.x; cur.bx = ab.cur.x + H * .12; cur.h = H * (tall ? .62 : 1.08); cur.a = .8 * veil; cur.g = .085 * veil; }
    ['ax', 'bx', 'h', 'a', 'g'].forEach((q) => { const z = '_' + q; if (cur[z] == null) cur[z] = cur[q]; cur[z] += (cur[q] - cur[z]) * (1 - Math.exp(-dt * 3)); });
    const yb = tall && !inRow ? H * .5 : H * .06;
    au.pA.value.set(cur._ax, yb, cur._h, cur._a * ig); au.pB.value.set(cur._bx, yb, cur._h * .86, cur._a * .6 * ig); au.uGlowA.value = cur._g * ig; au.uT.value = frames % 97;
    /* the DOM that follows the bottles */
    if (inRow) B.forEach((b, k) => { const c = b.cur, w = c.h * .40; pick[k].style.transform = `translate(${(c.x - w / 2).toFixed(1)}px,${(c.base - c.h * .83).toFixed(1)}px)`; pick[k].style.width = w + 'px'; pick[k].style.height = c.h * .84 + 'px'; pick[k].style.zIndex = k % 2 ? 1 : 2; });
    root.classList.toggle('vt-row', inRow); root.classList.toggle('vt-still', f < -.93 || f > N - .07);
    const nv = inRow ? -1 : ai; if (nv !== lastNav) { lastNav = nv; nav.forEach((a, i) => { a.classList.toggle('on', i === nv); if (i === nv) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }
    const st = Math.min(3, Math.floor(local(2, y) * 4)); if (st !== lastStep) { lastStep = st; steps.forEach((li, i) => { li.classList.toggle('on', i === st); li.classList.toggle('was', i < st); }); }
    if (frames % 40 === 0) play();
    renderer.render(scene, cam);
  };
  raf = requestAnimationFrame(loop);
  if (location.hash) { const i = SECTIONS.findIndex((s) => '#' + s.id === location.hash); if (i >= 0) setTimeout(() => { measure(); scrollTo(0, geo[i + 1].top); }, 60); }

  if (/debug/.test(qs)) window.__vt = { goTo, B, get geo() { return geo; }, get loaded() { return tex.filter(Boolean).length; }, f: () => station(scrollY) };
  return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); base(); tex.forEach((t) => t && t.dispose()); v.remove(); renderer.dispose(); html.classList.remove('vt-on'); };
}
