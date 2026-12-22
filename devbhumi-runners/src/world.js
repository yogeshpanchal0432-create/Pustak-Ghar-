/* ---------- Five areas of the hills ---------- */
const CH = 40, ZONE_CHUNKS = 13, ZONE_LEN = CH * ZONE_CHUNKS, LANE = 2.4;
const ZONES = [
  { name: 'હરિદ્વાર ઘાટ', sub: 'સવારની આરતીનો રસ્તો', mode: 'run', dust: '#e8cfa0', amb: null,
    top: '#2f86d8', bot: '#ffdcae', sun: '#ffe2b0', sunI: 2.5, hs: '#cfe4ff', hg: '#c98f5a', hI: 1.55, peak: '#ffe9d6', star: 0 },
  { name: 'દેવદાર જંગલ', sub: 'ઝાડ, શિલા અને લાકડાં', mode: 'run', dust: '#9a7650', amb: '#d9f27a',
    top: '#2f86b8', bot: '#c4e6cf', sun: '#fff0b8', sunI: 2.3, hs: '#cdeee0', hg: '#567a3a', hI: 1.5, peak: '#e6f4f2', star: 0 },
  { name: 'ઋષિકેશ રાફ્ટિંગ', sub: 'હવે તરાપો! પાણી પર કૂદો', mode: 'raft', dust: '#e9fbff', amb: '#ffffff',
    top: '#1f8fe0', bot: '#bfeaf7', sun: '#fff6dc', sunI: 2.5, hs: '#d6f3ff', hg: '#5f9aa0', hI: 1.6, peak: '#f2fbff', star: 0 },
  { name: 'ફૂલોની ઘાટી', sub: 'સાંજ, ઘેટાં અને લાખો ફૂલ', mode: 'run', dust: '#d9b88a', amb: '#ff9fce',
    top: '#6a5bc0', bot: '#ffb9a0', sun: '#ffc48a', sunI: 2.5, hs: '#ffd9e6', hg: '#7a8a45', hI: 1.5, peak: '#ffd3c8', star: .15 },
  { name: 'કેદાર બરફ', sub: 'સ્કી પહેરો, બરફ પડે છે', mode: 'ski', dust: '#ffffff', amb: '#ffffff',
    top: '#16245e', bot: '#8fb0e0', sun: '#cfe0ff', sunI: 1.9, hs: '#b9d0ff', hg: '#8ea6cc', hI: 1.75, peak: '#cfe0ff', star: 1 }
];
const zoneAt = d => ZONES[Math.floor(Math.max(0, d) / ZONE_LEN) % ZONES.length];
const zoneIdx = d => Math.floor(Math.max(0, d) / ZONE_LEN) % ZONES.length;

