// All sounds are synthesised here (no bundled recordings).
let ctx = null, master = null, windGain = null, windFilter = null, sarrGain = null, musicGain = null;
let enabled = true;
const noiseBuf = () => {
  const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
};
let NB = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = enabled ? 0.9 : 0; master.connect(ctx.destination);
  NB = noiseBuf();
  // wind bed
  const n = ctx.createBufferSource(); n.buffer = NB; n.loop = true;
  windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 400; windFilter.Q.value = 0.6;
  windGain = ctx.createGain(); windGain.gain.value = 0;
  n.connect(windFilter); windFilter.connect(windGain); windGain.connect(master); n.start();
  // string "sarrr" bed
  const n2 = ctx.createBufferSource(); n2.buffer = NB; n2.loop = true;
  const f2 = ctx.createBiquadFilter(); f2.type = 'highpass'; f2.frequency.value = 2500;
  sarrGain = ctx.createGain(); sarrGain.gain.value = 0;
  n2.connect(f2); f2.connect(sarrGain); sarrGain.connect(master); n2.start();
  musicGain = ctx.createGain(); musicGain.gain.value = 0.5; musicGain.connect(master);
}
export function setSound(on) { enabled = on; if (master) master.gain.value = on ? 0.9 : 0; }
export function setWind(s, night) {
  if (!ctx) return;
  windGain.gain.setTargetAtTime(0.025 + s * 0.09, ctx.currentTime, 0.5);
  windFilter.frequency.setTargetAtTime(250 + s * 500, ctx.currentTime, 0.5);
}
export function setSarr(v) { if (ctx) sarrGain.gain.setTargetAtTime(v * 0.06, ctx.currentTime, 0.05); }

function tone(freq, dur, type = 'sine', vol = 0.2, when = 0, slide = 0, dest = null) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol = 0.2, f = 1000, type = 'bandpass', when = 0, dest = null) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const s = ctx.createBufferSource(); s.buffer = NB;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(dest || master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
export const sfx = {
  coin() { tone(880, 0.08, 'square', 0.08); tone(1320, 0.12, 'square', 0.07, 0.07); },
  click() { tone(600, 0.05, 'triangle', 0.1); },
  jump() { tone(300, 0.15, 'triangle', 0.12, 0, 200); },
  pech() { noise(0.25, 0.25, 3000, 'highpass'); tone(150, 0.2, 'sawtooth', 0.05, 0, 60); },
  cheer() { // crowd "kaai po che" roar
    for (let i = 0; i < 7; i++) {
      tone(220 + Math.random() * 260, 0.9 + Math.random() * 0.5, 'sawtooth', 0.025, Math.random() * 0.2, 120 + Math.random() * 120);
    }
    noise(1.4, 0.18, 900, 'bandpass');
    tone(1200, 0.25, 'square', 0.05, 0.1); tone(1500, 0.3, 'square', 0.05, 0.3);
  },
  sad() { tone(400, 0.3, 'triangle', 0.12, 0, -150); tone(300, 0.5, 'triangle', 0.12, 0.3, -120); },
  bird() { tone(2400, 0.06, 'sine', 0.06); tone(2900, 0.06, 'sine', 0.06, 0.08); },
  hurt() { tone(1800, 0.25, 'sine', 0.08, 0, -900); },
  good() { [523, 659, 784].forEach((f, i) => tone(f, 0.15, 'triangle', 0.1, i * 0.09)); },
  bad() { tone(200, 0.2, 'square', 0.06); },
  pop() { noise(0.6, 0.35, 400, 'lowpass'); tone(90, 0.5, 'sine', 0.2, 0, -50); },
  honk() { tone(420, 0.25, 'square', 0.05); tone(520, 0.25, 'square', 0.04); },
  whistle() { tone(900, 0.8, 'sine', 0.05, 0, 900); },
  dhol(strong) { tone(strong ? 90 : 140, 0.25, 'sine', 0.35, 0, -50); noise(0.06, 0.15, 2500, 'bandpass'); },
};

// Built-in, original tracks (synthesised loops)
let musicTimer = null, beat = 0, curTrack = null;
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
export function playTrack(id) {
  stopTrack(); if (!ctx) return;
  curTrack = id; beat = 0;
  const bpm = id === 'garba' ? 132 : id === 'dhol' ? 120 : 84;
  const step = 60 / bpm / 2;
  let next = ctx.currentTime + 0.05;
  const melody = []; let s = 7;
  for (let i = 0; i < 32; i++) { s = (s * 9301 + 49297) % 233280; melody.push(SCALE[s % SCALE.length]); }
  const tick = () => {
    while (next < ctx.currentTime + 0.25) {
      const w = next - ctx.currentTime; const b = beat % 16;
      if (id === 'dhol' || id === 'garba') {
        if (b % 4 === 0) tone(80, 0.3, 'sine', 0.4, w, -40, musicGain);
        if (b % 4 === 2 || b === 7 || b === 15) tone(150, 0.15, 'sine', 0.25, w, -60, musicGain);
        if (b % 2 === 1) noise(0.05, 0.1, 3000, 'bandpass', w, musicGain);
      }
      if (id === 'garba' && b % 2 === 0) {
        const n = melody[(beat / 2 | 0) % 32];
        tone(392 * Math.pow(2, n / 12), step * 1.8, 'triangle', 0.07, w, 0, musicGain);
      }
      if (id === 'flute' && b % 2 === 0) {
        const n = melody[(beat / 2 | 0) % 32];
        tone(523 * Math.pow(2, n / 12), step * 2.6, 'sine', 0.08, w, 0, musicGain);
        if (b % 8 === 0) tone(130, step * 7, 'sine', 0.06, w, 0, musicGain);
      }
      beat++; next += step;
    }
  };
  musicTimer = setInterval(tick, 60); tick();
}
export function stopTrack() { if (musicTimer) clearInterval(musicTimer); musicTimer = null; curTrack = null; }
export function currentTrack() { return curTrack; }
export function setMusicVol(v) { if (musicGain) musicGain.gain.value = v; }
export function audioTime() { return ctx ? ctx.currentTime : 0; }
