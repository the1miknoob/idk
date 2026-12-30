/* Golfloat: our own small 3D engine (WebGL 2, no library). It draws one ground and lots of soft blocks, tubes and balls, with real shadows. */
'use strict';
(function () {
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
uniform vec3 uEye, uSun, uSunC, uAmb, uLow, uTop, uMid, uBot; uniform vec4 uFog; uniform float uTime;
vec3 sky(vec3 d) { float y = d.y; vec3 c = y > 0. ? mix(uMid, uTop, pow(min(y * 1.5, 1.), .7)) : mix(uMid, uBot, pow(min(-y * 1.25, 1.), .8)); return c + uSunC * .35 * pow(max(dot(d, uSun), 0.), 24.); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
`;
const LIGHT = `uniform sampler2DShadow uSh; uniform sampler2D uHi; uniform mat4 uSV; uniform vec4 uMap; uniform float uTexel;
float shade(vec3 P, vec3 N) { vec4 q = uSV * vec4(P + N * .035, 1.); vec3 s = q.xyz * .5 + .5; if (s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1. || s.z > 1.) return 1.; s.z -= .0009; float t = uTexel, a = 0.;
  a += texture(uSh, s + vec3(-t, -t * .4, 0.)); a += texture(uSh, s + vec3(t * .4, -t, 0.)); a += texture(uSh, s + vec3(t, t * .4, 0.)); a += texture(uSh, s + vec3(-t * .4, t, 0.)); return a * .25; }
float tall(vec2 p) { return texture(uHi, (p - uMap.xy) * uMap.zw).r * 12. - 3.; }
float corner(vec3 P, vec3 N) { if (N.y < .5) return 1. - .16 * smoothstep(.0, .5, tall(P.xz + N.xz * .3) - P.y + .1); float o = 0., y = P.y + .07; vec2 g = -N.xz / N.y, a = vec2(.2, .07), b = vec2(-.07, .2); // soft dark corners next to walls
  o += clamp(tall(P.xz + a) - y - dot(g, a), 0., .3); o += clamp(tall(P.xz + b) - y - dot(g, b), 0., .3); o += clamp(tall(P.xz - a) - y + dot(g, a), 0., .3); o += clamp(tall(P.xz - b) - y + dot(g, b), 0., .3); return 1. - o * .5; }
vec3 lit(vec3 c, vec3 N, vec3 P, float glow, float shine) { vec3 V = normalize(P - uEye); float s = shade(P, N), d = max(dot(N, uSun), 0.); vec3 l = mix(uLow, uAmb, N.y * .5 + .5) * corner(P, N) + uSunC * d * s;
  vec3 o = c * l + shine * (sky(reflect(V, N)) * .28 + uSunC * pow(max(dot(reflect(V, N), uSun), 0.), 40.) * s); o = mix(o, c * 1.12, glow);
  float D = distance(P, uEye), f = smoothstep(uFog.x, uFog.y, D) * uFog.z, w = smoothstep(uFog.w, uFog.w - 9., P.y) * .75; return mix(mix(o, sky(V), f), uBot, w); }
`;
const FLOOR_V = HEAD + `layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aC; uniform mat4 uVP; out vec3 vP, vN, vC; flat out int vM;
void main() { vP = aP; vN = aN.xyz; vC = aC.rgb; vM = int(aC.a * 255. + .5); gl_Position = uVP * vec4(aP, 1.); }`;
const FLOOR_F = HEAD + LIGHT + `in vec3 vP, vN, vC; flat in int vM; out vec4 o; uniform vec4 uCup;
void main() { vec3 N = normalize(vN), c = vC; float hole = abs(vP.y - uCup.y) < .12 && N.y > .5 ? distance(vP.xz, uCup.xz) : 9.; if (hole < uCup.w) discard; float glow = 0., shine = 0.; vec2 p = vP.xz; float t = uTime;
  if (vM == 1) { vec2 g = floor(p * 5.); float n = h2(g), w = sin(t * 1.4 + n * 6.28 + p.x * .9 + p.y * .7); c = mix(c, c * 1.16 + .05, step(.55, w)) + step(.93, w * n) * .16; shine = .55; N = normalize(N + vec3(sin(p.x * 7. + t * 1.7), 0., cos(p.y * 6. + t * 1.3)) * .035); glow = .25; } // water
  else if (vM == 2) { float n = h2(floor(p * 3.)); c += (n - .5) * .05 + step(.97, fract((p.x + p.y) * .55 + n * .02)) * .1; shine = .75; } // ice
  else if (vM == 3) { vec2 g = floor(p * 4.); float n = h2(g), w = sin(t * .8 + n * 6.28); c = mix(c, vec3(1., .78, .2), smoothstep(.3, 1., w) * .75); glow = .85; } // lava
  else if (vM >= 10 && vM < 14) { int d = vM - 10; vec2 f = d == 0 ? vec2(0., -1.) : d == 1 ? vec2(1., 0.) : d == 2 ? vec2(0., 1.) : vec2(-1., 0.); float a = dot(p, f), s = abs(fract(dot(p, f.yx)) - .5); float k = step(.5, fract(a * 2. - t * 2.2 + s * 1.6)); c = mix(c, vec3(1., .93, .55), k * .85); glow = .35 + .3 * k; } // boost
  else if (vM >= 20 && vM < 24) { int d = vM - 20; vec2 f = d == 0 ? vec2(0., -1.) : d == 1 ? vec2(1., 0.) : d == 2 ? vec2(0., 1.) : vec2(-1., 0.); float a = dot(p, f), s = abs(fract(dot(p, f.yx)) - .5); c *= .8 + .2 * step(.14, fract((a - t * 2.4) * 3.)); c = mix(c, vec3(1.), step(fract(a - t * 2.4) * .5 + s, .42) * step(.22, fract(a - t * 2.4) * .5 + s) * .5); } // belt
  else if (vM == 5) { float r = length(fract(p) - .5); c = mix(c, vec3(1.), step(.5, fract(r * 5. - t * .5)) * step(r, .46) * .55); } // trampoline
  else if (vM == 6) { float n = sin(p.x * 5. + t * .6) * sin(p.y * 5. - t * .5); c += n * .06; shine = .5; } // goo
  else { vec2 g = floor(p * 8.) + floor(vP.y * 8.) * 3.; c *= .965 + .07 * h2(g); }
  if (hole < uCup.w + .04) c = vec3(1.);
  o = vec4(lit(c, N, vP, glow, shine), 1.); }`;
const INST = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aO; layout(location=3) in vec4 i0; layout(location=4) in vec4 i1; layout(location=5) in vec4 i2; layout(location=6) in vec4 iC; layout(location=7) in vec4 iD; uniform mat4 uVP; uniform float uKind;
void spot(out vec3 P, out vec3 N) { vec3 X = i0.xyz, Y = i1.xyz, Z = i2.xyz, h = max(vec3(length(X), length(Y), length(Z)), vec3(1e-4)), p, n;
  if (uKind < .5) { float b = min(.045, min(h.x, min(h.y, h.z)) * .42); p = aP * (h - b) + aP * aO * b; n = aP * aO; } else { p = aP * h; n = aO; }
  P = X / h.x * p.x + Y / h.y * p.y + Z / h.z * p.z + vec3(i0.w, i1.w, i2.w); n /= uKind > 1.5 ? vec3(1.) : vec3(1.); N = normalize(X / h.x * n.x + Y / h.y * n.y + Z / h.z * n.z); }
`;
const INST_V = HEAD + INST + `out vec3 vP, vN, vL; flat out vec4 vC, vD; void main() { spot(vP, vN); vL = aP; vC = iC; vD = iD; gl_Position = uVP * vec4(vP, 1.); }`;
const INST_F = HEAD + LIGHT + `in vec3 vP, vN, vL; flat in vec4 vC, vD; out vec4 o;
void main() { vec3 c = vC.rgb, l = vL; int k = int(vD.a + .5); float shine = 0., glow = vC.a, a = 1.;
  if (k == 1) c = mix(c, vD.rgb, step(abs(l.y), .3)); // the looks of the balls
  else if (k == 2) { vec3 q = abs(l); c = mix(c, vD.rgb, step(.8, max(q.x, max(q.y, q.z)))); }
  else if (k == 3) c = mix(c, vD.rgb, step(0., l.y));
  else if (k == 4) c = mix(c, vD.rgb, step(0., l.x * l.y * l.z));
  else if (k == 5) c = mix(c, vD.rgb, step(.5, fract(l.y * 2.5 + .25)));
  else if (k == 6) { float q = atan(l.z, l.x); c = mix(c, vD.rgb, step(0., sin(q * 3. + l.y * 5.))); }
  else if (k == 7) { vec2 e = vec2(abs(l.x) - .36, l.y - .22); float f = step(0., l.z); c = mix(c, vec3(.08), f * step(length(e * vec2(1., .72)), .17)); c = mix(c, vec3(1.), f * step(length(e - vec2(.05, .07)), .06)); float m = length(vec2(l.x, l.y + .05)); c = mix(c, vec3(.08), f * step(abs(m - .42), .05) * step(l.y, -.22)); }
  else if (k == 8) { float q = h2(floor(l.xy * 5.) + floor(l.z * 5.) * 7.); c = mix(c, vD.rgb, step(.62, q)); glow = max(glow, step(.62, q) * .7); }
  else if (k == 9) { c = .5 + .5 * cos(6.28 * (l.y * .5 + uTime * .15 + vec3(0., .33, .67))); glow = .35; }
  if (k > 0 && k < 20) shine = .22; if (k == 20) { shine = .5; } if (k == 21) { float f = 1. - abs(dot(normalize(vP - uEye), normalize(vN))); a = .2 + .5 * f; shine = .8; } if (k == 22) a = vD.r;
  o = vec4(lit(c, normalize(vN), vP, glow, shine), 1.) ; o = vec4(o.rgb * a, a); }`;
const DEPTH_F = '#version 300 es\nprecision mediump float; void main() {}';
const SKY_V = HEAD + 'uniform vec3 uX, uY, uZ; out vec3 vD; void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); vD = uZ + uX * p.x + uY * p.y; gl_Position = vec4(p, 1., 1.); }';
const SKY_F = HEAD + 'uniform float uStars; in vec3 vD; out vec4 o; void main() { vec3 d = normalize(vD), c = sky(d); if (uStars > 0.) { vec2 g = d.xz / (abs(d.y) + .35) * 26.; float s = h2(floor(g)); vec2 f = abs(fract(g) - .5); c += step(.955, s) * step(max(f.x, f.y), .09 + .12 * fract(s * 91.)) * uStars * (.6 + .4 * sin(uTime * 2. + s * 400.)); } o = vec4(c, 1.); }';

// ---- little matrix helpers (columns first) ----
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(a => a / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function look(eye, at, up = [0, 1, 0]) { const z = norm([eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]]), x = norm(cross(up, z)), y = cross(z, x); return { m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]), x, y, z }; }
const lens = (f, asp, n, far) => new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + n) / (n - far), -1, 0, 0, 2 * far * n / (n - far), 0]);
const ortho = (l, r, b, t, n, f) => new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, 2 / (n - f), 0, (l + r) / (l - r), (t + b) / (b - t), (n + f) / (n - f), 1]);

