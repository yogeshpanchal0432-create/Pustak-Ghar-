/* ---------- Runners, the Yeti and Sheru the dog ---------- */
/* ids are the first-release names: saved games refer to them, so they stay. */
const HEROES = [
  { id: 'veeru', name: 'મયંક', en: 'Mayank', price: 0, perk: 'બધામાં સરખો, શરૂઆત માટે મસ્ત', skin: '#c98a5b', hair: '#23150f', top: '#e23d28', trim: '#ffd35a', leg: '#27466e', shoe: '#f4f1e8', cap: 'pahadi', pack: '#2f8f83' },
  { id: 'gauri', name: 'મીત', en: 'Meet', price: 1500, perk: 'મેગ્નેટ 40% લાંબું ચાલે', skin: '#d29a6c', hair: '#1d110d', top: '#1c9a55', trim: '#ffe08a', leg: '#2b2f45', shoe: '#ffcf3f', band: '#ff7a1a', pack: '#ff7a1a' },
  { id: 'bunty', name: 'યોગેશ', en: 'Yogesh', price: 4000, perk: 'દર 5 સિક્કે 1 સિક્કો મફત', skin: '#b87848', hair: '#120c0a', top: '#18a7c9', trim: '#ffffff', leg: '#c7a24e', shoe: '#ff6b1a', shades: true, hat: '#f3c43d', pack: '#e4572e' },
  { id: 'dadi', name: 'જીત', en: 'Jeet', price: 8000, perk: 'દરેક રન શેરુ સાથે શરૂ થાય', skin: '#c48e66', hair: '#1a100c', top: '#7a35b8', trim: '#ffd35a', leg: '#23324d', shoe: '#ffffff', beanie: '#ffc02e', glasses: true, pack: '#22b5a4' },
  { id: 'himu', name: 'તીર્થ', en: 'Tirth', price: 15000, perk: 'જોશ મીટર 35% ઝડપથી ભરાય', skin: '#c98f63', hair: '#1d120d', top: '#eef8ff', trim: '#ff8a2a', leg: '#1f5f8f', shoe: '#ff5a36', beanie: '#ff5a36', scarf: '#ff8a2a' }
];
const YETI = { id: 'yeti', yeti: true, big: true, skin: '#5c9fca', hair: '#f3f8fc', top: '#e9f2f8', trim: '#8e2a1e', leg: '#d5e3ee', shoe: '#5c9fca' };

