import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { KITE_COLORS } from './data.js';

export const C = 4;        // cell size (m)
export const N = 61;       // cells per side
export const SIZE = C * N; // 244 m
const B = (N - 1) / 5, O = 3; // blocks per side, offset of the central landmark layout
export const FLOOR = 3;

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// ---------- textures ----------
function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
let FACADE = null, FACADE_GLOW = null, GROUND = null;
export function textures() {
  if (FACADE) return { FACADE, FACADE_GLOW, GROUND };
  // one tile = 4 m wide, 3 m tall (one floor)
  FACADE = canvasTex(128, 96, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    // plaster speckle
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    // floor ledge (bottom of tile in texture space = top of canvas is v=1)
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(14, h - 8, w - 14, 6);
    // window frame
    g.fillStyle = '#6b4423'; g.fillRect(40, 22, 48, 50);
    g.fillStyle = '#2b2d42'; g.fillRect(45, 27, 38, 40);
    g.fillStyle = '#6b4423'; g.fillRect(62, 27, 4, 40); g.fillRect(45, 45, 38, 3);
    // arch on top (pol style)
    g.fillStyle = 'rgba(107,68,35,0.9)'; g.beginPath(); g.arc(64, 24, 24, Math.PI, 0); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(64, 24, 19, Math.PI, 0); g.fill();
    // shutters
    g.fillStyle = 'rgba(30,110,110,0.85)'; g.fillRect(30, 26, 9, 44); g.fillRect(89, 26, 9, 44);
    // left plain column keeps roof uv clean
  });
  FACADE_GLOW = canvasTex(128, 96, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffb347'; g.fillRect(45, 27, 38, 40);
    g.fillStyle = '#000'; g.fillRect(62, 27, 4, 40); g.fillRect(45, 45, 38, 3);
  });
  GROUND = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#b9a98f'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const v = 160 + Math.random() * 40 | 0;
      g.fillStyle = `rgb(${v},${v - 12},${v - 30})`; g.fillRect(x * 16 + 1, y * 16 + 1, 14, 14);
    }
  });
  GROUND.repeat.set(SIZE / 4, SIZE / 4);
  return { FACADE, FACADE_GLOW, GROUND };
}

// ---------- geometry helpers ----------
const ROOFUV = [0.04, 0.5];
function box(list, w, h, d, x, y, z, color, top = null, wall = true) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y + h / 2, z);
  const uv = g.attributes.uv, n = uv.count;
  const col = new Float32Array(n * 3);
  const c1 = new THREE.Color(color), c2 = new THREE.Color(top ?? color);
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k; let u = uv.getX(i), v = uv.getY(i);
    if (!wall || f === 2 || f === 3) { u = ROOFUV[0]; v = ROOFUV[1]; }
    else { const fw = f < 2 ? d : w; u *= fw / 4; v *= h / FLOOR; }
    uv.setXY(i, u, v);
    const cc = f === 2 ? c2 : c1; col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  list.push(g);
}
function cyl(list, r, h, x, y, z, color, seg = 10, r2 = null) {
  const g = new THREE.CylinderGeometry(r2 ?? r, r, h, seg);
  g.translate(x, y + h / 2, z);
  paint(g, color); list.push(g);
}
function paint(g, color) {
  if (g.index) { /* keep indexed */ }
  const n = g.attributes.position.count, c = new THREE.Color(color), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const uv = g.attributes.uv; if (uv) for (let i = 0; i < uv.count; i++) uv.setXY(i, ROOFUV[0], ROOFUV[1]);
  return g;
}
function sphere(list, r, x, y, z, color, seg = 8) {
  const g = new THREE.SphereGeometry(r, seg, Math.max(4, seg / 2 | 0)); g.translate(x, y, z); paint(g, color); list.push(g);
}
function cone(list, r, h, x, y, z, color, seg = 8) {
  const g = new THREE.ConeGeometry(r, h, seg); g.translate(x, y + h / 2, z); paint(g, color); list.push(g);
}
function nonIndexed(list) { return list.map(g => g.index ? g.toNonIndexed() : g); }

