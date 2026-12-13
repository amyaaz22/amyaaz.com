/* Sections as chapters: they scroll in one by one, each heading condensing out of a mist that drifts from its bottle. */
export function initFlow(opts) {
  const html = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const panels = [...document.querySelectorAll('.mz-doc .pb-p')];
  const ptC = document.createElement('canvas'); ptC.className = 'sc-pt'; ptC.setAttribute('aria-hidden', 'true'); document.body.appendChild(ptC);
  const pg = ptC.getContext('2d');
  /* a soft round grain of light, drawn instead of hard squares */
  const spr = document.createElement('canvas'); spr.width = spr.height = 32; { const c = spr.getContext('2d'), g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,236,200,1)'); g.addColorStop(.35, 'rgba(255,196,120,.55)'); g.addColorStop(1, 'rgba(255,170,80,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); }
  let runs = [], raf = 0;
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const sizePt = () => { const d = Math.min(devicePixelRatio || 1, 1.5); ptC.width = innerWidth * d; ptC.height = innerHeight * d; pg.setTransform(d, 0, 0, d, 0, 0); };
  sizePt(); addEventListener('resize', sizePt);

  const build = (h, ox, oy) => {
    const r = h.getBoundingClientRect(), M = 24, ow = Math.ceil(r.width) + M * 2, oh = Math.ceil(r.height) + M * 2;
    const off = document.createElement('canvas'); off.width = ow; off.height = oh; const o = off.getContext('2d'); o.fillStyle = '#fff'; o.textBaseline = 'alphabetic';
    const tw = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), rg = document.createRange();
    let n; while ((n = tw.nextNode())) {
      const cs = getComputedStyle(n.parentElement); o.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; try { o.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing; } catch (er) { }
      const txt = n.textContent, re = /\S+/g; let m;
      while ((m = re.exec(txt))) {
        rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); const q = rg.getClientRects()[0]; if (!q) continue;
        const asc = o.measureText(m[0]).fontBoundingBoxAscent || parseFloat(cs.fontSize) * .9;
        o.fillText(m[0], q.left - r.left + M, q.top - r.top + M + asc);
      }
    }
    const fs = parseFloat(getComputedStyle(h).fontSize), step = fs > 48 ? 4 : 3;
    const d = o.getImageData(0, 0, ow, oh).data, pts = [];
    for (let yy = 0; yy < oh; yy += step) for (let xx = 0; xx < ow; xx += step) if (d[(yy * ow + xx) * 4 + 3] > 150) pts.push({ tx: r.left - M + xx, ty: r.top - M + yy });
    while (pts.length > 2200) pts.splice((Math.random() * pts.length) | 0, 1);
    const diag = Math.hypot(innerWidth, innerHeight);
    pts.forEach((p) => {
      const ang = Math.random() * 6.283, rad = Math.pow(Math.random(), 2) * 26;
      p.sx = ox + Math.cos(ang) * rad; p.sy = oy + Math.sin(ang) * rad;
      p.d = Math.random() * .5 + (Math.hypot(p.tx - ox, p.ty - oy) / diag) * .35;
      p.k = Math.random() * 6.283; p.z = 5 + Math.random() * 7; p.a = .35 + Math.random() * .65;
      p.cw = (Math.random() - .5) * 2; p.f = .6 + Math.random() * .9;
    });
    return { pts, step, h, t0: performance.now(), done: false };
  };
  /* spray-like: a fast burst that slows into place, drifting on a curl as it goes */
  const place = (p, u, t) => {
    const e = 1 - Math.pow(1 - u, 4), w = (1 - e);
    return [p.sx + (p.tx - p.sx) * e + p.cw * Math.sin(u * Math.PI) * 90 * p.f + Math.sin(t * 2.1 + p.k + p.ty * .012) * w * 22,
            p.sy + (p.ty - p.sy) * e - Math.sin(u * Math.PI) * 40 * p.f + Math.cos(t * 1.7 + p.k + p.tx * .01) * w * 16, e];
  };
  const loop = () => {
    const now = performance.now(); pg.clearRect(0, 0, innerWidth, innerHeight); pg.globalCompositeOperation = 'lighter';
    runs = runs.filter((R) => {
      const t = (now - R.t0) / 1000, hv = sm(1.7, 2.5, t);
      R.h.style.setProperty('--hho', hv.toFixed(3));
      const fade = 1 - sm(1.75, 2.5, t);
      if (fade > 0) for (let i = 0; i < R.pts.length; i++) {
        const p = R.pts[i], u = Math.min(1, Math.max(0, (t - p.d) / 1.35)); if (u <= 0) continue;
        const q = place(p, u, t), z = (p.z * (1 - q[2] * .55)), a = p.a * (.15 + .85 * Math.min(1, u * 2)) * fade * (.6 + .4 * q[2]);
        pg.globalAlpha = a; pg.drawImage(spr, q[0] - z / 2, q[1] - z / 2, z, z);
      }
      if (t > 2.6) { R.h.style.setProperty('--hho', '1'); return false; }
      return true;
    });
    pg.globalAlpha = 1;
    if (runs.length) raf = requestAnimationFrame(loop); else pg.clearRect(0, 0, innerWidth, innerHeight);
  };
  const assemble = (panel, i) => {
    const h = panel.querySelector('.hh'); if (!h) return;
    if (reduce) { h.style.setProperty('--hho', '1'); return; }
    h.style.setProperty('--hho', '0');
    const b = opts.originOf(i); const R = build(h, b[0], b[1]); runs.push(R); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  };
  /* chapters wake when they come into view, once */
  const seen = new Set();
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const i = panels.indexOf(e.target); if (i < 0 || !e.isIntersecting || seen.has(i)) return; seen.add(i);
    e.target.classList.add('open'); assemble(e.target, i);
  }), { threshold: 0, rootMargin: '0px 0px -32% 0px' });
  panels.forEach((p) => io.observe(p));
  const HUBS = [['Dubai', 'Asia/Dubai'], ['Riyadh', 'Asia/Riyadh'], ['Cairo', 'Africa/Cairo'], ['Nairobi', 'Africa/Nairobi'], ['Johannesburg', 'Africa/Johannesburg'], ['Lagos', 'Africa/Lagos'], ['Casablanca', 'Africa/Casablanca']];
  const PL = 'Indian/Mauritius';
  const hm = (tz) => { try { return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz }).format(new Date()); } catch (er) { return ''; } };
  const offMin = (tz) => { try { const d = new Date(), q = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(d).forEach((x) => { q[x.type] = +x.value; }); return Math.round((Date.UTC(q.year, q.month - 1, q.day, q.hour, q.minute, q.second) - Math.floor(d.getTime() / 1000) * 1000) / 60000); } catch (er) { return 0; } };
  const clockHost = document.getElementById('rc-clock');
  const tickClock = () => clockHost && clockHost.querySelectorAll('li[data-tz]').forEach((li) => { const t = li.querySelector('.t'); if (t) t.textContent = hm(li.getAttribute('data-tz')); });
  if (clockHost) { const base = offMin(PL); let s = `<li style="--i:0" data-tz="${PL}"><span class="c">Port Louis</span><span class="d">UTC+4</span><span class="t"></span></li>`; HUBS.forEach((h, hi) => { const d = Math.round((offMin(h[1]) - base) / 6) / 10, lab = d === 0 ? 'Same time' : (d > 0 ? '+' : '') + String(d).replace(/\.0$/, '') + ' h'; s += `<li style="--i:${hi + 1}" data-tz="${h[1]}"><span class="c">${h[0]}</span><span class="d">${lab}</span><span class="t"></span></li>`; }); clockHost.innerHTML = s; tickClock(); }
  const clockT = setInterval(tickClock, 15000);
  return { panels, dispose() { clearInterval(clockT); io.disconnect(); cancelAnimationFrame(raf); removeEventListener('resize', sizePt); ptC.remove(); } };
}
