import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* A pinball table that is the portfolio. Own 2D physics, three.js rendering.
   Playfield units: x 0..600, y 0..1000 (y points to the player). Camera sits at the plunger end, slanted.
   The ball falls into a saucer, and a lens opens from it onto the section. */
const W = 600, H = 1000, S = 0.01, BR = 11, PXS = 548, LANE_X = 574;
const VERM = 0xea5a30;
const SERIF = '"Newsreader Variable", "Newsreader", Georgia, serif';
const MONO = '"Spline Sans Mono Variable", "Spline Sans Mono", ui-monospace, monospace';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeIn = (t) => Math.pow(clamp(t, 0, 1), 2);
const easeIO = (t) => { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

const ORDER = ['about', 'services', 'process', 'reach', 'writing', 'questions', 'contact'];
const LABEL = { about: 'About', services: 'Services', process: 'Process', reach: 'Reach', writing: 'Writing', questions: 'Questions', contact: 'Contact' };
const SAUC = [
  { sec: 'about', x: 100, y: 235 },
  { sec: 'services', x: 274, y: 320 },
  { sec: 'process', x: 448, y: 235 },
  { sec: 'reach', x: 274, y: 640 },
  { sec: 'writing', x: 58, y: 555 },
  { sec: 'questions', x: 274, y: 120 },
  { sec: 'contact', x: 490, y: 555 },
];
const POPS = [{ x: 180, y: 430, r: 26 }, { x: 368, y: 430, r: 26 }, { x: 274, y: 500, r: 26 }];
const SLINGS = [{ ax: 40, ay: 690, bx: 110, by: 800 }, { ax: PXS - 40, ay: 690, bx: PXS - 110, by: 800 }];
const HUBS = [['Dubai', 'Asia/Dubai'], ['Riyadh', 'Asia/Riyadh'], ['Cairo', 'Africa/Cairo'], ['Nairobi', 'Africa/Nairobi'], ['Johannesburg', 'Africa/Johannesburg'], ['Lagos', 'Africa/Lagos'], ['Casablanca', 'Africa/Casablanca']];
const PL = 'Indian/Mauritius';

export function start() {
  const root = document.getElementById('pb');
  if (!root) return null;
  const html = document.documentElement;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [].slice.call((r || document).querySelectorAll(s));
  const qs = location.search;

  /* ---------------------------------------------------------- clocks (also in flat mode) */
  const hm = (tz) => { try { return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz }).format(new Date()); } catch (e) { return ''; } };
  const offMin = (tz) => {
    try {
      const d = new Date(), p = {};
      new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(d).forEach((x) => { p[x.type] = +x.value; });
      return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(d.getTime() / 1000) * 1000) / 60000);
    } catch (e) { return 0; }
  };
  const tick = () => $$('#rc-clock li[data-tz]').forEach((li) => { const t = $('.t', li); if (t) t.textContent = hm(li.getAttribute('data-tz')); });
  (function clocks() {
    const host = document.getElementById('rc-clock'); if (!host) return;
    const base = offMin(PL);
    let s = `<li data-tz="${PL}"><span class="c">Port Louis</span><span class="d">UTC+4</span><span class="t"></span></li>`;
    HUBS.forEach((h) => {
      const d = Math.round((offMin(h[1]) - base) / 6) / 10, lab = d === 0 ? 'Same time' : (d > 0 ? '+' : '') + String(d).replace(/\.0$/, '') + ' h';
      s += `<li data-tz="${h[1]}"><span class="c">${h[0]}</span><span class="d">${lab}</span><span class="t"></span></li>`;
    });
    host.innerHTML = s; tick();
  })();
  const clockT = setInterval(tick, 15000);

  /* ---------------------------------------------------------- renderer or flat fallback */
  const canvas = document.getElementById('pb-gl');
  let renderer = null;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && !/[?&]flat/.test(qs)) {
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }
  }
  if (!renderer) { html.classList.add('pb-flat'); return () => clearInterval(clockT); }
  html.classList.add('pb-on');
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x061317);
  scene.fog = new THREE.Fog(0x061317, 18, 44);
  const FOV = 38;
  const cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5;
  scene.add(new THREE.HemisphereLight(0x9ec4cc, 0x10262b, 0.55));
  const key = new THREE.DirectionalLight(0xfff1dc, 1.0); key.position.set(-3, 9, 9); scene.add(key);
  const rim = new THREE.PointLight(VERM, 7, 16); rim.position.set(0, 3.2, -4.2); scene.add(rim);
  const bl = new THREE.PointLight(0xffb48a, 2.6, 3.2, 1.6); bl.position.set(0, 0.6, 0); scene.add(bl);

  const tbl = new THREE.Group(); scene.add(tbl);
  const X = (x) => (x - 300) * S, Z = (y) => (y - 500) * S;

  /* ---------------------------------------------------------- playfield texture */
  const TS = 1.6;
  const pf = document.createElement('canvas'); pf.width = W * TS; pf.height = H * TS;
  const px = pf.getContext('2d');
  const base = document.createElement('canvas'); base.width = pf.width; base.height = pf.height;
  const bx = base.getContext('2d');
  const pfTex = new THREE.CanvasTexture(pf); pfTex.colorSpace = THREE.SRGBColorSpace; pfTex.anisotropy = 8;
  let mapPaths = null, hubsPx = [], muPx = [0, 0];
  const MAPK = 1.08, MAPX = -18, MAPY = 330;
  const mx = (x) => (x - 40) * MAPK + MAPX, my = (y) => (y - 80) * MAPK + MAPY;
  const visited = {};

  function buildBase() {
    const c = bx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, base.width, base.height); c.save(); c.scale(TS, TS);
    const g = c.createRadialGradient(274, 430, 40, 274, 480, 660); g.addColorStop(0, '#16505a'); g.addColorStop(1, '#091d22');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(236,231,218,.05)'; c.lineWidth = 1;
    for (let x = 0; x <= W; x += 50) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    for (let y = 0; y <= H; y += 50) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    if (mapPaths) {
      c.save(); c.translate(MAPX, MAPY); c.scale(MAPK, MAPK); c.translate(-40, -80);
      c.fillStyle = 'rgba(236,231,218,.07)'; c.strokeStyle = 'rgba(236,231,218,.24)'; c.lineWidth = 0.6 / MAPK;
      mapPaths.forEach((p) => { c.fill(p); c.stroke(p); });
      c.restore();
    }
    // plunger lane
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(PXS, 235, W - PXS, 760);
    c.strokeStyle = 'rgba(234,90,48,.7)'; c.lineWidth = 2; c.setLineDash([10, 12]); c.beginPath(); c.moveTo(LANE_X, 930); c.lineTo(LANE_X, 260); c.stroke(); c.setLineDash([]);
    c.fillStyle = 'rgba(236,231,218,.55)'; c.font = `500 11px ${MONO}`; c.textAlign = 'center'; c.fillText('LAUNCH', LANE_X, 975);
    // guide ring
    c.strokeStyle = 'rgba(234,90,48,.5)'; c.lineWidth = 1.4;
    c.beginPath(); c.arc(300, 300, 284, Math.PI * 1.02, Math.PI * 1.98); c.stroke();
    // saucers
    SAUC.forEach((s, i) => {
      const done = visited[s.sec];
      c.fillStyle = done ? 'rgba(234,90,48,.2)' : 'rgba(236,231,218,.05)'; c.beginPath(); c.arc(s.x, s.y, 36, 0, 7); c.fill();
      c.strokeStyle = done ? 'rgba(234,90,48,.9)' : 'rgba(236,231,218,.3)'; c.lineWidth = 1.4; c.beginPath(); c.arc(s.x, s.y, 36, 0, 7); c.stroke();
      c.fillStyle = 'rgba(236,231,218,.8)'; c.font = `500 12px ${MONO}`; c.textAlign = 'center'; c.fillText(String(i + 1).padStart(2, '0'), s.x, s.y + 56);
    });
    // pop bumper rings
    POPS.forEach((p) => { c.strokeStyle = 'rgba(236,231,218,.22)'; c.lineWidth = 1.2; c.beginPath(); c.arc(p.x, p.y, p.r + 16, 0, 7); c.stroke(); });
    // arrows toward flippers
    c.fillStyle = 'rgba(234,90,48,.55)';
    for (const [ax, ay, dir] of [[200, 800, 1], [348, 800, -1]]) { c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + dir * 26, ay - 16); c.lineTo(ax + dir * 26, ay + 16); c.closePath(); c.fill(); }
    c.fillStyle = 'rgba(236,231,218,.38)'; c.font = `500 10px ${MONO}`; c.fillText('AMYAAZ AUMEER', 274, 985);
    c.restore();
  }
  function drawPF(rp) {
    px.setTransform(1, 0, 0, 1, 0, 0); px.drawImage(base, 0, 0);
    if (rp > 0 && hubsPx.length) {
      px.save(); px.scale(TS, TS);
      const n = hubsPx.length;
      hubsPx.forEach((h, i) => {
        const p = easeIO(clamp((rp - i / n * .75) / .3, 0, 1)); if (p <= 0) return;
        const cx = (muPx[0] + h.x) / 2, cy = Math.min(muPx[1], h.y) - Math.hypot(muPx[0] - h.x, muPx[1] - h.y) * .24;
        px.strokeStyle = '#ea5a30'; px.lineWidth = 2.2; px.shadowColor = '#ea5a30'; px.shadowBlur = 10; px.lineCap = 'round';
        px.beginPath(); px.moveTo(muPx[0], muPx[1]);
        for (let s = 1; s <= 28; s++) { const t = p * s / 28, u = 1 - t; px.lineTo(u * u * muPx[0] + 2 * u * t * cx + t * t * h.x, u * u * muPx[1] + 2 * u * t * cy + t * t * h.y); }
        px.stroke(); px.shadowBlur = 0;
        if (p > .95) { px.fillStyle = '#ea5a30'; px.beginPath(); px.arc(h.x, h.y, 3.4, 0, 7); px.fill(); px.fillStyle = 'rgba(236,231,218,.9)'; px.font = `500 10px ${MONO}`; px.textAlign = 'left'; px.fillText(h.n.toUpperCase(), h.x + 7, h.y - 6); }
      });
      px.fillStyle = '#ea5a30'; px.beginPath(); px.arc(muPx[0], muPx[1], 5, 0, 7); px.fill();
      px.restore();
    }
    pfTex.needsUpdate = true;
  }
  let reachP = 0, reachGo = false, reachStart = 0;
  buildBase(); drawPF(0);
  fetch('/assets/data/map-paths.json').then((r) => r.json()).then((d) => {
    mapPaths = d.c.filter((c) => c.m).map((c) => new Path2D(c.d));
    muPx = [mx(d.mu[0]), my(d.mu[1])];
    hubsPx = HUBS.map((h) => d.hubs.filter((x) => x.n === h[0])[0]).filter(Boolean).map((h) => ({ n: h.n, x: mx(h.p[0]), y: my(h.p[1]) }));
    buildBase(); drawPF(reachP);
  }).catch(() => { });

  /* ---------------------------------------------------------- table meshes */
  const brass = new THREE.MeshStandardMaterial({ color: 0xc8a463, metalness: 0.95, roughness: 0.28 });
  const cab = new THREE.MeshStandardMaterial({ color: 0x0b2227, metalness: 0.5, roughness: 0.45 });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(W * S, H * S), new THREE.MeshStandardMaterial({ map: pfTex, roughness: 0.4, metalness: 0.05 }));
  plane.rotation.x = -Math.PI / 2; tbl.add(plane);
  const body = new THREE.Mesh(new THREE.BoxGeometry(W * S + 0.7, 0.6, H * S + 0.7), cab); body.position.y = -0.31; tbl.add(body);
  for (const sx of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.5, H * S + 0.7), cab); rail.position.set(sx * (W * S / 2 + 0.17), 0.2, 0); tbl.add(rail); const cap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, H * S + 0.7), brass); cap.position.set(sx * (W * S / 2 + 0.17), 0.46, 0); tbl.add(cap); }
  const apron = new THREE.Mesh(new THREE.BoxGeometry(W * S + 1.04, 0.5, 0.34), cab); apron.position.set(0, 0.2, H * S / 2 + 0.17); tbl.add(apron);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ color: 0x0a1c21, roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.62; tbl.add(floor);

  const walls = [];
  function wall(ax, ay, bx, by, r = 4, e = 0.5, kick = 0, vis = true) { const w = { ax, ay, bx, by, r, e, kick, glow: 0 }; walls.push(w); return w; }
  (function geometry() {
    wall(0, 800, 0, 300);
    let p0 = 0, p1 = 300;
    for (let i = 1; i <= 28; i++) { const a = Math.PI - (i / 28) * Math.PI, x = 300 + Math.cos(a) * 300, y = 300 - Math.sin(a) * 300; wall(p0, p1, x, y, 4, 0.35); p0 = x; p1 = y; }
    wall(600, 300, 600, 992); wall(PXS, 235, PXS, 992); wall(PXS, 992, 600, 992);
    wall(0, 800, 149, 924, 4, 0.5); wall(PXS, 800, PXS - 149, 924, 4, 0.5);
  })();
  const slingW = SLINGS.map((s) => wall(s.ax, s.ay, s.bx, s.by, 6, 0.8, 430));
  walls.forEach((w) => {
    const dx = (w.bx - w.ax) * S, dz = (w.by - w.ay) * S, len = Math.hypot(dx, dz);
    const sl = slingW.indexOf(w) >= 0;
    w.mat = sl ? new THREE.MeshStandardMaterial({ color: 0xea5a30, metalness: 0.3, roughness: 0.4, emissive: 0x7a2208, emissiveIntensity: 0.35 }) : brass;
    const m = new THREE.Mesh(new THREE.BoxGeometry(len + w.r * 2 * S, sl ? 0.2 : 0.22, w.r * 2 * S), w.mat);
    m.position.set(X((w.ax + w.bx) / 2), sl ? 0.1 : 0.11, Z((w.ay + w.by) / 2)); m.rotation.y = -Math.atan2(dz, dx); tbl.add(m);
  });

  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,150,100,1)'); g.addColorStop(.4, 'rgba(234,90,48,.45)'); g.addColorStop(1, 'rgba(234,90,48,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const additive = (map, o = 0) => new THREE.SpriteMaterial({ map, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o });

  /* pop bumpers (they keep the ball busy, they do not open anything) */
  POPS.forEach((b) => {
    const g = new THREE.Group(); g.position.set(X(b.x), 0, Z(b.y));
    const mat = new THREE.MeshStandardMaterial({ color: 0x15343b, metalness: 0.55, roughness: 0.35, emissive: VERM, emissiveIntensity: 0.25 });
    const bodyM = new THREE.Mesh(new THREE.CylinderGeometry(b.r * S * 0.96, b.r * S, 0.3, 40), mat); bodyM.position.y = 0.15; g.add(bodyM);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(b.r * S * 0.62, b.r * S * 0.7, 0.1, 40), new THREE.MeshStandardMaterial({ color: 0xefe9dc, metalness: 0.2, roughness: 0.4, emissive: VERM, emissiveIntensity: 0.1 })); cap.position.y = 0.34; g.add(cap);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(b.r * S * 0.98, 0.03, 10, 48), brass); ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; g.add(ring);
    const sp = new THREE.Sprite(additive(glowTex)); sp.scale.setScalar(b.r * S * 5.2); sp.position.y = 0.5; g.add(sp);
    tbl.add(g); b.mat = mat; b.capMat = cap.material; b.glow = 0; b.sp = sp; b.cd = 0; b.sc = 1; b.g = g;
  });

  /* saucers: a hole, a beam, and a standee that names the section */
  function standeeTex(i, name) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 180; const x = c.getContext('2d');
    const draw = () => { x.clearRect(0, 0, 512, 180); x.fillStyle = '#0f2b32'; x.fillRect(0, 0, 512, 180); x.strokeStyle = 'rgba(234,90,48,.9)'; x.lineWidth = 4; x.strokeRect(6, 6, 500, 168); x.fillStyle = '#ea5a30'; x.font = `500 26px ${MONO}`; x.textAlign = 'left'; x.fillText(String(i + 1).padStart(2, '0'), 30, 56); x.fillStyle = '#efe9dc'; x.font = `300 82px ${SERIF}`; x.fillText(name, 28, 142); };
    draw(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.draw = () => { draw(); t.needsUpdate = true; }; return t;
  }
  const standTex = [];
  SAUC.forEach((s, i) => {
    const g = new THREE.Group(); g.position.set(X(s.x), 0, Z(s.y));
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.2, 40), new THREE.MeshBasicMaterial({ color: 0x020708 })); hole.rotation.x = -Math.PI / 2; hole.position.y = 0.012; g.add(hole);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.03, 10, 48), brass); ring.rotation.x = Math.PI / 2; ring.position.y = 0.03; g.add(ring);
    const inner = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.19, 40), new THREE.MeshBasicMaterial({ color: VERM, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); inner.rotation.x = -Math.PI / 2; inner.position.y = 0.02; g.add(inner);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.22, 1.5, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xff8a5c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 0.75; g.add(beam);
    const tex = standeeTex(i, LABEL[s.sec]); standTex.push(tex);
    const st = new THREE.Group(); st.position.set(0, 0, -0.36); st.scale.setScalar(0.82);
    const card = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.386), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); card.position.y = 0.52; card.rotation.x = -0.18; st.add(card);
    for (const lx of [-0.45, 0.45]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.34, 0.03), brass); leg.position.set(lx, 0.17, 0.0); st.add(leg); }
    g.add(st);
    tbl.add(g); Object.assign(s, { g, inner, beam, st, card, glow: 0, cd: 0, i });
  });

  function mkFlipper(px0, py0, sgn) {
    const L = 108;
    const geo = new THREE.CapsuleGeometry(0.11, (L - 22) * S, 6, 16); geo.rotateZ(Math.PI / 2); geo.translate(L / 2 * S, 0.17, 0);
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xea5a30, metalness: 0.4, roughness: 0.35, emissive: 0x7a2208, emissiveIntensity: 0.5 }));
    const g = new THREE.Group(); g.position.set(X(px0), 0, Z(py0)); g.add(mesh);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 20), brass); hub.position.y = 0.17; g.add(hub);
    tbl.add(g);
    return { px: px0, py: py0, sgn, L, phi: 0.62, tgt: 0.62, w: 0, g, rad: 10, timer: 0 };
  }
  const FL = [mkFlipper(163, 935, 1), mkFlipper(PXS - 163, 935, -1)];
  const REST = 0.62, ACT = -0.5;
  const setFlipMesh = (f) => { f.g.rotation.y = f.sgn === 1 ? -f.phi : f.phi - Math.PI; };
  FL.forEach(setFlipMesh);

  /* plunger */
  const plunger = { c: 0, charging: false, snap: false, g: new THREE.Group() };
  (function () {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.2, 14), brass); rod.rotation.x = Math.PI / 2; rod.position.set(0, 0.12, 0.6); plunger.g.add(rod);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), new THREE.MeshStandardMaterial({ color: 0xea5a30, metalness: 0.4, roughness: 0.35, emissive: 0x7a2208, emissiveIntensity: 0.5 })); knob.position.set(0, 0.12, 1.25); plunger.g.add(knob);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 18), brass); tip.rotation.x = Math.PI / 2; tip.position.set(0, 0.12, 0); plunger.g.add(tip);
    tbl.add(plunger.g);
  })();
  const tipY = () => 958 + plunger.c * 30;

  /* ball, shadow, trail */
  const ball = { x: LANE_X, y: 947, vx: 0, vy: 0, on: false, lane: true, mesh: null, still: 0, held: null };
  ball.mesh = new THREE.Mesh(new THREE.SphereGeometry(BR * S, 32, 24), new THREE.MeshStandardMaterial({ color: 0xe8eef0, metalness: 1, roughness: 0.1, envMapIntensity: 1.7 }));
  ball.mesh.visible = false; tbl.add(ball.mesh);
  const shTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(BR * S * 3, BR * S * 3), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.012; shadow.visible = false; tbl.add(shadow);
  const TR = 16, trail = [];
  for (let i = 0; i < TR; i++) { const sp = new THREE.Sprite(additive(glowTex)); sp.visible = false; tbl.add(sp); trail.push({ sp, x: 0, y: 0 }); }

  /* ---------------------------------------------------------- backbox */
  const bb = document.createElement('canvas'); bb.width = 1400; bb.height = 620; const bc = bb.getContext('2d');
  const bbTex = new THREE.CanvasTexture(bb); bbTex.colorSpace = THREE.SRGBColorSpace; bbTex.anisotropy = 4;
  let score = 0, ballN = 1, bbNote = '';
  function drawBack() {
    const c = bc; c.clearRect(0, 0, 1400, 620);
    const g = c.createLinearGradient(0, 0, 0, 620); g.addColorStop(0, '#12353c'); g.addColorStop(1, '#091d22'); c.fillStyle = g; c.fillRect(0, 0, 1400, 620);
    c.strokeStyle = 'rgba(234,90,48,.7)'; c.lineWidth = 3; c.beginPath(); c.moveTo(30, 90); c.lineTo(30, 30); c.lineTo(90, 30); c.moveTo(1310, 30); c.lineTo(1370, 30); c.lineTo(1370, 90); c.moveTo(30, 530); c.lineTo(30, 590); c.lineTo(90, 590); c.moveTo(1310, 590); c.lineTo(1370, 590); c.lineTo(1370, 530); c.stroke();
    c.fillStyle = '#efe9dc'; c.textAlign = 'left'; c.font = `300 190px ${SERIF}`; c.fillText('Amyaaz', 90, 250); c.fillText('Aumeer', 90, 440);
    c.fillStyle = '#ea5a30'; c.font = `500 26px ${MONO}`; c.fillText(bbNote || 'DIGITAL SOLUTIONS ARCHITECT, PORT LOUIS', 94, 520);
    c.textAlign = 'right'; c.fillStyle = 'rgba(236,231,218,.6)'; c.font = `500 24px ${MONO}`; c.fillText('SCORE', 1320, 120);
    c.fillStyle = '#ea5a30'; c.font = `500 100px ${MONO}`; c.fillText(String(score).padStart(6, '0'), 1320, 220);
    c.fillStyle = 'rgba(236,231,218,.6)'; c.font = `500 24px ${MONO}`; c.fillText('BALL', 1320, 310); c.fillText('SECTIONS', 1320, 440);
    c.fillStyle = '#efe9dc'; c.font = `500 70px ${MONO}`; c.fillText(String(ballN), 1320, 380); c.fillText(Object.keys(visited).length + ' / 7', 1320, 510);
    bbTex.needsUpdate = true;
  }
  drawBack();
  const bbMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 3.1), new THREE.MeshBasicMaterial({ map: bbTex, toneMapped: false }));
  const bbFrame = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.3, 0.18), cab);
  const bbG = new THREE.Group(); bbG.add(bbFrame); bbMesh.position.z = 0.1; bbG.add(bbMesh);
  bbG.position.set(0, 1.9, -5.4); tbl.add(bbG);
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load(`italic 300 40px ${SERIF}`), document.fonts.load(`300 80px ${SERIF}`), document.fonts.load(`500 11px ${MONO}`)]).then(() => { buildBase(); drawPF(reachP); drawBack(); standTex.forEach((t) => t.userData.draw()); }).catch(() => { });
  }

  /* ---------------------------------------------------------- physics */
  const GRAV = 1150, STEP = 1 / 240;
  let hnx = 0, hny = 0;
  function hitSeg(ax, ay, bx2, by, rad, e, fl, kick) {
    const abx = bx2 - ax, aby = by - ay, L2 = abx * abx + aby * aby;
    const t = clamp(((ball.x - ax) * abx + (ball.y - ay) * aby) / L2, 0, 1);
    const cx = ax + abx * t, cy = ay + aby * t; let dx = ball.x - cx, dy = ball.y - cy; let d = Math.hypot(dx, dy); const R = BR + rad;
    if (d >= R) return false; if (d < 1e-6) { dx = 0; dy = -1; d = 1; }
    const nx = dx / d, ny = dy / d; ball.x = cx + nx * R; ball.y = cy + ny * R; hnx = nx; hny = ny;
    let vx = ball.vx, vy = ball.vy, sx = 0, sy = 0;
    if (fl) { const rx = cx - fl.px, ry = cy - fl.py; sx = -fl.sgn * fl.w * ry; sy = fl.sgn * fl.w * rx; vx -= sx; vy -= sy; }
    const vn = vx * nx + vy * ny; if (vn < 0) { vx -= (1 + e) * vn * nx; vy -= (1 + e) * vn * ny; if (kick && vn < -90) { vx += nx * kick; vy += ny * kick; } }
    ball.vx = vx + sx; ball.vy = vy + sy; return vn < -90;
  }
  const assist = { x: 0, y: 0, on: false };
  function physics(dt) {
    if (ball.held) return;
    FL.forEach((f) => { const np = f.phi + clamp(f.tgt - f.phi, -22 * dt, 22 * dt); f.w = (np - f.phi) / dt; f.phi = np; });
    ball.vy += GRAV * dt;
    if (assist.on) { const dx = assist.x - ball.x, dy = assist.y - ball.y, d = Math.hypot(dx, dy); if (d < 150 && d > 1) { const k = 1900 * (1 - d / 150); ball.vx += dx / d * k * dt; ball.vy += dy / d * k * dt; } }
    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    for (let i = 0; i < walls.length; i++) { const w = walls[i]; if (hitSeg(w.ax, w.ay, w.bx, w.by, w.r, w.e, null, w.kick) && w.kick) { w.glow = 1; score += 10; } }
    FL.forEach((f) => { const tx = f.px + f.sgn * Math.cos(f.phi) * f.L, ty = f.py + Math.sin(f.phi) * f.L; hitSeg(f.px, f.py, tx, ty, f.rad, 0.35, f); });
    for (let i = 0; i < POPS.length; i++) {
      const b = POPS[i]; let dx = ball.x - b.x, dy = ball.y - b.y; const R = b.r + BR, d = Math.hypot(dx, dy);
      if (d >= R) continue; if (d < 1e-6) { dx = 0; dy = -1; }
      const nx = dx / (d || 1), ny = dy / (d || 1); ball.x = b.x + nx * R; ball.y = b.y + ny * R;
      const vn = ball.vx * nx + ball.vy * ny;
      if (vn < 0) { ball.vx -= 1.25 * vn * nx; ball.vy -= 1.25 * vn * ny; ball.vx += nx * 300; ball.vy += ny * 300; if (b.cd <= 0) { b.cd = 0.12; b.glow = 1; b.sc = 1.18; score += 100; shake = Math.min(1, shake + 0.5); bbDirty = true; } }
    }
    for (let i = 0; i < SAUC.length; i++) {
      const s = SAUC[i]; if (s.cd > 0 || ball.held) continue;
      const dx = s.x - ball.x, dy = s.y - ball.y, d = Math.hypot(dx, dy), sp = Math.hypot(ball.vx, ball.vy);
      if (d < 36 && d > 1 && sp < 800) { const k = 2600 * (1 - d / 36); ball.vx += dx / d * k * dt; ball.vy += dy / d * k * dt; ball.vx *= 1 - 1.4 * dt; ball.vy *= 1 - 1.4 * dt; }
      if (d < 17 && sp < 900) { capture(s); break; }
    }
    const sp = Math.hypot(ball.vx, ball.vy); if (sp > 1500) { ball.vx *= 1500 / sp; ball.vy *= 1500 / sp; }
    ball.still = sp < 22 ? ball.still + dt : 0;
    if (ball.x > PXS + 4 && ball.y > 930 && ball.vy > -30) { ball.lane = true; ball.vx = ball.vy = 0; ball.x = LANE_X; ball.y = tipY() - 11; }
    if (ball.y > 1045 || ball.x < -30 || ball.x > 640 || ball.y < -30) serve();
    if (ball.still > 5 && !ball.lane) { ball.vy = -520; ball.vx = (Math.random() - .5) * 300; ball.still = 0; }
  }
  function serve() {
    ball.x = LANE_X; ball.y = tipY() - 11; ball.vx = ball.vy = 0; ball.lane = true; ball.on = true; ball.still = 0; ball.held = null;
    ball.mesh.visible = true; shadow.visible = true; ballN++; laneT = 0; bbDirty = true;
  }
  function fire() {
    if (!ball.lane) { plunger.charging = false; return; }
    const c = plunger.c; plunger.charging = false; plunger.snap = true; ball.lane = false; ball.vy = -(760 + 760 * c); ball.vx = (Math.random() - .5) * 14; ball.y = tipY() - 11 - 2;
  }

  /* ---------------------------------------------------------- sections: capture, lens, release */
  let mode = 'demo', current = null, closing = false, now = 0, laneT = 0, shake = 0, bbDirty = false, hovering = false;
  const panels = {}; $$('.pb-p').forEach((p, i) => { panels[p.getAttribute('data-sec')] = p; const n = document.createElement('span'); n.className = 'pb-num'; n.setAttribute('aria-hidden', 'true'); n.textContent = String(ORDER.indexOf(p.getAttribute('data-sec')) + 1).padStart(2, '0'); p.appendChild(n); const x = $('.pb-x', p); if (x) x.textContent = 'Back to the table'; p.addEventListener('pointerenter', () => { hovering = true; }); p.addEventListener('pointerleave', () => { hovering = false; }); });
  const chips = $$('.pb-chips button');
  const iris = document.createElement('div'); iris.className = 'pb-iris'; iris.setAttribute('aria-hidden', 'true'); $('.pb-panels', root).appendChild(iris);
  const v3 = new THREE.Vector3();
  const screenOf = (x, y, h) => { v3.set(X(x), h, Z(y)).project(cam); return [(v3.x * 0.5 + 0.5) * innerWidth, (-v3.y * 0.5 + 0.5) * innerHeight]; };
  const DWELL = 8.5;
  let hold = null;
  function capture(s) {
    ball.held = s; ball.vx = ball.vy = 0; ball.x = s.x; ball.y = s.y; hold = { s, t: 0, opened: false };
    s.glow = 1; score += 500; bbNote = 'SECTION: ' + LABEL[s.sec].toUpperCase(); bbDirty = true;
    visited[s.sec] = true; buildBase(); drawPF(reachP);
  }
  function openSec(id, ox, oy) {
    const p = panels[id]; if (!p) return;
    if (current && current !== id) { const o = panels[current]; o.classList.remove('open', 'on'); }
    current = id; closing = false;
    [ox, oy] = [ox == null ? innerWidth / 2 : ox, oy == null ? innerHeight / 2 : oy];
    [p, iris].forEach((el) => { el.style.setProperty('--ix', ox + 'px'); el.style.setProperty('--iy', oy + 'px'); });
    p.classList.add('on'); p.scrollTop = 0; void p.offsetWidth; p.classList.add('open'); iris.classList.add('go');
    chips.forEach((c) => c.classList.toggle('on', c.getAttribute('data-open') === id));
    html.classList.add('pb-open'); html.setAttribute('data-pb-sec', id);
    if (id === 'reach') { reachGo = true; reachStart = now; }
  }
  function closePanel() {
    if (!current || closing) return; closing = true; const id = current, p = panels[id];
    p.classList.remove('open'); iris.classList.remove('go');
    setTimeout(() => {
      p.classList.remove('on'); closing = false; current = null; hovering = false;
      chips.forEach((c) => c.classList.remove('on')); html.classList.remove('pb-open'); html.removeAttribute('data-pb-sec');
      if (hold) release();
    }, 860);
  }
  function release() {
    const s = hold.s; hold = null; ball.held = null; s.cd = 1.8; s.glow = 1; bbNote = ''; bbDirty = true;
    const dx = 274 - s.x, dy = 560 - s.y, d = Math.hypot(dx, dy) || 1; ball.vx = dx / d * 560 + (Math.random() - .5) * 90; ball.vy = dy / d * 560; ball.x = s.x; ball.y = s.y; ball.still = 0;
  }
  chips.forEach((c) => c.addEventListener('click', () => { const r = c.getBoundingClientRect(); setMode('play'); openSec(c.getAttribute('data-open'), r.left + r.width / 2, r.top + r.height / 2); }));
  $$('.pb-x').forEach((x) => x.addEventListener('click', closePanel));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });
  $('.pb-panels', root).addEventListener('pointerdown', () => { if (mode === 'demo') setMode('play'); });

  /* ---------------------------------------------------------- input */
  const modeBtn = document.getElementById('pb-mode'), hint = document.getElementById('pb-hint');
  function updHint() { hint.textContent = mode === 'demo' ? 'Watching the demo. Tap the table or press a key to play' : (ball.lane ? 'Hold Space or the Launch button, release to fire' : 'Z and / work the flippers. Drop the ball in a numbered saucer'); }
  function setMode(m) { mode = m; modeBtn.textContent = m === 'demo' ? 'Demo' : 'Play'; html.classList.toggle('pb-play', m === 'play'); updHint(); }
  modeBtn.addEventListener('click', () => { setMode(mode === 'demo' ? 'play' : 'demo'); });
  const keys = { l: false, r: false };
  const setL = (v) => { keys.l = v; }, setR = (v) => { keys.r = v; };
  const launchBtn = document.createElement('button'); launchBtn.type = 'button'; launchBtn.id = 'pb-launch'; launchBtn.className = 'pb-launch'; launchBtn.textContent = 'Hold to launch'; $('.pb-ui', root).appendChild(launchBtn);
  const charge = () => { if (ball.lane && !current) { plunger.charging = true; plunger.snap = false; } };
  launchBtn.addEventListener('pointerdown', (e) => { setMode('play'); charge(); try { launchBtn.setPointerCapture(e.pointerId); } catch (x) { } });
  launchBtn.addEventListener('pointerup', fire); launchBtn.addEventListener('pointercancel', fire);
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase(); if (e.target && /input|textarea|select/i.test(e.target.tagName)) return; if (current) return;
    if (['arrowleft', 'z', 'a'].includes(k)) { setMode('play'); setL(true); e.preventDefault(); }
    else if (['arrowright', '/', 'm', 'l'].includes(k)) { setMode('play'); setR(true); e.preventDefault(); }
    else if (k === ' ' || k === 'arrowdown') { setMode('play'); e.preventDefault(); if (ball.lane) { if (!e.repeat) charge(); } else { setL(true); setR(true); } }
  });
  window.addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); if (['arrowleft', 'z', 'a'].includes(k)) setL(false); else if (['arrowright', '/', 'm', 'l'].includes(k)) setR(false); else if (k === ' ' || k === 'arrowdown') { if (plunger.charging) fire(); setL(false); setR(false); } });
  canvas.addEventListener('pointerdown', (e) => { if (introOn || current) return; setMode('play'); const r = canvas.getBoundingClientRect(); if (e.clientX - r.left < r.width / 2) setL(true); else setR(true); try { canvas.setPointerCapture(e.pointerId); } catch (x) { } });
  const rel = () => { setL(false); setR(false); };
  canvas.addEventListener('pointerup', rel); canvas.addEventListener('pointercancel', rel);

  function nextTarget() { const un = SAUC.filter((s) => !visited[s.sec]); const pool = un.length ? un : SAUC; return pool[Math.floor(now / 5) % pool.length]; }
  function autopilot(dt) {
    FL.forEach((f) => { f.timer = Math.max(0, f.timer - dt); });
    assist.on = false;
    if (ball.lane) { laneT += dt; if (laneT > 1.3) { plunger.charging = true; plunger.snap = false; if (plunger.c >= 0.93) fire(); } return; }
    const b = ball; if (!b.on || b.held) return;
    const nearL = b.y > 872 && b.y < 962 && b.x > 120 && b.x < 290 && b.vy > -60;
    const nearR = b.y > 872 && b.y < 962 && b.x > 258 && b.x < 428 && b.vy > -60;
    if (nearL && FL[0].timer <= 0) FL[0].timer = 0.24;
    if (nearR && FL[1].timer <= 0) FL[1].timer = 0.24;
    if (b.still > 1.4) { FL[0].timer = FL[1].timer = 0.3; }
    const t = nextTarget();
    if (b.y < 830 && b.x < PXS) { b.vx += clamp((t.x - b.x) * 3.0, -480, 480) * dt; assist.on = true; assist.x = t.x; assist.y = t.y; }
  }

  /* ---------------------------------------------------------- camera: plunger end, slanted, follows the ball */
  let camU = 0, focus = 0; const camT = { x: 0, z: Z(520) };
  function setCam(dt) {
    const w = innerWidth, h = innerHeight, asp = w / h, e = easeIO(camU);
    const R0 = Math.max(11.4, 7.9 / (2 * Math.tan(FOV * Math.PI / 360) * asp));
    const bu = clamp((ball.y - 120) / 800, 0, 1);
    let tz = lerp(Z(300), Z(700), bu), tx = X(ball.x) * 0.3;
    if (asp < 0.8) tz -= 1.3;
    if (hold) { tz = Z(hold.s.y); tx = X(hold.s.x); }
    const k = 1 - Math.exp(-dt * (hold ? 5 : 2.6)); camT.x += (tx - camT.x) * k; camT.z += (tz - camT.z) * k;
    const tf = hold ? 1 : 0; focus += (tf - focus) * (1 - Math.exp(-dt * (hold ? 3.4 : 2.2)));
    const ff = easeIO(focus);
    const R = R0 * lerp(1, 0.62, ff) * lerp(1.7, 1, e);
    const el = lerp(lerp(1.3, 0.66, e), 1.02, ff);
    shake = Math.max(0, shake - dt * 3.2); const sk = shake * 0.035;
    cam.position.set(camT.x + Math.sin(now * 0.31) * 0.12 + (Math.random() - .5) * sk, Math.sin(el) * R + (Math.random() - .5) * sk, camT.z + Math.cos(el) * R);
    cam.lookAt(camT.x, 0.1, camT.z);
  }
  function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  window.addEventListener('resize', resize); resize();

  /* ---------------------------------------------------------- intro: the drop */
  const intro = document.getElementById('pb-intro'), svg = document.getElementById('pi-svg');
  const eDrop = document.getElementById('pi-drop'), eBlob = document.getElementById('pi-blob'), eRing = document.getElementById('pi-ring'), eClip = document.getElementById('pi-clipc'), eGoo = document.getElementById('pi-goo'), eA = document.getElementById('pi-A'), eBits = document.getElementById('pi-bits');
  const bits = []; for (let i = 0; i < 18; i++) { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); eBits.appendChild(c); const a = (i / 18) * Math.PI * 2 + (Math.random() - .5) * .3; bits.push({ c, a, v: 230 + Math.random() * 260, r: 10 + Math.random() * 20 }); }
  let forceT = null, introOn = true, t0 = performance.now() + 150, skipT = -1, seen = false;
  try { seen = sessionStorage.getItem('pb-seen') === '1'; } catch (e) { }
  if (/[?&]nointro/.test(qs)) seen = true;
  if (/[?&]intro/.test(qs)) seen = false;
  document.getElementById('pb-skip').addEventListener('click', () => { if (skipT < 0) skipT = performance.now(); });
  intro.addEventListener('click', () => { if (skipT < 0) skipT = performance.now(); });
  let served = false;
  function introFrame(tt) {
    const IMP = 1.05;
    if (tt < IMP) { const p = easeIn((tt - 0.35) / (IMP - 0.35)); const y = lerp(-80, 515, p); eDrop.setAttribute('cy', y); eDrop.setAttribute('ry', lerp(30, 46, p)); eDrop.setAttribute('rx', lerp(16, 13, p)); eDrop.style.display = tt < 0.35 ? 'none' : ''; }
    else eDrop.style.display = 'none';
    const s = tt - IMP;
    if (s >= 0) {
      eBlob.setAttribute('r', easeOut(s / 0.6) * 200 * (1 - easeIO((tt - 1.65) / 0.65)));
      bits.forEach((b) => { const k = clamp(s / 1.0, 0, 1); const d = b.v * (1 - Math.pow(1 - k, 2)); b.c.setAttribute('cx', 500 + Math.cos(b.a) * d); b.c.setAttribute('cy', 520 + Math.sin(b.a) * d + 182 * k * k); b.c.setAttribute('r', Math.max(0, b.r * (1 - k * .9))); });
      eRing.setAttribute('r', easeOut(s / 1.0) * 360); eRing.setAttribute('opacity', (1 - clamp(s / 1.0, 0, 1)) * .8);
    }
    const ra = tt - 1.35; eClip.setAttribute('r', ra > 0 ? easeOut(ra / 0.85) * 340 : 0);
    eGoo.style.opacity = '1';
    const pulse = 1 + Math.sin(clamp(tt - 2.2, 0, 1) * Math.PI) * 0.035;
    eA.setAttribute('transform', `translate(500 520) scale(${3 * pulse}) translate(-100 -97)`);
    const hf = clamp((tt - 2.9) / 1.0, 0, 1);
    intro.style.background = `rgba(6,19,23,${1 - hf})`; svg.style.opacity = String(1 - easeIn(hf)); svg.style.transform = `scale(${1 - hf * .25})`;
    camU = easeIO(clamp((tt - 2.5) / 2.2, 0, 1));
    canvas.style.opacity = String(clamp((tt - 2.6) / 0.9, 0, 1));
    if (tt > 3.3 && !served) { served = true; serve(); ballN = 1; }
    if (tt > 4.2) endIntro();
  }
  function endIntro() { introOn = false; intro.style.display = 'none'; canvas.style.opacity = '1'; camU = 1; html.classList.add('pb-ready'); if (!served) { served = true; serve(); ballN = 1; } try { sessionStorage.setItem('pb-seen', '1'); } catch (e) { } }
  if (seen) { introOn = false; intro.style.display = 'none'; canvas.style.opacity = '1'; camU = 1; html.classList.add('pb-ready'); setTimeout(() => { served = true; serve(); ballN = 1; }, 400); }
  else { canvas.style.opacity = '0'; }
  setMode('demo');

  /* ---------------------------------------------------------- loop */
  let last = performance.now(), acc = 0, raf = 0, lastLane = null;
  function update(dt) {
    now += dt;
    if (mode === 'demo') autopilot(dt); else { FL[0].timer = FL[1].timer = 0; assist.on = false; }
    if (plunger.charging) plunger.c = Math.min(1, plunger.c + dt / 0.85);
    else if (plunger.c > 0) { plunger.c = Math.max(0, plunger.c - dt * (plunger.snap ? 9 : 2)); }
    if (ball.lane && ball.on) ball.y = tipY() - 11;
    const paused = !!current || !ball.on;
    if (ball.on && !hold && !paused) {
      FL[0].tgt = (keys.l || FL[0].timer > 0) ? ACT : REST; FL[1].tgt = (keys.r || FL[1].timer > 0) ? ACT : REST;
      if (!ball.lane) { acc += dt; let n = 0; while (acc >= STEP && n < 10) { physics(STEP); acc -= STEP; n++; } if (n >= 10) acc = 0; }
    } else if (!ball.on) { FL[0].tgt = FL[1].tgt = REST; FL.forEach((f) => { f.phi = f.tgt; f.w = 0; }); }
    if (hold) {
      hold.t += dt;
      if (!hold.opened && hold.t > 0.55) { hold.opened = true; const [ox, oy] = screenOf(hold.s.x, hold.s.y, 0.0); openSec(hold.s.sec, ox, oy); }
      if (hold.opened && mode === 'demo' && !closing && !hovering && hold.t > 0.55 + DWELL) closePanel();
    }
    if (bbDirty) { bbDirty = false; drawBack(); }
    const lane = ball.lane && ball.on; if (lane !== lastLane) { lastLane = lane; html.classList.toggle('pb-lane', lane); updHint(); }
  }
  function frame(tm) {
    raf = requestAnimationFrame(frame);
    const dt = clamp((tm - last) / 1000, 0, 0.05); last = tm;
    if (introOn) { let tt = forceT !== null ? forceT : (tm - t0) / 1000; if (skipT >= 0) { tt = Math.max(tt, 2.9 + (tm - skipT) / 1000 * 1.6); } if (tt >= 0) introFrame(tt); }
    update(dt);
    FL.forEach(setFlipMesh);
    POPS.forEach((b) => { b.cd -= dt; b.glow = Math.max(0, b.glow - dt * 2.6); b.sc += (1 - b.sc) * Math.min(1, dt * 14); const l = b.glow; b.mat.emissiveIntensity = 0.22 + l * 2.2; b.capMat.emissiveIntensity = 0.08 + l * 1.6; b.sp.material.opacity = l * 0.9; b.g.scale.set(b.sc, 1, b.sc); });
    slingW.forEach((w) => { w.glow = Math.max(0, w.glow - dt * 4); w.mat.emissiveIntensity = 0.35 + w.glow * 2.2; });
    SAUC.forEach((s) => {
      s.cd -= dt; s.glow = Math.max(0, s.glow - dt * 1.4);
      const heldHere = hold && hold.s === s, open = current === s.sec, vis = visited[s.sec];
      const pulse = 0.5 + Math.sin(now * 3 + s.i) * 0.2;
      s.inner.material.opacity = heldHere ? 1 : (vis ? 0.75 : pulse);
      const target = (heldHere || open) ? 0.85 : s.glow * 0.5; s.beam.material.opacity += (target - s.beam.material.opacity) * Math.min(1, dt * 8);
      const lift = heldHere ? 1.28 : 1; s.st.scale.y += (lift * 0.82 - s.st.scale.y) * Math.min(1, dt * 8); s.st.scale.x = s.st.scale.y; s.st.scale.z = s.st.scale.y;
      s.card.material.color.setScalar(heldHere ? 1.5 : (vis ? 1.15 : 0.85));
    });
    if (reachGo) { reachP = clamp((now - reachStart) / 3.2, 0, 1); drawPF(reachP); if (reachP >= 1) reachGo = false; }
    plunger.g.position.set(X(LANE_X), 0, Z(tipY()));
    // ball
    let by = BR * S + 0.02; if (hold) { const k = easeIn(clamp(hold.t / 0.45, 0, 1)); by = lerp(by, -0.12, k); ball.mesh.scale.setScalar(lerp(1, 0.55, k)); } else ball.mesh.scale.setScalar(1);
    ball.mesh.position.set(X(ball.x), by, Z(ball.y)); shadow.position.set(X(ball.x) + 0.06, 0.012, Z(ball.y) + 0.06); shadow.visible = ball.on && !hold;
    ball.mesh.rotation.x += ball.vy * dt * 0.02; ball.mesh.rotation.z -= ball.vx * dt * 0.02;
    bl.position.set(X(ball.x), 0.55, Z(ball.y)); bl.intensity = hold ? 5 : 2.6;
    // trail
    const spd = Math.hypot(ball.vx, ball.vy);
    for (let i = TR - 1; i > 0; i--) { trail[i].x = trail[i - 1].x; trail[i].y = trail[i - 1].y; }
    trail[0].x = ball.x; trail[0].y = ball.y;
    trail.forEach((t, i) => { const f = 1 - i / TR; t.sp.visible = ball.on && !hold && !ball.lane && spd > 200; t.sp.position.set(X(t.x), 0.12, Z(t.y)); t.sp.scale.setScalar(BR * S * 3.2 * f); t.sp.material.opacity = clamp(spd / 1500, 0, 1) * 0.5 * f * f; });
    setCam(dt); renderer.render(scene, cam);
  }
  raf = requestAnimationFrame(frame);

  window.__pb = {
    sauc: SAUC, forceT(v) { forceT = v; }, skip() { endIntro(); },
    open(id) { openSec(id); }, close: closePanel,
    state() { return { score, ballN, mode, current, hold: !!hold, visited: Object.keys(visited), ball: { x: ball.x, y: ball.y, on: ball.on, lane: ball.lane }, introOn }; },
    setMode,
    step(sec) { const n = Math.round(sec / STEP); for (let i = 0; i < n; i++) { update(STEP); } },
  };
  return () => { cancelAnimationFrame(raf); clearInterval(clockT); window.removeEventListener('resize', resize); };
}
