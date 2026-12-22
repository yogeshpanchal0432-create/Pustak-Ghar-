/* ---------- Run state ---------- */
const G = { state: 'menu', dist: 0, t: 0, v: 0, score: 0, coins: 0, mult: 1, fever: 0, gen: null, obs: [], coin: [], picks: [], fx: [], power: {}, inv: 0, stumble: 0, shake: 0, revives: 0, run: {} };
const P = { x: 0, y: 0, vy: 0, lane: 0, from: 0, ground: true, slide: 0, roll: 0, want: 0, ph: 0, lean: 0, fly: 0, scale: 1 };
const Y = { gap: 14, x: 0, want: 14, ph: 0 };
const DOG = { t: 0, x: 1, y: 0, ph: 0, leave: 0 };
const GRAV = 42, JUMP = 13.3, JUMP_BOOT = 18.4, FLY_Y = 6.4, FEVER_MAX = 70;
const speedAt = d => 13.5 + 14.5 * (1 - Math.exp(-d / 2800));
const UPGRADES = {
  magnet: { name: 'મેગ્નેટ', base: 9, step: 2.5, info: 'બધા સિક્કા ખેંચે' }, double: { name: 'ડબલ સ્કોર', base: 10, step: 3, info: 'સ્કોર બે ગણો' },
  boots: { name: 'સ્પ્રિંગ બૂટ', base: 9, step: 2.5, info: 'બસની છત સુધી કૂદકો' }, glide: { name: 'પેરાગ્લાઇડર', base: 6, step: 1.2, info: 'આકાશમાં સિક્કા' }, mast: { name: 'મસ્ત મોડ', base: 6.5, step: 1.1, info: 'મોટા થઈને બધું તોડો' }
};
const upCost = l => [300, 800, 2000, 5000, 11000][l];
const powerTime = k => (UPGRADES[k].base + UPGRADES[k].step * SAVE.up[k]) * (k === 'magnet' && SAVE.hero === 'gauri' ? 1.4 : 1);
const MISSIONS = [
  { k: 'coins', n: 100, t: n => `${n} સિક્કા ભેગા કરો` }, { k: 'jump', n: 20, t: n => `${n} વાર કૂદો` }, { k: 'slide', n: 15, t: n => `${n} વાર નીચે સરકો` },
  { k: 'power', n: 3, t: n => `${n} પાવર લો` }, { k: 'smash', n: 8, t: n => `મસ્ત મોડમાં ${n} વસ્તુ તોડો` }, { k: 'dist', n: 1500, t: n => `કુલ ${n} મીટર દોડો` },
  { k: 'roof', n: 150, t: n => `બસ કે હોડીની છત પર ${n} મીટર દોડો` }, { k: 'mast', n: 2, t: n => `${n} વાર મસ્ત મોડ ચાલુ કરો` }, { k: 'dog', n: 2, t: n => `${n} વાર શેરુને બોલાવો` }, { k: 'zone', n: 3, t: n => `${n} વાર નવા વિસ્તારમાં પહોંચો` }
];
const missionSet = () => [0, 1, 2].map(i => { const s = SAVE.mission.set, m = MISSIONS[(s * 3 + i) % MISSIONS.length], f = 1 + Math.floor(s * .5) * .5; return { ...m, n: Math.round(m.n * f), i }; });
function stat(k, n = 1) {
  G.run[k] = (G.run[k] || 0) + n; const set = missionSet(); let hit = false;
  for (const m of set) if (m.k === k && SAVE.mission.prog[m.i] < m.n) { SAVE.mission.prog[m.i] = Math.min(m.n, SAVE.mission.prog[m.i] + n); if (SAVE.mission.prog[m.i] >= m.n) { hit = true; UI.toast('મિશન પૂરું!', m.t(m.n)); AUDIO.play('win'); } }
  if (hit && set.every(m => SAVE.mission.prog[m.i] >= m.n)) { SAVE.mission.set++; SAVE.mission.prog = [0, 0, 0]; const c = 300 + SAVE.mission.set * 100; SAVE.coins += c; G.mult = baseMult(); UI.toast(`સ્કોર ×${G.mult}`, `ત્રણેય મિશન પૂરાં, ${c} સિક્કા ઇનામ`); save(); }
}
const baseMult = () => Math.min(20, 1 + SAVE.mission.set);

