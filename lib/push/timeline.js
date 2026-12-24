/* The whole run is a function of time, so it plays, slows, holds its breath and rewinds exactly. Units are roughly
   ball widths and a bit; gravity is 10. Each piece starts with the ball at x 0 and hands it on at x w, d lower down. */
const G = 10, R = 0.4;
const path = (x, y, z, v) => {
  const segs = []; let t = 0, hits = [];
  const o = {
    roll(x1, v1 = v) { const dx = x1 - x, dur = 2 * dx / (v + v1), a = (v1 - v) / dur, x0 = x, v0 = v; segs.push({ t, dur, g: 1, f: (s) => [x0 + v0 * s + a * s * s / 2, y, z] }); const yy = y, zz = z; segs[segs.length - 1].f = (s) => [x0 + v0 * s + a * s * s / 2, yy, zz]; t += dur; x = x1; v = v1; return o; },
    fly(dur, x1, y1, z1 = z, kind = 'floor') { const x0 = x, y0 = y, z0 = z, vy = (y1 - y0 + G * dur * dur / 2) / dur; segs.push({ t, dur, g: 0, f: (s) => [x0 + (x1 - x0) * s / dur, y0 + vy * s - G * s * s / 2, z0 + (z1 - z0) * s / dur] }); t += dur; x = x1; y = y1; z = z1; v = 4.5; if (kind) hits.push([t, kind]); return o; },
    wait(dur) { const p = [x, y, z]; segs.push({ t, dur, g: 2, f: () => p }); t += dur; return o; },
    speed(n) { v = n; return o; }, get t() { return t; }, hit(kind) { hits.push([t, kind]); return o; },
    done(extra) { return { dur: t, hits, at(s) { s = Math.max(0, Math.min(t - 1e-6, s)); let i = segs.length - 1; while (i && segs[i].t > s) i--; return segs[i].f(s - segs[i].t); }, ground(s) { let i = segs.length - 1; while (i && segs[i].t > s) i--; return segs[i].g; }, ...extra }; },
  }; return o;
};
const V = 4.5, Z = 1.6;
const S = () => { const p = path(7, 13, Z, 0); p.fly(1.59, 7, R).fly(0.72, 7, R).fly(0.42, 7, R).fly(0.22, 7, R).wait(0.35); const stop = p.t; p.speed(0.9).roll(14, V); return p.done({ w: 14, d: 0, stop, fall: [90, 91], shot: { x: 7, y: 3.3, w: 17, h: 10.4, yaw: 0.10, px: 7, in: [-9, -8] } }); };
const A = () => { const p = path(0, R, Z, V); p.roll(15); const e = p.t; p.fly(0.693, 18.12, R - 2.4).fly(0.46, 20.2, R - 2.4).fly(0.24, 21.3, R - 2.4).roll(22); return p.done({ w: 22, d: 2.4, stop: e + 0.27, fall: [e, e + 0.8], cue: Array.from({ length: 8 }, (_, i) => (5.35 + i) / V), shot: { x: 10.3, y: 2.35, w: 17.4, h: 10.2, yaw: -0.07, px: 9, in: [0.5, 2.0] } }); };
const B = () => { const p = path(0, R, Z, V); p.roll(15); const e = p.t; p.fly(1.095, 19.93, R - 6).fly(0.6, 22.6, R - 6).fly(0.28, 23.8, R - 6).roll(24); return p.done({ w: 24, d: 6, stop: e + 0.42, fall: [1.0, 2.6], cue: [1.02], shot: { x: 10.6, y: -3.0, w: 17.6, h: 10.4, yaw: 0.07, px: 9, in: [0.6, 2.2] } }); };
const C = () => { const p = path(0, R, Z, V), cue = []; p.roll(4.1, 2.5); for (let i = 0; i < 8; i++) { p.fly(i ? 0.4 : 0.36, 4.75 + i, R - 0.6 * (i + 1)); cue.push(p.t); } const e = p.t; p.fly(0.94, 15.3, R - 4.8).fly(0.42, 17, R - 4.8).roll(20); return p.done({ w: 20, d: 4.8, stop: e + 0.5, fall: [0.9, e], cue, shot: { x: 9.6, y: 0.5, w: 17.6, h: 12.4, yaw: -0.08, px: 9, in: [0.8, 3.4] } }); };
const D = () => { const p = path(0, R, Z, V); p.roll(4.2).hit('spring'); const k = p.t; p.fly(0.95, 9, 3.4, -0.06, 'wall'); const h = p.t; p.fly(0.88, 12.4, R, Z).fly(0.56, 15, R, Z, null); const e = p.t; p.fly(0.9, 18.6, R - 3).fly(0.46, 20.5, R - 3).fly(0.22, 21.4, R - 3).roll(22); return p.done({ w: 22, d: 3, stop: e + 0.32, fall: [e, e + 0.9], cue: [k, h], shot: { x: 10.3, y: 2.35, w: 17.4, h: 10.2, yaw: 0.06, px: 9, in: [0.4, 1.7] } }); };
const E = () => { const p = path(0, R, Z, V); p.roll(9.75, 2); const e = p.t; p.fly(1.25, 10.6, -7.6, Z, null); return p.done({ w: 22, d: 0, stop: e + 0.24, fall: [90, 91], shot: { x: 11, y: 1.5, w: 17.6, h: 10.4, yaw: -0.10, px: 10.5, in: [0.6, 2.2] } }); };
const KIND = { S, A, B, C, D, E };

export function timeline(n) {
  const kinds = ['S', ...Array.from({ length: n }, (_, i) => 'ADCB'[i % 4]), 'E']; let t = 0, x = 0, y = 0;
  const mods = kinds.map((k, i) => { const m = { ...KIND[k](), k, i, t0: t, x, y }; t += m.dur; x += m.w; y -= m.d; return m; });
  return { mods, end: t, stops: mods.map((m) => m.t0 + m.stop), find(s) { let i = mods.length - 1; while (i && mods[i].t0 > s) i--; return mods[i]; } };
}
export const BALL = R;
