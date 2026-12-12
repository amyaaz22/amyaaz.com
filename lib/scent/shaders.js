/* GLSL for the scent film. Each scene is one fragment shader (plus particles for embers and mist). */
export const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

export const COMMON = `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes; uniform float uTime; uniform float uST; uniform vec2 uMouse; uniform vec2 uMVel; uniform float uPress;
float h11(float p){ p = fract(p*.1031); p *= p+33.33; p *= p+p; return fract(p); }
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
vec2 h22(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); p3 += dot(p3, p3.yzx+33.33); return fract((p3.xx+p3.yz)*p3.zy); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.); float a = h21(i), b = h21(i+vec2(1.,0.)), c = h21(i+vec2(0.,1.)), d = h21(i+vec2(1.,1.)); return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
const mat2 ROT = mat2(.8,.6,-.6,.8);
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<5;i++){ s += a*vn(p); p = ROT*p*2.02+17.; a *= .5; } return s; }
float fbm3(vec2 p){ float a = .5, s = 0.; for(int i=0;i<3;i++){ s += a*vn(p); p = ROT*p*2.02+17.; a *= .5; } return s; }
`;

export const SMOKE = `
float plume(vec2 p, float x0, float seed, float t){
  vec2 q = p - vec2(x0, -.75); float h = q.y; if (h < 0.) return 0.;
  float hn = h/1.75;
  vec2 w = vec2(fbm3(vec2(q.x*1.2 + seed, h*.8 - t*.8)), fbm3(vec2(q.x*1.2 + seed + 7., h*.8 - t*.8 + 3.))) - .5;
  float amp = .03 + .75*hn*hn;
  float sx = q.x + w.x*amp*2.2 + sin(h*1.6 + seed + uTime*.18)*.06*hn;
  float width = .018 + .30*pow(hn, 1.05);
  float core = exp(-pow(sx/width, 2.));
  float n = fbm(vec2(sx*4.5 + seed, h*1.1 - t*1.5 + w.y*1.6));
  float fil = smoothstep(.22, .9, n);
  float lam = mix(1., fil, smoothstep(.04, .38, hn));
  float fade = smoothstep(0., .1, hn)*(1. - smoothstep(.5, 1., hn));
  return core*lam*fade*(.45 + .9*n);
}
float smokeDens(vec2 p, float asp, float t){
  return plume(p, -.20*asp, 1.3, t) + .9*plume(p, .06*asp, 7.1, t*1.07) + .7*plume(p, .30*asp, 13.7, t*.93);
}
`;