function boneMesh(fn) { const b = new Builder(RNG(3)); b.ao = .16; fn(b); return mesh(b.build()); }
function makeRunner(c) {
  const root = new THREE.Group(), spin = new THREE.Group(), hips = new THREE.Group(); root.add(spin); spin.add(hips); hips.position.y = .74; spin.position.y = 0;
  const fur = c.yeti;
  const torso = new THREE.Group(); hips.add(torso);
  torso.add(boneMesh(b => {
    if (fur) {
      b.sph(0, .27, 0, .33, .42, .27, c.top, 16);
      for (let row = 0; row < 5; row++) for (let i = 0; i < 11; i++) { const a = (i + row * .5) / 11 * TAU, y = .56 - row * .135, r = .325 * Math.sqrt(Math.max(.12, 1 - Math.pow((y - .27) / .45, 2))); b.sph(Math.cos(a) * r, y, Math.sin(a) * r * .84, .085, .125, .07, (i + row) % 3 ? c.top : c.leg, 7, 0, -a, 0); }
      b.sph(0, .24, -.2, .19, .26, .11, '#cfe4f1', 12);
    } else {
      b.cap(0, .27, 0, .215, .2, c.top); b.sph(0, .04, 0, .22, .17, .19, c.leg, 12);
      b.torus(0, .08, 0, .205, .035, c.trim, Math.PI / 2);
      b.box(0, .3, -.205, .07, .3, .03, c.trim);
      if (c.skirt) { b.cyl(0, -.12, 0, .2, .36, .36, c.skirt, 14); b.cyl(0, -.27, 0, .345, .37, .06, c.trim, 14); }
      if (c.pack) { b.rbox(0, .3, .27, .36, .42, .2, .06, c.pack); b.rbox(0, .22, .39, .24, .18, .08, .03, c.trim); b.cap(0, .56, .26, .07, .28, '#d8c7a0', 0, 0, Math.PI / 2); }
    }
    if (c.scarf) { b.torus(0, .52, 0, .15, .065, c.scarf, Math.PI / 2 - .12); b.rbox(.1, .36, .24, .12, .36, .05, .02, c.scarf, .22, 0, .12); }
  }));
  const head = new THREE.Group(); head.position.y = .6; torso.add(head);
  head.add(boneMesh(b => {
    if (fur) {
      b.sph(0, .24, 0, .34, .33, .31, c.hair, 16); b.sph(0, .2, -.17, .25, .23, .18, c.skin, 14);
      for (let row = 0; row < 5; row++) for (let i = 0; i < 11; i++) { const a = (i + row * .5) / 10 * Math.PI - .05 * Math.PI, e = .95 - row * .42, x = Math.cos(a) * Math.cos(e), z = Math.sin(a) * Math.cos(e); b.sph(x * .32, .24 + Math.sin(e) * .31, z * .3, .085, .11, .075, (i + row) % 3 ? c.hair : c.leg, 7); }
      for (let i = 0; i < 5; i++) b.sph(-.16 + i * .08, .5, -.2, .06, .08, .07, c.hair, 7);
      if (c.big) { b.cone(-.24, .56, 0, .065, .26, '#d9c79c', 7, 0, 0, .35); b.cone(.24, .56, 0, .065, .26, '#d9c79c', 7, 0, 0, -.35); }
      else { b.cone(0, .62, 0, .16, .3, c.trim, 12); b.sph(0, .78, 0, .06, .06, .06, '#fff', 8); b.torus(0, .5, 0, .19, .05, '#fff', Math.PI / 2); }
      b.sph(0, .11, -.33, .11, .06, .04, '#5a1e2a', 10); b.box(-.05, .135, -.365, .035, .05, .02, '#fff'); b.box(.05, .135, -.365, .035, .05, .02, '#fff');
    } else {
      b.cyl(0, 0, 0, .075, .085, .14, c.skin, 10); b.sph(0, .24, 0, .27, .28, .26, c.skin, 18);
      b.sph(-.265, .22, .01, .05, .07, .04, c.skin, 8); b.sph(.265, .22, .01, .05, .07, .04, c.skin, 8);
      b.sph(0, .3, .045, .285, .265, .265, c.hair, 16); b.sph(0, .19, -.262, .035, .035, .035, c.skin, 8);
      b.torus(0, .125, -.235, .07, .014, '#7b2e25', 0, 0, Math.PI, Math.PI);
      if (c.braid) { for (let i = 0; i < 6; i++) b.sph(Math.sin(i) * .02, .12 - i * .1, .28 + i * .012, .075 - i * .005, .07, .07, c.hair, 9); b.sph(0, -.46, .35, .05, .06, .05, c.trim, 8); }
      if (c.bun) b.sph(0, .5, .16, .14, .13, .14, c.hair, 12);
      if (c.cap) { b.cyl(0, .5, .01, .25, .285, .2, '#3a4048', 16); b.cyl(0, .41, .01, .292, .292, .075, '#c8202f', 16); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.sph(Math.cos(a) * .292, .41, .01 + Math.sin(a) * .292, .024, .024, .024, i % 2 ? '#ffd35a' : '#fff', 6); } }
      if (c.band) b.torus(0, .37, .02, .275, .04, c.band, Math.PI / 2 - .1);
      if (c.beanie) { b.sph(0, .42, .02, .3, .21, .285, c.beanie, 16); b.torus(0, .385, .01, .285, .05, '#ffffff', Math.PI / 2); b.sph(0, .65, .02, .08, .08, .08, '#ffffff', 10); }
      if (c.hat) { b.cyl(0, .43, 0, .45, .47, .035, c.hat, 20); b.sph(0, .44, 0, .285, .2, .285, c.hat, 14); b.torus(0, .46, 0, .282, .028, '#d1401f', Math.PI / 2); }
      if (c.shades) { b.rbox(-.105, .25, -.245, .17, .11, .05, .02, '#10131c'); b.rbox(.105, .25, -.245, .17, .11, .05, .02, '#10131c'); b.box(0, .27, -.26, .08, .025, .02, '#10131c'); }
      if (c.glasses) { b.torus(-.1, .25, -.262, .07, .012, '#3b2a20'); b.torus(.1, .25, -.262, .07, .012, '#3b2a20'); }
    }
    if (!c.shades) for (const s of [-1, 1]) { b.sph(s * .1, .255, fur ? -.325 : -.232, .048, .06, .03, '#ffffff', 10); b.sph(s * .098, .25, fur ? -.35 : -.258, .026, .036, .014, '#1a1216', 8); b.box(s * .1, .34, fur ? -.32 : -.235, .1, .022, .025, fur ? '#c9dbe7' : c.hair, 0, 0, s * (c.big ? .4 : -.12)); }
  }));
  const limb = (px, py, up, lo, arm) => {
    const a = new THREE.Group(), f = new THREE.Group(); a.position.set(px, py, 0); f.position.y = -(arm ? .23 : .35); a.add(boneMesh(up)); f.add(boneMesh(lo)); a.add(f); a.fore = f; return a;
  };
  const k = fur ? 1.35 : 1;
  const armL = limb(-.27 * (fur ? 1.12 : 1), .45, b => b.cap(0, -.11, 0, .078 * k, .16, c.top), b => { b.cap(0, -.09, 0, .064 * k, .14, fur ? c.top : c.skin); b.sph(0, -.22, 0, .075 * k, .085 * k, .075 * k, c.skin, 10); if (!fur) b.torus(0, -.02, 0, .072, .02, c.trim, Math.PI / 2); }, true);
  const armR = limb(.27 * (fur ? 1.12 : 1), .45, b => b.cap(0, -.11, 0, .078 * k, .16, c.top), b => { b.cap(0, -.09, 0, .064 * k, .14, fur ? c.top : c.skin); b.sph(0, -.22, 0, .075 * k, .085 * k, .075 * k, c.skin, 10); if (!fur) b.torus(0, -.02, 0, .072, .02, c.trim, Math.PI / 2); }, true);
  const leg = s => limb(.12 * s, .02, b => b.cap(0, -.16, 0, .1 * k, .2, c.leg), b => { b.cap(0, -.13, 0, .078 * k, .18, c.skirt ? c.skin : c.leg); b.rbox(0, -.32, -.06, .17 * k, .13, .32, .05, c.shoe); if (!fur) b.box(0, -.375, -.06, .18, .03, .33, '#ffffff'); });
  const legL = leg(-1), legR = leg(1);
  torso.add(armL, armR); hips.add(legL, legR);
  const gear = new THREE.Group(); hips.add(gear);
  return { root, spin, hips, torso, head, armL, armR, legL, legR, gear, cfg: c, ph: 0, roll: 0 };
}

