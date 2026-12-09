import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* A first-person walk through one continuous place, drawn at 1 unit = 1 metre.
   Plaza -> studio hall -> courtyard (Rabita pitch) -> fairground (Oasis) -> contact.
   Eye height 1.65 m, walking pace 1.7 m/s. -Z is forward. */
const EYE = 1.65, WALK = 1.7, RUN = 3.4, PR = 0.35;
const SERIF = '"Newsreader Variable", "Newsreader", Georgia, serif';
const MONO = '"Spline Sans Mono Variable", "Spline Sans Mono", ui-monospace, monospace';
const VERM = '#ea5a30';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeIn = (t) => Math.pow(clamp(t, 0, 1), 2);
const easeIO = (t) => { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const yawTo = (px, pz, tx, tz) => Math.atan2(-(tx - px), -(tz - pz));
const PL = 'Indian/Mauritius';
const HUBS = [['Dubai', 'Asia/Dubai'], ['Riyadh', 'Asia/Riyadh'], ['Cairo', 'Africa/Cairo'], ['Nairobi', 'Africa/Nairobi'], ['Johannesburg', 'Africa/Johannesburg'], ['Lagos', 'Africa/Lagos'], ['Casablanca', 'Africa/Casablanca']];

/* stations: where a section lives. sign = freestanding board; at = where you stand; look = what you face. */
const ST = {
  about: { sign: [-7.4, -20, Math.PI / 2], at: [-5.2, -20], look: [-7.4, -20], title: 'About', sub: 'I engineer what does not exist yet.', n: '01' },
  services: { sign: [-7.4, -25, Math.PI / 2], at: [-5.2, -25], look: [-7.4, -25], title: 'Services', sub: 'Six ways I make systems talk.', n: '02' },
  process: { sign: [-7.4, -30, Math.PI / 2], at: [-5.2, -30], look: [-7.4, -30], title: 'Process', sub: 'Scope. Architect. Build. Hand over.', n: '03' },
  reach: { at: [3.2, -29], look: [0, -25], pitch: -0.55, title: 'Reach', n: '04' },
  writing: { sign: [7.4, -20, -Math.PI / 2], at: [5.2, -20], look: [7.4, -20], title: 'Writing', sub: 'Credentials, press and articles.', n: '05' },
  questions: { sign: [7.4, -25, -Math.PI / 2], at: [5.2, -25], look: [7.4, -25], title: 'Questions', sub: 'Things people ask first.', n: '06' },
  pinball: { at: [-5.6, -32.2], look: [-7.6, -32.6], title: 'Pinball' },
  rabita: { sign: [12.6, -55, Math.PI / 2], at: [16.2, -57], look: [6, -62], title: 'Rabita', sub: 'Football tournament, MES courtyard.', n: '07' },
  oasis: { sign: [4.4, -97, 0], at: [3.2, -94.2], look: [0, -106], title: 'Oasis Fair', sub: 'The fairground, walked first.', n: '08' },
  contact: { sign: [0, -127.5, 0], at: [0, -124.6], look: [0, -128.5], title: 'Contact', sub: 'Tell me what you need built.', n: '09' },
};
const ORDER = ['about', 'services', 'process', 'reach', 'writing', 'questions', 'pinball', 'rabita', 'oasis', 'contact'];
const HOT = ORDER.map((id) => ({ id, x: ST[id].at[0], z: ST[id].at[1], r: 2.3 }));

/* the guided tour: walk, stop, read, walk on */
const TOUR = [
  { p: [0, 7] },
  { p: [0, -11], look: [0, -16], dwell: 2.4 },
  { p: [-1.5, -19] },
  { id: 'about', dwell: 8 }, { id: 'services', dwell: 8 }, { id: 'process', dwell: 7 },
  { p: [0, -29] }, { id: 'reach', dwell: 9 },
  { p: [3, -22] }, { id: 'writing', dwell: 8 },
  { id: 'questions', dwell: 7 },
  { p: [-3, -31] }, { id: 'pinball', dwell: 4, noPanel: true },
  { p: [0, -36] }, { p: [0, -42] }, { p: [14, -44] }, { id: 'rabita', dwell: 8 },
  { p: [14, -80] }, { p: [0, -88] }, { p: [0, -92.5] },
  { id: 'oasis', dwell: 7 },
  { p: [0, -118] }, { id: 'contact', dwell: 99 },
];

export function start() {
  const root = document.getElementById('pb');
  if (!root) return null;
  const html = document.documentElement;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [].slice.call((r || document).querySelectorAll(s));
  const qs = location.search;

  /* ---------------------------------------------------------- clocks (shared) */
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

  const canvas = document.getElementById('pb-gl');
  let renderer = null;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && !/[?&]flat/.test(qs)) {
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }
  }
  if (!renderer) { html.classList.add('pb-flat'); return () => clearInterval(clockT); }
  html.classList.add('pb-on');
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  /* ---------------------------------------------------------- scene basics */
  const scene = new THREE.Scene();
  const FOG = 0x1d3f46;
  scene.fog = new THREE.Fog(FOG, 24, 120);
  const cam = new THREE.PerspectiveCamera(70, 1, 0.05, 400); cam.rotation.order = 'YXZ';
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.22;
  scene.add(new THREE.HemisphereLight(0x8fb7be, 0x2a2a22, 0.75));
  const sun = new THREE.DirectionalLight(0xffb184, 2.2); sun.position.set(-40, 26, 34);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -34; sc.right = 34; sc.top = 34; sc.bottom = -34; sc.near = 1; sc.far = 140; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  scene.add(sun); scene.add(sun.target);

  const redraws = [];
  function ctex(w, h, draw, rep) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
    const run = () => { x.clearRect(0, 0, w, h); draw(x, w, h); t.needsUpdate = true; };
    run(); redraws.push(run); return t;
  }
  const M = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.85, metalness: 0 }, o));
  const add = (m, x, y, z, parent) => { m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; (parent || scene).add(m); return m; };
  const box = (w, h, d, mat, x, y, z, parent) => add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), x, y, z, parent);
  const blockers = [];
  const solid = (x1, z1, x2, z2) => blockers.push({ x1: Math.min(x1, x2), z1: Math.min(z1, z2), x2: Math.max(x1, x2), z2: Math.max(z1, z2) });
  function wallX(x1, x2, z, t, h, mat, block = true) { const m = box(Math.abs(x2 - x1), h, t, mat, (x1 + x2) / 2, h / 2, z); if (block) solid(x1, z - t / 2, x2, z + t / 2); return m; }
  function wallZ(z1, z2, x, t, h, mat, block = true) { const m = box(t, h, Math.abs(z2 - z1), mat, x, h / 2, (z1 + z2) / 2); if (block) solid(x - t / 2, z1, x + t / 2, z2); return m; }
  const speckle = (x, w, h, n, cols, s = 2) => { for (let i = 0; i < n; i++) { x.fillStyle = cols[(Math.random() * cols.length) | 0]; x.fillRect(Math.random() * w, Math.random() * h, s, s); } };

  /* sky dome */
  let skyM = null;
  (function sky() {
    const t = ctex(16, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b2127'); g.addColorStop(0.45, '#1c4a53'); g.addColorStop(0.7, '#b8664a'); g.addColorStop(0.78, '#e8845a'); g.addColorStop(0.8, '#1d3f46'); g.addColorStop(1, '#1d3f46'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
    const m = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false }));
    scene.add(m); skyM = m;
  })();

  /* ground */
  const gravel = ctex(256, 256, (x, w, h) => { x.fillStyle = '#26343a'; x.fillRect(0, 0, w, h); speckle(x, w, h, 2600, ['#2d3d43', '#202c31', '#33454b', '#1a252a']); }, [70, 70]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshStandardMaterial({ map: gravel, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.02, -60); ground.receiveShadow = true; scene.add(ground);

  /* materials */
  const plaster = M(0xe9dfc8, { roughness: 0.95 }), plasterDk = M(0xcfc2a5, { roughness: 0.95 });
  const teal = M(0x14383f, { roughness: 0.7 }), tealLt = M(0x2a5a63, { roughness: 0.7 });
  const verm = M(0xea5a30, { roughness: 0.6, emissive: 0x3a1204, emissiveIntensity: 0.4 });
  const wood = M(0x7a5a3a, { roughness: 0.8 }), dark = M(0x0c1f24, { roughness: 0.6 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0a1b20, emissive: 0xffb36b, emissiveIntensity: 0.65, roughness: 0.2, metalness: 0.2 });
  const glowM = new THREE.MeshBasicMaterial({ color: 0xffe2b0, fog: false });
  const pave = ctex(512, 512, (x, w, h) => { x.fillStyle = '#7d8a8a'; x.fillRect(0, 0, w, h); speckle(x, w, h, 3000, ['#6f7c7c', '#8d9a9a', '#788585'], 3); x.strokeStyle = 'rgba(30,40,40,.55)'; x.lineWidth = 3; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, h); x.stroke(); x.beginPath(); x.moveTo(0, i * 128); x.lineTo(w, i * 128); x.stroke(); } }, [7, 12]);

  /* ---------------------------------------------------------- plaza */
  (function plaza() {
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(28, 24), new THREE.MeshStandardMaterial({ map: pave, roughness: 0.9 })); pl.rotation.x = -Math.PI / 2; pl.position.set(0, 0, -4); pl.receiveShadow = true; scene.add(pl);
    wallZ(10, -16, -14.15, 0.3, 1.0, plasterDk); wallZ(10, -16, 14.15, 0.3, 1.0, plasterDk); wallX(-14.3, 14.3, 10.15, 0.3, 1.0, plasterDk);
    solid(-14.4, 9.9, 14.4, 10.4);
    // planters and lamps
    for (let i = 0; i < 5; i++) for (const sx of [-1, 1]) {
      const z = 4 - i * 4.6; box(1.4, 0.55, 1.4, plasterDk, sx * 11, 0.28, z); const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), M(0x2f6a47, { roughness: 1 })); add(b, sx * 11, 1.0, z); solid(sx * 11 - 0.7, z - 0.7, sx * 11 + 0.7, z + 0.7);
      const lp = box(0.1, 3.6, 0.1, dark, sx * 6, 1.8, z - 1.5); add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), glowM), sx * 6, 3.7, z - 1.5);
      solid(sx * 6 - 0.1, z - 1.6, sx * 6 + 0.1, z - 1.4);
    }
    for (const sx of [-1, 1]) { box(2.2, 0.08, 0.5, wood, sx * 4.2, 0.46, 1.5); box(2.2, 0.5, 0.06, wood, sx * 4.2, 0.72, 1.28); solid(sx * 4.2 - 1.1, 1.2, sx * 4.2 + 1.1, 1.8); }
  })();

  /* people: simple scale figures, 1.75 m tall */
  const pGeo = { torso: new THREE.CapsuleGeometry(0.19, 0.5, 4, 10), head: new THREE.SphereGeometry(0.115, 14, 10), leg: new THREE.CapsuleGeometry(0.07, 0.62, 4, 8) };
  const skin = M(0xb98c6b, { roughness: 0.7 }), trou = M(0x1d2a2e, { roughness: 0.8 });
  function person(x, z, rot, shirtHex, h = 1.75, pose = 0) {
    const g = new THREE.Group(); const k = h / 1.75; const shirt = M(shirtHex, { roughness: 0.8 });
    const torso = new THREE.Mesh(pGeo.torso, shirt); torso.position.y = 1.2; torso.castShadow = true; g.add(torso);
    const head = new THREE.Mesh(pGeo.head, skin); head.position.y = 1.64; head.castShadow = true; g.add(head);
    const l1 = new THREE.Mesh(pGeo.leg, trou), l2 = new THREE.Mesh(pGeo.leg, trou); l1.position.set(-0.09, 0.42, pose ? 0.12 : 0); l2.position.set(0.09, 0.42, pose ? -0.12 : 0); l1.castShadow = l2.castShadow = true; g.add(l1, l2);
    g.scale.setScalar(k); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g); return g;
  }
  const SHIRTS = [0xefe9dc, 0xea5a30, 0x2a5a63, 0xc8a463, 0x8aa6a8, 0x3b3b44];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[(Math.random() * a.length) | 0];
  for (const [x, z] of [[-2.5, 3], [3.5, 5.5], [-7, 6], [7.5, 2], [1, -6], [-4, -8], [5, -9], [9, -4], [-9, -2]]) person(x, z, rnd(0, 6.28), pick(SHIRTS), rnd(1.58, 1.86));

  /* ---------------------------------------------------------- the hall */
  const floorHall = ctex(512, 512, (x, w, h) => { x.fillStyle = '#12333a'; x.fillRect(0, 0, w, h); speckle(x, w, h, 4500, ['#1d4a53', '#0e292f', '#2a5a63', '#d9cdb0'], 2); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, h); x.stroke(); x.beginPath(); x.moveTo(0, i * 128); x.lineTo(w, i * 128); x.stroke(); } }, [9, 9]);
  const lampL = [];
  (function hall() {
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), new THREE.MeshStandardMaterial({ map: floorHall, roughness: 0.35, metalness: 0.1 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.01, -25); fl.receiveShadow = true; scene.add(fl);
    // walls with 4 m doors front and back
    for (const z of [-16, -34]) { wallX(-9.15, -2, z, 0.3, 5.2, plaster); wallX(2, 9.15, z, 0.3, 5.2, plaster); box(4, 1.2, 0.3, plaster, 0, 4.6, z); }
    wallZ(-16, -34, -9, 0.3, 5.2, plaster); wallZ(-16, -34, 9, 0.3, 5.2, plaster);
    box(18.6, 0.35, 18.6, dark, 0, 5.35, -25);
    // plaza and courtyard side facade return walls
    wallX(-14.3, -9, -16, 0.3, 5.2, plaster); wallX(9, 14.3, -16, 0.3, 5.2, plaster);
    // ceiling light strips
    for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(14, 0.05, 0.25), glowM); s.position.set(0, 5.14, -19.5 - i * 4.3); scene.add(s); }
    for (const [x, z] of [[-4, -21], [4, -21], [-4, -29], [4, -29]]) { const l = new THREE.PointLight(0xffd9a8, 9, 14, 1.6); l.position.set(x, 4.5, z); scene.add(l); lampL.push(l); }
    // name on the facade
    const name = ctex(1600, 360, (x, w, h) => { x.fillStyle = '#efe9dc'; x.textAlign = 'left'; x.font = `300 190px ${SERIF}`; x.fillText('Amyaaz Aumeer', 20, 200); x.fillStyle = VERM; x.font = `500 38px ${MONO}`; x.fillText('DIGITAL SOLUTIONS ARCHITECT, PORT LOUIS', 26, 290); });
    const nm = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.03), new THREE.MeshBasicMaterial({ map: name, transparent: true, fog: false })); nm.position.set(-6.9, 3.7, -15.82); scene.add(nm);
    box(9.6, 2.6, 0.12, teal, -6.9, 3.65, -15.9);
    const nm2 = nm.clone(); nm2.position.set(-6.9, 3.65, -15.78); scene.add(nm2); nm.visible = false;
    // door frames
    for (const z of [-16, -34]) { box(0.25, 4.6, 0.4, dark, -2, 2.3, z); box(0.25, 4.6, 0.4, dark, 2, 2.3, z); }
  })();

  /* floor map of the Middle East and Africa, centre of the hall */
  let mapPaths = null, mapReady = false, reachP = 0, reachGo = false, reachStart = 0, hubsPx = [], muPx = [0, 0];
  const MS = 1.08, MX = 150, MY = 170, MAPW = 2048;
  const mapCv = document.createElement('canvas'); mapCv.width = mapCv.height = 1024; const mc = mapCv.getContext('2d');
  const mapTex = new THREE.CanvasTexture(mapCv); mapTex.colorSpace = THREE.SRGBColorSpace; mapTex.anisotropy = 8;
  const mapPlane = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ map: mapTex, transparent: true, roughness: 0.5, depthWrite: false })); mapPlane.rotation.x = -Math.PI / 2; mapPlane.position.set(0, 0.025, -25); scene.add(mapPlane);
  const f2w = (px, py) => [(px / 1024 - 0.5) * 10, -25 + (py / 1024 - 0.5) * 10];
  function drawMap() {
    mc.setTransform(1, 0, 0, 1, 0, 0); mc.clearRect(0, 0, 1024, 1024);
    mc.fillStyle = 'rgba(8,26,31,.0)'; mc.fillRect(0, 0, 1024, 1024);
    if (mapPaths) { mc.save(); mc.translate(MX, MY); mc.scale(MS * 1.1, MS * 1.1); mc.translate(-40, -80); mc.fillStyle = 'rgba(236,231,218,.16)'; mc.strokeStyle = 'rgba(236,231,218,.5)'; mc.lineWidth = 0.9; mapPaths.forEach((p) => { mc.fill(p); mc.stroke(p); }); mc.restore(); }
    if (hubsPx.length) {
      const n = hubsPx.length;
      hubsPx.forEach((h, i) => {
        const p = easeIO(clamp((reachP - i / n * .75) / .3, 0, 1)); if (p <= 0) return;
        const cx = (muPx[0] + h.x) / 2, cy = Math.min(muPx[1], h.y) - Math.hypot(muPx[0] - h.x, muPx[1] - h.y) * .24;
        mc.strokeStyle = VERM; mc.lineWidth = 5; mc.shadowColor = VERM; mc.shadowBlur = 16; mc.lineCap = 'round'; mc.beginPath(); mc.moveTo(muPx[0], muPx[1]);
        for (let s = 1; s <= 30; s++) { const t = p * s / 30, u = 1 - t; mc.lineTo(u * u * muPx[0] + 2 * u * t * cx + t * t * h.x, u * u * muPx[1] + 2 * u * t * cy + t * t * h.y); } mc.stroke(); mc.shadowBlur = 0;
        if (p > .95) { mc.fillStyle = VERM; mc.beginPath(); mc.arc(h.x, h.y, 7, 0, 7); mc.fill(); mc.fillStyle = '#efe9dc'; mc.font = `500 22px ${MONO}`; mc.fillText(h.n.toUpperCase(), h.x + 12, h.y - 10); }
      });
    }
    if (muPx[0]) { mc.fillStyle = VERM; mc.beginPath(); mc.arc(muPx[0], muPx[1], 11, 0, 7); mc.fill(); mc.strokeStyle = VERM; mc.lineWidth = 3; mc.beginPath(); mc.arc(muPx[0], muPx[1], 22, 0, 7); mc.stroke(); mc.fillStyle = '#efe9dc'; mc.font = `500 22px ${MONO}`; mc.fillText('PORT LOUIS', muPx[0] - 150, muPx[1] + 44); }
    mapTex.needsUpdate = true;
  }
  fetch('/assets/data/map-paths.json').then((r) => r.json()).then((d) => {
    mapPaths = d.c.filter((c) => c.m).map((c) => new Path2D(c.d));
    const tr = (x, y) => [(x - 40) * MS * 1.1 + MX, (y - 80) * MS * 1.1 + MY];
    muPx = tr(d.mu[0], d.mu[1]);
    hubsPx = HUBS.map((h) => d.hubs.filter((x) => x.n === h[0])[0]).filter(Boolean).map((h) => { const q = tr(h.p[0], h.p[1]); return { n: h.n, x: q[0], y: q[1] }; });
    drawMap(); mapReady = true;
  }).catch(() => { });
  drawMap();

  /* ---------------------------------------------------------- station signs */
  const portrait = new Image(); portrait.src = '/assets/img/amyaaz-aumeer-portrait.webp'; portrait.onload = () => redraws.forEach((r) => r());
  const hotRings = {};
  function sign(id) {
    const s = ST[id]; if (!s.sign) return;
    const t = ctex(600, 800, (x, w, h) => {
      x.fillStyle = '#0f2b32'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(234,90,48,.8)'; x.lineWidth = 4; x.beginPath(); x.moveTo(24, 70); x.lineTo(24, 24); x.lineTo(70, 24); x.stroke();
      x.fillStyle = VERM; x.font = `500 30px ${MONO}`; x.textAlign = 'left'; x.fillText(s.n, 44, 90);
      let y = 170;
      if (id === 'about' && portrait.complete && portrait.naturalWidth) { const pw = 300, ph = 375; x.save(); x.beginPath(); x.rect(44, 120, pw, ph); x.clip(); x.filter = 'grayscale(1) contrast(1.05)'; x.drawImage(portrait, 44, 120, pw, ph); x.restore(); y = 560; }
      x.fillStyle = '#efe9dc'; x.font = `300 ${id === 'about' ? 84 : 104}px ${SERIF}`; const words = s.title.split(' '); words.forEach((wd, i) => { x.fillText(wd, 44, y + (id === 'about' ? 70 : 90) + i * (id === 'about' ? 78 : 96)); });
      x.fillStyle = 'rgba(236,231,218,.78)'; x.font = `italic 300 34px ${SERIF}`;
      const base = y + (id === 'about' ? 70 : 90) + words.length * (id === 'about' ? 78 : 96) + 10; wrap(x, s.sub, 44, base, 512, 42);
    });
    const g = new THREE.Group(); g.position.set(s.sign[0], 0, s.sign[1]); g.rotation.y = s.sign[2];
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.0), new THREE.MeshBasicMaterial({ map: t })); board.position.set(0, 1.55, 0.06); g.add(board);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.58, 2.08, 0.08), dark); frame.position.set(0, 1.55, 0); frame.castShadow = true; g.add(frame);
    for (const px of [-0.7, 0.7]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 0.06), dark); leg.position.set(px, 0.27, 0); leg.castShadow = true; g.add(leg); }
    const foot = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.04, 0.5), dark); foot.position.set(0, 0.02, 0); g.add(foot);
    scene.add(g);
    const dx = Math.sin(s.sign[2]), dz = Math.cos(s.sign[2]);
    solid(s.sign[0] - (Math.abs(dz) > .5 ? 0.85 : 0.2), s.sign[1] - (Math.abs(dx) > .5 ? 0.85 : 0.2), s.sign[0] + (Math.abs(dz) > .5 ? 0.85 : 0.2), s.sign[1] + (Math.abs(dx) > .5 ? 0.85 : 0.2));
  }
  function wrap(x, text, px, py, mw, lh) { const ws = text.split(' '); let line = ''; let y = py; ws.forEach((w) => { const t = line + w + ' '; if (x.measureText(t).width > mw && line) { x.fillText(line, px, y); line = w + ' '; y += lh; } else line = t; }); x.fillText(line, px, y); }
  ORDER.forEach(sign);
  // floor rings
  const ringG = new THREE.RingGeometry(0.42, 0.52, 40);
  HOT.forEach((h) => {
    const r = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: 0xea5a30, transparent: true, opacity: 0.8, side: THREE.DoubleSide, fog: false })); r.rotation.x = -Math.PI / 2; r.position.set(h.x, 0.04, h.z); scene.add(r); hotRings[h.id] = r;
  });

  /* pinball machine, real size 0.75 x 1.5 m */
  (function machine() {
    const g = new THREE.Group(); g.position.set(-7.6, 0, -32.6); g.rotation.y = Math.PI / 2;
    const bodyM = M(0x0b2227, { roughness: 0.5, metalness: 0.3 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.85, 1.5), bodyM); b.position.set(0, 0.45, 0); b.castShadow = true; g.add(b);
    const top = ctex(300, 600, (x, w, h) => { const gr = x.createRadialGradient(150, 250, 20, 150, 300, 380); gr.addColorStop(0, '#14424b'); gr.addColorStop(1, '#091d22'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = VERM; for (const [px, py, r] of [[80, 150, 22], [220, 150, 22], [150, 90, 16], [150, 240, 10], [110, 290, 10], [190, 290, 10], [60, 380, 16], [240, 380, 16], [150, 430, 18]]) { x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); } x.strokeStyle = '#c8a463'; x.lineWidth = 6; x.beginPath(); x.moveTo(10, 480); x.lineTo(10, 140); x.arc(150, 140, 140, Math.PI, 0); x.lineTo(290, 480); x.stroke(); });
    const play = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.4), new THREE.MeshStandardMaterial({ map: top, roughness: 0.3, emissive: 0x0a2a30, emissiveIntensity: 0.7 })); play.rotation.x = -Math.PI / 2 + 0.12; play.position.set(0, 0.88, 0); g.add(play);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.7, 0.12), bodyM); back.position.set(0, 1.3, -0.7); back.castShadow = true; g.add(back);
    const bb = ctex(300, 160, (x, w, h) => { x.fillStyle = '#0f2b32'; x.fillRect(0, 0, w, h); x.fillStyle = '#efe9dc'; x.font = `300 52px ${SERIF}`; x.fillText('Amyaaz', 16, 70); x.fillText('Aumeer', 16, 128); x.fillStyle = VERM; x.font = `500 18px ${MONO}`; x.fillText('000000', 200, 40); });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.55), new THREE.MeshBasicMaterial({ map: bb })); face.position.set(0, 1.3, -0.63); face.rotation.y = 0; g.add(face);
    g.rotation.y = Math.PI / 2; scene.add(g); solid(-8.1, -33.4, -7.0, -31.8);
  })();

  /* ---------------------------------------------------------- courtyard + Rabita pitch */
  const turfTex = ctex(1024, 1640, (x, w, h) => {
    x.fillStyle = '#2f6a4d'; x.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.04)'; x.fillRect(0, i * (h / 16), w, h / 16); } speckle(x, w, h, 9000, ['#2a6046', '#35765a', '#27583f'], 2);
    const sx = w / 20, sz = h / 32; x.strokeStyle = 'rgba(255,255,255,.92)'; x.lineWidth = 7; x.strokeRect(10, 10, w - 20, h - 20);
    x.beginPath(); x.moveTo(10, h / 2); x.lineTo(w - 10, h / 2); x.stroke(); x.beginPath(); x.arc(w / 2, h / 2, 3 * sx, 0, 7); x.stroke();
    for (const top of [true, false]) { const y0 = top ? 10 : h - 10, dir = top ? 1 : -1; x.strokeRect(w / 2 - 5 * sx, top ? y0 : y0 - 5 * sz, 10 * sx, 5 * sz); }
    x.strokeStyle = 'rgba(234,90,48,.95)'; x.lineWidth = 6; x.setLineDash([22, 14]); const zw = 14 * sx, zl = 20 * sz; x.strokeRect(w / 2 - zw / 2, h / 2 - zl / 2, zw, zl); x.setLineDash([]);
  });
  (function courtyard() {
    const cobble = ctex(512, 512, (x, w, h) => { x.fillStyle = '#8b8068'; x.fillRect(0, 0, w, h); speckle(x, w, h, 5000, ['#7a705a', '#9a8f76', '#6f6650'], 3); }, [10, 14]);
    const cy = new THREE.Mesh(new THREE.PlaneGeometry(52, 58), new THREE.MeshStandardMaterial({ map: cobble, roughness: 0.95 })); cy.rotation.x = -Math.PI / 2; cy.position.set(0, 0.0, -63); cy.receiveShadow = true; scene.add(cy);
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(20, 32), new THREE.MeshStandardMaterial({ map: turfTex, roughness: 1 })); pitch.rotation.x = -Math.PI / 2; pitch.position.set(0, 0.03, -62); pitch.receiveShadow = true; scene.add(pitch);
    // perimeter: walls, arcade columns, lit windows
    wallZ(-34, -92, -26, 0.4, 5.0, plaster); wallZ(-34, -92, 26, 0.4, 5.0, plaster);
    wallX(-26, -9, -34, 0.3, 5.2, plaster); wallX(9, 26, -34, 0.3, 5.2, plaster);
    wallX(-32.2, -2.6, -92, 0.4, 4.6, plaster); wallX(2.6, 32.2, -92, 0.4, 4.6, plaster); box(5.2, 1.0, 0.4, plaster, 0, 4.1, -92);
    for (const sx of [-1, 1]) {
      const rb = box(3.4, 0.25, 55, dark, sx * 24.4, 3.6, -62); rb.castShadow = true;
      for (let i = 0; i < 14; i++) {
        const z = -37.5 - i * 3.9; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 3.5, 14), plaster); add(c, sx * 22.8, 1.75, z); solid(sx * 22.8 - 0.22, z - 0.22, sx * 22.8 + 0.22, z + 0.22);
        const w = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.2), glass); w.position.set(sx * 25.78, 1.9, z - 1.95); w.rotation.y = -sx * Math.PI / 2; scene.add(w);
      }
    }
    // goals 3 m x 2 m
    for (const z of [-46, -78]) { for (const x of [-1.5, 1.5]) box(0.08, 2, 0.08, M(0xffffff), x, 1, z); box(3.08, 0.08, 0.08, M(0xffffff), 0, 2, z); box(3, 2, 0.02, M(0xffffff, { transparent: true, opacity: 0.16 }), 0, 1, z + (z < -62 ? -0.8 : 0.8)); }
    // players: 4v4 plus keepers; supporters on the sidelines
    const A = [[-3, -58], [3, -56], [-4, -64], [2, -66], [0, -49]], B = [[-2, -60], [4, -62], [-3, -70], [3, -72], [0, -75]];
    A.forEach(([x, z], i) => person(x, z, rnd(0, 6.28), 0xea5a30, 1.72, i % 2)); B.forEach(([x, z], i) => person(x, z, rnd(0, 6.28), 0x2a5a63, 1.72, (i + 1) % 2));
    for (let i = 0; i < 11; i++) { person(-12.4 + rnd(-.6, .6), -48 - i * 2.7 + rnd(-.5, .5), Math.PI / 2 + rnd(-.3, .3), pick(SHIRTS), rnd(1.55, 1.85)); person(12.6 + rnd(-.6, .6), -49 - i * 2.9 + rnd(-.5, .5), -Math.PI / 2 + rnd(-.3, .3), pick(SHIRTS), rnd(1.55, 1.85)); }
    // dimension lines (32 m and the 20 m zone), standing labels
    function dim(x1, z1, x2, z2, text, rot) {
      const len = Math.hypot(x2 - x1, z2 - z1); const l = new THREE.Mesh(new THREE.BoxGeometry(len, 0.02, 0.07), new THREE.MeshBasicMaterial({ color: 0xefe9dc })); l.position.set((x1 + x2) / 2, 0.07, (z1 + z2) / 2); l.rotation.y = -Math.atan2(z2 - z1, x2 - x1); scene.add(l);
      for (const [x, z] of [[x1, z1], [x2, z2]]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.9), new THREE.MeshBasicMaterial({ color: 0xefe9dc })); e.position.set(x, 0.07, z); e.rotation.y = -Math.atan2(z2 - z1, x2 - x1); scene.add(e); }
      const t = ctex(256, 96, (x, w, h) => { x.fillStyle = '#efe9dc'; x.font = `500 54px ${MONO}`; x.textAlign = 'center'; x.fillText(text, w / 2, 66); });
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.98), new THREE.MeshBasicMaterial({ map: t, transparent: true })); lab.rotation.x = -Math.PI / 2; lab.rotation.z = rot; lab.position.set((x1 + x2) / 2 + (rot ? 0 : 0), 0.08, (z1 + z2) / 2); scene.add(lab);
    }
    dim(-11.2, -78, -11.2, -46, '32 m', -Math.PI / 2);
    dim(11.2, -72, 11.2, -52, '20 m zone', -Math.PI / 2);
    // banner
    const bn = ctex(1400, 220, (x, w, h) => { x.fillStyle = '#0f2b32'; x.fillRect(0, 0, w, h); x.fillStyle = '#efe9dc'; x.font = `300 120px ${SERIF}`; x.fillText('Rabita Football Tournament', 40, 150); });
    const b = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.26), new THREE.MeshBasicMaterial({ map: bn })); b.position.set(0, 3.3, -91.7); scene.add(b);
    for (const [x, z] of [[-12.5, -45], [12.5, -45], [-12.5, -79], [12.5, -79]]) { box(0.08, 2.6, 0.08, dark, x, 1.3, z); }
    for (const x of [-1, 1]) { const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 3.4, 10), wood); add(tr, x * 19, 1.7, -38.5); add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.9, 1), M(0x2a5a3d, { roughness: 1 })), x * 19, 4.4, -38.5); solid(x * 19 - 0.3, -38.8, x * 19 + 0.3, -38.2); }
  })();

  /* ---------------------------------------------------------- fairground (Oasis) */
  (function fair() {
    const gr = ctex(256, 256, (x, w, h) => { x.fillStyle = '#7e6a48'; x.fillRect(0, 0, w, h); speckle(x, w, h, 3000, ['#6d5b3d', '#8e7a56', '#5f4f35'], 2); }, [20, 18]);
    const fp = new THREE.Mesh(new THREE.PlaneGeometry(64, 52), new THREE.MeshStandardMaterial({ map: gr, roughness: 1 })); fp.rotation.x = -Math.PI / 2; fp.position.set(0, 0.0, -116.5); fp.receiveShadow = true; scene.add(fp);
    const fence = M(0x6b4f33, { roughness: 0.9 });
    wallZ(-92, -142, -32, 0.3, 2.2, fence); wallZ(-92, -142, 32, 0.3, 2.2, fence); wallX(-32, 32, -142, 0.3, 2.2, fence);
    // gate
    for (const x of [-2.6, 2.6]) box(0.4, 5.4, 0.4, dark, x, 2.7, -92); box(5.8, 0.9, 0.3, dark, 0, 5.0, -92.05);
    const gt = ctex(1200, 200, (x, w, h) => { x.fillStyle = '#ea5a30'; x.fillRect(0, 0, w, h); x.fillStyle = '#0c1f24'; x.font = `300 140px ${SERIF}`; x.textAlign = 'center'; x.fillText('Oasis Fair', w / 2, 150); });
    const gb = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.93), new THREE.MeshBasicMaterial({ map: gt })); gb.position.set(0, 5.0, -91.88); scene.add(gb);
    // stalls
    const AW = [0xea5a30, 0xefe9dc, 0x2a5a63, 0xc8a463];
    for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) {
      const z = -99 - i * 4.6, x = sx * 7.6; const c = AW[(i + (sx > 0 ? 1 : 0)) % 4];
      box(3.2, 0.95, 2.2, wood, x, 0.48, z); box(0.1, 2.4, 0.1, dark, x - sx * 1.5, 1.2, z - 1.1); box(0.1, 2.4, 0.1, dark, x - sx * 1.5, 1.2, z + 1.1);
      const aw = box(3.4, 0.08, 2.6, M(c, { roughness: 0.9 }), x - sx * 0.2, 2.45, z); aw.rotation.z = -sx * 0.16; solid(x - 1.7, z - 1.2, x + 1.7, z + 1.2);
      person(x + sx * -2.1, z + rnd(-.6, .6), sx > 0 ? -Math.PI / 2 : Math.PI / 2, pick(SHIRTS), rnd(1.55, 1.85));
    }
    // marquees
    for (const sx of [-1, 1]) {
      const x = sx * 22, z = -108; const walls = M(0xf1ead9, { roughness: 1, side: THREE.DoubleSide });
      box(10, 2.6, 14, walls, x, 1.3, z); const roof = new THREE.Mesh(new THREE.ConeGeometry(9, 3.2, 4), M(sx > 0 ? 0xf1ead9 : 0x2a5a63, { roughness: 1 })); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 1.4); add(roof, x, 4.2, z); solid(x - 5, z - 7, x + 5, z + 7);
      const door = box(0.1, 2.0, 3, dark, x - sx * 5.02, 1.0, z);
    }
    // stage
    box(14, 1, 6, wood, 0, 0.5, -136); solid(-7, -139, 7, -133);
    const stg = ctex(1400, 440, (x, w, h) => { x.fillStyle = '#0f2b32'; x.fillRect(0, 0, w, h); x.fillStyle = '#ea5a30'; x.font = `300 230px ${SERIF}`; x.textAlign = 'center'; x.fillText('Oasis Fair', w / 2, 270); x.fillStyle = '#efe9dc'; x.font = `500 38px ${MONO}`; x.fillText('MAIN STAGE', w / 2, 370); });
    const sb = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.77), new THREE.MeshBasicMaterial({ map: stg })); sb.position.set(0, 4.2, -138.8); scene.add(sb); box(12.4, 0.3, 0.2, dark, 0, 6.2, -138.85);
    // string lights: catenary lines of small bulbs
    const bulbG = new THREE.SphereGeometry(0.07, 8, 6); const N = 60; const inst = new THREE.InstancedMesh(bulbG, glowM, N * 4); let k = 0; const m4 = new THREE.Matrix4();
    for (const z of [-100, -112, -124, -134]) { for (let i = 0; i < N; i++) { const t = i / (N - 1); const x = lerp(-30, 30, t), y = 4.8 - Math.sin(t * Math.PI * 6) * 0 - 0.9 * Math.pow(Math.sin((t * 6 % 1) * Math.PI), 1); m4.setPosition(x, y, z); inst.setMatrixAt(k++, m4); } }
    scene.add(inst);
    for (const z of [-100, -112, -124, -134]) for (const x of [-30, -15, 0, 15, 30]) box(0.1, 5, 0.1, dark, x, 2.5, z);
    for (let i = 0; i < 22; i++) person(rnd(-4, 4), -96 - Math.random() * 34, rnd(0, 6.28), pick(SHIRTS), rnd(1.5, 1.88));
    for (const [l, z] of [[0xffd9a8, -104], [0xffd9a8, -118]]) { const p = new THREE.PointLight(l, 18, 30, 1.6); p.position.set(0, 4.2, z); scene.add(p); lampL.push(p); }
  })();

  /* ---------------------------------------------------------- player, input, camera */
  const P = { x: 0, z: 8, yaw: 0, pitch: 0, vx: 0, vz: 0, walked: 0, bob: 0 };
  const keys = {}; const stick = { x: 0, y: 0 }; let touchLook = null, drag = null;
  let tour = { on: false, i: 0, t: 0, phase: 'walk', dwell: 0 }, manual = true, introOn = true, started = false;
  function resolve() {
    for (let k = 0; k < 2; k++) for (let i = 0; i < blockers.length; i++) {
      const b = blockers[i]; const cx = clamp(P.x, b.x1, b.x2), cz = clamp(P.z, b.z1, b.z2); let dx = P.x - cx, dz = P.z - cz; const d = Math.hypot(dx, dz);
      if (d < PR) { if (d < 1e-5) { const ex = Math.min(P.x - b.x1, b.x2 - P.x), ez = Math.min(P.z - b.z1, b.z2 - P.z); if (ex < ez) P.x += (P.x - b.x1 < b.x2 - P.x ? -1 : 1) * (ex + PR); else P.z += (P.z - b.z1 < b.z2 - P.z ? -1 : 1) * (ez + PR); } else { P.x = cx + dx / d * PR; P.z = cz + dz / d * PR; } }
    }
  }
  function cancelTour() { if (tour.on) { tour.on = false; manual = true; setModeLabel(); } }
  window.addEventListener('keydown', (e) => { if (e.target && /input|textarea|select/i.test(e.target.tagName)) return; const k = e.key.toLowerCase(); keys[k] = true; if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'q', 'e'].includes(k)) { if (introOn) return; cancelTour(); } if (k === 'e' || k === 'enter') triggerPrompt(); if (['arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault(); if (k === 'escape') closePanel(); });
  window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener('pointerdown', (e) => { if (introOn) return; cancelTour(); const r = canvas.getBoundingClientRect(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { canvas.setPointerCapture(e.pointerId); } catch (x) { } });
  canvas.addEventListener('pointermove', (e) => { if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; P.yaw -= dx * 0.0042; P.pitch = clamp(P.pitch - dy * 0.0036, -1.2, 1.2); });
  const endDrag = (e) => { if (drag && drag.id === e.pointerId) drag = null; };
  canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
  const stickEl = document.getElementById('wd-stick'); let sid = null, sbox = null;
  if (stickEl) {
    const knob = $('i', stickEl);
    stickEl.addEventListener('pointerdown', (e) => { cancelTour(); sid = e.pointerId; sbox = stickEl.getBoundingClientRect(); stickEl.setPointerCapture(e.pointerId); mv(e); });
    const mv = (e) => { const cx = sbox.left + sbox.width / 2, cy = sbox.top + sbox.height / 2; let dx = (e.clientX - cx) / (sbox.width / 2), dy = (e.clientY - cy) / (sbox.height / 2); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } stick.x = dx; stick.y = dy; knob.style.transform = `translate(${dx * 28}px,${dy * 28}px)`; };
    stickEl.addEventListener('pointermove', (e) => { if (e.pointerId === sid) mv(e); });
    const up = (e) => { if (e.pointerId === sid) { sid = null; stick.x = stick.y = 0; knob.style.transform = ''; } };
    stickEl.addEventListener('pointerup', up); stickEl.addEventListener('pointercancel', up);
  }

  /* ---------------------------------------------------------- panels and prompt */
  const panels = {}; $$('.pb-p').forEach((p) => { panels[p.getAttribute('data-sec')] = p; });
  const chips = $$('.pb-chips button'); let current = null, nearId = null;
  const prompt = document.getElementById('wd-prompt');
  function openSec(id) {
    if (!panels[id]) return;
    Object.keys(panels).forEach((k) => panels[k].classList.toggle('on', k === id)); panels[id].scrollTop = 0; current = id;
    chips.forEach((c) => c.classList.toggle('on', c.getAttribute('data-open') === id)); html.classList.add('pb-open'); html.setAttribute('data-pb-sec', id);
    const fr = $('iframe[data-src]', panels[id]); if (fr && !fr.getAttribute('src')) fr.setAttribute('src', fr.getAttribute('data-src'));
    if (id === 'reach') { reachGo = true; reachStart = performance.now() / 1000; }
  }
  function closePanel() { current = null; Object.keys(panels).forEach((k) => panels[k].classList.remove('on')); chips.forEach((c) => c.classList.remove('on')); html.classList.remove('pb-open'); html.removeAttribute('data-pb-sec'); }
  function triggerPrompt() { if (nearId && !introOn) openSec(nearId); }
  prompt.addEventListener('click', triggerPrompt);
  $$('.pb-x').forEach((x) => x.addEventListener('click', closePanel));
  function teleport(id) {
    cancelTour(); const s = ST[id]; tp = { fromX: P.x, fromZ: P.z, toX: s.at[0], toZ: s.at[1], fromYaw: P.yaw, toYaw: yawTo(s.at[0], s.at[1], s.look[0], s.look[1]), toPitch: s.pitch || 0, t: 0, id };
  }
  let tp = null;
  chips.forEach((c) => c.addEventListener('click', () => teleport(c.getAttribute('data-open'))));
  const modeBtn = document.getElementById('pb-mode'), hint = document.getElementById('pb-hint');
  function setModeLabel() { modeBtn.textContent = tour.on ? 'Tour' : 'Explore'; hint.textContent = tour.on ? 'Guided walk. Move to take over.' : 'Drag to look. W A S D to walk. E to open.'; html.classList.toggle('pb-play', !tour.on); }
  function startTour() { tour = { on: true, i: 0, t: 0, phase: 'walk', dwell: 0 }; manual = false; P.x = 0; P.z = 8; P.yaw = 0; P.pitch = 0; closePanel(); setModeLabel(); }
  modeBtn.addEventListener('click', () => { if (tour.on) cancelTour(); else startTour(); });

  function updateTour(dt) {
    const wp = TOUR[tour.i]; if (!wp) { tour.on = false; manual = true; setModeLabel(); return; }
    let tx, tz, ly, lp = 0;
    if (wp.id) { const s = ST[wp.id]; tx = s.at[0]; tz = s.at[1]; ly = yawTo(tx, tz, s.look[0], s.look[1]); lp = s.pitch || 0; } else { tx = wp.p[0]; tz = wp.p[1]; if (wp.look) { ly = yawTo(tx, tz, wp.look[0], wp.look[1]); } }
    const dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz);
    if (tour.phase === 'walk') {
      const sp = d > 0.05 ? Math.min(d / dt, WALK * 1.05) : 0; if (d > 0.05) { P.x += dx / d * sp * dt; P.z += dz / d * sp * dt; P.walked += sp * dt; P.bob += sp * dt * 2.4; }
      const near = d < 4 && ly !== undefined; const hy = d > 0.3 ? yawTo(P.x, P.z, tx, tz) : P.yaw; const want = near ? ly : hy;
      P.yaw += angDiff(P.yaw, want) * (1 - Math.exp(-dt * 2.6)); P.pitch += ((near ? lp : 0) - P.pitch) * (1 - Math.exp(-dt * 2.2));
      if (d < 0.08) { tour.phase = 'dwell'; tour.dwell = wp.dwell || 0.01; if (wp.id && !wp.noPanel) openSec(wp.id); else if (wp.id === 'pinball') { /* look only */ } }
    } else {
      if (ly !== undefined) P.yaw += angDiff(P.yaw, ly) * (1 - Math.exp(-dt * 3)); P.pitch += (lp - P.pitch) * (1 - Math.exp(-dt * 3));
      tour.dwell -= dt; if (tour.dwell <= 0) { if (wp.id === 'contact') { tour.on = false; manual = true; setModeLabel(); return; } if (current) closePanel(); tour.i++; tour.phase = 'walk'; }
    }
  }

  /* ---------------------------------------------------------- intro (the drop) */
  const intro = document.getElementById('pb-intro'), svg = document.getElementById('pi-svg');
  const eDrop = document.getElementById('pi-drop'), eBlob = document.getElementById('pi-blob'), eRing = document.getElementById('pi-ring'), eClip = document.getElementById('pi-clipc'), eA = document.getElementById('pi-A'), eBits = document.getElementById('pi-bits');
  const bits = []; for (let i = 0; i < 18; i++) { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); eBits.appendChild(c); bits.push({ c, a: (i / 18) * Math.PI * 2 + (Math.random() - .5) * .3, v: 230 + Math.random() * 260, r: 10 + Math.random() * 20 }); }
  let t0 = performance.now() + 150, skipT = -1, seen = false, forceT = null;
  try { seen = sessionStorage.getItem('wd-seen') === '1'; } catch (e) { }
  if (/[?&]nointro/.test(qs)) seen = true; if (/[?&]intro/.test(qs)) seen = false;
  document.getElementById('pb-skip').addEventListener('click', () => { if (skipT < 0) skipT = performance.now(); });
  intro.addEventListener('click', () => { if (skipT < 0) skipT = performance.now(); });
  function introFrame(tt) {
    const IMP = 1.05;
    if (tt < IMP) { const p = easeIn((tt - 0.35) / (IMP - 0.35)); eDrop.setAttribute('cy', lerp(-80, 515, p)); eDrop.setAttribute('ry', lerp(30, 46, p)); eDrop.setAttribute('rx', lerp(16, 13, p)); eDrop.style.display = tt < 0.35 ? 'none' : ''; } else eDrop.style.display = 'none';
    const s = tt - IMP;
    if (s >= 0) {
      eBlob.setAttribute('r', easeOut(s / 0.6) * 200 * (1 - easeIO((tt - 1.65) / 0.65)));
      bits.forEach((b) => { const k = clamp(s / 1.0, 0, 1); const d = b.v * (1 - Math.pow(1 - k, 2)); b.c.setAttribute('cx', 500 + Math.cos(b.a) * d); b.c.setAttribute('cy', 520 + Math.sin(b.a) * d + 182 * k * k); b.c.setAttribute('r', Math.max(0, b.r * (1 - k * .9))); });
      eRing.setAttribute('r', easeOut(s / 1.0) * 360); eRing.setAttribute('opacity', (1 - clamp(s / 1.0, 0, 1)) * .8);
    }
    eClip.setAttribute('r', tt > 1.35 ? easeOut((tt - 1.35) / 0.85) * 340 : 0);
    eA.setAttribute('transform', `translate(500 520) scale(${3 * (1 + Math.sin(clamp(tt - 2.2, 0, 1) * Math.PI) * 0.035)}) translate(-100 -97)`);
    const hf = clamp((tt - 2.9) / 1.0, 0, 1);
    intro.style.background = `rgba(6,19,23,${1 - hf})`; svg.style.opacity = String(1 - easeIn(hf)); svg.style.transform = `scale(${1 + hf * 0.5})`;
    canvas.style.opacity = String(clamp((tt - 2.6) / 1.0, 0, 1));
    if (tt > 3.95) endIntro();
  }
  function endIntro() { if (!introOn) return; introOn = false; intro.style.display = 'none'; canvas.style.opacity = '1'; html.classList.add('pb-ready'); try { sessionStorage.setItem('wd-seen', '1'); } catch (e) { } setTimeout(() => { if (!started) { started = true; if (!/[?&]explore/.test(qs)) startTour(); else { manual = true; setModeLabel(); } } }, 500); }
  if (seen) { introOn = false; intro.style.display = 'none'; canvas.style.opacity = '1'; html.classList.add('pb-ready'); setTimeout(() => { started = true; if (!/[?&]explore/.test(qs)) startTour(); else setModeLabel(); }, 300); } else canvas.style.opacity = '0';
  setModeLabel();

  /* ---------------------------------------------------------- loop */
  function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < 0.8 ? 78 : 68; cam.updateProjectionMatrix(); }
  window.addEventListener('resize', resize); resize();
  const distEl = document.getElementById('wd-dist');
  let last = performance.now(), raf = 0, nowS = 0, lastDist = -1;
  function frame(tm) {
    raf = requestAnimationFrame(frame);
    const dt = clamp((tm - last) / 1000, 0, 0.05); last = tm; nowS += dt;
    if (introOn) { let tt = forceT !== null ? forceT : (tm - t0) / 1000; if (skipT >= 0) tt = Math.max(tt, 2.9 + (tm - skipT) / 1000 * 1.6); if (tt >= 0) introFrame(tt); }
    if (!introOn || tm > t0) {
      if (tp) {
        tp.t += dt / 1.6; const e = easeIO(tp.t); P.x = lerp(tp.fromX, tp.toX, e); P.z = lerp(tp.fromZ, tp.toZ, e); P.yaw = tp.fromYaw + angDiff(tp.fromYaw, tp.toYaw) * e; P.pitch += (tp.toPitch - P.pitch) * 0.1; P.bob += dt * 3;
        if (tp.t >= 1) { const id = tp.id; tp = null; openSec(id); }
      } else if (tour.on && !introOn) updateTour(dt);
      else if (!introOn) {
        const fx = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0) + stick.x, fz = (keys['w'] || keys['arrowup'] ? 1 : 0) - (keys['s'] || keys['arrowdown'] ? 1 : 0) - stick.y;
        if (keys['q']) P.yaw += dt * 1.6; if (keys['e'] && false) P.yaw -= dt * 1.6;
        const sp = (keys['shift'] ? RUN : WALK); const l = Math.hypot(fx, fz) || 1; const want = Math.min(1, Math.hypot(fx, fz));
        const dirx = (fx * Math.cos(P.yaw) - fz * Math.sin(P.yaw)) / l, dirz = (-fx * Math.sin(P.yaw) - fz * Math.cos(P.yaw)) / l;
        const k = 1 - Math.exp(-dt * 9); P.vx += (dirx * sp * want - P.vx) * k; P.vz += (dirz * sp * want - P.vz) * k;
        const mvx = P.vx * dt, mvz = P.vz * dt; P.x += mvx; P.z += mvz; const step = Math.hypot(mvx, mvz); P.walked += step; P.bob += step * 2.4; resolve();
      }
      P.x = clamp(P.x, -31, 31); if (!tour.on) resolve();
    }
    // nearest hotspot prompt
    let best = null, bd = 99; HOT.forEach((h) => { const d = Math.hypot(P.x - h.x, P.z - h.z); if (d < h.r && d < bd) { bd = d; best = h.id; } });
    if (best !== nearId) { nearId = best; if (nearId && !tour.on && !introOn && current !== nearId) { prompt.hidden = false; prompt.textContent = 'Open ' + ST[nearId].title + '  (E)'; } else prompt.hidden = true; }
    if (current && !tour.on && !tp && current !== 'contact') { const h = HOT.find((x) => x.id === current); if (h && Math.hypot(P.x - h.x, P.z - h.z) > 9) closePanel(); }
    if (nearId && tour.on) prompt.hidden = true;
    HOT.forEach((h) => { const r = hotRings[h.id]; const on = current === h.id; r.material.opacity = on ? 1 : 0.55 + Math.sin(nowS * 3 + h.x) * 0.25; r.scale.setScalar(on ? 1.25 : 1 + Math.sin(nowS * 3 + h.z) * 0.06); });
    if (reachGo) { reachP = clamp((performance.now() / 1000 - reachStart) / 3.4, 0, 1); drawMap(); if (reachP >= 1) reachGo = false; }
    const dm = Math.round(P.walked); if (dm !== lastDist && distEl) { lastDist = dm; distEl.textContent = dm + ' m walked'; }
    const bob = Math.sin(P.bob) * 0.025 * (Math.hypot(P.vx, P.vz) > 0.2 || tour.on ? 1 : 0.3);
    cam.position.set(P.x, EYE + bob, P.z); cam.rotation.set(P.pitch, P.yaw, Math.sin(P.bob * 0.5) * 0.002);
    if (skyM) skyM.position.copy(cam.position); sun.target.position.set(P.x, 0, P.z); sun.position.set(P.x - 40, 26, P.z + 34);
    renderer.render(scene, cam);
  }
  raf = requestAnimationFrame(frame);

  document.fonts && document.fonts.load && Promise.all([document.fonts.load(`300 60px ${SERIF}`), document.fonts.load(`italic 300 30px ${SERIF}`), document.fonts.load(`500 20px ${MONO}`)]).then(() => { redraws.forEach((r) => r()); drawMap(); }).catch(() => { });
  window.__wd = { tp: teleport, skip() { endIntro(); }, forceT(v) { forceT = v; }, state() { return { x: P.x, z: P.z, yaw: P.yaw, tour: tour.on, i: tour.i, current, walked: P.walked, introOn, blockers: blockers.length }; }, startTour, setPos(x, z, yaw, pitch) { cancelTour(); P.x = x; P.z = z; P.yaw = yaw || 0; P.pitch = pitch || 0; } };
  return () => { cancelAnimationFrame(raf); clearInterval(clockT); window.removeEventListener('resize', resize); };
}