/* A: attar oil, a heightfield of slow ripples lit from behind */
export const SIM_FRAG = `
precision highp float; varying vec2 vUv;
uniform sampler2D tPrev; uniform vec2 uTexel; uniform vec4 uDrop[3]; uniform float uC; uniform float uDamp; uniform float uAsp;
void main(){
  vec4 c = texture2D(tPrev, vUv); float h = c.r, hp = c.g;
  float l = texture2D(tPrev, vUv+vec2(uTexel.x,0.)).r + texture2D(tPrev, vUv-vec2(uTexel.x,0.)).r + texture2D(tPrev, vUv+vec2(0.,uTexel.y)).r + texture2D(tPrev, vUv-vec2(0.,uTexel.y)).r - 4.*h;
  float hn = (2.*h - hp + uC*l)*uDamp;
  for (int i=0;i<3;i++){ vec2 d = (vUv - uDrop[i].xy)*vec2(uAsp,1.); hn += uDrop[i].w*exp(-dot(d,d)/(uDrop[i].z*uDrop[i].z)); }
  vec2 e = min(vUv, 1.-vUv); hn *= mix(.9, 1., smoothstep(0., .05, min(e.x, e.y)));
  gl_FragColor = vec4(hn, h, 0., 1.);
}`;
export const OIL_FRAG = COMMON + `
uniform sampler2D tSim; uniform vec2 uTexel; uniform float uK;
void main(){
  float asp = uRes.x/uRes.y; vec2 uv = vUv;
  float hx = texture2D(tSim, uv+vec2(uTexel.x,0.)).r - texture2D(tSim, uv-vec2(uTexel.x,0.)).r;
  float hy = texture2D(tSim, uv+vec2(0.,uTexel.y)).r - texture2D(tSim, uv-vec2(0.,uTexel.y)).r;
  vec3 n = normalize(vec3(-hx*uK, -hy*uK, 1.));
  vec2 rp = ((uv + n.xy*.07) - .5)*vec2(asp, 1.);
  float r = length(rp);
  float lamp = exp(-r*r*1.35);
  float st = fbm3(rp*2.2 + vec2(0., uTime*.015));
  vec3 oil = mix(vec3(.03,.006,.002), vec3(.62,.17,.02), lamp*(.4 + .85*st));
  oil += vec3(.95,.38,.07)*pow(lamp, 5.)*.2;
  vec3 V = vec3(0.,0.,1.);
  vec3 L1 = normalize(vec3(-.55,.6,.6)), L2 = normalize(vec3(.65,-.25,.5)), L3 = normalize(vec3(.1,.9,.4));
  float s1 = pow(max(dot(n, normalize(L1+V)), 0.), 300.);
  float s2 = pow(max(dot(n, normalize(L2+V)), 0.), 140.);
  float s3 = pow(max(dot(n, normalize(L3+V)), 0.), 600.);
  float fres = pow(1. - max(n.z, 0.), 2.2);
  vec3 env = mix(vec3(.04,.025,.015), vec3(1.,.7,.4), smoothstep(-.3,.9, n.y*.9 + n.x*.35));
  float caus = smoothstep(.03, .35, length(n.xy));
  vec3 col = oil*mix(vec3(1.), vec3(.95,.45,.22), caus*.8)*(.8 + .4*caus) + vec3(1.,.86,.6)*(s1*1.5 + s2*.5 + s3*1.8) + env*fres*.5 + vec3(.95,.32,.06)*caus*.12;
  col *= smoothstep(1.15, .15, r*1.12);
  gl_FragColor = vec4(col, 1.);
}`;

/* B: bakhoor smoke, only the smoke */
export const SMOKE_FRAG = COMMON + SMOKE + `
uniform sampler2D tGlyph; uniform float uGlyphAmt;
void main(){
  float asp = uRes.x/uRes.y; vec2 p = (vUv - .5)*vec2(asp, 1.); float t = uTime*.12;
  vec2 mp = (uMouse - .5)*vec2(asp, 1.); vec2 d = p - mp; float f = exp(-dot(d,d)*9.)*(.7 + uPress);
  vec2 pp = p + normalize(d + 1e-4)*f*.11 + vec2(-d.y, d.x)*f*.3 + uMVel*f*.05;
  float d0 = smokeDens(pp, asp, t);
  float d1 = smokeDens(pp + vec2(.022, -.016), asp, t);
  float lit = clamp(d0 - d1*.9, 0., 1.)*.9 + d0*.12;
  vec3 bg = mix(vec3(.008,.006,.006), vec3(.026,.017,.012), vUv.y) + vec3(.03,.016,.007)*exp(-length(p - vec2(-.55*asp*.5,.5))*1.6);
  vec3 body = mix(vec3(.46,.42,.4), vec3(.95,.66,.4), clamp(lit*1.6, 0., 1.));
  vec3 col = bg + body*(lit*1.0 + d0*.3)*clamp(d0*2., 0., 1.);
  gl_FragColor = vec4(col, 1.);
}`;