const per = (z, k, o) => Math.sin(z * TAU / CH * k + o);
/* A faceted strip of land; heights repeat every 40 m so neighbouring stretches join up. */
function terrain(b, xs, h, col, nz = 10) {
  for (let i = 0; i < xs.length - 1; i++) for (let k = 0; k < nz; k++) {
    const z0 = -k * CH / nz, z1 = -(k + 1) * CH / nz, x0 = xs[i], x1 = xs[i + 1], P = (x, z) => [x, h(x, z), z];
    const c = col((x0 + x1) / 2, (z0 + z1) / 2, h((x0 + x1) / 2, (z0 + z1) / 2)), s = () => .93 + b.rnd() * .13;
    if ((i + k) % 2) b.tri(P(x0, z0), P(x1, z0), P(x1, z1), c, s()).tri(P(x0, z0), P(x1, z1), P(x0, z1), c, s());
    else b.tri(P(x0, z0), P(x1, z0), P(x0, z1), c, s()).tri(P(x1, z0), P(x1, z1), P(x0, z1), c, s());
  }
}
function pathStrip(b, cols, edge, nx = 6, nz = 20, w = 3.9) {
  for (let k = 0; k < nz; k++) { const z0 = -k * CH / nz, z1 = z0 - CH / nz; for (let i = 0; i < nx; i++) b.slab(lerp(-w, w, i / nx), lerp(-w, w, (i + 1) / nx), z0, z1, 0, cols[(i * 3 + k * 5 + (i * k) % 3) % cols.length], .95 + b.rnd() * .1); }
  if (edge) edge();
}
function deodar(b, x, y, z, s, cols, snow) {
  b.push(x, y, z, b.rnd() * 6, s); b.cyl(0, .9, 0, .16, .26, 2, '#5b3b25', 6);
  for (let i = 0; i < 5; i++) { const r = 1.75 - i * .32; b.cone(0, 1.7 + i * .95, 0, r, 1.5, cols[i % cols.length], 8, 0, i * .5, 0); if (snow) b.cone(0, 1.98 + i * .95, 0, r * .74, 1.12, '#f4faff', 8, 0, i * .5, 0); }
  b.pop();
}
function hillHouse(b, g, x, y, z, ry, w, h, d, wall, roof, lit, snow) {
  b.push(x, y, z, ry); g.push(x, y, z, ry);
  b.box(0, h / 2 - 1, 0, w, h + 2, d, wall); b.box(0, .25, 0, w + .1, .5, d + .1, '#8f8579');
  const e = .5, ry2 = h + 1.5, X = w / 2 + e, Z = d / 2 + e;
  b.quad([-X, h - .1, Z], [X, h - .1, Z], [X, ry2, 0], [-X, ry2, 0], roof).quad([X, h - .1, -Z], [-X, h - .1, -Z], [-X, ry2, 0], [X, ry2, 0], roof, .8);
  if (snow) b.quad([-X, h + .06, Z], [X, h + .06, Z], [X, ry2 + .16, 0], [-X, ry2 + .16, 0], '#f6fbff').quad([X, h + .06, -Z], [-X, h + .06, -Z], [-X, ry2 + .16, 0], [X, ry2 + .16, 0], '#e3eefa');
  for (const s of [-1, 1]) b.tri([s * w / 2, h - .1, s * d / 2], [s * w / 2, h - .1, -s * d / 2], [s * w / 2, ry2 - .1, 0], wall);
  const fl = Math.max(1, Math.round(h / 2.8)), n = Math.max(1, Math.floor(w / 1.7));
  for (let f = 0; f < fl; f++) for (let i = 0; i < n; i++) {
    const wx = (i - (n - 1) / 2) * 1.6, wy = 1.5 + f * 2.7; b.box(wx, wy, d / 2, .95, 1.3, .12, '#6b3a1f'); (lit ? g : b).box(wx, wy, d / 2 + .05, .7, 1.05, .08, lit ? '#ffc65c' : '#27414d'); b.box(wx, wy, d / 2 + .1, .06, 1.05, .04, '#6b3a1f');
  }
  if (fl > 1) { b.box(0, 2.85, d / 2 + .5, w, .12, 1, '#8a5a2c'); for (let i = 0; i <= n * 2; i++) b.box(-w / 2 + i * w / (n * 2), 3.25, d / 2 + .95, .07, .7, .07, '#e8c27a'); b.box(0, 3.62, d / 2 + .95, w, .08, .1, '#8a5a2c'); }
  b.pop(); g.pop();
}
function mandir(b, x, y, z, s, c1, c2, flag, ry = 0) {
  b.push(x, y, z, ry, s); b.box(0, .4, 0, 5, .8, 5, '#e6d5b8'); b.box(0, 2, 0, 3.6, 2.6, 3.6, c1); b.box(0, 1.8, 1.8, 1.3, 2.1, .1, '#5a2a18'); b.box(0, 3.4, 0, 4.1, .3, 4.1, c2);
  for (const sx of [-1, 1]) b.cyl(sx * 1.3, 1.9, 2.2, .14, .17, 2.4, c2, 8); b.box(0, 3.2, 2.1, 3.4, .25, .9, c2);
  for (let i = 0; i < 6; i++) { const r0 = 1.75 * Math.cos(i / 6 * 1.25), r1 = 1.75 * Math.cos((i + .9) / 6 * 1.25); b.cyl(0, 3.9 + i * .72, 0, r1, r0, .66, i % 2 ? c2 : c1, 8, 0, Math.PI / 8); }
  b.cyl(0, 8.05, 0, .75, .6, .3, c2, 12); b.sph(0, 8.45, 0, .36, .34, .36, '#ffcf3f', 10); b.cone(0, 8.98, 0, .12, .6, '#ffcf3f', 8);
  b.cyl(.35, 9.0, 0, .03, .03, 2, '#8a5a2c', 5); b.tri([.35, 10, 0], [.35, 9.2, 0], [1.6, 9.55, .1], flag).tri([.35, 9.2, 0], [.35, 10, 0], [1.6, 9.55, .1], flag); b.pop();
}
function flagRope(b, z, y, cols, w = 6.6) {
  let px = -w, py = y; const N = 18;
  for (let i = 1; i <= N; i++) { const x = lerp(-w, w, i / N), yy = y - Math.sin(i / N * Math.PI) * 1.0, dx = x - px, dy = yy - py; b.cyl((x + px) / 2, (yy + py) / 2, z, .02, .02, Math.hypot(dx, dy), '#5a4636', 4, 0, 0, Math.atan2(dy, dx) - Math.PI / 2); const c = cols[i % cols.length], mx = (x + px) / 2, my = (yy + py) / 2; b.tri([mx - .27, my, z], [mx, my - .62, z + .08], [mx + .27, my, z], c).tri([mx + .27, my, z], [mx, my - .62, z + .08], [mx - .27, my, z], c); px = x; py = yy; }
}
const pole = (b, x, z, h, c = '#8a5a2c') => { b.cyl(x, h / 2, z, .07, .1, h, c, 7); b.sph(x, h + .08, z, .14, .14, .14, '#ffd35a', 8); };

