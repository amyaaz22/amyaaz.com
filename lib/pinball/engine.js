import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* A pinball table that is the portfolio. Own 2D physics, three.js rendering.
   Playfield units: x 0..600, y 0..1000 (y points to the player). */
const W = 600, H = 1000, S = 0.01, BR = 11, TILT = 0.5;
const VERM = 0xea5a30, TEAL = '#0f2b32';
const SERIF = '"Newsreader Variable", "Newsreader", Georgia, serif';
const MONO = '"Spline Sans Mono Variable", "Spline Sans Mono", ui-monospace, monospace';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeIn = (t) => Math.pow(clamp(t, 0, 1), 2);
const easeIO = (t) => { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

const ORDER = ['about', 'services', 'process', 'reach', 'writing', 'questions', 'contact'];
const BUMPS = [
  { sec: 'about', x: 140, y: 250, r: 38, label: 'ABOUT' },
  { sec: 'process', x: 460, y: 250, r: 38, label: 'PROCESS' },
  { sec: 'questions', x: 300, y: 150, r: 28, label: 'QUESTIONS' },
  { sec: 'writing', x: 105, y: 560, r: 30, label: 'WRITING' },
  { sec: 'contact', x: 495, y: 560, r: 30, label: 'CONTACT' },
  { sec: 'reach', x: 300, y: 650, r: 34, label: 'REACH' },
];
const SVC = ['Creator', 'MRA e-invoicing', 'VAT', 'Workflow', 'Integrations', 'Performance'];
for (let k = 0; k < 6; k++) {
  const a = (k * 60 + 30) * Math.PI / 180;
  BUMPS.push({ sec: 'services', idx: k, x: 300 + Math.cos(a) * 64, y: 410 + Math.sin(a) * 64, r: 15, label: '' });
}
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
  scene.fog = new THREE.Fog(0x061317, 22, 46);
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45;
  scene.add(new THREE.AmbientLight(0xffffff, 0.12));
  const sun = new THREE.DirectionalLight(0xfff1dc, 0.9); sun.position.set(-4, 12, 6); scene.add(sun);
  const rim = new THREE.PointLight(VERM, 6, 14); rim.position.set(0, 3, -4); scene.add(rim);

  const tbl = new THREE.Group(); tbl.rotation.x = TILT; scene.add(tbl);
  const X = (x) => (x - 300) * S, Z = (y) => (y - 500) * S;

  /* ---------------------------------------------------------- playfield texture */
  const TS = 1.6;
  const pf = document.createElement('canvas'); pf.width = W * TS; pf.height = H * TS;
  const px = pf.getContext('2d');
  const base = document.createElement('canvas'); base.width = pf.width; base.height = pf.height;
  const bx = base.getContext('2d');
  const pfTex = new THREE.CanvasTexture(pf); pfTex.colorSpace = THREE.SRGBColorSpace; pfTex.anisotropy = 8;
  let mapData = null, mapPaths = null, hubsPx = [], muPx = [0, 0];
  const MAPK = 1.08, MAPX = 6, MAPY = 330;
  const mx = (x) => (x - 40) * MAPK + MAPX, my = (y) => (y - 80) * MAPK + MAPY;

  function buildBase() {
    const c = bx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, base.width, base.height); c.save(); c.scale(TS, TS);
    const g = c.createRadialGradient(300, 420, 40, 300, 480, 640); g.addColorStop(0, '#14424b'); g.addColorStop(1, '#091d22');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(236,231,218,.045)'; c.lineWidth = 1;
    for (let x = 0; x <= W; x += 50) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    for (let y = 0; y <= H; y += 50) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    if (mapPaths) {
      c.save(); c.translate(MAPX, MAPY); c.scale(MAPK, MAPK); c.translate(-40 * 1, -80 * 1);
      c.fillStyle = 'rgba(236,231,218,.055)'; c.strokeStyle = 'rgba(236,231,218,.2)'; c.lineWidth = 0.6 / MAPK;
      mapPaths.forEach((p) => { c.fill(p); c.stroke(p); });
      c.restore();
    }
    // inner guide ring and notch corners (echo of the brand grid)
    c.strokeStyle = 'rgba(234,90,48,.55)'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(14, 790); c.lineTo(14, 306); c.arc(300, 300, 286, Math.PI, 0); c.lineTo(586, 790); c.stroke();
    c.fillStyle = 'rgba(236,231,218,.9)'; c.textAlign = 'center';
    c.font = `italic 300 46px ${SERIF}`; c.fillText('Systems that run', 300, 78);
    c.fillStyle = '#ea5a30'; c.fillText('your business', 300, 126);
    c.font = `500 11px ${MONO}`; c.fillStyle = 'rgba(236,231,218,.78)';
    BUMPS.forEach((b) => { if (b.label) { c.fillText(b.label, b.x, b.y + b.r + 22); } });
    c.fillText('SERVICES', 300, 410 - 64 - 32);
    c.fillStyle = 'rgba(236,231,218,.35)'; c.font = `500 10px ${MONO}`;
    c.fillText('AMYAAZ AUMEER', 300, 985);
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
  buildBase(); drawPF(0);
  fetch('/assets/data/map-paths.json').then((r) => r.json()).then((d) => {
    mapData = d; mapPaths = d.c.filter((c) => c.m).map((c) => new Path2D(c.d));
    muPx = [mx(d.mu[0]), my(d.mu[1])];
    hubsPx = HUBS.map((h) => d.hubs.filter((x) => x.n === h[0])[0]).filter(Boolean).map((h) => ({ n: h.n, x: mx(h.p[0]), y: my(h.p[1]) }));
    buildBase(); drawPF(reachP);
  }).catch(() => { });
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load(`italic 300 40px ${SERIF}`), document.fonts.load(`500 11px ${MONO}`)]).then(() => { buildBase(); drawPF(reachP); drawBack(); }).catch(() => { });
  }

  /* ---------------------------------------------------------- table meshes */
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(W * S, H * S), new THREE.MeshStandardMaterial({ map: pfTex, roughness: 0.7, metalness: 0 }));
  plane.rotation.x = -Math.PI / 2; tbl.add(plane);
  const body = new THREE.Mesh(new THREE.BoxGeometry(W * S + 0.7, 0.6, H * S + 0.7), new THREE.MeshStandardMaterial({ color: 0x0b2227, metalness: 0.5, roughness: 0.5 }));
  body.position.y = -0.31; tbl.add(body);
  const brass = new THREE.MeshStandardMaterial({ color: 0xc8a463, metalness: 0.95, roughness: 0.28 });

  const walls = []; // {ax,ay,bx,by,r,e}
  function wall(ax, ay, bx, by, r = 4, e = 0.55) { walls.push({ ax, ay, bx, by, r, e }); }
  (function arch() {
    wall(0, 800, 0, 300); wall(W, 800, W, 300);
    let px0 = 0, py0 = 300;
    for (let i = 1; i <= 28; i++) { const a = Math.PI - (i / 28) * Math.PI, x = 300 + Math.cos(a) * 300, y = 300 - Math.sin(a) * 300; wall(px0, py0, x, y); px0 = x; py0 = y; }
    wall(0, 800, 176, 924, 4, 0.5); wall(W, 800, W - 176, 924, 4, 0.5);
  })();
  walls.forEach((w) => {
    const dx = (w.bx - w.ax) * S, dz = (w.by - w.ay) * S, len = Math.hypot(dx, dz);
    const m = new THREE.Mesh(new THREE.BoxGeometry(len + w.r * 2 * S, 0.22, w.r * 2 * S), brass);
    m.position.set(X((w.ax + w.bx) / 2), 0.11, Z((w.ay + w.by) / 2)); m.rotation.y = -Math.atan2(dz, dx); tbl.add(m);
  });

  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d').createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,150,100,1)'); g.addColorStop(.4, 'rgba(234,90,48,.45)'); g.addColorStop(1, 'rgba(234,90,48,0)'); const x = c.getContext('2d'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  BUMPS.forEach((b) => {
    const g = new THREE.Group(); g.position.set(X(b.x), 0, Z(b.y));
    const mat = new THREE.MeshStandardMaterial({ color: 0x15343b, metalness: 0.55, roughness: 0.35, emissive: VERM, emissiveIntensity: 0.25 });
    const bodyM = new THREE.Mesh(new THREE.CylinderGeometry(b.r * S * 0.96, b.r * S, 0.3, 40), mat); bodyM.position.y = 0.15; g.add(bodyM);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(b.r * S * 0.62, b.r * S * 0.7, 0.1, 40), new THREE.MeshStandardMaterial({ color: 0xefe9dc, metalness: 0.2, roughness: 0.4, emissive: VERM, emissiveIntensity: 0.1 })); cap.position.y = 0.34; g.add(cap);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(b.r * S * 0.98, 0.03, 10, 48), brass); ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; g.add(ring);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    sp.scale.setScalar(b.r * S * 5.2); sp.position.y = 0.5; g.add(sp);
    tbl.add(g); b.mat = mat; b.capMat = cap.material; b.glow = 0; b.sp = sp; b.cd = 0; b.sc = 1; b.g = g; b.lit = false;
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
  const FL = [mkFlipper(190, 935, 1), mkFlipper(410, 935, -1)];
  const REST = 0.62, ACT = -0.5;
  const setFlipMesh = (f) => { f.g.rotation.y = f.sgn === 1 ? -f.phi : f.phi - Math.PI; };
  FL.forEach(setFlipMesh);

  const ball = { x: 300, y: 60, vx: 0, vy: 0, on: false, mesh: null, still: 0 };
  ball.mesh = new THREE.Mesh(new THREE.SphereGeometry(BR * S, 32, 24), new THREE.MeshStandardMaterial({ color: 0xe8eef0, metalness: 1, roughness: 0.1, envMapIntensity: 1.6 }));
  ball.mesh.visible = false; tbl.add(ball.mesh);
  const shTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(BR * S * 3, BR * S * 3), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.012; shadow.visible = false; tbl.add(shadow);

  /* ---------------------------------------------------------- backbox */
  const bb = document.createElement('canvas'); bb.width = 1400; bb.height = 620; const bc = bb.getContext('2d');
  const bbTex = new THREE.CanvasTexture(bb); bbTex.colorSpace = THREE.SRGBColorSpace; bbTex.anisotropy = 4;
  let score = 0, ballN = 1;
  function drawBack() {
    const c = bc; c.clearRect(0, 0, 1400, 620);
    const g = c.createLinearGradient(0, 0, 0, 620); g.addColorStop(0, '#12353c'); g.addColorStop(1, '#091d22'); c.fillStyle = g; c.fillRect(0, 0, 1400, 620);
    c.strokeStyle = 'rgba(234,90,48,.7)'; c.lineWidth = 3; c.beginPath(); c.moveTo(30, 90); c.lineTo(30, 30); c.lineTo(90, 30); c.moveTo(1310, 30); c.lineTo(1370, 30); c.lineTo(1370, 90); c.moveTo(30, 530); c.lineTo(30, 590); c.lineTo(90, 590); c.moveTo(1310, 590); c.lineTo(1370, 590); c.lineTo(1370, 530); c.stroke();
    c.fillStyle = '#efe9dc'; c.textAlign = 'left'; c.font = `300 190px ${SERIF}`; c.fillText('Amyaaz', 90, 250); c.fillText('Aumeer', 90, 440);
    c.fillStyle = '#ea5a30'; c.font = `500 26px ${MONO}`; c.fillText('DIGITAL SOLUTIONS ARCHITECT, PORT LOUIS', 94, 520);
    c.textAlign = 'right'; c.fillStyle = 'rgba(236,231,218,.6)'; c.font = `500 24px ${MONO}`; c.fillText('SCORE', 1320, 190);
    c.fillStyle = '#ea5a30'; c.font = `500 110px ${MONO}`; c.fillText(String(score).padStart(6, '0'), 1320, 300);
    c.fillStyle = 'rgba(236,231,218,.6)'; c.font = `500 24px ${MONO}`; c.fillText('BALL', 1320, 400);
    c.fillStyle = '#efe9dc'; c.font = `500 70px ${MONO}`; c.fillText(String(ballN), 1320, 470);
    bbTex.needsUpdate = true;
  }
  drawBack();
  const bbMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 3.1), new THREE.MeshBasicMaterial({ map: bbTex, toneMapped: false }));
  const bbFrame = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.3, 0.18), new THREE.MeshStandardMaterial({ color: 0x0b2227, metalness: 0.6, roughness: 0.4 }));
  const bbG = new THREE.Group(); bbG.add(bbFrame); bbMesh.position.z = 0.1; bbG.add(bbMesh);
  bbG.position.set(0, 5.1 * Math.sin(TILT) + 1.55, -5.1 * Math.cos(TILT) - 0.2); scene.add(bbG);

  /* ---------------------------------------------------------- physics */
  const GRAV = 1150, STEP = 1 / 240;
  function hitSeg(ax, ay, bx, by, rad, e, fl) {
    const abx = bx - ax, aby = by - ay, L2 = abx * abx + aby * aby;
    const t = clamp(((ball.x - ax) * abx + (ball.y - ay) * aby) / L2, 0, 1);
    const cx = ax + abx * t, cy = ay + aby * t; let dx = ball.x - cx, dy = ball.y - cy; let d = Math.hypot(dx, dy); const R = BR + rad;
    if (d >= R) return false; if (d < 1e-6) { dx = 0; dy = -1; d = 1; }
    const nx = dx / d, ny = dy / d; ball.x = cx + nx * R; ball.y = cy + ny * R;
    let vx = ball.vx, vy = ball.vy, sx = 0, sy = 0;
    if (fl) { const rx = cx - fl.px, ry = cy - fl.py; sx = -fl.sgn * fl.w * ry; sy = fl.sgn * fl.w * rx; vx -= sx; vy -= sy; }
    const vn = vx * nx + vy * ny; if (vn < 0) { vx -= (1 + e) * vn * nx; vy -= (1 + e) * vn * ny; }
    ball.vx = vx + sx; ball.vy = vy + sy; return true;
  }
  function physics(dt) {
    FL.forEach((f) => { const np = f.phi + clamp(f.tgt - f.phi, -22 * dt, 22 * dt); f.w = (np - f.phi) / dt; f.phi = np; });
    ball.vy += GRAV * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    for (let i = 0; i < walls.length; i++) { const w = walls[i]; hitSeg(w.ax, w.ay, w.bx, w.by, w.r, w.e); }
    FL.forEach((f) => { const tx = f.px + f.sgn * Math.cos(f.phi) * f.L, ty = f.py + Math.sin(f.phi) * f.L; hitSeg(f.px, f.py, tx, ty, f.rad, 0.35, f); });
    for (let i = 0; i < BUMPS.length; i++) {
      const b = BUMPS[i]; let dx = ball.x - b.x, dy = ball.y - b.y; const R = b.r + BR, d = Math.hypot(dx, dy);
      if (d >= R) continue; if (d < 1e-6) { dx = 0; dy = -1; }
      const nx = dx / (d || 1), ny = dy / (d || 1); ball.x = b.x + nx * R; ball.y = b.y + ny * R;
      const vn = ball.vx * nx + ball.vy * ny;
      if (vn < 0) { ball.vx -= 1.25 * vn * nx; ball.vy -= 1.25 * vn * ny; ball.vx += nx * 260; ball.vy += ny * 260; if (b.cd <= 0) { b.cd = 0.12; onHit(b); } }
    }
    const sp = Math.hypot(ball.vx, ball.vy); if (sp > 1500) { ball.vx *= 1500 / sp; ball.vy *= 1500 / sp; }
    ball.still = sp < 22 ? ball.still + dt : 0;
    if (ball.y > 1045) serve();
  }
  function serve() {
    ball.x = 220 + Math.random() * 160; ball.y = 56; ball.vx = (Math.random() - .5) * 120; ball.vy = 160; ball.on = true; ball.still = 0;
    ball.mesh.visible = true; shadow.visible = true; ballN++; drawBack();
  }

  /* ---------------------------------------------------------- sections and panels */
  let mode = 'demo', current = null, lastOpen = -9, now = 0, reachP = 0, reachGo = false, targetSec = 'about';
  const panels = {}; $$('.pb-p').forEach((p) => { panels[p.getAttribute('data-sec')] = p; });
  const chips = $$('.pb-chips button');
  const lit = [false, false, false, false, false, false]; let litT = 0;
  const svcLis = $$('.pb-svc li');
  function openSec(id, force) {
    if (!panels[id]) return;
    if (!force && current && id !== current && now - lastOpen < (mode === 'demo' ? 4.8 : 1.4)) return;
    if (id !== current) {
      Object.keys(panels).forEach((k) => panels[k].classList.toggle('on', k === id));
      panels[id].scrollTop = 0; current = id; lastOpen = now;
      chips.forEach((c) => c.classList.toggle('on', c.getAttribute('data-open') === id));
      html.setAttribute('data-pb-sec', id);
      if (id === 'reach') { reachGo = true; reachStart = now; }
      pickTarget();
    }
    html.classList.add('pb-open');
  }
  function closePanel() { current = null; Object.keys(panels).forEach((k) => panels[k].classList.remove('on')); chips.forEach((c) => c.classList.remove('on')); html.classList.remove('pb-open'); html.removeAttribute('data-pb-sec'); }
  let reachStart = 0;
  function onHit(b) {
    b.glow = 1; b.sc = 1.18; score += b.sec === 'services' ? 100 : 250; drawBack();
    if (b.sec === 'services') { lit[b.idx] = true; svcLis.forEach((li, i) => li.classList.toggle('hit', lit[i])); litT = now; }
    openSec(b.sec);
  }
  function pickTarget() {
    const i = ORDER.indexOf(current); targetSec = ORDER[(i + 1) % ORDER.length];
  }
  chips.forEach((c) => c.addEventListener('click', () => { openSec(c.getAttribute('data-open'), true); }));
  $$('.pb-x').forEach((x) => x.addEventListener('click', closePanel));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });

  /* ---------------------------------------------------------- input */
  const modeBtn = document.getElementById('pb-mode'), hint = document.getElementById('pb-hint');
  function setMode(m) { mode = m; modeBtn.textContent = m === 'demo' ? 'Demo' : 'Play'; hint.textContent = m === 'demo' ? 'Tap the table or press a key to play' : 'Left and right side, or Z and /'; html.classList.toggle('pb-play', m === 'play'); }
  modeBtn.addEventListener('click', () => { setMode(mode === 'demo' ? 'play' : 'demo'); });
  const keys = { l: false, r: false };
  const setL = (v) => { keys.l = v; }, setR = (v) => { keys.r = v; };
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase(); if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
    if (['arrowleft', 'z', 'a'].includes(k)) { setMode('play'); setL(true); e.preventDefault(); }
    else if (['arrowright', '/', 'm', 'l'].includes(k)) { setMode('play'); setR(true); e.preventDefault(); }
    else if (k === ' ') { setMode('play'); setL(true); setR(true); e.preventDefault(); }
  });
  window.addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); if (['arrowleft', 'z', 'a'].includes(k)) setL(false); else if (['arrowright', '/', 'm', 'l'].includes(k)) setR(false); else if (k === ' ') { setL(false); setR(false); } });
  canvas.addEventListener('pointerdown', (e) => { if (introOn) return; setMode('play'); const r = canvas.getBoundingClientRect(); if (e.clientX - r.left < r.width / 2) setL(true); else setR(true); try { canvas.setPointerCapture(e.pointerId); } catch (x) { } });
  const rel = () => { setL(false); setR(false); };
  canvas.addEventListener('pointerup', rel); canvas.addEventListener('pointercancel', rel);

  function autopilot(dt) {
    FL.forEach((f) => { f.timer = Math.max(0, f.timer - dt); });
    const b = ball; if (!b.on) return;
    const nearL = b.y > 872 && b.y < 960 && b.x > 150 && b.x < 322 && b.vy > -60;
    const nearR = b.y > 872 && b.y < 960 && b.x > 278 && b.x < 450 && b.vy > -60;
    if (nearL && FL[0].timer <= 0) FL[0].timer = 0.24;
    if (nearR && FL[1].timer <= 0) FL[1].timer = 0.24;
    if (b.still > 1.6) { FL[0].timer = FL[1].timer = 0.3; }
    const tb = BUMPS.filter((x) => x.sec === targetSec); const t = tb[(Math.floor(now / 3)) % tb.length];
    if (t && b.y < 830) { b.vx += clamp((t.x - b.x) * 3.2, -520, 520) * dt; }
  }

  /* ---------------------------------------------------------- camera */
  let camU = 0, shift = 0;
  function setCam() {
    const w = innerWidth, h = innerHeight, asp = w / h, e = easeIO(camU);
    const R0 = Math.max(23.5, 3.9 / (0.287 * asp)) * (asp < 0.8 ? 0.97 : 1);
    const el = lerp(1.42, 0.98, e), R = R0 * lerp(1.22, 1, e);
    const T = [0, 1.25, -1.35];
    cam.position.set(T[0], T[1] + Math.sin(el) * R, T[2] + Math.cos(el) * R); cam.lookAt(T[0], T[1], T[2]);
    const wide = w > 860, open = html.classList.contains('pb-open');
    const tgt = open ? (wide ? 0.17 : 0.2) : 0; shift += (tgt - shift) * 0.08;
    if (Math.abs(shift) > 0.0008) { if (wide) cam.setViewOffset(w, h, shift * w, 0, w, h); else cam.setViewOffset(w, h, 0, shift * h, w, h); } else cam.clearViewOffset();
  }
  function resize() {
    const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); setCam();
  }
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
    // the drop
    if (tt < IMP) { const p = easeIn((tt - 0.35) / (IMP - 0.35)); const y = lerp(-80, 515, p); eDrop.setAttribute('cy', y); eDrop.setAttribute('ry', lerp(30, 46, p)); eDrop.setAttribute('rx', lerp(16, 13, p)); eDrop.style.display = tt < 0.35 ? 'none' : ''; }
    else eDrop.style.display = 'none';
    const s = tt - IMP;
    if (s >= 0) {
      eBlob.setAttribute('r', easeOut(s / 0.6) * 200 * (1 - easeIO((tt - 1.65) / 0.65)));
      bits.forEach((b) => { const k = clamp(s / 1.0, 0, 1); const d = b.v * (1 - Math.pow(1 - k, 2)) * 1.0; b.c.setAttribute('cx', 500 + Math.cos(b.a) * d); b.c.setAttribute('cy', 520 + Math.sin(b.a) * d + 520 * k * k * 0.35); b.c.setAttribute('r', Math.max(0, b.r * (1 - k * .9))); });
      eRing.setAttribute('r', easeOut(s / 1.0) * 360); eRing.setAttribute('opacity', (1 - clamp(s / 1.0, 0, 1)) * .8);
    }
    const ra = tt - 1.35; eClip.setAttribute('r', ra > 0 ? easeOut(ra / 0.85) * 340 : 0);
    eGoo.style.opacity = '1';
    const pulse = 1 + Math.sin(clamp(tt - 2.2, 0, 1) * Math.PI) * 0.035;
    eA.setAttribute('transform', `translate(500 520) scale(${3 * pulse}) translate(-100 -97)`);
    // hand off to the table
    const hf = clamp((tt - 2.9) / 1.0, 0, 1);
    intro.style.background = `rgba(6,19,23,${1 - hf})`; svg.style.opacity = String(1 - easeIn(hf)); svg.style.transform = `scale(${1 - hf * .25})`;
    camU = easeIO(clamp((tt - 2.7) / 1.9, 0, 1));
    canvas.style.opacity = String(clamp((tt - 2.7) / 0.9, 0, 1));
    if (tt > 3.6 && !served) { served = true; serve(); }
    if (tt > 3.95) endIntro();
  }
  function endIntro() { introOn = false; intro.style.display = 'none'; canvas.style.opacity = '1'; camU = 1; html.classList.add('pb-ready'); if (!served) { served = true; serve(); } try { sessionStorage.setItem('pb-seen', '1'); } catch (e) { } }
  if (seen) { introOn = false; intro.style.display = 'none'; canvas.style.opacity = '1'; camU = 1; html.classList.add('pb-ready'); setTimeout(() => { served = true; serve(); }, 400); }
  else { canvas.style.opacity = '0'; }
  setMode('demo');

  /* ---------------------------------------------------------- loop */
  let last = performance.now(), acc = 0, raf = 0;
  function frame(tm) {
    raf = requestAnimationFrame(frame);
    const dt = clamp((tm - last) / 1000, 0, 0.05); last = tm; now += dt;
    if (introOn) { let tt = forceT !== null ? forceT : (tm - t0) / 1000; if (skipT >= 0) { tt = Math.max(tt, 2.9 + (tm - skipT) / 1000 * 1.6); } if (tt >= 0) introFrame(tt); }
    if (ball.on) {
      if (mode === 'demo') autopilot(dt); else { FL[0].timer = FL[1].timer = 0; }
      FL[0].tgt = (keys.l || FL[0].timer > 0) ? ACT : REST; FL[1].tgt = (keys.r || FL[1].timer > 0) ? ACT : REST;
      acc += dt; let n = 0; while (acc >= STEP && n < 10) { physics(STEP); acc -= STEP; n++; } if (n >= 10) acc = 0;
    } else { FL[0].tgt = FL[1].tgt = REST; FL.forEach((f) => { f.phi = f.tgt; f.w = 0; }); }
    FL.forEach(setFlipMesh);
    BUMPS.forEach((b) => {
      b.cd -= dt; b.glow = Math.max(0, b.glow - dt * 2.6); b.sc += (1 - b.sc) * Math.min(1, dt * 14);
      const act = (b.sec === current) && (b.sec !== 'services' || lit[b.idx]);
      const lvl = Math.max(b.glow, act ? 0.5 : 0);
      b.mat.emissiveIntensity = 0.22 + lvl * 2.2; b.capMat.emissiveIntensity = 0.08 + lvl * 1.6; b.sp.material.opacity = lvl * 0.9; b.g.scale.set(b.sc, 1, b.sc);
    });
    if (litT && lit.every(Boolean) && now - litT > 2.6) { lit.fill(false); svcLis.forEach((li) => li.classList.remove('hit')); litT = 0; }
    if (reachGo) { reachP = clamp((now - reachStart) / 3.2, 0, 1); drawPF(reachP); if (reachP >= 1) reachGo = false; }
    ball.mesh.position.set(X(ball.x), BR * S + 0.02, Z(ball.y)); shadow.position.set(X(ball.x) + 0.06, 0.012, Z(ball.y) + 0.06);
    ball.mesh.rotation.x += ball.vy * dt * 0.02; ball.mesh.rotation.z -= ball.vx * dt * 0.02;
    setCam(); renderer.render(scene, cam);
  }
  raf = requestAnimationFrame(frame);

  window.__pb = { bumps: BUMPS, forceT(v) { forceT = v; }, skip() { endIntro(); }, open(id) { openSec(id, true); }, state() { return { score, ballN, mode, current, ball: { x: ball.x, y: ball.y, on: ball.on }, introOn }; }, setMode, step(sec) { const n = Math.round(sec / STEP); for (let i = 0; i < n; i++) { autopilot(STEP); FL.forEach((f) => { f.tgt = f.timer > 0 ? ACT : REST; }); physics(STEP); } } };
  return () => { cancelAnimationFrame(raf); clearInterval(clockT); window.removeEventListener('resize', resize); };
}