export const COAL_FRAG = COMMON + SMOKE + `
vec3 voro(vec2 x){ vec2 n = floor(x), f = fract(x); float d1 = 8., d2 = 8.; float id = 0.;
  for (int j=-1;j<=1;j++) for (int i=-1;i<=1;i++){ vec2 g = vec2(float(i), float(j)); vec2 o = h22(n+g); vec2 r = g + o - f; float d = dot(r,r);
    if (d < d1){ d2 = d1; d1 = d; id = h21(n+g); } else if (d < d2) d2 = d; }
  return vec3(sqrt(d1), sqrt(d2), id); }
void main(){
  float asp = uRes.x/uRes.y; vec2 p = (vUv - .5)*vec2(asp, 1.); float t = uTime*.12;
  vec2 ctr = vec2(0., -.2); vec2 dp = p - ctr; float rd = length(dp);
  float press = uPress;
  vec2 wp = dp + (vec2(fbm3(dp*4.), fbm3(dp*4. + 7.)) - .5)*.09;
  vec3 v = voro(wp*8. + vec2(3., 1.)); float edge = v.y - v.x; float crack = 1. - smoothstep(0., .06, edge); crack *= .55 + .6*fbm3(dp*9.);
  vec3 v2 = voro(wp*22.); crack += (1. - smoothstep(0., .05, v2.y - v2.x))*.35*fbm3(dp*6. + 3.);
  float heat = clamp(fbm(dp*3. + uTime*.12)*.9 + .35*sin(uTime*1.6 + v.z*6.28) + .15 + press*.3, 0., 1.);
  vec3 ash = mix(vec3(.045,.04,.036), vec3(.26,.235,.21), fbm(dp*16.));
  ash *= .65 + .5*fbm(dp*40.);
  vec3 glow = vec3(1.,.3,.04)*crack*heat*2.6 + vec3(1.,.6,.18)*pow(crack, 3.)*heat*1.6;
  vec3 coal = ash*(1. - crack*.7) + glow;
  coal += vec3(1.,.3,.05)*smoothstep(.34, .46, rd)*.5*heat;
  float disc = smoothstep(.47, .455, rd);
  vec3 bg = mix(vec3(.012,.009,.008), vec3(.04,.022,.014), 1. - vUv.y*.8);
  bg += vec3(1.,.35,.08)*exp(-rd*2.6)*.18*(.8 + .2*sin(uTime*3.));
  vec3 col = mix(bg, coal, disc);
  col += vec3(1.,.28,.05)*smoothstep(.5, .455, rd)*(1. - disc)*.5*heat;
  vec2 cc[5]; cc[0] = vec2(-.12, .0); cc[1] = vec2(.13, -.06); cc[2] = vec2(-.02, -.27); cc[3] = vec2(.2, -.3); cc[4] = vec2(-.2, -.24);
  float cr[5]; cr[0] = .075; cr[1] = .062; cr[2] = .082; cr[3] = .05; cr[4] = .058;
  float smk = 0.;
  for (int i=0;i<5;i++){
    vec2 c = ctr + cc[i]; vec2 d = p - c; float ang = atan(d.y, d.x); float fi = float(i);
    float rr = cr[i]*(1. + .3*sin(ang*3. + fi*2.) + .18*sin(ang*5. - fi*3.) + .12*(fbm(d*20. + fi) - .5));
    float sd = length(d) - rr; float m = smoothstep(.003, -.003, sd);
    if (m > 0.){
      float tex = fbm(d*34. + fi*3.);
      vec3 resin = mix(vec3(.16,.055,.012), vec3(.5,.2,.04), tex);
      vec3 nn = normalize(vec3(-d/rr*.9, .55 + .3*tex)); float sp = pow(max(dot(nn, normalize(vec3(-.5,.6,.7)) + vec3(0.,0.,1.)), 0.), 18.);
      float burn = .6 + .4*sin(uTime*2.1 + fi*1.7) + press*.3;
      float eg = smoothstep(-.035, 0., sd); vec3 hot = vec3(1.,.38,.06)*eg*burn*1.8;
      vec3 rc = resin + vec3(1.,.8,.5)*sp*.7 + hot;
      col = mix(col, rc, m);
    }
    if (i != 3 && i != 4) smk += smoke(p, c + vec2(0., rr*1.3), fi*5.3 + 2., t*(1. + fi*.07), .5 + .1*fi)*.5;
  }
  vec3 sm = smokeShade(clamp(smk, 0., 1.), vec3(1.,.45,.18)*.6);
  col += sm*.6;
  gl_FragColor = vec4(col, 1.);
}`;
export const SPARK_VERT = `
attribute vec4 aSeed; uniform float uTime; uniform vec2 uRes; uniform float uPress; varying float vA; varying float vF;
void main(){
  float life = 3. + aSeed.x*3.5; float age = mod(uTime*(1.+uPress*.5) + aSeed.y*life, life); float f = age/life;
  float asp = uRes.x/uRes.y;
  vec2 start = vec2((aSeed.z - .5)*.7, -.2 + (aSeed.w - .5)*.5);
  vec2 pos = start + vec2(sin(age*1.9 + aSeed.x*25.)*.035*age + (aSeed.z - .5)*.1*age, age*(.07 + .14*aSeed.w));
  float flick = .55 + .45*sin(uTime*19. + aSeed.y*70.);
  gl_Position = vec4(pos.x*2./asp, pos.y*2., 0., 1.);
  gl_PointSize = (2. + 6.*aSeed.w)*(1. - f)*uRes.y/1000.;
  vA = (1. - f)*(1. - f)*flick*smoothstep(0., .04, f); vF = f;
}`;
export const SPARK_FRAG = `
precision highp float; varying float vA; varying float vF;
void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, 0., d); a *= a;
  vec3 c = mix(vec3(1.,.8,.4), vec3(1.,.22,.04), vF); gl_FragColor = vec4(c*a*vA*3.2, a*vA); }`;

