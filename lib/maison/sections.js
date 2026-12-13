export function initSections(root, hooks) {
  const html = document.documentElement;
  /* ---- sections: open as a lens from the chip, keep the film running behind */
  const scRoot = root;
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
    html.classList.add('sc-open');
    hooks.open && hooks.open(id);
    const hh = p.querySelector('.hh'); if (hh) { buildPts(hh, ox, oy); startPts(1); }
  };
  const closeSec = () => {
    if (!curSec || closing) return; closing = true; const p = panels[curSec]; hooks.close && hooks.close();
    p.classList.remove('open'); iris.classList.remove('go'); if (pts.length) startPts(2);
    setTimeout(() => { p.classList.remove('on'); curSec = null; closing = false; chips.forEach((c) => c.classList.remove('on')); html.classList.remove('sc-open'); hooks.closed && hooks.closed(); }, 860);
  };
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
  return { open: openSec, close: closeSec, dispose() { clearInterval(clockT); } };
}
