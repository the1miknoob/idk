'use strict';
/* Chunkworks, part 3: drawing with WebGL 2, all by hand. First the shadow map (the world as the sun sees it), then the blocks, the sky, see-through things, the glow around lamps, and lines and little boxes on top */
{
const Y = globalThis.Y, { MAT, LAY, TEX, NORMALS } = Y;
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3]; return o; };
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), step = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

/* A camera: where the eye is, which way it looks, how wide. o.up and o.side move the picture on the screen (so buttons don't cover it), o.flat = without perspective, that many blocks high */
Y.camera = (eye, yaw, pitch, fov, aspect, o = {}) => {
  const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw), f = [-cp * sy, -sp, -cp * cy], r = [cy, 0, -sy], u = [-sp * sy, cp, -sp * cy], t = Math.tan(fov * Math.PI / 360), tx = aspect >= 1 ? t * aspect : t, ty = aspect >= 1 ? t : t / aspect, near = o.near || .4, far = 900, sx = -(o.side || 0), sh = -(o.up || 0);
  const V = new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot3(r, eye), -dot3(u, eye), dot3(f, eye), 1]);
  const P = o.flat ? new Float32Array([1 / (o.flat * tx / t), 0, 0, 0, 0, 1 / (o.flat * ty / t), 0, 0, 0, 0, -2 / (far + 300), 0, -sx, -sh, (300 - far) / (far + 300), 1]) : new Float32Array([1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, sx, sh, -(far + near) / (far - near), -1, 0, 0, -2 * far * near / (far - near), 0]);
  return { eye, f, r, u, tx, ty, sx, sh, vp: mul(P, V), flat: o.flat, fov,
    ray(nx, ny) { const a = (nx + sx) * tx, b = (ny + sh) * ty; if (o.flat) { const k = o.flat / t; return { o: eye.map((v, i) => v + r[i] * a * k + u[i] * b * k - f[i] * 200), d: f }; } const d = f.map((v, i) => v + r[i] * a + u[i] * b), l = Math.hypot(...d); return { o: eye, d: d.map(v => v / l) }; } };
};

/* Where to look from so that a box [x, y, z, x, y, z] fills the picture as much as it can. fx, fy: how much of the width and the height it may use */
Y.frame = (b, yaw, pitch, fov, aspect, fx = .9, fy = .9) => {
  const { f, r, u, tx, ty } = Y.camera([0, 0, 0], yaw, pitch, fov, aspect), P = []; for (let i = 0; i < 8; i++) P.push([i & 1 ? b[3] + 1 : b[0], i & 2 ? b[4] + 1 : b[1], i & 4 ? b[5] + 1 : b[2]]); let t = [0, 1, 2].map(i => (b[i] + b[i + 3] + 1) / 2);
  const far = () => { let d = 0; for (const p of P) { const q = p.map((v, i) => v - t[i]), z = dot3(f, q); d = Math.max(d, Math.abs(dot3(r, q)) / (tx * fx) - z, Math.abs(dot3(u, q)) / (ty * fy) - z); } return d; };
  for (let k = 0; k < 5; k++) { const d = far(), X = [9, -9], V = [9, -9]; for (const p of P) { const q = p.map((v, i) => v - t[i]), z = dot3(f, q) + d, x = dot3(r, q) / z, y = dot3(u, q) / z; X[0] = Math.min(X[0], x); X[1] = Math.max(X[1], x); V[0] = Math.min(V[0], y); V[1] = Math.max(V[1], y); } t = t.map((v, i) => v + (r[i] * (X[0] + X[1]) + u[i] * (V[0] + V[1])) / 2 * d); }
  return { yaw, pitch, dist: far(), t };
};