/* D: the spray */
export const MIST_FRAG = COMMON + `
uniform vec2 uBurst;
float plumeD(vec2 q, float a, float seed){
  vec2 ax = normalize(vec2(-1., .16)); float u = dot(q, ax); vec2 nrm = vec2(-ax.y, ax.x); float v = dot(q, nrm);
  if (u < 0. || a < 0.) return 0.;
  float fr = 1.5*(1. - exp(-a*2.4));
  float w = .02 + .30*pow(u, .85);
  float tb = fbm3(vec2(u*3.2 - a*1.4 + seed, v*3.4 + seed*2.)) - .5;
  float tb2 = fbm3(vec2(u*7. - a*2.2, v*7. + seed)) - .5;
  float vv = v + tb*(.04 + .5*u) + tb2*.05*u;
  float lat = exp(-pow(vv/w, 2.));
  float n = fbm(vec2(u*5. - a*2.6 + seed, vv*6.));
  float body = smoothstep(.28, .82, n + .22*(1. - u/max(fr, .01)));
  float front = smoothstep(fr, fr - .45, u)*smoothstep(0., .06, u);
  return lat*body*front*exp(-a*.62);
}
void main(){
  float asp = uRes.x/uRes.y; vec2 p = (vUv - .5)*vec2(asp, 1.);
  vec2 noz = vec2(asp*.5 + .06, .14); vec2 q = p - noz;
  vec3 bg = mix(vec3(.008,.011,.013), vec3(.032,.025,.018), smoothstep(-.6, .6, p.x*-.5 + p.y*.5 + .5));
  bg += vec3(.016,.012,.008)*fbm3(p*2. + uTime*.01);
  float m = plumeD(q, uTime - uBurst.x, 1.7) + .9*plumeD(q, uTime - uBurst.y, 5.3);
  float m2 = plumeD(q + vec2(.018, -.014), uTime - uBurst.x, 1.7) + .9*plumeD(q + vec2(.018, -.014), uTime - uBurst.y, 5.3);
  float lit = clamp(m - m2*.8, 0., 1.)*1.8 + m*.25;
  vec3 col = bg + vec3(1.,.82,.55)*lit*.5 + vec3(.9,.62,.34)*m*.1;
  gl_FragColor = vec4(col, 1.);
}`;
export const MIST_VERT = `
attribute vec4 aSeed; attribute vec2 aSeed2; uniform float uTime; uniform vec2 uRes; uniform vec2 uBurst; varying float vA;
void main(){
  float asp = uRes.x/uRes.y; vec2 noz = vec2(asp*.5 + .06, .14);
  float bt = aSeed.w < .5 ? uBurst.x : uBurst.y;
  float age = uTime - bt - aSeed.x*.14; float life = 1.8 + aSeed.y*2.4;
  if (age < 0. || age > life){ gl_Position = vec4(2.,2.,2.,1.); gl_PointSize = 0.; vA = 0.; return; }
  float f = age/life; float ang = (aSeed.z - .5)*.42 + .16;
  vec2 dir = vec2(-cos(ang), sin(ang)); float v0 = .5 + aSeed.y*aSeed.y*2.6; float k = 2.6 + aSeed.x*2.;
  float dist = v0*(1. - exp(-k*age))/k; vec2 pos = noz + dir*dist;
  float tw = age/(1. + age*.6);
  pos += vec2(sin(age*2.3 + aSeed.z*40.) + sin(age*4.1 + aSeed.y*31.)*.5, cos(age*1.9 + aSeed.y*27.) + cos(age*3.7 + aSeed.z*19.)*.5)*.03*tw*(.4 + dist);
  pos += vec2(-.01, -.02)*age*age*.1;
  float depth = aSeed2.x*aSeed2.x;
  float size = mix(1.3, 11., depth*depth)*(.6 + f*.7)*uRes.y/1000.;
  gl_Position = vec4(pos.x*2./asp, pos.y*2., 0., 1.); gl_PointSize = max(size, 1.8);
  float spark = pow(.5 + .5*sin(uTime*9. + aSeed2.y*90. + age*5.), 3.);
  vA = (1. - f)*(1. - f)*(.25 + .75*(1. - depth))*smoothstep(0., .05, f)*(.35 + .9*spark)*smoothstep(0., .06, age);
}`;
export const MIST_PFRAG = `
precision highp float; varying float vA;
void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .05, d); vec3 c = vec3(1., .85, .6); gl_FragColor = vec4(c*a*vA*5., a*vA); }`;