const BUILD = [
  /* 0: Haridwar ghat */
  (b, g, v) => {
    const r = b.rnd;
    pathStrip(b, ['#e8d3ae', '#dfc69d', '#efdcbb', '#d9bd92'], () => { for (const s of [-1, 1]) { const x0 = s > 0 ? 3.9 : -4.6, x1 = x0 + .7; b.slab(x0, x1, 0, -CH, .02, GERU); for (let i = 0; i < 40; i++) { const z = -i - .5; b.tri([s * 4.55, .04, z + .42 * s], [s * 4.55, .04, z - .42 * s], [s * 3.98, .04, z], AIPAN); } } });
    for (let i = 0; i < 6; i++) b.box(-5.1 - i * 1.0, -.32 - i * .36, -CH / 2, 1.02, .66, CH, ['#d8b489', '#c9a274'][i % 2]);
    b.slab(4.6, 30, 0, -CH, -.02, '#d6b98f'); b.slab(-60, -44, 0, -CH, -1.1, '#b99a6a');
    for (let i = 0; i < 4; i++) hillHouse(b, g, -50, -1, -5 - i * 10, Math.PI / 2, 7, 5 + r() * 4, 6, r.pick(['#f0c987', '#e98f6a', '#9fc7c4', '#f3e0c0']), '#a4482f');
    const walls = ['#f2a65a', '#e8735a', '#7fc3bd', '#f5d77e', '#e79ab5', '#8fb7e0'];
    for (let i = 0; i < 4; i++) { const z = -5 - i * 10; if (i === (v + 1) % 4 || (v === 2 && i === 0)) mandir(b, 10.6, 0, z, 1.05, v === 1 ? '#fff1da' : '#f58a3c', v === 1 ? '#f0792a' : '#ffe0a8', '#e8202f', -Math.PI / 2); else hillHouse(b, g, 11, 0, z, -Math.PI / 2, 8.6, 5.4 + r.i(2) * 2.7, 6, walls[(i * 2 + v) % 6], '#a4482f'); }
    for (let i = 0; i < 4; i++) { const z = -4 - i * 10; b.cyl(5.4, 1.9, z, .06, .09, 3.8, '#2d5a52', 7); g.sph(5.4, 4, z, .26, .3, .26, '#ffe39a', 10); b.cone(5.4, 4.42, z, .34, .3, '#2d5a52', 8); }
    for (let i = 0; i < 3; i++) { const x = -6.4 - r() * 2, z = -6 - i * 13 - r() * 4, y = -.4 - (-x - 5) * .36; b.cyl(x, y + 1.3, z, .04, .04, 2.6, '#8a5a2c', 6); b.cone(x, y + 2.6, z, 1.5, .8, ['#ffb01a', '#e8453c', '#f4e3c1'][i], 12); }
    for (let i = 0; i < 9; i++) { const x = -13 - r() * 22, z = -r() * CH; b.cyl(x, -1.66, z, .3, .16, .16, '#5f9a3a', 8); g.sph(x, -1.46, z, .09, .16, .09, '#ffcc44', 6); }
    pole(b, -4.9, -14, 7); pole(b, 4.95, -14, 7); flagRope(b, -14, 7, ['#ff7a13', '#ffd23f', '#fff', '#e8323c'], 4.9);
    if (v !== 1) { pole(b, -4.9, -32, 7); pole(b, 4.95, -32, 7); flagRope(b, -32, 7, ['#ffb01a', '#ff7a13'], 4.9); }
  },
  /* 1: Deodar forest */
  (b, g, v) => {
    const r = b.rnd, H = (x, z) => x > 0 ? Math.pow(Math.max(0, x - 4.6) * .34, 1.35) * (1 + .22 * per(z, 1, x)) : -Math.pow(Math.max(0, -x - 9) * .42, 1.2) + .25 * per(z, 2, x) * smooth(4.6, 8, -x);
    pathStrip(b, ['#a87c50', '#a4784c', '#ac8155', '#a67a4e']);
    const gc = (x, z, h) => r.pick(['#6aa33c', '#5d9636', '#78ad45', '#528a33']);
    terrain(b, [-60, -44, -32, -22, -15, -10, -7, -5, -3.9], H, gc); terrain(b, [3.9, 5, 6.5, 9, 13, 19, 28, 40, 60], H, gc);
    const G = ['#1f6b45', '#2a7d4e', '#23744a'];
    for (let i = 0; i < 11; i++) { const s = r.r(.95, 1.75), x = r.r(7.2, 26), z = -r.r(1, 39); deodar(b, x, H(x, z) - .2, z, s, G); }
    for (let i = 0; i < 9; i++) { const s = r.r(.95, 1.7), x = -r.r(7, 24), z = -r.r(1, 39); deodar(b, x, H(x, z) - .2, z, s, G); }
    for (let i = 0; i < 6; i++) { const x = (i % 2 ? 1 : -1) * r.r(5.2, 8), z = -r.r(1, 39), s = r.r(.4, 1); b.rock(x, H(x, z) + s * .3, z, s, s * .8, s, r.pick(['#8b867c', '#7a766d'])); }
    for (let i = 0; i < 14; i++) { const x = (i % 2 ? 1 : -1) * r.r(4.5, 7), z = -r.r(.5, 39.5), y = H(x, z); for (let k = 0; k < 5; k++) b.cone(x, y + .22, z, .09, .8, r.pick(['#4f9a3a', '#7cc24d']), 4, Math.cos(k * 1.26) * .8, 0, Math.sin(k * 1.26) * .8); }
    for (let i = 0; i < 4; i++) { const x = (i % 2 ? 1 : -1) * r.r(4.5, 6), z = -r.r(1, 39), y = H(x, z); b.cyl(x, y + .16, z, .07, .09, .34, '#fff3df', 7); b.sph(x, y + .36, z, .24, .17, .24, '#e2382c', 10); }
    if (v === 0) hillHouse(b, g, 12, H(12, -20) - .3, -20, -Math.PI / 2, 6, 3, 5, '#d9b07a', '#4c5a63', true);
    if (v === 1) { pole(b, -4.9, -20, 6.5); pole(b, 4.9, -20, 6.5); flagRope(b, -20, 6.5, ['#1f78d1', '#fff', '#e8323c', '#27a844', '#ffd23f'], 4.9); }
    if (v === 2) { b.box(-5.4, 1.1, -12, .12, 2.2, .12, '#6b4226'); b.box(-5.4, 1.8, -11.9, 1.5, .5, .1, '#c98f52', 0, 0, .06); b.tri([-4.9, 1.65, -11.8], [-4.55, 1.85, -11.8], [-4.9, 2.05, -11.8], '#fff'); }
  },
  /* 2: Rishikesh river */
  (b, g, v) => {
    const r = b.rnd, H = (x, z) => { const a = Math.abs(x) - 5.6 - .7 * per(z, 1, x > 0 ? 0 : 2); return a < 0 ? -.9 : a < 4.5 ? -.35 + a * .22 : .65 + Math.pow((a - 4.5) * .75, 1.18) * (1 + .18 * per(z, 2, x * .3)); };
    const gc = (x, z, h) => h < 1.0 ? r.pick(['#f0dfb4', '#e9d4a4', '#f5e7c3']) : h > 14 ? r.pick(['#8f9a8a', '#a3a698']) : r.pick(['#5a9c45', '#6bab4d', '#4c8c3e']);
    terrain(b, [-60, -42, -30, -21, -15, -11, -8.5, -7, -5.2], H, gc); terrain(b, [5.2, 7, 8.5, 11, 15, 21, 30, 42, 60], H, gc);
    for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, x = s * r.r(5.6, 7.6), z = -r.r(0, 40), k = r.r(.35, 1.1); b.rock(x, -.1, z, k, k * .85, k, r.pick(['#8d9aa0', '#a4adb0', '#74828a'])); }
    for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, x = s * r.r(12, 27), z = -r.r(1, 39); deodar(b, x, H(x, z) - .3, z, r.r(.8, 1.35), ['#2c8050', '#37905a', '#25724a']); }
    if (v === 0) for (let i = 0; i < 3; i++) { const z = -8 - i * 11, c = ['#ff7a1a', '#ffd23f', '#1fa3d8'][i]; b.push(8.9, .3, z, -.4); b.quad([-1.2, 0, 1.3], [0, 1.8, 1.3], [0, 1.8, -1.3], [-1.2, 0, -1.3], c, .85).quad([0, 1.8, 1.3], [1.2, 0, 1.3], [1.2, 0, -1.3], [0, 1.8, -1.3], c).tri([-1.2, 0, 1.3], [1.2, 0, 1.3], [0, 1.8, 1.3], '#4a3a30'); b.quad([-1.2, 0, -1.3], [0, 1.8, -1.3], [0, 1.8, 1.3], [-1.2, 0, 1.3], c, .85); b.pop(); }
    if (v === 1) { const z = -20; for (const s of [-1, 1]) for (const d of [-1.1, 1.1]) b.box(s * 9.6, 8, z + d, .7, 16, .5, '#e8a33a'); for (const s of [-1, 1]) b.box(s * 9.6, 15.6, z, .8, .8, 3, '#c9402f'); b.box(0, 9.2, z, 44, .25, 2.2, '#9a6a3c'); for (const d of [-1.1, 1.1]) { b.box(0, 10.1, z + d, 44, .07, .07, '#5a4636'); let p = null; for (let i = 0; i <= 16; i++) { const x = lerp(-9.6, 9.6, i / 16), y = 10.2 + Math.pow(x / 9.6, 2) * 5.2; if (p) b.cyl((x + p[0]) / 2, (y + p[1]) / 2, z + d, .06, .06, Math.hypot(x - p[0], y - p[1]), '#5a4636', 5, 0, 0, Math.atan2(y - p[1], x - p[0]) - Math.PI / 2); b.cyl(x, (y + 9.2) / 2, z + d, .025, .025, y - 9.2, '#5a4636', 4); p = [x, y]; } } for (let i = 0; i < 26; i++) { const x = -9.4 + i * .75, c = ['#1f78d1', '#fff', '#e8323c', '#27a844', '#ffd23f'][i % 5]; b.box(x, 8.75, z + 1.15, .5, .6, .03, c); } }
    if (v === 2) { mandir(b, -12, .6, -20, .95, '#fff1da', '#f0792a', '#e8202f', Math.PI / 2); for (let i = 0; i < 5; i++) b.box(-7.4 - i * .5, -.1 + i * .16, -20, .6, .3, 7, '#d8b489'); }
  },
  /* 3: Valley of flowers */
  (b, g, v) => {
    const r = b.rnd, H = (x, z) => { const a = Math.max(0, Math.abs(x) - 4.4); return Math.pow(a * .2, 1.7) * (1 + .3 * per(z, 1, x * .2)) + .22 * per(z, 2, x) * smooth(0, 3, a); };
    pathStrip(b, ['#d6b587', '#d1af80', '#dbbb8f']);
    const gc = (x, z, h) => h > 17 ? r.pick(['#9a9088', '#a79d92']) : r.pick(['#7fb241', '#8dbd4a', '#72a53a', '#98c455']);
    terrain(b, [-60, -44, -32, -23, -16, -11, -7.5, -5.2, -3.9], H, gc); terrain(b, [3.9, 5.2, 7.5, 11, 16, 23, 32, 44, 60], H, gc);
    const F = ['#ff4f9a', '#ff86c2', '#ffd23f', '#a45cff', '#ffffff', '#ff6a4a', '#6f7bff'];
    for (let c = 0; c < 22; c++) { const s = c % 2 ? 1 : -1, cx = s * r.r(5, 17), cz = -r.r(1.5, 38.5), col = r.pick(F), R = r.r(.8, 2.2); for (let i = 0; i < 17; i++) { const a = r() * TAU, q = Math.sqrt(r()) * R, x = cx + Math.cos(a) * q, z = clamp(cz + Math.sin(a) * q, -39.8, -.2); if (Math.abs(x) < 4.3) continue; const y = H(x, z), k = r.r(.16, .3), h = r.r(.25, .55); b.cone(x, y + h / 2, z, .035, h, '#4f8f35', 3); b.sph(x, y + h, z, k, k * .55, k, i % 6 ? col : r.pick(F), 5); } }
    const sheep = (x, z, ry) => { b.push(x, H(x, z), z, ry, 1.1); for (const [a, c] of [[-.18, -.25], [.18, -.25], [-.18, .25], [.18, .25]]) b.cyl(a, .2, c, .05, .05, .4, '#3f3530', 5); b.sph(0, .62, 0, .4, .36, .52, '#fff8ea', 9); for (let i = 0; i < 7; i++) b.sph(Math.cos(i) * .26, .74 + .1 * Math.sin(i * 2), -.35 + i * .11, .2, .2, .2, '#fffdf6', 7); b.sph(0, .78, -.58, .17, .2, .22, '#3f3530', 9); b.pop(); };
    for (let i = 0; i < 4; i++) sheep((i % 2 ? 1 : -1) * r.r(6.5, 12), -r.r(3, 37), r() * 6);
    for (let i = 0; i < 4; i++) { const x = (i % 2 ? 1 : -1) * r.r(17, 28), z = -r.r(2, 38); deodar(b, x, H(x, z) - .2, z, r.r(.8, 1.3), ['#4a8a4a', '#5a9a52']); }
    /* buransh (rhododendron) trees */
    for (let i = 0; i < 3; i++) { const x = (i % 2 ? 1 : -1) * r.r(7.5, 13), z = -r.r(3, 37), y = H(x, z); b.cyl(x, y + 1, z, .14, .24, 2.2, '#6b4226', 6); for (let k = 0; k < 6; k++) b.sph(x + Math.cos(k * 1.1) * .9, y + 2.5 + Math.sin(k * 2) * .5, z + Math.sin(k * 1.1) * .9, .85, .7, .85, k % 2 ? '#3f8a45' : '#4f9a4a', 8); for (let k = 0; k < 16; k++) b.sph(x + Math.cos(k * 2.4) * 1.5, y + 2.4 + Math.sin(k * 1.7) * .9, z + Math.sin(k * 2.4) * 1.5, .24, .2, .24, k % 3 ? '#f02f55' : '#ff6f8a', 6); }
    if (v === 0) hillHouse(b, g, -11.5, H(-11.5, -20) - .4, -20, Math.PI / 2, 6.5, 3, 5, '#e9d2a4', '#5a6670', true);
    if (v === 2) { pole(b, -4.8, -20, 6.5); pole(b, 4.8, -20, 6.5); flagRope(b, -20, 6.5, ['#ff5fa2', '#ffd23f', '#fff', '#a45cff'], 4.8); }
  },
  /* 4: Snow */
  (b, g, v) => {
    const r = b.rnd, H = (x, z) => { const a = Math.max(0, Math.abs(x) - 4.4); return .14 * smooth(0, .8, a) + Math.pow(a * .24, 1.6) * (1 + .3 * per(z, 1, x * .25)) + .3 * per(z, 2, x) * smooth(0, 3, a); };
    pathStrip(b, ['#c4d6ec', '#bed1e9', '#cadbef'], () => { for (const l of [-1, 0, 1]) for (const s of [-.17, .17]) b.slab(l * LANE + s - .05, l * LANE + s + .05, 0, -CH, .015, '#9db7d8'); });
    const gc = (x, z, h) => h > 15 && r() < .5 ? r.pick(['#8c9ab0', '#7a889e']) : r.pick(['#f1f7ff', '#e7f1fd', '#dde9f8']);
    terrain(b, [-60, -44, -32, -23, -16, -11, -7.5, -5.2, -3.9], H, gc); terrain(b, [3.9, 5.2, 7.5, 11, 16, 23, 32, 44, 60], H, gc);
    for (let i = 0; i < 10; i++) { const x = (i % 2 ? 1 : -1) * r.r(7.5, 23), z = -r.r(1, 39); deodar(b, x, H(x, z) - .2, z, r.r(.8, 1.45), ['#2c5f63', '#35706f'], true); }
    for (let i = 0; i < 6; i++) { const x = (i % 2 ? 1 : -1) * r.r(5.4, 8), z = -r.r(1, 39), s = r.r(.4, .9); b.rock(x, H(x, z) + .1, z, s, s, s, '#7d8ba0'); b.sph(x, H(x, z) + s * .85, z, s * .8, s * .35, s * .8, '#f6fbff', 8); }
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const z = -5 - i * 10; b.cyl(s * 4.5, .9, z, .05, .05, 1.8, i % 2 ? '#e8323c' : '#ffb01a', 6); g.sph(s * 4.5, 1.9, z, .13, .13, .13, '#ffd98a', 8); }
    if (v !== 1) for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; hillHouse(b, g, s * 11, H(11, -10 - i * 18) - .3, -10 - i * 18, -s * Math.PI / 2, 6.5, 3.2 + i * 2.6, 5, '#9a8c7f', '#5a6670', true, true); }
    if (v === 1) { /* old grey stone temple */ b.push(10.8, .5, -20, -Math.PI / 2, 1.15); g.push(10.8, .5, -20, -Math.PI / 2, 1.15); b.box(0, .5, 0, 7, 1, 7, '#8b8f98'); b.box(0, 2.4, 0, 5, 3, 5, '#a3a7ae'); b.box(0, 2.1, 2.52, 1.3, 2.2, .1, '#4a2a1c'); g.box(0, 2.0, 2.56, .9, 1.9, .06, '#ffb84a'); for (let i = 0; i < 6; i++) { const w = 4.4 * Math.cos(i / 6 * 1.05); b.box(0, 4.2 + i * .85, 0, w, .84, w, i % 2 ? '#8b8f98' : '#b0b4ba'); } b.box(0, 9.4, 0, 3, .2, 3, '#6b4226'); b.cone(0, 10, 0, 2.3, 1.1, '#6b4226', 4, 0, Math.PI / 4); b.cone(0, 10.25, 0, 1.8, .9, '#f6fbff', 4, 0, Math.PI / 4); b.sph(0, 10.9, 0, .25, .3, .25, '#ffcf3f', 8); b.pop(); g.pop(); }
    if (v === 2) { pole(b, -4.9, -20, 6.5); pole(b, 4.9, -20, 6.5); flagRope(b, -20, 6.5, ['#1f78d1', '#fff', '#e8323c', '#27a844', '#ffd23f'], 4.9); }
  }
];