/* ---------- Renderer ---------- */
const R = {};
function initScene() {
  const cv = document.getElementById('gl');
  R.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  R.scene = new THREE.Scene(); R.scene.fog = new THREE.Fog('#fff', 55, 190); R.cam = new THREE.PerspectiveCamera(62, 1, .1, 1000);
  R.r.shadowMap.enabled = true; R.r.shadowMap.type = THREE.PCFSoftShadowMap; R.pr = Math.min(2, window.devicePixelRatio || 1);
  R.sun = new THREE.DirectionalLight('#fff', 2); R.sun.castShadow = true; R.sun.shadow.mapSize.set(1536, 1536); const c = R.sun.shadow.camera; c.left = -15; c.right = 15; c.top = 34; c.bottom = -14; c.near = 1; c.far = 90; R.sun.shadow.bias = -.0012; R.sun.shadow.normalBias = .04;
  R.hemi = new THREE.HemisphereLight('#fff', '#888', 1.5); R.scene.add(R.sun, R.sun.target, R.hemi); R.L = { fog: R.scene.fog, sun: R.sun, hemi: R.hemi };
  buildWorld(R.scene); buildObstacles(); makeGear();
  R.obsPool = {};
  const cg = new Builder(); cg.ao = 0; cg.cyl(0, 0, 0, .4, .4, .1, '#ffb800', 18, Math.PI / 2); cg.cyl(0, 0, 0, .31, .31, .12, '#ffdf4d', 18, Math.PI / 2); for (const s of [-1, 1]) { const q = [[-.2, -.13], [.2, -.13], [0, .2]].map(p => [p[0] * s, p[1], .068 * s]); cg.tri(...q, '#f08c00'); }
  R.coins = new THREE.InstancedMesh(cg.build(), bendable(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 80, specular: '#fff3b0', emissive: '#7a4a00' })), 220); R.coins.frustumCulled = false; R.scene.add(R.coins);
  const dg = new Builder(); dg.ao = 0; dg.box(0, 0, 0, 1, 1, 1, '#ffffff'); R.bits = new THREE.InstancedMesh(dg.build(), bendable(new THREE.MeshLambertMaterial({ vertexColors: true })), 180); R.bits.frustumCulled = false; for (let i = 0; i < 180; i++) R.bits.setColorAt(i, new THREE.Color('#fff')); R.scene.add(R.bits); R.bitN = 0; R.bitList = Array.from({ length: 180 }, () => ({ life: 0 }));
  R.pickGeo = {}; const pk = (k, fn) => { const b = new Builder(); b.ao = .1; fn(b); R.pickGeo[k] = b.build(); };
  pk('magnet', b => { b.torus(0, .08, 0, .3, .11, '#e8202f', 0, 0, 0, Math.PI); for (const s of [-1, 1]) { b.cyl(s * .3, -.05, 0, .11, .11, .26, '#e8202f', 10); b.cyl(s * .3, -.25, 0, .11, .11, .15, '#f2f4f7', 10); } });
  pk('double', b => { b.rbox(0, 0, 0, .95, .7, .2, .08, '#6a35c9'); const w = '#ffe25a'; b.box(-.2, 0, .1, .07, .36, .06, w, 0, 0, .7); b.box(-.2, 0, .1, .07, .36, .06, w, 0, 0, -.7); b.box(.18, .17, .1, .24, .07, .06, w); b.box(.18, 0, .1, .24, .07, .06, w); b.box(.18, -.17, .1, .24, .07, .06, w); b.box(.27, .09, .1, .07, .2, .06, w); b.box(.09, -.09, .1, .07, .2, .06, w); });
  pk('boots', b => { for (const s of [-1, 1]) { b.rbox(s * .2, .15, .05, .26, .5, .26, .07, '#19b36b'); b.rbox(s * .2, -.08, -.05, .26, .2, .5, .07, '#19b36b'); b.box(s * .2, .36, .05, .28, .08, .28, '#fff'); for (let i = 0; i < 3; i++) b.torus(s * .2, -.23 - i * .08, 0, .12, .025, '#d7dde4', Math.PI / 2); } });
  pk('glide', b => { for (let i = 0; i < 5; i++) { const a = (i - 2) * .42; b.rbox(Math.sin(a) * .8, Math.cos(a) * .55 - .15, 0, .34, .1, .5, .04, ['#ff4e3a', '#ffd23f', '#1fa3d8', '#ffd23f', '#ff4e3a'][i], 0, 0, -a); b.cyl(Math.sin(a) * .4, .02, 0, .012, .012, .8, '#333', 4, 0, 0, -a); } });
  pk('whistle', b => { b.cyl(0, 0, 0, .24, .24, .24, '#ffb01a', 16, Math.PI / 2); b.rbox(.3, .15, 0, .5, .17, .2, .04, '#ffb01a'); b.box(.12, .22, 0, .12, .06, .22, '#3a2412'); b.torus(-.26, .14, 0, .1, .025, '#d7dde4'); });
  pk('mani', b => { b.cone(0, .22, 0, .3, .5, '#7fe9ff', 6); b.cone(0, -.2, 0, .3, .36, '#38c4ee', 6, Math.PI); });
  const hb = new Builder(); hb.ao = 0; hb.torus(0, 0, 0, .72, .045, '#ffffff'); R.halo = hb.build();
  const N = 240, pos = new Float32Array(N * 3); const rr = RNG(2); for (let i = 0; i < N; i++) { pos[i * 3] = rr.r(-16, 16); pos[i * 3 + 1] = rr.r(0, 16); pos[i * 3 + 2] = rr.r(-45, 5); }
  const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const dot = document.createElement('canvas'); dot.width = dot.height = 32; const dx = dot.getContext('2d'), gr = dx.createRadialGradient(16, 16, 2, 16, 16, 15); gr.addColorStop(0, '#fff'); gr.addColorStop(.6, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); dx.fillStyle = gr; dx.fillRect(0, 0, 32, 32);
  R.amb = new THREE.Points(ag, new THREE.PointsMaterial({ size: .2, map: new THREE.CanvasTexture(dot), transparent: true, depthWrite: false })); R.amb.frustumCulled = false; R.scene.add(R.amb);
  R.blob = new THREE.Mesh(new THREE.CircleGeometry(.5, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .28, depthWrite: false })); R.scene.add(R.blob);
  R.yeti = makeRunner(YETI); R.yeti.root.scale.setScalar(1.55); R.scene.add(R.yeti.root); R.dog = makeDog(); R.scene.add(R.dog.root); setHero(SAVE.hero);
  addEventListener('resize', resize); resize(); updateChunks(0); updateEnv(0, 9, R.L);
}
function setHero(id) {
  if (R.hero) R.scene.remove(R.hero.root); const c = HEROES.find(h => h.id === id) || HEROES[0]; R.hero = makeRunner(c); R.scene.add(R.hero.root);
  R.hero.root.add(GEAR.raft, GEAR.ski); R.hero.spin.add(GEAR.glider); R.hero.armR.fore.add(GEAR.magnet); GEAR.magnet.position.set(0, -.42, 0); R.hero.torso.add(GEAR.paddle); GEAR.paddle.position.set(0, .22, -.42);
}
function resize() { const w = innerWidth, h = innerHeight; R.r.setPixelRatio(R.pr); R.r.setSize(w, h, false); R.cam.aspect = w / h; R.baseFov = w < h ? clamp(62 * Math.sqrt(.56 / (w / h)), 58, 72) : 50; R.cam.updateProjectionMatrix(); }

