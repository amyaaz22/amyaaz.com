import * as THREE from 'three';

/* A path-traced watch movement as eight shots. Loops advance exactly one tooth, so they never end.
   Scroll cuts between shots by pulling focus; only the shots near you are kept in memory. */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const SRC = '/assets/calibre/';
/* n frames, beat = seconds per loop, fx/fy = what to keep in view on narrow screens, flip = mirrored so the words can sit on the right */
const SHOTS = [
  { k: 'hero', n: 12, beat: 1.0, fx: .62, fy: .5, sc: .95, ex: 1 }, { k: 'barrel', n: 12, beat: 1.4, fx: .70, fy: .5 }, { k: 'ex', n: 30, scrub: true, fx: .70, fy: .5 }, { k: 'esc', n: 16, beat: 1.1, fx: .62, fy: .55, flip: true },
  { k: 'dial', n: 1, fx: .688, fy: .5 }, { k: 'bridge', n: 1, fx: .66, fy: .55, sc: .85, ex: 1 }, { k: 'jewel', n: 12, beat: 1.0, fx: .62, fy: .55, flip: true }, { k: 'crown', n: 12, beat: 1.8, fx: .72, fy: .6 },
];
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const FRAG = `
precision highp float; varying vec2 vUv;
uniform sampler2D a0, a1, b0, b1; uniform float mA, mB, wA, wB, bA, bB, uT, uSide; uniform vec4 rA, rB; uniform vec2 uRes; uniform float uDrop;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
vec3 one(sampler2D s, sampler2D t, float m, vec2 u, float b){
  if (b < .0004) return mix(texture2D(s, u).rgb, texture2D(t, u).rgb, m);
  vec3 c = vec3(0.); float r = hash(vUv*uRes)*6.283;
  for (int i = 0; i < 12; i++){ float f = float(i); float a = f*2.39996 + r, q = sqrt((f + .5)/12.)*b; vec2 o = vec2(cos(a), sin(a)*1.78)*q; c += mix(texture2D(s, u + o).rgb, texture2D(t, u + o).rgb, m); }
  return c/12.;
}
vec3 shot(sampler2D s, sampler2D t, float m, vec4 r, float w, float b){
  if (w < .002) return vec3(0.);
  vec2 u = vUv*r.xy + r.zw; float in1 = smoothstep(0., .07, u.x)*smoothstep(1., .995, u.x)*smoothstep(1., .93, u.y)*smoothstep(0., .005, u.y);
  return one(s, t, m, u, b)*w*in1;
}
void main(){
  vec3 c = shot(a0, a1, mA, rA, wA, bA) + shot(b0, b1, mB, rB, wB, bB);
  /* the side that carries words falls into shadow */
  float side = uSide > 0. ? vUv.x : 1. - vUv.x; float k = abs(uSide);
  c *= mix(1., mix(.10, 1., smoothstep(.26, .62, side)), k);
  c *= mix(1., smoothstep(.40, .56, vUv.y), uDrop);
  c *= 1. - .35*smoothstep(.55, 1.05, length((vUv - .5)*vec2(1.1, 1.)));
  c += (hash(vUv*uRes + uT) - .5)*.022*(.4 + c.g);
  gl_FragColor = vec4(c, 1.);
}`;

