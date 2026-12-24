import * as THREE from 'three';

/* One desk, rendered once per light source. The page adds the lights together for whatever hour it is in Mauritius. */
const N = 55, SRC = '/assets/desk/';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

/* h in hours. Sunrise about 5:30, sunset about 18:50 in December */
function light(h) {
  const up = sm(5.4, 6.3, h) * (1 - sm(18.1, 18.9, h)), am = up * (1 - sm(9.4, 10.6, h)), pm = up * sm(14.3, 15.5, h), noon = up * sm(9.4, 10.6, h) * (1 - sm(14.3, 15.5, h));
  const day = sm(4.9, 7.2, h) * (1 - sm(17.6, 19.5, h)), lamp = 1 - sm(5.0, 6.0, h) * (1 - sm(18.0, 19.0, h));
  return {
    am: mix3([1.35, .74, .36], [1.18, .98, .74], sm(5.8, 9, h)).map((v) => v * am * lerp(.75, 1.05, sm(5.6, 8, h))), noon: [1.12, 1.06, .93].map((v) => v * noon), pm: mix3([1.2, .98, .70], [1.42, .66, .27], sm(15.5, 18.3, h)).map((v) => v * pm * lerp(1.05, .82, sm(16, 18.4, h))),
    sky: mix3([.40, .42, .42], [.40, .33, .29], Math.max(1 - sm(5.5, 7.5, h), sm(16.8, 18.6, h))).map((v) => v * Math.max(day, .02)), lamp: [1.30, .80, .40].map((v) => v * lamp), el: h < 12 ? sm(5.5, 12, h) : 1 - sm(12, 18.8, h), side: h < 12 ? -1 : 1,
  };
}
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const FRAG = `
precision highp float; varying vec2 vUv;
uniform sampler2D s0, s1, k0, k1, l0, l1, u0, u1, G; uniform float m; uniform vec3 cS, cK, cL, cU; uniform vec4 V; uniform vec2 R; uniform float T, el, side;
vec3 L(sampler2D a, sampler2D b, vec2 u){ vec3 c = mix(texture2D(a, u).rgb, texture2D(b, u).rgb, m); return c*c*(c*.3 + .7)*2.; }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
/* window bars and palm leaves, thrown long when the sun is low */
float gobo(vec2 p){
  float st = mix(1.55, .95, el); vec2 q = vec2((p.x*side)/st, p.y); float a = mix(.34, .10, el); q = mat2(cos(a), -sin(a), sin(a), cos(a))*q;
  float soft = mix(.10, .05, el);
  float bars = smoothstep(.10 + soft, .10 - soft, abs(q.x + 1.7))*.9; bars = max(bars, smoothstep(.10 + soft, .10 - soft, abs(q.y - 1.2))*.9);
  float w1 = sin(T*.55 + q.y*.35)*.05 + sin(T*1.3 + q.x*.8)*.018, w2 = sin(T*.43 + 1.7 + q.y*.3)*.07 + sin(T*1.05 + q.x*.6)*.022;
  vec2 g1 = (q + vec2(2.2 + w1*3., -.5 + w1))/vec2(12., 12.) + .5, g2 = (vec2(-q.x, q.y) + vec2(4.6 + w2*3., 1.2 - w2))/vec2(13., 13.) + .5;
  float leaf = max(texture2D(G, g1).r, texture2D(G, g2).r*.85);
  return (1. - bars*.92)*(1. - leaf*.74);
}
void main(){
  vec2 u = vUv*V.xy + V.zw; vec2 uc = clamp(u, .001, .999); vec2 p = (u - .5)*vec2(16., 9.);
  float sun = gobo(p); vec3 c = L(k0, k1, uc)*cK + L(l0, l1, uc)*cL + (L(s0, s1, uc)*cS + L(u0, u1, uc)*cU)*sun;
  c = 1. - exp(-c*1.12); c = pow(c, vec3(1./2.2)); c = mix(c, c*c*(3. - 2.*c), .42); float vg = length((vUv - .5)*vec2(1.05, .95)); c *= 1. - .34*smoothstep(.38, .82, vg);
  float of = max(max(-u.y, u.y - 1.), 0.); c *= smoothstep(.16, 0., of); c += (h2(vUv*R + fract(T)) - .5)*.016; gl_FragColor = vec4(c, 1.);
}`;