/* The light for every hour of the day (0…24). ✏️ EDIT: the colors of noon, evening and night: [the sun, light from the sky, light from the ground, sky above, sky at the horizon, sky below] */
const NOON = [[2.35, 2.2, 1.92], [.62, .78, 1.02], [.42, .4, .4], [.07, .36, 1.7], [.72, 1.4, 2.7], [.3, .78, 2.3]], EVE = [[2.2, 1.05, .42], [.5, .44, .66], [.34, .26, .27], [.13, .2, .62], [1.7, .72, .34], [.62, .36, .55]], NIGHT = [[.2, .28, .56], [.1, .14, .32], [.05, .06, .12], [.008, .016, .07], [.035, .07, .24], [.013, .024, .1]];
Y.light = h => {
  const day = h >= 6 && h <= 20, e = day ? Math.sin((h - 6) / 14 * Math.PI) : -Math.min(1, Math.min(Math.abs(h - 20), h < 6 ? 6 - h : 99) * .5), a = (h - 6) / 14 * Math.PI, el = .16 + Math.max(0, e) * .82, moon = e < -.02;
  const night = 1 - step(-.3, .16, e), warm = 1 - step(.16, .62, e), c = NOON.map((n, i) => mix(mix(n, EVE[i], warm), NIGHT[i], night)), pow = moon ? step(.02, .4, -e) : step(-.02, .14, e); c[0] = (moon ? NIGHT[0] : mix(NOON[0], EVE[0], warm)).map(v => v * pow);
  const dir = moon ? [-.42, .74, .52] : [Math.cos(a) * .92, Math.tan(el) * .95, .38 + Math.sin(a) * .42], l = Math.hypot(...dir); return { dir: dir.map(v => v / l), sun: c[0], amb: c[1], gnd: c[2], top: c[3], hor: c[4], low: c[5], night, moon, hour: h };
};