// ---- shapes: a block with soft edges, a tube, a ball ----
function shapeBox() { const P = [], O = [], I = [], id = {}; for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) { id[i + '' + k] = P.length / 3; P.push(i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1); O.push(k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0); }
  const v = (i, k) => id[i + '' + k], pos = q => { const a = [P[q * 3], P[q * 3 + 1], P[q * 3 + 2]], o = [O[q * 3], O[q * 3 + 1], O[q * 3 + 2]]; return a.map((s, i) => s * (.8 + .2 * o[i])); };
  const tri = (a, b, c) => { const A = pos(a), n = cross(pos(b).map((q, i) => q - A[i]), pos(c).map((q, i) => q - A[i])); dot(n, A) > 0 ? I.push(a, b, c) : I.push(a, c, b); }, quad = (a, b, c, d) => { tri(a, b, c); tri(b, d, c); };
  for (let k = 0; k < 3; k++) { const a = 1 << k, b = 1 << (k + 1) % 3, c = 1 << (k + 2) % 3; for (const s of [0, a]) quad(v(s, k), v(s | b, k), v(s | c, k), v(s | b | c, k)); for (const s of [0, b, c, b | c]) quad(v(s, (k + 1) % 3), v(s | a, (k + 1) % 3), v(s, (k + 2) % 3), v(s | a, (k + 2) % 3)); }
  for (let i = 0; i < 8; i++) tri(v(i, 0), v(i, 1), v(i, 2)); return { P, O, I }; }