/* E: liquid gold */
export const LIQ_FRAG = COMMON + `
float field(vec2 p, float t){
  vec2 q = vec2(fbm(p + t*.5), fbm(p + vec2(5.2, 1.3) - t*.4));
  vec2 r = vec2(fbm(p + 3.*q + vec2(1.7, 9.2) + t*.35), fbm(p + 3.*q + vec2(8.3, 2.8) - t*.3));
  return fbm(p + 3.*r);
}
vec3 pal(float t){
  vec3 a = mix(vec3(.03,.008,.004), vec3(.42,.10,.015), smoothstep(0., .4, t));
  vec3 b = mix(vec3(.9,.46,.08), vec3(1.,.86,.52), smoothstep(.72, 1., t));
  return mix(a, b, smoothstep(.35, .8, t));
}
void main(){
  float asp = uRes.x/uRes.y; vec2 p = (vUv - .5)*vec2(asp, 1.)*1.5; float t = uTime*.07;
  vec2 mp = (uMouse - .5)*vec2(asp, 1.)*1.5; vec2 d = p - mp; float fm = exp(-dot(d,d)*3.)*(.6 + uPress);
  p += vec2(-d.y, d.x)*fm*.25 + uMVel*fm*.04;
  float f = field(p, t);
  vec3 n = normalize(vec3(-dFdx(f)*uRes.y*.55, -dFdy(f)*uRes.y*.55, 1.));
  float tt = smoothstep(.22, .78, f);
  vec3 base = pal(tt);
  vec3 V = vec3(0.,0.,1.); vec3 rf = reflect(-V, n);
  float sb1 = smoothstep(.15, .0, abs(rf.x + .35)*1.4 + abs(rf.y - .45)*.5) ;
  float sb2 = smoothstep(.2, .0, abs(rf.y + .5)*1.2 + abs(rf.x - .5)*.5);
  vec3 env = vec3(.05,.03,.02) + vec3(1.,.88,.65)*sb1*1.2 + vec3(1.,.6,.3)*sb2*.7 + vec3(.5,.3,.15)*smoothstep(-.2, .9, rf.y)*.3;
  float fres = .1 + .9*pow(1. - max(n.z, 0.), 3.);
  vec3 L = normalize(vec3(-.5,.6,.65)); float sp = pow(max(dot(n, normalize(L + V)), 0.), 240.);
  float sp2 = pow(max(dot(n, normalize(normalize(vec3(.6,-.4,.5)) + V)), 0.), 90.);
  vec3 col = base*(.55 + .6*max(n.z, 0.)) + env*fres*.9 + vec3(1.,.93,.78)*(sp*2. + sp2*.4);
  col += vec3(1.,.8,.4)*pow(smoothstep(.55, .95, f), 2.)*.25;
  col *= mix(.55, 1., smoothstep(1.35, .2, length(p*.7)));
  gl_FragColor = vec4(col, 1.);
}`;