/* Poses are targets the joints ease towards, so every move blends into the next. */
function pose(r, p, k, dt) {
  const j = (o, x = 0, y = 0, z = 0) => { o.rotation.x = damp(o.rotation.x, x, k, dt); o.rotation.y = damp(o.rotation.y, y, k, dt); o.rotation.z = damp(o.rotation.z, z, k, dt); };
  j(r.torso, ...(p.torso || [])); j(r.head, ...(p.head || [])); j(r.armL, ...(p.aL || [])); j(r.armR, ...(p.aR || []));
  j(r.armL.fore, p.eL || 0); j(r.armR.fore, p.eR || 0); j(r.legL, ...(p.lL || [])); j(r.legR, ...(p.lR || [])); j(r.legL.fore, p.kL || 0); j(r.legR.fore, p.kR || 0);
  r.hips.position.y = damp(r.hips.position.y, p.y ?? .74, k, dt);
}
function poseRun(r, ph, amp = 1, lean = .2) {
  const s = Math.sin(ph), c = Math.cos(ph);
  return { torso: [-lean, s * .16, 0], head: [lean * .8, -s * .12, 0], aL: [-s * 1.1 * amp, 0, -.18], aR: [s * 1.1 * amp, 0, .18], eL: 1.5, eR: 1.5,
    lL: [s * 1.05 * amp + .2, 0, 0], lR: [-s * 1.05 * amp + .2, 0, 0], kL: -(.35 + Math.max(0, -c) * 1.5) * amp, kR: -(.35 + Math.max(0, c) * 1.5) * amp, y: .74 + Math.abs(c) * .1 };
}
const POSES = {
  jump: { torso: [-.25], head: [.2], aL: [2.6, 0, -.5], aR: [2.2, 0, .5], eL: .4, eR: .5, lL: [1.3], lR: [-.5], kL: -1.5, kR: -1.0, y: .8 },
  fall: { torso: [-.1], head: [.1], aL: [1.2, 0, -1.4], aR: [1.2, 0, 1.4], eL: .3, eR: .3, lL: [.7], lR: [-.2], kL: -.9, kR: -.5, y: .76 },
  tuck: { torso: [-1.1], head: [-.5], aL: [1.2, 0, 0], aR: [1.2, 0, 0], eL: 1.4, eR: 1.4, lL: [2.1], lR: [2.1], kL: -2.2, kR: -2.2, y: .4 },
  crouch: { torso: [-.95], head: [.8], aL: [-.5, 0, -.5], aR: [-.5, 0, .5], eL: .8, eR: .8, lL: [1.75], lR: [1.75], kL: -2.3, kR: -2.3, y: .36 },
  ski: { torso: [-.5], head: [.4], aL: [.35, 0, -.45], aR: [.35, 0, .45], eL: 1.1, eR: 1.1, lL: [.75, 0, -.08], lR: [.75, 0, .08], kL: -1.05, kR: -1.05, y: .62 },
  glide: { torso: [-.75], head: [.7], aL: [2.9, 0, -.45], aR: [2.9, 0, .45], eL: .2, eR: .2, lL: [-.35], lR: [-.55], kL: -.4, kR: -.6, y: .8 },
  caught: { torso: [.25], head: [.2], aL: [2.7, 0, -.7], aR: [2.7, 0, .7], eL: .5, eR: .5, lL: [.9], lR: [.2], kL: -.9, kR: -.6, y: .74 }
};
function poseDance(t, o = 0) {
  const s = Math.sin(t * 5.4 + o), c = Math.cos(t * 5.4 + o), u = Math.sin(t * 2.7 + o);
  return { torso: [-.05, u * .35, s * .12], head: [0, u * .25, -s * .15], aL: [2.5 + c * .3, 0, -.5 - u * .4], aR: [2.5 - c * .3, 0, .5 - u * .4], eL: .7 + s * .3, eR: .7 - s * .3,
    lL: [Math.max(0, s) * .8, 0, -.08], lR: [Math.max(0, -s) * .8, 0, .08], kL: -Math.max(0, s) * 1.2, kR: -Math.max(0, -s) * 1.2, y: .73 + Math.abs(c) * .06 };
}