const HEAD = '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DShadow;\n';
const TONE = 'vec3 tone(vec3 c) { return sqrt(1. - exp(-c * 1.22)); }\n';
const SRC = {
  block: [`layout(location=0) in uvec4 aP; layout(location=1) in vec4 aL; layout(location=2) in uvec4 aI;
uniform mat4 uVP, uSM; uniform vec3 uN[18], uAt; uniform float uTime; uniform highp sampler2D uMat;
out vec3 vP, vS, vT; out vec4 vL; out float vA; flat out vec3 vN; flat out vec4 vC, vM; flat out float vR;
void main() {
  int m = int(aP.w >> 8u); vec3 n = uN[aI.y], p = vec3(aP.xyz) / 16. - vec3(0, 1, 0);
  vC = texelFetch(uMat, ivec2(m, 0), 0); vM = texelFetch(uMat, ivec2(m, 1), 0); int kind = int(vC.a * 255. + .5);
  vec2 uv = abs(n.y) > .9 ? p.xz : abs(n.x) > .6 ? vec2(n.x > 0. ? -p.z : p.z, -p.y) : vec2(n.z > 0. ? p.x : -p.x, -p.y);
  if ((aI.z & 1u) == 1u) uv = uv.yx;
  if (kind == 1) { if (abs(n.y) > .5) { uv += vec2(sin(uTime * .5 + p.z * .8), cos(uTime * .43 + p.x * .7)) * .07 + uTime * .03; p.y += (sin(p.x * 1.4 + uTime * 1.6) + cos(p.z * 1.2 + uTime * 1.25)) * .028; } else uv.y -= uTime * .55; }
  if (kind == 2) uv += vec2(sin(uTime * .21 + p.z * .5), cos(uTime * .17 + p.x * .5)) * .12;
  p += uAt; vP = p; vN = n; vL = aL; vA = float(aI.x) / 255.; vR = float(aI.w) / 255.; vT = vec3(uv, float(aP.w & 255u)); vS = (uSM * vec4(p + n * .055, 1)).xyz * .5 + .5; gl_Position = uVP * vec4(p, 1);
}`, TONE + `in vec3 vP, vS, vT; in vec4 vL; in float vA; flat in vec3 vN; flat in vec4 vC, vM; flat in float vR;
uniform sampler2DArray uTex; uniform sampler2DShadow uSh; uniform vec3 uEye, uSun, uSunC, uAmb, uGnd, uHor, uTop, uFog; uniform float uNight, uPx, uMode, uPulse; out vec4 o;
float shade() {
  if (vS.z >= 1. || vS.x <= 0. || vS.y <= 0. || vS.x >= 1. || vS.y >= 1.) return 1.; float s = 0., z = vS.z - .0007;
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) s += texture(uSh, vec3(vS.xy + vec2(x, y) * uPx, z)); return s / 9.;
}
void main() {
  vec4 t = texture(uTex, vT); vec3 n = vN, alb = t.rgb * t.rgb * vC.rgb * vC.rgb * (.91 + .18 * vR); float kind = floor(vC.a * 255. + .5), mask = kind == 4. ? clamp((1. - t.a) * 2., 0., 1.) : 1., a = 1., add = 0.;
  float nl = dot(n, uSun), sh = nl > 0. ? shade() : 0., sky = vL.x * vL.x; vec3 amb = mix(uGnd, uAmb, n.y * .5 + .5) * (.05 + .95 * sky), lamp = vL.yzw * vL.yzw * 2.4;
  vec3 c = alb * ((amb + lamp) * vA + uSunC * max(nl, 0.) * sh * (.55 + .45 * vA)); float gl = vM.x * mask;
  if (gl > .02) {
    vec3 v = normalize(uEye - vP), r = reflect(-v, n); float fr = pow(1. - max(dot(n, v), 0.), 4.), k = gl * mix(.07 + .8 * fr, .4 + .5 * fr, vM.w), s = nl > 0. ? pow(max(dot(r, uSun), 0.), 10. + 150. * gl * gl) * sh * gl : 0.;
    vec3 env = (r.y > 0. ? mix(uHor, uTop, sqrt(r.y)) : mix(uHor, uGnd, min(1., -r.y * 3.))) * (.12 + .88 * sky) * .62 + lamp * .25; c = mix(c, env * mix(vec3(1), alb * 1.7 + .1, vM.w), k) + uSunC * s * mix(vec3(.8), alb * 1.6, vM.w); add = s + fr * .3 * gl;
  }
  c += alb * vM.y * mask * (1.25 + 1.5 * uNight); c += vec3(1.25, .74, .3) * (.45 + .75 * t.g) * vM.z * mask * uNight * 1.25;
  c = mix(c, uHor, uFog.z * smoothstep(uFog.x, uFog.y, distance(uEye, vP)));
  if (uMode > .5) a = clamp(t.a + add, 0., 1.); vec3 q = tone(c); if (uMode > 1.5) { a = uPulse; q = mix(q, vec3(1), .22); } o = vec4(q, a);
}`],
  depth: [`layout(location=0) in uvec4 aP; uniform mat4 uSM; void main() { gl_Position = uSM * vec4(vec3(aP.xyz) / 16. - vec3(0, 1, 0), 1); }`, `out vec4 o; void main() { o = vec4(1); }`],
  sky: [`out vec2 vQ; uniform vec4 uQ; void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); vQ = (p + uQ.zw) * uQ.xy; gl_Position = vec4(p, 1, 1); }`, TONE + `in vec2 vQ; out vec4 o; uniform vec3 uR, uU, uF, uSun, uSunC, uTop, uHor, uLow; uniform float uNight, uTime, uMoon; uniform sampler2D uCloud;
void main() {
  vec3 d = normalize(uF + uR * vQ.x + uU * vQ.y); float h = d.y, s = dot(d, uSun); vec3 c = h > 0. ? mix(uHor, uTop, 1. - pow(1. - h, 2.6)) : mix(uHor, uLow, 1. - pow(1. + h, 3.));
  if (uNight > .02) { vec3 q = d * 70., i = floor(q); float r = fract(sin(dot(i, vec3(12.9898, 78.233, 37.719))) * 43758.5453), l = length(fract(q) - .5 - (vec3(fract(r * 91.), fract(r * 57.), fract(r * 33.)) - .5) * .5); if (r > .982) c += vec3(.8, .87, 1.) * uNight * smoothstep(.17, .03, l) * (.3 + 40. * (r - .982)) * smoothstep(-.12, .2, h); }
  c += uSunC * (pow(max(s, 0.), 350.) * .35 + pow(max(s, 0.), 24.) * .07) * (uMoon > .5 ? 2. : 1.); c += (uMoon > .5 ? vec3(1.3, 1.45, 1.8) : uSunC * 3.) * smoothstep(uMoon > .5 ? .9990 : .9984, uMoon > .5 ? .9993 : .9988, s);
  float v = (h - .03) / .4; if (v > 0. && v < 1.) { vec4 k = texture(uCloud, vec2(atan(d.x, d.z) / 6.2831853 + uTime * .0009, 1. - v)); vec3 w = mix(uHor * .9 + uSunC * .32, uTop + uHor * .75, 1. - k.r) + .05 * (1. - uNight); c = mix(c, w, k.a * .92 * (1. - .55 * uNight)); }
  o = vec4(tone(c), 1);
}`],
  boxes: [`layout(location=0) in vec3 aC; layout(location=1) in vec3 aN; layout(location=2) in vec3 iP; layout(location=3) in vec3 iS; layout(location=4) in vec4 iC; layout(location=5) in float iK; uniform mat4 uVP; uniform vec3 uLit; out vec4 vC;
void main() { gl_Position = uVP * vec4(iP + aC * iS, 1); vec3 l = iK > .5 ? uLit * (aN.y > .5 ? 1. : aN.y < -.5 ? .5 : abs(aN.x) > .5 ? .8 : .9) : vec3(1); vC = vec4(iC.rgb * l, iC.a); }`, `in vec4 vC; out vec4 o; void main() { o = vC; }`],
  glow: [`layout(location=0) in vec4 iP; layout(location=1) in vec3 iC; uniform mat4 uVP; uniform vec3 uR, uU, uF; out vec2 vQ; out vec3 vC;
void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vQ = q; vC = iC; gl_Position = uVP * vec4(iP.xyz - uF * .9 + (uR * q.x + uU * q.y) * iP.w, 1); }`, `in vec2 vQ; in vec3 vC; uniform float uK; out vec4 o; void main() { float r = max(0., 1. - length(vQ)); o = vec4(vC * (r * r * r * .62 + pow(r, 9.) * .5) * uK, 0); }`],
};
const CUBE = []; for (const [n, u, v] of [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) CUBE.push(...[0, 1, 2].map(i => (n[i] + u[i] * a + v[i] * b) / 2 + .5), ...n);

/* A world with its triangles on the graphics card */
class Scene {
  constructor(view, world) { this.v = view; this.world = world; this.parts = []; this.fresh = true; this.lo = this.hi = null; }
  /* makes the triangles of all parts that changed, the nearest first, for at most ms milliseconds. Returns how many are left */
  refresh(ms = 1e9, eye) {
    const w = this.world, d = w.dirty, t0 = performance.now(), todo = []; for (let i = 0; i < d.length; i++) if (d[i]) todo.push(i); if (!todo.length) return 0;
    if (eye && todo.length > 8) { const k = i => (i % w.nx * 16 + 8 - eye[0]) ** 2 + ((i / w.nx | 0) % w.nz * 16 + 8 - eye[2]) ** 2 + ((i / (w.nx * w.nz) | 0) * 16 + 8 - eye[1]) ** 2, far = todo.map(i => [k(i), i]).sort((a, b) => a[0] - b[0]); far.forEach((f, i) => { todo[i] = f[1]; }); }
    let n = 0; for (const i of todo) { d[i] = 0; n++; this.load(i, w.mesh(i)); if (performance.now() - t0 > ms) break; }
    this.fresh = true; let lo = null, hi = null; for (const p of this.parts) if (p && p.lo) { lo = lo ? lo.map((v, a) => Math.min(v, p.lo[a])) : p.lo.slice(); hi = hi ? hi.map((v, a) => Math.max(v, p.hi[a])) : p.hi.slice(); } this.lo = lo; this.hi = hi; return todo.length - n;
  }
  load(i, m) {
    const gl = this.v.gl; let p = this.parts[i]; if (!m.solid && !m.clear) { if (p) { gl.deleteBuffer(p.buf); gl.deleteVertexArray(p.vao); this.parts[i] = null; } return; }
    if (!p) { p = this.parts[i] = { buf: gl.createBuffer(), vao: gl.createVertexArray() }; gl.bindVertexArray(p.vao); gl.bindBuffer(gl.ARRAY_BUFFER, p.buf); gl.enableVertexAttribArray(0); gl.vertexAttribIPointer(0, 4, gl.UNSIGNED_SHORT, 16, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 16, 8); gl.enableVertexAttribArray(2); gl.vertexAttribIPointer(2, 4, gl.UNSIGNED_BYTE, 16, 12); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.v.index); }
    else { gl.bindVertexArray(p.vao); gl.bindBuffer(gl.ARRAY_BUFFER, p.buf); } this.v.quads(m.solid + m.clear);
    gl.bufferData(gl.ARRAY_BUFFER, m.a.length + m.t.length, gl.STATIC_DRAW); if (m.solid) gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.a); if (m.clear) gl.bufferSubData(gl.ARRAY_BUFFER, m.a.length, m.t); gl.bindVertexArray(null);
    const w = this.world; p.solid = m.solid; p.clear = m.clear; p.lamps = m.lamps; p.lo = m.hi[0] < 0 ? null : m.lo; p.hi = m.hi; const c = [i % w.nx, i / (w.nx * w.nz) | 0, (i / w.nx | 0) % w.nz]; p.min = c.map((v, a) => v * 16 - (a === 1 && !v ? 1 : 0)); p.max = c.map(v => v * 16 + 16); this.count = (this.count || 0);
  }
  free() { const gl = this.v.gl; for (const p of this.parts) if (p) { gl.deleteBuffer(p.buf); gl.deleteVertexArray(p.vao); } this.parts = []; }
}