/* ---------- Course generator ---------- */
let rnd = RNG(Date.now());
function addObs(kind, lane, s, o = {}) {
  const zi = zoneIdx(s), river = ZONES[zi].mode === 'raft'; const T = {
    low: { a: -.38, b: .38, y0: 0, y1: .92, geo: 'low' + zi }, goat: { a: -.55, b: .55, y0: 0, y1: 1.0, geo: 'goat' }, high: { a: -.3, b: .3, y0: 1.15, y1: 2.9, geo: 'high' + zi }, block: { a: -.8, b: .8, y0: 0, y1: 2.3, geo: 'block' + zi },
    bus: { a: 0, b: BUS_LEN, y0: 0, y1: BUS_H, stand: true, geo: (river ? 'boat' : o.k ? 'busF' : 'bus') + rnd.i(4) }, ramp: { a: 0, b: 5, y0: 0, y1: BUS_H, stand: true, ramp: true, geo: zi === 4 ? 'ramp4' : 'ramp' }, ball: { a: -.85, b: .85, y0: 0, y1: 1.9, geo: zi === 4 ? 'ball4' : 'ball1' }
  }[kind];
  const q = R.obsPool[T.geo] || (R.obsPool[T.geo] = []), m = q.pop() || mesh(OBS_GEO[T.geo]); m.rotation.set(0, 0, 0); m.scale.setScalar(1); m.visible = true; R.scene.add(m);
  const ob = { kind, lane, x: lane * LANE, s0: s, s, k: 0, m, ...T, ...o }; ob.s = obsPos(ob); G.obs.push(ob); return ob;
}
/* Oncoming things are a pure function of the runner's distance, so where you meet them is fixed and always fair. */
const obsPos = o => o.k ? o.s0 + o.k * clamp(o.s0 - G.dist, -25, 62) : o.s0;
function freeObs(o) { o.m.visible = false; R.scene.remove(o.m); (R.obsPool[o.geo] || (R.obsPool[o.geo] = [])).push(o.m); }
const addCoin = (lane, s, y = .95) => { if (G.coin.length < 215) G.coin.push({ x: lane * LANE, s, y }); };
const coinLine = (lane, s, n = 6, y) => { for (let i = 0; i < n; i++) addCoin(lane, s + i * 1.8, y); };
const coinArc = (lane, s, v) => { const w = v * .29; for (let i = -3; i <= 3; i++) addCoin(lane, s + i / 3 * w, .95 + 1.75 * (1 - (i / 3.2) ** 2)); };
function addPick(kind, lane, s, y = 1.15) { const g = new THREE.Group(), m = mesh(R.pickGeo[kind]), h = mesh(R.halo, GLOW, false); g.add(m, h); R.scene.add(g); G.picks.push({ kind, x: lane * LANE, s, y, g, m, h }); }

function generate() {
  const g = G.gen;
  while (g.s < G.dist + 175) {
    const near = Math.round(g.s / ZONE_LEN) * ZONE_LEN; /* keep the tunnels clear, coins only */
    if (near > 0 && g.s > near - 17 && g.s < near + 16) { const l = rnd.i(3) - 1; if (g.s < near + 8) coinLine(l, near - 9, 9); g.s = near + 24; continue; }
    const s = g.s, v = speedAt(s), d = clamp(s / 3600, 0, 1), gap = v * lerp(1.42, .92, d); let len = 0;
    const room = (Math.floor(s / ZONE_LEN) + 1) * ZONE_LEN - 18 - s, L = rnd.shuffle([-1, 0, 1]), q = rnd();
    let freeLane = null;
    if (q < .40 || room < 50) { freeLane = rowPattern(s, L, d, v); }
    else if (q < .66) { /* parked buses / moored boats, sometimes with a ramp up to the roof */
      const n = 1 + rnd.i(d > .25 ? 3 : 2), ramp = rnd() < .72, st = s + (ramp ? 5 : 0), total = n * BUS_LEN;
      if (st + total - s < room) {
        if (ramp) { addObs('ramp', L[0], s); for (let i = 0; i < 3; i++) addCoin(L[0], s + .8 + i * 1.7, .95 + i * .95); }
        for (let i = 0; i < n; i++) addObs('bus', L[0], st + i * BUS_LEN); if (ramp) coinLine(L[0], st + 1.5, Math.floor(total / 1.8) - 1, BUS_H + .95);
        const both = rnd() < .3 + d * .4; if (both) for (let i = 0; i < n; i++) addObs('bus', L[1], st + i * BUS_LEN); else if (rnd() < .6) addObs(rnd() < .5 ? 'low' : 'block', L[1], st + 4);
        if (n > 1 && rnd() < .35 + d * .5) { const lo = rnd() < .5; addObs(lo ? 'low' : 'high', L[2], st + total * .5); if (lo) coinArc(L[2], st + total * .5, v); else coinLine(L[2], st + total * .5 - 5, 6); } else coinLine(L[2], st + 2, 5);
        if (ramp && n > 1 && rnd() < .25) maybePick(L[0], st + total - 3, BUS_H + 1.15);
        len = st + total - s; freeLane = L[2];
      } else freeLane = rowPattern(s, L, d, v);
    } else if (q < .80 && s > 250) { /* oncoming bus */
      const k = .3 + d * .15, reach = 62 * k + BUS_LEN; if (reach < room) { addObs('bus', L[0], s + 4, { k, s0: s + 4 }); if (d > .35 && rnd() < .5) addObs('bus', L[1], s + 12, { k, s0: s + 12 }); else addObs(rnd.pick(['low', 'high', 'block']), L[1], s + 8); coinLine(L[2], s + 1, 7); len = reach * .62; freeLane = L[2]; } else freeLane = rowPattern(s, L, d, v);
    } else if (q < .90 && s > 400) { /* landslide: rolling rock or snowball */
      const n = d > .4 ? 2 : 1; for (let i = 0; i < n; i++) addObs('ball', L[i], s + 6 + i * 5, { k: .5, warn: true }); addObs(rnd() < .5 ? 'low' : 'high', L[2], s + 7 + (n - 1) * 3); len = 20; if (62 * .5 + 20 > room) len = room;
    } else { /* coin party */
      let l = L[0]; for (let i = 0; i < 4; i++) { coinLine(l, s + i * 9, 4); const m = clamp(l + (rnd() < .5 ? -1 : 1), -1, 1); l = m === l ? (l === 0 ? 1 : 0) : m; } len = 32;
      if (rnd() < .5) addObs(rnd.pick(['low', 'high']), L[1], s + 34);
    }
    if (freeLane !== null && s > g.pick) { const r = rnd(); maybePick(freeLane, s + len + gap * .5); g.pick = s + 170 + r * 150; }
    g.s = s + len + gap * (1 + rnd() * .22);
  }
}
function maybePick(lane, s, y) { const r = rnd(); addPick(r < .2 ? 'magnet' : r < .38 ? 'double' : r < .56 ? 'boots' : r < .76 ? 'glide' : r < .89 ? 'mani' : 'whistle', lane, s, y); }
function rowPattern(s, L, d, v) {
  const lowKind = () => zoneIdx(s) !== 0 && zoneIdx(s) !== 2 && rnd() < .25 ? 'goat' : 'low';
  const n = rnd() < .22 - d * .15 ? 1 : rnd() < .75 - d * .4 ? 2 : 3; let free = L[2];
  for (let i = 0; i < n; i++) { const pass = i === 2 || rnd() < .45, kind = pass ? (rnd() < .5 ? lowKind() : 'high') : 'block'; addObs(kind, L[i], s); if (i === 2) { free = L[2]; if (kind === 'high') coinLine(L[2], s - 5, 6); else coinArc(L[2], s, v); return free; } }
  if (rnd() < .75) coinLine(free, s - 5, 6); return free;
}