/* ---------- Water ---------- */
const WATER = {
  uniforms: { uT: TIME, uBend: BEND, deep: { value: new THREE.Color('#1287b8') }, light: { value: new THREE.Color('#62d3df') }, fogC: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, fogN: { value: 60 }, fogF: { value: 190 } },
  vertexShader: `uniform vec2 uBend; varying vec2 vP; varying float vF;
    void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xz; vec4 mvPosition=viewMatrix*w; ${BEND_GLSL} vF=-mvPosition.z; gl_Position=projectionMatrix*mvPosition; }`,
  fragmentShader: `uniform float uT,fogN,fogF; uniform vec3 deep,light,fogC,sunC; varying vec2 vP; varying float vF;
    float h(vec2 p){ p=mod(p,97.); return fract(sin(dot(p,vec2(12.98,78.23)))*4375.5); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){ vec2 p=vP; p.y=mod(p.y,970.); float a=n(vec2(p.x*.55,p.y*.16+uT*.55)), b=n(vec2(p.x*1.3+a*2.,p.y*.42+uT*1.1));
      float m=a*.6+b*.4; vec3 c=mix(deep,light,smoothstep(.2,.8,m));
      float edge=1.-smoothstep(0.,.05,abs(m-.56)); float far=smoothstep(90.,15.,vF);
      c=mix(c,vec3(.93,1.,1.),edge*.62*far); c+=sunC*smoothstep(.78,.92,n(vP*vec2(3.,1.4)+vec2(uT,uT*2.)))*.35*far;
      c=mix(c,fogC,smoothstep(fogN,fogF,vF)); gl_FragColor=vec4(c,1.); #include <colorspace_fragment>
    }`.replace(' #include', '\n#include')
};