class View {
  /* throws when the browser can't do WebGL 2 */
  constructor(canvas) { this.canvas = canvas; const gl = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'high-performance' }); if (!gl) throw Error('no webgl'); this.shadowSize = 2048; this.start(); }
  start() {
    const gl = this.gl; this.p = {}; for (const k in SRC) this.p[k] = this.program(HEAD + SRC[k][0], HEAD + SRC[k][1]);
    this.index = gl.createBuffer(); this.nq = 0; this.quads(6000); const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    /* the pictures of all blocks, one above the other */
    this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tex); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 8, gl.RGBA8, 128, 128, TEX.length); Y.pictures = Y.pictures || []; const avg = this.avg = this.avg || [];
    TEX.forEach((t, i) => { let c = Y.pictures[i]; if (!c) { c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d', { willReadFrequently: true }); Y.paint(t, g); Y.pictures[i] = c; const d = g.getImageData(0, 0, 128, 128).data; c.dots = d; let r = 0, e = 0, b = 0; for (let k = 0; k < d.length; k += 148) { r += d[k]; e += d[k + 1]; b += d[k + 2]; } const n = Math.ceil(d.length / 148) * 255; avg[i] = [r / n, e / n, b / n]; } gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 128, 128, 1, gl.RGBA, gl.UNSIGNED_BYTE, c.dots); });
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    this.mat = gl.createTexture(); this.colors({});
    this.shadow = gl.createTexture(); this.shadowTo = gl.createFramebuffer(); this.setShadow(this.shadowSize); this.cloud = this.clouds();
    const vb = gl.createBuffer(); this.inst = gl.createBuffer(); this.boxVao = gl.createVertexArray(); gl.bindVertexArray(this.boxVao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(CUBE), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.inst); [[2, 3, 0], [3, 3, 12], [4, 4, 24], [5, 1, 40]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 44, o); gl.vertexAttribDivisor(l, 1); });
    this.glowBuf = gl.createBuffer(); this.glowVao = gl.createVertexArray(); gl.bindVertexArray(this.glowVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.glowBuf); [[0, 4, 0], [1, 3, 16]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 28, o); gl.vertexAttribDivisor(l, 1); }); this.empty = gl.createVertexArray(); gl.bindVertexArray(null);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL);
  }
  program(vs, fs) {
    const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); } return { p, u };
  }
  /* four corners make two triangles: one list of numbers that all parts share */
  quads(n) { if (n <= this.nq) return; const gl = this.gl; this.nq = n = Math.ceil(n * 1.3); const a = new Uint32Array(n * 6); for (let i = 0, k = 0; i < n; i++) { const v = i * 4; a[k++] = v; a[k++] = v + 1; a[k++] = v + 2; a[k++] = v; a[k++] = v + 2; a[k++] = v + 3; } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.index); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, a, gl.STATIC_DRAW); }
  /* the little table of materials: color and kind, shine, glow, glow at night, metal */
  colors(mine) {
    const gl = this.gl, d = new Uint8Array(256 * 8), hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); this.sample = [];
    for (const m of MAT) if (m) { if (m.group === 'mine') { m.color = mine[m.id] || '#ffffff'; m.free = !mine[m.id]; } const c = hex(m.color); d.set([...c, m.kind || 0], m.id * 4); d.set([(m.gl || 0) * 255, (m.e || 0) * 255, (m.nw || 0) * 255, (m.me || 0) * 255], 1024 + m.id * 4); this.sample[m.id] = (this.avg[LAY[m.id * 3]] || [1, 1, 1]).map((v, i) => v * c[i] / 255); }
    gl.bindTexture(gl.TEXTURE_2D, this.mat); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST); Y.sample = this.sample;
  }
  setShadow(n) {
    const gl = this.gl; this.shadowSize = n; gl.bindTexture(gl.TEXTURE_2D, this.shadow); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, n, n, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowTo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shadow, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.shadowOf = null;
  }
  /* round paper clouds, painted once and hung up around the world */
  clouds() {
    const gl = this.gl, c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'); [[70, 200, 46], [250, 150, 60], [420, 215, 38], [560, 120, 50], [700, 190, 62], [860, 105, 40], [950, 212, 48]].forEach(([x, y, r], i) => { for (const [k, dy] of [['#6d6d6d', 0], ['#ffffff', -r * .16]]) for (const o of [-1024, 0, 1024]) { g.fillStyle = k; g.beginPath(); for (const [a, b, q] of [[-1.25, 0, .42], [-.6, -.22, .62], [.12, -.42, .8], [.8, -.12, .55], [1.35, .06, .36]]) { g.moveTo(x + o + a * r + q * r, y + b * r + dy); g.arc(x + o + (i % 2 ? a : -a) * r, y + b * r + dy, q * r * .8, 0, 7); } g.rect(x + o - r * 1.3, y - r * .1 + dy, r * 2.65, r * .43); g.fill(); } });
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  }
  size(w, h) { if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } }
  use(p) { this.gl.useProgram(p.p); return p.u; }

  /* the world as the sun sees it: only when a block or the sun has moved */
  shadows(sc, L) {
    const gl = this.gl, k = L.dir.join() + this.shadowSize; if (this.shadowOf === sc && this.shadowAt === k && !sc.fresh) return; this.shadowOf = sc; this.shadowAt = k; sc.fresh = false;
    const f = L.dir.map(v => -v), r0 = [f[2], 0, -f[0]], rl = Math.hypot(...r0) || 1, r = r0.map(v => v / rl), u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], lo = sc.lo || [0, 0, 0], hi = sc.hi || [1, 1, 1], a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
    for (let i = 0; i < 8; i++) { const p = [i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]]; [r, u, f].forEach((v, j) => { const d = dot3(v, p); a[j] = Math.min(a[j], d); b[j] = Math.max(b[j], d); }); }
    b[2] += 60; for (const j of [0, 1]) { a[j] -= .5; b[j] += .5; } const s = [0, 1, 2].map(j => 2 / (b[j] - a[j])), o = [0, 1, 2].map(j => -(a[j] + b[j]) / (b[j] - a[j]));
    this.sm = new Float32Array([r[0] * s[0], u[0] * s[1], f[0] * s[2], 0, r[1] * s[0], u[1] * s[1], f[1] * s[2], 0, r[2] * s[0], u[2] * s[1], f[2] * s[2], 0, o[0], o[1], o[2], 1]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowTo); gl.viewport(0, 0, this.shadowSize, this.shadowSize); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); const q = this.use(this.p.depth); gl.uniformMatrix4fv(q.uSM, false, this.sm); gl.disable(gl.BLEND); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3);
    for (const p of sc.parts) if (p && p.solid && p.lo) { gl.bindVertexArray(p.vao); gl.drawElements(gl.TRIANGLES, p.solid * 6, gl.UNSIGNED_INT, 0); } gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  bind(unit, kind, t) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(kind, t); }

  /* One picture. o: solid / lines = little boxes [x, y, z, w, h, d, r, g, b, a, lit] · ghosts = [{ scene, at, alpha }] · time · fog · bare = no sky (for pictures you can see through) */
  draw(sc, cam, L, o = {}) {
    const gl = this.gl, W = this.canvas.width, H = this.canvas.height; this.shadows(sc, L); gl.viewport(0, 0, W, H); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const m = cam.vp, pl = [[m[3] + m[0], m[7] + m[4], m[11] + m[8], m[15] + m[12]], [m[3] - m[0], m[7] - m[4], m[11] - m[8], m[15] - m[12]], [m[3] + m[1], m[7] + m[5], m[11] + m[9], m[15] + m[13]], [m[3] - m[1], m[7] - m[5], m[11] - m[9], m[15] - m[13]]];
    const seen = sc.parts.filter(p => p && pl.every(q => q[0] * (q[0] > 0 ? p.max[0] : p.min[0]) + q[1] * (q[1] > 0 ? p.max[1] : p.min[1]) + q[2] * (q[2] > 0 ? p.max[2] : p.min[2]) + q[3] > 0)); for (const p of seen) p.d = (p.min[0] + 8 - cam.eye[0]) ** 2 + (p.min[1] + 8 - cam.eye[1]) ** 2 + (p.min[2] + 8 - cam.eye[2]) ** 2; seen.sort((a, b) => a.d - b.d);
    this.bind(0, gl.TEXTURE_2D_ARRAY, this.tex); this.bind(1, gl.TEXTURE_2D, this.shadow); this.bind(2, gl.TEXTURE_2D, this.mat); this.bind(3, gl.TEXTURE_2D, this.cloud);
    let u = this.use(this.p.block); gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uSM, false, this.sm); gl.uniform3fv(u.uN, NORMALS.flat()); gl.uniform3f(u.uAt, 0, 0, 0); gl.uniform1f(u.uTime, o.time || 0); gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uSh, 1); gl.uniform1i(u.uMat, 2);
    gl.uniform3fv(u.uEye, cam.flat ? cam.eye.map((v, i) => v - cam.f[i] * 200) : cam.eye); gl.uniform3fv(u.uSun, L.dir); gl.uniform3fv(u.uSunC, L.sun); gl.uniform3fv(u.uAmb, L.amb); gl.uniform3fv(u.uGnd, L.gnd); gl.uniform3fv(u.uHor, L.hor); gl.uniform3fv(u.uTop, L.top); gl.uniform1f(u.uNight, L.night); gl.uniform1f(u.uPx, 1.15 / this.shadowSize); const fog = cam.flat ? [0, 1, 0] : o.fog || [90, 330, .55]; gl.uniform3fv(u.uFog, fog);
    gl.uniform1f(u.uMode, 0); gl.uniform1f(u.uPulse, 1); gl.disable(gl.BLEND); for (const p of seen) if (p.solid) { gl.bindVertexArray(p.vao); gl.drawElements(gl.TRIANGLES, p.solid * 6, gl.UNSIGNED_INT, 0); }
    if (o.solid && o.solid.length) this.boxes(o.solid, cam, L);
    if (!o.bare) { const s = this.use(this.p.sky); gl.uniform4f(s.uQ, cam.flat ? .5 : cam.tx, cam.flat ? .5 * H / W : cam.ty, cam.sx, cam.sh); gl.uniform3fv(s.uR, cam.r); gl.uniform3fv(s.uU, cam.u); gl.uniform3fv(s.uF, cam.f); gl.uniform3fv(s.uSun, L.dir); gl.uniform3fv(s.uSunC, L.sun); gl.uniform3fv(s.uTop, L.top); gl.uniform3fv(s.uHor, L.hor); gl.uniform3fv(s.uLow, L.low); gl.uniform1f(s.uNight, L.night); gl.uniform1f(s.uMoon, L.moon ? 1 : 0); gl.uniform1f(s.uTime, o.time || 0); gl.uniform1i(s.uCloud, 3); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); u = this.use(this.p.block);
    for (const g of o.ghosts || []) { gl.uniform3fv(u.uAt, g.at); gl.uniform1f(u.uMode, 2); gl.uniform1f(u.uPulse, g.alpha); for (const pass of [0, 1]) { gl.colorMask(!!pass, !!pass, !!pass, !!pass); for (const p of g.scene.parts) if (p) { gl.bindVertexArray(p.vao); gl.drawElements(gl.TRIANGLES, (p.solid + p.clear) * 6, gl.UNSIGNED_INT, 0); } } gl.uniform3f(u.uAt, 0, 0, 0); }
    gl.depthMask(false); gl.uniform1f(u.uMode, 1); for (let i = seen.length - 1; i >= 0; i--) { const p = seen[i]; if (p.clear) { gl.bindVertexArray(p.vao); gl.drawElements(gl.TRIANGLES, p.clear * 6, gl.UNSIGNED_INT, p.solid * 24); } }
    if (L.night > .03) this.glows(seen, cam, L); if (o.lines && o.lines.length) this.boxes(o.lines, cam, L); gl.depthMask(true); gl.bindVertexArray(null);
  }
  boxes(list, cam, L) { const gl = this.gl, u = this.use(this.p.boxes); gl.uniformMatrix4fv(u.uVP, false, cam.vp); const e = L.amb.map((v, i) => Math.sqrt(1 - Math.exp(-(v * .75 + L.sun[i] * .42) * 1.5))); gl.uniform3fv(u.uLit, e); gl.bindVertexArray(this.boxVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.inst); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, list.length / 11); }
  glows(parts, cam, L) { const a = []; for (const p of parts) for (let i = 0; i < p.lamps.length; i += 5) { const c = p.lamps[i + 3], k = p.lamps[i + 4]; a.push(p.lamps[i], p.lamps[i + 1], p.lamps[i + 2], 2.6, (c >> 8) / 15 * k, (c >> 4 & 15) / 15 * k, (c & 15) / 15 * k); } if (!a.length) return; const gl = this.gl, u = this.use(this.p.glow); gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniform3fv(u.uR, cam.r); gl.uniform3fv(u.uU, cam.u); gl.uniform3fv(u.uF, cam.f); gl.uniform1f(u.uK, L.night); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.glowVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.glowBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, a.length / 7); gl.enable(gl.CULL_FACE); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
}
Y.Scene = Scene; Y.View = View;
}
