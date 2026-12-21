import * as THREE from 'three';
import { S, NAMES, COMM, COLOR_WORDS } from './i18n.js';
import { CITIES, KITE_TYPES, MANJOS, FIRKIS, DECOR, FOODS, KITE_COLORS, PATTERNS, PATTERN_NAMES, STICKERS, STORY, DAILY_POOL } from './data.js';
import * as A from './audio.js';
import { C, N, SIZE, FLOOR, rng, buildArea, makePerson, animPerson, makeKite, redrawKite, randomDesign, makeString, updateString, mat, drawKiteTex } from './world.js';

// ============ save ============
const KEY = 'kaaipoche3d_v1';
const DEF = () => ({
  lang: 0, coins: 150, owned: { kite: ['saadi'], manjo: ['saado'], firki: ['nani'], decor: [] },
  eq: { kite: 'saadi', manjo: 'saado', firki: 'nani' }, spare: 6, tape: 2, tukkal: 2, vaas: false, katar: false,
  design: { c1: 0xff5fa2, c2: 0xffd23f, pattern: 'adhi', name: '', sticker: '⭐' }, kinna: 0.85, manjoBonus: 0, kiteHP: 100,
  stats: { cut: 0, loot: 0, bird: 0, launch: 0, garba: 0, tukkal: 0, dada: 0, manjo: 0, design: 0, eat: 0, visit_srt: 0, visit_vdr: 0 },
  today: {}, story: {}, daily: null, album: {}, day: 1, time: 7 * 60, city: 0, area: 0, dadaLvl: 1, dadaBeatDay: 0,
  gfx: 1, sound: true, vib: true, energy: 100, lastChikki: -999, music: 0.5,
});
let SV = DEF();
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) SV = Object.assign(DEF(), s); } catch (e) { }
// Unlimited mode (user's choice): everything owned, money/kites/string never run out
SV.coins = 999999; SV.spare = 999; SV.tape = 999; SV.tukkal = 999; SV.vaas = true; SV.katar = true;
SV.owned = { kite: KITE_TYPES.map(k => k.id), manjo: MANJOS.map(k => k.id), firki: FIRKIS.map(k => k.id), decor: DECOR.map(d => d.id) };
if (!SV.unl) { SV.unl = 1; SV.eq.manjo = 'loh'; SV.eq.firki = 'anant'; }
let saveTimer = 0;
function persist() { try { localStorage.setItem(KEY, JSON.stringify(SV)); } catch (e) { } }

