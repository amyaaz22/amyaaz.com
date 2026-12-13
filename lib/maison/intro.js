/* Opening: one drop of oil falls, lands, the Bold A rises out of the ripples, then settles into the corner mark. */
const A_PATH = 'M 77.476 71.750 C 65.521 95.263, 49.910 125.862, 42.786 139.750 L 29.833 165 44.908 165 L 59.983 165 65.500 154 C 68.534 147.950, 71.476 143, 72.038 143 C 73.792 143, 114.484 136.841, 114.802 136.528 C 115.214 136.121, 104.636 130.294, 92.257 124.107 L 82.013 118.988 90.743 101.494 C 95.545 91.872, 99.746 84, 100.078 84 C 100.411 84, 103.639 90.188, 107.252 97.750 C 110.865 105.313, 119.774 123.537, 127.051 138.250 L 140.281 165 155.222 165 L 170.164 165 155.709 136.750 C 147.759 121.213, 132.160 90.613, 121.044 68.750 C 109.928 46.887, 100.468 29, 100.023 29 C 99.577 29, 89.431 48.237, 77.476 71.750 Z';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const outC = (t) => 1 - Math.pow(1 - t, 3);
const inOut = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export const INTRO_MS = 4300;   /* when the shelf may begin to appear */

export function playIntro(cv, hooks) {
  const g = cv.getContext('2d'), path = new Path2D(A_PATH);
  let W = 0, H = 0, raf = 0, t0 = 0, alive = true, impacted = false;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
  size(); addEventListener('resize', size);
  const small = () => innerWidth <= 700;
  const frame = (now) => {
    if (!alive) return; raf = requestAnimationFrame(frame);
    if (!t0) t0 = now;
    const t = now - t0, cx = W / 2, cy = H * .5, R = Math.min(W, H);
    g.clearRect(0, 0, W, H);
    /* backdrop fades away while the shelf lights up beneath it */
    const bgA = 1 - sm(3300, 4300, t);
    g.fillStyle = `rgba(4,3,2,${bgA})`; g.fillRect(0, 0, W, H);
    if (bgA <= 0.001) { finish(); return; }
    const TF = 650, TI = 1750;          /* fall start, impact */
    /* the pool, seen at a low angle */
    const fl = .42;
    /* the drop */
    if (t > TF && t < TI + 80) {
      const u = clamp((t - TF) / (TI - TF)), y = -R * .06 + (cy - (-R * .06)) * (u * u), v = u * 2;
      const rx = R * .011, ry = rx * (1.1 + v * .9);
      const grd = g.createRadialGradient(cx - rx * .3, y - ry * .3, 0, cx, y, ry * 1.4);
      grd.addColorStop(0, 'rgba(255,230,170,1)'); grd.addColorStop(.35, 'rgba(235,160,60,1)'); grd.addColorStop(1, 'rgba(120,52,12,.95)');
      g.save(); g.shadowColor = 'rgba(255,170,60,.7)'; g.shadowBlur = 28; g.fillStyle = grd; g.beginPath(); g.ellipse(cx, y, rx, ry, 0, 0, 7); g.fill(); g.restore();
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(cx - rx * .3, y - ry * .35, rx * .22, ry * .3, 0, 0, 7); g.fill();
    }
    if (t >= TI && !impacted) { impacted = true; hooks && hooks.impact && hooks.impact(); }
    /* ripples */
    if (t >= TI) {
      const e = (t - TI) / 1000;
      for (let k = 0; k < 4; k++) {
        const u = e - k * .22; if (u <= 0) continue;
        const r = outC(clamp(u / 2.4)) * R * (.34 - k * .03), a = (1 - clamp(u / 2.6)) * (.55 - k * .1);
        g.strokeStyle = `rgba(240,176,92,${Math.max(0, a)})`; g.lineWidth = 1.6 - k * .25;
        g.beginPath(); g.ellipse(cx, cy, r, r * fl, 0, 0, 7); g.stroke();
        g.strokeStyle = `rgba(255,240,210,${Math.max(0, a * .25)})`; g.lineWidth = .6; g.beginPath(); g.ellipse(cx, cy, r * 1.012, r * fl * 1.012, 0, 0, 7); g.stroke();
      }
      /* glow where it landed */
      const gl = g.createRadialGradient(cx, cy, 0, cx, cy, R * .3);
      const ga = (1 - sm(2500, 3600, t)) * Math.min(1, e * 3) * .5;
      gl.addColorStop(0, `rgba(255,170,70,${ga})`); gl.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H);
    }
    /* the A rises out of the oil */
    const TA = TI + 250;
    if (t >= TA) {
      const rise = outC(clamp((t - TA) / 1500)), mv = inOut(sm(3000, 4150, t));
      const bigS = R * (small() ? .26 : .22) / 200, markS = (small() ? 26 : 30) / 200;
      const bigX = cx - 100 * bigS, bigY = cy - 100 * bigS - R * .02 * rise;
      const mx = small() ? 18 : 26, my = small() ? 18 : 24;
      const s = bigS + (markS - bigS) * mv, x = bigX + (mx - bigX) * mv, y = bigY + (my - bigY) * mv;
      g.save(); g.translate(x, y); g.scale(s, s);
      /* clip reveals the glyph from the bottom up like a rising level of oil */
      const lvl = 29 + (165 - 29) * (1 - rise) ;
      g.save(); g.beginPath(); g.rect(0, lvl, 200, 200 - lvl); g.clip();
      const lg = g.createLinearGradient(0, 29, 0, 165);
      const cm = mv;
      lg.addColorStop(0, `rgb(${Math.round(250 + (236 - 250) * cm)},${Math.round(206 + (231 - 206) * cm)},${Math.round(140 + (218 - 140) * cm)})`);
      lg.addColorStop(.55, `rgb(${Math.round(226 + (236 - 226) * cm)},${Math.round(150 + (231 - 150) * cm)},${Math.round(62 + (218 - 62) * cm)})`);
      lg.addColorStop(1, `rgb(${Math.round(120 + (236 - 120) * cm)},${Math.round(58 + (231 - 58) * cm)},${Math.round(16 + (218 - 16) * cm)})`);
      g.shadowColor = `rgba(255,160,50,${.7 * (1 - mv)})`; g.shadowBlur = 30 * (1 - mv);
      g.fillStyle = lg; g.fill(path, 'evenodd');
      g.shadowBlur = 0; g.lineWidth = 1.1; g.strokeStyle = `rgba(255,245,220,${.55 * (1 - mv)})`; g.stroke(path);
      /* a slow glint travels across the glyph */
      const gx = -40 + 280 * clamp((t - TA - 500) / 1800);
      const sh = g.createLinearGradient(gx - 24, 0, gx + 24, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(.5, `rgba(255,255,255,${.5 * (1 - mv)})`); sh.addColorStop(1, 'rgba(255,255,255,0)');
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = sh; g.fillRect(0, 0, 200, 200);
      g.restore(); g.restore();
    }
  };
  const finish = () => { if (!alive) return; alive = false; cancelAnimationFrame(raf); removeEventListener('resize', size); cv.style.display = 'none'; hooks && hooks.done && hooks.done(); };
  raf = requestAnimationFrame(frame);
  return () => { alive = false; cancelAnimationFrame(raf); removeEventListener('resize', size); };
}
