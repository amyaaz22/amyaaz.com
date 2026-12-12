import * as THREE from 'three';
import { VERT, SIM_FRAG, OIL_FRAG, SMOKE_FRAG, MIST_FRAG, MIST_VERT, MIST_PFRAG, SMP_VERT, SMP_FRAG, TRANS_FRAG, BRIGHT_FRAG, BLUR_FRAG, FINAL_FRAG } from './shaders';

/* A wordless film about attar, bakhoor and perfume. Five scenes in an endless loop,
   joined by an edge that burns through like paper. */
const NAMES = ['Oil', 'Smoke', 'Mist'];
const DWELL = [12, 16, 13];
const TR_DUR = 2.8;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeIO = (t) => { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function start() {
  const root = document.getElementById('sc');
  const canvas = document.getElementById('sc-gl');
  if (!root || !canvas) return null;
  const html = document.documentElement;
  const qs = location.search;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer = null;
  if (!/[?&]flat/.test(qs)) { try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' }); } catch (e) { renderer = null; } }
  if (!renderer) { html.classList.add('sc-flat'); return null; }
  html.classList.add('sc-on');
  renderer.autoClear = true; renderer.setClearColor(0x000000, 1);

  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const U = {
    uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uST: { value: 0 }, uMouse: { value: new THREE.Vector2(.5, .5) },
    uMVel: { value: new THREE.Vector2() }, uPress: { value: 0 },
  };
  const shared = () => ({ uRes: U.uRes, uTime: U.uTime, uST: U.uST, uMouse: U.uMouse, uMVel: U.uMVel, uPress: U.uPress });
  const mat = (frag, extra, opts) => new THREE.ShaderMaterial(Object.assign({ vertexShader: VERT, fragmentShader: frag, uniforms: Object.assign(shared(), extra || {}), depthTest: false, depthWrite: false }, opts || {}));
  const quad = (m) => { const mesh = new THREE.Mesh(quadGeo, m); mesh.frustumCulled = false; return mesh; };
  const mkScene = (m) => { const s = new THREE.Scene(); s.add(quad(m)); return s; };

  /* ---------------------------------------------------------- render targets */
  let dpr = Math.min(devicePixelRatio || 1, 2), scale = reduce ? .8 : .9;
  let W = 1, H = 1, rtA, rtB, rtC, bl1, bl2;
  const rtOpts = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
  const mk = (w, h) => new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), rtOpts);
  function alloc() {
    [rtA, rtB, rtC, bl1, bl2].forEach((r) => r && r.dispose());
    const w = Math.round(W * scale), h = Math.round(H * scale);
    rtA = mk(w, h); rtB = mk(w, h); rtC = mk(w, h); bl1 = mk(w / 4, h / 4); bl2 = mk(w / 4, h / 4);
  }
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false);
    W = Math.floor(innerWidth * dpr); H = Math.floor(innerHeight * dpr); alloc(); simInit();
  }

  /* ---------------------------------------------------------- scene A: oil with a ripple sim */
  let simA, simB, simW = 2, simH = 2;
  const dropU = [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()];
  const simMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: SIM_FRAG, depthTest: false, depthWrite: false, uniforms: { tPrev: { value: null }, uTexel: { value: new THREE.Vector2() }, uDrop: { value: dropU }, uC: { value: .26 }, uDamp: { value: .9965 }, uAsp: { value: 1 } } });
  const simScene = new THREE.Scene(); simScene.add(quad(simMat));
  const simOpts = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping };
  const oilUniforms = { tSim: { value: null }, uTexel: { value: new THREE.Vector2() }, uK: { value: 10 } };
  function simInit() {
    [simA, simB].forEach((r) => r && r.dispose());
    const asp = W / H; simH = 360; simW = clamp(Math.round(simH * asp), 200, 760);
    simA = new THREE.WebGLRenderTarget(simW, simH, simOpts); simB = new THREE.WebGLRenderTarget(simW, simH, simOpts);
    simMat.uniforms.uTexel.value.set(1 / simW, 1 / simH); oilUniforms.uTexel.value.set(1 / simW, 1 / simH); simMat.uniforms.uAsp.value = asp;
  }
  let dropQ = [];
  const addDrop = (x, y, r, a) => dropQ.push([x, y, r, a]);
  function simStep(n) {
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) { const d = i === 0 && dropQ.length ? dropQ.shift() : null; dropU[k].set(d ? d[0] : 0, d ? d[1] : 0, d ? d[2] : .01, d ? d[3] : 0); }
      simMat.uniforms.tPrev.value = simA.texture; renderer.setRenderTarget(simB); renderer.render(simScene, ortho);
      const t = simA; simA = simB; simB = t;
    }
    oilUniforms.tSim.value = simA.texture;
  }

  /* ---------------------------------------------------------- glyph that the smoke gathers into */
  const gc = document.createElement('canvas'); gc.width = gc.height = 512; const gx = gc.getContext('2d');
  const glyphTex = new THREE.CanvasTexture(gc); glyphTex.minFilter = glyphTex.magFilter = THREE.LinearFilter; glyphTex.generateMipmaps = false;
  function drawGlyph() {
    gx.clearRect(0, 0, 512, 512); gx.fillStyle = '#000'; gx.fillRect(0, 0, 512, 512);
    gx.filter = 'blur(9px)'; gx.fillStyle = '#fff'; gx.textAlign = 'center'; gx.textBaseline = 'alphabetic';
    gx.font = '600 470px "Newsreader Variable","Newsreader",Georgia,serif'; gx.fillText('A', 256, 420);
    gx.filter = 'none'; glyphTex.needsUpdate = true;
  }
  drawGlyph();
  const smokeUniforms = { tGlyph: { value: glyphTex }, uGlyphAmt: { value: 0 } };
  const burst = { value: new THREE.Vector2(-50, -50) };

  /* ---------------------------------------------------------- particles */
  function points(n, vert, frag, extra, attr2) {
    const g = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3); const seed = new Float32Array(n * 4); const seed2 = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { seed[i * 4] = Math.random(); seed[i * 4 + 1] = Math.random(); seed[i * 4 + 2] = Math.random(); seed[i * 4 + 3] = Math.random(); seed2[i * 2] = Math.random(); seed2[i * 2 + 1] = Math.random(); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4)); if (attr2) g.setAttribute('aSeed2', new THREE.BufferAttribute(seed2, 2));
    const m = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: Object.assign(shared(), extra || {}), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending });
    const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
  }

  /* ---------------------------------------------------------- the five scenes */
  const scenes = [];
  (function build() {
    scenes[0] = { scene: mkScene(mat(OIL_FRAG, oilUniforms)), enter() { addDrop(.5, .55, .035, .32); this.dropT = 1.5; }, tick(st, dt) { this.dropT -= dt; if (this.dropT < 0) { this.dropT = 1.8 + Math.random() * 2.4; addDrop(.2 + Math.random() * .6, .25 + Math.random() * .5, .022 + Math.random() * .035, .18 + Math.random() * .22); } simStep(2); }, dropT: 1 };
    const smk = mkScene(mat(SMOKE_FRAG, smokeUniforms)); smk.add(points(2600, SMP_VERT, SMP_FRAG, {}, true));
    scenes[1] = { scene: smk, enter() { }, tick(st) { smokeUniforms.uGlyphAmt.value = smooth(4.2, 7.6, st) * (1 - smooth(9.6, 13.5, st)); } };
    const mist = mkScene(mat(MIST_FRAG, { uBurst: burst })); mist.add(points(16000, MIST_VERT, MIST_PFRAG, { uBurst: burst }, true));
    scenes[2] = { scene: mist, slot: 0, doBurst() { const now = U.uTime.value; if (this.slot === 0) burst.value.x = now; else burst.value.y = now; this.slot ^= 1; }, enter() { this.next = .7; }, tick(st, dt) { this.next -= dt; if (this.next < 0) { this.doBurst(); this.next = 4.4; } }, next: .7 };
  })();

  /* ---------------------------------------------------------- post passes */
  const transMat = mat(TRANS_FRAG, { tA: { value: null }, tB: { value: null }, uMix: { value: 0 } }); const transScene = mkScene(transMat);
  const brightMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: BRIGHT_FRAG, uniforms: { tSrc: { value: null } }, depthTest: false, depthWrite: false }); const brightScene = mkScene(brightMat);
  const blurMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: BLUR_FRAG, uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false }); const blurScene = mkScene(blurMat);
  const finalMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FINAL_FRAG, uniforms: { tScene: { value: null }, tBloom: { value: null }, uRes: { value: new THREE.Vector2() }, uTime: U.uTime, uFade: { value: 0 }, uBloom: { value: .55 } }, depthTest: false, depthWrite: false }); const finalScene = mkScene(finalMat);
  const pass = (sc, target) => { renderer.setRenderTarget(target); renderer.render(sc, ortho); };

  /* ---------------------------------------------------------- state and input */
  let now = 0, cur = 0, nxt = -1, tr = 0, sceneT0 = 0, idle = 0, fade = 0, lastInput = -99, frozen = null;
  const dots = []; const dotsEl = document.getElementById('sc-dots');
  NAMES.forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', n); b.addEventListener('click', () => go(i)); dotsEl && dotsEl.appendChild(b); dots.push(b); });
  const setDots = () => dots.forEach((d, i) => d.classList.toggle('on', i === (nxt >= 0 ? nxt : cur)));
  function go(i) { if (nxt >= 0 || i === cur) return; i = (i + NAMES.length) % NAMES.length; nxt = i; tr = 0; scenes[i].t0 = now; scenes[i].enter(); setDots(); }
  scenes.forEach((s) => { s.t0 = 0; }); scenes[0].enter(); setDots();

  const mouse = { x: -3, y: -3, px: -3, py: -3, vx: 0, vy: 0, down: false };
  canvas.addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth; mouse.y = 1 - e.clientY / innerHeight; lastInput = now; const sc = nxt >= 0 ? nxt : cur; if (sc === 0) { const sp = Math.hypot(mouse.x - mouse.px, mouse.y - mouse.py); if (sp > .004 && Math.random() < .5) addDrop(mouse.x, mouse.y, .012 + Math.min(sp, .05) * .4, .12 + Math.min(sp, .05) * 4); } });
  canvas.addEventListener('pointerdown', (e) => { mouse.down = true; lastInput = now; mouse.x = e.clientX / innerWidth; mouse.y = 1 - e.clientY / innerHeight; const sc = nxt >= 0 ? nxt : cur; if (sc === 0) addDrop(mouse.x, mouse.y, .03, .8); if (sc === 2) scenes[2].doBurst(); try { canvas.setPointerCapture(e.pointerId); } catch (x) { } });
  const up = () => { mouse.down = false; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  let wheelAcc = 0, wheelT = 0;
  window.addEventListener('wheel', (e) => { if (html.classList.contains('sc-open')) return; lastInput = now; wheelAcc += e.deltaY; if (Math.abs(wheelAcc) > 70) { go(cur + (wheelAcc > 0 ? 1 : -1)); wheelAcc = 0; } clearTimeout(wheelT); wheelT = setTimeout(() => { wheelAcc = 0; }, 160); }, { passive: true });
  window.addEventListener('keydown', (e) => { const k = e.key; if (html.classList.contains('sc-open')) return; if (['ArrowDown', 'ArrowRight', 'PageDown', ' '].includes(k)) { go(cur + 1); e.preventDefault(); } else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(k)) { go(cur - 1); e.preventDefault(); } lastInput = now; });
  let ty = null; window.addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
  window.addEventListener('touchend', (e) => { if (html.classList.contains('sc-open')) return; if (ty == null) return; const dy = ty - e.changedTouches[0].clientY; if (Math.abs(dy) > 70) { go(cur + (dy > 0 ? 1 : -1)); lastInput = now; } ty = null; }, { passive: true });

  /* ---------------------------------------------------------- loop */
  let last = performance.now(), raf = 0, ema = 16, acc = 0, qT = 0;
  let speed = reduce ? .35 : 1, autoOn = true;
  function renderScene(i, target) {
    const sc = scenes[i]; U.uRes.value.set(target.width, target.height); U.uST.value = now - sc.t0;
    renderer.setRenderTarget(target); renderer.render(sc.scene, ortho);
  }
  function frame(tm) {
    raf = requestAnimationFrame(frame);
    let dt = clamp((tm - last) / 1000, 0, .05); last = tm; ema += (dt * 1000 - ema) * .05;
    now = frozen != null ? frozen : now + dt * speed; U.uTime.value = now;
    mouse.vx += ((mouse.x - mouse.px) / Math.max(dt, .001) - mouse.vx) * .2; mouse.vy += ((mouse.y - mouse.py) / Math.max(dt, .001) - mouse.vy) * .2; mouse.px = mouse.x; mouse.py = mouse.y;
    const asp = W / H;
    U.uMouse.value.set(mouse.x, mouse.y); U.uMVel.value.set(clamp(mouse.vx * asp, -3, 3), clamp(mouse.vy, -3, 3)); U.uPress.value += ((mouse.down ? 1 : 0) - U.uPress.value) * Math.min(1, dt * 6);
    fade = Math.min(1, fade + dt * .6); finalMat.uniforms.uFade.value = easeIO(fade);
    // advance
    if (nxt >= 0) { tr += dt / TR_DUR; if (tr >= 1) { cur = nxt; nxt = -1; tr = 0; setDots(); } }
    else if (autoOn && !reduce && now - scenes[cur].t0 > DWELL[cur] && now - lastInput > 4) go(cur + 1);
    // tick and render
    scenes[cur].tick(now - scenes[cur].t0, dt);
    let srcTex;
    renderScene(cur, rtA);
    if (nxt >= 0) {
      scenes[nxt].tick(now - scenes[nxt].t0, dt); renderScene(nxt, rtB);
      transMat.uniforms.tA.value = rtA.texture; transMat.uniforms.tB.value = rtB.texture; transMat.uniforms.uMix.value = easeIO(tr);
      U.uRes.value.set(rtC.width, rtC.height); pass(transScene, rtC); srcTex = rtC.texture;
    } else srcTex = rtA.texture;
    brightMat.uniforms.tSrc.value = srcTex; pass(brightScene, bl1);
    blurMat.uniforms.tSrc.value = bl1.texture; blurMat.uniforms.uDir.value.set(1 / bl1.width, 0); pass(blurScene, bl2);
    blurMat.uniforms.tSrc.value = bl2.texture; blurMat.uniforms.uDir.value.set(0, 1 / bl1.height); pass(blurScene, bl1);
    blurMat.uniforms.tSrc.value = bl1.texture; blurMat.uniforms.uDir.value.set(1.5 / bl1.width, 0); pass(blurScene, bl2);
    blurMat.uniforms.tSrc.value = bl2.texture; blurMat.uniforms.uDir.value.set(0, 1.5 / bl1.height); pass(blurScene, bl1);
    finalMat.uniforms.tScene.value = srcTex; finalMat.uniforms.tBloom.value = bl1.texture; finalMat.uniforms.uRes.value.set(W, H);
    pass(finalScene, null);
    // keep it smooth: nudge the internal resolution to the device
    qT += dt; if (qT > 1.6) { qT = 0; let ns = scale; if (ema > 24 && scale > .5) ns = scale - .08; else if (ema < 14.5 && scale < 1) ns = Math.min(1, scale + .05); if (Math.abs(ns - scale) > .001 && !/[?&]scale=/.test(qs)) { scale = ns; alloc(); } }
  }
  const qm = /[?&]scale=([\d.]+)/.exec(qs); if (qm) scale = +qm[1];

  /* ---- sections: open as a lens from the chip, keep the film running behind */
  const scRoot = document.getElementById('sc');
  const panels = {}; scRoot.querySelectorAll('.pb-p').forEach((p) => { panels[p.getAttribute('data-sec')] = p; const x = p.querySelector('.pb-x'); if (x) x.textContent = 'Back'; });
  const chips = [...scRoot.querySelectorAll('.sc-chips button')];
  const iris = document.createElement('div'); iris.className = 'pb-iris'; iris.setAttribute('aria-hidden', 'true'); scRoot.querySelector('.pb-panels').appendChild(iris);
  let curSec = null, closing = false;
  /* headings assemble from sprayed particles */
  const SECSCENE = { about: 0, services: 1, process: 2, reach: 0, writing: 1, questions: 2, contact: 0 };
  const ptC = document.createElement('canvas'); ptC.className = 'sc-pt'; ptC.setAttribute('aria-hidden', 'true'); scRoot.appendChild(ptC);
  const pg = ptC.getContext('2d'); let pts = [], ptMode = 0, ptT0 = 0, ptRaf = 0;
  const sizePt = () => { const d = Math.min(devicePixelRatio || 1, 2); ptC.width = innerWidth * d; ptC.height = innerHeight * d; pg.setTransform(d, 0, 0, d, 0, 0); };
  const buildPts = (h, ox, oy) => {
    sizePt(); const r = h.getBoundingClientRect(), cs = getComputedStyle(h), fs = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight) || fs * 1.05;
    const off = document.createElement('canvas'); off.width = Math.ceil(r.width) + 4; off.height = Math.ceil(r.height + fs); const o = off.getContext('2d');
    o.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`; o.fillStyle = '#fff';
    let line = '', y = fs * .95; h.textContent.split(/\s+/).forEach((w) => { const t = line ? line + ' ' + w : w; if (line && o.measureText(t).width > r.width) { o.fillText(line, 0, y); y += lh; line = w; } else line = t; }); o.fillText(line, 0, y);
    const d = o.getImageData(0, 0, off.width, off.height).data, step = fs > 40 ? 3 : 2; pts = [];
    for (let yy = 0; yy < off.height; yy += step) for (let xx = 0; xx < off.width; xx += step) if (d[(yy * off.width + xx) * 4 + 3] > 140) pts.push({ tx: r.left + xx, ty: r.top + yy });
    while (pts.length > 4200) pts.splice((Math.random() * pts.length) | 0, 1);
    pts.forEach((p) => { p.sx = ox + (Math.random() - .5) * 26; p.sy = oy + (Math.random() - .5) * 26; p.d = Math.random() * .7 + Math.hypot(p.tx - ox, p.ty - oy) / 2600; p.k = Math.random() * 6.28; p.z = 1.3 + Math.random() * 1.5; p.dx = (Math.random() - .3) * 90; p.dy = -(30 + Math.random() * 150); });
  };
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const ptLoop = () => {
    const t = (performance.now() - ptT0) / 1000; pg.clearRect(0, 0, innerWidth, innerHeight); pg.globalCompositeOperation = 'lighter';
    if (ptMode === 1) {
      const fade = 1 - sm(1.9, 2.7, t);
      for (const p of pts) {
        const u = Math.min(1, Math.max(0, (t - p.d) / 1.25)), e = 1 - Math.pow(1 - u, 3), arc = Math.sin(u * Math.PI);
        const x = p.sx + (p.tx - p.sx) * e + Math.sin(t * 3 + p.k) * (1 - e) * 26 + (u >= 1 ? Math.sin(t * 5 + p.k) * .5 : 0), y = p.sy + (p.ty - p.sy) * e - arc * 70 + Math.cos(t * 2.6 + p.k) * (1 - e) * 18;
        pg.fillStyle = `rgba(255,${190 + (p.k * 8 | 0)},130,${(u < 1 ? .25 + .75 * u : 1) * fade})`; pg.fillRect(x, y, p.z, p.z);
      }
      if (t > 2.8) ptMode = 0;
    } else if (ptMode === 2) {
      const u = Math.min(1, t / .95);
      for (const p of pts) { const k = u * (.4 + p.z * .35); pg.fillStyle = `rgba(255,205,140,${(1 - u) * .9})`; pg.fillRect(p.tx + p.dx * k + Math.sin(t * 4 + p.k) * 6 * u, p.ty + p.dy * k, p.z, p.z); }
      if (u >= 1) ptMode = 0;
    }
    if (ptMode) ptRaf = requestAnimationFrame(ptLoop); else pg.clearRect(0, 0, innerWidth, innerHeight);
  };
  const startPts = (mode) => { ptMode = mode; ptT0 = performance.now(); cancelAnimationFrame(ptRaf); ptRaf = requestAnimationFrame(ptLoop); };
  const openSec = (id, ox, oy) => {
    const p = panels[id]; if (!p || closing) return;
    if (curSec && curSec !== id) panels[curSec].classList.remove('open', 'on');
    curSec = id;
    [p, iris].forEach((el) => { el.style.setProperty('--ix', ox + 'px'); el.style.setProperty('--iy', oy + 'px'); });
    p.classList.add('on'); p.scrollTop = 0; void p.offsetWidth; p.classList.add('open'); iris.classList.remove('go'); void iris.offsetWidth; iris.classList.add('go');
    chips.forEach((c) => c.classList.toggle('on', c.getAttribute('data-open') === id));
    html.classList.add('sc-open'); lastInput = now + 1e6;
    const sc = SECSCENE[id]; if (sc != null && sc !== (nxt >= 0 ? nxt : cur)) go(sc);
    const hh = p.querySelector('.hh'); if (hh) { buildPts(hh, ox, oy); startPts(1); }
  };
  const closeSec = () => {
    if (!curSec || closing) return; closing = true; const p = panels[curSec];
    p.classList.remove('open'); iris.classList.remove('go'); if (pts.length) startPts(2);
    setTimeout(() => { p.classList.remove('on'); curSec = null; closing = false; chips.forEach((c) => c.classList.remove('on')); html.classList.remove('sc-open'); lastInput = now; }, 860);
  };
  chips.forEach((c) => c.addEventListener('click', () => { const r = c.getBoundingClientRect(); openSec(c.getAttribute('data-open'), r.left + r.width / 2, r.top + r.height / 2); }));
  scRoot.querySelectorAll('.pb-x').forEach((x) => x.addEventListener('click', closeSec));
  window.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') closeSec(); });
  const HUBS = [['Dubai', 'Asia/Dubai'], ['Riyadh', 'Asia/Riyadh'], ['Cairo', 'Africa/Cairo'], ['Nairobi', 'Africa/Nairobi'], ['Johannesburg', 'Africa/Johannesburg'], ['Lagos', 'Africa/Lagos'], ['Casablanca', 'Africa/Casablanca']];
  const PL = 'Indian/Mauritius';
  const hm = (tz) => { try { return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz }).format(new Date()); } catch (er) { return ''; } };
  const offMin = (tz) => { try { const d = new Date(), q = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(d).forEach((x) => { q[x.type] = +x.value; }); return Math.round((Date.UTC(q.year, q.month - 1, q.day, q.hour, q.minute, q.second) - Math.floor(d.getTime() / 1000) * 1000) / 60000); } catch (er) { return 0; } };
  const clockHost = document.getElementById('rc-clock');
  const tickClock = () => clockHost && clockHost.querySelectorAll('li[data-tz]').forEach((li) => { const t = li.querySelector('.t'); if (t) t.textContent = hm(li.getAttribute('data-tz')); });
  if (clockHost) { const base = offMin(PL); let s = `<li data-tz="${PL}"><span class="c">Port Louis</span><span class="d">UTC+4</span><span class="t"></span></li>`; HUBS.forEach((h) => { const d = Math.round((offMin(h[1]) - base) / 6) / 10, lab = d === 0 ? 'Same time' : (d > 0 ? '+' : '') + String(d).replace(/\.0$/, '') + ' h'; s += `<li data-tz="${h[1]}"><span class="c">${h[0]}</span><span class="d">${lab}</span><span class="t"></span></li>`; }); clockHost.innerHTML = s; tickClock(); }
  const clockT = setInterval(tickClock, 15000);
  resize(); window.addEventListener('resize', resize);
  document.fonts && document.fonts.load && document.fonts.load('600 80px "Newsreader Variable"').then(drawGlyph).catch(() => { });
  raf = requestAnimationFrame(frame);
  html.classList.add('sc-ready');
  window.__sc = { go, freeze(t) { frozen = t; }, speed(v) { speed = v; }, auto(v) { autoOn = v; }, unfreeze() { frozen = null; }, state() { return { cur, nxt, tr, now, scale, ema }; }, jump(i, t) { cur = i; nxt = -1; scenes[i].t0 = now - (t || 0); setDots(); } };
  return () => { cancelAnimationFrame(raf); clearInterval(clockT); window.removeEventListener('resize', resize); };
}