/* ---------- Actions ---------- */
function startRun() {
  for (const o of G.obs) freeObs(o); for (const p of G.picks) R.scene.remove(p.g);
  Object.assign(G, { state: 'run', dist: 0, t: 0, v: 13.5, score: 0, coins: 0, mult: baseMult(), fever: 0, obs: [], coin: [], picks: [], power: {}, inv: 0, stumble: 0, shake: 0, revives: 0, run: {}, gen: { s: 48, pick: 130 }, zone: 0, record: SAVE.best > 0, tut: -1, saved: false });
  Object.assign(P, { x: 0, y: 0, vy: 0, lane: 0, from: 0, ground: true, slide: 0, want: 0, lean: 0, fly: 0, scale: 1, spin: 0 }); Object.assign(Y, { gap: 6.5, want: 2.9, x: 1.55, t: 2.6 }); Object.assign(DOG, { t: 0, leave: 0 });
  resetWorld(); updateChunks(0); updateEnv(0, 9, R.L); rnd = RNG(Date.now()); R.hero.root.rotation.set(0, 0, 0); R.hero.spin.rotation.set(0, 0, 0);
  if (SAVE.runs === 0) { addObs('block', 0, 42); addObs('block', 1, 42); for (const l of [-1, 0, 1]) { addObs('low', l, 74); addObs('high', l, 106); } coinLine(-1, 38, 6); coinArc(0, 74, 14); coinLine(0, 101, 6); G.gen.s = 134; G.tut = 0; }
  if (SAVE.hero === 'dadi') callDog(true);
  AUDIO.fever = false; AUDIO.tempo = 104; AUDIO.start(); AUDIO.play('roar'); UI.zone(ZONES[0]);
}
function move(dir) {
  if (G.state !== 'run') return; const t = clamp(P.lane + dir, -1, 1); if (t === P.lane) { P.lean = dir * .5; return; }
  P.from = P.lane; P.lane = t; AUDIO.play('lane');
}
function jump() { if (G.state !== 'run' || P.fly > 0) return; if (P.ground) { P.vy = G.power.boots > 0 ? JUMP_BOOT : JUMP; P.ground = false; P.slide = 0; P.want = 0; AUDIO.play('jump'); stat('jump'); dust(4); } else P.want = .18; }
function slide() { if (G.state !== 'run' || P.fly > 0) return; if (!P.ground) { P.vy = Math.min(P.vy, -24); P.wantSlide = true; } else beginSlide(); }
function beginSlide() { P.slide = .68; P.wantSlide = false; AUDIO.play('slide'); stat('slide'); dust(5); }
function whistle() { if (G.state !== 'run' || DOG.t > 0 || G.fever < 0) return; if (SAVE.whistle < 1) { UI.toast('સીટી ખલાસ', 'રસ્તામાં શોધો અથવા દુકાનમાંથી લો'); AUDIO.play('no'); return; } SAVE.whistle--; save(); callDog(); }
function callDog(quiet) { DOG.t = 22; DOG.leave = 0; DOG.back = 9; DOG.x = P.x + 1.2; if (!quiet) { AUDIO.play('whistle'); setTimeout(() => AUDIO.play('bark'), 350); UI.toast('શેરુ આવ્યો!', 'એક ટક્કરથી બચાવશે'); } stat('dog'); }
function mast() { G.power.mast = powerTime('mast'); G.fever = 0; stat('mast'); AUDIO.play('mast'); AUDIO.fever = true; UI.mast(true); buzz(60); }
function take(p) {
  if (p.kind === 'mani') { SAVE.mani++; save(); AUDIO.play('gem'); UI.toast('હિમમણિ મળ્યો!', 'પકડાઓ ત્યારે ફરી દોડવા કામ આવે'); return; }
  if (p.kind === 'whistle') { SAVE.whistle++; save(); AUDIO.play('gem'); UI.toast('સીટી મળી!', 'બે વાર ટેપ કરો, શેરુ આવશે'); return; }
  G.power[p.kind] = powerTime(p.kind); stat('power'); AUDIO.play('power'); buzz(25); UI.toast(UPGRADES[p.kind].name, UPGRADES[p.kind].info);
  if (p.kind === 'glide') { P.fly = 1; P.ground = false; P.slide = 0; const n = Math.floor(G.power.glide * G.v / 2.1) - 8; let l = P.lane; for (let i = 0; i < Math.min(n, 110); i++) { if (i % 11 === 10) l = clamp(l + (rnd() < .5 ? -1 : 1) * (l === 0 ? 1 : l === 1 ? (rnd() < .5 ? 1 : -1) : 1), -1, 1); G.coin.length < 215 && G.coin.push({ x: l * LANE, s: G.dist + 20 + i * 2.1, y: FLY_Y + .8, air: 1 }); } }
}
const dust = n => burst(P.x, P.y + .1, G.dist, n, [zoneAt(G.dist).dust], 1.8, .12);
function burst(x, y, s, n, cols, pow = 5, size = .22) { for (let i = 0; i < n; i++) { const b = R.bitList[R.bitN = (R.bitN + 1) % 180]; Object.assign(b, { x: x + (Math.random() - .5) * .9, y: y + Math.random() * .4, z: -s + (Math.random() - .5), vx: (Math.random() - .5) * pow * 1.6, vy: Math.random() * pow + 1, vz: -Math.random() * pow * 1.6 - G.v * .35, life: .5 + Math.random() * .4, size: size * (.6 + Math.random() * .8), r: Math.random() * 6 }); R.bits.setColorAt(R.bitN, _c.set(cols[i % cols.length])); } R.bits.instanceColor.needsUpdate = true; }
function smash(o) { o.dead = 1; o.fly = { x: (Math.random() - .5) * 14, y: 9 + Math.random() * 6, z: -G.v - 10, r: (Math.random() - .5) * 9 }; G.shake = .28; AUDIO.play('smash'); buzz(30); burst(o.x, 1, o.s, 14, ['#ffd23f', '#ff7a1a', '#ffffff', '#e23d28']); G.score += 50 * G.mult; }
function hitSide(o) {
  if (G.power.mast > 0 || G.inv > 0) { smash(o); return; }
  const back = P.from; P.from = P.lane; P.lane = back === P.lane ? clamp(P.lane + (P.x < o.x ? -1 : 1), -1, 1) : back; trip();
}
function trip() { if (G.stumble > 0) { crash(null); return; } G.stumble = 6; Y.want = 3; Y.t = 4.5; G.shake = .25; AUDIO.play('bump'); setTimeout(() => AUDIO.play('roar'), 160); buzz([40, 30, 40]); P.trip = .4; UI.warn(); }
function crash(o) {
  if (G.power.mast > 0 || G.inv > 0) { if (o) smash(o); return; }
  if (DOG.t > 0) { if (o) smash(o); DOG.t = 0; DOG.leave = 1.2; G.inv = 1.6; AUDIO.play('bark'); UI.toast('શેરુએ બચાવી લીધા!', 'દોડતા રહો'); return; }
  G.state = 'caught'; G.ct = 0; G.shake = .5; G.v = 0; AUDIO.play('crash'); AUDIO.stop(); buzz([80, 40, 120]); burst(P.x, P.y + 1, G.dist + .4, 12, ['#ffffff', '#ffd23f']); G.asked = false; P.slide = 0;
}
function revive() { const c = 1 << G.revives; SAVE.mani -= c; save(); G.revives++; G.state = 'run'; G.inv = 2.6; G.stumble = 0; Y.want = 14; Y.gap = 3; for (const o of G.obs) if (!o.dead && o.s + o.b > G.dist - 1 && o.s + o.a < G.dist + 26) smash(o); P.y = Math.max(0, P.y); P.vy = 9; P.ground = false; P.x = P.lane * LANE; R.hero.root.rotation.set(0, 0, 0); AUDIO.start(); AUDIO.play('power'); }
function finish() {
  if (G.saved) return; G.saved = true; const sc = Math.floor(G.score); G.isBest = sc > SAVE.best; SAVE.coins += G.coins; SAVE.best = Math.max(SAVE.best, sc); SAVE.bestDist = Math.max(SAVE.bestDist, Math.floor(G.dist)); SAVE.runs++; save(); G.state = 'over'; if (G.isBest) AUDIO.play('win'); UI.result();
}