function makeDog() {
  const g = new THREE.Group(), K = '#2a2320', T = '#c98b4b';
  const body = boneMesh(b => { b.cap(0, .5, 0, .19, .42, K, Math.PI / 2); b.sph(0, .5, -.26, .23, .24, .2, K, 12); b.sph(0, .44, -.4, .13, .15, .1, '#f0e6d2', 10); b.torus(0, .62, -.36, .15, .035, '#d8232f', 1.1); b.sph(0, .52, -.5, .045, .045, .045, '#ffd35a', 8); });
  const head = new THREE.Group(); head.position.set(0, .74, -.44); head.add(boneMesh(b => { b.sph(0, 0, 0, .18, .17, .18, K, 12); b.sph(0, -.05, -.17, .09, .08, .13, T, 10); b.sph(0, -.02, -.3, .035, .03, .03, '#0d0a0a', 8); b.sph(-.15, .02, .03, .05, .14, .08, K, 8, 0, 0, -.4); b.sph(.15, .02, .03, .05, .14, .08, K, 8, 0, 0, .4); b.sph(-.07, .06, -.15, .025, .03, .02, '#fff', 7); b.sph(.07, .06, -.15, .025, .03, .02, '#fff', 7); b.box(0, -.12, -.24, .05, .02, .12, '#ff7b8a'); }));
  const tail = new THREE.Group(); tail.position.set(0, .6, .32); tail.add(boneMesh(b => { b.sph(0, .14, .02, .09, .19, .09, K, 9); b.sph(0, .3, -.05, .08, .1, .08, T, 8); }));
  const legs = [[-.12, -.24], [.12, -.24], [-.12, .24], [.12, .24]].map(([x, z]) => { const l = new THREE.Group(); l.position.set(x, .42, z); l.add(boneMesh(b => { b.cap(0, -.18, 0, .055, .24, K); b.sph(0, -.37, -.03, .065, .05, .09, T, 8); })); g.add(l); return l; });
  g.add(body, head, tail); g.visible = false;
  return { root: g, body, head, tail, legs, run(ph) { const s = Math.sin(ph), c = Math.cos(ph); legs[0].rotation.x = s; legs[1].rotation.x = s * .9 + .2; legs[2].rotation.x = -s; legs[3].rotation.x = -s * .9 - .2; body.rotation.x = c * .08; head.position.y = .74 + c * .04; tail.rotation.z = Math.sin(ph * 1.7) * .5; } };
}

