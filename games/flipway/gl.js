'use strict';
/* Flipway, the drawing part: a very small 3D machine. Everything in the picture is a box: one program draws thousands of them at once. */
(() => {
const FW = globalThis.FW, { N, FEEL, clamp } = FW, LANE = 1.5, RAD = N * LANE / (2 * Math.PI), F = 16; // F: numbers per box
const VS = `precision highp float;
attribute vec3 p, n, c, X, Y, Z, m; attribute vec4 k;
uniform mat4 V; uniform vec3 E; uniform float P; uniform vec4 A;
varying vec4 u; varying vec3 d, K; varying vec2 g;
void main() {
  vec3 q = X * p.x + Y * p.y + Z * p.z, o = c - E, y = normalize(Y), x = normalize(X), z = normalize(Z);
  if (m.z < 5.) { // the road builds itself far ahead (A.x rows away, within A.y rows) and falls apart behind you
    float a = clamp((m.x - P - A.x) / A.y, 0., 1.), b = clamp((P - m.x - 1.3) * .2, 0., 1.), t = a * a * A.z, f = b * b * A.z, w = (m.y - .5) * 5. * (t + f), s = sin(w), l = cos(w);
    vec3 ax = normalize(x * (m.y - .3) + z + y * .2);
    q = q * l + cross(ax, q) * s + ax * dot(ax, q) * (1. - l); q *= (1. - a * .75) * (1. - b * .5);
    o += y * (-t * 13. * (.4 + m.y) - f * 15. * (.5 + m.y)) + x * (fract(m.y * 7.7) - .5) * 18. * t; }
  vec3 r = o + q; gl_Position = V * vec4(r, 1.); d = r;
  vec3 L = vec3(length(X), length(Y), length(Z)); vec3 an = abs(n);
  vec2 h = an.y > .5 ? L.xz : an.x > .5 ? L.zy : L.xy, e = an.y > .5 ? p.xz : an.x > .5 ? p.zy : p.xy; u = vec4(e * h, h * .5);
  vec3 wn = x * n.x + y * n.y + z * n.z;
  float s = n.y > .5 ? 1. : n.y < -.5 ? .52 : an.x > .5 ? .72 : n.z < 0. ? .84 : .62;
  float glow = mod(m.z, 5.); K = k.rgb * mix(s + dot(wn, vec3(.3, .85, .35)) * .1 + (m.y - .5) * .05, 1., clamp(glow, 0., 1.)); g = vec2(k.a, glow);
}`;
const SKY = `uniform vec3 S0, S1, S2, Q, QC; uniform vec4 QS;
vec3 sky(vec3 v) { float y = v.y; return y > 0. ? mix(S1, S0, smoothstep(0., .62, y)) : mix(S1, S2, smoothstep(0., .5, -y)); }`;
const FS = `precision mediump float;
varying vec4 u; varying vec3 d, K; varying vec2 g; uniform vec2 G; ${SKY}
void main() { vec2 e = u.zw - abs(u.xy); float l = min(e.x, e.y), D = length(d), f = clamp((D - G.x) / (G.y - G.x), 0., 1.);
  vec3 c = K * (1. + .16 * (1. - smoothstep(.03, .1, l)) * (1. - g.y)); gl_FragColor = vec4(mix(c, sky(d / D), f * f), g.x); }`;
const VQ = 'attribute vec3 p; varying vec2 v; void main() { v = p.xy * 2.; gl_Position = vec4(v, .999, 1.); }';
const FQ = `precision highp float; varying vec2 v; uniform vec3 R, U, W; uniform vec2 H; ${SKY}
float hs(vec3 a) { return fract(sin(dot(a, vec3(12.9, 78.2, 37.7))) * 43758.5); }
void main() { vec3 d = normalize(W + R * v.x * H.x + U * v.y * H.y), c = sky(d); float z = dot(d, Q);
  if (z > 0.) { vec3 a = normalize(cross(vec3(0., 1., 0.), Q)), b = cross(Q, a); vec2 q = abs(vec2(dot(d, a), dot(d, b))) / z / QS.x; float s = length(max(q - .72, 0.)) - .28 + min(max(q.x, q.y) - .72, 0.); c = mix(c, QC, (1. - smoothstep(-.02, .02, s)) * QS.w); c += QC * .22 * QS.w * exp(-max(s, 0.) * 1.6); }
  if (QS.y > 0. && d.y > -.1) { vec3 q = d * 46., i = floor(q); float h = hs(i); if (h > .985) { vec3 w = abs(fract(q) - .5); c += QS.y * (1. - step(.16, max(w.x, max(w.y, w.z)))) * (h - .985) * 60.; } }
  gl_FragColor = vec4(c, 1.); }`;

class Boxes { // a list of boxes for the graphics chip
  constructor(cap) { this.cap = cap; this.a = new Float32Array(cap * F); this.u = new Uint32Array(this.a.buffer); this.n = 0; this.buf = null; this.sent = 0; }
  // M: 12 numbers (place, right, up, ahead), then where the box sits in it and how big it is
  add(M, x, y, z, w, h, l, col, row, seed, mode) {
    if (this.n >= this.cap) return -1; const a = this.a, o = this.n * F;
    a[o] = M[0] + M[3] * x + M[6] * y + M[9] * z; a[o + 1] = M[1] + M[4] * x + M[7] * y + M[10] * z; a[o + 2] = M[2] + M[5] * x + M[8] * y + M[11] * z;
    a[o + 3] = M[3] * w; a[o + 4] = M[4] * w; a[o + 5] = M[5] * w; a[o + 6] = M[6] * h; a[o + 7] = M[7] * h; a[o + 8] = M[8] * h; a[o + 9] = M[9] * l; a[o + 10] = M[10] * l; a[o + 11] = M[11] * l;
    this.u[o + 12] = col; a[o + 13] = row; a[o + 14] = seed; a[o + 15] = mode; return this.n++; }
  // the same, turned by an angle around the ahead axis (roll) or the side axis (pitch) or up (yaw)
  spin(M, x, y, z, w, h, l, col, row, seed, mode, yaw, pitch, roll) { turn(T2, M, x, y, z, yaw, pitch, roll); return this.add(T2, 0, 0, 0, w, h, l, col, row, seed, mode); }
}
const T2 = new Float64Array(12);
function turn(o, M, x, y, z, yaw, pitch, roll) { // o = M moved by x y z and turned
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  const r = [cy * cr + sy * sp * sr, cp * sr, -sy * cr + cy * sp * sr], u = [-cy * sr + sy * sp * cr, cp * cr, sy * sr + cy * sp * cr], f = [sy * cp, -sp, cy * cp];
  for (let i = 0; i < 3; i++) { const R = M[3 + i], U = M[6 + i], A = M[9 + i]; o[i] = M[i] + R * x + U * y + A * z; o[3 + i] = R * r[0] + U * r[1] + A * r[2]; o[6 + i] = R * u[0] + U * u[1] + A * u[2]; o[9 + i] = R * f[0] + U * f[1] + A * f[2]; } return o; }

/* Where is a spot of the road in the world? Every row has a start point and three directions; between two rows we go smoothly from one to the next. */
function frame(T, i) { const L = T.F || (T.F = []); T.need(i + 8);
  while (L.length <= i) { const j = L.length, R = T.rows[j], a = L[j - 1], b = T.rows[Math.max(0, j - 3)].yaw - T.rows[j + 3].yaw, y = R.yaw, t = R.pitch, bank = clamp(b * 0.8, -0.22, 0.22), cb = Math.cos(bank), sb = Math.sin(bank);
    const f = [Math.sin(y) * Math.cos(t), Math.sin(t), -Math.cos(y) * Math.cos(t)], r = [Math.cos(y), 0, Math.sin(y)], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const l = a ? T.rows[j - 1].len : 0, o = a ? [a[0] + a[9] * l, a[1] + a[10] * l, a[2] + a[11] * l] : [0, 0, 0]; for (let k = 0; k < 3; k++) { o[3 + k] = r[k] * cb + u[k] * sb; o[6 + k] = u[k] * cb - r[k] * sb; o[9 + k] = f[k]; } L.push(o); }
  return L[i]; }
const bendAt = (T, p) => { const i = Math.max(0, Math.floor(p - 0.5)), u = clamp(p - 0.5 - i, 0, 1); T.need(i + 3); return T.rows[i].bend * (1 - u) + T.rows[i + 1].bend * u; };
function place(T, p, x, h, side, o) { // fills o with place, right, up, ahead for a spot on the road (side 1: the road above)
  const pp = Math.max(0, p), i = Math.floor(pp), u = pp - i, a = frame(T, i), b = frame(T, i + 1), k = bendAt(T, pp) / RAD; x = (((x + 8) % N + N) % N - 8) * LANE; if (side) h = FEEL.roof - h;
  let X = x, Y = h, c = 1, s = 0; if (Math.abs(k) > 1e-4) { const g = x * k; c = Math.cos(g); s = Math.sin(g); X = s * (1 / k - h); Y = 1 / k - c * (1 / k - h); }
  for (let j = 0; j < 3; j++) { const R = a[3 + j] + (b[3 + j] - a[3 + j]) * u, U = a[6 + j] + (b[6 + j] - a[6 + j]) * u, A = a[9 + j] + (b[9 + j] - a[9 + j]) * u, w = side ? -1 : 1; o[j] = a[j] + (b[j] - a[j]) * u + R * X + U * Y + (p < 0 ? A * p * 3 : 0); o[3 + j] = (R * c + U * s) * w; o[6 + j] = (U * c - R * s) * w; o[9 + j] = A; }
  return o; }

class Engine {
  constructor(canvas) { this.canvas = canvas; this.init(); this.scale = 1; this.cam = { e: [0, 0, 0], r: [1, 0, 0], u: [0, 1, 0], f: [0, 0, -1], fov: 1.1 }; }
  init() {
    const o = { antialias: (window.devicePixelRatio || 1) < 1.6, alpha: false, powerPreference: 'high-performance' }, c = this.canvas; let gl = c.getContext('webgl', o), x = gl && gl.getExtension('ANGLE_instanced_arrays');
    if (!gl) { gl = c.getContext('webgl2', o); if (!gl) throw Error('no webgl'); x = { vertexAttribDivisorANGLE: (i, d) => gl.vertexAttribDivisor(i, d), drawElementsInstancedANGLE: (...a) => gl.drawElementsInstanced(...a) }; } if (!x) throw Error('no instancing');
    this.gl = gl; this.x = x; const mk = (vs, fs, at) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
      at.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
    this.pb = mk(VS, FS, ['p', 'n', 'c', 'X', 'Y', 'Z', 'k', 'm']); this.ps = mk(VQ, FQ, ['p']);
    const v = [], ix = []; for (const [a, b, d] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of [1, -1]) { const i = v.length / 6; for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0], n = [0, 0, 0]; p[a] = s / 2; p[b] = e / 2 * s; p[d] = f / 2; n[a] = s; v.push(...p, ...n); } ix.push(i, i + 1, i + 2, i, i + 2, i + 3); }
    this.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); this.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.frontFace(gl.CW); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); this.gen = (this.gen || 0) + 1; }
  size(w, h, dpr) { const s = Math.min(2, dpr) * this.scale, W = Math.max(2, Math.round(w * s)), H = Math.max(2, Math.round(h * s)); if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; } }
  send(b, from = 0) { const gl = this.gl; if (!b.buf || b.gen !== this.gen) { b.buf = gl.createBuffer(); b.gen = this.gen; gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.bufferData(gl.ARRAY_BUFFER, b.a.byteLength, gl.DYNAMIC_DRAW); from = 0; } else gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); if (b.n > from) gl.bufferSubData(gl.ARRAY_BUFFER, from * F * 4, b.a.subarray(from * F, b.n * F)); }
  view(x, y, w, h, L) { // part of the canvas (0 to 1), the look of the world
    const gl = this.gl, C = this.canvas, W = C.width, H = C.height, c = this.cam, X = Math.round(x * W), Y = Math.round(y * H), ww = Math.round(w * W), hh = Math.round(h * H), th = Math.tan(c.fov / 2), tw = th * ww / hh, n = 0.25, f = 900; gl.viewport(X, Y, ww, hh); this.L = L;
    const r = c.r, u = c.u, a = c.f, z = (f + n) / (n - f); this.V = [r[0] / tw, u[0] / th, -a[0] * z, a[0], r[1] / tw, u[1] / th, -a[1] * z, a[1], r[2] / tw, u[2] / th, -a[2] * z, a[2], 0, 0, 2 * f * n / (n - f), 0];
    gl.useProgram(this.ps.p); this.sky(this.ps.u); const s = this.ps.u; gl.uniform3fv(s.R, r); gl.uniform3fv(s.U, u); gl.uniform3fv(s.W, a); gl.uniform2f(s.H, tw, th); gl.uniform3fv(s.Q, L.sunDir); gl.uniform3fv(s.QC, L.sun); gl.uniform4f(s.QS, L.sunSize, L.stars, 0, L.sunOn);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 8); this.x.vertexAttribDivisorANGLE(0, 0); for (let i = 1; i < 8; i++) gl.disableVertexAttribArray(i);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib); this.quad(); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); }
  quad() { const gl = this.gl; if (!this.qb || this.qg !== this.gen) { this.qg = this.gen; this.qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0, 1.5, -0.5, 0, -0.5, 1.5, 0]), gl.STATIC_DRAW); } gl.bindBuffer(gl.ARRAY_BUFFER, this.qb); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  sky(u) { const gl = this.gl, L = this.L; gl.uniform3fv(u.S0, L.sky0); gl.uniform3fv(u.S1, L.sky1); gl.uniform3fv(u.S2, L.sky2); }
  clear() { const gl = this.gl; gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); }
  start(P, far, build, calm, fog0, fog1) { const gl = this.gl, u = this.pb.u; gl.useProgram(this.pb.p); this.sky(u); gl.uniformMatrix4fv(u.V, false, this.V); gl.uniform3fv(u.E, this.cam.e); gl.uniform1f(u.P, P); gl.uniform4f(u.A, far, build, calm ? 0 : 1, 0); gl.uniform2f(u.G, fog0, fog1); }
  draw(b, from, to, clear) { if (to <= from) return; const gl = this.gl, o = from * F * 4, S = F * 4, D = this.x;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); for (let i = 0; i < 8; i++) { gl.enableVertexAttribArray(i); D.vertexAttribDivisorANGLE(i, i < 2 ? 0 : 1); } gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); for (let i = 0; i < 4; i++) gl.vertexAttribPointer(2 + i, 3, gl.FLOAT, false, S, o + i * 12); gl.vertexAttribPointer(6, 4, gl.UNSIGNED_BYTE, true, S, o + 48); gl.vertexAttribPointer(7, 3, gl.FLOAT, false, S, o + 52);
    if (clear) { gl.enable(gl.BLEND); gl.depthMask(false); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib); D.drawElementsInstancedANGLE(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0, to - from); if (clear) { gl.disable(gl.BLEND); gl.depthMask(true); } }
}
Object.assign(FW, { Engine, Boxes, place, turn, bendAt, LANE, RAD });
})();
