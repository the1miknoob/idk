/* Blockwing: our own small 3D engine (WebGL 2, no library). It draws five things: land, sky, models, blocks (clouds, smoke, tracers) and glows. */
(function () {
'use strict';
const BW = globalThis.BW, { ss, mix, hash, noise } = BW;
const HEAD = '#version 300 es\nprecision highp float; precision highp int;\nuniform vec3 uEye,uSun,uSunC,uAmb,uHor,uZen,uGlow; uniform float uFog,uTime,uNight,uCover; uniform sampler2D uNo;\n';
const SKY = `vec3 sky(vec3 d){ float y=max(d.y,0.),s=max(dot(d,uSun),0.); vec3 c=mix(uHor,uZen,pow(y,.55)); return c+uGlow*(pow(s,5.)*.35*(1.-y*.7)+pow(s,40.)*.3); }
vec3 haze(vec3 c,vec3 v,float D){ float f=1.-exp(-pow(D*uFog,1.7)); return mix(c,sky(normalize(vec3(v.x,max(v.y,.012),v.z))),f); }\n`;
const LAND_V = HEAD + `layout(location=0) in vec4 aP; layout(location=1) in vec4 aC; uniform mat4 uVP; uniform vec3 uT; out vec3 vP; out vec4 vC; flat out int vF;
void main(){ vF=int(aP.w+.5); vP=vec3(uT.x+aP.x*uT.z,aP.y/32.,uT.y+aP.z*uT.z); vC=aC; gl_Position=uVP*vec4(vP,1.); }`;
const LAND_F = HEAD + SKY + `in vec3 vP; in vec4 vC; flat in int vF; out vec4 o; uniform vec3 uShal,uDeep;
const vec3 NN[5]=vec3[5](vec3(0.,1.,0.),vec3(1.,0.,0.),vec3(-1.,0.,0.),vec3(0.,0.,1.),vec3(0.,0.,-1.));
float h2(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.); }
void main(){ int n=vF&7,m=vF>>3; vec3 N=NN[n],d=vP-uEye; float D=length(d); vec3 V=d/D,c=vC.rgb;
  float cs=smoothstep(.5,.62,texture(uNo,(vP.xz+uSun.xz/max(uSun.y,.25)*(420.-vP.y))/5200.+uTime*.0006).r)*uCover; // shadows of the clouds
  if(m==1){ vec2 w=vP.xz; vec2 r=texture(uNo,w/210.+uTime*vec2(.011,.007)).rg+texture(uNo,w/67.-uTime*vec2(.013,-.019)).gr-1.; float a=1./(1.+D*.0011);
    vec3 W=normalize(vec3(r.x*.32*a,1.,r.y*.32*a)); float dp=vC.a,fr=pow(1.-max(dot(-V,W),0.),4.);
    vec3 b=mix(uShal,uDeep,smoothstep(0.,.95,dp+r.x*.12))*(uSunC*(.75-.3*cs)*max(uSun.y,.15)+uAmb); vec3 R=reflect(V,W); R.y=abs(R.y); c=mix(b,sky(R),.08+.72*fr);
    c+=uSunC*(pow(max(dot(R,uSun),0.),300.)*2.2+pow(max(dot(R,uSun),0.),36.)*.22)*(1.-cs);
    float f=smoothstep(.13,.02,dp+r.y*.07+sin(uTime*.9+dp*40.)*.02); c=mix(c,(uSunC*.7+uAmb)*.92,f*.75);
  } else { float near=exp(-D*.0021);
    if(m==0){ vec2 q=floor((vP.xz-N.xz*.5)/8.); c*=1.+(h2(q)-.5)*.17*(near*.8+.2); vec2 e=abs(fract(vP.xz/8.)-.5);
      if(n==0) c*=1.-.13*near*near*smoothstep(.455,.49,max(e.x,e.y)); else { float y=vP.y/4.; c*=.9+.2*fract(sin(floor(y+.01)*7.3)*91.7); float ey=abs(fract(y)-.5),es=n<3?e.y:e.x; c*=1.-.16*near*near*smoothstep(.43,.48,max(ey,es)); } }
    vec3 L=uSunC*max(dot(N,uSun),0.)*(1.-cs*.6)+uAmb*(.8+.2*N.y+.08*N.x); vec3 lit=c*L;
    if(m==2&&n>0){ vec2 u=(n<3?vP.zy:vP.xy)/vec2(3.6,4.); vec2 g=fract(u),i=floor(u)+floor(vP.xz/20.)*7.; float w=step(.2,g.x)*step(g.x,.8)*step(.25,g.y)*step(g.y,.78),k=exp(-D*.0016); w=mix(.33,w,k); float on=mix(.45,step(.52,h2(i)),k)*uNight; lit=mix(lit,mix(vec3(.3,.42,.56)*L*1.15+sky(reflect(V,N))*.18,vec3(1.,.8,.45)*1.15,on),w*.85); }
    if(m==4) lit=vC.rgb*(.75+.55*uNight); c=lit; }
  o=vec4(haze(c,V,D),1.); }`;
const FULL_V = HEAD + 'uniform vec3 uX,uY,uZ; out vec3 vD; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vD=uZ+uX*p.x+uY*p.y; gl_Position=vec4(p,1.,1.); }';
const FULL_F = HEAD + SKY + `in vec3 vD; out vec4 o; void main(){ vec3 d=normalize(vD),c=sky(d); if(d.y>0.){
  if(uNight>.05){ vec3 q=d*130.,i=floor(q); float h=fract(sin(dot(i,vec3(12.99,78.23,37.72)))*43758.5); if(h>.9965){ float r=length(fract(q)-.5); c+=vec3(.9,.95,1.)*smoothstep(.42,.08,r)*(.4+.6*fract(h*977.))*uNight*smoothstep(0.,.25,d.y); } }
  float w=texture(uNo,d.xz/(d.y+.22)*.16+uTime*.0002).r*.6+texture(uNo,d.xz/(d.y+.22)*vec2(.5,.33)).g*.4; c=mix(c,uHor*1.04+uGlow*.12,smoothstep(.54,.8,w)*.5*smoothstep(.03,.3,d.y)*(1.-uNight*.7)); }
  float s=dot(d,uSun); c+=mix(vec3(1.,.93,.75),vec3(.75,.82,1.),uNight)*(smoothstep(.99935,.9996,s)*1.4+pow(max(s,0.),900.)*.5); o=vec4(c,1.); }`;
const LIGHT = `vec3 light(vec3 c,vec3 N,vec3 V,float shine){ vec3 L=uSunC*max(dot(N,uSun),0.)+uAmb*(.72+.28*N.y); vec3 r=reflect(V,N); return c*L+uSunC*pow(max(dot(r,uSun),0.),24.)*shine+sky(vec3(r.x,abs(r.y),r.z))*shine*.35; }\n`;
const BOX_V = HEAD + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 iP; layout(location=3) in vec4 iH; layout(location=4) in vec4 iQ; layout(location=5) in vec4 iC; uniform mat4 uVP; out vec3 vP,vN,vL; flat out vec4 vC; flat out float vG;
vec3 rot(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); } void main(){ vL=aP; vP=iP.xyz+rot(iQ,aP*iH.xyz); vN=rot(iQ,aN); vC=vec4(iC.rgb,iH.w); vG=iP.w; gl_Position=uVP*vec4(vP,1.); }`;
const BOX_F = HEAD + SKY + LIGHT + `in vec3 vP,vN,vL; flat in vec4 vC; flat in float vG; out vec4 o; void main(){ vec3 d=vP-uEye; float D=length(d); vec3 V=d/D,c; float a=vC.a;
  if(vG>1.5){ float y=vL.y*.5+.5; c=vC.rgb*(uSunC*(.35+.65*max(dot(vN,uSun),0.))*(.62+.38*y)+uAmb*(.75+.3*y)); float f=smoothstep(30.,150.,D); if(f<.99){ vec2 q=mod(floor(gl_FragCoord.xy),4.); float b=fract(dot(q,vec2(.3125,.5625))+q.x*q.y*.125); if(b>f) discard; } } // clouds get thin when you are close
  else if(vG>.5) c=vC.rgb*1.35; else c=light(vC.rgb,vN,V,0.); o=vec4(haze(c,V,D),a); }`;
const GLOW_V = HEAD + 'layout(location=0) in vec3 aP; layout(location=2) in vec4 iP; layout(location=5) in vec4 iC; uniform mat4 uVP; uniform vec3 uX,uY; out vec2 vU; out vec4 vC; void main(){ vU=aP.xy; vec3 p=iP.xyz+(uX*aP.x+uY*aP.y)*iP.w; float D=length(p-uEye); vC=vec4(iC.rgb,iC.a*exp(-pow(D*uFog*.8,1.7))); gl_Position=uVP*vec4(p,1.); }';
const GLOW_F = HEAD + 'in vec2 vU; in vec4 vC; out vec4 o; void main(){ float r=length(vU); if(r>1.) discard; float f=1.-r; o=vec4(vC.rgb*(f*f*.8+pow(f,7.)*1.2)*vC.a*1.3,0.); }';
// Models: every corner knows its part (propeller, rudder, wheels…). A part turns around its own axis; paint slots 1 and 2 can get any color.
const MOD_V = HEAD + `layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aC; uniform mat4 uVP,uM; uniform vec4 uPv[12],uAx[12]; uniform vec4 uFlat; out vec3 vP,vN,vL; flat out vec4 vC;
vec3 spin(vec3 v,vec3 a,float t){ float c=cos(t),s=sin(t); return v*c+cross(a,v)*s+a*dot(a,v)*(1.-c); }
void main(){ int i=int(aN.w*127.+.5); vec4 p=uPv[i],a=uAx[i]; vec3 v=spin((aP-p.xyz)*a.w,a.xyz,p.w)+p.xyz,n=spin(aN.xyz,a.xyz,p.w); vL=aP; vP=(uM*vec4(v,1.)).xyz; vN=mat3(uM)*n; vC=aC;
  if(uFlat.w>0.) { vP.xz-=uSun.xz/max(uSun.y,.2)*(vP.y-uFlat.y); vP.y=uFlat.y; } gl_Position=uVP*vec4(vP,1.); }`;
const MOD_F = HEAD + SKY + LIGHT + `in vec3 vP,vN,vL; flat in vec4 vC; uniform vec4 uFlat; uniform vec3 uP1,uP2; uniform vec4 uHurt; out vec4 o; void main(){ vec3 d=vP-uEye; float D=length(d); vec3 V=d/D,N=normalize(vN),c=vC.rgb; if(uFlat.w>0.){ o=vec4(0.,.02,.06,uFlat.w*exp(-D*uFog)); return; }
  int m=int(vC.a*10.+.5); if(m==1) c*=uP1; else if(m==2) c*=uP2; float sh=m==3?.55:m==5?.3:.05; vec3 q=floor(vL*1.1+.03); float h=fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5); float hurt=vL.z<uHurt.w?uHurt.x:abs(vL.x)<1.4?uHurt.z:uHurt.y; if(h<hurt*.75){ c=mix(c,vec3(.09,.08,.09),.85); sh=0.; }
  vec3 l=m==4?c*1.3:light(c,N,V,sh); o=vec4(haze(l,V,D),1.); }`;

const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// ✏️ EDIT: the light at different hours: sun color, soft light, sky at the horizon, sky above, glow around the sun, haze
const HOURS = [ // (numbers above 1 are extra bright)
  { h: 0, sun: [.2, .27, .46], amb: [.17, .21, .36], hor: [.10, .15, .28], zen: [.02, .04, .12], glow: [.1, .13, .22], night: 1, fog: 1 },
  { h: 5, sun: [.25, .3, .46], amb: [.22, .25, .4], hor: [.25, .27, .42], zen: [.05, .09, .22], glow: [.3, .2, .2], night: .85, fog: 1.1 },
  { h: 6.6, sun: [1.0, .66, .42], amb: [.42, .42, .56], hor: [.98, .74, .6], zen: [.3, .46, .74], glow: [1, .5, .2], night: .1, fog: 1.25 },
  { h: 9, sun: [.84, .77, .64], amb: [.44, .49, .57], hor: [.76, .88, .97], zen: [.2, .48, .86], glow: [.6, .45, .25], night: 0, fog: 1 },
  { h: 15, sun: [.85, .79, .68], amb: [.44, .5, .58], hor: [.76, .89, .98], zen: [.17, .46, .87], glow: [.5, .42, .3], night: 0, fog: 1 },
  { h: 18.2, sun: [1.08, .6, .32], amb: [.42, .39, .52], hor: [1.0, .68, .46], zen: [.28, .38, .68], glow: [1.1, .5, .16], night: .12, fog: 1.2 },
  { h: 19.8, sun: [.34, .3, .5], amb: [.24, .25, .42], hor: [.42, .3, .44], zen: [.07, .1, .27], glow: [.5, .2, .2], night: .75, fog: 1.1 },
  { h: 24, sun: [.2, .27, .46], amb: [.17, .21, .36], hor: [.10, .15, .28], zen: [.02, .04, .12], glow: [.1, .13, .22], night: 1, fog: 1 }];
BW.envAt = function (hour, storm = 0) {
  hour = ((hour % 24) + 24) % 24; let i = 0; while (HOURS[i + 1].h < hour) i++; const a = HOURS[i], b = HOURS[i + 1], t = (hour - a.h) / (b.h - a.h), e = { hour, storm }; for (const k of ['sun', 'amb', 'hor', 'zen', 'glow']) e[k] = a[k].map((v, j) => mix(v, b[k][j], t)); e.night = mix(a.night, b.night, t); e.fog = mix(a.fog, b.fog, t);
  const day = hour > 5.6 && hour < 19.2, u = day ? (hour - 5.6) / 13.6 : ((hour + 24 - 19.2) % 24) / 10.4, el = Math.sin(u * Math.PI) * (day ? .98 : .7) + .07; e.dir = norm([Math.cos(u * Math.PI) * .8, el, .4]);
  if (storm) { const g = c => (c[0] + c[1] + c[2]) / 3, d = 1 - .45 * storm, to = (c, r) => c.map((v, j) => mix(v, g(c) * r[j], storm * .85) * d); e.sun = to(e.sun, [.5, .53, .6]); e.amb = to(e.amb, [.95, 1, 1.1]); e.hor = to(e.hor, [.92, .98, 1.08]); e.zen = to(e.zen, [.82, .9, 1.05]); e.glow = e.glow.map(v => v * (1 - storm)); e.fog *= 1 + storm * .9; }
  e.cover = mix(.8, 1, storm) * (1 - e.night * .8); return e;
};

BW.Draw = class {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: (window.devicePixelRatio || 1) < 1.6, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw Error('no webgl2');
    this.canvas = canvas; this.scale = 1; this.detail = 1.35; this.far = 6200; this.trees = 1; this.time = 0; this.models = {}; this.nb = this.na = this.ng = 0; this.calls = this.quads = 0;
    const prog = (v, f, name) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(name, gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
    this.p = { land: prog(LAND_V, LAND_F, 'land'), sky: prog(FULL_V, FULL_F, 'sky'), box: prog(BOX_V, BOX_F, 'box'), glow: prog(GLOW_V, GLOW_F, 'glow'), mod: prog(MOD_V, MOD_F, 'mod') };
    // soft random picture for waves, thin clouds and cloud shadows
    const n = 128, px = new Uint8Array(n * n * 4), w = (x, z, f, s) => { const X = x / n * f, Z = z / n * f, i = Math.floor(X), j = Math.floor(Z); let u = X - i, v = Z - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); const h = (a, b) => hash((a + f) % f, (b + f) % f, s); return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v); };
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) for (let c = 0; c < 2; c++) px[(z * n + x) * 4 + c] = 255 * (w(x, z, 4, c) * .5 + w(x, z, 9, c + 5) * .3 + w(x, z, 22, c + 9) * .2);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const idx = new Uint16Array(16000 * 6); for (let i = 0; i < 16000; i++) idx.set([0, 1, 2, 0, 2, 3].map(v => v + i * 4), i * 6); this.idx = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    // one cube, stamped many times
    const cube = []; for (const [n, a, b] of [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]]) for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cube.push(...n.map((v, i) => v + a[i] * s + b[i] * t), ...n);
    this.cube = this.buf(new Float32Array(cube)); this.quadB = this.buf(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]));
    this.boxes = new Float32Array(16 * 3600); this.alphas = new Float32Array(16 * 1600); this.glows = new Float32Array(8 * 500); this.box8 = new Uint8Array(this.boxes.buffer); this.alp8 = new Uint8Array(this.alphas.buffer); this.glo8 = new Uint8Array(this.glows.buffer);
    this.vBox = this.inst(this.boxes.byteLength); this.vAlp = this.inst(this.alphas.byteLength); this.vCloud = this.inst(16 * 4 * 900); this.vGlow = this.inst(this.glows.byteLength, 1); this.none = gl.createVertexArray(); this.cloudKey = '';
    this.tiles = new Map(); this.jobs = 0; this.jobId = 0; this.wait = new Map(); this.work = null; try { this.work = new Worker('world.js'); this.work.onmessage = e => this.gotTile(e.data); this.work.onerror = () => { this.work = null; this.jobs = 0; this.wait.clear(); }; } catch (e) { /* then the page builds them itself, a little at a time */ }
  }
  buf(data) { const gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }
  inst(bytes, glow) { const gl = this.gl, a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, glow ? this.quadB : this.cube); const at = (i, n, t, s, o, d, nm) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, !!nm, s, o); gl.vertexAttribDivisor(i, d); }; if (glow) at(0, 3, gl.FLOAT, 12, 0, 0); else { at(0, 3, gl.FLOAT, 24, 0, 0); at(1, 3, gl.FLOAT, 24, 12, 0); }
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.DYNAMIC_DRAW); if (glow) { at(2, 4, gl.FLOAT, 32, 0, 1); at(5, 4, gl.UNSIGNED_BYTE, 32, 16, 1, 1); } else { at(2, 4, gl.FLOAT, 64, 0, 1); at(3, 4, gl.FLOAT, 64, 16, 1); at(4, 4, gl.FLOAT, 64, 32, 1); at(5, 4, gl.UNSIGNED_BYTE, 64, 48, 1, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.idx); gl.bindVertexArray(null); return { a, b }; }
  // a mesh for a model: corners x y z, normal and part, color and paint slot
  model(id, m) { const gl = this.gl, a = gl.createVertexArray(); gl.bindVertexArray(a); this.buf(m.data); for (const [i, n, t, o, nm] of [[0, 3, gl.FLOAT, 0, 0], [1, 4, gl.BYTE, 12, 1], [2, 4, gl.UNSIGNED_BYTE, 16, 1]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, !!nm, 20, o); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.idx); gl.bindVertexArray(null); this.models[id] = { a, n: m.n, pv: m.pv, ax: m.ax }; }
  // blocks for this picture: glow 0 lit by the sun, 1 shines by itself. alpha below 1 is see-through
  box(x, y, z, hx, hy, hz, q, r, g, b, alpha = 1, glow = 0) { const al = alpha < 1, F = al ? this.alphas : this.boxes, i = al ? this.na : this.nb; if (i * 16 >= F.length) return; if (al) this.na++; else this.nb++; const o = i * 16, c = al ? this.alp8 : this.box8; F[o] = x; F[o + 1] = y; F[o + 2] = z; F[o + 3] = glow; F[o + 4] = hx; F[o + 5] = hy; F[o + 6] = hz; F[o + 7] = alpha; if (q) { F[o + 8] = q[0]; F[o + 9] = q[1]; F[o + 10] = q[2]; F[o + 11] = q[3]; } else { F[o + 8] = F[o + 9] = F[o + 10] = 0; F[o + 11] = 1; } const e = i * 64 + 48; c[e] = r; c[e + 1] = g; c[e + 2] = b; c[e + 3] = 255; }
  glow(x, y, z, size, r, g, b, a = 1) { const i = this.ng; if (i * 8 >= this.glows.length) return; this.ng++; const o = i * 8, e = i * 32 + 16; this.glows[o] = x; this.glows[o + 1] = y; this.glows[o + 2] = z; this.glows[o + 3] = size; this.glo8[e] = r; this.glo8[e + 1] = g; this.glo8[e + 2] = b; this.glo8[e + 3] = Math.min(255, a * 255); }

  // ---- land: near pieces are fine, far ones coarse
  setLand(id) { if (this.land === id) return; this.land = id; for (const t of this.tiles.values()) if (t.a) this.drop(t); this.tiles.clear(); this.wait.clear(); this.jobs = 0; this.cloudKey = ''; }
  drop(t) { this.gl.deleteVertexArray(t.a); this.gl.deleteBuffer(t.b); }
  gotTile(r) { const t = this.wait.get(r.id); if (!t) return; this.wait.delete(r.id); this.jobs--; const gl = this.gl; t.n = r.n; t.hi = r.hi; t.ok = true; if (r.n) { t.a = gl.createVertexArray(); gl.bindVertexArray(t.a); t.b = this.buf(new Uint8Array(r.buf)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.SHORT, false, 12, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 12, 8); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.idx); gl.bindVertexArray(null); } }
  tile(l, x, z) { const k = (l * 4096 + x + 2048) * 4096 + z + 2048; let t = this.tiles.get(k); if (!t) this.tiles.set(k, t = { l, x, z, k, ok: false, asked: false, hi: 700, used: 0 }); t.used = this.time; return t; }
  pick(eye) { const out = [], want = [], R = this.far, k = this.detail; const go = (l, x, z) => { const s = 256 << l, dx = Math.max(x * s - eye[0], 0, eye[0] - x * s - s), dz = Math.max(z * s - eye[2], 0, eye[2] - z * s - s), t = this.tile(l, x, z), d = Math.hypot(dx, dz, Math.max(0, eye[1] - (t.ok ? t.hi : 100)) * .8); if (d > R) return; if (!t.ok) want.push([t, d - l * 700]); if (l && d < s * k) { let ok = true; for (let i = 0; i < 4; i++) { const c = this.tile(l - 1, x * 2 + (i & 1), z * 2 + (i >> 1)); if (!c.ok) { ok = false; want.push([c, d + 40 - l * 60]); } } if (ok) { for (let i = 0; i < 4; i++) go(l - 1, x * 2 + (i & 1), z * 2 + (i >> 1)); return; } } if (t.ok) out.push([t, d]); };
    const s = 4096, X0 = Math.floor((eye[0] - R) / s), X1 = Math.floor((eye[0] + R) / s), Z0 = Math.floor((eye[2] - R) / s), Z1 = Math.floor((eye[2] + R) / s); for (let z = Z0; z <= Z1; z++) for (let x = X0; x <= X1; x++) go(4, x, z); return { out, want }; }
  ask(want) { want.sort((a, b) => a[1] - b[1]); this.missing = want.length; for (const [t] of want) { if (this.jobs >= 5) break; if (t.asked) continue; t.asked = true; const id = ++this.jobId; this.wait.set(id, t); this.jobs++; if (this.work) this.work.postMessage({ id, land: this.land, l: t.l, x: t.x, z: t.z, green: this.trees }); else { const r = BW.tile(this.land, t.l, t.x, t.z, this.trees); r.id = id; this.gotTile(r); break; } }
    if (this.tiles.size > 420) for (const [k, t] of this.tiles) if (t.ok && this.time - t.used > 6) { if (t.a) this.drop(t); this.tiles.delete(k); } }

  size(w, h) { const d = Math.min(2, window.devicePixelRatio || 1) * this.scale, W = Math.max(2, Math.round(w * d)), H = Math.max(2, Math.round(h * d)); if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; } }
  clouds(eye, L, env) { // clouds of blocks, always the same ones at the same place. Rebuilt only when you've flown some way
    const s = 760, cx = Math.round(eye[0] / s), cz = Math.round(eye[2] / s), key = cx + ',' + cz + this.land + env.storm; if (this.cloudKey === key) return; this.cloudKey = key; const F = new Float32Array(16 * 900), U = new Uint8Array(F.buffer); let n = 0; const R = 7, p = env.storm ? .85 : .4;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const x = cx + i, z = cz + j, a = hash(x, z, 71), b = hash(x, z, 72); if (a > p || i * i + j * j > R * R) continue; const X = (x + b) * s, Z = (z + hash(x, z, 73)) * s, Y = (env.storm ? 300 : 380) + hash(x, z, 74) * 170 + (L.canyon ? 130 : 0), g = 5 + Math.floor(b * 5), big = .7 + a / p * .9;
      for (let k = 0; k < g && n < 900; k++, n++) { const u = hash(x * 7 + k, z, 75) - .5, v = hash(x, z * 7 + k, 76) - .5, w = 1 - Math.abs(u) * 1.3, o = n * 16; F[o] = X + u * 260 * big; F[o + 1] = Y + (k ? 14 * w * big * hash(k, x, 77) : 0); F[o + 2] = Z + v * 170 * big; F[o + 3] = 2; F[o + 4] = (38 + 42 * w) * big; F[o + 5] = (9 + 15 * w) * big; F[o + 6] = (30 + 30 * w) * big; F[o + 7] = 1; F[o + 11] = 1; const c = env.storm ? 176 : 252; U[o * 4 + 48] = c; U[o * 4 + 49] = c + (env.storm ? 4 : 1); U[o * 4 + 50] = Math.min(255, c + (env.storm ? 12 : 3)); U[o * 4 + 51] = 255; } }
    this.nCloud = n; this.cloudF = F; const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.vCloud.b); gl.bufferData(gl.ARRAY_BUFFER, F, gl.DYNAMIC_DRAW); }
  inCloud(p) { const F = this.cloudF; let m = 0; if (F) for (let i = 0; i < this.nCloud; i++) { const o = i * 16, a = Math.abs(p[0] - F[o]) / F[o + 4], b = Math.abs(p[1] - F[o + 1]) / F[o + 5], c = Math.abs(p[2] - F[o + 2]) / F[o + 6], d = Math.max(a, b, c); if (d < 1) m = Math.max(m, Math.min(1, (1 - d) * 2.5)); } return m; }
  begin(dt) { const gl = this.gl; this.time += dt; this.nb = this.na = this.ng = 0; this.calls = this.quads = 0; gl.clearColor(0, 0, 0, 1); }
  up(v, F, n, s) { if (!n) return; const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, v.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, F.subarray(0, n * s)); }
  upload() { this.up(this.vBox, this.boxes, this.nb, 16); this.up(this.vAlp, this.alphas, this.na, 16); this.up(this.vGlow, this.glows, this.ng, 8); }
  // one picture. part: [left, bottom, width, height] of the canvas from 0 to 1; cam: { eye, f (where it looks), u (up), fov }; list: models to draw
  view(part, cam, env, list, noLand) {
    const gl = this.gl, W = this.canvas.width, Hh = this.canvas.height, px = [Math.round(part[0] * W), Math.round(part[1] * Hh), Math.round(part[2] * W), Math.round(part[3] * Hh)]; gl.viewport(...px); gl.enable(gl.SCISSOR_TEST); gl.scissor(...px); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT | (noLand ? gl.COLOR_BUFFER_BIT : 0));
    const eye = cam.eye, f = norm(cam.f), r = norm(cross(f, cam.u)), u = cross(r, f), t = Math.tan(cam.fov / 2), as = px[2] / px[3], tx = as > 1 ? t * as : t * Math.max(as, .62) / 1, ty = tx / as, nr = cam.near || 1.2, fr = 9500, L = BW.LANDS[this.land];
    const a = 1 / tx, b = 1 / ty, c = -(fr + nr) / (fr - nr), d = -2 * fr * nr / (fr - nr), er = -dot(eye, r), eu = -dot(eye, u), ef = dot(eye, f), VP = cam.VP = new Float32Array([a * r[0], b * u[0], -c * f[0], f[0], a * r[1], b * u[1], -c * f[1], f[1], a * r[2], b * u[2], -c * f[2], f[2], a * er, b * eu, c * ef + d, -ef]); cam.r = r; cam.up2 = u; cam.tx = tx; cam.ty = ty;
    const use = p => { gl.useProgram(p.p); const q = p.u, s = (k, v) => { if (q[k]) gl.uniform3fv(q[k], v); }; s('uEye', eye); s('uSun', env.dir); s('uSunC', env.sun); s('uAmb', env.amb); s('uHor', env.hor); s('uZen', env.zen); s('uGlow', env.glow); if (q.uFog) gl.uniform1f(q.uFog, env.fog / 3700); if (q.uTime) gl.uniform1f(q.uTime, this.time); if (q.uNight) gl.uniform1f(q.uNight, env.night); if (q.uCover) gl.uniform1f(q.uCover, env.cover * .8); if (q.uVP) gl.uniformMatrix4fv(q.uVP, false, VP); return q; };
    const draw = (vao, quads, n) => { gl.bindVertexArray(vao); if (n === undefined) gl.drawElements(gl.TRIANGLES, quads * 6, gl.UNSIGNED_SHORT, 0); else gl.drawElementsInstanced(gl.TRIANGLES, quads * 6, gl.UNSIGNED_SHORT, 0, n); this.calls++; this.quads += quads * (n === undefined ? 1 : n); };
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND);
    if (list.length) { const q = use(this.p.mod); for (const m of list) if (!m.hide) this.one(q, m, draw); }
    if (this.nb) { use(this.p.box); draw(this.vBox.a, 6, this.nb); }
    if (!noLand && L) {
      const { out, want } = this.pick(eye); this.ask(want); out.sort((p, q) => p[1] - q[1]); const q = use(this.p.land); gl.uniform3fv(q.uShal, L.shal); gl.uniform3fv(q.uDeep, L.deep); const sx = Math.sqrt(1 + tx * tx), sy = Math.sqrt(1 + ty * ty);
      for (const [t] of out) { if (!t.n) continue; const s = 128 << t.l, hy = t.hi / 2 + 10, X = (t.x * 2 + 1) * s - eye[0], Y = hy - 20 - eye[1], Z = (t.z * 2 + 1) * s - eye[2], R = Math.hypot(s * 1.415, hy + 10), z = X * f[0] + Y * f[1] + Z * f[2]; if (z < -R || Math.abs(X * r[0] + Y * r[1] + Z * r[2]) - z * tx > R * sx || Math.abs(X * u[0] + Y * u[1] + Z * u[2]) - z * ty > R * sy) continue; const S = 256 << t.l; gl.uniform3f(q.uT, t.x * S, t.z * S, (8 << t.l) / 256); draw(t.a, t.n); }
      this.clouds(eye, L, env); if (this.nCloud) { use(this.p.box); draw(this.vCloud.a, 6, this.nCloud); }
    }
    { const q = use(this.p.sky); gl.disable(gl.CULL_FACE); gl.uniform3fv(q.uX, r.map(v => v * tx)); gl.uniform3fv(q.uY, u.map(v => v * ty)); gl.uniform3fv(q.uZ, f); gl.bindVertexArray(this.none); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.CULL_FACE); }
    gl.enable(gl.BLEND); // see-through things last: shadows of planes, smoke trails, glows
    const sh = list.filter(m => m.shadow !== undefined && !m.hide); if (sh.length && env.dir[1] > .1) { gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LESS); gl.disable(gl.CULL_FACE); const q = use(this.p.mod); for (const m of sh) { gl.uniform4f(q.uFlat, 0, m.shadow + .35, 0, .42 * (1 - env.night * .7) * (1 - env.storm * .6)); this.one(q, m, draw, 1); } gl.uniform4f(q.uFlat, 0, 0, 0, 0); gl.enable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL); }
    gl.depthMask(false); if (this.na) { gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); use(this.p.box); draw(this.vAlp.a, 6, this.na); }
    if (this.ng) { gl.blendFunc(gl.ONE, gl.ONE); const q = use(this.p.glow); gl.uniform3fv(q.uX, r); gl.uniform3fv(q.uY, u); draw(this.vGlow.a, 1, this.ng); }
    gl.depthMask(true); gl.disable(gl.SCISSOR_TEST); gl.bindVertexArray(null);
  }
  one(q, m, draw, flat) { const gl = this.gl, M = this.models[m.id]; if (!M) return; const [x, y, z, w] = m.q, s = m.size || 1, p = m.p; gl.uniformMatrix4fv(q.uM, false, [(1 - 2 * (y * y + z * z)) * s, 2 * (x * y + z * w) * s, 2 * (x * z - y * w) * s, 0, 2 * (x * y - z * w) * s, (1 - 2 * (x * x + z * z)) * s, 2 * (y * z + x * w) * s, 0, 2 * (x * z + y * w) * s, 2 * (y * z - x * w) * s, (1 - 2 * (x * x + y * y)) * s, 0, p[0], p[1], p[2], 1]);
    const pv = M.pv.slice(), ax = M.ax.slice(); if (m.turn) for (let i = 1; i < 12; i++) if (m.turn[i]) pv[i * 4 + 3] = m.turn[i]; if (m.show) for (let i = 1; i < 12; i++) if (m.show[i] !== undefined) ax[i * 4 + 3] = m.show[i]; gl.uniform4fv(q.uPv, pv); gl.uniform4fv(q.uAx, ax); if (!flat) { gl.uniform3fv(q.uP1, m.c1 || [1, 1, 1]); gl.uniform3fv(q.uP2, m.c2 || [1, 1, 1]); const h = m.hurt || [0, 0, 0]; gl.uniform4f(q.uHurt, h[0], h[1], h[2], m.nose || -2); } draw(M.a, M.n); }
};
// where a spot of the world is on the screen: [x, y] from 0 to 1, and how far in front (below 0: behind you)
BW.project = (cam, p) => { const V = cam.VP; if (!V) return [0, 0, -1]; const x = V[0] * p[0] + V[4] * p[1] + V[8] * p[2] + V[12], y = V[1] * p[0] + V[5] * p[1] + V[9] * p[2] + V[13], w = V[3] * p[0] + V[7] * p[1] + V[11] * p[2] + V[15], k = 1 / Math.max(.01, Math.abs(w)); return [.5 + x * k * .5, .5 - y * k * .5, w]; };
})();