/* ---------- Ride gear ---------- */
const GEAR = {};
function makeGear() {
  const one = fn => { const m = boneMesh(fn); m.visible = false; return m; };
  GEAR.raft = one(b => {
    for (const s of [-1, 1]) b.cap(s * .62, .1, 0, .22, 1.9, '#ff7a1a', Math.PI / 2);
    b.cap(0, .16, -1.12, .22, 1.0, '#ff7a1a', 0, 0, Math.PI / 2); b.cap(0, .14, 1.12, .22, 1.0, '#ff7a1a', 0, 0, Math.PI / 2);
    b.box(0, .05, 0, 1.1, .08, 2, '#27343f'); b.cap(0, .16, 0, .13, .9, '#ffd35a', 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) b.box(s * .84, .16, 0, .03, .1, 1.4, '#ffffff');
  });
  GEAR.ski = one(b => { for (const s of [-1, 1]) { b.rbox(s * .16, .03, -.1, .13, .04, 1.7, .015, '#ff3d6e'); b.rbox(s * .16, .1, -.98, .13, .04, .28, .015, '#ff3d6e', .5); b.box(s * .16, .055, -.05, .14, .02, .4, '#fff'); } });
  GEAR.glider = one(b => {
    const cols = ['#ff4e3a', '#ffd23f', '#ffffff', '#1fa3d8', '#ffffff', '#ffd23f', '#ff4e3a'];
    for (let i = 0; i < 7; i++) { const a0 = (i / 7 - .5) * 2, a1 = ((i + 1) / 7 - .5) * 2, X = a => Math.sin(a) * 2.7, Y = a => 1.6 + Math.cos(a) * 1.6;
      for (const [za, zb, dy] of [[-.7, 0, .18], [0, .7, 0]]) { const y0 = za < 0 ? 0 : .18, y1 = zb > 0 ? -.05 : .18; b.quad([X(a0), Y(a0) + y0, za], [X(a0), Y(a0) + y1, zb], [X(a1), Y(a1) + y1, zb], [X(a1), Y(a1) + y0, za], cols[i]); b.quad([X(a0), Y(a0) + y0 - .1, za], [X(a1), Y(a1) + y0 - .1, za], [X(a1), Y(a1) + y1 - .1, zb], [X(a0), Y(a0) + y1 - .1, zb], cols[i], .7); } }
    for (const s of [-1, 1]) for (const a of [.3, .8]) { const x = Math.sin(a) * 2.7 * s, y = 1.6 + Math.cos(a) * 1.6, dx = x - .25 * s, dy = y - 1.5; b.cyl((x + .25 * s) / 2, (y + 1.5) / 2, 0, .012, .012, Math.hypot(dx, dy), '#3a3a3a', 4, 0, 0, -Math.atan2(dx, dy)); }
  });
  GEAR.magnet = one(b => { b.torus(0, 0, 0, .2, .07, '#e8202f', 0, 0, 0, Math.PI); for (const s of [-1, 1]) { b.cyl(s * .2, -.08, 0, .07, .07, .16, '#e8202f', 8); b.cyl(s * .2, -.2, 0, .07, .07, .09, '#f2f4f7', 8); } });
  GEAR.paddle = one(b => { b.cyl(0, 0, 0, .025, .025, 1.7, '#f3e3bd', 6); b.rbox(0, -.95, 0, .2, .4, .04, .015, '#1fa3d8'); b.rbox(0, .95, 0, .2, .4, .04, .015, '#1fa3d8'); });
  return GEAR;
}