/* post */
export const TRANS_FRAG = COMMON + `
uniform sampler2D tA; uniform sampler2D tB; uniform float uMix;
void main(){
  float asp = uRes.x/uRes.y; vec2 p = (vUv - .5)*vec2(asp, 1.);
  float n = fbm(p*2.4 + vec2(0., -uTime*.25))*.75 + .25*(1. - vUv.y);
  float th = mix(-.18, 1.12, uMix);
  float w = .09; float m = smoothstep(th - w, th + w, n);
  vec3 a = texture2D(tA, vUv).rgb, b = texture2D(tB, vUv).rgb;
  vec3 col = mix(b, a, m);
  float band = smoothstep(w*1.8, 0., abs(n - th)); float core = smoothstep(w*.7, 0., abs(n - th));
  col += vec3(1.,.38,.07)*band*band*1.5 + vec3(1.,.8,.45)*core*1.2;
  gl_FragColor = vec4(col, 1.);
}`;
export const BRIGHT_FRAG = `
precision highp float; varying vec2 vUv; uniform sampler2D tSrc;
void main(){ vec3 c = texture2D(tSrc, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c*smoothstep(.7, 1.6, l), 1.); }`;
export const BLUR_FRAG = `
precision highp float; varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uDir;
void main(){ vec3 s = texture2D(tSrc, vUv).rgb*.227; 
  s += (texture2D(tSrc, vUv + uDir*1.385).rgb + texture2D(tSrc, vUv - uDir*1.385).rgb)*.3162;
  s += (texture2D(tSrc, vUv + uDir*3.231).rgb + texture2D(tSrc, vUv - uDir*3.231).rgb)*.0703;
  s += (texture2D(tSrc, vUv + uDir*5.2).rgb + texture2D(tSrc, vUv - uDir*5.2).rgb)*.01;
  gl_FragColor = vec4(s, 1.); }`;
export const FINAL_FRAG = `
precision highp float; varying vec2 vUv; uniform sampler2D tScene; uniform sampler2D tBloom; uniform vec2 uRes; uniform float uTime; uniform float uFade; uniform float uBloom;
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x + .03))/(x*(2.43*x + .59) + .14), 0., 1.); }
void main(){
  vec2 c = vUv - .5; float ca = dot(c, c)*.004;
  vec3 s = vec3(texture2D(tScene, vUv + c*ca*2.).r, texture2D(tScene, vUv).g, texture2D(tScene, vUv - c*ca*2.).b);
  s += texture2D(tBloom, vUv).rgb*uBloom;
  s = aces(s*1.05);
  s = pow(s, vec3(.92));
  float vg = smoothstep(1.0, .25, length(c*vec2(uRes.x/uRes.y, 1.)*1.15)); s *= mix(.62, 1., vg);
  s += (h21(gl_FragCoord.xy + fract(uTime)*91.7) - .5)*.03;
  gl_FragColor = vec4(s*uFade, 1.);
}`;

/* motes drifting through the bakhoor smoke */
export const SMP_VERT = `
attribute vec4 aSeed; attribute vec2 aSeed2; uniform float uTime; uniform vec2 uRes; varying float vA;
void main(){
  float asp = uRes.x/uRes.y; float cx = (floor(aSeed.w*3.) - 1.)*.25*asp + .06*asp;
  float cyc = fract(aSeed.y + uTime*(.018 + .03*aSeed.z)); float h = cyc*1.7 - .75;
  float hn = cyc;
  float sp = (.02 + .24*hn)*(aSeed.x - .5)*2.;
  float x = cx + sp + sin(uTime*.4 + aSeed2.y*40. + h*3.)*.05*hn;
  gl_Position = vec4(x*2./asp, h*2., 0., 1.);
  gl_PointSize = (1.6 + 3.2*aSeed2.x*aSeed2.x)*uRes.y/900.;
  float tw = .4 + .6*pow(.5 + .5*sin(uTime*1.7 + aSeed2.y*70.), 2.);
  vA = smoothstep(0., .08, hn)*(1. - smoothstep(.55, 1., hn))*tw*(.3 + .7*aSeed.z);
}`;
export const SMP_FRAG = `
precision highp float; varying float vA;
void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .0, d); gl_FragColor = vec4(vec3(1.,.8,.52)*a*vA*1.6, a*vA); }`;
