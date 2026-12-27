/* Kilometres everywhere. The origin is on the ground in the middle of Mauritius: x east, y up, z south. */
export const R = 6371, CX = 1, CZ = 0.4, HALF = 36, EX = 1.55;
const LAT = -20.25 * Math.PI / 180, LON = 57.55 * Math.PI / 180, f = (x) => x.toFixed(7);

export const COMMON = /* glsl */ `
  precision highp float; uniform vec3 uSun, uCam; uniform float uT, uAir, uNight; varying vec3 vP, vN;
  const float R = 6371.; const vec3 C = vec3(0., -6371., 0.);
  float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + 1.), f.x), f.y); }
  vec3 sunCol(){ float e = uSun.y; return mix(vec3(1.5, .52, .2), vec3(1.42, 1.22, .98), smoothstep(.0, .45, e)) * smoothstep(-.06, .10, e) * 1.9; }
  float dayAmt(){ return smoothstep(-.16, .22, uSun.y); }
  /* the sky from inside the air. Warm at the edges, never blue */
  vec3 sky(vec3 d){
    float y = max(d.y, 0.), day = dayAmt(), low = 1. - smoothstep(.05, .5, uSun.y), s = max(dot(d, uSun), 0.);
    vec3 zen = mix(vec3(.17, .215, .20), vec3(.115, .085, .10), low), hor = mix(vec3(.72, .60, .43), vec3(.86, .40, .19), low);
    vec3 c = mix(hor, zen, pow(y, .42)); c = mix(c, zen * 1.15, low * (1. - pow(s, 1.5)) * .62);
    c += vec3(1., .46, .18) * (pow(s, 6.) * .5 + pow(s, 60.) * .5) * low; c += vec3(1., .86, .66) * pow(s, 300.) * 1.2;
    vec3 n = mix(vec3(.030, .026, .030), vec3(.007, .0065, .009), pow(y, .5)); return mix(n, c, day);
  }
  vec3 film(vec3 x){ x = max(x, 0.); x = (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14); return pow(clamp(x, 0., 1.), vec3(1. / 2.2)); }
  vec4 done(vec3 c){ c = film(c); return vec4(c + (h21(gl_FragCoord.xy + fract(uT) * 60.) - .5) / 150., 1.); }
  vec3 haze(vec3 c, vec3 p){ vec3 v = p - uCam; float l = length(v), h = max(max(uCam.y, p.y), 0.), k = (1. - exp(-l * .0072 * exp(-h / 9.))) * .92; vec3 d = v / l; d.y = abs(d.y) * .35 + .015; return mix(c, sky(normalize(d)), k * min(1., uAir * 1.4)); }
`;
export const VERT = /* glsl */ `varying vec3 vP, vN; varying vec3 vO; void main(){ vO = position; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;

/* drawn behind everything: space, the rim of the air, or the sky itself, depending on how high we are */
export const SKY_V = /* glsl */ `varying vec3 vD; uniform mat4 uInv; uniform vec3 uCam; void main(){ vec4 a = uInv * vec4(position.xy, 1., 1.); vD = a.xyz / a.w - uCam; gl_Position = vec4(position.xy, 1., 1.); }`;
export const SKY_F = COMMON + /* glsl */ `varying vec3 vD; void main(){
    vec3 d = normalize(vD), o = uCam - C, c = vec3(.0052, .0044, .0050); c += vec3(.012, .008, .007) * pow(vn(d.xy * 3. + d.z * 2.) * vn(d.zy * 5. + 4.), 1.5);
    float b = -dot(o, d); if (b > 0.) { vec3 q = o + d * b; float h = length(q) - R; if (h > -40.) { vec3 n = normalize(q); float lit = smoothstep(-.25, .35, dot(n, uSun)), g = exp(-max(h, 0.) / 70.), g2 = exp(-max(h, 0.) / 260.); c += (vec3(1., .62, .36) * g * .75 + vec3(.55, .42, .34) * g2 * .28) * lit * (1. - uAir); } }
    c = mix(c, sky(d), uAir); gl_FragColor = done(c); }`;

/* one mesh for the whole Earth, finest around the island, so there is never a seam on the way down */
export const GLOBE_F = COMMON + /* glsl */ `varying vec3 vO; uniform sampler2D tE, tK, tL, tA; uniform float uAlt, uCloud;
  void main(){
    vec3 d = normalize(vO - C), n = normalize(vP - C), e = d.x * vec3(${f(-Math.sin(LON))}, ${f(Math.cos(LON))}, 0.) + d.y * vec3(${f(Math.cos(LAT) * Math.cos(LON))}, ${f(Math.cos(LAT) * Math.sin(LON))}, ${f(Math.sin(LAT))}) - d.z * vec3(${f(-Math.sin(LAT) * Math.cos(LON))}, ${f(-Math.sin(LAT) * Math.sin(LON))}, ${f(Math.cos(LAT))});
    vec2 g = vec2(atan(e.y, e.x) / 6.2831853 + .5, asin(clamp(e.z, -1., 1.)) / 3.14159265 + .5); float lod = clamp(log2(uAlt / 5200.), 0., 6.);
    vec3 k = textureLod(tK, g, lod).rgb; float sea = smoothstep(.25, .75, k.r), nl = dot(n, uSun), day = smoothstep(-.08, .22, nl); vec3 v = normalize(uCam - vP), l = uSun;
    vec3 land = pow(textureLod(tE, g, lod).rgb, vec3(2.2)) * 1.7; vec3 wat = vec3(.0095, .0185, .0190);
    float near = 1. - smoothstep(24., 34., max(abs(vO.x - 1.), abs(vO.z - .4))) ; near *= step(0., d.y) * (1. - smoothstep(4000., 9000., uAlt)); float lag = 0.;
    if (near > 0.) { vec2 iu = (vO.xz - vec2(${CX.toFixed(1)}, ${CZ.toFixed(1)})) / ${(2 * HALF).toFixed(1)} + .5; iu.y = 1. - iu.y; vec3 a = pow(texture2D(tL, iu).rgb, vec3(2.2)); vec3 x = texture2D(tA, iu).rgb; lag = x.b * (1. - x.g) * near; wat = mix(wat, a * 1.05, near * smoothstep(0., .12, x.b)); }
    /* water moves only when we are close enough to see it */
    float far = length(vP - uCam), w1 = 1. - smoothstep(2., 26., far), w2 = 1. - smoothstep(24., 300., far); vec2 q = vO.xz; vec3 m = n;
    if (w2 > 0.) { vec2 s = vec2(vn(q * 1.3 + uT * .05) - vn(q * 1.3 + 7.3 - uT * .04), vn(q * 1.3 + 3.1 + uT * .04) - vn(q * 1.3 - 5.7)) * .034 * w2; if (w1 > 0.) s += vec2(vn(q * 9. + uT * .5) - vn(q * 9. + 9.1 - uT * .4), vn(q * 9. + 4.7 - uT * .45) - vn(q * 9. - 3.3 + uT * .3)) * .13 * w1; m = normalize(n + vec3(s.x, 0., s.y)); }
    vec3 hv = normalize(l + v); float gl = pow(max(dot(m, hv), 0.), mix(26., 240., w2)), fr = .02 + .98 * pow(1. - max(dot(m, v), 0.), 5.); vec3 r = reflect(-v, m); r.y = abs(r.y);
    vec3 S = sunCol(); S = mix(vec3(2.5, 2.2, 1.85) * day, S * smoothstep(-.02, .05, nl), uAir);
    vec3 amb = mix(vec3(.02), sky(vec3(0., 1., 0.)) * 1.4 + .004, uAir);
    vec3 cw = wat * (S * max(nl, 0.) * .85 + amb) + mix(vec3(.035, .03, .026) * day, sky(r), uAir) * fr * .8 + S * vec3(1., .82, .62) * gl * mix(.035, .42, w2) * smoothstep(-.02, .06, nl);
    vec3 cl = land * (S * max(nl, 0.) + amb) + vec3(1., .56, .24) * k.g * k.g * 1.4 * (1. - day) * (1. - near); vec3 c = mix(cl, cw, max(sea, near));
    float cd = uCloud * textureLod(tK, g + vec2(uT * .00012, 0.), max(0., lod - .6)).b; float sh = uCloud * textureLod(tK, g + vec2(uT * .00012 - .0016, .0012), lod).b; c *= 1. - sh * .45; c = mix(c, vec3(.80, .73, .65) * (.04 + .95 * day * (.35 + .65 * max(nl, 0.))) , cd * .82);
    float rim = pow(1. - max(dot(n, v), 0.), 3.2); c += vec3(1., .60, .36) * rim * day * .62 * (1. - uAir);
    gl_FragColor = done(haze(c, vP)); }`;

export const LAND_F = COMMON + /* glsl */ `varying vec3 vO; uniform sampler2D tL, tS, tA, tH; uniform float uSteps;
  float hgt(vec2 p){ vec2 u = (p - vec2(${CX.toFixed(1)}, ${CZ.toFixed(1)})) / ${(2 * HALF).toFixed(1)} + .5; return texture2D(tH, u).r * ${EX.toFixed(2)}; }
  void main(){
    vec2 iu = (vO.xz - vec2(${CX.toFixed(1)}, ${CZ.toFixed(1)})) / ${(2 * HALF).toFixed(1)} + .5; iu.y = 1. - iu.y; vec3 x = texture2D(tA, iu).rgb; if (x.g < .5) discard;
    vec3 a = pow(texture2D(tL, iu).rgb, vec3(2.2)) * .66; a = mix(vec3(dot(a, vec3(.3, .55, .15))) * vec3(1.12, 1., .82), a, .74); vec3 s = texture2D(tS, iu).rgb, v = normalize(uCam - vP); float far = length(uCam - vP);
    vec2 g = (s.rg - .5) / .45 * ${EX.toFixed(2)}; float close = 1. - smoothstep(4., 26., far); if (close > 0.) { g += vec2(vn(vO.xz * 14.) - .5, vn(vO.xz * 14. + 31.) - .5) * .5 * close; a *= 1. + (vn(vO.xz * 32.) - .5) * .5 * close; }
    vec3 n = normalize(vec3(g.x, 1., g.y)); float nl = max(dot(n, uSun), 0.), sh = 1.;
    if (uSun.y > -.03 && nl > 0.) { vec3 l = normalize(uSun + vec3(0., .015, 0.)); vec2 dir = l.xz / max(length(l.xz), .001); float t = l.y / max(length(l.xz), .001), y = vO.y + .006, j = h21(gl_FragCoord.xy), st = min(1.35 / max(t, .06), 9.) / uSteps, occ = 0.; for (float i = 0.; i < 14.; i++) { if (i >= uSteps) break; float k = (i + j) * st + .05; occ = max(occ, (hgt(vO.xz + dir * k) - (y + k * t)) / (k * .09 + .02)); } sh = 1. - clamp(occ, 0., 1.); }
    vec3 S = sunCol(), amb = (sky(vec3(0., 1., 0.)) * (.9 + .5 * n.y) + sky(normalize(vec3(-uSun.x, .25, -uSun.z))) * .35 + vec3(.004, .0035, .004)) * s.b;
    vec3 c = a * (S * nl * sh * (.55 + .45 * s.b) + amb * 1.25); float tw = .82 + .18 * sin(uT * 2. + h21(floor(vO.xz * 9.)) * 40.);
    float pt = mix(1., smoothstep(.60, .92, vn(vO.xz * 26.)) * 3.4, 1. - smoothstep(18., 60., far)); c += (vec3(1., .47, .17) * pow(x.r, 2.1) * 1.5 * mix(.45, 1., pt) + vec3(1., .74, .44) * pow(x.r, 1.5) * 1.9 * pt * pt * .5) * uNight * tw;
    gl_FragColor = done(haze(c, vP)); }`;

export const CLOUD_F = COMMON + /* glsl */ `uniform sampler2D tK; uniform float uA; void main(){ vec2 q = vP.xz; vec2 w = q + vec2(uT * .05, 0.); float a = vn(w * .11) * .5 + vn(w * .23 + 9.) * .27 + vn(w * .51 + 4.) * .15 + vn(w * 1.13) * .08, r = length(q - vec2(1., 1.)), k = smoothstep(.60, .92, a + smoothstep(22., 90., r) * .10) * (1. - smoothstep(110., 170., r));
    k *= uA * smoothstep(.3, 6., abs(uCam.y - vP.y)); if (k < .004) discard; vec3 c = sunCol() * (.20 + .22 * max(uSun.y, 0.)) + sky(vec3(0., 1., 0.)) * .8; c = haze(c * (1.1 - .35 * a), vP); gl_FragColor = vec4(film(c), k * .72); }`;

/* the other planets. Two or three colours each, light from the real sun in the middle */
export const PLANET_F = COMMON + /* glsl */ `varying vec3 vO; uniform vec3 uS, uA, uB; uniform float uKind, uHot; void main(){ vec3 n = normalize(vN), v = normalize(uCam - vP), l = normalize(uS - vP), o = normalize(vO); if (uKind > 8.5) { float g = .6 + .4 * vn(o.xy * 9. + uT * .1); gl_FragColor = done(mix(vec3(6., 2.7, 1.), vec3(9., 6.4, 3.6), pow(max(dot(n, v), 0.), .6)) * g); return; }
    float t; if (uKind > .5) { float w = vn(vec2(atan(o.z, o.x) * 3., o.y * 7.)) * .5; t = .5 + .5 * sin(o.y * 21. + w * 2.4 + sin(o.y * 47.) * .7); t = mix(t, vn(vec2(atan(o.z, o.x) * 9., o.y * 60.)), .25); } else t = vn(o.xy * 3.1 + o.z * 2.) * .6 + vn(o.zy * 8.) * .4;
    float d = max(dot(n, l), 0.); vec3 c = mix(uA, uB, t) * (d * 2.4 + .012); c += uB * pow(1. - max(dot(n, v), 0.), 3.) * (.35 * smoothstep(-.3, .5, dot(n, l)) + uHot * .9); gl_FragColor = done(c); }`;
export const RING_F = COMMON + /* glsl */ `varying vec3 vO; uniform vec3 uS, uPC; uniform float uPR; void main(){ float r = length(vO.xy), u = (r - 1.28) / 1.05; float a = smoothstep(0., .05, u) * smoothstep(1., .94, u) * (.35 + .5 * vn(vec2(r * 34., 1.)) + .2 * vn(vec2(r * 110., 4.))) * (1. - .85 * smoothstep(.02, .0, abs(u - .66) - .02)); vec3 l = normalize(uS - vP), p = vP - uPC; float b = dot(p, l), s = b < 0. ? smoothstep(uPR * .94, uPR * 1.04, length(p - l * b)) : 1.; gl_FragColor = vec4(film(vec3(.86, .66, .46) * (.12 + .95 * s)), a * .85); }`;
export const GLOW_F = /* glsl */ `precision highp float; varying vec2 vU; uniform float uA; void main(){ float r = length(vU - .5) * 2.; float g = pow(max(1. - r, 0.), 3.2) * .55 + .012 / (r * r + .012) * .5 * max(1. - r, 0.); gl_FragColor = vec4(vec3(1., .66, .36) * g * uA, 1.); }`;
export const STAR_V = /* glsl */ `attribute vec4 s; varying vec4 vC; uniform float uPx; void main(){ gl_Position = vec4(position.xy, 0., 1.); gl_PointSize = s.x * uPx; vC = vec4(s.y, s.z, s.w, s.x); }`;
export const STAR_F = /* glsl */ `precision highp float; varying vec4 vC; void main(){ vec2 p = gl_PointCoord - .5; float r = length(p) * 2., g = exp(-r * r * 5.5) + .35 * smoothstep(.45, .1, r); vec3 c = mix(vec3(1., .72, .46), vec3(.97, .95, .93), vC.y); gl_FragColor = vec4(c * g * vC.x, 1.); }`;