function leaves() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.filter = 'blur(5px)'; g.fillStyle = '#fff'; g.strokeStyle = '#fff';
  const frond = (x, y, a, len, bend, seed) => { let px = x, py = y, an = a; const n = 26; for (let i = 0; i < n; i++) { const t = i / n, st = len / n; an += bend / n * (1 + t); const nx = px + Math.cos(an) * st, ny = py + Math.sin(an) * st; g.lineWidth = 6 * (1 - t) + 1.5; g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke(); px = nx; py = ny; if (i < 4) continue; const L = len * .36 * Math.sin(Math.PI * Math.min(1, t * .92 + .10)) * (.86 + .28 * Math.abs(Math.sin(i * 12.9 + seed))); for (const s of [-1, 1]) { const la = an + s * (1.12 - t * .62) + Math.sin(i * 7.1 + seed * 3) * .07, mx = px + Math.cos(la) * L * .5, my = py + Math.sin(la) * L * .5, ex = px + Math.cos(la + s * .16) * L, ey = py + Math.sin(la + s * .16) * L, w = 13 * (1 - t * .45), qx = -Math.sin(la) * w, qy = Math.cos(la) * w; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(mx + qx, my + qy, ex, ey); g.quadraticCurveTo(mx - qx, my - qy, px, py); g.fill(); } } };
  frond(40, 1000, -1.15, 640, .75, 1); frond(330, 1040, -1.75, 430, -.7, 7); return c;
}