export function start() {
  const html = document.documentElement, root = document.getElementById('cb'), canvas = document.getElementById('cb-gl'); if (!root || !canvas) return () => { };
  const off = [], on = (t, e, f, o) => { t.addEventListener(e, f, o); off.push(() => t.removeEventListener(e, f, o)); };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, qs = location.search; html.classList.add('cb-on');
  const secs = [document.getElementById('top'), ...root.querySelectorAll('.cb-s')], nav = [...root.querySelectorAll('.cb-nav a')], navEl = document.getElementById('cb-nav');
  const svc = [...root.querySelectorAll('#cb-svc li')], steps = [...root.querySelectorAll('#cb-steps li')], parts = document.getElementById('cb-parts'), dial = document.getElementById('cb-dial');

  /* ---------- plain page behaviour ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); const h = e.target.matches('.cb-in') && e.target.querySelector('h2'); if (h) h.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -14% 0px' });
  root.querySelectorAll('.cb-in, .cb-in > *:not(h2)').forEach((n) => io.observe(n));
  const form = document.getElementById('cb-form');
  on(form, 'submit', (e) => {
    e.preventDefault(); const st = form.querySelector('.st'), name = form.elements.name.value.trim(), msg = form.elements.message.value.trim();
    if (!name || !msg) { st.textContent = name ? 'Add a line about what you need built.' : 'Add your name so I know who is writing.'; form.elements[name ? 'message' : 'name'].focus(); return; }
    location.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent('Project enquiry from ' + name)}&body=${encodeURIComponent(msg + '\n\n' + name)}`;
    st.textContent = `Your email app should now be open with this message. If it is not, write to ${form.dataset.to}.`;
  });

  /* ---------- the dial: real hands, set by city ---------- */
  const cities = [...root.querySelectorAll('#cb-cities button')], hh = document.getElementById('cb-hh'), hm = document.getElementById('cb-hm'), hs = document.getElementById('cb-hs'), cityT = document.getElementById('cb-city'), offT = document.getElementById('cb-off');
  const minutesIn = (z) => { const p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: z, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).forEach((q) => { p[q.type] = +q.value; }); return p.hour * 60 + p.minute; };
  let tz = 'Indian/Mauritius', shown = null;
  const fmt = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const tick = () => cities.forEach((b) => { try { b.querySelector('time').textContent = fmt(minutesIn(b.dataset.tz)); } catch (e) { } }); tick(); const clock = setInterval(tick, 5000);
  const setCity = (b) => { tz = b.dataset.tz; cities.forEach((c) => c.setAttribute('aria-pressed', c === b)); cityT.textContent = b.querySelector('span').textContent; let d = minutesIn(tz) - minutesIn('Indian/Mauritius'); if (d > 720) d -= 1440; if (d < -720) d += 1440; const h = Math.abs(Math.round(d / 60)); offT.textContent = tz === 'Indian/Mauritius' ? 'Home time' : !h ? 'Same time' : `${h} ${h === 1 ? 'hour' : 'hours'} ${d < 0 ? 'behind' : 'ahead'}`; };
  cities.forEach((b) => on(b, 'click', () => setCity(b)));
  const hands = (dt) => {
    const now = new Date(), s = now.getSeconds() + now.getMilliseconds() / 1000; let m = minutesIn(tz) + s / 60;
    if (shown == null) shown = m; let d = m - shown; if (d > 720) d -= 1440; if (d < -720) d += 1440; shown += Math.abs(d) < .02 || reduce ? d : d * (1 - Math.exp(-dt * 3.2)); shown = (shown + 1440) % 1440;
    hh.setAttribute('transform', `rotate(${(shown / 720 * 360).toFixed(2)})`); hm.setAttribute('transform', `rotate(${(shown % 60 * 6).toFixed(2)})`); hs.setAttribute('transform', `rotate(${(Math.floor(s * 8) / 8 * 6).toFixed(2)})`);
  };

  /* ---------- page geometry ---------- */
  let W = innerWidth, H = innerHeight, tall = false, geo = [];
  const measure = () => { W = html.clientWidth; H = innerHeight; tall = W / H < 1; geo = secs.map((n) => { const r = n.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; }); };
  measure();
  const station = (y) => { let f = 0; const a = y + H * .5, w = H * .34; for (let k = 1; k < geo.length; k++) f += clamp((a - geo[k].top + w) / (2 * w)); return f; };
  const local = (i, y) => clamp((y - geo[i].top) / Math.max(1, geo[i].h - H));
  let jump = 0;
  const goTo = (i, extra = 0) => {
    clearTimeout(jump); html.classList.add('cb-jump');
    jump = setTimeout(() => { measure(); scrollTo({ top: i ? geo[i].top + extra : 0, behavior: 'instant' }); history.replaceState(null, '', i ? '#' + secs[i].id : location.pathname); if (i) { secs[i].setAttribute('tabindex', '-1'); secs[i].focus({ preventScroll: true }); } jump = setTimeout(() => html.classList.remove('cb-jump'), 240); }, reduce ? 0 : 240);
  };
  nav.forEach((a, i) => on(a, 'click', (e) => { e.preventDefault(); goTo(i + 1); }));
  on(root.querySelector('.cb-mark'), 'click', (e) => { e.preventDefault(); goTo(0); });
  svc.forEach((li, i) => on(li.querySelector('button'), 'click', () => scrollTo({ top: geo[2].top + (geo[2].h - H) * (.40 + (i + .5) * .10), behavior: reduce ? 'auto' : 'smooth' })));

  /* ---------- the tick, only if asked for ---------- */
  let ac = null, sound = false, beatN = 0; const snd = document.getElementById('cb-snd');
  const click = (v) => { const t = ac.currentTime; [[5200, .012, .5], [2900, .02, .35], [8800, .006, .25]].forEach(([f, d, g]) => { const o = ac.createOscillator(), e = ac.createGain(); o.type = 'square'; o.frequency.value = f * (v ? 1 : .86); e.gain.setValueAtTime(g * .05, t); e.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(e).connect(ac.destination); o.start(t); o.stop(t + d + .01); }); };
  on(snd, 'click', () => { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); } ac.resume(); sound = !sound; snd.setAttribute('aria-pressed', sound); snd.textContent = sound ? 'Stop the sound' : 'Hear it run'; });

  const base = () => { clearInterval(clock); clearTimeout(jump); io.disconnect(); off.forEach((f) => f()); if (ac) ac.close(); };
  let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' }); } catch (e) { html.classList.add('cb-flat', 'cb-go'); return base; }
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true; const u = (v) => ({ value: v });
  const U = { a0: u(blank), a1: u(blank), b0: u(blank), b1: u(blank), mA: u(0), mB: u(0), wA: u(0), wB: u(0), bA: u(0), bB: u(0), uT: u(0), uSide: u(0), uDrop: u(0), rA: u(new THREE.Vector4()), rB: u(new THREE.Vector4()), uRes: u(new THREE.Vector2()) };
  const scene = new THREE.Scene(), cam = new THREE.Camera(); scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U, depthTest: false })));
  let dpr = Math.min(devicePixelRatio || 1, 1.5);
  const resize = () => { measure(); renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); U.uRes.value.set(W, H); }; resize(); on(window, 'resize', resize);
  const ro = new ResizeObserver(measure); secs.forEach((s) => ro.observe(s));

  /* ---------- frames: load what is near, drop what is far ---------- */
  let alive = true; const dir = SRC + (Math.min(W, H) < 620 ? 's/' : 'f/');
  const S = SHOTS.map((s) => ({ ...s, tex: [], state: 0 }));
  const load = async (s) => {
    if (s.state) return; s.state = 1;
    const order = [...Array(s.n).keys()]; if (s.scrub) order.sort((a, b) => (a % 5 ? 1 : 0) - (b % 5 ? 1 : 0) || a - b);
    const one = async (i) => { try { const r = await fetch(`${dir}${s.k}_${String(i).padStart(2, '0')}.webp`); const bmp = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY' }); if (!alive || s.state === 0) return; const t = new THREE.Texture(bmp); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; renderer.initTexture(t); s.tex[i] = t; } catch (e) { } };
    const run = async () => { while (order.length && alive && s.state) { await one(order.shift()); await new Promise(requestAnimationFrame); } };
    await one(order.shift()); await Promise.all([run(), run(), run()]);
  };
  const drop = (s) => { s.state = 0; s.tex.forEach((t) => { if (t) { t.dispose(); if (t.image && t.image.close) t.image.close(); } }); s.tex = []; };
  let meta = null; fetch(SRC + 'marks.json').then((r) => r.json()).then((m) => { meta = m; });

  const mouse = { x: 0, y: 0, sx: 0, sy: 0 }; on(window, 'pointermove', (e) => { if (e.pointerType !== 'touch') { mouse.x = e.clientX / W * 2 - 1; mouse.y = e.clientY / H * 2 - 1; } }, { passive: true });
  /* where a shot sits: returns uv scale and offset, plus the inverse for DOM marks */
  const frame = (s, z) => {
    const ih = tall ? (s.k === 'dial' ? Math.min(W * 1.02, H * .56) : H * .60) : H, asp = 16 / 9; let w = Math.max(W, ih * asp) * (s.k === 'dial' ? 1 : z * 1.03), h = w / asp; if (h < ih) { h = ih; w = h * asp; }
    const fx = s.flip ? 1 - s.fx : s.fx; let x = tall ? W / 2 - fx * w : (W - w) * (W - w < -2 ? fx : .5), y = tall ? 0 : (H - h) * s.fy; x = clamp(x, W - w, 0); y = tall ? clamp(y, ih - h, 0) : clamp(y, H - h, 0);
    if (s.ex && !tall) { const q = lerp(1, s.sc, 1); w *= q; h *= q; x = W * 1.01 - w; y = H * 1.01 - h; }
    x += mouse.sx * -W * .006; y += mouse.sy * -H * .006;
    const sx = W / w, sy = H / h, ox = -x / w, oy = 1 - (H - y) / h;
    return { r: s.flip ? [-sx, sy, 1 - ox, oy] : [sx, sy, ox, oy], px: (p) => [x + (s.flip ? 1 - p[0] : p[0]) * w, y + (1 - p[1]) * h], w };
  };
  const setShot = (s, P, t, y) => {
    const n = s.n; let p = 0; if (s.scrub) p = sm(0, .40, local(2, y)) * (n - 1); else if (n > 1) p = reduce ? 0 : (t / s.beat % 1) * n;
    let i = Math.floor(p), j = s.scrub ? Math.min(n - 1, i + 1) : (i + 1) % n, m = p - i;
    const near = (q) => { for (let d = 0; d < n; d++) { if (s.tex[q - d]) return q - d; if (s.tex[q + d]) return q + d; } return -1; };
    i = near(i); j = near(j); U[P + '0'].value = i < 0 ? blank : s.tex[i]; U[P + '1'].value = j < 0 ? blank : s.tex[j]; U['m' + P.toUpperCase()].value = m; return i >= 0;
  };

  let raf = 0, last = performance.now(), fs = 0, t0 = 0, slow = 0, frames = 0, nv = -1, sv = -1, sp = -1, seen = -1;
  if (location.hash) { const i = secs.findIndex((s) => '#' + s.id === location.hash); if (i > 0) { scrollTo({ top: geo[i].top, behavior: 'instant' }); fs = i; } }
  const loop = (now) => {
    if (!alive) return; raf = requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now; if (document.hidden) return; frames++;
    if (t0) { if (dt > .024) slow++; else slow = Math.max(0, slow - 1); if (slow > 30 && dpr > .85) { dpr = Math.max(.85, dpr - .2); slow = 0; resize(); } }
    const y = scrollY, f = station(y); fs += (f - fs) * (Math.abs(f - fs) > 1.5 ? 1 : 1 - Math.exp(-dt * 9)); const t = now / 1000, k = 1 - Math.exp(-dt * 3); mouse.sx += (mouse.x - mouse.sx) * k; mouse.sy += (mouse.y - mouse.sy) * k;
    const c = Math.round(f); if (c !== seen) { seen = c; load(S[c]).then(() => { [c + 1, c - 1].forEach((q) => S[q] && load(S[q])); }); S.forEach((s, q) => { if (s.state && Math.abs(q - c) > 2) drop(s); }); }
    const i0 = clamp(Math.floor(fs + 1e-4), 0, 7), q = clamp(fs - i0), A = S[i0], B = S[Math.min(7, i0 + 1)];
    const okA = setShot(A, 'a', t, y); if (okA && !t0) { t0 = now; html.classList.add('cb-go'); }
    const up = t0 ? (reduce ? 1 : sm(0, 3400, now - t0)) : 0, pull = i0 === 0 ? 1 + (1 - up) * 1.5 : 1;
    const drift = (i) => reduce ? 1 : 1 + .05 * local(i, y);
    const FA = frame(A, (1 + q * .16) * drift(i0) * pull), out = 1 - sm(.05, .60, q), inn = sm(.40, .95, q);
    U.rA.value.set(...FA.r); U.wA.value = out * (t0 ? sm(0, 1500, now - t0) : 0); U.bA.value = q * .035 + (1 - up) * .02; let FB = null;
    if (q > .02 && i0 < 7) { setShot(B, 'b', t, y); FB = frame(B, 1.10 - .10 * q); U.rB.value.set(...FB.r); U.wB.value = inn; U.bB.value = (1 - q) * .035; } else U.wB.value = 0;
    const sideOf = (s, i) => (i === 0 ? .6 : i === 4 ? .75 : 1) * (s.flip ? -1 : 1); U.uSide.value = tall ? 0 : q < .5 ? sideOf(A, i0) : sideOf(B, i0 + 1); U.uDrop.value = tall ? 1 : 0; U.uT.value = frames % 89;
    renderer.render(scene, cam);
    /* marks on the parts */
    if (meta) {
      const w2 = i0 === 2 ? out : i0 === 1 ? inn * 0 : 0, p = local(2, y), act = p < .40 ? -1 : Math.min(5, Math.floor((p - .40) / .10)); parts.style.opacity = tall ? 0 : w2 * sm(.36, .42, p);
      if (w2 > 0) { if (act !== sv) { sv = act; svc.forEach((li, i) => li.classList.toggle('on', i === Math.max(0, act))); parts.querySelectorAll('g').forEach((g, i) => g.classList.toggle('on', i === act)); }
        if (!tall) parts.querySelectorAll('g').forEach((g, i) => { const [x, yy] = FA.px(meta.parts[g.dataset.k]); g.querySelectorAll('circle').forEach((e) => { e.setAttribute('cx', x); e.setAttribute('cy', yy); }); const tx = g.querySelector('text'), ln = g.querySelector('line'); tx.setAttribute('x', x + 34); tx.setAttribute('y', yy - 30); ln.setAttribute('x1', x + 13); ln.setAttribute('y1', yy - 13); ln.setAttribute('x2', x + 30); ln.setAttribute('y2', yy - 28); }); }
      const wd = i0 === 4 ? out : i0 === 3 ? sm(.75, 1, q) : 0; dial.style.opacity = wd; dial.style.visibility = wd > .01 ? 'visible' : 'hidden';
      if (wd > .01) { const F = i0 === 4 ? FA : FB || FA, o = F.px(meta.dial[0]), e = F.px(meta.dial[1]), R = Math.hypot(e[0] - o[0], e[1] - o[1]) / .93; dial.style.width = dial.style.height = 2 * R + 'px'; dial.style.transform = `translate(${o[0] - R}px,${o[1] - R}px)`; hands(dt); }
    }
    const st = Math.min(3, Math.floor(local(3, y) * 4)); if (st !== sp) { sp = st; steps.forEach((li, i) => { li.classList.toggle('on', i === st); li.classList.toggle('was', i < st); }); }
    if (c !== nv) { nv = c; nav.forEach((a, i) => { const is = i === c - 1; a.classList.toggle('on', is); if (is) { a.setAttribute('aria-current', 'true'); if (navEl.scrollWidth > navEl.clientWidth) navEl.scrollTo({ left: a.offsetLeft - navEl.clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' }); } else a.removeAttribute('aria-current'); }); }
    const bt = Math.floor(t * 5); if (sound && bt !== beatN) click(bt & 1); beatN = bt;
  };
  raf = requestAnimationFrame(loop);
  if (/debug/.test(qs)) window.__cb = { goTo, get geo() { return geo; }, S, f: () => fs };
  return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); base(); S.forEach(drop); renderer.dispose(); html.classList.remove('cb-on'); };
}
