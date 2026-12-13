/* Opening: the paint drop. A drop of ember paint falls, splashes, and the Bold A fills out of the splash. */
export const INTRO_MS = 2750;  /* when the shelf may begin to appear */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => clamp(t) * clamp(t);
const easeIO = (t) => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

export function playIntro(root, hooks) {
  const svg = root.querySelector('svg');
  const $ = (id) => root.querySelector('#' + id);
  const eDrop = $('pi-drop'), eBlob = $('pi-blob'), eRing = $('pi-ring'), eClip = $('pi-clipc'), eA = $('pi-A'), eBits = $('pi-bits');
  const bits = []; for (let i = 0; i < 18; i++) { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); eBits.appendChild(c); const a = (i / 18) * Math.PI * 2 + (Math.random() - .5) * .3; bits.push({ c, a, v: 230 + Math.random() * 260, r: 10 + Math.random() * 20 }); }
  let raf = 0, alive = true, skipT = -1; const t0 = performance.now() + 150;
  const skip = () => { if (skipT < 0) { skipT = performance.now(); hooks && hooks.skip && hooks.skip(); } };
  root.addEventListener('click', skip);
  const frame = (now) => {
    if (!alive) return; raf = requestAnimationFrame(frame);
    let tt = (now - t0) / 1000; if (skipT >= 0) tt = Math.max(tt, 2.9 + (now - skipT) / 1000 * 1.6);
    if (tt < 0) return;
    const IMP = 1.05;
    if (tt < IMP) { const p = easeIn((tt - .35) / (IMP - .35)); eDrop.setAttribute('cy', lerp(-80, 515, p)); eDrop.setAttribute('ry', lerp(30, 46, p)); eDrop.setAttribute('rx', lerp(16, 13, p)); eDrop.style.display = tt < .35 ? 'none' : ''; } else eDrop.style.display = 'none';
    const s = tt - IMP;
    if (s >= 0) {
      eBlob.setAttribute('r', easeOut(s / .6) * 200 * (1 - easeIO((tt - 1.65) / .65)));
      bits.forEach((b) => { const k = clamp(s); const d = b.v * (1 - Math.pow(1 - k, 2)); b.c.setAttribute('cx', 500 + Math.cos(b.a) * d); b.c.setAttribute('cy', 520 + Math.sin(b.a) * d + 182 * k * k); b.c.setAttribute('r', Math.max(0, b.r * (1 - k * .9))); });
      eRing.setAttribute('r', easeOut(s) * 360); eRing.setAttribute('opacity', (1 - clamp(s)) * .8);
    }
    const ra = tt - 1.35; eClip.setAttribute('r', ra > 0 ? easeOut(ra / .85) * 340 : 0);
    const pulse = 1 + Math.sin(clamp(tt - 2.2) * Math.PI) * .035;
    eA.setAttribute('transform', `translate(500 520) scale(${3 * pulse}) translate(-100 -97)`);
    const hf = clamp((tt - 2.9) / 1.0);
    root.style.background = `rgba(4,3,2,${1 - hf})`; svg.style.opacity = String(1 - easeIn(hf)); svg.style.transform = `scale(${1 - hf * .25})`;
    if (tt > 4) finish();
  };
  const finish = () => { if (!alive) return; alive = false; cancelAnimationFrame(raf); root.style.display = 'none'; hooks && hooks.done && hooks.done(); };
  raf = requestAnimationFrame(frame);
  return () => { alive = false; cancelAnimationFrame(raf); };
}
