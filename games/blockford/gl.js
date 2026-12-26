'use strict';
/* Blockford, part 3: the picture. Draws thousands of blocks with WebGL: land, houses, water, light and shadows. */

const UP = .4;                                    // how high one step of land is (in tiles)
// ---- a pile of blocks: every point is 20 bytes (place, ground, color, style, direction, window grid) ----
class Mesh {
  constructor(n = 2048) { this.grow(n); this.n = 0; this.fx = []; this.set(0, 0, 0, 0, 1, 0); }
  grow(n) { const b = new ArrayBuffer(n * 20), old = this.u8; this.cap = n; this.i16 = new Int16Array(b); this.u8 = new Uint8Array(b); this.i8 = new Int8Array(b); if (old) this.u8.set(old); }
  clear() { this.n = 0; this.fx = []; }
  set(x, y, z, rot, size, seed) { this.ox = x; this.oy = y; this.oz = z; this.rot = rot; this.s = size; this.seed = seed & 127; }
  v(x, y, z, nx, ny, nz, c, style, u, w) {
    if (this.n >= this.cap) this.grow(this.cap * 2); const r = this.rot, s = this.s, X = r === 0 ? x : r === 1 ? s - z : r === 2 ? s - x : z, Z = r === 0 ? z : r === 1 ? x : r === 2 ? s - z : s - x, o = this.n++, a = o * 10, b = o * 20;
    this.i16[a] = Math.round((this.ox + X) * 128); this.i16[a + 1] = Math.round((this.oy + y) * 128); this.i16[a + 2] = Math.round((this.oz + Z) * 128); this.i16[a + 3] = Math.round(this.oy * 128);
    this.u8[b + 8] = c >> 16; this.u8[b + 9] = c >> 8 & 255; this.u8[b + 10] = c & 255; this.u8[b + 11] = style;
    this.i8[b + 12] = Math.round((r === 0 ? nx : r === 1 ? -nz : r === 2 ? -nx : nz) * 127); this.i8[b + 13] = Math.round(ny * 127); this.i8[b + 14] = Math.round((r === 0 ? nz : r === 1 ? nx : r === 2 ? -nz : -nx) * 127); this.i8[b + 15] = this.seed;
    this.i16[a + 8] = Math.round(u * 256); this.i16[a + 9] = Math.round(w * 256);
  }
  // four corners, counterclockwise seen from outside
  quad(a, b, c, d, col, style = 0, U = 1, V = 1) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; let l = Math.hypot(nx, ny, nz); if (l < 1e-7) { const wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2]; nx = uy * wz - uz * wy; ny = uz * wx - ux * wz; nz = ux * wy - uy * wx; l = Math.hypot(nx, ny, nz) || 1; } nx /= l; ny /= l; nz /= l; this.v(...a, nx, ny, nz, col, style, 0, 0); this.v(...b, nx, ny, nz, col, style, U, 0); this.v(...c, nx, ny, nz, col, style, U, V); this.v(...d, nx, ny, nz, col, style, 0, V); }
  // a block; `style` paints the walls (windows and so on), `cols` and `rows` say how many windows
  box(x, y, z, w, h, d, col, style = 0, rows = 0, cols = 0, top = col, topStyle = style ? 20 : 0) {
    const X = x + w, Y = y + h, Z = z + d, cw = cols || Math.max(1, Math.round(w / .17)), cd = cols ? Math.max(1, Math.round(cols * d / w)) : Math.max(1, Math.round(d / .17)), r = rows || Math.max(1, Math.round(h / .2));
    this.quad([x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z], col, style, cw, r); this.quad([X, y, z], [x, y, z], [x, Y, z], [X, Y, z], col, style, cw, r); this.quad([X, y, Z], [X, y, z], [X, Y, z], [X, Y, Z], col, style, cd, r); this.quad([x, y, z], [x, y, Z], [x, Y, Z], [x, Y, z], col, style, cd, r); this.quad([x, Y, Z], [X, Y, Z], [X, Y, z], [x, Y, z], top, topStyle);
  }
  // a roof with two sides; `along` is the direction of its ridge
  roof(x, y, z, w, h, d, col, along = 'x', wall = col) {
    const X = x + w, Y = y + h, Z = z + d, mx = x + w / 2, mz = z + d / 2;
    if (along === 'x') { this.quad([x, y, Z], [X, y, Z], [X, Y, mz], [x, Y, mz], col, 6, w * 8, 4); this.quad([X, y, z], [x, y, z], [x, Y, mz], [X, Y, mz], col, 6, w * 8, 4); this.quad([X, y, Z], [X, y, z], [X, Y, mz], [X, Y, mz], wall); this.quad([x, y, z], [x, y, Z], [x, Y, mz], [x, Y, mz], wall); }
    else { this.quad([X, y, Z], [X, y, z], [mx, Y, z], [mx, Y, Z], col, 6, d * 8, 4); this.quad([x, y, z], [x, y, Z], [mx, Y, Z], [mx, Y, z], col, 6, d * 8, 4); this.quad([x, y, Z], [X, y, Z], [mx, Y, Z], [mx, Y, Z], wall); this.quad([X, y, z], [x, y, z], [mx, Y, z], [mx, Y, z], wall); }
  }
  // a block that gets narrower to the top (t = 0: pyramid)
  taper(x, y, z, w, h, d, t, col, style = 0) { const a = w * (1 - t) / 2, b = d * (1 - t) / 2, X = x + w, Y = y + h, Z = z + d; this.quad([x, y, Z], [X, y, Z], [X - a, Y, Z - b], [x + a, Y, Z - b], col, style, 3, 2); this.quad([X, y, z], [x, y, z], [x + a, Y, z + b], [X - a, Y, z + b], col, style, 3, 2); this.quad([X, y, Z], [X, y, z], [X - a, Y, z + b], [X - a, Y, Z - b], col, style, 3, 2); this.quad([x, y, z], [x, y, Z], [x + a, Y, Z - b], [x + a, Y, z + b], col, style, 3, 2); if (t) this.quad([x + a, Y, Z - b], [X - a, Y, Z - b], [X - a, Y, z + b], [x + a, Y, z + b], col, style); }
  // round things: tanks, chimneys, domes
  cyl(cx, y, cz, r, h, col, t = 1, style = 0, n = 10, top = col) { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), R = r * t; this.quad([cx + cb * r, y, cz + sb * r], [cx + ca * r, y, cz + sa * r], [cx + ca * R, y + h, cz + sa * R], [cx + cb * R, y + h, cz + sb * R], col, style, 1, Math.max(1, Math.round(h / .2))); if (t) this.quad([cx, y + h, cz], [cx + cb * R, y + h, cz + sb * R], [cx + ca * R, y + h, cz + sa * R], [cx, y + h, cz], top); } }
  spot(kind, x, y, z, more) { const r = this.rot, s = this.s; this.fx.push(Object.assign({ kind, x: this.ox + (r === 0 ? x : r === 1 ? s - z : r === 2 ? s - x : z), y: this.oy + y, z: this.oz + (r === 0 ? z : r === 1 ? x : r === 2 ? s - z : s - x), rot: r }, more)); }
}