function shapeTube(n = 18) { const P = [], O = [], I = [], R = [[0, 1, 0, 1], [.9, 1, 0, 1], [1, .9, 1, .15], [1, -.9, 1, -.15], [.9, -1, 0, -1], [0, -1, 0, -1]]; for (const [r, y, a, b] of R) for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); P.push(c * r, y, s * r); O.push(c * a, b, s * a); }
  for (let k = 0; k + 1 < R.length; k++) for (let i = 0; i < n; i++) { const a = k * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } return { P, O, I }; }
function shapeBall(n = 20, m = 14) { const P = [], I = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, b = j / m * Math.PI; P.push(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } return { P, O: P, I }; }

class Batch { // many copies of one shape, drawn at once
  constructor(cap = 256) { this.a = new Float32Array(cap * 20); this.n = 0; this.dirty = true; }
  put(x, y, z, X, Y, Z, hx, hy, hz, c, glow = 0, d = null, k = 0) { if ((this.n + 1) * 20 > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; } const a = this.a, o = this.n++ * 20;
    a[o] = X[0] * hx; a[o + 1] = X[1] * hx; a[o + 2] = X[2] * hx; a[o + 3] = x; a[o + 4] = Y[0] * hy; a[o + 5] = Y[1] * hy; a[o + 6] = Y[2] * hy; a[o + 7] = y; a[o + 8] = Z[0] * hz; a[o + 9] = Z[1] * hz; a[o + 10] = Z[2] * hz; a[o + 11] = z; a[o + 12] = c[0]; a[o + 13] = c[1]; a[o + 14] = c[2]; a[o + 15] = glow; if (d) { a[o + 16] = d[0]; a[o + 17] = d[1]; a[o + 18] = d[2]; } else a[o + 16] = a[o + 17] = a[o + 18] = 0; a[o + 19] = k; this.dirty = true; return o; }
  box(x, y, z, hx, hy, hz, yaw, c, glow, d, k) { const s = Math.sin(yaw || 0), q = Math.cos(yaw || 0); return this.put(x, y, z, [q, 0, -s], [0, 1, 0], [s, 0, q], hx, hy, hz, c, glow, d, k); }
}