/* ---------- Physics ---------- */
const topOf = (o, s) => o.ramp ? BUS_H * clamp((s - o.s) / 5, 0, 1) : o.y1;
function floorAt(s) { let f = 0, on = null; for (const o of G.obs) if (o.stand && !o.dead && Math.abs(P.x - o.x) < 1.3 && s > o.s + o.a - .15 && s < o.s + o.b + .1) { const t = topOf(o, s); if (P.y >= t - .62 && t > f) { f = t; on = o; } } return [f, on]; }
function sim(dt) {
  G.t += dt; const base = speedAt(G.dist), tv = base * (G.power.mast > 0 ? 1.16 : 1) * (P.trip > 0 ? .8 : 1); G.v = damp(G.v, tv, 5, dt); if (P.trip > 0) P.trip -= dt;
  const s0 = G.dist, px = P.x; G.dist += G.v * dt; const dd = G.dist - s0; stat('dist', dd); G.score += dd * G.mult * (G.power.double > 0 ? 2 : 1);
  for (const k in G.power) if (G.power[k] > 0) { G.power[k] -= dt; if (G.power[k] <= 0) { if (k === 'mast') { AUDIO.fever = false; UI.mast(false); G.inv = 1; } if (k === 'glide') { P.fly = 0; P.vy = 0; G.inv = 1.5; } } }
  G.inv = Math.max(0, G.inv - dt); G.stumble = Math.max(0, G.stumble - dt); if (DOG.t > 0) { DOG.t -= dt; if (DOG.t <= 0) DOG.leave = 1.2; }
  /* sideways */
  const tx = P.lane * LANE, dx = tx - P.x, step = Math.min(8.2 + G.v * .07, 2.2 + Math.abs(dx) * 11) * dt; /* eases into the lane */ P.x = Math.abs(dx) <= step ? tx : P.x + Math.sign(dx) * step;
  /* up and down */
  if (P.fly > 0) { const n = Math.round(G.dist / ZONE_LEN) * ZONE_LEN, tun = n > 0 ? smooth(34, 16, Math.abs(G.dist - n)) : 0; P.y = damp(P.y, lerp(FLY_Y, 5.2, tun), 4, dt); P.ground = false; }
  else {
    const [f, on] = floorAt(G.dist); if (!P.ground) { P.vy -= GRAV * dt; P.y += P.vy * dt; if (P.y <= f && P.vy <= 0) { P.y = f; P.vy = 0; P.ground = true; dust(4); if (P.want > 0) jump(); else if (P.wantSlide) beginSlide(); P.wantSlide = false; } } else if (f > P.y) P.y = f; else if (P.y > f + .08) { P.ground = false; P.vy = 0; } else P.y = f;
    P.want = Math.max(0, P.want - dt); if (P.slide > 0) P.slide -= dt; if (on && P.ground && P.y > 2) stat('roof', dd);
  }
  /* obstacles */
  const h = P.slide > 0 ? .8 : 1.6;
  for (const o of G.obs) {
    if (o.k) o.s = obsPos(o); if (o.dead || o.pass || P.fly > 0) continue;
    const ins = G.dist > o.s + o.a - .28 && G.dist < o.s + o.b + .2; if (!ins) { o.was = false; continue; }
    const pen = 1.3 - Math.abs(P.x - o.x), top = topOf(o, G.dist), hitY = P.y < top - (o.stand ? .6 : .3) && P.y + h > o.y0;
    if (pen > 0 && hitY && !(o.ramp && top < .7)) { const side = o.was && 1.3 - Math.abs(px - o.x) <= 0; if (side) hitSide(o); else if (pen < .5 && Math.abs(P.lane * LANE - o.x) > 1) { o.pass = true; if (G.power.mast > 0 || G.inv > 0) smash(o); else trip(); } else crash(o); if (G.state !== 'run') return; if (side) P.x = px; }
    o.was = true;
  }
  /* coins and pick-ups */
  const mag = G.power.magnet > 0 || G.power.mast > 0, cy = P.y + .85;
  for (const c of G.coin) {
    if (c.got) continue; const ds = c.s - G.dist; if (ds > 16) continue;
    if (mag && ds > -2 && (!c.air || P.fly > 0)) c.pull = 1; if (c.pull) { const k = 1 - Math.exp(-11 * dt); c.x += (P.x - c.x) * k; c.y += (cy - c.y) * k; c.s += (G.dist + .5 - c.s) * k; }
    if (Math.abs(c.x - P.x) < 1.05 && Math.abs(c.s - G.dist) < 1 && Math.abs(c.y - cy) < 1.35) { c.got = 1; let n = 1; stat('coins'); if (SAVE.hero === 'bunty' && G.run.coins % 5 === 0) n = 2; G.coins += n; G.score += 5 * G.mult; AUDIO.play('coin'); if (!(G.power.mast > 0)) { G.fever += SAVE.hero === 'himu' ? 1.35 : 1; if (G.fever >= FEVER_MAX) mast(); } if (Math.random() < .5) burst(c.x, c.y, c.s, 2, ['#ffe25a', '#fff'], 2.5, .1); }
  }
  for (const p of G.picks) if (!p.got && Math.abs(p.x - P.x) < 1.15 && Math.abs(p.s - G.dist) < 1 && Math.abs(p.y - cy) < 1.6) { p.got = 1; take(p); }
  const lim = G.dist - 9; G.obs = G.obs.filter(o => o.s + o.b > lim && !(o.dead && o.gone) || (freeObs(o), false)); G.coin = G.coin.filter(c => !c.got && c.s > lim); G.picks = G.picks.filter(p => p.s > lim && !p.got || (R.scene.remove(p.g), false));
  /* yeti */
  if (Y.t > 0) { Y.t -= dt; if (Y.t <= 0) Y.want = 14; }
  Y.gap = damp(Y.gap, Y.want, Y.want > 5 ? .9 : 3.2, dt); Y.x = damp(Y.x, P.x * .74 + (P.x > .5 ? -1.55 : 1.55), 3, dt);
  const zi = Math.floor(G.dist / ZONE_LEN); if (zi !== G.zone) { G.zone = zi; UI.zone(ZONES[zi % ZONES.length]); stat('zone'); G.score += 250 * G.mult; }
  if (G.record && G.score > SAVE.best) { G.record = false; UI.toast('નવો રેકોર્ડ!', 'હવે રોકાતા નહીં'); AUDIO.play('win'); }
  AUDIO.tempo = 104 + Math.min(26, G.dist / 130); if (G.tut >= 0) { const T = [[14, 'swipe'], [52, 'up'], [84, 'down'], [118, null]]; if (G.tut < 4 && G.dist > T[G.tut][0]) { UI.hint(T[G.tut][1]); G.tut++; } }
  generate();
}

