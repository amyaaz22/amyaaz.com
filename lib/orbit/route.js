/* Where the camera is for every point of the page. t counts sections: 2.5 is halfway through the third one. */
import { Vector3 } from 'three';
export const AU = 600000;
const v = (x, y, z) => new Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, sm = (u) => u * u * (3 - 2 * u);
/* the sun goes once round the island while you scroll: morning, noon, sunset, night, and up again behind the mountains */
const TILT = 0.42; export const sunAt = (deg) => { const a = deg * Math.PI / 180; return v(Math.cos(a), Math.sin(a) * Math.cos(TILT), -Math.sin(a) * Math.sin(TILT)).normalize(); };
const DAY = [[0, 46], [3.1, 46], [4.05, 143], [4.9, 163], [5.4, 173.5], [5.85, 181], [6.05, 200], [8.4, 330], [8.75, 351], [9.3, 364.6], [10, 366]];
export const sunDeg = (t) => { let i = 0; while (i < DAY.length - 2 && DAY[i + 1][0] < t) i++; const [a, x] = DAY[i], [b, y] = DAY[i + 1]; return mix(x, y, clamp((t - a) / (b - a))); };
export const SUN0 = sunAt(46), SUNP = SUN0.clone().multiplyScalar(AU);
/* the plane the planets go round in, with Earth at angle nought */
const U = SUN0.clone().negate(), N = new Vector3().crossVectors(U, v(0.35, 0.2, 1)).normalize(), W = new Vector3().crossVectors(N, U).normalize(); export const PLANE = { U, W, N };
export const inPlane = (a, b, c) => SUNP.clone().addScaledVector(U, a * AU).addScaledVector(W, b * AU).addScaledVector(N, c * AU);

const key = (t, pos, look, up, fov = 38) => { const d = pos.distanceTo(look), l = pos.length(); return { t, dir: pos.clone().normalize(), l: Math.log(l), off: look.clone().divideScalar(l), up: up.clone().normalize(), fov, d }; };
const Y = v(0, 1, 0), EARTH = v(0, -6371, 0);
/* where to look so that a thing sits off centre: x and y in half screen heights */
const aim = (pos, at, up, x, y, fov = 38) => { const f = at.clone().sub(pos), d = f.length() * Math.tan(fov * Math.PI / 360), r = new Vector3().crossVectors(f, up).normalize(), u = new Vector3().crossVectors(r, f).normalize(); return at.clone().addScaledVector(r, -x * d).addScaledVector(u, -y * d); };
export const keys = (tall) => { const K = (t, p, l, u = Y, f) => key(t, p, l, u, f || (tall ? 52 : 38)); return [
  K(0, inPlane(0.55, -2.55, 0.95), inPlane(tall ? 0.45 : 0.12, 0.2, tall ? -0.05 : 0.02), N),
  K(0.9, inPlane(1.28, -0.92, 0.30), inPlane(tall ? 0.7 : 0.55, 0.3, 0.02), N),
  K(1.62, inPlane(1.12, -0.10, 0.045), aim(inPlane(1.12, -0.10, 0.045), EARTH, N, tall ? 0.1 : 0.62, tall ? 0.1 : -0.05), N.clone().lerp(Y, 0.15)),
  K(2.05, v(6000, 21000, 15000), v(tall ? 0 : -6200, -4200, tall ? 4500 : 0), v(0, 0.3, -1)),
  K(2.5, v(1500, 8200, 3600), v(tall ? 0 : -1200, 0, tall ? 700 : 0), v(0, 0.2, -1)),
  K(2.85, v(20, 560, 130), v(tall ? 0 : -60, 0, 0), v(0, 0.2, -1)),
  K(3.15, v(3, tall ? 150 : 104, 34), v(tall ? 1 : -22, 0, tall ? 12 : 2), v(0, 0.35, -1)),
  K(3.7, v(-16, tall ? 88 : 58, 62), v(tall ? 0 : -13, 0, tall ? 6 : 2), v(0, 0.7, -0.7)),
  K(4.1, v(-46, tall ? 34 : 24, 34), v(-4, -2, -1), Y),
  K(4.5, v(-50, tall ? 25 : 17, -8), v(-6, -1, 4), Y),
  K(4.95, v(-41, tall ? 17 : 11, 14), v(-9, 0.5, 14), Y),
  K(5.4, v(-39, tall ? 9 : 6.2, 36), v(-15, 0.8, 13), Y),
  K(5.8, v(-33.5, 2.2, 23), v(-14, 1.6, 12), Y),
  K(6.08, v(-31.5, 0.16, 15.5), v(-14, tall ? 8.2 : 6.0, 10.5), Y, tall ? 60 : 46),
  K(7.6, v(-31.2, 0.16, 15.2), v(-14, tall ? 8.2 : 5.9, 10.3), Y, tall ? 60 : 46),
  K(8.6, v(-30.6, 0.18, 14.6), v(-14, tall ? 5.2 : 3.6, 10), Y, tall ? 56 : 42),
  K(9.2, v(-30, 0.22, 14), v(-14, tall ? 3.8 : 2.7, 9.6), Y, tall ? 54 : 40),
  K(10, v(-29.6, 0.3, 13.6), v(-14, tall ? 3.8 : 2.7, 9.4), Y, tall ? 54 : 40),
]; };
/* smooth through every key: monotone in t, Catmull-Rom on the values */
const cr = (a, b, c, d, u) => 0.5 * ((2 * b) + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
export function pose(K, t, o) {
  let i = 0; while (i < K.length - 2 && K[i + 1].t < t) i++; const b = K[i], c = K[i + 1], a = K[Math.max(0, i - 1)], d = K[Math.min(K.length - 1, i + 2)], u = clamp((t - b.t) / (c.t - b.t));
  const soft = i > 11 ? sm(u) : u, g = (f) => i > 11 || i === 5 ? mix(f(b), f(c), soft) : cr(f(a), f(b), f(c), f(d), u);
  const l = Math.exp(g((k) => k.l)); o.pos.set(g((k) => k.dir.x), g((k) => k.dir.y), g((k) => k.dir.z)).normalize().multiplyScalar(l); o.look.set(g((k) => k.off.x), g((k) => k.off.y), g((k) => k.off.z)).multiplyScalar(l); o.up.set(g((k) => k.up.x), g((k) => k.up.y), g((k) => k.up.z)).normalize(); o.fov = g((k) => k.fov); return o;
}
