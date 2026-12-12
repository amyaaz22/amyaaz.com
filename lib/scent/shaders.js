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
float smoke(vec2 p, vec2 src, float seed, float t, float wscale){
  vec2 q = p - src; float hh = q.y; if (hh < -0.02) return 0.; hh = max(hh, 0.);
  vec2 w = vec2(fbm3(q*1.7 + vec2(seed, -t*1.1)), fbm3(q*1.7 + vec2(5.2+seed, -t*1.1) + 1.7)) - .5;
  vec2 s = q + w*(.25 + .75*hh);
  s.x += sin(hh*2.6 - uTime*.45 + seed)*.07*hh;
  float width = (.025 + .16*smoothstep(0., 1.1, hh))*wscale;
  float col = exp(-pow(abs(s.x)/width, 2.));
  float n = fbm(vec2(s.x*2.6 + seed, s.y*1.1 - t*2.4) + w*2.2);
  float ridge = pow(1. - abs(n*2. - 1.), 4.);
  return col*(.1 + 1.15*ridge)*smoothstep(0., .1, hh)*(1. - smoothstep(.85, 1.5, hh));
}
vec3 smokeShade(float g, vec3 warmFrom){
  vec3 nrm = normalize(vec3(-dFdx(g)*uRes.y*.035, -dFdy(g)*uRes.y*.035, 1.));
  float l = max(dot(nrm, normalize(vec3(-.45,.55,.7))), 0.);
  float l2 = max(dot(nrm, normalize(vec3(.5,-.8,.4))), 0.);
  float rim = pow(1. - max(nrm.z, 0.), 1.4);
  vec3 cool = vec3(.58,.56,.55)*(.06 + .62*l);
  vec3 warm = vec3(1.,.5,.14)*(l2*.5 + rim*.55);
  return (cool + warm + warmFrom*.5)*clamp(g, 0., 1.);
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

/* B: bakhoor smoke rising from three coals, and it gathers into the A */
export const SMOKE_FRAG = COMMON + SMOKE + `
uniform sampler2D tGlyph; uniform float uGlyphAmt;
void main(){
  float asp = uRes.x/uRes.y; vec2 p = (vUv - .5)*vec2(asp, 1.); float t = uTime*.12;
  vec2 mp = (uMouse - .5)*vec2(asp, 1.); vec2 d = p - mp; float f = exp(-dot(d,d)*9.)*(.7 + uPress);
  vec2 pp = p + normalize(d + 1e-4)*f*.11 + vec2(-d.y, d.x)*f*.3 + uMVel*f*.05;
  vec2 s1 = vec2(-.3,-.42), s2 = vec2(.04,-.43), s3 = vec2(.36,-.42);
  float dn = smoke(pp, s1, 1.3, t, 1.) + .85*smoke(pp, s2, 7.1, t*1.1, 1.) + .7*smoke(pp, s3, 13.7, t*.9, 1.);
  vec2 gw = vec2(fbm3(p*3. + vec2(0., -uTime*.12)), fbm3(p*3. + 4.1 + vec2(0., -uTime*.12))) - .5;
  vec2 gu = (p - vec2(0., .1) + gw*.07)/.62 + .5;
  float gl = 0.; if (gu.x > 0. && gu.x < 1. && gu.y > 0. && gu.y < 1.) gl = texture2D(tGlyph, gu).r;
  dn += gl*uGlyphAmt*(.1 + .75*pow(fbm(p*6. + vec2(0., -uTime*.3)), 1.4));
  dn = clamp(dn*.7, 0., 1.2);
  vec3 bg = mix(vec3(.010,.008,.008), vec3(.03,.02,.016), vUv.y) + vec3(.02,.012,.006)*fbm3(p*1.5 + uTime*.01);
  float fl = .85 + .15*sin(uTime*7.3) + .08*sin(uTime*13.1);
  vec3 ember = vec3(0.);
  for (int i=0;i<3;i++){ vec2 s = i==0 ? s1 : (i==1 ? s2 : s3); vec2 e = p - s; float dd = length(e*vec2(.8,1.));
    ember += vec3(.95,.25,.04)*exp(-dd*dd*900.)*2.2*fl + vec3(1.,.3,.06)*exp(-dd*7.)*.12*fl + vec3(1.,.5,.12)*exp(-dd*dd*8000.)*3.; }
  vec3 sm = smokeShade(dn, vec3(1.,.5,.2)*exp(-length(p - vec2(0.,-.42))*2.));
  vec3 col = bg + ember + sm*.95;
  gl_FragColor = vec4(col, 1.);
}`;

/* C: the coal and the resin crisps */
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
float env(float a){ return smoothstep(0., .12, a)*exp(-a*.75); }
float box(vec2 p, vec2 b){ vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
void main(){
  float asp = uRes.x/uRes.y; vec2 p = (vUv - .5)*vec2(asp, 1.);
  vec2 noz = vec2(asp*.5 + .06, .14);
  vec2 q = p - noz;
  vec3 bg = mix(vec3(.008,.011,.013), vec3(.035,.028,.02), smoothstep(-.6, .6, p.x*-.5 + p.y*.5 + .5));
  bg += vec3(.02,.015,.01)*fbm3(p*2. + uTime*.01);
  float ang = atan(q.y, -q.x) - .12; float r = length(q);
  float cone = exp(-pow(ang/.34, 2.))*smoothstep(0., .08, r)*exp(-r*.55)*step(q.x, .02);
  float a1 = uTime - uBurst.x, a2 = uTime - uBurst.y;
  float e = max(env(a1), env(a2)*.9);
  float vol = fbm(q*3.2 - vec2(-uTime*.18, uTime*.06)*vec2(1., 1.) + vec2(r*1.5, 0.))*1.3;
  float mist = cone*e*vol*3.4;
  vec3 col = bg + vec3(1.,.8,.52)*mist*.95 + vec3(.9,.6,.3)*mist*mist*1.1;
  
  gl_FragColor = vec4(col, 1.);
}`;
export const MIST_VERT = `
attribute vec4 aSeed; attribute vec2 aSeed2; uniform float uTime; uniform vec2 uRes; uniform vec2 uBurst; varying float vA;
void main(){
  float asp = uRes.x/uRes.y; vec2 noz = vec2(asp*.5 + .06, .14);
  float bt = aSeed.w < .5 ? uBurst.x : uBurst.y;
  float age = uTime - bt - aSeed.x*.22; float life = 1.6 + aSeed.y*2.6;
  if (age < 0. || age > life){ gl_Position = vec4(2.,2.,2.,1.); gl_PointSize = 0.; vA = 0.; return; }
  float f = age/life; float ang = (aSeed.z - .5)*.5 + .12;
  vec2 dir = vec2(-cos(ang), sin(ang)); float v0 = .8 + aSeed.y*2.4; float k = 2.4 + aSeed.x*1.4;
  float dist = v0*(1. - exp(-k*age))/k; vec2 pos = noz + dir*dist;
  pos += vec2(sin(age*2.1 + aSeed.z*30.), cos(age*1.7 + aSeed.y*25.))*.035*(age/(1.+age));
  pos += vec2(-.015, .03)*age*age*.12;
  float depth = aSeed2.x;
  float size = mix(1.6, 26., depth*depth)*(.55 + f*.9)*uRes.y/1000.;
  gl_Position = vec4(pos.x*2./asp, pos.y*2., 0., 1.); gl_PointSize = size;
  float tw = .65 + .35*sin(uTime*12. + aSeed2.y*80.);
  vA = (1. - f)*(.3 + .7*(1. - depth))*smoothstep(0., .06, f)*tw*(.25 + .75*smoothstep(0., .08, age));
}`;
export const MIST_PFRAG = `
precision highp float; varying float vA;
void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .1, d); vec3 c = vec3(1., .86, .6); gl_FragColor = vec4(c*a*vA*2.6, a*vA); }`;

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