/* ---------- Drawing ---------- */
const _qa = new THREE.Quaternion(), _vs = new THREE.Vector3(), _vp = new THREE.Vector3(), camLook = new THREE.Vector3(0, 1, -8);
function animate(dt) {
  TIME.value += dt; const t = TIME.value, H = R.hero, run = G.state === 'run', menu = G.state === 'menu', d = G.dist, zone = zoneAt(d), n = Math.round(d / ZONE_LEN) * ZONE_LEN, inTun = n > 0 ? smooth(30, 14, Math.abs(d - n)) : 0;
  updateChunks(d); updateEnv(d, dt, R.L); BEND.value.x = damp(BEND.value.x, menu ? 0 : Math.sin(d * .006) * .0007, 1.5, dt); BEND.value.y = damp(BEND.value.y, menu ? .0003 : .00065, 2, dt);
  const raft = zone.mode === 'raft' && !menu && !(P.fly > 0), ski = zone.mode === 'ski' && !menu && !(P.fly > 0), roof = P.y > 2 && P.ground;
  GEAR.raft.visible = raft; GEAR.paddle.visible = raft && G.state !== 'caught'; GEAR.ski.visible = ski; GEAR.glider.visible = P.fly > 0; GEAR.magnet.visible = G.power.magnet > 0;
  P.scale = damp(P.scale, G.power.mast > 0 ? 1.6 : 1, 7, dt); const lift = raft ? .2 : 0, bob = raft && P.ground && !roof ? Math.sin(t * 5) * .06 - .04 : 0;
  if (menu) { H.root.position.set(0, 0, 0); H.root.scale.setScalar(1); H.root.rotation.set(0, Math.PI + Math.sin(t * .7) * .25, 0); H.spin.position.y = 0; pose(H, poseDance(t), 14, dt); R.yeti.root.visible = true; R.yeti.root.scale.setScalar(1.5); R.yeti.root.position.set(1.45, 0, -2.7); R.yeti.root.rotation.set(0, Math.PI + .25, 0); pose(R.yeti, poseDance(t, .5), 12, dt); R.dog.root.visible = true; R.dog.root.position.set(-1.05, 0, -.9); R.dog.root.rotation.y = Math.PI - .5; R.dog.root.position.y = Math.abs(Math.sin(t * 5.4)) * .16; R.dog.tail.rotation.z = Math.sin(t * 16) * .6; }
  else {
    H.root.position.set(P.x, P.y + bob, -d); H.root.scale.setScalar(P.scale); H.spin.position.y = lift;
    const lat = clamp((P.lane * LANE - P.x) / LANE, -1, 1); P.lean = damp(P.lean, lat, 12, dt);
    if (G.state === 'caught' || G.state === 'over') caughtScene(dt, t);
    else {
      H.root.rotation.set(raft && !P.ground ? clamp(P.vy * .018, -.25, .25) : 0, -P.lean * .5, raft || ski ? -P.lean * .3 : -P.lean * .22);
      P.ph += G.v * dt * (G.power.mast > 0 ? .62 : .82); let ps, k = 20; const s = Math.sin(P.ph * .5);
      if (P.fly > 0) ps = POSES.glide; else if (P.slide > 0) { ps = raft || ski ? POSES.crouch : POSES.tuck; k = 26; } else if (!P.ground) ps = P.vy > 0 ? POSES.jump : POSES.fall; else if (raft) ps = { torso: [-.4, s * .4, 0], head: [.35], aL: [1.1 + s * .4, 0, -.2], aR: [1.1 - s * .4, 0, .2], eL: .7, eR: .7, lL: [.95, 0, -.16], lR: [.95, 0, .16], kL: -1.5, kR: -1.5, y: .52 }; else if (ski) ps = POSES.ski; else ps = poseRun(H, P.ph, 1, .16 + G.v * .004);
      pose(H, ps, k, dt); GEAR.paddle.rotation.z = 1.2 + s * .7;
      const roll = P.slide > 0 && !raft && !ski ? (1 - P.slide / .68) * TAU * 1.0 : 0; H.spin.rotation.x = -roll; if (roll) { const c = .42; H.spin.position.y = lift + c - Math.cos(roll) * c + .02; H.spin.position.z = -Math.sin(roll) * c * -1; } else H.spin.position.z = 0;
      H.root.visible = !(G.inv > 0 && !(G.power.mast > 0) && Math.sin(t * 40) > .3);
      if (P.ground && !(P.slide > 0) && Math.random() < dt * (raft || ski ? 26 : 9)) burst(P.x + (raft ? (Math.random() < .5 ? -.8 : .8) : 0), P.y + .05, d - .7, 1, [zone.dust], 1.4, raft ? .16 : .11);
      if (G.power.mast > 0) burst(P.x, P.y + 1, d - .8, 1, [['#ff4e3a', '#ffd23f', '#22c55e', '#1fa3d8', '#c04bff'][Math.floor(t * 14) % 5]], 1.6, .26);
    }
    const yr = R.yeti; if (run) { yr.root.scale.setScalar(1.28); yr.root.visible = Y.gap < 10; const wet = zoneAt(d - Y.gap).mode === 'raft'; yr.root.position.set(Y.x, wet ? -1.1 : 0, -d + Y.gap); yr.root.rotation.set(0, 0, 0); Y.ph += G.v * dt * .55; const p = poseRun(yr, Y.ph, 1, .3); p.aL = [2.0 + Math.sin(Y.ph) * .5, 0, -.3]; p.aR = [2.0 - Math.sin(Y.ph) * .5, 0, .3]; p.eL = p.eR = .5; pose(yr, p, 18, dt); }
    const D = R.dog; D.root.visible = DOG.t > 0 || DOG.leave > 0; if (D.root.visible) { DOG.back = damp(DOG.back || 0, DOG.leave > 0 ? -14 : -.5, 4, dt); if (DOG.leave > 0) DOG.leave -= dt; DOG.x = damp(DOG.x, P.x + (P.lane === 1 ? -1.15 : 1.15), 9, dt); DOG.y = damp(DOG.y, P.y, 13, dt); DOG.ph += G.v * dt * 1.1; D.root.rotation.y = 0; D.root.position.set(DOG.x, DOG.y + Math.abs(Math.sin(DOG.ph * .5)) * .14, -d + DOG.back); D.run(DOG.ph); }
  }
  for (const o of G.obs) { if (o.fly) { const f = o.fly; f.y -= 26 * dt; o.m.position.x += f.x * dt; o.m.position.y += f.y * dt; o.m.position.z += f.z * dt; o.m.rotation.x += f.r * dt; o.m.rotation.z += f.r * .7 * dt; if (o.m.position.y < -14) o.gone = 1; continue; } const river = zoneIdx(o.s0) === 2; o.m.position.set(o.x, (river && o.geo !== 'ramp' && o.kind !== 'high' ? Math.sin(t * 2 + o.s0) * .05 : 0) + (o.kind === 'ball' ? .98 : 0), -o.s); if (o.kind === 'ball') { o.m.rotation.x = (o.s0 - d) * -.5; if (o.warn && o.s - d < 58) { o.warn = false; UI.warnLane(o.lane); } } }
  let i = 0; _qa.setFromEuler(_e.set(0, t * 4.2, 0)); _vs.set(1, 1, 1); for (const c of G.coin) if (!c.got) { _m.compose(_vp.set(c.x, c.y + Math.sin(t * 4 + c.s) * .05, -c.s), _qa, _vs); R.coins.setMatrixAt(i++, _m); if (i > 219) break; } R.coins.count = i; R.coins.instanceMatrix.needsUpdate = true;
  for (const p of G.picks) { p.g.position.set(p.x, p.y + Math.sin(t * 3 + p.s) * .12, -p.s); p.m.rotation.y = Math.sin(t * 2) * .7; p.h.rotation.z = t; p.h.scale.setScalar(1 + Math.sin(t * 6) * .07); }
  R.bitList.forEach((b, j) => { if (b.life > 0) { b.life -= dt; b.vy -= 15 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.r += dt * 8; const s = b.life > 0 ? b.size * Math.min(1, b.life * 3) : 0; _m.compose(_vp.set(b.x, b.y, b.z), _q.setFromEuler(_e.set(b.r, b.r * .7, 0)), _vs.setScalar(s)); R.bits.setMatrixAt(j, _m); } else if (!b.off) { _m.makeScale(0, 0, 0); R.bits.setMatrixAt(j, _m); } b.off = !(b.life > 0); }); R.bits.instanceMatrix.needsUpdate = true;
  /* camera */
  const C = R.cam, wide = C.aspect > 1; let cx, cyy, cz, lx, ly, lz, k = 9;
  if (menu) { const p = wide ? 0 : .55; cx = Math.sin(t * .22) * .5 + .3; cyy = 1.7; cz = wide ? 5.0 : 6.2; lx = wide ? -1.3 : .3; ly = 1.35 - p; lz = 0; if (UI.sheet && !wide) { cz = 7; ly = -.35; } k = 4; }
  else if (!run && G.state !== 'pause') { cx = P.x * .6 + Math.sin(t * .4) * 1.4; cyy = P.y + 2.6; cz = -d + (wide ? 8 : 10); lx = P.x * .85; ly = P.y + (wide ? 1.9 : -.9); lz = -d - .5; k = 3.4; }
  else { cx = P.x * .74; cyy = P.y * (P.ground ? .86 : .5) + 4.5 + (P.scale - 1) * 1.6; if (P.fly > 0) cyy = P.y + 3.1; cyy = lerp(cyy, Math.min(cyy, 7.6), inTun); cz = -d + 6.5 + (P.scale - 1) * 1.8; lx = P.x * .8; ly = P.y * .72 + 1.25; lz = -d - 8; }
  if (R.snap) k = 1e4; const pz = C.position.z; C.position.x = damp(C.position.x, cx, k, dt); C.position.y = damp(C.position.y, cyy, run ? 7 : k, dt); C.position.z = run && Math.abs(pz + (G.lastD || 0) - 6.5) < 3 ? damp(pz - (d - (G.lastD || 0)), cz, 8, dt) : damp(pz, cz, Math.max(k, run ? 12 : 0), dt); G.lastD = d;
  camLook.x = damp(camLook.x, lx, k, dt); camLook.y = damp(camLook.y, ly, k, dt); camLook.z = run ? lz : damp(camLook.z, lz, k * 1.6, dt); R.snap = false;
  const sh = G.shake > 0 ? G.shake : 0; G.shake = Math.max(0, G.shake - dt); C.position.x += (Math.random() - .5) * sh * .7; C.position.y += (Math.random() - .5) * sh * .7; C.lookAt(camLook);
  const fov = R.baseFov + (run ? (G.v - 13) * .35 + (G.power.mast > 0 ? 7 : 0) : menu ? -14 : -8); if (Math.abs(C.fov - fov) > .05) { C.fov = damp(C.fov, fov, 4, dt); C.updateProjectionMatrix(); }
  WORLD.back.position.set(C.position.x * .9, 0, C.position.z); WORLD.clouds.rotation.y = t * .004;
  R.sun.position.set(P.x * .5 - 13, 27, -d + 4); R.sun.target.position.set(P.x * .5, 0, -d - 9); 
  R.blob.visible = !R.sun.castShadow; R.blob.position.set(menu ? 0 : P.x, (P.y > 2 && P.ground ? P.y : 0) + .04, -d);
  const A = R.amb, am = zone.amb; A.visible = !!am && !inTun; if (A.visible) { A.material.color.set(am); const snow = zone.mode === 'ski', petal = zone.name === ZONES[3].name; A.material.size = snow ? .22 : petal ? .2 : .11; const p = A.geometry.attributes.position; for (let j = 0; j < p.count; j++) { let y = p.getY(j) - dt * (snow ? 3.4 : petal ? 1.1 : .25), x = p.getX(j) + Math.sin(t + j) * dt * .9, z = p.getZ(j); if (y < 0) y += 16; const rel = z - C.position.z; if (rel > 3) z -= 50 * Math.ceil((rel - 3) / 50); else if (rel < -47) z += 50 * Math.ceil((-47 - rel) / 50); p.setXYZ(j, x, y, z); } p.needsUpdate = true; }
}
function caughtScene(dt, t) {
  G.ct += dt; const H = R.hero, yr = R.yeti, a = smooth(.55, 1.05, G.ct), d = G.dist; H.root.visible = true; yr.root.visible = true; P.y = Math.max(0, P.y - dt * 7 * (P.y > 2.3 ? 0 : 1)); H.spin.rotation.x = 0; H.spin.position.z = 0;
  const base = P.y; Y.gap = damp(Y.gap, .9, 6, dt); Y.x = damp(Y.x, P.x, 6, dt); yr.root.position.set(Y.x, base + a * Math.abs(Math.sin(t * 5.4)) * .15, -d + Y.gap); yr.root.rotation.set(0, a * Math.PI, 0);
  if (a < 1) { pose(H, { ...POSES.caught, y: .45 }, 12, dt); H.root.rotation.set(.5 * (1 - a), 0, 0); }
  H.root.position.set(lerp(P.x, Y.x, a), lerp(base, base + 2.3, a) + a * Math.abs(Math.sin(t * 5.4)) * .15, lerp(-d + .3, -d + Y.gap, a)); H.root.rotation.y = a * Math.PI; H.root.scale.setScalar(1);
  if (a > 0) { pose(H, { ...POSES.caught, lL: [1.2 + Math.sin(t * 9) * .5], lR: [1.2 - Math.sin(t * 9) * .5], kL: -1, kR: -1, y: .5 }, 12, dt); const p = poseDance(t); p.aL = [2.9, 0, -.25]; p.aR = [2.9, 0, .25]; p.eL = p.eR = .1; pose(yr, p, 12, dt); GEAR.raft.visible = GEAR.ski.visible = false; }
  if (G.state === 'caught' && G.ct > 1.5 && !G.asked) { G.asked = true; if (SAVE.mani >= (1 << G.revives) && G.revives < 4) UI.askRevive(1 << G.revives); else finish(); }
}
function toMenu() { for (const o of G.obs) freeObs(o); for (const p of G.picks) R.scene.remove(p.g); Object.assign(G, { state: 'menu', dist: 0, obs: [], coin: [], picks: [], power: {}, inv: 0 }); Object.assign(P, { x: 0, y: 0, fly: 0, scale: 1, slide: 0, ground: true }); R.hero.spin.rotation.set(0, 0, 0); R.hero.root.visible = true; resetWorld(); updateEnv(0, 9, R.L); R.snap = true; AUDIO.start(); AUDIO.fever = false; AUDIO.tempo = 100; UI.menu(); }

/* ---------- Loop, with a step down in quality on slower phones ---------- */
let last = 0, slow = 0, frames = 0;
function step(dt) { if (G.state === 'run') { const n = Math.ceil(dt / .011); for (let i = 0; i < n && G.state === 'run'; i++) sim(dt / n); } if (G.state !== 'pause') animate(dt); UI.hud(dt); }
function loop(now) {
  requestAnimationFrame(loop); if (window.__manual) return; const raw = (now - last) / 1000; last = now; const dt = Math.min(.05, raw); step(dt); R.r.render(R.scene, R.cam);
  if (raw < .3 && G.state === 'run' && ++frames > 40) { slow = damp(slow, raw, 1.2, raw); if (slow > .0235) { slow = .012; frames = 0; if (R.pr > 1.3) { R.pr = 1.25; resize(); } else if (R.sun.castShadow) R.sun.castShadow = false; else if (R.pr > .9) { R.pr = .85; resize(); } } }
}
