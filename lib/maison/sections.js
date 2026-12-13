export function initSections(root, hooks) {
  const html = document.documentElement;
  /* ---- sections: open as a lens from the chip, keep the film running behind */
  const scRoot = root;
  const panels = {}; scRoot.querySelectorAll('.pb-p').forEach((p) => { panels[p.getAttribute('data-sec')] = p; const x = p.querySelector('.pb-x'); if (x) x.textContent = 'Back'; });
  const chips = [...scRoot.querySelectorAll('.sc-chips button')];
  const iris = document.createElement('div'); iris.className = 'pb-iris'; iris.setAttribute('aria-hidden', 'true'); scRoot.querySelector('.pb-panels').appendChild(iris);
  let curSec = null, closing = false;
  /* headings assemble from particles, and leave the same way in reverse */
  const ptC = document.createElement('canvas'); ptC.className = 'sc-pt'; ptC.setAttribute('aria-hidden', 'true'); scRoot.appendChild(ptC);
  const pg = ptC.getContext('2d'); let pts = [], ptMode = 0, ptT0 = 0, ptRaf = 0, ptPanel = null, ptStep = 3;
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const sizePt = () => { const d = Math.min(devicePixelRatio || 1, 1.5); ptC.width = innerWidth * d; ptC.height = innerHeight * d; pg.setTransform(d, 0, 0, d, 0, 0); };
  const buildPts = (h, ox, oy) => {
    sizePt();
    const r = h.getBoundingClientRect(), M = 24, ow = Math.ceil(r.width) + M * 2, oh = Math.ceil(r.height) + M * 2;
    const off = document.createElement('canvas'); off.width = ow; off.height = oh; const o = off.getContext('2d'); o.fillStyle = '#fff'; o.textBaseline = 'alphabetic';
    /* draw each word where the browser actually put it, in its own style, so the particles match the real heading */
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
    const fs = parseFloat(getComputedStyle(h).fontSize); ptStep = fs > 48 ? 3 : 2;
    const d = o.getImageData(0, 0, ow, oh).data; pts = [];
    for (let yy = 0; yy < oh; yy += ptStep) for (let xx = 0; xx < ow; xx += ptStep) if (d[(yy * ow + xx) * 4 + 3] > 150) pts.push({ tx: r.left - M + xx, ty: r.top - M + yy });
    while (pts.length > 3000) pts.splice((Math.random() * pts.length) | 0, 1);
    const diag = Math.hypot(innerWidth, innerHeight);
    pts.forEach((p) => {
      const ang = Math.random() * 6.283, rad = Math.random() * 18;
      p.sx = ox + Math.cos(ang) * rad; p.sy = oy + Math.sin(ang) * rad;
      p.d = Math.random() * .55 + (Math.hypot(p.tx - ox, p.ty - oy) / diag) * .5;   /* stagger, nearer ones first */
      p.k = Math.random() * 6.283; p.z = 1.2 + Math.random() * 1.3; p.c = 170 + (Math.random() * 70 | 0);
      p.cw = (Math.random() - .5) * 2;                                              /* sideways curl of the path */
    });
  };
  /* one trajectory serves both directions: u=0 at the bottle, u=1 on the letter */
  const place = (p, u, t) => {
    const e = 1 - Math.pow(1 - u, 3), arc = Math.sin(u * Math.PI), wob = (1 - e);
    return [p.sx + (p.tx - p.sx) * e + p.cw * arc * 60 + Math.sin(t * 2.6 + p.k) * wob * 9,
            p.sy + (p.ty - p.sy) * e - arc * 54 + Math.cos(t * 2.2 + p.k) * wob * 7, e];
  };
  const setHho = (v) => { if (ptPanel) ptPanel.style.setProperty('--hho', v.toFixed(3)); };
  const ptLoop = () => {
    const t = (performance.now() - ptT0) / 1000; pg.clearRect(0, 0, innerWidth, innerHeight); pg.globalCompositeOperation = 'lighter';
    let more = true;
    if (ptMode === 1) {
      const fade = 1 - sm(1.85, 2.6, t); setHho(sm(1.75, 2.45, t));
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], u = Math.min(1, Math.max(0, (t - p.d) / 1.25)); if (u <= 0) continue;
        const q = place(p, u, t), a = (.2 + .8 * Math.min(1, u * 1.6)) * fade;
        pg.fillStyle = `rgba(255,${p.c},${110 + (p.c - 170)},${a})`; const z = p.z + (ptStep * 1.05 - p.z) * q[2]; pg.fillRect(q[0], q[1], z, z);
      }
      if (t > 2.7) { more = false; setHho(1); }
    } else if (ptMode === 2) {
      setHho(0); const fade = 1;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], u = 1 - Math.min(1, Math.max(0, (t - (.5 - p.d * .5)) / .85)); if (u >= 1 && t > 1) continue;
        const q = place(p, u, t), a = fade * (.25 + .75 * Math.min(1, u * 2.2));
        pg.fillStyle = `rgba(255,${p.c},${110 + (p.c - 170)},${a})`; const z = p.z + (ptStep * 1.05 - p.z) * q[2]; pg.fillRect(q[0], q[1], z, z);
      }
      if (t > 1.5) more = false;
    }
    if (more) ptRaf = requestAnimationFrame(ptLoop); else { pg.clearRect(0, 0, innerWidth, innerHeight); ptMode = 0; }
  };
  const startPts = (mode) => { ptMode = mode; ptT0 = performance.now(); cancelAnimationFrame(ptRaf); ptRaf = requestAnimationFrame(ptLoop); };
  const openSec = (id, ox, oy) => {
    const p = panels[id]; if (!p || closing) return;
    if (curSec && curSec !== id) panels[curSec].classList.remove('open', 'on');
    curSec = id;
    [p, iris].forEach((el) => { el.style.setProperty('--ix', ox + 'px'); el.style.setProperty('--iy', oy + 'px'); });
    p.classList.add('on'); p.scrollTop = 0; void p.offsetWidth; p.classList.add('open'); iris.classList.remove('go'); void iris.offsetWidth; iris.classList.add('go');
    chips.forEach((c) => c.classList.toggle('on', c.getAttribute('data-open') === id));
    html.classList.add('sc-open');
    hooks.open && hooks.open(id);
    const hh = p.querySelector('.hh'); ptPanel = p; if (hh) { setHho(0); buildPts(hh, ox, oy); startPts(1); }
  };
  const closeSec = () => {
    if (!curSec || closing) return; closing = true; const p = panels[curSec]; hooks.close && hooks.close();
    p.classList.remove('open'); iris.classList.remove('go'); if (pts.length) { setHho(0); startPts(2); }
    setTimeout(() => { p.classList.remove('on'); curSec = null; closing = false; chips.forEach((c) => c.classList.remove('on')); html.classList.remove('sc-open'); hooks.closed && hooks.closed(); }, 860);
  };
  scRoot.querySelectorAll('.pb-svc').forEach((ol) => ol.addEventListener('pointermove', (ev) => { const li = ev.target.closest && ev.target.closest('li'); if (!li) return; const r = li.getBoundingClientRect(); li.style.setProperty('--mx', (ev.clientX - r.left) + 'px'); li.style.setProperty('--my', (ev.clientY - r.top) + 'px'); }));
  scRoot.querySelectorAll('.pb-x').forEach((x) => x.addEventListener('click', closeSec));
  window.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') closeSec(); });
  const HUBS = [['Dubai', 'Asia/Dubai'], ['Riyadh', 'Asia/Riyadh'], ['Cairo', 'Africa/Cairo'], ['Nairobi', 'Africa/Nairobi'], ['Johannesburg', 'Africa/Johannesburg'], ['Lagos', 'Africa/Lagos'], ['Casablanca', 'Africa/Casablanca']];
  const PL = 'Indian/Mauritius';
  const hm = (tz) => { try { return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz }).format(new Date()); } catch (er) { return ''; } };
  const offMin = (tz) => { try { const d = new Date(), q = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(d).forEach((x) => { q[x.type] = +x.value; }); return Math.round((Date.UTC(q.year, q.month - 1, q.day, q.hour, q.minute, q.second) - Math.floor(d.getTime() / 1000) * 1000) / 60000); } catch (er) { return 0; } };
  const clockHost = document.getElementById('rc-clock');
  const tickClock = () => clockHost && clockHost.querySelectorAll('li[data-tz]').forEach((li) => { const t = li.querySelector('.t'); if (t) t.textContent = hm(li.getAttribute('data-tz')); });
  if (clockHost) { const base = offMin(PL); let s = `<li style="--i:0" data-tz="${PL}"><span class="c">Port Louis</span><span class="d">UTC+4</span><span class="t"></span></li>`; HUBS.forEach((h, hi) => { const d = Math.round((offMin(h[1]) - base) / 6) / 10, lab = d === 0 ? 'Same time' : (d > 0 ? '+' : '') + String(d).replace(/\.0$/, '') + ' h'; s += `<li style="--i:${hi + 1}" data-tz="${h[1]}"><span class="c">${h[0]}</span><span class="d">${lab}</span><span class="t"></span></li>`; }); clockHost.innerHTML = s; tickClock(); }
  const clockT = setInterval(tickClock, 15000);
  return { open: openSec, close: closeSec, dispose() { clearInterval(clockT); } };
}