const FRAG = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
in vec3 vP; in vec3 vN; in vec3 vC; in vec2 vU; in float vH; flat in int vS; flat in float vSeed;
uniform sampler2D uTiles, uLand; uniform sampler2DShadow uShade; uniform vec3 uSun, uSunC, uSky, uGnd, uGrass, uLeafA, uLeafB; uniform vec4 uBox, uGhost; uniform float uNight, uTime, uSnow, uView, uN, uFlash, uGrid;
out vec4 O;
float hash(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float shade(vec3 n){
  float ndl = dot(n, uSun); if (ndl < .02) return 0.; vec3 q = vP + n * .035; vec2 u = (q.xz - uSun.xz / uSun.y * q.y - uBox.xy) / uBox.zw; if (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) return 1.;
  float z = 1. - (q.y + 2.) / 16. - .0025, e = 1. / float(textureSize(uShade, 0).x); return .25 * (texture(uShade, vec3(u + vec2(e, .4 * e), z)) + texture(uShade, vec3(u + vec2(-.4 * e, e), z)) + texture(uShade, vec3(u + vec2(-e, -.4 * e), z)) + texture(uShade, vec3(u + vec2(.4 * e, -e), z))); }
float band(float x, float a, float b, float w){ return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x); }
void main(){
  vec3 n = normalize(vN), c = vC; float glow = 0.; vec3 lamp = vec3(1., .82, .5); int s = vS; bool ground = false;
  vec2 fw = fwidth(vU), f = fract(vU), id = floor(vU);
  if (s >= 1 && s <= 5) {                                       // walls with windows: 1 small, 2 bands, 3 tall, 4 shop window, 5 all glass
    vec4 r = s == 1 ? vec4(.24, .76, .28, .76) : s == 2 ? vec4(-.2, 1.2, .3, .78) : s == 3 ? vec4(.28, .72, .12, .88) : s == 4 ? vec4(.07, .93, .08, .84) : vec4(.05, .95, .06, .94);
    float w = band(f.x, r.x, r.y, fw.x * .7) * band(f.y, r.z, r.w, fw.y * .7), far = clamp(max(fw.x, fw.y) * 1.6 - .35, 0., 1.); w = mix(w, (min(r.y, 1.) - max(r.x, 0.)) * (r.w - r.z), far) * step(abs(n.y), .5);
    float h = hash(id + vSeed * 1.7 + n.xz * 9.), on = step(h, s == 4 ? .9 : s == 5 ? .45 : .62) * step(.12, fract(h * 7. + uTime * .004)); on = mix(on, .5, far);
    vec3 glass = mix(vec3(.36, .58, .76), vec3(.62, .84, .95), clamp(h * .5 + f.y * .6, 0., 1.)); if (s == 5) glass = mix(vC, glass, .45); c = mix(c, glass, w); glow = w * on * uNight; lamp = mix(vec3(1., .78, .42), vec3(1., .93, .72), fract(h * 13.));
  } else if (s == 6) { c *= 1. - .13 * band(f.y, .0, .2, fw.y) * (1. - clamp(fw.y * 2., 0., 1.)); }
  else if (s == 7) { c *= uGrass; ground = true; float g = hash(floor(vP.xz * 5.)); c *= .97 + .05 * g; }
  else if (s == 8) c *= mix(uLeafA, uLeafB, fract(vSeed * .137));
  else if (s == 9) {                                            // water: lighter and foamy at the beach
    float l = texture(uLand, vP.xz / uN).r, t = uTime; vec2 p = vP.xz; float wave = sin(p.x * 2.3 + t * .9 + sin(p.y * 1.7)) + sin(p.y * 3.1 - t * .7 + sin(p.x * 1.3)); c = mix(vec3(.13, .47, .74), vec3(.33, .76, .85), smoothstep(.0, .5, l)); c += .025 * wave; float foam = smoothstep(.40, .46, l + .03 * sin(t * 1.3 + p.x * 4. + p.y * 3.)); c = mix(c, vec3(.93, .98, 1.), foam * .75);
    vec2 k = floor(p * 5.); float tw = hash(k); c += step(.975, tw) * max(0., sin(t * 1.5 + tw * 90.)) * .3 * (1. - uNight * .7); n = vec3(0., 1., 0.); ground = true; }
  else if (s == 10 || s == 18) {                                // roads and rails: bits of the seed say which sides are linked (1 east, 2 south, 4 west, 8 north, 16 wide, 32 bridge)
    int m = int(vSeed + .5); vec2 p = vU - .5; float hw = (m & 16) != 0 ? .40 : .27, a = 1.; ground = true;
    float e = p.x > 0. && (m & 1) != 0 ? 1. : 0., w = p.x < 0. && (m & 4) != 0 ? 1. : 0., so = p.y > 0. && (m & 2) != 0 ? 1. : 0., no = p.y < 0. && (m & 8) != 0 ? 1. : 0.; float ax = e + w, ay = so + no; int cnt = (m & 1) + (m >> 1 & 1) + (m >> 2 & 1) + (m >> 3 & 1);
    float inX = ax > 0. ? abs(p.y) : max(abs(p.y), abs(p.x)), inY = ay > 0. ? abs(p.x) : max(abs(p.y), abs(p.x)), q = min(inX, inY), aa = fw.x * .8; 
    if (s == 10) {
      float road = 1. - smoothstep(hw - aa, hw + aa, q); vec3 walk = (m & 32) != 0 ? vec3(.80, .80, .84) : vec3(.84, .82, .79); c = mix(walk * (1. - .12 * band(q, hw, hw + .035, aa)), vec3(.33, .36, .43), road); float line = 0.;
      bool cross_ = cnt > 2; float al = inX < inY ? p.x : p.y, ac = inX < inY ? p.y : p.x; if (abs(inX - inY) < .001) { al = 1.; ac = 1.; }
      if (!cross_) line = band(abs(ac), -.1, .014, aa) * step(.5, fract(al * 4.)); else if (abs(al) > hw + .015 && abs(al) < hw + .095) line = step(.5, fract(ac * 11.)) * step(abs(ac), hw - .02);
      if ((m & 16) != 0 && !cross_) line = max(band(abs(ac), .012, .034, aa), band(abs(ac), .19, .21, aa) * step(.5, fract(al * 5.))); if (cnt == 2 && ax > 0. && ay > 0.) line = 0.; c = mix(c, vec3(.95, .93, .86), line * road * (1. - clamp(fw.x * 5. - .2, 0., 1.)));
      vec2 lp = abs(p) - .39; glow = uNight * .62 * exp(-dot(lp, lp) * 9.) ; if (mod(floor(vP.x) + floor(vP.z), 2.) > .5) glow *= .35; }
    else { c = mix(vC, vec3(.56, .52, .5), 1. - smoothstep(.24, .27, q)); float al = inX < inY ? p.x : p.y; c = mix(c, vec3(.42, .31, .24), step(q, .2) * step(.45, fract(al * 7.))); c = mix(c, vec3(.75, .78, .82), band(q, .10, .135, aa)); }
  }
  else if (s == 11) { glow = uNight; lamp = vC; } else if (s == 12) { glow = .35 + .5 * uNight; lamp = vC; }
  else if (s == 13) { vec2 g = fract(vU * vec2(4., 3.)); c = mix(vec3(.12, .22, .5), vec3(.55, .7, .9), max(1. - band(g.x, .06, .94, .04), 1. - band(g.y, .08, .92, .04)) * .6); }
  else if (s == 15) c = mix(vC, vec3(1.), step(.5, fract(vU.x * .5)));
  else if (s == 19) { vec2 p = abs(vU - .5); float q = max(p.x, p.y); c = mix(mix(c, vec3(.55, .74, .42) * uGrass, .45), vC, band(q, .40, .46, fw.x)); ground = true; }
  else if (s == 20) { vec2 p = abs(vU - .5); float q = max(p.x, p.y); c = mix(c * .92, min(vec3(1.), c * 1.12), smoothstep(.42, .43, q)); }
  else if (s == 21) { ground = true; float r = step(.5, fract(vU.x * 6.)); c = mix(c, c * .78, r); if (uSnow < .3) c = mix(c, vC * vec3(.8, .62, .45), r * .3); }
  if (uSnow > .01) { float sn = smoothstep(.45, .8, n.y) * uSnow * (s == 10 ? .3 : s == 9 || s == 12 ? 0. : .88); c = mix(c, vec3(.94, .96, 1.), sn * (.82 + .18 * hash(floor(vP.xz * 9.)))); }
  if (vH > .01 && !ground) c *= mix(.74, 1., smoothstep(0., .3, vH + max(0., n.y)));
  if (uView > .01) { float g = dot(c, vec3(.3, .55, .15)); c = mix(c, vec3(g * .55 + .38), uView * .9); glow *= 1. - uView; }
  vec4 o = texture(uTiles, vP.xz / uN); vec2 g = abs(fract(vP.xz) - .5); float edge = max(g.x, g.y);
  if (o.a > .01) { if (n.y > .5 && (ground || vH < .06)) c = mix(c, o.rgb, o.a * (o.a > .9 ? .62 + .38 * smoothstep(.43, .45, edge) : 1.)); else c = mix(c, o.rgb, min(o.a, .85) * .75); }
  if (uGrid > 0. && ground && n.y > .5 && s != 10) c *= 1. - uGrid * .13 * smoothstep(.485, .5, edge);
  float sh = shade(n); vec3 light = mix(uGnd, uSky, n.y * .5 + .5) * (1. + .07 * n.x) + uSunC * max(0., dot(n, uSun)) * sh + uFlash; c = c * light; c = mix(c, lamp, clamp(glow, 0., .92));
  if (uGhost.a > 0.) { c = mix(c, uGhost.rgb, .45); O = vec4(c, uGhost.a); return; } O = vec4(c, 1.);
}`;
const OUTS = `out vec3 vP; out vec3 vN; out vec3 vC; out vec2 vU; out float vH; flat out int vS; flat out float vSeed;`;
const VERT = `#version 300 es
precision highp float; layout(location=0) in vec4 aP; layout(location=1) in vec4 aC; layout(location=2) in vec4 aN; layout(location=3) in vec2 aU; uniform mat4 uVP; uniform vec4 uPop; ${OUTS}
void main(){ vec3 p = aP.xyz / 128.; float b = aP.w / 128.; if (uPop.w != 1.) { float k = uPop.w; p.y = b + (p.y - b) * k; p.xz = uPop.xz + (p.xz - uPop.xz) * (1.25 - .25 * k); } vP = p; vH = max(0., p.y - b); vN = aN.xyz; vSeed = floor(aN.w * 127. + .5); vC = aC.rgb; vS = int(aC.a * 255. + .5); vU = aU / 256.; gl_Position = uVP * vec4(p, 1.); }`;
const VERT_SHADE = `#version 300 es
precision highp float; layout(location=0) in vec4 aP; uniform vec3 uSun; uniform vec4 uBox; void main(){ vec3 p = aP.xyz / 128.; vec2 u = (p.xz - uSun.xz / uSun.y * p.y - uBox.xy) / uBox.zw; gl_Position = vec4(u * 2. - 1., (1. - (p.y + 2.) / 16.) * 2. - 1., 1.); }`;
// moving blocks (cars, trains, people…): one little cube, drawn many times
const VERT_DYN = `#version 300 es
precision highp float; layout(location=0) in vec3 aQ; layout(location=1) in vec3 aNq; layout(location=4) in vec3 iP; layout(location=5) in vec3 iS; layout(location=6) in vec2 iR; layout(location=7) in vec4 iC; uniform mat4 uVP; ${OUTS}
vec3 turn(vec3 v){ float c = cos(iR.y), s = sin(iR.y); v = vec3(v.x * c - v.y * s, v.x * s + v.y * c, v.z); c = cos(iR.x); s = sin(iR.x); return vec3(v.x * c - v.z * s, v.y, v.x * s + v.z * c); }
void main(){ vec3 p = iP + turn(aQ * iS); vP = p; vN = turn(aNq); vC = iC.rgb; vS = int(iC.a * 255. + .5); vSeed = 0.; vU = vec2(0.); vH = 1.; gl_Position = uVP * vec4(p, 1.); }`;
// little pictures that always look at you: smoke, lights, signs
const VERT_BILL = `#version 300 es
precision highp float; layout(location=0) in vec2 aQ; layout(location=4) in vec4 iP; layout(location=5) in vec4 iC; layout(location=6) in float iK; uniform mat4 uVP; uniform vec3 uRight, uUp; out vec2 vU; out vec4 vC; void main(){ vec3 p = iP.xyz + (uRight * aQ.x + uUp * aQ.y) * iP.w; vU = (vec2(mod(iK, 8.), floor(iK / 8.)) + vec2(aQ.x + .5, .5 - aQ.y)) / 8.; vC = iC; gl_Position = uVP * vec4(p, 1.); }`;
const FRAG_BILL = `#version 300 es
precision mediump float; in vec2 vU; in vec4 vC; uniform sampler2D uT; out vec4 O; void main(){ vec4 t = texture(uT, vU); O = vec4(t.rgb * vC.rgb, t.a) * vC.a; }`;