// ---------- area generation ----------
// cell types: 0 lane/open ground, 1 house, 2 water, 3 garden(open, grass), 4 solid landmark
export function buildArea(city, area) {
  const R = rng(area.seed * 7919);
  const type = new Uint8Array(N * N), height = new Float32Array(N * N), para = new Uint8Array(N * N);
  const idx = (i, j) => j * N + i;
  const isLane = (i, j) => i % 5 === 0 || j % 5 === 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    if (isLane(i, j)) continue;
    type[idx(i, j)] = 1;
  }
  const block = (bi, bj, t) => { for (let j = bj * 5 + 1; j < bj * 5 + 5; j++) for (let i = bi * 5 + 1; i < bi * 5 + 5; i++) type[idx(i, j)] = t; };
  const blockRange = (bi0, bj0, bi1, bj1, t) => {
    for (let j = bj0 * 5 + 1; j < bj1 * 5 + 5; j++) for (let i = bi0 * 5 + 1; i < bi1 * 5 + 5; i++) type[idx(i, j)] = t;
  };
  const feat = { plaza: null, water: [], trees: [], landmark: area.kind };
  // every area has one plaza (chowk) for garba, stalls and the bird centre
  let plaza = [1 + O, 3 + O];
  const bl = (bi, bj, t) => block(bi + O, bj + O, t), blr = (a, b, c, d, t) => blockRange(a + O, b + O, c + O, d + O, t);
  if (area.kind === 'chowk') { blr(2, 2, 3, 3, 0); plaza = [2 + O, 2 + O]; feat.bigPlaza = true; }
  else if (area.kind === 'lake') { blr(2, 2, 3, 3, 2); bl(1, 4, 0); plaza = [1 + O, 4 + O]; }
  else if (area.kind === 'river') { blockRange(0, B - 1, B - 1, B - 1, 2); bl(2, 3, 0); plaza = [2 + O, 3 + O]; }
  else if (area.kind === 'garden') { blr(2, 2, 3, 3, 3); bl(1, 4, 0); plaza = [1 + O, 4 + O]; }
  else if (area.kind === 'gate') { bl(2, 2, 0); bl(3, 2, 0); plaza = [2 + O, 2 + O]; feat.bigPlaza = true; }
  else if (area.kind === 'palace') { blr(3, 0, 5, 1, 3); bl(1, 3, 0); plaza = [1 + O, 3 + O]; }
  else { bl(2, 3, 0); plaza = [2 + O, 3 + O]; }
  // extra open chowks and small gardens spread over the big map
  { const Rx = rng(area.seed * 31); for (let q = 0; q < 5; q++) { const bi = (Rx() * B) | 0, bj = (Rx() * B) | 0; if (Math.abs(bi - O - 2.5) < 3 && Math.abs(bj - O - 2.5) < 3) continue; block(bi, bj, Rx() < 0.5 ? 0 : 3); } }
  if (area.kind === 'chowk' || area.kind === 'gate') feat.plaza = [(plaza[0] * 5 + 1) * C, (plaza[1] * 5 + 1) * C, 9 * C, 9 * C];
  else feat.plaza = [(plaza[0] * 5 + 1) * C, (plaza[1] * 5 + 1) * C, 4 * C, 4 * C];
  if (area.kind === 'gate') feat.plaza = [((2 + O) * 5 + 1) * C, ((2 + O) * 5 + 1) * C, 9 * C, 4 * C];
  // heights
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = idx(i, j); if (type[k] !== 1) continue;
    let fl = R() < 0.55 ? 2 : 3; if (R() < 0.1) fl = 4;
    height[k] = fl * FLOOR;
  }
  // home: a house next to the plaza
  const hb = [plaza[0] + 1 > 5 ? plaza[0] - 1 : plaza[0] + 1, plaza[1]];
  let home = [hb[0] * 5 + 2, hb[1] * 5 + 2];
  if (type[idx(home[0], home[1])] !== 1) { home = [21 + 2, 21 + 1]; }
  type[idx(home[0], home[1])] = 1;
  height[idx(home[0], home[1])] = 3 * FLOOR;
  for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
    const ii = home[0] + di, jj = home[1] + dj; if (ii < 0 || jj < 0 || ii >= N || jj >= N || (di === 0 && dj === 0)) continue;
    const k2 = idx(ii, jj); if (type[k2] === 1) height[k2] = (Math.abs(di) + Math.abs(dj) <= 1 ? 3 : 2) * FLOOR;
  }
  // neighbours of home: similar heights so friends can hop
  // dada roof: far corner block, tall
  let dada = [N - 9, 7];
  if (type[idx(dada[0], dada[1])] !== 1) dada = [3, 3];
  type[idx(dada[0], dada[1])] = 1; height[idx(dada[0], dada[1])] = 4 * FLOOR;

  const H = (i, j) => (i < 0 || j < 0 || i >= N || j >= N) ? 0 : (type[idx(i, j)] === 1 ? height[idx(i, j)] : 0);
  // parapets: bit 1=+x, 2=-x, 4=+z, 8=-z when neighbour lower by > 1m
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = idx(i, j); if (type[k] !== 1) continue; const h = height[k];
    let b = 0;
    if (H(i + 1, j) < h - 1) b |= 1; if (H(i - 1, j) < h - 1) b |= 2;
    if (H(i, j + 1) < h - 1) b |= 4; if (H(i, j - 1) < h - 1) b |= 8;
    para[k] = b;
  }
  // planks across lanes between equal-ish roofs
  const planks = [];
  for (let tries = 0; tries < 1600 && planks.length < 60; tries++) {
    const i = 1 + (R() * (N - 2) | 0), j = 1 + (R() * (N - 2) | 0);
    if (type[idx(i, j)] !== 0) continue;
    if (i % 5 === 0 && j % 5 !== 0 && type[idx(i - 1, j)] === 1 && type[idx(i + 1, j)] === 1) {
      const a = H(i - 1, j), b = H(i + 1, j); if (Math.abs(a - b) > 0.1) continue;
      planks.push({ x0: i * C - 0.3, x1: (i + 1) * C + 0.3, z0: j * C + 1.4, z1: j * C + 2.6, h: a, dir: 'x' });
      para[idx(i - 1, j)] &= ~1; para[idx(i + 1, j)] &= ~2;
    } else if (j % 5 === 0 && i % 5 !== 0 && type[idx(i, j - 1)] === 1 && type[idx(i, j + 1)] === 1) {
      const a = H(i, j - 1), b = H(i, j + 1); if (Math.abs(a - b) > 0.1) continue;
      planks.push({ x0: i * C + 1.4, x1: i * C + 2.6, z0: j * C - 0.3, z1: (j + 1) * C + 0.3, h: a, dir: 'z' });
      para[idx(i, j - 1)] &= ~4; para[idx(i, j + 1)] &= ~8;
    }
  }

  // ---- meshes ----
  const { FACADE, FACADE_GLOW, GROUND } = textures();
  const walls = [], flat = [];
  const roofCols = city.roof;
  const roofs = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = idx(i, j); if (type[k] !== 1) continue;
    const h = height[k], x = i * C + C / 2, z = j * C + C / 2;
    const wc = city.walls[(R() * city.walls.length) | 0];
    const rc = roofCols[(R() * roofCols.length) | 0];
    box(walls, C, h, C, x, 0, z, wc, rc);
    roofs.push({ i, j, x, z, h });
    // parapet walls
    const p = para[k], pc = new THREE.Color(wc).multiplyScalar(0.92).getHex();
    if (p & 1) box(flat, 0.18, 0.6, C, i * C + C - 0.09, h, z, pc, null, false);
    if (p & 2) box(flat, 0.18, 0.6, C, i * C + 0.09, h, z, pc, null, false);
    if (p & 4) box(flat, C, 0.6, 0.18, x, h, j * C + C - 0.09, pc, null, false);
    if (p & 8) box(flat, C, 0.6, 0.18, x, h, j * C + 0.09, pc, null, false);
    // balcony (jharukho) facing a lane
    if (h >= 6 && R() < 0.35) {
      const by = FLOOR + 0.2;
      if (H(i, j + 1) === 0 && j + 1 < N) { box(flat, 2.4, 0.2, 0.9, x, by, j * C + C + 0.45, 0x7f5539, null, false); box(flat, 2.4, 0.7, 0.08, x, by + 0.2, j * C + C + 0.86, 0x9c6644, null, false); }
      else if (H(i + 1, j) === 0 && i + 1 < N) { box(flat, 0.9, 0.2, 2.4, i * C + C + 0.45, by, z, 0x7f5539, null, false); box(flat, 0.08, 0.7, 2.4, i * C + C + 0.86, by + 0.2, z, 0x9c6644, null, false); }
    }
    // roof props: black water tank, stair room
    const isHome = i === home[0] && j === home[1];
    const r = R();
    if (!isHome && r < 0.28) cyl(flat, 0.55, 1.1, x + 1.1, h, z + 1.1, 0x222222, 10);
    else if (!isHome && r < 0.38) box(flat, 1.4, 2.2, 1.4, x - 1.1, h, z - 1.1, wc, rc);
    else if (!isHome && r < 0.46) { // clothes line
      cyl(flat, 0.04, 1.6, x - 1.6, h, z, 0x555555, 4); cyl(flat, 0.04, 1.6, x + 1.6, h, z, 0x555555, 4);
      box(flat, 3.2, 0.03, 0.03, x, h + 1.55, z, 0x333333, null, false);
      for (let q = 0; q < 3; q++) box(flat, 0.5, 0.6, 0.02, x - 1 + q * 0.9, h + 0.95, z, KITE_COLORS[(R() * 8) | 0][1], null, false);
    }
  }
  for (const p of planks) box(flat, p.x1 - p.x0, 0.14, p.z1 - p.z0, (p.x0 + p.x1) / 2, p.h - 0.14, (p.z0 + p.z1) / 2, 0x8d6e4b, null, false);

  // landmarks
  const lm = [];
  const px = feat.plaza[0], pz = feat.plaza[1], pw = feat.plaza[2], pd = feat.plaza[3];
  const pcx = px + pw / 2, pcz = pz + pd / 2;
  feat.garba = [pcx, pcz];
  if (area.kind === 'pol' || area.kind === 'chowk') {
    // chabutro: bird-feeder tower
    const cx = px + 2, cz = pz + 2;
    cyl(lm, 0.35, 3.2, cx, 0, cz, 0xe9e2d0, 8); box(lm, 2.2, 0.25, 2.2, cx, 3.2, cz, 0xd9b48f, null, false);
    cone(lm, 1.4, 1.2, cx, 3.45, cz, 0xc1666b, 8);
    feat.chabutro = [cx, cz];
  }
  if (area.kind === 'pol') {
    // pol gate at lane entrance
    const gx = 0 * C + C / 2, gz = 30 * C + C / 2;
    box(lm, C * 1.2, 7, 1.0, gx, 0, gz - 2.2, 0x9c6644, 0x7f5539, false); box(lm, C * 1.2, 7, 1.0, gx, 0, gz + 2.2, 0x9c6644, 0x7f5539, false);
    box(lm, C * 1.2, 2, 5.4, gx, 7, gz, 0xb08968, 0x7f5539, false);
  }
  if (area.kind === 'gate') {
    // Mandvi: a four-arched gate pavilion in the plaza
    const cx = pcx, cz = pcz; const s = 10;
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(lm, 2.6, 9, 2.6, cx + dx * s / 2, 0, cz + dz * s / 2, 0xe9d8a6, 0xd4a373, false);
    box(lm, s + 2.6, 2.5, s + 2.6, cx, 9, cz, 0xddb892, 0xc9a27e, false);
    box(lm, s - 1, 2.4, s - 1, cx, 11.5, cz, 0xe9d8a6, 0xc9a27e, false);
    sphere(lm, 2.6, cx, 14.6, cz, 0xf2e8cf, 10);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) sphere(lm, 1.0, cx + dx * s / 2, 12.2, cz + dz * s / 2, 0xf2e8cf, 8);
    feat.garba = [pcx + 12, pcz];
    feat.solid = [[cx - s / 2 - 1.3, cz - s / 2 - 1.3, 2.6], [cx + s / 2 - 1.3, cz - s / 2 - 1.3, 2.6], [cx - s / 2 - 1.3, cz + s / 2 - 1.3, 2.6], [cx + s / 2 - 1.3, cz + s / 2 - 1.3, 2.6]];
  }
  if (area.kind === 'palace') {
    // Laxmi Vilas: long palace with domes and a clock tower on a lawn
    const x0 = ((3 + O) * 5 + 1) * C, z0 = (1 + O * 5) * C, w = 14 * C - 6, d = 9 * C;
    const cx = x0 + w / 2, cz = z0 + d / 2 + 6;
    box(lm, w - 6, 9, 14, cx, 0, cz, 0xe8c39e, 0xc97c5d, false);
    box(lm, w - 10, 4, 12, cx, 9, cz, 0xf0d2b0, 0xc97c5d, false);
    for (let q = -2; q <= 2; q++) { sphere(lm, 2.2, cx + q * 10, 13.5, cz, 0xf4e1c1, 10); cone(lm, 0.4, 2, cx + q * 10, 15.2, cz, 0xc97c5d, 6); }
    box(lm, 6, 22, 6, cx - w / 2 + 6, 0, cz, 0xe8c39e, 0xc97c5d, false); sphere(lm, 3, cx - w / 2 + 6, 22.5, cz, 0xf4e1c1, 10);
    feat.solid = [[cx - (w - 6) / 2, cz - 7, w - 6, 14]];
    feat.palace = [cx, cz];
  }
  if (area.kind === 'lake') {
    feat.water.push({ cx: (15.5 + O * 5) * C, cz: (15.5 + O * 5) * C, r: 4.9 * C, round: true });
  }
  if (area.kind === 'river') feat.water.push({ x0: 0, z0: ((B - 1) * 5 + 1) * C, x1: SIZE, z1: SIZE + 60, round: false });
  // trees in gardens
  const greens = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    if (type[idx(i, j)] === 3) { box(greens, C, 0.05, C, i * C + C / 2, 0, j * C + C / 2, 0x6a994e, 0x6a994e, false); if (R() < 0.45) feat.trees.push([i * C + C / 2 + (R() - 0.5) * 2, j * C + C / 2 + (R() - 0.5) * 2]); }
  }
  if (area.kind === 'river') for (let q = 0; q < SIZE / 9; q++) feat.trees.push([q * 9 + 4, ((B - 1) * 5 + 1) * C - 2]);
  for (const [tx, tz] of feat.trees) { cyl(greens, 0.25, 2.4, tx, 0, tz, 0x6b4423, 6); sphere(greens, 1.9, tx, 3.6, tz, 0x386641, 8); }

  // stalls in the plaza
  const stalls = [];
  const stallSpots = [[px + 1.5, pz + pd - 1.5, 'food'], [px + pw - 1.5, pz + 1.5, 'kite'], [px + pw - 1.5, pz + pd - 1.5, 'kendra']];
  if (feat.bigPlaza) stallSpots.push([px + 1.5, pz + pd / 2, 'food'], [px + pw / 2, pz + pd - 1.5, 'food']);
  for (const [sx, sz, kind] of stallSpots) {
    const roofc = kind === 'kendra' ? 0xffffff : kind === 'kite' ? 0xff5fa2 : 0xf77f00;
    box(lm, 2.4, 0.9, 1.2, sx, 0, sz, 0x8d6e4b, 0xa47148, false);
    for (const [dx, dz] of [[-1.1, -0.55], [1.1, -0.55], [-1.1, 0.55], [1.1, 0.55]]) cyl(lm, 0.05, 2.2, sx + dx, 0, sz + dz, 0x555555, 4);
    box(lm, 2.8, 0.12, 1.7, sx, 2.2, sz, roofc, roofc, false);
    if (kind === 'kendra') { box(lm, 0.9, 0.25, 0.08, sx, 2.6, sz, 0xe63946, 0xe63946, false); box(lm, 0.25, 0.9, 0.08, sx, 2.27, sz, 0xe63946, 0xe63946, false); }
    if (kind === 'kite') for (let q = 0; q < 4; q++) { const g = new THREE.PlaneGeometry(0.5, 0.5); g.rotateZ(Math.PI / 4); g.translate(sx - 0.9 + q * 0.6, 1.6, sz + 0.62); paint(g, KITE_COLORS[q * 2][1]); lm.push(g); }
    stalls.push({ x: sx, z: sz, kind });
  }

  const group = new THREE.Group();
  const wallMat = new THREE.MeshLambertMaterial({ map: FACADE, vertexColors: true, emissiveMap: FACADE_GLOW, emissive: 0xffaa55, emissiveIntensity: 0 });
  const flatMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: FACADE });
  const wm = new THREE.Mesh(mergeGeometries(nonIndexed(walls)), wallMat); wm.castShadow = wm.receiveShadow = true; group.add(wm);
  const fm = new THREE.Mesh(mergeGeometries(nonIndexed(flat.concat(lm, greens))), flatMat); fm.castShadow = true; fm.receiveShadow = true; group.add(fm);
  // ground
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE), new THREE.MeshLambertMaterial({ map: GROUND }));
  gm.rotation.x = -Math.PI / 2; gm.position.set(SIZE / 2, 0, SIZE / 2); gm.receiveShadow = true; group.add(gm);
  // ring road around the area: asphalt, footpath and dashed centre line
  const RW = 12, roadG = [], lineG = [];
  for (const [x, z, w, d] of [[SIZE / 2, -RW / 2, SIZE + 2 * RW, RW], [SIZE / 2, SIZE + RW / 2, SIZE + 2 * RW, RW], [-RW / 2, SIZE / 2, RW, SIZE], [SIZE + RW / 2, SIZE / 2, RW, SIZE]]) {
    box(roadG, w, 0.04, d, x, 0, z, 0x3a3a3c, 0x3a3a3c, false);
  }
  for (let q = -RW; q < SIZE + RW; q += 6) {
    box(lineG, 3, 0.05, 0.25, q + 1.5, 0, -RW / 2, 0xf1f1f1, 0xf1f1f1, false); box(lineG, 3, 0.05, 0.25, q + 1.5, 0, SIZE + RW / 2, 0xf1f1f1, 0xf1f1f1, false);
    box(lineG, 0.25, 0.05, 3, -RW / 2, 0, q + 1.5, 0xf1f1f1, 0xf1f1f1, false); box(lineG, 0.25, 0.05, 3, SIZE + RW / 2, 0, q + 1.5, 0xf1f1f1, 0xf1f1f1, false);
  }
  for (let q = 0; q < SIZE; q += 16) { // street lamps along the inner footpath
    for (const [x, z] of [[q + 2, -0.6], [q + 2, SIZE + 0.6], [-0.6, q + 2], [SIZE + 0.6, q + 2]]) { cyl(lineG, 0.07, 5, x, 0, z, 0x555555, 5); box(lineG, 0.5, 0.15, 0.5, x, 5, z, 0xfff3c4, 0xfff3c4, false); }
  }
  const roadM = new THREE.Mesh(mergeGeometries(nonIndexed(roadG.concat(lineG))), new THREE.MeshLambertMaterial({ vertexColors: true, map: textures().FACADE }));
  roadM.receiveShadow = true; group.add(roadM);
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshLambertMaterial({ color: 0x9d8f78 }));
  outer.rotation.x = -Math.PI / 2; outer.position.set(SIZE / 2, -0.05, SIZE / 2); group.add(outer);
  // water
  const waterMat = new THREE.MeshPhongMaterial({ color: 0x3d7ea6, shininess: 80, specular: 0x99ccff, transparent: true, opacity: 0.92 });
  for (const w of feat.water) {
    let m;
    if (w.round) { m = new THREE.Mesh(new THREE.CircleGeometry(w.r, 40), waterMat); m.position.set(w.cx, 0.06, w.cz); const ring = new THREE.Mesh(new THREE.RingGeometry(w.r, w.r + 2.2, 40), new THREE.MeshLambertMaterial({ color: 0xd8c3a5 })); ring.rotation.x = -Math.PI / 2; ring.position.set(w.cx, 0.07, w.cz); group.add(ring); }
    else { m = new THREE.Mesh(new THREE.PlaneGeometry(w.x1 - w.x0 + 400, w.z1 - w.z0 + 200), waterMat); m.position.set((w.x0 + w.x1) / 2, 0.06, (w.z0 + w.z1) / 2 + 100); }
    m.rotation.x = -Math.PI / 2; group.add(m); w.mesh = m;
  }
  // distant city ring (no collision)
  const far = [], fr = rng(area.seed + 5);
  for (let q = 0; q < 420; q++) {
    const a = fr() * Math.PI * 2, d = SIZE * 0.72 + fr() * 220;
    const x = SIZE / 2 + Math.cos(a) * d, z = SIZE / 2 + Math.sin(a) * d;
    if (area.kind === 'river' && z > SIZE - 20 && z < SIZE + 120) continue;
    if (x > -8 && x < SIZE + 8 && z > -8 && z < SIZE + 8) continue;
    const h = (2 + (fr() * 4 | 0)) * FLOOR + (d > SIZE * 0.72 + 110 ? fr() * 20 : 0);
    box(far, 4 + fr() * 6, h, 4 + fr() * 6, x, 0, z, city.walls[(fr() * city.walls.length) | 0], roofCols[0]);
  }
  const farm = new THREE.Mesh(mergeGeometries(nonIndexed(far)), wallMat); group.add(farm);

  // walkable surfaces api
  const solids = feat.solid || [];
  function cellTop(x, z) {
    if (x < 0 || z < 0 || x >= SIZE || z >= SIZE) return (x > -12 && z > -12 && x < SIZE + 12 && z < SIZE + 12) ? 0 : 99;
    const i = Math.floor(x / C), j = Math.floor(z / C);
    const k = idx(i, j);
    if (type[k] === 1) return height[k];
    for (const s of solids) {
      if (s.length === 3) { if (x > s[0] && x < s[0] + s[2] && z > s[1] && z < s[1] + s[2]) return 9; }
      else if (x > s[0] && x < s[0] + s[2] && z > s[1] && z < s[1] + s[3]) return 9;
    }
    return 0;
  }
  function plankAt(x, z, y) {
    for (const p of planks) if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1 && y >= p.h - 0.6) return p.h;
    return -1;
  }
  function isWater(x, z) {
    for (const w of feat.water) {
      if (w.round) { if (Math.hypot(x - w.cx, z - w.cz) < w.r) return true; }
      else if (z >= w.z0) return true;
    }
    return false;
  }
  function parapetBlocks(x0, z0, x1, z1, y) {
    const i0 = Math.floor(x0 / C), j0 = Math.floor(z0 / C), i1 = Math.floor(x1 / C), j1 = Math.floor(z1 / C);
    if (i0 === i1 && j0 === j1) return false;
    if (i0 < 0 || j0 < 0 || i0 >= N || j0 >= N) return false;
    const k = idx(i0, j0); if (type[k] !== 1) return false;
    const h = height[k]; if (y > h + 0.65) return false;
    const p = para[k];
    if (i1 > i0 && (p & 1)) return true; if (i1 < i0 && (p & 2)) return true;
    if (j1 > j0 && (p & 4)) return true; if (j1 < j0 && (p & 8)) return true;
    return false;
  }
  const roofAt = (i, j) => type[idx(i, j)] === 1 ? height[idx(i, j)] : 0;
  const homePos = [home[0] * C + C / 2, home[1] * C + C / 2, height[idx(home[0], home[1])]];
  const dadaPos = [dada[0] * C + C / 2, dada[1] * C + C / 2, height[idx(dada[0], dada[1])]];

  // minimap background
  const mm = document.createElement('canvas'); mm.width = mm.height = N * 4;
  const mg = mm.getContext('2d');
  mg.fillStyle = '#c9b99a'; mg.fillRect(0, 0, mm.width, mm.height);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const t = type[idx(i, j)];
    if (t === 1) { const v = 90 + height[idx(i, j)] * 6; mg.fillStyle = `rgb(${v},${v * 0.82 | 0},${v * 0.7 | 0})`; mg.fillRect(i * 4, j * 4, 4, 4); }
    else if (t === 3) { mg.fillStyle = '#6a994e'; mg.fillRect(i * 4, j * 4, 4, 4); }
    if (isWater(i * C + 2, j * C + 2)) { mg.fillStyle = '#3d7ea6'; mg.fillRect(i * 4, j * 4, 4, 4); }
  }
  return {
    group, roofs, planks, stalls, feat, home: homePos, dada: dadaPos, cellTop, plankAt, isWater, parapetBlocks, roofAt,
    wallMat, minimap: mm, waterMeshes: feat.water.map(w => w.mesh),
    randomRoof(R2, cx, cz, rmin, rmax) {
      for (let t = 0; t < 60; t++) {
        const r = roofs[(R2() * roofs.length) | 0];
        const d = Math.hypot(r.x - cx, r.z - cz);
        if (d >= rmin && d <= rmax && !(Math.abs(r.x - homePos[0]) < 1 && Math.abs(r.z - homePos[1]) < 1) && !(Math.abs(r.x - dadaPos[0]) < 1 && Math.abs(r.z - dadaPos[1]) < 1)) return r;
      }
      return roofs[(R2() * roofs.length) | 0];
    },
  };
}

