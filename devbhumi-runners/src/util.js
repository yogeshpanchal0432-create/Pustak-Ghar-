'use strict';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function RNG(seed) {
  let s = seed >>> 0;
  const f = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.r = (a, b) => a + (b - a) * f();
  f.i = n => Math.floor(f() * n);
  f.pick = a => a[f.i(a.length)];
  f.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = f.i(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return f;
}

/* The road falls away over the horizon and sways: every lit material shares this bend. */
const BEND = { value: new THREE.Vector2(0, 0.0006) };
const TIME = { value: 0 };
const BEND_GLSL = 'mvPosition.y -= mvPosition.z*mvPosition.z*uBend.y; mvPosition.x += mvPosition.z*mvPosition.z*uBend.x;';
function bendable(mat) {
  mat.onBeforeCompile = s => {
    s.uniforms.uBend = BEND;
    s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader.replace('#include <project_vertex>',
      `#include <project_vertex>\n${BEND_GLSL}\ngl_Position = projectionMatrix * mvPosition;`);
  };
  return mat;
}
const MAT = bendable(new THREE.MeshLambertMaterial({ vertexColors: true }));
const GLOW = bendable(new THREE.MeshBasicMaterial({ vertexColors: true }));

/* Geometry builder: pours many coloured primitives into one mesh, so a whole
   40 m stretch of scenery is a single draw call. */
const _prim = new Map();
function prim(key, make, flat) {
  let g = _prim.get(key);
  if (!g) {
    g = make();
    if (g.index) g = g.toNonIndexed();
    if (flat) g.computeVertexNormals();
    g.computeBoundingBox();
    _prim.set(key, g);
  }
  return g;
}
const _c = new THREE.Color(), _v = new THREE.Vector3(), _n3 = new THREE.Matrix3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
class Builder {
  constructor(rnd) { this.p = []; this.n = []; this.c = []; this.stack = [new THREE.Matrix4()]; this.rnd = rnd || RNG(7); this.ao = 0.28; this.jit = 0; }
  push(x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) {
    const sc = Array.isArray(s) ? s : [s, s, s];
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(...sc));
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m)); return this;
  }
  pop() { this.stack.pop(); return this; }
  add(g, col, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)).premultiply(this.stack[this.stack.length - 1]);
    _n3.getNormalMatrix(_m); _c.set(col);
    const P = g.attributes.position, N = g.attributes.normal, bb = g.boundingBox, h = bb.max.y - bb.min.y || 1;
    const j = 1 + (this.jit ? (this.rnd() - .5) * this.jit : 0);
    for (let i = 0; i < P.count; i++) {
      const k = j * (1 - this.ao * (1 - (P.getY(i) - bb.min.y) / h));
      _v.fromBufferAttribute(P, i).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, i).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z);
      this.c.push(_c.r * k, _c.g * k, _c.b * k);
    }
    return this;
  }
  box(x, y, z, w, h, d, c, rx, ry, rz) { return this.add(prim('box', () => new THREE.BoxGeometry(1, 1, 1)), c, x, y, z, w, h, d, rx, ry, rz); }
  rbox(x, y, z, w, h, d, r, c, rx, ry, rz) { return this.add(prim(`rb${w},${h},${d},${r}`, () => new THREE.RoundedBoxGeometry(w, h, d, 2, r)), c, x, y, z, 1, 1, 1, rx, ry, rz); }
  cyl(x, y, z, rt, rb, h, c, seg = 10, rx, ry, rz) { const q = rb ? rt / rb : 0, R = rb || rt; return this.add(prim(`cy${q.toFixed(2)},${seg},${rb ? 0 : 1}`, () => new THREE.CylinderGeometry(rb ? q : 1, rb ? 1 : 0, 1, seg)), c, x, y, z, R, h, R, rx, ry, rz); }
  cone(x, y, z, r, h, c, seg = 7, rx, ry, rz) { return this.add(prim('co' + seg, () => new THREE.CylinderGeometry(0, 1, 1, seg, 1), true), c, x, y, z, r, h, r, rx, ry, rz); }
  sph(x, y, z, rx, ry, rz, c, seg = 14, ax, ay, az) { return this.add(prim('sp' + seg, () => new THREE.SphereGeometry(1, seg, Math.ceil(seg * .7))), c, x, y, z, rx, ry, rz, ax, ay, az); }
  cap(x, y, z, r, len, c, rx, ry, rz) { return this.add(prim(`cp${(len / r).toFixed(2)}`, () => new THREE.CapsuleGeometry(1, len / r, 4, 10)), c, x, y, z, r, r, r, rx, ry, rz); }
  torus(x, y, z, R, r, c, rx, ry, rz, arc = TAU) { return this.add(prim(`to${(r / R).toFixed(3)},${arc.toFixed(2)}`, () => new THREE.TorusGeometry(1, r / R, 6, 18, arc)), c, x, y, z, R, R, R, rx, ry, rz); }
  rock(x, y, z, sx, sy, sz, c, ry = this.rnd() * 6) { const k = this.rnd.i(3); return this.add(prim('rk' + k, () => {
      const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i); const w = 1 + .2 * Math.sin(_v.x * 5.1 + k * 2) * Math.sin(_v.y * 4.3 + k) + .12 * Math.sin(_v.z * 7 + k); P.setXYZ(i, _v.x * w, _v.y * w, _v.z * w); }
      return g; }, true), c, x, y, z, sx, sy, sz, 0, ry, 0); }
  tri(a, b, d, c, shade = 1) {
    _c.set(c); const M = this.stack[this.stack.length - 1];
    const A = new THREE.Vector3(...a).applyMatrix4(M), B = new THREE.Vector3(...b).applyMatrix4(M), D = new THREE.Vector3(...d).applyMatrix4(M);
    const n = B.clone().sub(A).cross(D.clone().sub(A)).normalize();
    for (const q of [A, B, D]) { this.p.push(q.x, q.y, q.z); this.n.push(n.x, n.y, n.z); this.c.push(_c.r * shade, _c.g * shade, _c.b * shade); }
    return this;
  }
  quad(a, b, d, e, c, shade) { return this.tri(a, b, d, c, shade).tri(a, d, e, c, shade); }
  /* flat rectangle on the ground */
  slab(x0, x1, z0, z1, y, c, shade) { return this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], c, shade); }
  build() {
    if (!this.p.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
}
function mesh(geo, mat = MAT, shadow = true) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = shadow; return m; }

/* Saved progress */
const SAVE_KEY = 'devbhumiRunners_v1';
const SAVE = { coins: 0, mani: 2, whistle: 3, best: 0, bestDist: 0, runs: 0, hero: 'veeru', owned: ['veeru'], up: { magnet: 0, double: 0, boots: 0, glide: 0, mast: 0 }, mission: { set: 0, prog: [0, 0, 0] }, music: true, sfx: true, gift: '' };
try { const j = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (j) { const up = { ...SAVE.up, ...j.up }; Object.assign(SAVE, j); SAVE.up = up; } } catch (e) { /* storage blocked: play without saving */ }
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) { /* ignore */ } }
const buzz = ms => { try { if (SAVE.sfx && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* ignore */ } };
