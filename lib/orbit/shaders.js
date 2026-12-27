/* Kilometres everywhere. The origin is on the ground in the middle of Mauritius: x east, y up, z south.
   Light is physical and unclamped; the last pass turns it into a picture, the way a camera would. */
export const R = 6371, CX = 1, CZ = 0.4, HALF = 36, EX = 1.45;
const LAT = -20.25 * Math.PI / 180, LON = 57.55 * Math.PI / 180, f = (x) => x.toFixed(7), IU = `(p - vec2(${CX.toFixed(1)}, ${CZ.toFixed(1)})) / ${(2 * HALF).toFixed(1)} + .5`;

const AIR = /* glsl */ `
  precision highp float; precision highp int; uniform vec3 uSun, uCam; uniform sampler2D tT;
  const float PI = 3.14159265, R = 6371., RT = 6471., E = 20.; const vec3 C = vec3(0., -6371., 0.), BR = vec3(5.802e-3, 13.558e-3, 33.1e-3), BO = vec3(.650e-3, 1.881e-3, .085e-3); const float BM = 3.2e-3, BMA = 3.6e-3;
  float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  vec3 T(float h, float mu){ return texture2D(tT, vec2((mu + .3) / 1.3, sqrt(clamp(h, 0., 100.) / 100.) * .984 + .008)).rgb; }
  /* light gathered by the air along a line. pw 1: even steps, 2: closer together at the far end */
  vec3 air(vec3 o, vec3 d, float a, float b, float N, float pw, float j, out vec3 tr){
    float c = dot(d, uSun), pr = .0596831 * (1. + c * c), g = .78, pm = .1193662 * (1. - g * g) * (1. + c * c) / ((2. + g * g) * pow(1. + g * g - 2. * g * c, 1.5)); vec3 L = vec3(0.), od = vec3(0.); tr = vec3(1.);
    for (float i = 0.; i < 32.; i++) { if (i >= N) break; float u0 = i / N, u1 = (i + 1.) / N, um = (i + j) / N; if (pw > 1.5) { u0 = 1. - (1. - u0) * (1. - u0); u1 = 1. - (1. - u1) * (1. - u1); um = 1. - (1. - um) * (1. - um); } float ds = (u1 - u0) * (b - a); vec3 q = o + d * (a + um * (b - a)); float r = length(q), h = max(r - R, 0.), mu = dot(q, uSun) / r; float rr = exp(-h / 8.), rm = exp(-h / 1.2), ro = max(0., 1. - abs(h - 25.) / 15.);
      vec3 sr = BR * rr, ext = sr + vec3(BMA * rm) + BO * ro, st = exp(-ext * ds); vec3 sun = T(h, mu), ms = T(h, mix(mu, .35, .25) + .03) * .024; vec3 s = (sr * pr + BM * rm * pm) * sun + (sr + BM * rm) * ms; L += tr * s * (1. - st) / max(ext, vec3(1e-7)); tr *= st; }
    return L * E; }
  vec2 hit(vec3 o, vec3 d, float r){ float b = dot(o, d), c = dot(o, o) - r * r, q = b * b - c; if (q < 0.) return vec2(1e9, -1e9); q = sqrt(q); return vec2(-b - q, -b + q); }
`;
const LUT_UV = /* glsl */ `
  uniform sampler2D tSky; uniform float uDip, uSaz;
  vec3 sky(vec3 d){ float e = asin(clamp(d.y, -1., 1.)) + uDip, a = atan(d.z, d.x) - uSaz; return textureLod(tSky, vec2(a / 6.2831853 + .5, .5 + .5 * sign(e) * sqrt(min(1., abs(e) / 1.5708))), 0.).rgb; }
  vec3 dome(){ return (textureLod(tSky, vec2(.5, .88), 5.).rgb * .6 + textureLod(tSky, vec2(.5, .66), 5.).rgb * .4) * PI; }
`;
export const COMMON = AIR + LUT_UV + /* glsl */ `
  uniform float uT, uAir, uNight, uEx, uAlt, uN; varying vec3 vP, vN; const vec3 MOON = vec3(-.62, .52, .585);
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + 1.), f.x), f.y); }
  vec4 done(vec3 c){ return vec4(min(max(c, 0.) * uEx, 180.), 1.); }
  vec3 far(vec3 c, vec3 p){ vec3 o = uCam - C, v = p - uCam; float l = length(v); v /= l; float a = 0.; if (uAlt > 99.) a = max(0., hit(o, v, RT).x); vec3 tr, s = air(o, v, a, l, uN, uAlt > 30. ? 2. : 1., uAlt > 30. ? .5 : ign(gl_FragCoord.xy) * .8 + .1, tr); float k = mix(.48, mix(.36, .62, uNight + (1. - uNight) * smoothstep(.30, .04, uSun.y)), uAir); return c * pow(tr, vec3(k)) + s * k; }
  float ggx(float nh, float a){ a *= a; float d = nh * nh * (a - 1.) + 1.; return a / (PI * d * d); }
  uniform sampler2D tC; uniform float uPuff; float heap(vec2 p){ float m = texture2D(tC, p / 143. + .31).b; vec2 q = p / 41. + vec2(vn(p / 44. + 5.), vn(p / 44. + 17.)) * .30; float h = texture2D(tC, q + vec2(uT * .0004, 0.)).r; float n = vn(p / 23. + 3.7) * .6 + vn(p / 61. - 8.1) * .7 - .35, isle = 1. - smoothstep(20., 40., length(p - vec2(1., 2.))); return clamp(h * 1.2 - .42 * (1. - smoothstep(0., .5, m)) - .5 * n - .22 * isle, 0., 1.); }
  float shadeOf(vec3 p){ if (uPuff < .01 || uSun.y < .04) return 1.; return 1. - .72 * uPuff * smoothstep(.0, .3, heap(p.xz + uSun.xz / uSun.y * 2.)); }
`;
export const VERT = /* glsl */ `varying vec3 vP, vN; varying vec3 vO; varying vec2 vUv; void main(){ vO = position; vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
export const QUAD = 'varying vec2 vU; void main(){ vU = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';

/* the whole sky as seen from here, worked out small once a frame */
export const LUT_F = AIR + /* glsl */ `varying vec2 vU; uniform float uDip, uSaz; void main(){ float k = vU.y * 2. - 1., e = sign(k) * k * k * 1.5708 - uDip, a = (vU.x - .5) * 6.2831853 + uSaz; vec3 d = vec3(cos(e) * cos(a), sin(e), cos(e) * sin(a)), o = vec3(0., R + max(uCam.y, .05), 0.); vec2 g = hit(o, d, R - .02), t = hit(o, d, RT); float b = g.x > 0. && g.x < 1e8 ? g.x : t.y; vec3 tr, c = air(o, d, 0., b, 28., 1., .5, tr); gl_FragColor = vec4(c, 1.); }`;

export const SKY_V = /* glsl */ `varying vec3 vD; uniform mat4 uInv; uniform vec3 uCam; void main(){ vec4 a = uInv * vec4(position.xy, 1., 1.); vD = a.xyz / a.w - uCam; gl_Position = vec4(position.xy, 1., 1.); }`;
export const SKY_F = COMMON + /* glsl */ `varying vec3 vD; uniform sampler2D tM; uniform float uMilky; void main(){
    vec3 d = normalize(vD), o = uCam - C, c = vec3(0.), tr = vec3(1.); vec3 q = vec3(dot(d, vec3(.28, .52, .807)), dot(d, vec3(.67, -.70, .22)), dot(d, vec3(.688, .487, -.538))); vec3 m = textureLod(tM, vec2(atan(q.z, q.x) / 6.2831853 + .5, asin(clamp(q.y, -1., 1.)) / PI + .5), 0.).rgb; vec3 deep = m * m * uMilky / uEx;
    if (uAir < 1.) { vec2 t = hit(o, d, RT); if (t.y > 0.) c = air(o, d, max(t.x, 0.), t.y, uN * 2.5, 1., ign(gl_FragCoord.xy), tr); }
    if (uAir > 0.) { vec3 s = sky(d); float up = max(d.y, 0.); s += (vec3(.0016, .0019, .0025) + vec3(.0052, .0034, .0021) * exp(-up * 9.)) * uNight; vec3 t2 = T(max(uCam.y, 0.), d.y); float r = acos(clamp(dot(d, uSun), -1., 1.)); s += E * t2 * vec3(1., .93, .84) * 900. * smoothstep(.0078, .0062, r); c = mix(c, s, uAir); tr = mix(tr, t2, uAir); }
    gl_FragColor = done(c + deep * tr); }`;

/* one mesh for the whole Earth, finest around the island, so there is never a seam on the way down */
export const GLOBE_F = COMMON + /* glsl */ `varying vec3 vO; uniform sampler2D tE, tK, tB, tL, tA, tW; uniform float uCloud, uMap;
  vec2 slope(vec2 q){ return (texture2D(tW, q).rg - .502) * 7.08; }
  void main(){
    vec3 d = normalize(vO - C), n = normalize(vP - C), e = d.x * vec3(${f(-Math.sin(LON))}, ${f(Math.cos(LON))}, 0.) + d.y * vec3(${f(Math.cos(LAT) * Math.cos(LON))}, ${f(Math.cos(LAT) * Math.sin(LON))}, ${f(Math.sin(LAT))}) - d.z * vec3(${f(-Math.sin(LAT) * Math.cos(LON))}, ${f(-Math.sin(LAT) * Math.sin(LON))}, ${f(Math.cos(LAT))});
    vec2 g = vec2(atan(e.y, e.x) / 6.2831853 + .5, asin(clamp(e.z, -1., 1.)) / PI + .5); vec3 v = uCam - vP; float fr = length(v); v /= fr; float nv = max(dot(n, v), .02), lod = clamp(log2(fr * .00072 / sqrt(nv) / uMap), 0., 7.);
    vec3 k = textureLod(tK, g, lod).rgb; float sea = smoothstep(.35, .7, k.b), mu = dot(n, uSun), nl = max(mu, 0.); vec3 S = E * T(0., mu);
    float near = (1. - smoothstep(25., 34., max(abs(vO.x - ${CX.toFixed(1)}), abs(vO.z - ${CZ.toFixed(1)})))) * step(0., d.y) * (1. - smoothstep(4000., 9000., uAlt)); sea = max(sea, near);
    vec3 amb = mix(vec3(.10, .16, .28) * E * .22 * smoothstep(-.12, .5, mu), dome(), uAir), sun = S; if (near > 0. || uPuff > .01) sun *= shadeOf(vP);
    /* water: colour from below, sky from above, and a road of light towards the sun */
    vec3 wat = vec3(.0026, .0105, .0190); vec2 iu; vec3 ax = vec3(0.); if (near > 0.) { vec2 p = vO.xz; iu = ${IU}; iu.y = 1. - iu.y; vec3 a = pow(texture2D(tL, iu).rgb, vec3(2.2)) / 1.6; ax = texture2D(tA, iu).rgb; wat = mix(wat, a, near); }
    vec3 c = vec3(0.);
    if (sea > .01) {
      float w = 1. - smoothstep(120., 420., fr); vec3 m = n; float rough = .30; if (w > 0.) { vec2 q = vO.xz, s = slope(q * 1.9 + uT * vec2(.0042, .0024)) * .070 + slope(q.yx * vec2(5.3, -5.3) + uT * vec2(-.009, .012)) * .075 + slope(q * 17. + uT * vec2(.040, .022)) * .085; s += slope(q * .23 + uT * .0007) * .022; float calm = 1. - .55 * smoothstep(.02, .3, ax.b) * near; m = normalize(n - vec3(s.x, 0., s.y) * w * calm); rough = mix(.30, mix(.075, .27, smoothstep(.15, 14., fr)), w); }
      if (dot(m, v) < .03) m = normalize(m + v * (.03 - dot(m, v)) * 1.5); float mv = max(dot(m, v), .02), F = .02 + .98 * pow(1. - mv, 5. * exp(-2.69 * rough)) / (1. + 22.7 * pow(rough, 1.5)); vec3 h = normalize(uSun + v), r = reflect(-v, m); r.y = abs(r.y) + .012;
      vec3 env = mix(vec3(.012, .02, .035) * E * .25 * smoothstep(-.1, .4, mu), sky(normalize(r)), uAir); float sp = ggx(max(dot(m, h), 0.), rough) * (.02 + .98 * pow(1. - max(dot(v, h), 0.), 5.)) / (4. * max(mix(nv, 1., .3), .08));
      c = wat * (sun * nl + amb) / PI * 1.35 + env * F + sun * smoothstep(-.02, .03, mu) * min(sp, 60.);
      if (uNight > 0.) { vec3 hm = normalize(MOON + v); c += uNight * vec3(.74, .84, 1.) * .22 * min(ggx(max(dot(m, hm), 0.), rough), 40.) * .03; if (uAlt < 4. && uAir > .5) { vec2 dir = normalize(-v.xz + m.xz * .9); float st = 0., j = h21(gl_FragCoord.xy * .37 + fract(uT) * 9.); for (float i = 0.; i < 6.; i++) { vec2 p = vO.xz + dir * (.25 + (i + j) * 1.7); vec2 u = ${IU}; u.y = 1. - u.y; vec3 a = textureLod(tA, u, 3.6).rgb; st += a.r * a.r * a.g * 1.9 / (1. + i * .35); } c += uNight * vec3(1., .56, .24) * st * F * 1.5; } }
    }
    if (sea < .99) {
      float t = 1. / 2048.; vec2 b = vec2(textureLod(tB, g + vec2(t, 0.), lod - 2.).r - textureLod(tB, g - vec2(t, 0.), lod - 2.).r, textureLod(tB, g + vec2(0., 2. * t), lod - 2.).r - textureLod(tB, g - vec2(0., 2. * t), lod - 2.).r); vec3 ea = normalize(cross(vec3(0., ${f(Math.sin(LAT))}, ${f(-Math.cos(LAT))}), d)), no = cross(d, ea); float bl = max(0., dot(normalize(n - (ea * b.x + no * b.y) * 2.4), uSun));
      vec3 a = pow(textureLod(tE, g, lod).rgb, vec3(2.2)); a = mix(vec3(dot(a, vec3(.3, .6, .1))), a, .86) * .82; c = mix(a * (sun * bl + amb) / PI, c, sea);
    }
    c += vec3(1., .60, .28) * pow(k.g, 1.7) * 5.5 * (1. - smoothstep(-.10, .06, mu)) * (1. - near);
    if (uCloud > 0.) { vec2 dr = vec2(uT * .00006, 0.), so = vec2(dot(uSun, normalize(cross(vec3(0., ${f(Math.sin(LAT))}, ${f(-Math.cos(LAT))}), d))), 0.); float cd = textureLod(tK, g + dr, lod).r, cs = textureLod(tK, g + dr + so * .0011, lod + .5).r, a = smoothstep(.06, .86, cd) * uCloud; c *= 1. - .55 * uCloud * smoothstep(.1, .9, textureLod(tK, g + dr + so * .0007, lod).r); vec3 cl = E * T(9., mu) * (max(mu + .04, 0.)) * (.80 + 1.1 * clamp(cd - cs, -.35, .35)) / PI * .92 + amb * .22; c = mix(c, cl, a * .96); }
    gl_FragColor = done(far(c, vP)); }`;

export const LAND_F = COMMON + /* glsl */ `varying vec3 vO; uniform sampler2D tL, tS, tA, tH; uniform float uSteps;
  float hgt(vec2 p){ return textureLod(tH, ${IU}, 0.).r * ${EX.toFixed(2)}; }
  void main(){
    vec2 p = vO.xz, iu = ${IU}; iu.y = 1. - iu.y; vec3 x = texture2D(tA, iu).rgb; if (x.g < .5) discard;
    vec3 a = pow(texture2D(tL, iu).rgb, vec3(2.2)) / 1.6, s = texture2D(tS, iu).rgb, v = uCam - vP; float fr = length(v); v /= fr;
    vec2 g = (s.rg - .502) / .45 * ${EX.toFixed(2)}; float close = 1. - smoothstep(6., 34., fr), tree = smoothstep(.02, -.01, a.r - a.g * .82); g += vec2(vn(p * 26.) - .5, vn(p * 26. + 31.) - .5) * (.35 + .8 * tree) * close; vec3 n = normalize(vec3(g.x, 1., g.y)); float nl = max(dot(n, uSun), 0.), sh = 1.;
    if (uSun.y > -.03 && nl > 0.) { float hl = max(length(uSun.xz), .001); vec2 dir = uSun.xz / hl; float t = max(uSun.y + .01, .01) / hl, y = vO.y + .008, j = ign(gl_FragCoord.xy), st = min(1.3 / max(t, .05), 11.) / uSteps, occ = 0.; for (float i = 0.; i < 16.; i++) { if (i >= uSteps) break; float k = (i + j) * st + .06; occ = max(occ, (hgt(p + dir * k) - (y + k * t)) / (k * .05 + .012)); } sh = 1. - clamp(occ, 0., 1.); }
    vec3 S0 = T(max(vP.y, 0.), uSun.y); S0 = mix(S0, vec3(dot(S0, vec3(.4, .4, .2))), .28 * smoothstep(.2, 0., uSun.y)); vec3 S = E * S0 * sh * shadeOf(vP), am = dome() * (.62 + .38 * n.y) * s.b;
    vec3 c = a / PI * (S * nl + am + S * .10 * max(uSun.y, 0.) * (1. - n.y) * 2.) * 1.08; c += a / PI * uNight * vec3(.70, .80, 1.) * .13 * max(dot(n, MOON), 0.);
    if (uNight > 0.) { float pt = mix(.55, smoothstep(.66, .95, vn(p * 34.)) * 4.2, 1. - smoothstep(24., 80., fr)), hue = vn(p * 11.); c += uNight * mix(vec3(1., .46, .15), vec3(1., .80, .56), smoothstep(.45, .9, hue)) * (pow(x.r, 1.6) * pt * 3.2 + pow(x.r, 2.4) * .16) * (.85 + .15 * sin(uT * 3. + hue * 90.)); }
    gl_FragColor = done(far(c, vP)); }`;

/* fair weather clouds with real thickness, marched through where the sun can get into them */
export const CLOUD_F = COMMON + /* glsl */ `const float YB = 1.55, TH = 1.7; float den(vec3 p, float l){ float y = (p.y - YB) / TH; if (y < 0. || y > 1.) return 0.; float h = heap(p.xz); if (h <= 0.) return 0.; float e = textureLod(tC, p.xz / 9.3 + p.y * .13, l).g; return smoothstep(0., .20, h - y * .92 - (1. - e) * .30 * (.35 + y)) * smoothstep(0., .07, y); }
  void main(){ vec3 d = normalize(vP - uCam); float len = min(TH / max(abs(d.y), .06), 9.), ds = len / uN / 2.4, tr = 1., j = ign(gl_FragCoord.xy + 3.); vec3 L = vec3(0.), S = E * T(3., uSun.y), am = dome() * .30; float c = dot(d, uSun), ph = mix(.0796 * (1. - .16) / pow(1.16 - .8 * c, 1.5) , .0796, .45) * 2.6; float r = length(vP.xz); if (r > 175.) discard;
    for (float i = 0.; i < 20.; i++) { if (i >= uN * 2.4 || tr < .03) break; vec3 p = vP + d * (i + j) * ds; float k = den(p, 1.); if (k > .01) { float od = den(p + uSun * .22, 2.) * .22 + den(p + uSun * .62, 3.) * .5 + den(p + uSun * 1.3, 3.) * .6, a = 1. - exp(-k * ds * 7.5); vec3 s = S * ph * (exp(-od * 6.) * .8 + exp(-od * 1.5) * .28) * 1.35 + am * (.35 + .65 * (p.y - YB) / TH); L += tr * a * s; tr *= 1. - a; } }
    float o = (1. - tr) * uPuff * (1. - smoothstep(95., 175., r)); if (o < .004) discard; vec3 q = far(L / max(1. - tr, .001), vP); gl_FragColor = vec4(min(q * uEx, 60.), o); }`;

export const PLANET_F = COMMON + /* glsl */ `varying vec3 vO; varying vec2 vUv; uniform sampler2D tP; uniform vec3 uS, uTint; uniform float uGas, uHot, uStar; void main(){ vec3 n = normalize(vN), v = normalize(uCam - vP), l = normalize(uS - vP); float nv = max(dot(n, v), 0.); vec3 a = pow(texture2D(tP, vUv).rgb, vec3(2.2)) * uTint; if (uStar > .5) { gl_FragColor = vec4(mix(vec3(1.), a * 1.5 + .25, .55) * vec3(1., .985, .955) * 52. * (.10 + .90 * pow(nv, .7)), 1.); return; }
    float d = dot(n, l), k = mix(max(d, 0.), smoothstep(-.06, 1., d) * 1.02, uGas); k *= mix(1., pow(nv, .32), uGas); vec3 c = a * E / PI * k * 1.25 + a * .006 + uTint * uHot * pow(1. - nv, 3.) * 1.6; gl_FragColor = done(c); }`;
export const RING_F = COMMON + /* glsl */ `varying vec3 vO; uniform sampler2D tP; uniform vec3 uS, uPC; uniform float uPR; void main(){ float u = (length(vO.xy) - 1.24) / 1.03; if (u < 0. || u > 1.) discard; vec4 t = texture2D(tP, vec2(u, .5)); vec3 l = normalize(uS - vP), p = vP - uPC; float b = dot(p, l), s = b < 0. ? smoothstep(uPR * .965, uPR * 1.02, length(p - l * b)) : 1.; gl_FragColor = vec4(pow(t.rgb, vec3(2.2)) * E / PI * uEx * (.02 + .75 * s), t.a * .95); }`;
export const STAR_V = /* glsl */ `attribute vec4 s; varying vec4 vC; uniform float uPx; void main(){ gl_Position = vec4(position.xy, 0., 1.); gl_PointSize = s.x * uPx; vC = vec4(s.y, s.z, s.w, s.x); }`;
export const STAR_F = /* glsl */ `precision highp float; varying vec4 vC; void main(){ vec2 p = gl_PointCoord - .5; float r = length(p) * 2., g = exp(-r * r * 9.) * 1.5; vec3 c = mix(vec3(1., .66, .38), vec3(.90, .95, 1.), vC.y); gl_FragColor = vec4(c * c * g * vC.x * vC.x * 1.9, 1.); }`;

/* the camera: glare from bright things, then film */
export const DOWN_F = /* glsl */ `precision highp float; varying vec2 vU; uniform sampler2D tI; uniform vec2 uPix; uniform float uFirst; vec3 s(float x, float y){ return min(texture2D(tI, vU + vec2(x, y) * uPix).rgb, vec3(120.)); } vec3 q(vec3 a, vec3 b, vec3 c, vec3 d){ if (uFirst < .5) return (a + b + c + d) * .25; vec4 w = 1. / (1. + vec4(max(a.r, max(a.g, a.b)), max(b.r, max(b.g, b.b)), max(c.r, max(c.g, c.b)), max(d.r, max(d.g, d.b)))); return (a * w.x + b * w.y + c * w.z + d * w.w) / dot(w, vec4(1.)); }
  void main(){ vec3 a = s(-2., 2.), b = s(0., 2.), c = s(2., 2.), d = s(-2., 0.), e = s(0., 0.), f = s(2., 0.), g = s(-2., -2.), h = s(0., -2.), i = s(2., -2.), j = s(-1., 1.), k = s(1., 1.), l = s(-1., -1.), m = s(1., -1.); gl_FragColor = vec4(q(j, k, l, m) * .5 + (q(a, b, d, e) + q(b, c, e, f) + q(d, e, g, h) + q(e, f, h, i)) * .125, 1.); }`;
export const UP_F = /* glsl */ `precision highp float; varying vec2 vU; uniform sampler2D tI; uniform vec2 uPix; uniform float uK; vec3 s(float x, float y){ return texture2D(tI, vU + vec2(x, y) * uPix).rgb; } void main(){ gl_FragColor = vec4((s(0., 0.) * 4. + (s(-1., 0.) + s(1., 0.) + s(0., 1.) + s(0., -1.)) * 2. + s(-1., 1.) + s(1., 1.) + s(-1., -1.) + s(1., -1.)) / 16. * uK, 1.); }`;
export const FILM_F = /* glsl */ `precision highp float; varying vec2 vU; uniform sampler2D tI, tG; uniform float uT, uAsp, uOpen;
  vec3 agx(vec3 c){
    const mat3 A = mat3(.6274, .0691, .0164, .3293, .9195, .0880, .0433, .0113, .8956), B = mat3(1.6605, -.1246, -.0182, -.5876, 1.1329, -.1006, -.0728, -.0083, 1.1187), I = mat3(.856627153315983, .137318972929847, .11189821299995, .0951212405381588, .761241990602591, .0767994186031903, .0482516061458583, .101439036467562, .811302368396859), O = mat3(1.1271005818144368, -.1413297634984383, -.14132976349843826, -.11060664309660323, 1.157823702216272, -.11060664309660294, -.016493938717834573, -.016493938717834257, 1.2519364065950405);
    c = I * (A * c); c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0., 1.); vec3 x = c * c, y = x * x; c = 15.5 * y * x - 40.14 * y * c + 31.96 * y - 6.868 * x * c + .4298 * x + .1191 * c - .00232;
    c = pow(max(c, 0.), vec3(1.42)) * 1.05; float l = dot(c, vec3(.2126, .7152, .0722)); c = l + (c - l) * 1.36; c = O * c; c = pow(max(c, 0.), vec3(2.2)); return clamp(B * c, 0., 1.); }
  float n(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uT * 7.) * 43758.5453); }
  void main(){ vec3 c = texture2D(tI, vU).rgb, g = texture2D(tG, vU).rgb; c = mix(c, g, .075) + g * .035; vec2 q = (vU - .5) * vec2(min(uAsp, 1.4), 1.); c *= 1. - .42 * smoothstep(.25, 1.1, dot(q, q) * 1.6); c = pow(agx(c * vec3(1.05, .985, .965)), vec3(1. / 2.2)); float l = dot(c, vec3(.33)); c += (n(gl_FragCoord.xy) + n(gl_FragCoord.xy + 17.) - 1.) * mix(.016, .007, l); gl_FragColor = vec4(c, 1.); }`;