/* ---------- Sky, sun, stars, Himalaya ---------- */
const SKY = {
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, star: { value: 0 }, sd: { value: new THREE.Vector3(-.42, .3, -.86).normalize() } },
  vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform vec3 top,bot,sunC,sd; uniform float star; varying vec3 d;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*4375.5); }
    void main(){ vec3 n=normalize(d); float y=max(n.y,0.); vec3 c=mix(bot,top,pow(smoothstep(0.,.62,y),.75)); float s=max(dot(n,sd),0.);
      c+=sunC*(pow(s,9.)*.22+pow(s,90.)*.35)*(1.-star*.6); c=mix(c,vec3(1.,.98,.9),smoothstep(.9978,.9985,s));
      vec2 g=n.xz/(n.y+.35)*46.; vec2 id=floor(g); float r=h(id); vec2 o=vec2(h(id+3.),h(id+7.))*.6+.2; c+=star*step(.9,r)*smoothstep(.1,.0,length(fract(g)-o))*smoothstep(.1,.35,y);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
};
function buildPeaks() {
  const P = [], C = [], sun = new THREE.Vector3(.6, .62, .5).normalize(), rnd = RNG(21);
  const layer = (R, hMax, hMin, N, rough, seed, cols, snow) => {
    const ridge = []; for (let i = 0; i < N; i++) { const a = i / N * TAU; let h = 0; for (let k = 0; k < 5; k++) { const f = [5, 11, 23, 47, 90][k]; h += (1 - Math.abs(Math.sin(a * f / 2 + seed * (k + 1.3)))) * [1, .55, .32, .2, .12][k]; } ridge.push(lerp(hMin, hMax, clamp(h / 1.75, 0, 1))); }
    const rows = [0, .3, .55, .78, 1], pt = (i, k) => { const ii = (i + N) % N, j = Math.sin(ii * 12.9 + k * 78.2 + seed) * 43758.5, q = j - Math.floor(j) - .5, a = (ii + (k && k < 4 ? q * 1.15 : 0)) / N * TAU, h = -70 + (ridge[ii] + 70) * (rows[k] + (k && k < 4 ? q * .26 : 0)), rr = R + (k === 4 ? 0 : (4 - k) * -rough + q * rough * 1.6); return [Math.sin(a) * rr, h, -Math.cos(a) * rr, ridge[ii]]; };
    const tri = (a, b, c) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), D = new THREE.Vector3(...c), n = B.clone().sub(A).cross(D.clone().sub(A)).normalize(); if (n.dot(A) > 0) n.negate(); const y = (a[1] + b[1] + c[1]) / 3, l = .62 + .5 * Math.max(0, n.dot(sun)), sn = snow && y > snow + (rnd() - .5) * 26; _c.set(sn ? '#ffffff' : cols[rnd.i(cols.length)]); if (sn) _c.lerp(new THREE.Color('#9db9e4'), clamp(1.15 - l, 0, 1)); for (const q of [a, b, c]) { P.push(q[0], q[1], q[2]); C.push(_c.r * l, _c.g * l, _c.b * l); } };
    for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { tri(pt(i, k), pt(i + 1, k), pt(i + 1, k + 1)); tri(pt(i, k), pt(i + 1, k + 1), pt(i, k + 1)); }
  };
  layer(620, 215, 70, 190, 26, 3, ['#6f83a8', '#7c8fb2'], 62); layer(500, 92, 28, 170, 18, 8, ['#5f86a0', '#6c93a8', '#557c98'], 76); layer(390, 40, 4, 150, 14, 5, ['#4f8a6a', '#5b9673', '#467e60'], 0);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