// ---------- people ----------
const matCache = new Map();
export function mat(c) {
  if (!matCache.has(c)) matCache.set(c, new THREE.MeshLambertMaterial({ color: c }));
  return matCache.get(c);
}
const G = {};
function geo() {
  if (G.torso) return G;
  G.torso = new THREE.CapsuleGeometry(0.19, 0.34, 4, 10);
  G.head = new THREE.SphereGeometry(0.135, 14, 10);
  G.hair = new THREE.SphereGeometry(0.145, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  G.limb = new THREE.CapsuleGeometry(0.055, 0.38, 3, 8); G.limb.translate(0, -0.24, 0);
  G.leg = new THREE.CapsuleGeometry(0.075, 0.5, 3, 8); G.leg.translate(0, -0.33, 0);
  const e1 = new THREE.SphereGeometry(0.02, 6, 4); e1.translate(-0.045, 0.02, 0.125);
  const e2 = new THREE.SphereGeometry(0.02, 6, 4); e2.translate(0.045, 0.02, 0.125);
  G.eyes = mergeGeometries([e1, e2]);
  G.skirt = new THREE.ConeGeometry(0.36, 0.95, 12, 1, true); G.skirt.translate(0, -0.47, 0);
  G.cap = new THREE.CylinderGeometry(0.15, 0.15, 0.08, 12);
  G.visor = new THREE.BoxGeometry(0.2, 0.02, 0.14);
  G.glasses = new THREE.BoxGeometry(0.22, 0.05, 0.03);
  G.bun = new THREE.SphereGeometry(0.07, 8, 6);
  G.shoe = new THREE.BoxGeometry(0.1, 0.06, 0.2);
  G.dupatta = new THREE.BoxGeometry(0.42, 0.5, 0.03);
  G.shoe.translate(0, -0.68, 0.04);
  G.hand = new THREE.SphereGeometry(0.06, 8, 6); G.hand.scale(1, 1.25, 0.8); G.hand.translate(0, -0.52, 0);
  G.neck = new THREE.CylinderGeometry(0.06, 0.07, 0.12, 8);
  // face details: nose, ears and brows so faces read as people from close up
  const nose = new THREE.ConeGeometry(0.022, 0.06, 6); nose.rotateX(Math.PI / 2); nose.translate(0, -0.015, 0.14);
  const ear1 = new THREE.SphereGeometry(0.03, 6, 4); ear1.scale(0.5, 1, 1); ear1.translate(-0.135, 0, 0);
  const ear2 = ear1.clone(); ear2.translate(0.27, 0, 0);
  G.face = mergeGeometries([nose, ear1, ear2].map(x => x.index ? x.toNonIndexed() : x));
  const b1 = new THREE.BoxGeometry(0.05, 0.01, 0.01); b1.translate(-0.045, 0.055, 0.128);
  const b2 = b1.clone(); b2.translate(0.09, 0, 0);
  G.brows = mergeGeometries([b1, b2]);
  return G;
}
export function makePerson(o = {}) {
  const g = geo();
  const s = o.scale || 1;
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const skin = mat(o.skin || 0xc68642), shirt = mat(o.shirt || 0x3a86ff), pants = mat(o.pants || 0x333333), hair = mat(o.hair || 0x1b1b1b);
  const torso = new THREE.Mesh(g.torso, shirt); torso.position.y = 1.24; torso.scale.set(1, 1, 0.75); body.add(torso);
  const head = new THREE.Group(); head.position.y = 1.62; body.add(head);
  head.add(new THREE.Mesh(g.head, skin));
  const hr = new THREE.Mesh(g.hair, hair); hr.position.y = 0.015; hr.rotation.x = -0.25; head.add(hr);
  head.add(new THREE.Mesh(g.eyes, mat(0x111111)));
  head.add(new THREE.Mesh(g.face, skin), new THREE.Mesh(g.brows, hair));
  const neck = new THREE.Mesh(g.neck, skin); neck.position.y = 1.5; body.add(neck);
  if (o.cap) { const c = new THREE.Mesh(g.cap, mat(o.cap)); c.position.y = 0.11; head.add(c); const v = new THREE.Mesh(g.visor, mat(o.cap)); v.position.set(0, 0.08, 0.15); head.add(v); }
  if (o.glasses) { const gl = new THREE.Mesh(g.glasses, mat(0x111111)); gl.position.set(0, 0.03, 0.13); head.add(gl); }
  if (o.bun) { const b = new THREE.Mesh(g.bun, hair); b.position.set(0, 0.02, -0.15); head.add(b); }
  const armL = new THREE.Group(), armR = new THREE.Group();
  armL.position.set(0.25, 1.47, 0); armR.position.set(-0.25, 1.47, 0);
  armL.add(new THREE.Mesh(g.limb, o.sleeve ? mat(o.sleeve) : skin), new THREE.Mesh(g.hand, skin)); armR.add(new THREE.Mesh(g.limb, o.sleeve ? mat(o.sleeve) : skin), new THREE.Mesh(g.hand, skin));
  body.add(armL, armR);
  const legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.set(0.1, 0.9, 0); legR.position.set(-0.1, 0.9, 0);
  const shoe = mat(o.shoe || 0x3b2a1e);
  legL.add(new THREE.Mesh(g.leg, pants), new THREE.Mesh(g.shoe, shoe)); legR.add(new THREE.Mesh(g.leg, pants), new THREE.Mesh(g.shoe, shoe));
  body.add(legL, legR);
  if (o.skirt) { const sk = new THREE.Mesh(g.skirt, mat(o.skirt)); sk.position.y = 1.0; body.add(sk); }
  if (o.dupatta) { const d = new THREE.Mesh(g.dupatta, mat(o.dupatta)); d.position.set(0, 1.25, -0.16); d.rotation.x = 0.15; body.add(d); }
  root.scale.setScalar(s);
  root.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return { root, body, head, armL, armR, legL, legR, phase: Math.random() * 6 };
}
export function animPerson(p, mode, dt, speed = 0, t = 0, extra = 0) {
  if (mode === 'walk' || mode === 'run') {
    p.phase += dt * (4 + speed * 1.4);
    const a = Math.sin(p.phase) * Math.min(0.9, 0.25 + speed * 0.12);
    p.legL.rotation.x = a; p.legR.rotation.x = -a; p.armL.rotation.x = -a * 0.9; p.armR.rotation.x = a * 0.9;
    p.armL.rotation.z = 0.08; p.armR.rotation.z = -0.08;
    p.body.position.y = Math.abs(Math.cos(p.phase)) * 0.05;
  } else if (mode === 'fly') { // right hand up holding string, left hand near chest
    p.legL.rotation.x = 0.05; p.legR.rotation.x = -0.15;
    p.armR.rotation.x = -2.2 - extra * 0.4 + Math.sin(t * 3) * 0.05; p.armR.rotation.z = -0.15;
    p.armL.rotation.x = -1.2 - extra * 0.5; p.armL.rotation.z = -0.4;
    p.body.position.y = 0;
  } else if (mode === 'firki') { // friend holding spool
    p.legL.rotation.x = 0; p.legR.rotation.x = 0;
    p.armL.rotation.x = -1.1; p.armR.rotation.x = -1.1; p.armL.rotation.z = -0.35; p.armR.rotation.z = 0.35;
    p.body.position.y = 0;
  } else if (mode === 'cheer') {
    p.phase += dt * 9;
    p.armL.rotation.x = -2.8 + Math.sin(p.phase) * 0.3; p.armR.rotation.x = -2.8 - Math.sin(p.phase) * 0.3;
    p.armL.rotation.z = 0.3; p.armR.rotation.z = -0.3;
    p.body.position.y = Math.max(0, Math.sin(p.phase)) * 0.15;
    p.legL.rotation.x = 0; p.legR.rotation.x = 0;
  } else if (mode === 'dance') { // garba: clap and turn
    p.phase += dt * 5.5;
    const c = Math.sin(p.phase * 2);
    p.armL.rotation.x = -1.6 - c * 0.7; p.armR.rotation.x = -1.6 - c * 0.7;
    p.armL.rotation.z = -0.5 + c * 0.3; p.armR.rotation.z = 0.5 - c * 0.3;
    p.legL.rotation.x = Math.sin(p.phase) * 0.4; p.legR.rotation.x = -Math.sin(p.phase) * 0.4;
    p.body.position.y = Math.abs(Math.sin(p.phase)) * 0.08;
    p.body.rotation.y = Math.sin(p.phase * 0.5) * 0.5;
  } else if (mode === 'climb') {
    p.phase += dt * 8;
    p.armL.rotation.x = -2.6 + Math.sin(p.phase) * 0.5; p.armR.rotation.x = -2.6 - Math.sin(p.phase) * 0.5;
    p.legL.rotation.x = -0.6 + Math.sin(p.phase) * 0.5; p.legR.rotation.x = -0.6 - Math.sin(p.phase) * 0.5;
  } else if (mode === 'sit') {
    p.legL.rotation.x = -1.4; p.legR.rotation.x = -1.4; p.body.position.y = -0.45;
    p.armL.rotation.x = -0.5; p.armR.rotation.x = -0.5;
  } else { // idle
    p.phase += dt * 1.5;
    p.legL.rotation.x *= 0.8; p.legR.rotation.x *= 0.8;
    p.armL.rotation.x = Math.sin(p.phase) * 0.04; p.armR.rotation.x = -Math.sin(p.phase) * 0.04;
    p.armL.rotation.z = 0.08; p.armR.rotation.z = -0.08;
    p.body.position.y = 0; p.body.rotation.y *= 0.9;
  }
}

// ---------- kites ----------
export function drawKiteTex(cv, d) {
  const g = cv.getContext('2d'); const w = cv.width;
  g.save(); g.clearRect(0, 0, w, w);
  g.translate(w / 2, w / 2); g.rotate(-Math.PI / 4);
  const R = w * 0.71; // diamond half-extent in upright coords
  const c1 = '#' + d.c1.toString(16).padStart(6, '0'), c2 = '#' + d.c2.toString(16).padStart(6, '0');
  g.fillStyle = c1; g.fillRect(-R, -R, 2 * R, 2 * R);
  g.fillStyle = c2;
  if (d.pattern === 'adhi') g.fillRect(0, -R, R, 2 * R);
  else if (d.pattern === 'trikon') { g.beginPath(); g.moveTo(0, -R); g.lineTo(R * 0.5, -R * 0.5); g.lineTo(-R * 0.5, -R * 0.5); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, R); g.lineTo(R * 0.45, R * 0.55); g.lineTo(-R * 0.45, R * 0.55); g.fill(); }
  else if (d.pattern === 'aankh') { for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * R * 0.28, -R * 0.1, R * 0.17, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(sx * R * 0.28, -R * 0.1, R * 0.07, 0, 7); g.fill(); g.fillStyle = c2; } }
  else if (d.pattern === 'patta') { for (let q = -3; q <= 3; q += 2) g.fillRect(-R, q * R / 7, 2 * R, R / 7); }
  else if (d.pattern === 'taaro') { g.beginPath(); for (let q = 0; q < 10; q++) { const a = -Math.PI / 2 + q * Math.PI / 5, rr = q % 2 ? R * 0.16 : R * 0.4; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.fill(); }
  // spine and bow
  g.strokeStyle = 'rgba(60,40,20,0.6)'; g.lineWidth = w / 64; g.beginPath(); g.moveTo(0, -R); g.lineTo(0, R); g.stroke();
  g.beginPath(); g.arc(0, R * 0.25, R * 0.75, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
  if (d.sticker) { g.font = `${w * 0.22}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d.sticker, 0, R * 0.12); }
  if (d.name) { g.font = `bold ${w * 0.11}px sans-serif`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = w / 50; g.strokeText(d.name.slice(0, 10), 0, R * 0.45); g.fillText(d.name.slice(0, 10), 0, R * 0.45); }
  g.restore();
}
let kiteGeo = null, tailGeo = null, stickGeo = null, stickMat = null, kinnaGeo = null;
const KB = 0.14; // how much the sail bows back
const kiteZ = (x, y) => -KB * (x * x) / 0.5 - 0.02 * Math.abs(y);
export function makeKite(design, size = 1) {
  if (!kiteGeo) {
    // sail: a diamond, bent along the bow like real paper on a bamboo kaanp
    kiteGeo = new THREE.PlaneGeometry(1, 1, 10, 10); kiteGeo.rotateZ(Math.PI / 4); kiteGeo.scale(1, 1.15, 1);
    const pa = kiteGeo.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setZ(i, kiteZ(pa.getX(i), pa.getY(i)));
    kiteGeo.computeVertexNormals();
    tailGeo = new THREE.BufferGeometry();
    tailGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, -0.8, 0, -0.18, -1.15, 0, 0.18, -1.15, 0], 3));
    tailGeo.computeVertexNormals();
    // bamboo: straight spine (dhaddho) + curved bow (kaanp)
    const parts = [];
    const spine = new THREE.CylinderGeometry(0.012, 0.012, 1.62, 5); spine.translate(0, 0, 0.012); parts.push(spine);
    const pts = []; for (let i = 0; i <= 16; i++) { const x = -0.7 + 1.4 * i / 16; const y = 0.5 * (1 - (x / 0.7) ** 2) * 0.62 + 0.02; pts.push(new THREE.Vector3(x, y, kiteZ(x, y) + 0.012)); }
    parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.01, 4));
    stickGeo = mergeGeometries(parts);
    stickMat = new THREE.MeshLambertMaterial({ color: 0xc9a46a });
    // kinna: two threads from the spine meeting in front, where the manjo is tied
    kinnaGeo = new THREE.BufferGeometry();
    kinnaGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.3, 0.02, 0, -0.05, 0.42, 0, -0.05, 0.42, 0, -0.45, 0.02], 3));
  }
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  drawKiteTex(cv, design);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(kiteGeo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, fog: true }));
  const tail = new THREE.Mesh(tailGeo, new THREE.MeshBasicMaterial({ color: design.c2, side: THREE.DoubleSide }));
  const sticks = new THREE.Mesh(stickGeo, stickMat);
  const kinna = new THREE.LineSegments(kinnaGeo, new THREE.LineBasicMaterial({ color: 0xeeeeee, transparent: true, opacity: 0.8 }));
  const grp = new THREE.Group(); const inner = new THREE.Group(); inner.add(m, tail, sticks, kinna); grp.add(inner);
  grp.scale.setScalar(1.5 * size);
  grp.userData = { inner, tex, cv, design };
  return grp;
}
export function redrawKite(k, design) { drawKiteTex(k.userData.cv, design); k.userData.tex.needsUpdate = true; k.userData.design = design; k.children[0].children[1].material.color.setHex(design.c2); }
export function randomDesign(R) {
  const a = KITE_COLORS[(R() * 8) | 0], b = KITE_COLORS[(R() * 8) | 0];
  const pats = ['saadi', 'adhi', 'trikon', 'aankh', 'patta', 'taaro'];
  return { c1: a[1], c2: b[1], cname: a[0], pattern: pats[(R() * pats.length) | 0], name: '', sticker: '' };
}

// String with sag, drawn as a polyline
export function makeString(color) {
  const n = 20; const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 }));
  l.frustumCulled = false; l.userData.n = n;
  return l;
}
export function updateString(l, a, b, sag) {
  const p = l.geometry.attributes.position, n = l.userData.n;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    p.setXYZ(i, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * sag, a.z + (b.z - a.z) * t);
  }
  p.needsUpdate = true;
}