export function start() {
  const root = document.getElementById('dk'), cv = document.getElementById('dk-c'), nowEl = document.getElementById('dk-now'), hr = document.getElementById('dk-hour'); if (!root) return () => { };
  const off = [], on = (t, e, f, o) => { t.addEventListener(e, f, o); off.push(() => t.removeEventListener(e, f, o)); }; const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const real = () => { const q = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'Indian/Mauritius', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).forEach((x) => { q[x.type] = +x.value; }); return q.hour * 60 + q.minute; };
  let picked = null; const forced = /[?&]h=([\d.]+)/.exec(location.search); if (forced) picked = +forced[1] * 60; hr.value = picked ?? real(); on(hr, 'input', () => { picked = +hr.value; });
  let R; try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); } catch (e) { cv.style.background = `#14160f url(${SRC}still.webp) 50% / cover`; root.classList.add('on'); return () => off.forEach((f) => f()); }
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true; const u = (v) => ({ value: v }), v3 = () => u(new THREE.Vector3());
  const gt = new THREE.CanvasTexture(leaves()); gt.colorSpace = THREE.NoColorSpace; gt.generateMipmaps = false; gt.minFilter = THREE.LinearFilter;
  const U = { s0: u(blank), s1: u(blank), u0: u(blank), u1: u(blank), k0: u(blank), k1: u(blank), l0: u(blank), l1: u(blank), G: u(gt), m: u(0), cS: v3(), cU: v3(), cK: v3(), cL: v3(), V: u(new THREE.Vector4(1, 1, 0, 0)), R: u(new THREE.Vector2()), T: u(0), el: u(1), side: u(1) };
  const scene = new THREE.Scene(), cam = new THREE.Camera(); scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U, depthTest: false })));
  let W, H, dpr = Math.min(devicePixelRatio || 1, 1.5), alive = true;
  const size = () => { W = document.documentElement.clientWidth; H = innerHeight; R.setPixelRatio(dpr); R.setSize(W, H, false); U.R.value.set(W, H); }; size(); on(window, 'resize', size);

  const sets = {}, dir = SRC + (Math.min(W, H) < 620 ? 's/' : 'f/');
  const tex = async (url) => { const b = await createImageBitmap(await (await fetch(url)).blob(), { imageOrientation: 'flipY' }); const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; R.initTexture(t); return t; };
  const need = (g) => { if (sets[g]) return sets[g]; const s = sets[g] = { f: [], hi: [], n: 0 }; (async () => { const q = [0, 54, 27, 13, 40, 6, 20, 33, 47, ...Array.from({ length: N }, (_, i) => i)].filter((v, i, a) => a.indexOf(v) === i); const run = async () => { while (q.length && alive) { const i = q.shift(); try { s.f[i] = await tex(`${dir}${g}_${String(i).padStart(2, '0')}.webp`); s.n++; } catch (e) { } } }; await Promise.all([run(), run(), run()]); for (const i of [0, 1]) if (alive) s.hi[i] = await tex(`${SRC}hi/${g}_0${i}.webp`).catch(() => null); })(); return s; };
  const drop = (g) => { const s = sets[g]; if (!s) return; [...s.f, ...s.hi].forEach((t) => { if (t) { t.dispose(); t.image.close && t.image.close(); } }); delete sets[g]; };
  const near = (s, i) => { for (let d = 0; d < N; d++) { if (s.f[i - d]) return s.f[i - d]; if (s.f[i + d]) return s.f[i + d]; } return blank; };

  let raf = 0, last = performance.now(), p = 0, shown = hr.value / 60, mx = 0, my = 0, tx = 0, ty = 0, slow = 0, used = {}; on(window, 'pointermove', (e) => { if (e.pointerType !== 'touch') { tx = e.clientX / W - .5; ty = e.clientY / H - .5; } }, { passive: true });
  const loop = (t) => {
    if (!alive) return; raf = requestAnimationFrame(loop); if (document.hidden) { last = t; return; } const dt = Math.min(.05, (t - last) / 1000); last = t;
    const m = picked ?? real(); nowEl.textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')} in Mauritius`; shown += (m / 60 - shown) * (1 - Math.exp(-dt * 5)); const l = light(shown);
    const want = (c) => c[0] > .012, gS = l.am[0] >= l.pm[0] ? 'am' : 'pm', keep = [];
    const put = (g, c, a, b, col, i, r, rest) => { if (!want(c)) { U[col].value.set(0, 0, 0); return; } keep.push(g); used[g] = t; const s = need(g), H_ = rest != null && s.hi[rest]; U[a].value = H_ || near(s, i); U[b].value = H_ || near(s, Math.min(N - 1, i + 1)); U[col].value.set(...(s.n ? c : [0, 0, 0])); return s; };
    const goal = clamp((scrollY - innerHeight * .12) / (root.offsetHeight - innerHeight * 1.25)), d = goal - p; p += reduce ? d : clamp(d * (1 - Math.exp(-dt * 5)), -.42 * dt, .42 * dt); if (Math.abs(goal - p) < .0006) p = goal;
    const q = p * (N - 1), i = Math.min(N - 1, Math.round(q)), rest = p <= 0 ? 0 : p >= 1 ? 1 : null; U.m.value = 0;
    put(gS, l[gS], 's0', 's1', 'cS', i, 0, rest); put('noon', l.noon, 'u0', 'u1', 'cU', i, 0, rest); const k = put('sky', l.sky, 'k0', 'k1', 'cK', i, 0, rest), a = put('lamp', l.lamp, 'l0', 'l1', 'cL', i, 0, rest);
    Object.keys(sets).forEach((g) => { if (!keep.includes(g) && t - (used[g] || 0) > 12000) drop(g); });
    if (keep.length && keep.every((g) => sets[g].f[0])) root.classList.add('on');
    mx += (tx - mx) * (1 - Math.exp(-dt * 3)); my += (ty - my) * (1 - Math.exp(-dt * 3)); U.T.value = reduce ? 3 : t / 1000; U.el.value = l.el; U.side.value = l.side;
    const asp = W / H, z = lerp(1.045, 1.0, sm(0, 1, p)); let vx, vy; if (asp >= 16 / 9) { vx = 1; vy = 16 / 9 / asp; } else { vy = 1; vx = asp / (16 / 9); if (vx < .345) { vy *= .345 / vx; vx = .345; } } vx /= z * 1.01; vy /= z * 1.01; U.V.value.set(vx, vy, .5 - vx / 2 + mx * .006, .5 - vy / 2 - my * .008);
    if (dt > .026) slow++; else slow = Math.max(0, slow - 1); if (slow > 40 && dpr > .8) { dpr = Math.max(.8, dpr - .2); slow = 0; size(); }
    R.render(scene, cam);
  };
  raf = requestAnimationFrame(loop); if (/debug/.test(location.search)) window.__dk = { sets, p: () => p, set: (x) => { picked = x * 60; shown = x; } };
  return () => { alive = false; cancelAnimationFrame(raf); off.forEach((f) => f()); Object.keys(sets).forEach(drop); R.dispose(); };
}