/* ---------- Obstacles, one look per area ---------- */
const AIPAN = '#fff6ea', GERU = '#9c2f1f';
const BUS_LEN = 12, BUS_H = 2.8;
function aipanBand(b, x0, x1, y0, y1, z, face = 1) {
  b.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], GERU); const n = Math.round((x1 - x0) / .24), w = (x1 - x0) / n, e = .012 * face;
  for (let i = 0; i < n; i++) b.tri([x0 + i * w + .03, y0 + .05, z + e], [x0 + (i + 1) * w - .03, y0 + .05, z + e], [x0 + (i + .5) * w, y1 - .07, z + e], AIPAN);
}
function busGeo(b, body, trim, front) {
  b.ao = .2; const z = -BUS_LEN / 2;
  b.rbox(0, 1.55, z, 2.2, 2.3, BUS_LEN - .1, .18, body); b.box(0, 2.72, z, 2.1, .12, BUS_LEN - .3, '#f6ead0'); b.box(0, 1.02, z, 2.24, .22, BUS_LEN - .4, trim);
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { b.box(s * 1.1, 1.85, -1.4 - i * 1.75, .05, .75, 1.35, '#203845'); b.box(s * 1.12, 2.0, -1.55 - i * 1.75, .03, .3, .5, '#6fa6bb'); } for (const zz of [-2.2, -9.8]) { b.cyl(s * .98, .45, zz, .46, .46, .3, '#1a1a1c', 14, 0, 0, Math.PI / 2); b.cyl(s * 1.12, .45, zz, .22, .22, .08, '#d9b44a', 10, 0, 0, Math.PI / 2); } b.box(s * 1.0, 2.85, z, .05, .16, BUS_LEN - .8, '#c9962e'); }
  if (front) { b.box(0, 1.85, .0, 1.8, .85, .08, '#16323f'); b.box(-.4, 2.0, .05, .5, .3, .02, '#7db8cc'); b.box(0, 1.05, .02, 1.1, .4, .1, '#ddd2b8'); for (const s of [-1, 1]) b.sph(s * .82, 1.02, .02, .17, .17, .1, '#fff3b0', 10); for (let i = 0; i < 9; i++) b.sph(-.88 + i * .22, 2.42 - Math.sin(i / 8 * Math.PI) * .16, .06, .1, .1, .08, i % 2 ? '#ffb01a' : '#ff6a13', 8); }
  else { b.box(0, 1.9, 0, 1.7, .75, .06, '#203845'); b.box(.35, 2.0, .035, .5, .25, .02, '#6fa6bb'); aipanBand(b, -.95, .95, .92, 1.3, .06); for (const s of [-1, 1]) b.box(s * .88, .72, 0, .26, .16, .1, '#ff3b2f'); }
  b.box(0, .52, .02, 2.0, .16, .12, '#4b4b4f');
}
function boatGeo(b, body, trim) {
  b.ao = .2; const z = -BUS_LEN / 2;
  b.box(0, .3, z, 2.1, .9, BUS_LEN - 1.6, body); b.box(0, .72, z, 2.25, .12, BUS_LEN - 1.4, trim);
  for (const e of [0, 1]) { const zz = e ? -BUS_LEN + .9 : -.9, d = e ? -1 : 1; b.tri([-1.05, .75, zz], [1.05, .75, zz], [0, .95, zz + d * .9], trim).tri([1.05, .75, zz], [-1.05, .75, zz], [0, .95, zz + d * .9], trim).quad([-1.05, -.2, zz], [0, -.1, zz + d * .7], [0, .95, zz + d * .9], [-1.05, .75, zz], body).quad([0, -.1, zz + d * .7], [1.05, -.2, zz], [1.05, .75, zz], [0, .95, zz + d * .9], body); if (e) b.quad([-1.05, .75, zz], [0, .95, zz + d * .9], [0, -.1, zz + d * .7], [-1.05, -.2, zz], body).quad([0, .95, zz + d * .9], [1.05, .75, zz], [1.05, -.2, zz], [0, -.1, zz + d * .7], body); }
  b.box(0, 2.74, z, 2.15, .12, BUS_LEN - .8, '#f2dca8'); for (let i = 0; i < 7; i++) b.box(0, 2.81, -1 - i * 1.66, 2.15, .03, .12, '#c98f3a');
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.cyl(s * .98, 1.7, -.8 - i * 2.6, .06, .06, 2.0, '#8a5a2c', 6);
  aipanBand(b, -1.05, 1.05, 2.3, 2.68, -.42); b.box(0, 1.45, -.6, 1.9, 1.5, .1, '#d4582c'); b.box(0, 1.45, -.53, 1.5, 1.1, .06, '#f0b03d');
}
const OBS_GEO = {};
function buildObstacles() {
  const mk = (key, fn) => { const b = new Builder(RNG(key.length * 31)); b.ao = .22; fn(b); OBS_GEO[key] = b.build(); };
  const posts = (b, wood, cloth) => { for (const s of [-1, 1]) { b.cyl(s * 1.08, 1.4, 0, .07, .09, 2.8, wood, 7); b.sph(s * 1.08, 2.84, 0, .12, .12, .12, '#ffd35a', 8); } b.cyl(0, 2.68, 0, .055, .055, 2.3, wood, 7, 0, 0, Math.PI / 2); cloth(b); };
  const flags = cols => b => { for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) b.box(-.88 + i * .352, 2.36 - r * .68, .02 + r * .03, .32, .62, .03, cols[(i + r) % cols.length], .06); b.cyl(0, 2.02, 0, .03, .03, 2.2, '#e9dcc0', 5, 0, 0, Math.PI / 2); };
  mk('low0', b => { b.box(0, .62, 0, 2.1, .3, .12, '#e23d28'); for (let i = 0; i < 5; i++) b.box(-.84 + i * .42, .62, .065, .16, .3, .01, '#fff', 0, 0, .35); b.box(0, .25, 0, 2.0, .14, .1, '#8a5a2c'); for (const s of [-1, 1]) { b.box(s * .85, .4, .16, .12, .85, .1, '#8a5a2c', -.35); b.box(s * .85, .4, -.16, .12, .85, .1, '#8a5a2c', .35); } for (let i = 0; i < 11; i++) b.sph(-.95 + i * .19, .83, 0, .1, .1, .1, i % 2 ? '#ffb01a' : '#ff7a13', 8); });
  mk('low1', b => { b.cyl(0, .42, 0, .4, .4, 2.2, '#6b4226', 11, 0, 0, Math.PI / 2); for (const s of [-1, 1]) { b.cyl(s * 1.1, .42, 0, .34, .34, .04, '#d9a868', 11, 0, 0, Math.PI / 2); b.cyl(s * 1.12, .42, 0, .18, .18, .04, '#b57c40', 11, 0, 0, Math.PI / 2); } b.sph(-.3, .78, 0, .5, .12, .3, '#5f9a3a', 9); b.cone(.5, .92, .1, .16, .14, '#e23d28', 9); b.cyl(.5, .82, .1, .05, .05, .14, '#fff3df', 7); });
  mk('low2', b => { b.cyl(0, .3, 0, .33, .28, 2.2, '#7d5636', 10, 0, .08, Math.PI / 2); b.cyl(.4, .66, 0, .06, .08, .5, '#7d5636', 6, 0, 0, -.5); b.sph(.55, .92, 0, .2, .14, .2, '#6fae44', 8); for (let i = 0; i < 7; i++) b.sph(-1 + i * .33, .02, .3, .22, .1, .16, '#eafaff', 7); });
  mk('low3', b => { for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) b.rock(-.78 + i * .52 + (r % 2) * .1 - .05, .16 + r * .27, 0, .3, .18, .3, ['#a59a8c', '#8f8579', '#b8ad9d'][(i + r) % 3]); for (let i = 0; i < 8; i++) { b.sph(-.9 + i * .26, .92, .05, .1, .1, .1, ['#ff5fa2', '#ffd23f', '#a45cff', '#fff'][i % 4], 7); } });
  mk('low4', b => { b.rbox(0, .4, 0, 2.1, .8, .6, .16, '#f6fbff'); for (let i = 0; i < 4; i++) b.box(-.78 + i * .52, .4, .3, .46, .3, .03, '#c9e2f3'); for (let i = 0; i < 5; i++) b.cone(-.8 + i * .4, .98, 0, .12, .3, '#9fd6f2', 5); });
  mk('high0', b => posts(b, '#d8a13a', b => { for (let r = 0; r < 2; r++) aipanBand(b, -1, 1, 1.32 + r * .62, 1.94 + r * .62, .03); b.box(0, 1.94, 0, 2.05, 1.26, .04, GERU); for (let i = 0; i < 11; i++) b.sph(-1 + i * .2, 1.28, .02, .09, .1, .09, i % 2 ? '#ffb01a' : '#ff7a13', 7); }));
  mk('high1', b => { for (const s of [-1, 1]) b.cyl(s * 1.08, 1.5, 0, .1, .13, 3, '#5a3a22', 7); b.cyl(0, 1.75, 0, .3, .34, 2.5, '#6b4226', 10, 0, 0, Math.PI / 2 + .06); b.sph(0, 2.15, 0, 1.0, .3, .4, '#4f8a35', 10); for (let i = 0; i < 9; i++) b.cone(-.9 + i * .22, 1.42 - (i % 3) * .05, .1, .07, .34, '#6fae44', 5, Math.PI); });
  mk('high2', b => posts(b, '#8a5a2c', flags(['#1f78d1', '#ffffff', '#e8323c', '#27a844', '#ffd23f'])));
  mk('high3', b => posts(b, '#7a4a28', flags(['#ff5fa2', '#ffd23f', '#ffffff', '#a45cff'])));
  mk('high4', b => { for (const s of [-1, 1]) b.cyl(s * 1.08, 1.5, 0, .14, .2, 3, '#d8ecf8', 7); b.rbox(0, 2.15, 0, 2.4, .8, .5, .14, '#f6fbff'); for (let i = 0; i < 9; i++) b.cone(-.96 + i * .24, 1.55, .05, .1, .5 - (i % 3) * .1, '#8fcdf0', 6, Math.PI); });
  mk('block0', b => { b.box(0, .75, 0, 1.9, .9, 1.2, '#1f8a8c'); aipanBand(b, -.93, .93, .4, .85, .62); for (const s of [-1, 1]) { b.torus(s * 1.0, .42, .1, .36, .06, '#33231a', 0, Math.PI / 2); for (const z of [-.5, .5]) b.cyl(s * .88, 1.75, z, .04, .04, 1.4, '#d8a13a', 6); } for (let i = 0; i < 6; i++) b.box(-.95 + i * .38, 2.5, 0, .38, .1, 1.6, i % 2 ? '#fff' : '#e23d28', 0, 0, 0); for (let i = 0; i < 12; i++) b.sph(-.75 + (i % 6) * .3, 1.28 + (i > 5 ? .02 : 0), i > 5 ? .32 : -.05, .16, .15, .16, ['#ff7a13', '#ffd23f', '#e8323c', '#7bc043'][i % 4], 8); });
  mk('block1', b => { b.rock(0, .95, 0, 1.05, 1.2, .9, '#7f7a72'); b.rock(-.6, .4, .5, .5, .5, .45, '#6c675f'); b.sph(.1, 1.95, 0, .7, .2, .55, '#5f9a3a', 9); });
  mk('block2', b => { b.rock(0, .7, 0, 1.08, 1.35, .95, '#5d6b74'); b.rock(.5, .3, .5, .55, .6, .5, '#4c5962'); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; b.sph(Math.cos(a) * 1.05, .02, Math.sin(a) * .95, .28, .14, .24, '#f0fcff', 7); } });
  mk('block3', b => { b.cyl(0, .55, 0, .95, 1.0, 1.1, '#d9b24c', 14); b.cone(0, 1.65, 0, 1.12, 1.3, '#c99a35', 14); b.cyl(0, 2.35, 0, .06, .08, .4, '#8a5a2c', 6); b.torus(0, .95, 0, .98, .05, '#8a5a2c', Math.PI / 2); });
  mk('block4', b => { b.sph(0, .6, 0, .85, .75, .8, '#f7fbff', 14); b.sph(0, 1.5, 0, .6, .55, .56, '#f7fbff', 14); b.cone(0, 1.52, .66, .08, .4, '#ff7a1a', 7, Math.PI / 2); for (const s of [-1, 1]) { b.sph(s * .2, 1.65, .5, .06, .07, .04, '#15151a', 8); b.cyl(s * .95, 1.0, 0, .035, .04, .8, '#6b4226', 5, 0, 0, s * -1); } b.torus(0, 1.08, 0, .5, .1, '#e23d28', Math.PI / 2); b.cyl(0, 2.02, 0, .4, .46, .2, '#3a4048', 14); b.cyl(0, 1.94, 0, .48, .48, .08, '#c8202f', 14); });
  mk('goat', b => { for (const [x, z] of [[-.2, -.3], [.2, -.3], [-.2, .3], [.2, .3]]) { b.cyl(x, .22, z, .055, .045, .45, '#6b5643', 6); } b.push(0, 0, 0, Math.PI / 2); b.pop(); b.cap(0, .62, 0, .24, .42, '#f3ead9', Math.PI / 2); for (let i = 0; i < 10; i++) b.sph(Math.cos(i * 2.4) * .2, .66 + Math.sin(i * 1.7) * .1, -.35 + i * .075, .13, .13, .13, '#fffaf0', 7); b.sph(0, .92, .42, .15, .17, .2, '#6b5643', 10); b.sph(0, .78, .52, .05, .12, .05, '#fffaf0', 7); for (const s of [-1, 1]) { b.cone(s * .1, 1.1, .34, .045, .28, '#3f3328', 6, -.5, 0, s * -.3); b.sph(s * .11, .97, .54, .03, .035, .025, '#fff', 7); b.sph(s * .19, .95, .36, .1, .035, .05, '#6b5643', 7); } });
  mk('ball1', b => { b.rock(0, 0, 0, 1, 1, 1, '#847b70', 0); b.sph(.5, .6, .3, .3, .25, .3, '#5f9a3a', 7); });
  mk('ball4', b => { b.sph(0, 0, 0, 1, 1, 1, '#f4faff', 14); b.rock(.6, .5, .2, .4, .4, .4, '#cfe5f4', 1); b.rock(-.5, -.5, .5, .4, .4, .4, '#cfe5f4', 2); });
  const cols = [['#2f86c9', '#ffd23f'], ['#e2572b', '#fff0c2'], ['#2e9a62', '#ffd23f'], ['#c62f63', '#ffe39a']];
  cols.forEach((c, i) => { mk('bus' + i, b => busGeo(b, c[0], c[1], false)); mk('busF' + i, b => busGeo(b, c[0], c[1], true)); mk('boat' + i, b => boatGeo(b, c[0], c[1])); });
  const ramp = (b, w, c1, c2) => { const L = 5, H = BUS_H; for (let i = 0; i < 10; i++) { const z0 = -i * L / 10, z1 = z0 - L / 10, y0 = i * H / 10, y1 = y0 + H / 10; b.quad([-w, y0 + .04, z0], [w, y0 + .04, z0], [w, y1 + .04, z1], [-w, y1 + .04, z1], i % 2 ? c1 : c2); }
    b.tri([w, 0, 0], [w, 0, -L], [w, H, -L], '#7a4a28').tri([-w, 0, -L], [-w, 0, 0], [-w, H, -L], '#7a4a28'); for (let i = 1; i < 4; i++) b.tri([-.3, i * .7 + .06, -i * 1.25], [.3, i * .7 + .06, -i * 1.25], [0, i * .7 + .42, -i * 1.25 - .62], '#ffd23f'); };
  mk('ramp', b => ramp(b, 1.02, '#b07a42', '#c98f52')); mk('ramp4', b => ramp(b, 1.02, '#d7ebf8', '#f4fbff'));
}