class View {
  constructor(canvas) {
    this.canvas = canvas; const gl = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw Error('no webgl2'); this.scale = 1; this.lost = false;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.init(); if (this.again) this.again(); });
    this.sets = {}; this.eye = [0, 9, 9]; this.at = [0, 0, 0]; this.init();
  }
  init() { const gl = this.gl, prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
    this.pr = { floor: prog(FLOOR_V, FLOOR_F), inst: prog(INST_V, INST_F), sky: prog(SKY_V, SKY_F), floorD: prog(FLOOR_V.replace(/out vec3 vP, vN, vC; flat out int vM;/, 'vec3 vP, vN, vC; int vM;'), DEPTH_F), instD: prog(HEAD + INST + 'void main() { vec3 P, N; spot(P, N); gl_Position = uVP * vec4(P, 1.); }', DEPTH_F) };
    this.shapes = { box: this.shape(shapeBox(), 0), tube: this.shape(shapeTube(), 1), ball: this.shape(shapeBall(), 2) }; this.empty = gl.createVertexArray();
    this.size0 = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), (window.devicePixelRatio || 1) > 1.5 && Math.min(screen.width, screen.height) < 700 ? 1024 : 2048); this.shTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.shTex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.size0, this.size0);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.shFb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shFb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shTex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.hiTex = gl.createTexture(); this.vaos = new Map(); this.floorVao = null; }
  shape(s, kind) { const gl = this.gl, b = a => { const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); return q; }, i = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(s.I), gl.STATIC_DRAW); return { P: b(s.P), O: b(s.O), i, n: s.I.length, kind }; }
  floor(m) { // m: {pos, nor, col} plain lists; hi: heights for the soft corners
    const gl = this.gl; if (this.floorVao) { gl.deleteVertexArray(this.floorVao); this.floorBuf.forEach(b => gl.deleteBuffer(b)); } this.floorVao = gl.createVertexArray(); gl.bindVertexArray(this.floorVao); this.floorBuf = [[new Float32Array(m.pos), 3, gl.FLOAT, false], [new Int8Array(m.nor), 4, gl.BYTE, true], [new Uint8Array(m.col), 4, gl.UNSIGNED_BYTE, true]].map(([d, n, t, k], i) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, k, 0, 0); return b; }); gl.bindVertexArray(null); this.floorN = m.pos.length / 3; }
  heights(px, w, h, map) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.hiTex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, px); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); this.map = map; }
  vao(batch, sh) { const gl = this.gl; let v = this.vaos.get(batch); if (!v) { v = { vao: gl.createVertexArray(), buf: gl.createBuffer(), cap: 0 }; gl.bindVertexArray(v.vao); gl.bindBuffer(gl.ARRAY_BUFFER, sh.P); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, sh.O); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sh.i); gl.bindBuffer(gl.ARRAY_BUFFER, v.buf); for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, 80, i * 16); gl.vertexAttribDivisor(3 + i, 1); } this.vaos.set(batch, v); batch.dirty = true; }
    gl.bindVertexArray(v.vao); if (batch.dirty && batch.n) { gl.bindBuffer(gl.ARRAY_BUFFER, v.buf); const d = batch.a.subarray(0, batch.n * 20); if (batch.a.length > v.cap) { v.cap = batch.a.length; gl.bufferData(gl.ARRAY_BUFFER, v.cap * 4, gl.DYNAMIC_DRAW); } gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); batch.dirty = false; } }
  free(batch) { const v = this.vaos.get(batch); if (v) { this.gl.deleteVertexArray(v.vao); this.gl.deleteBuffer(v.buf); this.vaos.delete(batch); } }
  size(w, h) { const d = Math.min(2, window.devicePixelRatio || 1) * this.scale, W = Math.max(2, Math.round(w * d)), H = Math.max(2, Math.round(h * d)); if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; } this.w = w; this.h = h; }
  camera(eye, at, fov = .62) { this.eye = eye; this.at = at; const asp = this.canvas.width / this.canvas.height; this.f = 1 / Math.tan(fov / 2); this.L = look(eye, at); this.vp = mul(lens(this.f, asp, .3, 260), this.L.m); this.asp = asp; }
  project(x, y, z) { const m = this.vp, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return { x: ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * this.w, y: (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5) * this.h, w }; }
  ray(px, py) { const a = (px / this.w * 2 - 1) * this.asp / this.f, b = (1 - py / this.h * 2) / this.f, { x, y, z } = this.L; return norm([0, 1, 2].map(i => x[i] * a + y[i] * b - z[i])); }
  draw(S) { // S: {mood, time, bounds, box:[batches], tube:[], ball:[], clear:[see-through batches of tubes and boxes], far:[no shadow]}
    const gl = this.gl; if (this.lost || !this.floorVao || !this.vp) return; const M = S.mood, sun = norm(M.sun), use = (p, vp) => { gl.useProgram(p.p); const u = p.u; gl.uniformMatrix4fv(u.uVP, false, vp); const v = (n, a) => u[n] && gl.uniform3fv(u[n], a); v('uEye', this.eye); v('uSun', sun); v('uSunC', M.sunC); v('uAmb', M.amb); v('uLow', M.low); v('uTop', M.top); v('uMid', M.mid); v('uBot', M.bot); if (u.uFog) gl.uniform4fv(u.uFog, M.fog); if (u.uTime) gl.uniform1f(u.uTime, S.time % 3600); if (u.uSh) { gl.uniform1i(u.uSh, 0); gl.uniform1i(u.uHi, 1); gl.uniformMatrix4fv(u.uSV, false, sv); gl.uniform4fv(u.uMap, this.map); gl.uniform1f(u.uTexel, 1.15 / this.size0); } return u; };
    const B = S.bounds, c = [(B[0] + B[3]) / 2, (B[1] + B[4]) / 2, (B[2] + B[5]) / 2], l = look([c[0] + sun[0] * 40, c[1] + sun[1] * 40, c[2] + sun[2] * 40], c, [0, 0, -1]); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < 8; i++) { const p = [B[i & 1 ? 3 : 0], B[i & 2 ? 4 : 1], B[i & 4 ? 5 : 2]], q = [0, 1, 2].map(k => l.m[k] * p[0] + l.m[4 + k] * p[1] + l.m[8 + k] * p[2] + l.m[12 + k]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); z0 = Math.min(z0, -q[2]); z1 = Math.max(z1, -q[2]); } const sv = mul(ortho(x0, x1, y0, y1, z0 - 3, z1 + 1), l.m);
    const many = (list, sh, p) => { for (const b of list) if (b.n) { this.vao(b, sh); gl.uniform1f(p.uKind, sh.kind); gl.drawElementsInstanced(gl.TRIANGLES, sh.n, gl.UNSIGNED_SHORT, 0, b.n); } }, s = this.shapes;
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shFb); gl.viewport(0, 0, this.size0, this.size0); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    let u = use(this.pr.floorD, sv); gl.bindVertexArray(this.floorVao); gl.drawArrays(gl.TRIANGLES, 0, this.floorN); u = use(this.pr.instD, sv); many(S.box, s.box, u); many(S.tube, s.tube, u); many(S.ball, s.ball, u); gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, this.shTex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.hiTex); gl.activeTexture(gl.TEXTURE0);
    u = use(this.pr.floor, this.vp); gl.uniform4fv(u.uCup, S.cup); gl.bindVertexArray(this.floorVao); gl.drawArrays(gl.TRIANGLES, 0, this.floorN); u = use(this.pr.inst, this.vp); many(S.box, s.box, u); many(S.tube, s.tube, u); many(S.ball, s.ball, u); many(S.far || [], s.box, u);
    u = use(this.pr.sky, this.vp); const { x, y, z } = this.L, q = 1 / this.f; gl.uniform3fv(u.uX, x.map(a => a * q * this.asp)); gl.uniform3fv(u.uY, y.map(a => a * q)); gl.uniform3fv(u.uZ, z.map(a => -a)); gl.uniform1f(u.uStars, M.stars || 0); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); u = use(this.pr.inst, this.vp); many(S.clearTube || [], s.tube, u); many(S.clearBall || [], s.ball, u); many(S.clear || [], s.box, u); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null); }
}
window.GF3 = { View, Batch, norm, cross, dot };
})();