const t = k => (S[k] ? S[k][SV.lang] : k);
const tl = arr => arr[SV.lang];
const fmtTime = m => { m = ((m % 1440) + 1440) % 1440; let h = m / 60 | 0, mm = m % 60 | 0; const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${String(mm).padStart(2, '0')} ${ap}`; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const $ = id => document.getElementById(id);
const R = Math.random;
const pick = a => a[(R() * a.length) | 0];
const realDay = (() => { const d = new Date(); return d.getMonth() === 0 && (d.getDate() === 14 || d.getDate() === 15); })();

// ============ renderer ============
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: SV.gfx > 0, powerPreference: 'high-performance', preserveDrawingBuffer: false });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 2200);
scene.fog = new THREE.Fog(0xbfe3ff, 120, 900);
const hemi = new THREE.HemisphereLight(0xdfefff, 0x8a7560, 0.9); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 1.6); scene.add(sun); scene.add(sun.target);
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 200 });
sun.shadow.bias = -0.0008;
function applyGfx() {
  const q = SV.gfx;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 0 ? 1 : q === 1 ? 1.5 : 2));
  renderer.shadowMap.enabled = q === 2; sun.castShadow = q === 2;
  scene.fog.far = q === 0 ? 500 : 900;
  resize();
}
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  $('rotate').classList.toggle('hide', w >= h);
}
addEventListener('resize', resize);

// sky dome
const skyGeo = new THREE.SphereGeometry(1800, 24, 12);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color(0x4fa3ff) }, bot: { value: new THREE.Color(0xcfe9ff) }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color(0xfff2cc) } },
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol; varying vec3 vP; void main(){ float h = clamp(vP.y*1.6,0.0,1.0); vec3 c = mix(bot, top, h); float s = max(dot(vP, sunDir),0.0); c += sunCol*pow(s,180.0)*1.2 + sunCol*pow(s,8.0)*0.25; gl_FragColor = vec4(c,1.0); }',
});
const sky = new THREE.Mesh(skyGeo, skyMat); scene.add(sky);
// stars
const starGeo = new THREE.BufferGeometry(); { const a = []; for (let i = 0; i < 500; i++) { const th = R() * Math.PI * 2, ph = R() * 1.3; a.push(Math.cos(th) * Math.sin(ph) * 500, Math.cos(ph) * 500, Math.sin(th) * Math.sin(ph) * 500); } starGeo.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); }
const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false });
const stars = new THREE.Points(starGeo, starMat); scene.add(stars);

// sprites
const spriteCache = {};
function emojiTex(e, bg) {
  const k = e + (bg || ''); if (spriteCache[k]) return spriteCache[k];
  const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.beginPath(); g.arc(48, 48, 44, 0, 7); g.fill(); }
  g.font = '64px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 48, 54);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; spriteCache[k] = tx; return tx;
}
function sprite(e, size = 1, bg = null, onTop = true) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex(e, bg), depthTest: !onTop, transparent: true, fog: false }));
  s.scale.setScalar(size); s.renderOrder = onTop ? 10 : 0; return s;
}
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,220,150,1)'); gr.addColorStop(0.35, 'rgba(255,150,40,0.7)'); gr.addColorStop(1, 'rgba(255,120,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();

// ============ game state ============
const G = {
  mode: 'title', paused: true, area: null, areaGroup: null, dyn: new THREE.Group(), tm: 0,
  wind: { dir: 0.7, s: 0.5, gust: 0, calm: 0, nextEvt: 40 },
  flyers: [], free: [], loots: [], kids: [], birds: [], hurt: [], tukkals: [], fireworks: [], crowd: [], dancers: [],
  pech: null, slow: 0, slowTarget: null, timeScale: 1, photo: false, act: null, banners: [],
  nextAiCut: 30, nextFirework: 0, nextFriendLine: 25, phaseFlags: {}, duel: null, two: null,
};
scene.add(G.dyn);
const P = { p: new THREE.Vector3(), vy: 0, yaw: 0, state: 'walk', onGround: true, wall: null, climbTop: 0, climbDir: [0, 0], carrying: null, person: null, speed: 0 };
const cam = { kite: false, kYaw: 0, kPitch: 0.2, kIdle: 0, yaw: 0, pitch: 0.28, dist: 6, pos: new THREE.Vector3(), look: new THREE.Vector3() };
let myKite = null; // kite state when flying

// ============ input ============
const input = { jx: 0, jy: 0, j2x: 0, j2y: 0, pull: false, slack: false, pull2: false, slack2: false, keys: {} };
function joystick(el, cb) {
  const knob = el.querySelector('.knob'); let id = null, cx = 0, cy = 0; const rad = 46;
  el.addEventListener('pointerdown', e => { id = e.pointerId; el.setPointerCapture(id); const r = el.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; move(e); A.initAudio(); });
  const move = e => { if (e.pointerId !== id) return; let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy); if (d > rad) { dx *= rad / d; dy *= rad / d; } knob.style.transform = `translate(${dx}px,${dy}px)`; cb(dx / rad, dy / rad); };
  el.addEventListener('pointermove', move);
  const end = e => { if (e.pointerId !== id) return; id = null; knob.style.transform = ''; cb(0, 0); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
joystick($('joyL'), (x, y) => { input.jx = x; input.jy = y; });
joystick($('joyR'), (x, y) => { input.j2x = x; input.j2y = y; });
function hold(id, key) {
  const el = $(id);
  el.addEventListener('pointerdown', e => { e.preventDefault(); input[key] = true; el.classList.add('on'); A.initAudio(); });
  const up = () => { input[key] = false; el.classList.remove('on'); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
}
hold('bPull', 'pull'); hold('bSlack', 'slack'); hold('bPull1', 'pull'); hold('bSlack1', 'slack'); hold('bPull2', 'pull2'); hold('bSlack2', 'slack2');
function tap(id, fn) { $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); A.initAudio(); fn(); }); }
// camera look drag
{
  const z = $('look'); let id = null, lx = 0, ly = 0;
  z.addEventListener('pointerdown', e => { id = e.pointerId; lx = e.clientX; ly = e.clientY; z.setPointerCapture(id); A.initAudio(); });
  z.addEventListener('pointermove', e => { if (e.pointerId !== id) return; if (cam.kite) { cam.kYaw -= (e.clientX - lx) * 0.008; cam.kPitch = clamp(cam.kPitch + (e.clientY - ly) * 0.006, -1.2, 1.3); cam.kIdle = 0; lx = e.clientX; ly = e.clientY; return; } cam.yaw -= (e.clientX - lx) * 0.006; cam.pitch = clamp(cam.pitch + (e.clientY - ly) * 0.004, -0.2, 1.2); lx = e.clientX; ly = e.clientY; });
  const end = e => { if (e.pointerId === id) id = null; };
  z.addEventListener('pointerup', end); z.addEventListener('pointercancel', end);
}
addEventListener('keydown', e => {
  input.keys[e.code] = true;
  if (G.paused) { if (e.code === 'Escape' && !$('modal').classList.contains('hide') && G.mode !== 'title') closeModal(); return; }
  if (e.code === 'Space') doJump(); if (e.code === 'KeyF') doLaunch(); if (e.code === 'KeyR') doReel(); if (e.code === 'KeyV') toggleKiteCam();
  if (e.code === 'KeyE') doAct(); if (e.code === 'KeyG') doLoot(); if (e.code === 'KeyT') doTukkal();
  if (e.code === 'KeyM') openMap(); if (e.code === 'Escape') openMenu();
});
addEventListener('keyup', e => { input.keys[e.code] = false; });
function keyAxes() {
  const k = input.keys; let x = 0, y = 0;
  if (k.KeyA || k.ArrowLeft) x -= 1; if (k.KeyD || k.ArrowRight) x += 1; if (k.KeyW || k.ArrowUp) y -= 1; if (k.KeyS || k.ArrowDown) y += 1;
  return [x, y];
}

// ============ UI helpers ============
function banner(text, dur = 2.2, cls = '') {
  const b = $('banner'); b.textContent = text; b.className = 'show ' + cls; clearTimeout(b._t);
  b._t = setTimeout(() => b.className = '', dur * 1000);
}
let commQ = [];
function comm(text) { const el = $('comm'); el.textContent = text; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 3800); }
function chat(text) { const el = $('chat'); el.textContent = text; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 4200); }
function vib(ms) { if (SV.vib && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { } }
function addCoins(n, why) {
  let m = 1; if (realDay) m *= 3;
  n = Math.round(n * m); SV.coins += n; A.sfx.coin();
  const f = document.createElement('div'); f.className = 'coinfly'; f.textContent = `+${n} 🪙`; $('hud').appendChild(f); setTimeout(() => f.remove(), 1200);
}
function stat(k, n = 1) {
  SV.stats[k] = (SV.stats[k] || 0) + n; SV.today[k] = (SV.today[k] || 0) + n;
  checkMissions();
}
function checkMissions() {
  for (const m of STORY) {
    if (SV.story[m.id]) continue;
    if ((SV.stats[m.need[0]] || 0) >= m.need[1]) { SV.story[m.id] = 1; SV.coins += m.coins; setTimeout(() => { banner(t('missionDone') + tl(m.t) + ` +${m.coins}🪙`, 3, 'gold'); A.sfx.good(); }, 600); }
  }
  if (SV.daily) for (const d of SV.daily) {
    if (d.done) continue;
    if ((SV.today[d.k] || 0) >= d.n) { d.done = 1; SV.coins += d.coins; setTimeout(() => { banner('✅ ' + tl(d.t).replace('{n}', d.n) + ` +${d.coins}🪙`, 3, 'gold'); A.sfx.good(); }, 1400); }
  }
}
function newDaily() {
  const pool = DAILY_POOL.slice(); const out = [];
  while (out.length < 3) { const i = (R() * pool.length) | 0; const d = pool.splice(i, 1)[0]; if (out.some(o => o.k === d.k)) continue; out.push({ ...d, done: 0 }); }
  SV.daily = out; SV.today = {};
}
if (!SV.daily) newDaily();

// ============ world loading ============
function curCity() { return CITIES[SV.city]; }
function curArea() { return curCity().areas[SV.area]; }
const homeDecor = new THREE.Group();
let family = {};
function loadArea() {
  // clear
  if (G.areaGroup) { scene.remove(G.areaGroup); G.areaGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  clearDyn();
  const city = curCity(), area = curArea();
  G.area = buildArea(city, area);
  G.areaGroup = G.area.group; scene.add(G.areaGroup);
  if (city.id === 'srt') stat('visit_srt', 0) || (SV.stats.visit_srt = 1);
  if (city.id === 'vdr') SV.stats.visit_vdr = 1;
  checkMissions();
  // player
  const h = G.area.home;
  P.p.set(h[0], h[2], h[1] + 0.6); P.vy = 0; P.state = 'walk'; P.carrying = null;
  if (!P.person) { P.person = makePerson({ shirt: 0xff7b00, pants: 0x1d3557, skin: 0xc68642, cap: 0xffffff, hair: 0x111111 }); scene.add(P.person.root); }
  cam.yaw = Math.PI * 0.25 + G.wind.dir;
  // family on the home roof
  family = {};
  family.ba = makePerson({ shirt: 0xf1faee, skirt: 0xf1faee, dupatta: 0xe9e2d0, hair: 0xbbbbbb, bun: true, skin: 0xb07a4f, scale: 0.92 });
  family.ba.root.position.set(h[0] - 1.2, h[2], h[1] - 1.1); family.ba.root.rotation.y = 0.6;
  family.papa = makePerson({ shirt: 0xffffff, pants: 0xe9e2d0, hair: 0x333333, skin: 0xb98250, glasses: true });
  family.papa.root.position.set(h[0] + 1.3, h[2], h[1] - 1.0); family.papa.root.rotation.y = -0.4;
  family.bro = makePerson({ shirt: 0x06d6a0, pants: 0x264653, skin: 0xc68642, scale: 0.68 });
  family.bro.root.position.set(h[0] + 1.2, h[2], h[1] + 1.2);
  family.friend = makePerson({ shirt: 0xe63946, pants: 0x2b2d42, skin: 0xa86b3c, hair: 0x241a12 });
  family.friend.root.position.set(h[0] - 0.8, h[2], h[1] + 1.4);
  for (const k in family) G.dyn.add(family[k].root);
  family.friend.pos = family.friend.root.position;
  buildDecor();
  // crowd watchers on nearby roofs
  const r2 = rng(curArea().seed);
  const nCrowd = [3, 6, 9][SV.gfx];
  for (let i = 0; i < nCrowd; i++) {
    const roof = G.area.randomRoof(r2, h[0], h[1], 8, 40);
    const woman = r2() < 0.45;
    const pp = makePerson({ shirt: KITE_COLORS[(r2() * 8) | 0][1], pants: 0x333344, skirt: woman ? KITE_COLORS[(r2() * 8) | 0][1] : null, dupatta: woman ? 0xffd166 : null, hair: 0x1b1b1b, bun: woman, skin: [0xc68642, 0xa86b3c, 0x8d5524][(r2() * 3) | 0], cap: !woman && r2() < 0.4 ? 0xffffff : null, scale: r2() < 0.3 ? 0.7 : 1 });
    pp.root.position.set(roof.x + (r2() - 0.5) * 2.4, roof.h, roof.z + (r2() - 0.5) * 2.4);
    pp.root.rotation.y = r2() * 6.3; G.dyn.add(pp.root);
    G.crowd.push({ p: pp, cheer: 0 });
  }
  // stall markers
  for (const s of G.area.stalls) {
    const sp = sprite(s.kind === 'food' ? '🍽️' : s.kind === 'kite' ? '🪁' : '🕊️', 1.4, 'rgba(255,255,255,.85)', false);
    sp.position.set(s.x, 3.4, s.z); G.dyn.add(sp);
  }
  // birds
  for (let i = 0; i < 16; i++) spawnBird();
  // background sky kites
  buildSkyKites();
  buildClouds();
  buildTraffic();
  // dada
  G.flyers = []; G.nextSpawn = 0;
  minimapBg = G.area.minimap;
  $('areaName').textContent = tl(area.name) + ', ' + tl(city.name);
}
function clearDyn() {
  for (const f of G.flyers) removeFlyer(f, true);
  G.flyers = []; G.free.forEach(f => G.dyn.remove(f.mesh, f.trail)); G.free = [];
  G.loots.forEach(l => G.dyn.remove(l.mesh, l.mark)); G.loots = [];
  G.kids.forEach(k => G.dyn.remove(k.p.root)); G.kids = [];
  G.birds = []; G.hurt = []; G.tukkals = []; G.fireworks = []; G.crowd = []; G.dancers = []; G.pech = null;
  while (G.dyn.children.length) G.dyn.remove(G.dyn.children[0]);
  if (myKite) { endFly(true); }
}

function buildDecor() {
  homeDecor.clear();
  const h = G.area.home; const [x, z, y] = [h[0], h[1], h[2]];
  const d = SV.owned.decor;
  if (d.includes('lights')) {
    const pts = []; for (let i = 0; i <= 24; i++) { const a = i / 24; pts.push(new THREE.Vector3(x - 1.9 + a * 3.8, y + 2.3 - Math.sin(a * Math.PI) * 0.4, z - 1.9)); }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x333333 })); homeDecor.add(line);
    for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: [0xff4d6d, 0xffd23f, 0x4cc9f0, 0x80ed99][i % 4], transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.position.copy(pts[i * 2]); s.scale.setScalar(0.5); s.userData.light = true; homeDecor.add(s); }
    for (const sx of [-1.9, 1.9]) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4), mat(0x555555)); pole.position.set(x + sx, y + 1.2, z - 1.9); homeDecor.add(pole); }
  }
  if (d.includes('toran')) {
    for (let i = 0; i < 9; i++) { const tri = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.35, 3), mat(i % 2 ? 0x2a9d8f : 0xf77f00)); tri.rotation.x = Math.PI; tri.position.set(x - 1.8 + i * 0.45, y + 0.4, z + 1.95); homeDecor.add(tri); }
  }
  if (d.includes('umbrella')) {
    const u = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.5, 10), mat(0xe63946)); u.position.set(x - 1.2, y + 2.3, z - 1.0); homeDecor.add(u);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3), mat(0xdddddd)); pole.position.set(x - 1.2, y + 1.15, z - 1.0); homeDecor.add(pole);
  }
  if (d.includes('gadla')) { const g = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.15, 1.1), mat(0x9d4edd)); g.position.set(x - 1.2, y + 0.08, z - 1.1); homeDecor.add(g); }
  if (d.includes('speaker')) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 0.45), mat(0x111111)); s.position.set(x + 1.6, y + 0.4, z + 0.2); homeDecor.add(s); const c = new THREE.Mesh(new THREE.CircleGeometry(0.17, 12), mat(0x555555)); c.position.set(x + 1.6, y + 0.5, z + 0.43); homeDecor.add(c); }
  if (d.includes('flags')) {
    for (let i = 0; i < 8; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ color: KITE_COLORS[i % 8][1], side: THREE.DoubleSide })); f.rotation.z = Math.PI / 4; f.position.set(x + 1.95, y + 1.8 - Math.sin(i / 7 * Math.PI) * 0.3, z - 1.8 + i * 0.5); f.rotation.y = Math.PI / 2; homeDecor.add(f); }
  }
  G.dyn.add(homeDecor);
}

// traffic on the ring road: rickshaws, cars and scooters
let traffic = [];
function vehicle(kind) {
  const g = new THREE.Group(); const B = (w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  const wheel = (x, z, r) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.2, 10), mat(0x111111)); w.rotation.z = Math.PI / 2; w.position.set(x, r, z); g.add(w); };
  if (kind === 'rick') { B(1.3, 0.7, 2.4, 0, 0.75, 0, 0x2a9d48); B(1.35, 0.9, 1.8, 0, 1.55, -0.2, 0xffd23f); B(1.1, 0.6, 0.05, 0, 1.4, 0.75, 0x9fd3ff); wheel(0, 1.0, 0.3); wheel(-0.6, -0.8, 0.3); wheel(0.6, -0.8, 0.3); }
  else if (kind === 'car') { const c = pick([0xffffff, 0xc0c0c0, 0xe63946, 0x1d3557, 0x222222]); B(1.8, 0.7, 4.0, 0, 0.65, 0, c); B(1.6, 0.6, 2.1, 0, 1.3, -0.2, c); B(1.5, 0.45, 0.05, 0, 1.3, 0.86, 0x9fd3ff); for (const [x, z] of [[-0.85, 1.3], [0.85, 1.3], [-0.85, -1.3], [0.85, -1.3]]) wheel(x, z, 0.35); }
  else { B(0.5, 0.5, 1.6, 0, 0.7, 0, pick([0xe63946, 0x3a86ff, 0x222222, 0xffffff])); wheel(0, 0.6, 0.28); wheel(0, -0.6, 0.28); const rider = makePerson({ shirt: pick([0xffffff, 0x3a86ff, 0xf77f00]), pants: 0x333333, scale: 0.9 }); rider.root.position.set(0, 0.25, -0.2); animPerson(rider, 'sit', 0); g.add(rider.root); }
  return g;
}
function buildTraffic() {
  traffic = []; const per = 4 * (SIZE + 12);
  const n = [8, 14, 20][SV.gfx];
  for (let i = 0; i < n; i++) {
    const kind = pick(['rick', 'rick', 'car', 'scooter']); const m = vehicle(kind); G.dyn.add(m);
    const dir = i % 2 ? 1 : -1;
    traffic.push({ m, s: R() * per, sp: (kind === 'car' ? 9 : kind === 'rick' ? 7 : 8) * (0.8 + R() * 0.4), dir, per, kind, honk: 5 + R() * 20 });
  }
}
function updateTraffic(dt) {
  const L = SIZE + 12, o = -6;
  for (const v of traffic) {
    v.s = (v.s + v.sp * v.dir * dt + v.per) % v.per;
    const lane = v.dir > 0 ? -1.8 : 1.8; let s = v.s, x, z, yaw;
    if (s < L) { x = o + s; z = o - lane; yaw = Math.PI / 2; }
    else if (s < 2 * L) { x = o + L; z = o + (s - L); x += lane; yaw = 0; }
    else if (s < 3 * L) { x = o + L - (s - 2 * L); z = o + L + lane; yaw = -Math.PI / 2; }
    else { x = o; z = o + L - (s - 3 * L); x -= lane; yaw = Math.PI; }
    v.m.position.set(x, 0, z); v.m.rotation.y = v.dir > 0 ? yaw : yaw + Math.PI;
    v.honk -= dt; if (v.honk <= 0) { v.honk = 15 + R() * 25; if (v.m.position.distanceTo(P.p) < 30) A.sfx.honk(); }
    if (Math.hypot(x - P.p.x, z - P.p.z) < 1.4 && P.p.y < 1 && P.state === 'walk') { P.p.x += (P.p.x - x) * 0.5; P.p.z += (P.p.z - z) * 0.5; A.sfx.honk(); }
  }
}

// background kites (instanced) + their strings
let skyKites = null, skyStrings = null, skyData = [];
function buildSkyKites() {
  const n = [25, 45, 70][SV.gfx];
  const g = new THREE.PlaneGeometry(1, 1.15); g.rotateZ(Math.PI / 4);
  skyKites = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n);
  skyData = [];
  const pos = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, d = 30 + R() * SIZE;
    const base = new THREE.Vector3(SIZE / 2 + Math.cos(a) * d, 6 + R() * 12, SIZE / 2 + Math.sin(a) * d);
    skyData.push({ base, L: 30 + R() * 50, ph: R() * 6, sp: 0.3 + R() * 0.6, size: 1.6 + R() });
    skyKites.setColorAt(i, new THREE.Color(KITE_COLORS[(R() * 8) | 0][1]));
  }
  skyStrings = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }));
  skyStrings.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  skyStrings.frustumCulled = false; skyKites.frustumCulled = false;
  G.dyn.add(skyKites, skyStrings);
}
const _o = new THREE.Object3D();
function updateSkyKites(time) {
  if (!skyKites) return;
  const nightK = 1 - G.night * 0.85;
  const pos = skyStrings.geometry.attributes.position;
  for (let i = 0; i < skyData.length; i++) {
    const d = skyData[i];
    const az = G.wind.dir + Math.sin(time * d.sp * 0.3 + d.ph) * 0.7, el = 0.5 + Math.sin(time * d.sp * 0.5 + d.ph * 2) * 0.25 + G.wind.s * 0.3;
    const L = d.L * nightK;
    const p = new THREE.Vector3(d.base.x + Math.sin(az) * Math.cos(el) * L, d.base.y + Math.sin(el) * L, d.base.z + Math.cos(az) * Math.cos(el) * L);
    _o.position.copy(p); _o.lookAt(d.base); _o.rotateZ(Math.sin(time * 2 + d.ph) * 0.4); _o.scale.setScalar(nightK < 0.3 ? 0.001 : d.size);
    _o.updateMatrix(); skyKites.setMatrixAt(i, _o.matrix);
    pos.setXYZ(i * 2, d.base.x, d.base.y, d.base.z); pos.setXYZ(i * 2 + 1, p.x, p.y, p.z);
  }
  skyKites.instanceMatrix.needsUpdate = true; pos.needsUpdate = true;
}
let clouds = [];
function buildClouds() {
  clouds = [];
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, fog: false });
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group();
    for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(6 + R() * 6, 8, 6), m); s.position.set(k * 7 - 14, R() * 3, R() * 6); s.scale.y = 0.55; g.add(s); }
    g.position.set(SIZE / 2 + (R() - 0.5) * 600, 110 + R() * 50, SIZE / 2 + (R() - 0.5) * 600);
    G.dyn.add(g); clouds.push(g);
  }
}

// ============ kites ============
function kiteType(id) { return KITE_TYPES.find(k => k.id === id) || KITE_TYPES[0]; }
function manjo(id) { return MANJOS.find(k => k.id === id) || MANJOS[0]; }
function firki(id) { return FIRKIS.find(k => k.id === id) || FIRKIS[0]; }
function newKite(anchor, design, typ, opts = {}) {
  const mesh = makeKite(design, typ.size * (opts.big || 1));
  const line = makeString(opts.col ?? 0xffffff);
  G.dyn.add(mesh, line);
  return {
    anchor: anchor.clone(), az: opts.az ?? G.wind.dir, el: 0.25, L: 4, maxL: opts.maxL ?? 45, mesh, line, pos: new THREE.Vector3(), typ,
    pull: false, slack: false, sx: 0, sy: 0, kinna: opts.kinna ?? 0.9, hp: opts.hp ?? 100, seed: R() * 10, tension: 0.5, reeling: false, design,
  };
}
function stepKite(k, dt, time, energyF = 1) {
  const w = G.wind, ws = w.s, ty = k.typ;
  const tr = 0.95 * ty.speed * (k.pull ? 1.7 : 1) * (0.35 + ws);
  k.az -= k.sx * tr * dt; // screen right -> kite moves right (from flyer's view)
  k.el += -k.sy * tr * 0.8 * dt;
  let d = angDiff(w.dir, k.az);
  k.az += d * 0.18 * dt * (0.3 + ws);
  d = angDiff(k.az, w.dir); if (Math.abs(d) > 1.35) k.az = w.dir + Math.sign(d) * 1.35;
  const e0 = 0.12 + 0.95 * Math.min(1, ws * ty.lift);
  k.el += (e0 - k.el) * 0.22 * dt;
  if (ws < 0.15 && !k.pull) k.el -= 0.28 * dt;
  if (k.pull) { k.el += 0.38 * dt * ty.lift * energyF; k.L = Math.max(6, k.L - 1.2 * dt); }
  if (k.slack) { k.L = Math.min(k.maxL, k.L + (7 + k.L * 0.12) * dt * (0.4 + ws)); k.el -= 0.1 * dt; }
  if (k.reeling) { k.L = Math.max(1, k.L - 14 * dt); }
  const wob = Math.max(0, 1.25 - ty.stab * k.kinna) + (1 - k.hp / 100) * 0.9;
  k.az += Math.sin(time * 2.3 + k.seed) * 0.22 * wob * dt; k.el += Math.cos(time * 1.9 + k.seed) * 0.16 * wob * dt;
  k.el = clamp(k.el, -0.1, 1.38);
  const L = k.L;
  k.pos.set(k.anchor.x + Math.sin(k.az) * Math.cos(k.el) * L, k.anchor.y + Math.sin(k.el) * L, k.anchor.z + Math.cos(k.az) * Math.cos(k.el) * L);
  k.tension = k.pull ? 1 : k.slack ? 0.15 : 0.55;
  k.mesh.position.copy(k.pos);
  if (!k.baseScale) k.baseScale = k.mesh.scale.x; k.mesh.scale.setScalar(k.baseScale * Math.max(1, L / 55));
  k.mesh.lookAt(k.anchor);
  const bank = k.sx * 0.6 + Math.sin(time * 3 + k.seed) * 0.12 * (1 + wob * 2);
  k.mesh.userData.inner.rotation.z = lerp(k.mesh.userData.inner.rotation.z, bank, 0.1);
  updateString(k.line, k.anchor, k.pos, 0.25 + L * 0.07 * (1 - k.tension));
  // crashed?
  const top = G.area.cellTop(k.pos.x, k.pos.z);
  k.age = (k.age || 0) + dt;
  return k.age > 2 && k.pos.y < Math.min(top, 60) + 0.4 && k.L > 5;
}
function disposeKite(k) { G.dyn.remove(k.mesh, k.line); k.line.geometry.dispose(); }

function segDist(p1, q1, p2, q2) {
  const d1 = q1.clone().sub(p1), d2 = q2.clone().sub(p2), r = p1.clone().sub(p2);
  const a = d1.dot(d1), e = d2.dot(d2) || 1e-6, f = d2.dot(r);
  let s, tt;
  const c = d1.dot(r), b = d1.dot(d2), den = a * e - b * b;
  s = den > 1e-6 ? clamp((b * f - c * e) / den, 0, 1) : 0;
  tt = (b * s + f) / e;
  if (tt < 0) { tt = 0; s = clamp(-c / a, 0, 1); } else if (tt > 1) { tt = 1; s = clamp((b - c) / a, 0, 1); }
  const c1 = p1.clone().addScaledVector(d1, s), c2 = p2.clone().addScaledVector(d2, tt);
  const n = d1.clone().cross(d2); const nl = n.length();
  const side = nl > 1e-6 ? c1.clone().sub(c2).dot(n) / nl : 0;
  return { d: c1.distanceTo(c2), s, t: tt, p: c1, side };
}

function handPos(out) {
  const yaw = P.yaw; out.set(P.p.x - Math.cos(yaw) * 0.25 + Math.sin(yaw) * 0.3, P.p.y + 2.0, P.p.z + Math.sin(yaw) * 0.25 + Math.cos(yaw) * 0.3);
  return out;
}
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3();

function canLaunch() {
  const top = G.area.cellTop(P.p.x, P.p.z);
  const pl = G.area.plankAt(P.p.x, P.p.z, P.p.y);
  return P.state === 'walk' && P.onGround && (top >= 5 || pl > 0) && P.p.y >= 5;
}
function doLaunch() {
  if (G.paused || P.state !== 'walk' || P.carrying) return;
  if (!canLaunch()) { banner(t('needRoof')); return; }
  if (SV.spare <= 0) { banner(t('noKites')); return; }
  if (G.wind.s < 0.12) { banner(t('noWind')); return; }
  const ty = kiteType(SV.eq.kite);
  P.state = 'fly'; P.yaw = G.wind.dir;
  myKite = newKite(handPos(_v), SV.design, ty, { col: manjo(SV.eq.manjo).col, maxL: firki(SV.eq.firki).len, kinna: SV.kinna, hp: SV.kiteHP, az: G.wind.dir });
  myKite.el = 0.6; myKite.L = 5;
  stat('launch'); A.sfx.whistle();
  if (SV.kiteHP < 60) chat(t('wobbly'));
  else chat(tl(COMM.friend[0]));
  updateButtons();
}
function doReel() { if (myKite && !G.pech) myKite.reeling = true; }
function endFly(silent) {
  if (!myKite) return;
  SV.kiteHP = myKite.hp;
  disposeKite(myKite); myKite = null; cam.kite = false; $('bKcam').classList.remove('on'); P.state = 'walk'; G.pech = null; $('pechBar').classList.add('hide');
  A.setSarr(0); updateButtons();
}

// ============ flyers (AI) ============
function flyerCountTarget() {
  if (G.mode === 'duel' || G.mode === 'two') return 0;
  const h = (SV.time / 60) % 24;
  if (h < 7) return 0; if (h < 10) return 4; if (h < 17) return 8; if (h < 19) return 5; return 1;
}
function spawnFlyer(isDada = false, near = null, opts = {}) {
  const A2 = G.area; let roof;
  if (isDada) roof = { x: A2.dada[0], z: A2.dada[1], h: A2.dada[2] };
  else if (near) roof = near;
  else { const r2 = Math.random; roof = A2.randomRoof(r2, P.p.x, P.p.z, 8, 60); }
  const woman = !isDada && R() < 0.3;
  const person = makePerson(isDada ? { shirt: 0x111111, pants: 0x222222, skin: 0x8d5524, glasses: true, cap: 0xe63946, scale: 1.12 } :
    { shirt: KITE_COLORS[(R() * 8) | 0][1], pants: 0x2b2d42, skin: [0xc68642, 0xa86b3c, 0x8d5524][(R() * 3) | 0], skirt: woman ? KITE_COLORS[(R() * 8) | 0][1] : null, bun: woman, dupatta: woman ? 0xffd166 : null, cap: R() < 0.4 ? 0xffffff : null });
  const pos = new THREE.Vector3(roof.x + (R() - 0.5) * 1.5, roof.h, roof.z + (R() - 0.5) * 1.5);
  person.root.position.copy(pos); G.dyn.add(person.root);
  const ty = isDada ? KITE_TYPES[3] : pick(KITE_TYPES.slice(0, 3));
  const des = isDada ? { c1: 0x111111, c2: 0xe63946, cname: 'black', pattern: 'aankh', name: 'DADA', sticker: '👑' } : randomDesign(R);
  const anchor = pos.clone(); anchor.y += 2.0;
  const k = newKite(anchor, des, ty, { col: isDada ? 0xe63946 : 0xffffff, maxL: 30 + R() * 30, az: G.wind.dir + (R() - 0.5) * 1.6, kinna: 0.85 + R() * 0.15 });
  const f = {
    person, pos, k, isDada, state: 'launch', life: 70 + R() * 90, t: 0, name: isDada ? tl(S.dada) : pick(NAMES.flyers),
    manjo: isDada ? 1.5 + SV.dadaLvl * 0.15 : 0.85 + R() * 0.6, aggr: isDada ? 0.9 : R() * 0.7, targetL: 22 + R() * 25, act: 'pull', actT: 0, wander: R() * 6, human: !!opts.human,
  };
  if (opts.manjo) f.manjo = opts.manjo;
  if (isDada) { f.crown = sprite('👑', 1.4); f.crown.position.set(0, 2.6, 0); person.root.add(f.crown); f.life = 9999; comm(tl(pick(COMM.dada))); }
  G.flyers.push(f);
  return f;
}
function removeFlyer(f, now) {
  if (f.k) { disposeKite(f.k); f.k = null; }
  G.dyn.remove(f.person.root);
}
function updateFlyers(dt, time) {
  const target = flyerCountTarget();
  const alive = G.flyers.filter(f => !f.isDada && !f.human).length;
  G.nextSpawn -= dt;
  if (alive < target && G.nextSpawn <= 0) { spawnFlyer(); G.nextSpawn = 4 + R() * 8; }
  // dada active in afternoon
  const h = (SV.time / 60) % 24;
  const dadaOn = G.mode === 'world' && h >= 11 && h < 18 && SV.dadaBeatDay !== SV.day;
  const dada = G.flyers.find(f => f.isDada);
  if (dadaOn && !dada) { const f = spawnFlyer(true); if (SV.dadaLvl > 1) banner(t('dadaBack'), 3, 'red'); }
  for (let i = G.flyers.length - 1; i >= 0; i--) {
    const f = G.flyers[i]; f.t += dt;
    const k = f.k;
    if (f.state === 'down') { // shoved: lying on the roof
      f.down -= dt; const r = f.person.root;
      r.rotation.x = lerp(r.rotation.x, -Math.PI / 2, Math.min(1, dt * 8)); r.position.y = f.pos.y + 0.25;
      if (f.down <= 0) { r.rotation.x = 0; r.position.y = f.pos.y; f.state = 'angry'; f.angry = 7; }
      continue;
    }
    if (f.state === 'angry') { // chases the player for payback
      f.angry -= dt; const r = f.person.root;
      const dx = P.p.x - r.position.x, dz = P.p.z - r.position.z, d = Math.hypot(dx, dz);
      if (d > 0.9 && d < 40) { r.position.x += dx / d * 4.6 * dt; r.position.z += dz / d * 4.6 * dt; r.rotation.y = Math.atan2(dx, dz); animPerson(f.person, 'run', dt, 4.6); const top = G.area.cellTop(r.position.x, r.position.z); r.position.y = lerp(r.position.y, top > 50 ? r.position.y : top, Math.min(1, dt * 5)); }
      if (d <= 0.9) { knockPlayer(); f.angry = 0; }
      if (f.angry <= 0) { f.state = 'gone'; f.leave = 2.5; f.person.root.rotation.x = 0; }
      continue;
    }
    if (f.state === 'gone') { // walking off
      f.leave -= dt; f.person.root.position.y -= dt * 0.6; animPerson(f.person, 'walk', dt, 1);
      f.person.root.translateZ(dt * 1.2);
      if (f.leave <= 0) { G.dyn.remove(f.person.root); G.flyers.splice(i, 1); }
      continue;
    }
    if (!k) { f.state = 'gone'; f.leave = 2.5; continue; }
    // AI control
    if (f.human) {
      k.sx = input.j2x; k.sy = input.j2y; k.pull = input.pull2; k.slack = input.slack2;
    } else {
      k.sx = 0; k.sy = 0; k.pull = false; k.slack = false;
      if (f.state === 'launch') { k.slack = true; if (k.L >= f.targetL) f.state = 'fly'; if (k.el < 0.3) k.pull = true; }
      else if (f.state === 'fly') {
        let aim = null;
        if (myKite && !myKite.reeling && f.aggr > 0.3 && (!G.pech || G.pech.f === f)) {
          if (f.pos.distanceTo(P.p) < 70) {
            const tgt = _v.copy(myKite.anchor).lerp(myKite.pos, 0.75);
            aim = tgt;
          }
        }
        if (aim) {
          const dx = aim.x - k.anchor.x, dz = aim.z - k.anchor.z, dy = aim.y - k.anchor.y;
          const daz = Math.atan2(dx, dz), del = Math.atan2(dy, Math.hypot(dx, dz));
          const dist = Math.hypot(dx, dy, dz);
          k.sx = clamp(-angDiff(daz, k.az) * 3, -1, 1) * f.aggr; k.sy = clamp(-(del - k.el) * 3, -1, 1) * f.aggr;
          if (k.L < dist && k.L < k.maxL) k.slack = true; else if (k.L > dist + 6) k.pull = true;
        } else {
          const want = G.wind.dir + Math.sin(time * 0.2 + f.wander) * 0.8;
          k.sx = clamp(-angDiff(want, k.az) * 2, -0.6, 0.6); k.sy = clamp(-((0.7 + Math.sin(time * 0.3 + f.wander) * 0.2) - k.el) * 2, -0.6, 0.6);
          if (G.wind.s < 0.18) k.pull = R() < 0.6;
        }
        if (f.t > f.life && !f.isDada && (!G.pech || G.pech.f !== f)) { f.state = 'reel'; }
      } else if (f.state === 'reel') { k.reeling = true; if (k.L < 2) { disposeKite(k); f.k = null; f.state = 'gone'; f.leave = 2.5; continue; } }
      if (G.pech && G.pech.f === f) { // pech action
        f.actT -= dt; if (f.actT <= 0) { f.act = R() < 0.5 ? 'pull' : 'slack'; f.actT = 0.8 + R() * 1.5; }
        k.pull = f.act === 'pull'; k.slack = f.act === 'slack';
      }
    }
    const crashed = stepKite(k, dt, time, 1);
    if (crashed && f.state !== 'reel') { k.el = 0.4; k.L = Math.max(6, k.L * 0.6); }
    // face kite
    f.person.root.rotation.y = Math.atan2(k.pos.x - f.pos.x, k.pos.z - f.pos.z);
    animPerson(f.person, 'fly', dt, 0, time + f.wander, k.pull ? 1 : 0);
    if (f.isDada && f.crown) f.crown.material.opacity = 1;
  }
}

// AI vs AI cuts for a living sky
function aiCuts(dt) {
  G.nextAiCut -= dt;
  if (G.nextAiCut > 0) return;
  G.nextAiCut = 18 + R() * 30;
  const cand = G.flyers.filter(f => f.k && f.state === 'fly' && !f.isDada && !f.human && (!G.pech || G.pech.f !== f));
  if (cand.length < 2) return;
  const loser = pick(cand);
  cutKite(loser.k, 'ai', loser);
  loser.k = null; loser.state = 'gone'; loser.leave = 3;
  comm(tl(pick(COMM.aiCut)).replace('{c}', tl(COLOR_WORDS[loser.k?.design?.cname || 'red'] || COLOR_WORDS.red)));
  cheerNear(loser.pos, 30);
}

// ============ pech ============
function checkPech() {
  if (!myKite || G.pech || myKite.reeling || myKite.L < 8) return;
  const a = myKite.anchor, b = myKite.pos;
  for (const f of G.flyers) {
    if (!f.k || f.state === 'reel' || f.k.L < 8) { if (f) f.side = 0; continue; }
    const r = segDist(a, b, f.k.anchor, f.k.pos);
    const flipped = f.side && r.side && Math.sign(f.side) !== Math.sign(r.side) && r.d < 4;
    f.side = r.side;
    if ((f.cool || 0) > G.tm) continue;
    const inside = r.s > 0.2 && r.s < 0.99 && r.t > 0.2 && r.t < 0.99;
    if (inside && (r.d < 0.75 || flipped)) {
      G.pech = { f, prog: 0, t: 0, at: r.p.clone() };
      A.sfx.pech(); vib(40);
      $('pechBar').classList.remove('hide'); banner(t('pech'), 1.2, 'red'); chat(t('pechHint'));
      return;
    }
  }
}
function updatePech(dt) {
  const pc = G.pech; if (!pc) return;
  const f = pc.f;
  if (!f.k || !myKite) { G.pech = null; $('pechBar').classList.add('hide'); return; }
  pc.t += dt;
  const energyF = SV.energy < 15 ? 0.6 : 1;
  const mstr = manjo(SV.eq.manjo).str * (1 + SV.manjoBonus);
  const mine = mstr * (myKite.pull ? 1.5 : myKite.slack ? (myKite.L < myKite.maxL ? 1.1 : 0.6) : 0.55) * energyF * (0.6 + myKite.hp / 250);
  const theirs = f.manjo * (f.k.pull ? 1.5 : f.k.slack ? 1.1 : 0.55);
  const noise = (R() - 0.5) * (myKite.pull ? 2.2 : 0.9);
  pc.prog += ((mine - theirs) * 0.9 + noise) * dt;
  if (myKite.pull) SV.energy = Math.max(0, SV.energy - dt * 2);
  $('pechFill').style.left = (50 + clamp(pc.prog, -1, 1) * 50) + '%';
  if (Math.random() < dt * 8) vib(10);
  if (pc.t > 7) pc.prog += Math.sign(pc.prog || (R() - 0.5)) * 2;
  if (pc.prog <= -1 && R() < 0.85) { pc.prog = -0.2; banner(['બચી ગઈ! પાકી દોરી 💪', 'बच गई! पक्की डोर 💪', 'Saved! Strong string 💪'][SV.lang], 1.4, 'gold'); }
  if (pc.prog >= 1) winPech(f);
  else if (pc.prog <= -1) losePech(f);
}
function winPech(f) {
  G.pech = null; $('pechBar').classList.add('hide');
  const des = f.k.design;
  const fk = cutKite(f.k, 'ai', f);
  f.k = null; f.state = 'gone'; f.leave = 3; f.cool = 0;
  slowMo(fk);
  banner(t('kaaiPoChe'), 2.4, 'big'); A.sfx.cheer(); vib([60, 40, 120]);
  stat('cut');
  if (G.mode === 'duel') { G.duel.me++; duelNext(); return; }
  if (G.mode === 'two') { G.two.p1++; twoNext(); return; }
  if (f.isDada) { addCoins(300); stat('dada'); SV.dadaBeatDay = SV.day; SV.dadaLvl++; banner(t('dadaBeat'), 3.5, 'gold'); }
  else addCoins(40);
  comm(tl(pick(COMM.cutByYou)).replace('{n}', f.name));
  cheerNear(P.p, 35, true);
}
function losePech(f) {
  G.pech = null; $('pechBar').classList.add('hide');
  const k = myKite; myKite = null;
  cutKite(k, 'me', null);
  P.state = 'walk'; SV.kiteHP = 100;
  banner(t('yourCut'), 2.6, 'red'); A.sfx.sad(); vib(200);
  f.cool = G.tm + 5;
  if (G.mode === 'duel') { G.duel.cpu++; duelNext(); return; }
  if (G.mode === 'two') { G.two.p2++; twoNext(); return; }
  setTimeout(() => chat(tl(COMM.youLost[1])), 1500);
  comm(tl(COMM.youLost[0]));
  if (f.isDada) comm(tl(COMM.dada[1]));
  updateButtons();
}
function slowMo(fk) { G.slow = 1.8; G.slowTarget = fk; }
function cheerNear(p, r, big) {
  for (const c of G.crowd) if (c.p.root.position.distanceTo(p) < r || big) c.cheer = 2.5 + R();
  if (family.bro) family.bro.cheer = 3;
}

// cut kite becomes a free, falling kite
function cutKite(k, from, f) {
  const mesh = k.mesh; G.dyn.remove(k.line); k.line.geometry.dispose();
  const trail = makeString(0xffffff); G.dyn.add(trail);
  const fk = { mesh, trail, pos: k.pos.clone(), vel: new THREE.Vector3(0, 0, 0), from, design: k.design, typ: k.typ.id, t: 0, spin: R() * 6, hooked: false };
  G.free.push(fk);
  // kids race for it
  if (G.mode === 'world' && R() < 0.75) { const n = 1 + (R() * 2 | 0); for (let i = 0; i < n; i++) spawnKid(fk); }
  return fk;
}
function updateFree(dt, time) {
  const w = G.wind;
  for (let i = G.free.length - 1; i >= 0; i--) {
    const fk = G.free[i]; fk.t += dt;
    if (fk.hooked) { // pulled to the player's hand
      handPos(_v); fk.pos.lerp(_v, Math.min(1, dt * 3)); fk.mesh.position.copy(fk.pos);
      if (fk.pos.distanceTo(_v) < 1) { collectLoot(fk, true); G.dyn.remove(fk.mesh, fk.trail); G.free.splice(i, 1); }
      continue;
    }
    const sp = 1.2 + w.s * 3.2;
    fk.vel.x = lerp(fk.vel.x, Math.sin(w.dir) * sp + Math.sin(time * 1.3 + fk.spin) * 1.2, dt * 2);
    fk.vel.z = lerp(fk.vel.z, Math.cos(w.dir) * sp + Math.cos(time * 1.1 + fk.spin) * 1.2, dt * 2);
    fk.vel.y = -1.0 + Math.sin(time * 2.5 + fk.spin) * 0.7;
    fk.pos.addScaledVector(fk.vel, dt);
    fk.mesh.position.copy(fk.pos);
    fk.mesh.rotation.set(Math.sin(time * 2 + fk.spin) * 0.8, time * 0.8 + fk.spin, Math.cos(time * 1.7) * 0.5 + 0.3);
    _v.set(fk.pos.x - Math.sin(w.dir) * 2, fk.pos.y - 7, fk.pos.z - Math.cos(w.dir) * 2);
    updateString(fk.trail, fk.pos, _v, 0.6);
    // hook with my string
    if (myKite && !myKite.reeling && fk.t > 0.8 && fk.from !== 'me') {
      const r = segDist(myKite.anchor, myKite.pos, fk.pos, _v);
      if (r.d < 0.9) { fk.hooked = true; banner(t('lootDor'), 2, 'gold'); A.sfx.good(); continue; }
    }
    // landed
    const top = Math.max(G.area.cellTop(fk.pos.x, fk.pos.z), 0);
    const out = fk.pos.x < -40 || fk.pos.z < -40 || fk.pos.x > SIZE + 40 || fk.pos.z > SIZE + 40;
    if (out || (top < 90 && fk.pos.y <= top + 0.15)) {
      G.dyn.remove(fk.trail); G.free.splice(i, 1);
      if (out || G.area.isWater(fk.pos.x, fk.pos.z) && top <= 0) { G.dyn.remove(fk.mesh); continue; }
      fk.pos.y = top + 0.1; fk.mesh.position.copy(fk.pos); fk.mesh.rotation.set(-Math.PI / 2 + 0.2, 0, R() * 6);
      const mark = sprite('⬇️', 1.2); mark.position.copy(fk.pos).y += 2.2; G.dyn.add(mark);
      G.loots.push({ ...fk, mark, life: 70 });
    }
  }
  for (let i = G.loots.length - 1; i >= 0; i--) {
    const l = G.loots[i]; l.life -= dt;
    l.mark.position.y = l.pos.y + 2.2 + Math.sin(time * 4) * 0.25;
    if (l.life <= 0) { G.dyn.remove(l.mesh, l.mark); G.loots.splice(i, 1); }
  }
}
function lootReach() { return SV.vaas ? [3.6, 4.6] : [1.7, 2.5]; }
function nearestGrabbable() {
  const [hr, vr] = lootReach();
  let best = null, bd = 1e9;
  for (const fk of G.free) {
    if (fk.hooked || fk.from === 'me' && fk.t < 1) continue;
    const dh = Math.hypot(fk.pos.x - P.p.x, fk.pos.z - P.p.z), dy = fk.pos.y - P.p.y;
    if (dh < hr && dy > -0.5 && dy < vr && dh < bd) { best = fk; bd = dh; }
  }
  return best;
}
function doLoot() {
  const fk = nearestGrabbable(); if (!fk) return;
  G.free.splice(G.free.indexOf(fk), 1); G.dyn.remove(fk.mesh, fk.trail);
  collectLoot(fk);
}
function collectLoot(fk, viaString) {
  if (fk.from === 'me') { SV.spare++; banner('🪁 +1', 1.5); A.sfx.good(); return; }
  stat('loot'); SV.spare++;
  const key = fk.typ + ':' + (fk.design.cname || 'red');
  const isNew = !SV.album[key]; SV.album[key] = 1;
  let c = 25; if (SV.day % 2 === 0) c *= 2;
  addCoins(c);
  if (!viaString) banner(t('loot').replace('!', '') + ' ✅' + (isNew ? ' 📒 NEW' : ''), 1.8, 'gold');
  A.sfx.good(); vib(30);
  for (const k of G.kids) if (k.target === fk) k.target = null;
}
function updateLootsTouch() {
  for (let i = G.loots.length - 1; i >= 0; i--) {
    const l = G.loots[i];
    const [hr] = lootReach();
    if (Math.hypot(l.pos.x - P.p.x, l.pos.z - P.p.z) < Math.max(1.3, hr * 0.7) && Math.abs(l.pos.y - P.p.y) < 1.5) {
      G.dyn.remove(l.mesh, l.mark); G.loots.splice(i, 1); collectLoot(l);
    }
  }
}

// kids racing to loot
function spawnKid(fk) {
  const a = R() * Math.PI * 2, d = 14 + R() * 16;
  const x = clamp(fk.pos.x + Math.cos(a) * d, 2, SIZE - 2), z = clamp(fk.pos.z + Math.sin(a) * d, 2, SIZE - 2);
  const p = makePerson({ shirt: KITE_COLORS[(R() * 8) | 0][1], pants: 0x264653, scale: 0.68, cap: R() < 0.5 ? 0xffd23f : null });
  p.root.position.set(x, G.area.cellTop(x, z) > 50 ? 0 : G.area.cellTop(x, z), z); G.dyn.add(p.root);
  G.kids.push({ p, target: fk, name: pick(NAMES.kids), life: 40, sp: 3.4 + R() * 1.2 });
}
function updateKids(dt) {
  for (let i = G.kids.length - 1; i >= 0; i--) {
    const k = G.kids[i]; k.life -= dt; const r = k.p.root;
    let tg = k.target;
    if (tg && !G.free.includes(tg) && !G.loots.includes(G.loots.find(l => l.mesh === tg.mesh))) tg = k.target = null;
    if (tg) {
      const l = G.loots.find(l => l.mesh === tg.mesh) || tg;
      const dx = l.pos.x - r.position.x, dz = l.pos.z - r.position.z, d = Math.hypot(dx, dz);
      if (d > 0.6) { r.position.x += dx / d * k.sp * dt; r.position.z += dz / d * k.sp * dt; r.rotation.y = Math.atan2(dx, dz); animPerson(k.p, 'run', dt, k.sp); }
      const top = G.area.cellTop(r.position.x, r.position.z); r.position.y = lerp(r.position.y, top > 50 ? r.position.y : top, Math.min(1, dt * 4));
      if (d < 1.0 && l.pos.y - r.position.y < 2.4) { // kid grabs it
        const li = G.loots.indexOf(l); if (li >= 0) { G.dyn.remove(l.mesh, l.mark); G.loots.splice(li, 1); }
        const fi = G.free.indexOf(tg); if (fi >= 0) { G.dyn.remove(tg.mesh, tg.trail); G.free.splice(fi, 1); }
        if (r.position.distanceTo(P.p) < 45) comm(t('kidGot') + ` (${k.name})`);
        for (const o of G.kids) if (o.target === tg) o.target = null;
        k.carry = { mesh: tg.mesh, design: tg.design, typ: tg.typ }; G.dyn.remove(tg.mesh); tg.mesh.rotation.set(0, 0, 0); tg.mesh.scale.setScalar(0.9); tg.mesh.position.set(0, 1.9, -0.25); r.add(tg.mesh);
        k.life = 14; k.target = null;
      }
    } else if (k.carry) { // run away from the player with the kite
      const dx = r.position.x - P.p.x, dz = r.position.z - P.p.z, d = Math.hypot(dx, dz) || 1;
      r.position.x = clamp(r.position.x + dx / d * k.sp * 0.8 * dt, 1, SIZE - 1); r.position.z = clamp(r.position.z + dz / d * k.sp * 0.8 * dt, 1, SIZE - 1);
      r.rotation.y = Math.atan2(dx, dz); animPerson(k.p, 'run', dt, k.sp);
      const top = G.area.cellTop(r.position.x, r.position.z); r.position.y = lerp(r.position.y, top > 50 ? r.position.y : top, Math.min(1, dt * 4));
    } else if (k.dazed > 0) { k.dazed -= dt; r.rotation.x = lerp(r.rotation.x, -Math.PI / 2, Math.min(1, dt * 8)); r.position.y = G.area.cellTop(r.position.x, r.position.z) + 0.2; }
    else { animPerson(k.p, 'cheer', dt); }
    if (k.life <= 0) { G.dyn.remove(r); G.kids.splice(i, 1); }
  }
}

// ============ birds ============
function makeBirdMesh() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat(0x8d99ae)); body.scale.set(1, 0.8, 1.8); g.add(body);
  const wg = new THREE.PlaneGeometry(0.55, 0.22); wg.translate(0.28, 0, 0);
  const wL = new THREE.Mesh(wg, new THREE.MeshLambertMaterial({ color: 0x6c757d, side: THREE.DoubleSide })); wL.rotation.x = -Math.PI / 2;
  const wR = wL.clone(); wR.rotation.y = Math.PI;
  const pl = new THREE.Group(); pl.add(wL); const pr = new THREE.Group(); pr.add(wR); g.add(pl, pr);
  g.userData = { pl, pr };
  return g;
}
function spawnBird() {
  const m = makeBirdMesh(); G.dyn.add(m);
  G.birds.push({ m, c: new THREE.Vector3(R() * SIZE, 14 + R() * 26, R() * SIZE), r: 8 + R() * 20, a: R() * 6, sp: (0.35 + R() * 0.4) * (R() < 0.5 ? 1 : -1), cool: 0 });
}
function updateBirds(dt, time) {
  for (let i = G.birds.length - 1; i >= 0; i--) {
    const b = G.birds[i]; b.a += b.sp * dt;
    const x = b.c.x + Math.cos(b.a) * b.r, z = b.c.z + Math.sin(b.a) * b.r, y = b.c.y + Math.sin(b.a * 3) * 2;
    b.m.position.set(x, y, z); b.m.rotation.y = Math.atan2(-Math.sin(b.a) * b.sp, Math.cos(b.a) * b.sp);
    const fl = Math.sin(time * 14 + i) * 0.7; b.m.userData.pl.rotation.z = fl; b.m.userData.pr.rotation.z = -fl;
    if (myKite && b.cool < G.tm && myKite.L > 6) {
      if (b.m.position.distanceTo(myKite.pos) < 1.3) { myKite.hp = Math.max(10, myKite.hp - 30); b.cool = G.tm + 8; banner(t('wobbly'), 2); A.sfx.bird(); }
      else {
        const r = segDist(myKite.anchor, myKite.pos, b.m.position, b.m.position);
        if (r.d < 0.45) { b.cool = G.tm + 10; if (R() < 0.55) { injureBird(b, i); continue; } }
      }
    }
  }
}
function injureBird(b, i) {
  G.birds.splice(i, 1);
  const p = b.m.position.clone(); const top = Math.max(0, Math.min(40, G.area.cellTop(p.x, p.z)));
  b.m.position.set(p.x, top + 0.2, p.z); b.m.rotation.z = 1.2;
  const mark = sprite('🩹', 1.3, 'rgba(255,255,255,.9)'); mark.position.set(p.x, top + 2, p.z); G.dyn.add(mark);
  G.hurt.push({ m: b.m, mark, pos: b.m.position });
  banner(t('birdHurt'), 3, 'red'); A.sfx.hurt(); vib(80);
  setTimeout(spawnBird, 20000);
}

// ============ day / night / wind ============
const SKY = [ // hour, top, bottom, sunI, hemiI, fog
  [5, 0x0b1026, 0x1c2541, 0.0, 0.25],
  [6.5, 0x3a4f8a, 0xf6a96b, 0.4, 0.5],
  [8, 0x5aa9ff, 0xd8ecff, 1.3, 0.85],
  [15.5, 0x4f9fff, 0xd4ecff, 1.6, 0.95],
  [17.6, 0x6b7fd7, 0xffb26b, 1.0, 0.75],
  [18.6, 0x3d348b, 0xf28f6b, 0.35, 0.5],
  [19.6, 0x111836, 0x2b2e5a, 0.05, 0.3],
  [24, 0x070b1a, 0x151a33, 0.0, 0.25],
];
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function updateSky() {
  const h = (SV.time / 60) % 24;
  let a = SKY[0], b = SKY[SKY.length - 1];
  for (let i = 0; i < SKY.length - 1; i++) if (h >= SKY[i][0] && h < SKY[i + 1][0]) { a = SKY[i]; b = SKY[i + 1]; break; }
  const k = clamp((h - a[0]) / (b[0] - a[0]), 0, 1);
  skyMat.uniforms.top.value.copy(_c1.setHex(a[1])).lerp(_c2.setHex(b[1]), k);
  skyMat.uniforms.bot.value.copy(_c1.setHex(a[2])).lerp(_c2.setHex(b[2]), k);
  scene.fog.color.copy(skyMat.uniforms.bot.value);
  sun.intensity = lerp(a[3], b[3], k); hemi.intensity = lerp(a[4], b[4], k);
  const sa = (h - 6) / 12 * Math.PI;
  const sd = new THREE.Vector3(Math.cos(sa) * 0.8, Math.max(0.08, Math.sin(sa)), 0.45).normalize();
  skyMat.uniforms.sunDir.value.copy(sd);
  sun.position.copy(P.p).addScaledVector(sd, 80); sun.target.position.copy(P.p);
  sun.color.setHex(h > 17 || h < 8 ? 0xffb37a : 0xfff1d6);
  G.night = clamp(h < 7 ? (7 - h) : (h - 18.6), 0, 1);
  starMat.opacity = G.night;
  if (G.area) G.area.wallMat.emissiveIntensity = G.night * 0.9;
  for (const c of homeDecor.children) if (c.userData.light) c.material.opacity = 0.25 + G.night * 0.75;
}
function updateWind(dt, time) {
  const w = G.wind, h = (SV.time / 60) % 24;
  let base = h < 10 ? 0.38 : h < 16 ? 0.65 : h < 19 ? 0.5 : 0.3;
  if (G.mode !== 'world') base = 0.6;
  base += Math.sin(time * 0.07) * 0.1 + Math.sin(time * 0.23) * 0.06;
  w.nextEvt -= dt;
  if (w.nextEvt <= 0 && G.mode === 'world') {
    if (R() < 0.5) { w.gust = 4 + R() * 3; if (myKite) banner(t('gust'), 1.6); }
    else { w.calm = 6 + R() * 5; if (myKite) banner(t('calm'), 2, 'red'); }
    w.nextEvt = 50 + R() * 80;
  }
  if (w.gust > 0) { w.gust -= dt; base += 0.32; }
  if (w.calm > 0) { w.calm -= dt; base = 0.06; }
  w.s = lerp(w.s, clamp(base, 0, 1), dt * 0.8);
  w.dir = 0.7 + Math.sin(time * 0.013) * 0.45;
  A.setWind(w.s);
}
function updateClock(dt) {
  if (G.mode !== 'world') return;
  SV.time += dt * 2; // 2 game minutes per second
  const h = SV.time / 60, F = G.phaseFlags;
  if (h >= 13 && !F.nasta) { F.nasta = 1; openNasta(); }
  if (h >= 18.5 && !F.garba) { F.garba = 1; banner(t('garbaTime'), 3.5, 'gold'); startGarba(); }
  if (h >= 19.5 && !F.tukkal) { F.tukkal = 1; banner(t('tukkalTime'), 3, 'gold'); }
  if (h >= 23.5 && !F.end) { F.end = 1; openSummary(); }
  // Ba gives chai in the morning
  if (h >= 7.2 && !F.chai) { F.chai = 1; chat(SV.lang === 2 ? 'Ba: "Have some hot chai first! ☕"' : SV.lang === 1 ? 'बा: "पहले गरम चाय पी लो! ☕"' : 'બા: "પહેલા ગરમ ચા પી લો! ☕"'); SV.energy = Math.min(100, SV.energy + 15); }
}
function phaseInit() {
  const h = SV.time / 60; const F = G.phaseFlags = {};
  if (h >= 13) F.nasta = 1; if (h >= 18.5) { F.garba = 1; startGarba(); } if (h >= 19.5) F.tukkal = 1; if (h >= 7.2) F.chai = 1;
}

// ============ garba / tukkal / fireworks ============
let garboLamp = null;
function startGarba() {
  if (G.dancers.length || !G.area) return;
  const [gx, gz] = G.area.feat.garba;
  const n = [6, 10, 14][SV.gfx];
  for (let i = 0; i < n; i++) {
    const woman = i % 2 === 0;
    const p = makePerson({ shirt: KITE_COLORS[(i * 3) % 8][1], skirt: woman ? KITE_COLORS[(i * 5 + 1) % 8][1] : null, pants: 0xffffff, dupatta: woman ? KITE_COLORS[(i + 2) % 8][1] : null, bun: woman, hair: 0x111111, cap: !woman ? 0xf77f00 : null });
    G.dyn.add(p.root); G.dancers.push({ p, a: i / n * Math.PI * 2 });
  }
  garboLamp = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), mat(0xc1666b)); pot.position.y = 0.9; garboLamp.add(pot);
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 0.7), mat(0x8d6e4b)); st.position.y = 0.35; garboLamp.add(st);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); gl.scale.setScalar(2.4); gl.position.y = 1.2; garboLamp.add(gl);
  garboLamp.position.set(gx, 0, gz); G.dyn.add(garboLamp);
}
function stopGarba() { for (const d of G.dancers) G.dyn.remove(d.p.root); G.dancers = []; if (garboLamp) G.dyn.remove(garboLamp); garboLamp = null; }
function updateDancers(dt) {
  if (!G.dancers.length) return; const [gx, gz] = G.area.feat.garba;
  for (const d of G.dancers) {
    d.a += dt * 0.35; const r = 3.2;
    d.p.root.position.set(gx + Math.cos(d.a) * r, 0, gz + Math.sin(d.a) * r);
    d.p.root.rotation.y = -d.a; animPerson(d.p, 'dance', dt);
  }
}
function doTukkal() {
  if (G.night < 0.5 || SV.tukkal <= 0) return;
  SV.tukkal--; stat('tukkal'); spawnTukkal(P.p.clone().add(new THREE.Vector3(0, 2, 0))); A.sfx.good(); updateButtons();
}
function spawnTukkal(p) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  s.scale.setScalar(1.6); s.position.copy(p); G.dyn.add(s);
  G.tukkals.push({ s, t: 0, ph: R() * 6 });
}
function updateTukkals(dt, time) {
  if (G.night > 0.6 && R() < dt * 0.25 && G.tukkals.length < 40 && G.mode === 'world') spawnTukkal(new THREE.Vector3(R() * SIZE, 10, R() * SIZE));
  for (let i = G.tukkals.length - 1; i >= 0; i--) {
    const tk = G.tukkals[i]; tk.t += dt;
    tk.s.position.y += dt * 1.3; tk.s.position.x += Math.sin(G.wind.dir) * G.wind.s * dt * 1.5; tk.s.position.z += Math.cos(G.wind.dir) * G.wind.s * dt * 1.5;
    tk.s.material.opacity = 0.75 + Math.sin(time * 8 + tk.ph) * 0.25;
    if (tk.t > 120) { G.dyn.remove(tk.s); G.tukkals.splice(i, 1); }
  }
  // fireworks
  if (G.night > 0.7 && G.mode === 'world') {
    G.nextFirework -= dt;
    if (G.nextFirework <= 0) { G.nextFirework = 1.5 + R() * 4; firework(); }
  }
  for (let i = G.fireworks.length - 1; i >= 0; i--) {
    const fw = G.fireworks[i]; fw.t += dt;
    const pos = fw.pts.geometry.attributes.position;
    for (let k = 0; k < pos.count; k++) { fw.v[k * 3 + 1] -= dt * 3; pos.setXYZ(k, pos.getX(k) + fw.v[k * 3] * dt, pos.getY(k) + fw.v[k * 3 + 1] * dt, pos.getZ(k) + fw.v[k * 3 + 2] * dt); }
    pos.needsUpdate = true; fw.pts.material.opacity = Math.max(0, 1 - fw.t / 1.8);
    if (fw.t > 1.8) { G.dyn.remove(fw.pts); fw.pts.geometry.dispose(); G.fireworks.splice(i, 1); }
  }
}
function firework() {
  const n = 70, g = new THREE.BufferGeometry(), arr = new Float32Array(n * 3), v = new Float32Array(n * 3);
  const c = new THREE.Vector3(P.p.x + (R() - 0.5) * 120, 40 + R() * 30, P.p.z + (R() - 0.5) * 120);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.x; arr[i * 3 + 1] = c.y; arr[i * 3 + 2] = c.z; const d = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize().multiplyScalar(9 + R() * 3); v[i * 3] = d.x; v[i * 3 + 1] = d.y; v[i * 3 + 2] = d.z; }
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: KITE_COLORS[(R() * 7) | 0][1], size: 3, sizeAttenuation: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  pts.frustumCulled = false; G.dyn.add(pts); G.fireworks.push({ pts, v, t: 0 });
  if (c.distanceTo(P.p) < 90) setTimeout(() => A.sfx.pop(), 200);
}

// ============ player ============
function doJump() {
  if (G.paused || P.state !== 'walk') return;
  if (P.wall && G.tm - P.wall.t < 0.35 && P.wall.top - P.p.y < 16 && P.wall.top < 50) {
    P.state = 'climb'; P.climbTop = P.wall.top; P.climbDir = P.wall.dir; A.sfx.jump(); return;
  }
  if (P.onGround) { P.vy = 7.4; P.onGround = false; A.sfx.jump(); }
}
function surfaceAt(x, z, y) {
  const top = G.area.cellTop(x, z); const pl = G.area.plankAt(x, z, y);
  let s = top <= y + 0.45 ? top : 0;
  if (pl >= 0 && pl <= y + 0.45) s = Math.max(s, pl);
  return s;
}
function tryMove(nx, nz, dx, dz) {
  const A2 = G.area; const rx = nx + Math.sign(dx) * 0.3, rz = nz + Math.sign(dz) * 0.3;
  const top = A2.cellTop(rx, rz); const pl = A2.plankAt(rx, rz, P.p.y);
  if (top > P.p.y + 0.45 && !(pl >= 0 && pl >= P.p.y - 0.5)) { P.wall = { top, t: G.tm, dir: [Math.sign(dx), Math.sign(dz)] }; return false; }
  if (A2.parapetBlocks(P.p.x, P.p.z, rx, rz, P.p.y)) return false;
  if (top <= 0 && A2.isWater(rx, rz) && P.p.y < 0.5) return false;
  P.p.x = nx; P.p.z = nz; return true;
}
function updatePlayer(dt, time) {
  const pr = P.person;
  if (P.state === 'stun') {
    P.stun -= dt; pr.root.rotation.z = Math.sin(time * 20) * 0.15; animPerson(pr, 'idle', dt);
    if (P.stun <= 0) { P.state = 'walk'; pr.root.rotation.z = 0; }
    pr.root.position.copy(P.p); return;
  }
  if (P.state === 'climb') {
    P.p.y += 5 * dt; animPerson(pr, 'climb', dt);
    if (P.p.y >= P.climbTop) { P.p.y = P.climbTop; P.p.x += P.climbDir[0] * 0.7; P.p.z += P.climbDir[1] * 0.7; P.state = 'walk'; P.vy = 0; }
    pr.root.position.copy(P.p); return;
  }
  let [kx, ky] = keyAxes(); let jx = input.jx + kx, jy = input.jy + ky;
  const mag = Math.min(1, Math.hypot(jx, jy));
  if (P.state === 'fly') {
    if (myKite) { myKite.sx = clamp(jx, -1, 1); myKite.sy = clamp(jy, -1, 1); }
    animPerson(pr, 'fly', dt, 0, time, myKite && myKite.pull ? 1 : 0);
    if (myKite) P.yaw = Math.atan2(myKite.pos.x - P.p.x, myKite.pos.z - P.p.z);
  } else if (mag > 0.08) {
    const f = [Math.sin(cam.yaw), Math.cos(cam.yaw)], r = [-Math.cos(cam.yaw), Math.sin(cam.yaw)];
    const mx = f[0] * -jy + r[0] * jx, mz = f[1] * -jy + r[1] * jx; const ml = Math.hypot(mx, mz) || 1;
    const spd = (mag > 0.7 ? 7 : 3.6) * (SV.energy < 10 ? 0.75 : 1) * (P.carrying ? 0.8 : 1);
    const dx = mx / ml * spd * mag * dt, dz = mz / ml * spd * mag * dt;
    tryMove(P.p.x + dx, P.p.z, dx, 0); tryMove(P.p.x, P.p.z + dz, 0, dz);
    P.p.x = clamp(P.p.x, -11.5, SIZE + 11.5); P.p.z = clamp(P.p.z, -11.5, SIZE + 11.5);
    P.yaw = Math.atan2(mx, mz) * 1; P.speed = spd * mag;
    if (P.onGround) animPerson(pr, mag > 0.7 ? 'run' : 'walk', dt, P.speed);
    if (mag > 0.7) SV.energy = Math.max(0, SV.energy - dt * 0.15);
  } else { P.speed = 0; if (P.onGround) animPerson(pr, 'idle', dt); }
  // gravity
  const ground = surfaceAt(P.p.x, P.p.z, P.p.y);
  if (P.p.y > ground + 0.01 || P.vy > 0) {
    P.vy -= 20 * dt; P.p.y += P.vy * dt; P.onGround = false;
    if (P.p.y <= ground) { P.p.y = ground; P.vy = 0; P.onGround = true; }
  } else { P.p.y = ground; P.onGround = true; P.vy = 0; }
  pr.root.position.copy(P.p);
  pr.root.rotation.y = lerpAngle(pr.root.rotation.y, P.yaw, Math.min(1, dt * 12));
  if (P.carrying) { P.carrying.position.set(P.p.x + Math.sin(P.yaw) * 0.35, P.p.y + 1.25, P.p.z + Math.cos(P.yaw) * 0.35); pr.armL.rotation.x = -1.2; pr.armR.rotation.x = -1.2; }
}
function lerpAngle(a, b, k) { return a + angDiff(b, a) * k; }

function updateMyKite(dt, time) {
  if (!myKite) return;
  if (G.mode === 'two') { myKite.sx = input.jx; myKite.sy = input.jy; }
  else if (P.state === 'fly') { const [kx, ky] = keyAxes(); myKite.sx = clamp(input.jx + kx, -1, 1); myKite.sy = clamp(input.jy + ky, -1, 1); }
  myKite.pull = input.pull || !!input.keys.KeyJ; myKite.slack = input.slack || !!input.keys.KeyK;
  if (G.mode !== 'two') handPos(myKite.anchor);
  const energyF = SV.energy < 15 ? 0.55 : 1;
  if (myKite.pull) SV.energy = Math.max(0, SV.energy - dt * 1.2);
  if (SV.energy < 15 && !G.hungryShown) { G.hungryShown = 1; banner(t('hungry'), 2.5, 'red'); }
  if (SV.energy > 30) G.hungryShown = 0;
  const crashed = stepKite(myKite, dt, time, energyF);
  A.setSarr(myKite.slack && myKite.L < myKite.maxL ? 1 : myKite.reeling ? 0.6 : 0);
  if (myKite.reeling && myKite.L < 1.5) { endFly(); return; }
  if (crashed && !G.pech) { banner(t('kiteFell')); A.sfx.bad(); endFly(); if (G.mode === 'duel' || G.mode === 'two') relaunchSoon(); return; }
  // random events
  if (G.mode === 'world' && !G.pech && !G.qte) {
    if (myKite.slack && myKite.L > myKite.maxL * 0.8 && R() < dt * 0.03) startTangle();
    const h = G.area.home; const atHome = Math.hypot(P.p.x - h[0], P.p.z - h[1]) < 4;
    if (atHome && R() < dt * 0.008 && myKite.L > 15) startFirkiDrop();
  }
}

// ============ camera ============
function toggleKiteCam() {
  if (!myKite) return; cam.kite = !cam.kite; $('bKcam').classList.toggle('on', cam.kite);
  if (cam.kite) { const a = myKite.anchor, k = myKite.pos; cam.kYaw = Math.atan2(a.x - k.x, a.z - k.z); cam.kPitch = 0.15; cam.kIdle = 0; banner(t('spin360'), 1.6); }
  A.sfx.click();
}
function updateCamera(dt) {
  if (G.photo) {
    const tgt = _v.copy(P.p).add(new THREE.Vector3(0, 1.4, 0));
    const d = 7;
    cam.pos.set(tgt.x - Math.sin(cam.yaw) * Math.cos(cam.pitch) * d, tgt.y + Math.sin(cam.pitch) * d + 0.5, tgt.z - Math.cos(cam.yaw) * Math.cos(cam.pitch) * d);
    camera.position.copy(cam.pos); camera.lookAt(tgt); return;
  }
  if (G.mode === 'two' && G.two) {
    const a = G.two.camPos; camera.position.lerp(a, dt * 2); camera.lookAt(G.two.camLook); return;
  }
  let want = new THREE.Vector3(), look = new THREE.Vector3();
  if (G.slow > 0 && G.slowTarget) {
    look.copy(G.slowTarget.pos); const anc = myKite ? myKite.anchor : P.p;
    want.copy(anc).lerp(look, 0.55); want.y += 2;
    const side = new THREE.Vector3(-(look.z - anc.z), 0, look.x - anc.x).normalize().multiplyScalar(6); want.add(side);
  } else if (P.state === 'fly' && myKite && cam.kite) {
    // 360° kite cam: circle round the flying kite, drag to turn, slow spin when left alone
    cam.kIdle += dt; if (cam.kIdle > 2) cam.kYaw += dt * 0.35;
    const r = 3.2 * myKite.mesh.scale.x, k = myKite.pos;
    look.copy(k);
    want.set(k.x + Math.sin(cam.kYaw) * Math.cos(cam.kPitch) * r, k.y + Math.sin(cam.kPitch) * r, k.z + Math.cos(cam.kYaw) * Math.cos(cam.kPitch) * r);
    cam.pos.lerp(want, Math.min(1, dt * 6)); cam.look.copy(look);
    camera.position.copy(cam.pos); camera.lookAt(cam.look); return;
  } else if (P.state === 'fly' && myKite) {
    const a = myKite.anchor, k = myKite.pos;
    const dir = _v2.set(k.x - a.x, 0, k.z - a.z).normalize();
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    want.copy(a).addScaledVector(dir, -5.2).addScaledVector(side, 1.9); want.y += 0.9;
    look.copy(a).lerp(k, 0.3); look.y -= 1.2;
    cam.yaw = Math.atan2(dir.x, dir.z);
  } else {
    const tgt = look.copy(P.p); tgt.y += 1.6;
    const d = cam.dist;
    const back = new THREE.Vector3(-Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), -Math.cos(cam.yaw) * Math.cos(cam.pitch));
    let dd = d;
    for (let s = 0.5; s <= d; s += 0.5) { const q = tgt.clone().addScaledVector(back, s); if (G.area.cellTop(q.x, q.z) > q.y - 0.3) { dd = Math.max(1.2, s - 0.6); break; } }
    want.copy(tgt).addScaledVector(back, dd);
  }
  const k = Math.min(1, dt * (P.state === 'fly' ? 3 : 8));
  cam.pos.lerp(want, k); cam.look.lerp(look, k);
  camera.position.copy(cam.pos); camera.lookAt(cam.look);
}

// ============ friend, family, crowd ============
function updatePeople(dt, time) {
  const fr = family.friend; if (!fr) return;
  // friend follows the player; holds the spool when flying
  const fp = fr.root.position;
  let tx, tz;
  if (P.state === 'fly' && myKite) { const back = Math.atan2(myKite.pos.x - P.p.x, myKite.pos.z - P.p.z); tx = P.p.x - Math.sin(back) * 1.3 + Math.cos(back) * 0.5; tz = P.p.z - Math.cos(back) * 1.3 - Math.sin(back) * 0.5; }
  else { tx = P.p.x - Math.sin(P.yaw) * 1.6 + 0.6; tz = P.p.z - Math.cos(P.yaw) * 1.6; }
  const dx = tx - fp.x, dz = tz - fp.z, d = Math.hypot(dx, dz);
  if (d > 12) { fp.set(tx, P.p.y, tz); }
  else if (d > 0.35) { const s = Math.min(d * 3, 7.5) * dt; fp.x += dx / d * s; fp.z += dz / d * s; fr.root.rotation.y = Math.atan2(dx, dz); animPerson(fr, 'walk', dt, d * 2); }
  else if (P.state === 'fly' && myKite) { fr.root.rotation.y = Math.atan2(myKite.pos.x - fp.x, myKite.pos.z - fp.z); animPerson(fr, 'firki', dt); }
  else animPerson(fr, 'idle', dt);
  const top = surfaceAt(fp.x, fp.z, P.p.y + 0.3);
  fp.y = Math.abs(top - P.p.y) > 2 ? lerp(fp.y, P.p.y, dt * 6) : lerp(fp.y, top, dt * 10);
  G.nextFriendLine -= dt;
  if (G.nextFriendLine <= 0) { G.nextFriendLine = 35 + R() * 30; if (G.mode === 'world') chat(tl(pick(COMM.friend))); }
  // family
  animPerson(family.ba, 'idle', dt);
  animPerson(family.papa, myKite ? 'cheer' : 'idle', 0); animPerson(family.papa, 'idle', dt);
  if (family.bro.cheer > 0) { family.bro.cheer -= dt; animPerson(family.bro, 'cheer', dt); } else animPerson(family.bro, 'idle', dt);
  for (const c of G.crowd) { if (c.cheer > 0) { c.cheer -= dt; animPerson(c.p, 'cheer', dt); } else animPerson(c.p, 'idle', dt); }
}

// ============ interactions ============
function findAct() {
  if (P.state !== 'walk') return null;
  const p = P.p; const near = (x, z, y, r) => Math.hypot(x - p.x, z - p.z) < r && Math.abs(y - p.y) < 2;
  if (!P.carrying) for (const h of G.hurt) if (near(h.pos.x, h.pos.z, h.pos.y, 1.8)) return { k: 'pick', label: '🕊️ ' + t('pick'), h };
  for (const s of G.area.stalls) if (near(s.x, s.z, 0, 2.8)) {
    if (s.kind === 'kendra') return P.carrying ? { k: 'give', label: '🕊️ ' + t('give') } : null;
    if (s.kind === 'food') return { k: 'food', label: '🍽️ ' + t('eat') };
    if (s.kind === 'kite') return { k: 'shop', label: '🪁 ' + t('openShop') };
  }
  if (G.dancers.length) { const [gx, gz] = G.area.feat.garba; if (near(gx, gz, 0, 6)) return { k: 'garba', label: '💃 ' + t('garba') }; }
  const fam = [['ba', '👵 ' + t('talk')], ['papa', '👨 ' + t('tips')]];
  for (const [id, lb] of fam) { const q = family[id].root.position; if (near(q.x, q.z, q.y, 1.8)) return { k: id, label: lb }; }
  return null;
}
function doAct() {
  const a = G.act; if (!a || G.paused) return;
  if (a.k === 'pick') { P.carrying = a.h.m; G.dyn.remove(a.h.mark); G.hurt.splice(G.hurt.indexOf(a.h), 1); banner(t('carrying'), 2); A.sfx.bird(); }
  else if (a.k === 'give') { G.dyn.remove(P.carrying); P.carrying = null; stat('bird'); addCoins(60); banner(t('birdSaved'), 2.6, 'gold'); A.sfx.good(); }
  else if (a.k === 'food') openFood(false);
  else if (a.k === 'shop') openShop();
  else if (a.k === 'garba') openGarbaGame();
  else if (a.k === 'ba') { if (SV.time - SV.lastChikki > 90 || SV.time < SV.lastChikki) { SV.lastChikki = SV.time; SV.energy = Math.min(100, SV.energy + 30); chat(t('chikki')); A.sfx.good(); } else chat(t('baLater')); }
  else if (a.k === 'papa') chat(tl(pick(COMM.tips)));
  updateButtons();
}

// ============ shove & scissors ============
function findPushTarget() {
  if (P.state !== 'walk') return null;
  for (const f of G.flyers) {
    if (!f.k || f.human || !(f.state === 'fly' || f.state === 'launch')) continue;
    const q = f.person.root.position; if (Math.hypot(q.x - P.p.x, q.z - P.p.z) < 1.8 && Math.abs(q.y - P.p.y) < 1.2) return { f };
  }
  for (const k of G.kids) { if (!k.carry) continue; const q = k.p.root.position; if (Math.hypot(q.x - P.p.x, q.z - P.p.z) < 1.8 && Math.abs(q.y - P.p.y) < 1.5) return { kid: k }; }
  return null;
}
function findSnipTarget() {
  if (!SV.katar || !(P.state === 'walk' || P.state === 'fly')) return null;
  const hpnt = handPos(new THREE.Vector3());
  let best = null, bd = 2.2;
  for (const f of G.flyers) {
    if (!f.k || f.human || f.k.L < 4) continue;
    const r = segDist(hpnt, hpnt.clone().add(new THREE.Vector3(0, 0.01, 0)), f.k.anchor, f.k.pos);
    if (r.d < bd && r.t > 0.03) { bd = r.d; best = f; }
  }
  return best;
}
function doPush() {
  const tg = G.pushT; if (!tg || G.paused) return;
  { const q = (tg.f ? tg.f.person : tg.kid.p).root.position; P.yaw = Math.atan2(q.x - P.p.x, q.z - P.p.z); }
  const pr = P.person; pr.armL.rotation.x = pr.armR.rotation.x = -1.6;
  A.sfx.pop(); vib(60);
  if (tg.kid) {
    const k = tg.kid; const m = k.carry.mesh; k.p.root.remove(m);
    const pos = k.p.root.position.clone(); pos.x += 0.8; m.position.copy(pos); m.position.y += 0.1; m.rotation.set(-Math.PI / 2 + 0.2, 0, 1); m.scale.setScalar(1.5);
    G.dyn.add(m); const mark = sprite('⬇️', 1.2); mark.position.copy(pos).y += 2.2; G.dyn.add(mark);
    G.loots.push({ mesh: m, mark, pos, design: k.carry.design, typ: k.carry.typ, from: 'ai', life: 40 });
    k.carry = null; k.dazed = 2.5; k.life = 4;
    banner(t('kidDrop'), 2, 'gold'); return;
  }
  const f = tg.f, k = f.k;
  if (f.isDada) { knockPlayer(); comm(['દાદાને ધક્કો? દાદાએ ઊલટો ધક્કો માર્યો 😂👑', 'दादा को धक्का? दादा ने उल्टा धक्का मारा 😂👑', 'Shove Dada? Dada shoved you right back 😂👑'][SV.lang]); return; }
  f.k = null; f.state = 'down'; f.down = 3.5;
  comm(tl(pick(COMM.pushed)).replace('{n}', f.name)); cheerNear(P.p, 30);
  if (!myKite && SV.spare >= 0) { // grab the string: the kite is now yours
    myKite = k; P.state = 'fly'; k.maxL = Math.max(firki(SV.eq.firki).len, k.L + 5); k.reeling = false; k.pull = k.slack = false;
    handPos(k.anchor); stat('loot'); SV.album[k.typ.id + ':' + (k.design.cname || 'red')] = 1; SV.spare++;
    banner(t('stolen'), 2.2, 'gold'); A.sfx.good();
  } else { cutKite(k, 'ai', f); }
  updateButtons();
}
function doSnip() {
  const f = G.snipT; if (!f || !f.k || G.paused) return;
  if (G.pech && G.pech.f === f) { G.pech = null; $('pechBar').classList.add('hide'); }
  cutKite(f.k, 'ai', f); f.k = null; f.state = 'gone'; f.leave = 3;
  A.sfx.pech(); vib(50); banner(t('snipped'), 2, 'gold'); addCoins(15); stat('cut');
  comm(tl(pick(COMM.snipVictim)).replace('{n}', f.name));
  updateButtons();
}
function knockPlayer() {
  if (P.state === 'climb') return;
  if (myKite) return;
  P.state = 'stun'; P.stun = 1.6; A.sfx.pop(); vib(150);
  banner(t('revenge'), 2.2, 'red'); updateButtons();
}

// ============ HUD ============
let minimapBg = null; const mmc = $('mini'); const mmg = mmc.getContext('2d');
function drawMinimap() {
  if (!minimapBg) return;
  const w = mmc.width; mmg.clearRect(0, 0, w, w);
  mmg.save(); mmg.beginPath(); mmg.arc(w / 2, w / 2, w / 2 - 2, 0, 7); mmg.clip();
  const sc = 2.2; // px per m
  mmg.translate(w / 2, w / 2); mmg.scale(sc, sc); mmg.translate(-P.p.x, -P.p.z);
  mmg.drawImage(minimapBg, 0, 0, SIZE, SIZE);
  const dot = (x, z, c, r = 2) => { mmg.fillStyle = c; mmg.beginPath(); mmg.arc(x, z, r, 0, 7); mmg.fill(); };
  for (const s of G.area.stalls) dot(s.x, s.z, s.kind === 'kendra' ? '#fff' : s.kind === 'kite' ? '#ff5fa2' : '#f77f00', 2.2);
  const h = G.area.home; dot(h[0], h[1], '#06d6a0', 2.6);
  for (const f of G.flyers) if (f.k) dot(f.k.pos.x, f.k.pos.z, f.isDada ? '#000' : '#e63946', f.isDada ? 2.8 : 1.6);
  for (const l of G.loots) dot(l.pos.x, l.pos.z, '#ffd23f', 2.4);
  for (const l of G.free) dot(l.pos.x, l.pos.z, '#ffd23f', 1.8);
  for (const b of G.hurt) dot(b.pos.x, b.pos.z, '#ff006e', 2.4);
  if (G.dancers.length) dot(G.area.feat.garba[0], G.area.feat.garba[1], '#9d4edd', 3);
  if (myKite) dot(myKite.pos.x, myKite.pos.z, '#3a86ff', 2);
  mmg.restore();
  // player arrow
  mmg.save(); mmg.translate(w / 2, w / 2); mmg.rotate(-P.yaw + Math.PI);
  mmg.fillStyle = '#fff'; mmg.strokeStyle = '#000'; mmg.lineWidth = 1.5; mmg.beginPath(); mmg.moveTo(0, -7); mmg.lineTo(5, 5); mmg.lineTo(-5, 5); mmg.closePath(); mmg.fill(); mmg.stroke(); mmg.restore();
  // wind arrow on rim
  mmg.save(); mmg.translate(w / 2, w / 2); mmg.rotate(Math.PI - G.wind.dir);
  mmg.fillStyle = '#4cc9f0'; mmg.beginPath(); mmg.moveTo(0, w / 2 - 3); mmg.lineTo(5, w / 2 - 13); mmg.lineTo(-5, w / 2 - 13); mmg.fill(); mmg.restore();
}
let hudT = 0;
function updateHUD(dt) {
  hudT -= dt; if (hudT > 0) return; hudT = 0.12;
  const h = SV.time / 60;
  const dayName = SV.day % 2 === 1 ? t('uttarayan') : t('vasi');
  $('clock').textContent = G.mode === 'world' ? `${t('day')} ${SV.day} · ${dayName} · ${fmtTime(SV.time)}` : '';
  $('coins').textContent = '∞';
  $('enFill').style.width = SV.energy + '%';
  $('kitesN').textContent = '∞';
  $('windTxt').textContent = Math.round(G.wind.s * 30) + ' km/h';
  $('windArrow').style.transform = `rotate(${(-G.wind.dir + cam.yaw) * 180 / Math.PI}deg)`;
  if (myKite) {
    $('dorFill').style.width = (myKite.L / myKite.maxL * 100) + '%';
    $('dorTxt').textContent = `${Math.round(myKite.L)}/${myKite.maxL} m`;
    $('hpFill').style.width = myKite.hp + '%';
    $('tenFill').style.width = (myKite.tension * 100) + '%';
  }
  drawMinimap();
  updateButtons();
}
let lastBtnKey = '';
function updateButtons() {
  if (G.mode === 'title') return;
  const fly = P.state === 'fly';
  G.act = G.mode === 'world' ? findAct() : null;
  const grab = nearestGrabbable();
  const wallNear = P.wall && G.tm - P.wall.t < 0.35;
  G.pushT = G.mode === 'world' ? findPushTarget() : null;
  G.snipT = G.mode === 'world' ? findSnipTarget() : null;
  const key = [fly, !!G.act && G.act.label, !!grab, wallNear, G.night > 0.5 && SV.tukkal > 0, canLaunch(), G.mode, !!G.pushT, !!G.snipT].join('|');
  if (key === lastBtnKey) return; lastBtnKey = key;
  const two = G.mode === 'two'; $('hud').classList.toggle('two', two);
  $('walkBtns').classList.toggle('hide', fly || two);
  $('flyBtns').classList.toggle('hide', !fly || two);
  $('flyHud').classList.toggle('hide', !fly && !two);
  $('twoBtns').classList.toggle('hide', !two);
  $('joyR').classList.toggle('hide', !two);
  $('look').classList.toggle('hide', fly || two);
  $('bJump').textContent = wallNear ? '🧗 ' + t('climb') : '⤴️ ' + t('jump');
  $('bLaunch').textContent = '🪁 ' + t('launch'); $('bLaunch').classList.toggle('dim', !canLaunch());
  $('bAct').classList.toggle('hide', !G.act); if (G.act) $('bAct').textContent = G.act.label;
  $('bLoot').classList.toggle('hide', !grab); $('bLoot2').classList.toggle('hide', !grab);
  $('bPush').classList.toggle('hide', !G.pushT); $('bPush').textContent = t('push');
  $('bCut').classList.toggle('hide', !G.snipT); $('bCut2').classList.toggle('hide', !G.snipT); $('bCut').textContent = $('bCut2').textContent = t('cutStr');
  $('bTukkal').classList.toggle('hide', !(G.night > 0.5 && SV.tukkal > 0) || fly);
  $('bTukkal').textContent = `🏮 ${t('tukkal')} ×${SV.tukkal}`;
}
function setLabels() {
  document.documentElement.lang = ['gu', 'hi', 'en'][SV.lang];
  $('bPull').textContent = '💪 ' + t('pull'); $('bSlack').textContent = '〰️ ' + t('slack'); $('bReel').textContent = '🧵 ' + t('reel'); $('bKcam').textContent = '🔄 360°';
  $('bPull1').textContent = t('pull'); $('bSlack1').textContent = t('slack'); $('bPull2').textContent = t('pull'); $('bSlack2').textContent = t('slack');
  $('bLoot').textContent = '🙌 ' + t('loot'); $('bLoot2').textContent = '🙌 ' + t('loot');
  $('lblWind').textContent = t('wind'); $('lblDor').textContent = t('dor'); $('lblHp').textContent = t('kiteHealth');
  $('pechLbl').textContent = t('pech') + '  ' + t('pechHint');
  $('rotate').textContent = t('rotate');
  lastBtnKey = '';
}

// ============ modals ============
function openModal(html, cls = '') {
  stopViewer(); G.paused = true; const m = $('modal'); m.className = cls; $('mbox').innerHTML = html; m.classList.remove('hide');
  $('mbox').scrollTop = 0;
}
function closeModal() {
  stopViewer(); $('modal').classList.add('hide'); if (G.mode !== 'title') G.paused = false; persist(); stopMini();
}
$('modal').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; A.initAudio(); A.sfx.click();
  const a = b.dataset.a, v = b.dataset.v;
  ACTIONS[a] && ACTIONS[a](v, b);
});
const ACTIONS = {};
const btn = (a, label, v = '', cls = '') => `<button class="mb ${cls}" data-a="${a}" data-v="${v}">${label}</button>`;
const head = (title) => `<div class="mh"><h2>${title}</h2>${btn('close', '✕', '', 'x')}</div>`;
ACTIONS.close = () => { if (G.mode === 'title') openTitle(); else closeModal(); };

function openTitle() {
  G.mode = 'title'; G.paused = true;
  $('hud').classList.add('hide');
  const has = SV.stats.launch > 0;
  openModal(`<div class="title"><div class="logo">🪁</div><h1>${t('title')}</h1><p class="sub">${t('subtitle')}</p>
  <div class="col">${btn('play', '▶️ ' + (has ? t('cont') : t('play')), '', 'big')}
  ${btn('duel', '⚔️ ' + t('duel'))}${btn('two', '👥 ' + t('twoP'))}${btn('settings', '⚙️ ' + t('settings'))}</div>
  <div class="langs">${['ગુજરાતી', 'हिंदी', 'English'].map((l, i) => btn('lang', l, i, SV.lang === i ? 'sel' : '')).join('')}</div>
  <p class="tiny">${tl(curArea().name)}, ${tl(curCity().name)} · ${t('day')} ${SV.day}</p></div>`, 'titleM');
}
ACTIONS.lang = v => { SV.lang = +v; persist(); setLabels(); if (G.mode === 'title') openTitle(); else openSettings(); };
ACTIONS.play = () => startWorld();
ACTIONS.duel = () => startDuel();
ACTIONS.two = () => startTwo();
ACTIONS.settings = () => openSettings();
function startWorld() {
  G.mode = 'world'; A.initAudio(); A.setSound(SV.sound);
  if (!G.area || G.areaMode !== 'world') { loadArea(); G.areaMode = 'world'; }
  phaseInit();
  $('hud').classList.remove('hide'); closeModal(); G.paused = false;
  tryLandscape();
  if (!SV.stats.launch) setTimeout(() => banner(t('welcome'), 5), 600);
  if (realDay) setTimeout(() => banner(t('realDay'), 4, 'gold'), 6000);
  else if (SV.day % 2 === 0) setTimeout(() => banner(t('vasiBonus'), 3.5, 'gold'), 1500);
  lastBtnKey = ''; updateButtons();
}
function tryLandscape() {
  try { const d = document.documentElement; if (!document.fullscreenElement && d.requestFullscreen && !window.AndroidBridge) d.requestFullscreen().then(() => screen.orientation?.lock?.('landscape').catch(() => { })).catch(() => { }); } catch (e) { }
}
function openMenu() {
  if (G.mode === 'title') return;
  openModal(`${head('☰')}<div class="grid">
  ${btn('resume', '▶️ ' + t('resume'))}${btn('map', '🗺️ ' + t('map'))}${btn('shop', '🪁 ' + t('shop'))}${btn('craft', '🛠️ ' + t('craft'))}
  ${btn('missions', '📋 ' + t('missions'))}${btn('album', '📒 ' + t('album'))}${btn('board', '🏆 ' + t('board'))}${btn('music', '🎵 ' + t('music'))}
  ${btn('photo', '📷 ' + t('photo'))}${btn('settings', '⚙️ ' + t('settings'))}${btn('home', '🏠 ' + t('home'))}</div>
  <p class="tiny">🪁 ${t('kites')}: ${SV.spare} · 🩹 ${SV.tape} · 🏮 ${SV.tukkal} · 💪 ${t('energy')}: ${Math.round(SV.energy)}%</p>`);
}
ACTIONS.resume = () => closeModal();
ACTIONS.map = () => openMap();
ACTIONS.shop = (v) => openShop(v);
ACTIONS.craft = () => openCraft();
ACTIONS.missions = () => openMissions();
ACTIONS.album = () => openAlbum();
ACTIONS.board = () => openBoard();
ACTIONS.music = () => openMusic();
ACTIONS.photo = () => startPhoto();
ACTIONS.home = () => { endModes(); openTitle(); };

// ---- settings
function openSettings() {
  const row = (lbl, a, opts, cur) => `<div class="row"><b>${lbl}</b><div>${opts.map((o, i) => btn(a, o, i, cur === i ? 'sel' : '')).join('')}</div></div>`;
  openModal(`${head('⚙️ ' + t('settings'))}
  ${row(t('language'), 'lang', ['ગુજરાતી', 'हिंदी', 'English'], SV.lang)}
  ${row(t('graphics'), 'gfx', [t('low'), t('med'), t('high')], SV.gfx)}
  ${row(t('sound'), 'snd', [t('on'), t('off')], SV.sound ? 0 : 1)}
  ${row(t('vibrate'), 'vib', [t('on'), t('off')], SV.vib ? 0 : 1)}`);
}
ACTIONS.gfx = v => { SV.gfx = +v; applyGfx(); persist(); openSettings(); };
ACTIONS.snd = v => { SV.sound = v === '0'; A.setSound(SV.sound); openSettings(); };
ACTIONS.vib = v => { SV.vib = v === '0'; openSettings(); };

// ---- map
let mapCity = null;
function openMap() {
  if (G.mode !== 'world') return;
  mapCity = mapCity ?? SV.city;
  const c = CITIES[mapCity];
  openModal(`${head('🗺️ ' + t('map'))}<div class="mapwrap"><canvas id="gujMap" width="300" height="300"></canvas>
  <div class="areas"><div class="ctabs">${CITIES.map((cc, i) => btn('mapCity', tl(cc.name), i, i === mapCity ? 'sel' : '')).join('')}</div>
  ${c.areas.map((a, i) => { const here = mapCity === SV.city && i === SV.area; return `<div class="area ${here ? 'here' : ''}"><div><b>${tl(a.name)}</b><small>${tl(a.desc)}</small></div>${here ? `<span class="tag">📍 ${t('youAreHere')}</span>` : btn('travel', t('travel'), mapCity + ':' + i)}</div>`; }).join('')}
  </div></div>`, 'wide');
  drawGujarat($('gujMap'));
}
ACTIONS.mapCity = v => { mapCity = +v; openMap(); };
ACTIONS.travel = v => {
  const [ci, ai] = v.split(':').map(Number);
  SV.city = ci; SV.area = ai; mapCity = ci; persist();
  $('loading').classList.remove('hide');
  closeModal(); G.paused = true;
  setTimeout(() => { loadArea(); phaseInit(); $('loading').classList.add('hide'); G.paused = false; banner('📍 ' + tl(curArea().name) + ', ' + tl(curCity().name), 3, 'gold'); }, 60);
};
const GUJ = [[68.2, 23.6], [68.9, 24.3], [70.0, 24.6], [71.2, 24.6], [72.5, 24.5], [73.4, 24.3], [74.0, 23.5], [74.3, 22.9], [73.9, 22.0], [73.8, 21.2], [73.2, 20.7], [72.8, 20.2], [72.6, 21.0], [72.6, 21.8], [72.3, 22.3], [71.9, 21.3], [71.0, 20.8], [70.2, 21.0], [69.2, 21.9], [69.0, 22.4], [69.7, 22.8], [70.3, 22.9], [69.5, 23.1], [68.6, 23.2]];
function drawGujarat(cv) {
  const g = cv.getContext('2d'), w = cv.width;
  const px = ([lo, la]) => [(lo - 67.8) / 6.8 * w, (24.9 - la) / 5.0 * w];
  g.fillStyle = '#7fc8f8'; g.fillRect(0, 0, w, w);
  g.fillStyle = '#e9d8a6'; g.strokeStyle = '#9c6644'; g.lineWidth = 2; g.beginPath(); GUJ.forEach((p, i) => { const [x, y] = px(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = 'rgba(0,0,0,.35)'; g.font = 'bold 16px sans-serif'; g.textAlign = 'center'; g.fillText(SV.lang === 2 ? 'GUJARAT' : SV.lang === 1 ? 'गुजरात' : 'ગુજરાત', w * 0.36, w * 0.42);
  CITIES.forEach((c, i) => {
    const [x, y] = px(c.lonlat);
    g.fillStyle = i === SV.city ? '#e63946' : i === mapCity ? '#3a86ff' : '#264653';
    g.beginPath(); g.arc(x, y, i === mapCity ? 8 : 6, 0, 7); g.fill();
    g.fillStyle = '#111'; g.font = 'bold 13px sans-serif'; g.textAlign = 'left'; g.fillText(tl(c.name), x + 10, y + 4);
    if (i === SV.city) { g.font = '18px serif'; g.fillText('📍', x - 9, y - 8); }
  });
}

// ---- shop
let shopTab = 'kite';
function openShop(tab) {
  if (tab) shopTab = tab;
  const tabs = [['kite', t('kites')], ['manjo', t('manjo')], ['firki', t('firki')], ['items', t('items')], ['decor', t('decor')]];
  let items = '';
  const card = (title, sub, price, a, v, state) => `<div class="card"><b>${title}</b><small>${sub}</small>${state === 'use' ? btn(a, t('use'), v) : state === 'inuse' ? `<span class="tag">✅ ${t('inUse')}</span>` : state === 'owned' ? `<span class="tag">✅ ${t('owned')}</span>` : btn(a, `${t('buy')} 🪙${price}`, v, SV.coins < price ? 'dim' : '')}</div>`;
  const st = (kind, id) => SV.eq[kind] === id ? 'inuse' : SV.owned[kind].includes(id) ? 'use' : 'buy';
  if (shopTab === 'kite') items = KITE_TYPES.map(k => card('🪁 ' + tl(k.name), `⚡${k.speed} ⬆️${k.lift} ⚖️${k.stab}`, k.price, 'buyEq', 'kite:' + k.id, st('kite', k.id))).join('') + card('🪁 ' + t('spareKites'), `${t('kites')}: ${SV.spare}`, 50, 'buyItem', 'spare', 'buy');
  if (shopTab === 'manjo') items = MANJOS.map(k => card('🧵 ' + tl(k.name), `💪 ${k.str}`, k.price, 'buyEq', 'manjo:' + k.id, st('manjo', k.id))).join('');
  if (shopTab === 'firki') items = FIRKIS.map(k => card('🎡 ' + tl(k.name), `${k.len} m`, k.price, 'buyEq', 'firki:' + k.id, st('firki', k.id))).join('');
  if (shopTab === 'items') items = card('🩹 ' + t('tape'), `${SV.tape}`, 30, 'buyItem', 'tape', 'buy') + card('🏮 ' + t('tukkals'), `${SV.tukkal}`, 60, 'buyItem', 'tukkal', 'buy') + card('🎋 ' + t('vaas'), '', 250, 'buyItem', 'vaas', SV.vaas ? 'owned' : 'buy') + card('✂️ ' + t('katar'), '', 200, 'buyItem', 'katar', SV.katar ? 'owned' : 'buy');
  if (shopTab === 'decor') items = DECOR.map(d => card({ lights: '💡', toran: '🎏', umbrella: '⛱️', gadla: '🛏️', speaker: '🔊', flags: '🚩' }[d.id] + ' ' + t(d.id), t('homeRoof'), d.price, 'buyDecor', d.id, SV.owned.decor.includes(d.id) ? 'owned' : 'buy')).join('');
  openModal(`${head('🪁 ' + t('shop') + ` <span class="coin">🪙 ∞</span>`)}<div class="ctabs">${tabs.map(([id, l]) => btn('shopTab', l, id, id === shopTab ? 'sel' : '')).join('')}</div><div class="cards">${items}</div>`, 'wide');
}
ACTIONS.shopTab = v => openShop(v);
function pay(n) { A.sfx.coin(); return true; }
ACTIONS.buyEq = v => {
  const [kind, id] = v.split(':'); const list = kind === 'kite' ? KITE_TYPES : kind === 'manjo' ? MANJOS : FIRKIS;
  const it = list.find(x => x.id === id);
  if (!SV.owned[kind].includes(id)) { if (!pay(it.price)) return; SV.owned[kind].push(id); }
  SV.eq[kind] = id; persist(); openShop();
};
ACTIONS.buyItem = v => {
  const price = { spare: 50, tape: 30, tukkal: 60, vaas: 250, katar: 200 }[v];
  if ((v === 'vaas' && SV.vaas) || (v === 'katar' && SV.katar)) return;
  if (!pay(price)) return;
  if (v === 'spare') SV.spare += 5; if (v === 'tape') SV.tape += 3; if (v === 'tukkal') SV.tukkal += 3; if (v === 'vaas') SV.vaas = true; if (v === 'katar') SV.katar = true;
  persist(); openShop();
};
ACTIONS.buyDecor = v => { if (SV.owned.decor.includes(v)) return; const d = DECOR.find(x => x.id === v); if (!pay(d.price)) return; SV.owned.decor.push(v); buildDecor(); persist(); openShop(); };

// ---- food / nasta
function openFood(isBreak) {
  openModal(`${head(isBreak ? t('nastaTitle') : '🍽️ ' + t('stall'))}${isBreak ? `<p>${t('nastaText')}</p>` : ''}<div class="cards">${FOODS.map(f => `<div class="card food">${btn('eat', `<span class="em">${f.e}</span>${tl(f.name)}<small>+${f.en} ${t('energy')}${isBreak ? '' : ' · 🪙10'}</small>`, f.id + ':' + (isBreak ? 1 : 0))}</div>`).join('')}</div><p class="tiny">💪 ${t('energy')}: ${Math.round(SV.energy)}%</p>`, 'wide');
}
function openNasta() { if (G.mode === 'world') { if (myKite) endFly(); openFood(true); } }
ACTIONS.eat = v => {
  const [id, free] = v.split(':'); const f = FOODS.find(x => x.id === id);
  if (free !== '1' && !pay(10)) return;
  SV.energy = Math.min(100, SV.energy + f.en); stat('eat'); A.sfx.good();
  if (free === '1') { closeModal(); chat(`${f.e} ${tl(f.name)}! 😋`); } else openFood(false);
};

// ---- missions / album / board
function openMissions() {
  const ln = (title, have, need, done, coins) => `<div class="mrow ${done ? 'done' : ''}"><span>${done ? '✅' : '⬜'} ${title}</span><span>${Math.min(have, need)}/${need} · 🪙${coins}</span></div>`;
  openModal(`${head('📋 ' + t('missions'))}<h3>${t('daily')}</h3>${SV.daily.map(d => ln(tl(d.t).replace('{n}', d.n), SV.today[d.k] || 0, d.n, d.done, d.coins)).join('')}
  <h3>${t('story')}</h3>${STORY.map(m => ln(tl(m.t), SV.stats[m.need[0]] || 0, m.need[1], SV.story[m.id], m.coins)).join('')}`, 'wide');
}
function openAlbum() {
  let cells = '';
  for (const k of KITE_TYPES) for (const [cn, col] of KITE_COLORS) {
    const got = SV.album[k.id + ':' + cn];
    cells += `<div class="alb ${got ? 'got' : ''}" title="${tl(k.name)}"><i style="background:${got ? '#' + col.toString(16).padStart(6, '0') : '#555'}"></i><small>${got ? tl(k.name) : '?'}</small></div>`;
  }
  const n = Object.keys(SV.album).length;
  openModal(`${head('📒 ' + t('album') + ` ${n}/40`)}<div class="albg">${cells}</div>`, 'wide');
}
function openBoard() {
  const me = (SV.stats.cut || 0) * 10 + (SV.stats.loot || 0) * 5 + (SV.stats.bird || 0) * 20 + (SV.stats.dada || 0) * 50;
  const r2 = rng(99); const names = ['જીગો ઉસ્તાદ', 'પતંગ કિંગ ભાવેશ', 'ખાડિયાનો ખલીફા', 'સુરતી સ્ટાર', 'રાવપુરા રાજા', 'માંજાવાળી મીના', 'લપેટ લાલો', 'ચીલ ચિરાગ', 'ઢીલ ધવલ'];
  const rows = names.map(n => ({ n, s: Math.round((200 + r2() * 900) * (1 + SV.day * 0.08)) }));
  rows.push({ n: '⭐ ' + (SV.lang === 2 ? 'You' : SV.lang === 1 ? 'आप' : 'તમે'), s: me, me: 1 });
  rows.sort((a, b) => b.s - a.s);
  openModal(`${head('🏆 ' + t('board') + ' ' + t('offline'))}${rows.map((r, i) => `<div class="mrow ${r.me ? 'me' : ''}"><span>${i + 1}. ${r.n}</span><span>${r.s}</span></div>`).join('')}`);
}

// ---- workshop (crafting)
function openCraft() {
  openModal(`${head('🛠️ ' + t('craft'))}<div class="cards">
  <div class="card"><b>🧪 ${t('makeManjo')}</b><small>${t('quality')}: ${Math.round(SV.manjoBonus / 0.35 * 100)}% · 🪙40</small>${btn('mManjo', t('makeManjo'))}</div>
  <div class="card"><b>🪢 ${t('tieKinna')}</b><small>${t('balance')}: ${Math.round(SV.kinna * 100)}%</small>${btn('mKinna', t('tieKinna'))}</div>
  <div class="card"><b>🩹 ${t('repair')}</b><small>${t('kiteHealth')}: ${Math.round(SV.kiteHP)}% · 🩹${SV.tape}</small>${btn('repair', t('repair'), '', SV.kiteHP >= 100 ? 'dim' : '')}</div>
  <div class="card"><b>🎨 ${t('design')}</b><small>${tl(PATTERN_NAMES[SV.design.pattern])}</small>${btn('design', t('design'))}</div></div>`, 'wide');
}
ACTIONS.repair = () => { if (SV.kiteHP >= 100) return; if (SV.tape <= 0) { banner(t('needTape'), 2, 'red'); return; } SV.tape--; SV.kiteHP = 100; if (myKite) myKite.hp = 100; banner(t('repaired'), 2, 'gold'); A.sfx.good(); openCraft(); };
// manjo mini-game
let mini = null;
function stopMini() { if (mini) { cancelAnimationFrame(mini.raf); mini = null; } }
ACTIONS.mManjo = () => {
  if (!pay(40)) return;
  openModal(`${head('🧪 ' + t('makeManjo'))}<p>${t('makeManjoHint')}</p><canvas id="mg" width="520" height="90"></canvas><div class="row c">${btn('mTap', '👆 ' + t('tap'), '', 'big')}</div><p id="mgRes" class="tiny"></p>`, 'wide');
  mini = { k: 'manjo', x: 0, dir: 1, round: 0, score: 0, zone: 0.22, zc: 0.3 + R() * 0.4 };
  const cv = $('mg'), g = cv.getContext('2d');
  const loop = () => {
    if (!mini) return; mini.x += mini.dir * (0.012 + mini.round * 0.004); if (mini.x > 1 || mini.x < 0) mini.dir *= -1;
    g.fillStyle = '#3b2a1a'; g.fillRect(0, 0, 520, 90);
    g.fillStyle = '#e63946'; g.fillRect(10, 30, 500, 30);
    g.fillStyle = '#80ed99'; g.fillRect(10 + (mini.zc - mini.zone / 2) * 500, 30, mini.zone * 500, 30);
    g.fillStyle = '#fff'; g.fillRect(10 + mini.x * 500 - 3, 20, 6, 50);
    g.fillStyle = '#ffd23f'; g.font = '16px sans-serif'; g.fillText('✨'.repeat(mini.round), 10, 16);
    mini.raf = requestAnimationFrame(loop);
  };
  loop();
};
ACTIONS.mTap = () => {
  if (!mini) return;
  if (mini.k === 'manjo') {
    const d = Math.abs(mini.x - mini.zc); const ok = d < mini.zone / 2;
    mini.score += ok ? 1 - d / (mini.zone / 2) * 0.5 : 0; mini.round++; ok ? A.sfx.good() : A.sfx.bad();
    mini.zone *= 0.85; mini.zc = 0.2 + R() * 0.6;
    if (mini.round >= 5) {
      const q = mini.score / 5; SV.manjoBonus = Math.max(SV.manjoBonus, 0.35 * q); stat('manjo');
      $('mgRes').textContent = `${t('quality')}: ${Math.round(q * 100)}% ✅`; stopMini(); persist();
      setTimeout(openCraft, 1100);
    }
  }
};
ACTIONS.mKinna = () => {
  const off = (R() - 0.5) * 1.2;
  openModal(`${head('🪢 ' + t('tieKinna'))}<p>${t('tieKinnaHint')}</p><canvas id="mg" width="300" height="150"></canvas>
  <div class="row"><b>${t('left')}</b><input type="range" id="kl" min="0" max="100" value="50"></div><div class="row"><b>${t('right')}</b><input type="range" id="kr" min="0" max="100" value="50"></div>
  <div class="row c">${btn('kDone', '🪢 ' + t('done'), '', 'big')}</div>`, 'wide');
  mini = { k: 'kinna', off };
  const cv = $('mg'), g = cv.getContext('2d');
  const loop = () => {
    if (!mini) return;
    const v = ($('kl').value - $('kr').value) / 50 + mini.off; mini.v = v;
    g.clearRect(0, 0, 300, 150);
    g.save(); g.translate(150, 85); g.rotate(clamp(v, -1.2, 1.2) * 0.6 + Math.sin(performance.now() / 150) * Math.abs(v) * 0.15);
    g.fillStyle = '#ff5fa2'; g.beginPath(); g.moveTo(0, -60); g.lineTo(50, 0); g.lineTo(0, 60); g.lineTo(-50, 0); g.fill();
    g.strokeStyle = '#6b4423'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -60); g.lineTo(0, 60); g.stroke(); g.restore();
    g.fillStyle = Math.abs(v) < 0.08 ? '#80ed99' : '#ffd23f'; g.fillRect(148 + clamp(v, -1, 1) * 140, 4, 4, 18); g.fillStyle = '#fff'; g.fillRect(149, 0, 2, 26);
    mini.raf = requestAnimationFrame(loop);
  };
  loop();
};
ACTIONS.kDone = () => { if (!mini) return; SV.kinna = clamp(1 - Math.abs(mini.v) * 0.8, 0.5, 1); A.sfx.good(); stopMini(); persist(); openCraft(); };
// designer
let draft = null;
ACTIONS.design = () => { draft = { ...SV.design }; openDesigner(); };
function openDesigner() {
  const sw = (a, cur) => KITE_COLORS.map(([n, c]) => `<button class="sw ${cur === c ? 'sel' : ''}" data-a="${a}" data-v="${c}" style="background:#${c.toString(16).padStart(6, '0')}"></button>`).join('');
  openModal(`${head('🎨 ' + t('design'))}<div class="designer"><div class="kv"><canvas id="kprev"></canvas><div class="tiny">${t('spin360')}</div></div><div>
  <div class="row"><b>${t('color1')}</b><div>${sw('dc1', draft.c1)}</div></div>
  <div class="row"><b>${t('color2')}</b><div>${sw('dc2', draft.c2)}</div></div>
  <div class="row"><b>${t('pattern')}</b><div>${PATTERNS.map(p => btn('dpat', tl(PATTERN_NAMES[p]), p, draft.pattern === p ? 'sel' : '')).join('')}</div></div>
  <div class="row"><b>${t('sticker')}</b><div>${STICKERS.map(s => btn('dst', s || '∅', s, draft.sticker === s ? 'sel' : '')).join('')}</div></div>
  <div class="row"><b>${t('name')}</b><input id="dname" maxlength="10" value="${(draft.name || '').replace(/"/g, '')}"></div>
  <div class="row c">${btn('dsave', '💾 ' + t('save'), '', 'big')}</div></div></div>`, 'wide');
  $('dname').addEventListener('input', e => { draft.name = e.target.value; prevKite(); });
  prevKite();
}
// 360° kite viewer: drag to turn the kite all the way round, it spins by itself when left alone
let viewer = null, viewYaw = 0.5, viewPitch = 0.12;
function stopViewer() {
  if (!viewer) return; cancelAnimationFrame(viewer.raf);
  viewer.r.dispose(); viewer.r.forceContextLoss(); viewer = null;
}
function startViewer(cv, design) {
  stopViewer();
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(cv.clientWidth || 220, cv.clientHeight || 220, false);
  r.outputColorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x8a6a40, 2.4));
  const cm = new THREE.PerspectiveCamera(32, 1, 0.1, 50); cm.position.set(0, 0, 6);
  const k = makeKite(design, 1); k.position.y = 0.3; sc.add(k);
  viewer = { r, sc, cm, k, drag: null, idle: 0, raf: 0 };
  cv.onpointerdown = e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); viewer.drag = [e.clientX, e.clientY]; };
  cv.onpointermove = e => { if (!viewer || !viewer.drag) return; viewYaw += (e.clientX - viewer.drag[0]) * 0.012; viewPitch = clamp(viewPitch + (e.clientY - viewer.drag[1]) * 0.01, -1.4, 1.4); viewer.drag = [e.clientX, e.clientY]; viewer.idle = 0; };
  cv.onpointerup = cv.onpointercancel = () => { if (viewer) viewer.drag = null; };
  let last = performance.now();
  const loop = now => {
    if (!viewer) return; const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!viewer.drag) { viewer.idle += dt; if (viewer.idle > 1.5) viewYaw += dt * 0.9; }
    k.rotation.set(viewPitch, viewYaw, Math.sin(now / 900) * 0.06);
    r.render(sc, cm); viewer.raf = requestAnimationFrame(loop);
  };
  viewer.raf = requestAnimationFrame(loop);
}
function prevKite() {
  const cv = $('kprev'); if (!cv) return;
  if (viewer && viewer.r.domElement === cv) { redrawKite(viewer.k, draft); return; }
  startViewer(cv, draft);
}
ACTIONS.dc1 = v => { draft.c1 = +v; draft.cname = (KITE_COLORS.find(k => k[1] === +v) || ['red'])[0]; openDesigner(); };
ACTIONS.dc2 = v => { draft.c2 = +v; openDesigner(); };
ACTIONS.dpat = v => { draft.pattern = v; openDesigner(); };
ACTIONS.dst = v => { draft.sticker = v; openDesigner(); };
ACTIONS.dsave = () => { SV.design = { ...draft }; stat('design'); if (myKite) redrawKite(myKite.mesh, SV.design); persist(); A.sfx.good(); openCraft(); };

// ---- garba rhythm mini-game
function openGarbaGame() {
  if (myKite) endFly();
  openModal(`${head('💃 ' + t('garba'))}<p>${t('garbaHint')}</p><canvas id="mg" width="560" height="200"></canvas><div class="row c">${btn('gTap', '👏 ' + t('tap'), '', 'big')}</div><p id="mgRes" class="tiny"></p>`, 'wide');
  const start = performance.now() + 1200, beat = 60000 / 120;
  const notes = []; for (let i = 0; i < 24; i++) notes.push({ tm: start + i * beat * (i % 4 === 3 ? 1 : 1), hit: 0 });
  mini = { k: 'garba', notes, score: 0, start, beat, lastBeat: -1 };
  A.playTrack('garba');
  const cv = $('mg'), g = cv.getContext('2d');
  const loop = () => {
    if (!mini) return; const now = performance.now();
    g.fillStyle = '#2b2d42'; g.fillRect(0, 0, 560, 200);
    g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.beginPath(); g.arc(90, 100, 34, 0, 7); g.stroke();
    for (const n of mini.notes) {
      if (n.hit) continue; const x = 90 + (n.tm - now) / 1000 * 260;
      if (x < 40) { n.hit = -1; continue; } if (x > 600) continue;
      g.fillStyle = '#ff5fa2'; g.beginPath(); g.arc(x, 100, 26, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '22px serif'; g.textAlign = 'center'; g.fillText('👏', x, 108);
    }
    g.fillStyle = '#fff'; g.font = '18px sans-serif'; g.textAlign = 'left'; g.fillText(`${t('score')}: ${mini.score}`, 400, 30);
    if (mini.notes.every(n => n.hit)) { finishGarba(); return; }
    mini.raf = requestAnimationFrame(loop);
  };
  loop();
}
ACTIONS.gTap = () => {
  if (!mini || mini.k !== 'garba') return; const now = performance.now();
  let best = null, bd = 1e9; for (const n of mini.notes) if (!n.hit && Math.abs(n.tm - now) < bd) { bd = Math.abs(n.tm - now); best = n; }
  if (best && bd < 160) { best.hit = 1; mini.score += bd < 70 ? 2 : 1; A.sfx.dhol(true); vib(15); } else A.sfx.bad();
};
function finishGarba() {
  const s = mini.score; stopMini(); A.stopTrack();
  stat('garba'); addCoins(Math.round(s * 3.5));
  $('mgRes').textContent = `${t('score')}: ${s}/48 🎉 +${Math.round(s * 3.5)}🪙`;
}

// ---- music
let userSongs = [], songIdx = -1; const audioEl = new Audio(); audioEl.addEventListener('ended', () => nextSong());
function openMusic() {
  const cur = A.currentTrack();
  openModal(`${head('🎵 ' + t('music'))}<h3>${t('builtIn')}</h3><div class="row">${[['dhol', '🥁 Dhol Taal'], ['garba', '💃 Garba Raas'], ['flute', '🪈 Shant Savaar']].map(([id, n]) => btn('track', n, id, cur === id ? 'sel' : '')).join('')}</div>
  <h3>${t('yourSongs')}</h3><p class="tiny">${t('songsNote')}</p>
  <label class="mb file">📂 ${t('addSongs')}<input type="file" id="songIn" accept="audio/*" multiple hidden></label>
  <div class="songs">${userSongs.map((s, i) => btn('song', (i === songIdx && !audioEl.paused ? '🔊 ' : '🎵 ') + s.name.replace(/\.[^.]+$/, '').slice(0, 40), i, i === songIdx ? 'sel' : '')).join('')}</div>
  <div class="row">${btn('mStop', '⏹️ ' + t('stop'))}${btn('mNext', '⏭️ ' + t('next'))}<input type="range" id="vol" min="0" max="100" value="${SV.music * 100}"></div>`, 'wide');
  $('songIn').addEventListener('change', e => { for (const f of e.target.files) userSongs.push({ name: f.name, url: URL.createObjectURL(f) }); if (songIdx < 0 && userSongs.length) playSong(0); openMusic(); });
  $('vol').addEventListener('input', e => { SV.music = e.target.value / 100; audioEl.volume = SV.music; A.setMusicVol(SV.music); });
}
function playSong(i) { A.stopTrack(); songIdx = i; audioEl.src = userSongs[i].url; audioEl.volume = SV.music; audioEl.play().catch(() => { }); }
function nextSong() { if (userSongs.length) playSong((songIdx + 1) % userSongs.length); }
ACTIONS.track = v => { audioEl.pause(); songIdx = -1; A.initAudio(); A.setMusicVol(SV.music); A.playTrack(v); openMusic(); };
ACTIONS.song = v => { playSong(+v); openMusic(); };
ACTIONS.mStop = () => { audioEl.pause(); A.stopTrack(); openMusic(); };
ACTIONS.mNext = () => { if (userSongs.length) nextSong(); else { const ids = ['dhol', 'garba', 'flute']; const c = ids.indexOf(A.currentTrack()); A.playTrack(ids[(c + 1) % 3]); } openMusic(); };

// ---- day summary
function openSummary() {
  if (myKite) endFly();
  const td = SV.today;
  openModal(`${head('🌙 ' + t('daySummary') + ` · ${t('day')} ${SV.day}`)}
  <div class="sumg"><div>✂️<b>${td.cut || 0}</b>${t('cut')}</div><div>🙌<b>${td.loot || 0}</b>${t('looted')}</div><div>🕊️<b>${td.bird || 0}</b>${t('birds')}</div><div>💃<b>${td.garba || 0}</b>${t('garba')}</div></div>
  <div class="row c">${btn('nextDay', '🌅 ' + t('nextDay'), '', 'big')}</div>`);
}
ACTIONS.nextDay = () => {
  SV.day++; SV.time = 6.5 * 60; SV.manjoBonus = 0; SV.energy = 100; newDaily(); stopGarba();
  for (const tk of G.tukkals) G.dyn.remove(tk.s); G.tukkals = [];
  phaseInit(); persist(); closeModal();
  banner(`${t('newDay')} ${SV.day}: ${SV.day % 2 === 1 ? t('uttarayan') : t('vasi')} 🌅`, 3.5, 'gold');
  if (SV.dadaLvl > 1) setTimeout(() => comm(tl(COMM.dada[0])), 4000);
};

// ---- quick-time events
function startTangle() {
  G.qte = 'tangle'; G.paused = true;
  const box = $('qte'); box.innerHTML = `<p>${t('tangled')}</p>`; box.classList.remove('hide');
  let left = 5; const end = performance.now() + 6000;
  for (let i = 0; i < 5; i++) {
    const b = document.createElement('button'); b.className = 'knot'; b.textContent = '🪢';
    b.style.left = (10 + R() * 75) + '%'; b.style.top = (25 + R() * 55) + '%';
    b.onpointerdown = e => { e.preventDefault(); b.remove(); A.sfx.click(); vib(10); if (--left === 0) finish(true); };
    box.appendChild(b);
  }
  const tm = setTimeout(() => finish(false), 6000);
  function finish(ok) { clearTimeout(tm); box.classList.add('hide'); G.qte = null; G.paused = false; if (ok) { A.sfx.good(); } else if (myKite) { myKite.L *= 0.6; myKite.el *= 0.6; A.sfx.bad(); } }
}
function startFirkiDrop() {
  G.qte = 'firki'; G.paused = true;
  const box = $('qte'); box.innerHTML = `<p>${t('firkiDrop')}</p>`; box.classList.remove('hide');
  const b = document.createElement('button'); b.className = 'knot big'; b.textContent = '🎡 ' + t('catchIt');
  b.style.left = (20 + R() * 50) + '%'; b.style.top = (40 + R() * 30) + '%'; box.appendChild(b);
  family.bro.cheer = 2;
  const tm = setTimeout(() => finish(false), 2200);
  b.onpointerdown = e => { e.preventDefault(); finish(true); };
  function finish(ok) { clearTimeout(tm); box.classList.add('hide'); G.qte = null; G.paused = false; if (ok) A.sfx.good(); else if (myKite) { myKite.L *= 0.55; A.sfx.bad(); } }
}

// ---- photo mode
function startPhoto() {
  closeModal(); G.photo = true; $('hud').classList.add('photo');
  $('photoBar').classList.remove('hide'); banner(t('photoHint'), 2);
}
tap('bSnap', () => {
  renderer.render(scene, camera);
  const url = canvas.toDataURL('image/jpeg', 0.92);
  if (window.AndroidBridge && window.AndroidBridge.saveImage) { window.AndroidBridge.saveImage(url.split(',')[1]); }
  else { const a = document.createElement('a'); a.href = url; a.download = 'kaai-po-che-' + Date.now() + '.jpg'; a.click(); }
  banner(t('photoSaved'), 1.6); A.sfx.click();
});
tap('bPhotoX', () => { G.photo = false; $('hud').classList.remove('photo'); $('photoBar').classList.add('hide'); });

// ============ duel & two players ============
function endModes() {
  if (myKite) endFly(true);
  if (G.mode === 'duel' || G.mode === 'two') { clearDyn(); G.areaMode = null; G.duel = null; G.two = null; }
}
function setupArena() {
  loadArea(); G.areaMode = 'arena';
  SV.time = 14 * 60;
  stopGarba(); G.dancers = [];
}
function startDuel() {
  G.mode = 'duel'; A.initAudio(); setupArena();
  G.duel = { me: 0, cpu: 0, round: 1 };
  $('hud').classList.remove('hide'); closeModal(); G.paused = false; tryLandscape();
  duelRound();
}
function duelRound() {
  for (const f of G.flyers.slice()) { removeFlyer(f); } G.flyers = [];
  const h = G.area.home;
  const roof = G.area.randomRoof(Math.random, h[0], h[1], 12, 22);
  const f = spawnFlyer(false, roof, { manjo: 1.0 + G.duel.round * 0.12 }); f.aggr = 0.95; f.life = 9999; f.name = 'CPU';
  if (!myKite) { P.p.set(h[0], h[2], h[1]); P.state = 'walk'; SV.spare = Math.max(SV.spare, 1); doLaunch(); if (myKite) { myKite.L = 18; myKite.el = 0.7; } }
  banner(`⚔️ ${G.duel.me} - ${G.duel.cpu}`, 2, 'gold');
}
function duelNext() {
  G.duel.round++;
  if (G.duel.me >= 2 || G.duel.cpu >= 2) {
    const win = G.duel.me >= 2; if (win) addCoins(150);
    setTimeout(() => openModal(`${head(win ? t('duelWin') : t('duelLose'))}<p class="big">${G.duel.me} - ${G.duel.cpu}</p><div class="row c">${btn('duel', '🔁 ' + t('again'))}${btn('home', '🏠 ' + t('home'))}</div>`), 1800);
    return;
  }
  setTimeout(() => { if (G.mode === 'duel') { if (myKite) endFly(true); duelRound(); } }, 2500);
}
function relaunchSoon() { setTimeout(() => { if (G.mode === 'duel' && !myKite) duelRound(); if (G.mode === 'two' && !myKite) twoRound(); }, 1500); }
function startTwo() {
  G.mode = 'two'; A.initAudio(); setupArena();
  G.two = { p1: 0, p2: 0 };
  $('hud').classList.remove('hide'); closeModal(); G.paused = false; tryLandscape();
  banner(t('firstTo3'), 3, 'gold');
  twoRound();
}
function twoRound() {
  for (const f of G.flyers.slice()) removeFlyer(f); G.flyers = [];
  if (myKite) endFly(true);
  const h = G.area.home;
  const wd = G.wind.dir; const side = [-Math.cos(wd), Math.sin(wd)];
  P.p.set(h[0], h[2], h[1]); P.state = 'walk';
  const p2pos = { x: h[0] + side[0] * 7, z: h[1] + side[1] * 7, h: h[2] };
  // put P2 on a temporary standing spot at the same height (floating plank)
  const f = spawnFlyer(false, p2pos, { human: true, manjo: manjo(SV.eq.manjo).str }); f.life = 9999; f.state = 'fly'; f.name = t('p2');
  f.k.L = 18; f.k.el = 0.7; f.k.maxL = 60; f.k.design = { c1: 0x3a86ff, c2: 0xffffff, cname: 'blue', pattern: 'taaro', name: 'P2', sticker: '' }; redrawKite(f.k.mesh, f.k.design);
  SV.spare = Math.max(SV.spare, 1);
  P.state = 'walk'; doLaunch(); if (myKite) { myKite.L = 18; myKite.el = 0.7; myKite.maxL = 60; }
  const mid = new THREE.Vector3((h[0] + p2pos.x) / 2, h[2], (h[1] + p2pos.z) / 2);
  G.two.camPos = mid.clone().add(new THREE.Vector3(-Math.sin(wd) * 12, 5, -Math.cos(wd) * 12));
  G.two.camLook = mid.clone().add(new THREE.Vector3(Math.sin(wd) * 14, 11, Math.cos(wd) * 14));
  if (!G.two.plat) { const plat = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.3, 2.5), mat(0x8d6e4b)); plat.position.set(p2pos.x, h[2] - 0.15, p2pos.z); G.dyn.add(plat); G.two.plat = plat; }
  $('score2').textContent = `${t('p1')} ${G.two.p1} - ${G.two.p2} ${t('p2')}`;
}
function twoNext() {
  $('score2').textContent = `${t('p1')} ${G.two.p1} - ${G.two.p2} ${t('p2')}`;
  if (G.two.p1 >= 3 || G.two.p2 >= 3) {
    const w = G.two.p1 >= 3 ? t('p1') : t('p2');
    setTimeout(() => openModal(`${head('🏆 ' + w + ' ' + t('wins'))}<p class="big">${G.two.p1} - ${G.two.p2}</p><div class="row c">${btn('two', '🔁 ' + t('again'))}${btn('home', '🏠 ' + t('home'))}</div>`), 1800);
    return;
  }
  setTimeout(() => { if (G.mode === 'two') twoRound(); }, 2500);
}

// ============ HUD buttons ============
tap('bJump', doJump); tap('bLaunch', doLaunch); tap('bAct', doAct); tap('bReel', doReel); tap('bKcam', toggleKiteCam);
tap('bLoot', doLoot); tap('bLoot2', doLoot); tap('bPush', doPush); tap('bCut', doSnip); tap('bCut2', doSnip); tap('bTukkal', doTukkal);
tap('bMenu', openMenu); tap('bMap', openMap); tap('bMusic', openMusic); tap('bPhoto', startPhoto);
document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode !== 'title' && $('modal').classList.contains('hide')) openMenu(); persist(); });
window.__pause = () => { if (G.mode !== 'title' && $('modal').classList.contains('hide')) openMenu(); persist(); };
window.__back = () => {
  if (G.photo) { $('bPhotoX').dispatchEvent(new PointerEvent('pointerdown')); return true; }
  if (!$('modal').classList.contains('hide')) { if (G.mode === 'title') return false; closeModal(); return true; }
  if (G.mode !== 'title') { openMenu(); return true; }
  return false;
};

// ============ main loop ============
let last = performance.now(), time = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (G.mode === 'title') {
    // slow orbit for the title backdrop
    time += dt; if (G.area) { const c = SIZE / 2; camera.position.set(c + Math.cos(time * 0.05) * 100, 55, c + Math.sin(time * 0.05) * 100); camera.lookAt(c, 10, c); updateSky(); updateSkyKites(time); updateBirds(dt, time); }
    renderer.render(scene, camera); return;
  }
  if (!G.paused) {
    if (G.slow > 0) { G.slow -= dt; dt *= 0.3; }
    time += dt; G.tm += dt;
    updateClock(dt); updateWind(dt, time);
    updatePlayer(dt, time); updateMyKite(dt, time);
    updateFlyers(dt, time); checkPech(); updatePech(dt);
    if (G.mode === 'world') aiCuts(dt);
    updateFree(dt, time); updateLootsTouch(); updateKids(dt);
    updateBirds(dt, time); updatePeople(dt, time); updateDancers(dt); updateTukkals(dt, time);
    updateSkyKites(time); updateTraffic(dt);
    for (const c of clouds) { c.position.x += Math.sin(G.wind.dir) * G.wind.s * dt * 2; c.position.z += Math.cos(G.wind.dir) * G.wind.s * dt * 2; }
    if (G.area.waterMeshes) for (const w of G.area.waterMeshes) w.material.color.setHSL(0.56, 0.45, 0.38 + Math.sin(time) * 0.02);
    updateSky(); updateHUD(dt);
    saveTimer += dt; if (saveTimer > 10) { saveTimer = 0; persist(); }
  }
  if (G.photo) { G.paused = false; }
  updateCamera(dt);
  renderer.render(scene, camera);
}

// ============ boot ============
applyGfx(); setLabels();
loadArea(); G.areaMode = 'world'; updateSky();
openTitle();
requestAnimationFrame(frame);
$('boot').remove();
window.__k = { G, P, SV, get myKite() { return myKite; }, startWorld, doLaunch, scene, camera, renderer, spawnFlyer, winPech, losePech, openMap, openShop, openCraft, openMissions, openAlbum, openMusic, openGarbaGame, openSummary, openMenu, openSettings, closeModal, checkPech, ACTIONS, doLoot, startDuel, startTwo, startTangle, injureBird: () => injureBird(G.birds[0], 0) };