const PEAK = {
  side: THREE.DoubleSide, vertexColors: true,
  uniforms: { haze: { value: new THREE.Color() }, tint: { value: new THREE.Color() } },
  vertexShader: 'varying vec3 c; varying float y; varying float r; void main(){ c=color; y=position.y; r=length(position.xz); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform vec3 haze,tint; varying vec3 c; varying float y,r; void main(){ float k=mix(.92,.1,smoothstep(-20.,80.,y)); k=max(k,mix(.28,.12,step(540.,r))); gl_FragColor=vec4(mix(c*tint,haze,k),1.);
    #include <colorspace_fragment>
  }`
};

/* ---------- Rock tunnel that hides each change of area ---------- */
function tunnelGeo(b, g) {
  const s = new THREE.Shape(), r = RNG(5); s.moveTo(-62, -8); const pts = [[-62, 16], [-50, 27], [-40, 23], [-30, 32], [-21, 27], [-13, 30], [-6, 25], [2, 34], [10, 27], [18, 33], [28, 25], [38, 32], [50, 22], [62, 18], [62, -8]]; pts.forEach(p => s.lineTo(...p));
  s.lineTo(6.2, -8); s.lineTo(6.2, 5); s.absarc(0, 5, 6.2, 0, Math.PI, false); s.lineTo(-6.2, -8); s.lineTo(-62, -8);
  let e = new THREE.ExtrudeGeometry(s, { depth: 26, bevelEnabled: false, steps: 4, curveSegments: 9 }); if (e.index) e = e.toNonIndexed(); const p = e.attributes.position; e.computeVertexNormals();
  const pal = ['#8d7f70', '#968878', '#84776a', '#9b8d7c'];
  for (let i = 0; i < p.count; i += 3) { const q = j => [p.getX(i + j), p.getY(i + j), p.getZ(i + j) - 13]; b.tri(q(0), q(1), q(2), pal[r.i(4)], .92 + r() * .12); }
  for (const z of [13, -13]) {
    for (let i = 0; i < 46; i++) { const x = r.r(-34, 34), y = r.r(-1, 24), k = r.r(1.4, 4); if (Math.hypot(x, Math.max(0, y - 5)) < 7.4 + k) continue; b.rock(x, y, z, k, k * .8, 1.1, pal[r.i(4)]); }
    for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; b.box(Math.cos(a) * 6.5, 5 + Math.sin(a) * 6.5, z, 1.75, 1.0, .9, i % 2 ? '#d9c5a2' : '#c9b38d', 0, 0, a); } for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) b.box(sx * 6.5, .5 + i * 1.3, z, 1.0, 1.26, .9, i % 2 ? '#d9c5a2' : '#c9b38d');
  }
  for (let z = -9; z <= 9; z += 6) for (const sx of [-1, 1]) { b.box(sx * 6.0, 4, z, .3, .12, .12, '#4a3524'); g.sph(sx * 5.75, 4.35, z, .2, .32, .2, '#ffb84a', 8); }
  b.box(0, 13.6, 13.55, 9.4, 2.9, .3, '#6b2417');
}
function signTexture(z) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 220; const x = c.getContext('2d');
  x.fillStyle = GERU; x.fillRect(0, 0, 768, 220); x.fillStyle = AIPAN; for (let i = 0; i < 32; i++) for (const [y, d] of [[8, 1], [212, -1]]) { x.beginPath(); x.moveTo(i * 24 + 2, y); x.lineTo(i * 24 + 22, y); x.lineTo(i * 24 + 12, y + 22 * d); x.fill(); }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 92px "Baloo Bhai 2", sans-serif'; x.fillText(z.name, 384, 118, 700);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const WORLD = { chunks: [], pool: {}, tunnels: [] };
function buildWorld(scene) {
  WORLD.waterMat = new THREE.ShaderMaterial(WATER);
  WORLD.waterGeo = [new THREE.PlaneGeometry(38, CH, 8, 10).rotateX(-Math.PI / 2).translate(-27, -1.62, -CH / 2), null, new THREE.PlaneGeometry(22, CH, 8, 14).rotateX(-Math.PI / 2).translate(0, -.12, -CH / 2)];
  WORLD.geo = BUILD.map((fn, zi) => [0, 1, 2].map(v => { const b = new Builder(RNG(100 + zi * 10 + v)), g = new Builder(RNG(1)); b.jit = .1; g.ao = .1; fn(b, g, v); return [b.build(), g.build()]; }));
  WORLD.sky = new THREE.Mesh(new THREE.SphereGeometry(850, 32, 20), new THREE.ShaderMaterial(SKY)); WORLD.sky.renderOrder = -10;
  WORLD.peaks = new THREE.Mesh(buildPeaks(), new THREE.ShaderMaterial(PEAK));
  const cb = new Builder(RNG(9)); cb.ao = .12; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + cb.rnd() * .3, R = 340 + cb.rnd() * 60, y = 95 + cb.rnd() * 75; for (let k = 0; k < 5; k++) { const s = 9 + cb.rnd() * 9; cb.sph(Math.sin(a) * R + (k - 2) * 13 * Math.cos(a), y + cb.rnd() * 5, -Math.cos(a) * R + (k - 2) * 13 * Math.sin(a), s * 1.4, s * .62, s, '#ffffff', 9); } }
  WORLD.cloudMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); WORLD.clouds = new THREE.Mesh(cb.build(), WORLD.cloudMat);
  WORLD.back = new THREE.Group(); WORLD.back.add(WORLD.sky, WORLD.peaks, WORLD.clouds); WORLD.back.children.forEach(m => m.frustumCulled = false); scene.add(WORLD.back);
  const tb = new Builder(RNG(4)), tg = new Builder(RNG(4)); tb.ao = .15; tunnelGeo(tb, tg); const TG = tb.build(), TL = tg.build();
  WORLD.signs = ZONES.map(z => bendable(new THREE.MeshBasicMaterial({ map: signTexture(z) })));
  for (let i = 0; i < 2; i++) { const t = new THREE.Group(), m = mesh(TG); m.castShadow = false; t.add(m, mesh(TL, GLOW, false)); t.sign = mesh(new THREE.PlaneGeometry(9, 2.58), WORLD.signs[0], false); t.sign.position.set(0, 13.6, 13.75); t.add(t.sign); t.visible = false; scene.add(t); WORLD.tunnels.push(t); }
  WORLD.scene = scene;
  WORLD.env = envOf(ZONES[0]);
}
function envOf(z) { return { top: new THREE.Color(z.top), bot: new THREE.Color(z.bot), sun: new THREE.Color(z.sun), hs: new THREE.Color(z.hs), hg: new THREE.Color(z.hg), peak: new THREE.Color(z.peak), sunI: z.sunI, hI: z.hI, star: z.star }; }
const ENVS = ZONES.map(envOf);
function updateEnv(d, dt, L) {
  const t = ENVS[zoneIdx(d + 6)], e = WORLD.env, k = dt >= 9 ? 1 : 1 - Math.exp(-2.6 * dt);
  for (const c of ['top', 'bot', 'sun', 'hs', 'hg', 'peak']) e[c].lerp(t[c], k); for (const c of ['sunI', 'hI', 'star']) e[c] = lerp(e[c], t[c], k);
  SKY.uniforms.top.value.copy(e.top); SKY.uniforms.bot.value.copy(e.bot); SKY.uniforms.sunC.value.copy(e.sun); SKY.uniforms.star.value = e.star;
  PEAK.uniforms.haze.value.copy(e.bot); PEAK.uniforms.tint.value.copy(e.peak); WATER.uniforms.fogC.value.copy(e.bot); WATER.uniforms.sunC.value.copy(e.sun);
  WORLD.cloudMat.color.copy(e.peak).lerp(e.bot, .35); L.fog.color.copy(e.bot); L.sun.color.copy(e.sun); L.sun.intensity = e.sunI; L.hemi.color.copy(e.hs); L.hemi.groundColor.copy(e.hg); L.hemi.intensity = e.hI;
}
function makeChunk(zi, v) {
  const key = zi + '_' + v, q = WORLD.pool[key] || (WORLD.pool[key] = []); if (q.length) return q.pop();
  const g = new THREE.Group(), [a, l] = WORLD.geo[zi][v]; g.key = key; g.add(mesh(a)); if (l) g.add(mesh(l, GLOW, false));
  if (WORLD.waterGeo[zi]) g.add(mesh(WORLD.waterGeo[zi], WORLD.waterMat, false)); WORLD.scene.add(g); return g;
}
/* Keep stretches from 40 m behind to about 200 m ahead. */
function updateChunks(d) {
  const a = Math.floor((d - 30) / CH), z = a + 6; WORLD.chunks = WORLD.chunks.filter(c => { if (c.k < a || c.k > z) { c.g.visible = false; WORLD.pool[c.g.key].push(c.g); return false; } return true; });
  for (let k = a; k <= z; k++) if (!WORLD.chunks.some(c => c.k === k)) { const g = makeChunk(zoneIdx(k * CH), ((k * 7) % 3 + 3) % 3); g.position.z = -k * CH; g.visible = true; WORLD.chunks.push({ k, g }); }
  const n = Math.max(1, Math.round(d / ZONE_LEN));
  WORLD.tunnels.forEach((t, i) => { const m = n + i; t.visible = Math.abs(m * ZONE_LEN - d) < 260; t.position.z = -m * ZONE_LEN; t.sign.material = WORLD.signs[m % ZONES.length]; });
}
function resetWorld() { WORLD.chunks.forEach(c => { c.g.visible = false; WORLD.pool[c.g.key].push(c.g); }); WORLD.chunks = []; }
