/* All sound is synthesised: a dhol groove with a pentatonic bansuri line, and effects. */
const AUDIO = {
  ctx: null, step: 0, next: 0, playing: false, fever: false, tempo: 104, tune: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    this.ctx = new C();
    this.out = this.ctx.createDynamicsCompressor(); this.out.connect(this.ctx.destination);
    this.mus = this.ctx.createGain(); this.mus.gain.value = SAVE.music ? .5 : 0; this.mus.connect(this.out);
    this.fx = this.ctx.createGain(); this.fx.gain.value = SAVE.sfx ? .8 : 0; this.fx.connect(this.out);
    const n = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = n;
    const echo = this.ctx.createDelay(1), fb = this.ctx.createGain(); echo.delayTime.value = .29; fb.gain.value = .3;
    echo.connect(fb); fb.connect(echo); fb.connect(this.mus); this.echo = echo;
    setInterval(() => this.tick(), 40);
  },
  levels() { if (!this.ctx) return; this.mus.gain.setTargetAtTime(SAVE.music ? .5 : 0, this.ctx.currentTime, .05); this.fx.gain.setTargetAtTime(SAVE.sfx ? .8 : 0, this.ctx.currentTime, .05); },
  tone(bus, t, f, dur, vol, type = 'sine', f2, att = .005) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + .02); return [o, g];
  },
  hiss(bus, t, dur, vol, f, type = 'bandpass', f2) {
    const s = this.ctx.createBufferSource(), b = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.noise; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    s.connect(b); b.connect(g); g.connect(bus); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
  },
  /* An original 64-step tune over S R M P D, built from two phrases (A A B A). */
  tunes: [
    [[0, 3, 0, 3], [4, 0, 5, 0], [7, 0, 5, 4], [3, 0, 0, 0]],
    [[7, 0, 0, 8], [7, 0, 5, 0], [4, 0, 5, 7], [5, 0, 0, 0]]
  ],
  scale: [0, 293.7, 293.7, 330, 392, 440, 440, 493.9, 587.3, 659.3],
  tick() {
    if (!this.playing || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime; if (this.next < now) this.next = now + .05;
    while (this.next < now + .16) { this.beat(this.step, this.next); this.step = (this.step + 1) % 64; this.next += 60 / (this.tempo * (this.fever ? 1.14 : 1)) / 4; }
  },
  beat(s, t) {
    const k = s % 16, M = this.mus, up = this.fever ? 1.5 : 1;
    if ([0, 6, 8, 14].includes(k) || (this.fever && k % 4 === 0)) this.tone(M, t, 120, .28, .75, 'sine', 48);
    if ([4, 10, 12].includes(k) || (s > 55 && k % 2)) { this.tone(M, t, 420, .07, .22, 'triangle', 260); this.hiss(M, t, .06, .18, 1900); }
    if (k % 2 === 0) this.hiss(M, t, .035, k % 4 === 2 ? .12 : .05, 7500, 'highpass');
    if (k % 8 === 0) { this.tone(M, t, k ? 110 : 146.8, .42, .16, 'triangle'); }
    const bar = Math.floor(s / 16), ph = this.tunes[bar === 2 ? 1 : 0][Math.floor(k / 4)][k % 4];
    if (ph && !(bar === 3 && k > 11)) {
      const f = this.scale[ph] * up, [o, g] = this.tone(M, t, f, .34, .15, 'sine', 0, .03);
      const l = this.ctx.createOscillator(), a = this.ctx.createGain(); l.frequency.value = 5.5; a.gain.value = f * .009; l.connect(a); a.connect(o.frequency); l.start(t); l.stop(t + .4);
      g.connect(this.echo); this.tone(M, t, f * 2, .2, .035, 'triangle', 0, .03);
    }
  },
  start() { this.playing = true; this.step = 0; this.next = 0; },
  stop() { this.playing = false; },
  coinN: 0, coinT: 0,
  play(name) {
    const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime, F = this.fx;
    switch (name) {
      case 'coin': { if (t - this.coinT > .6) this.coinN = 0; this.coinT = t; const f = 880 * Math.pow(2, [0, 2, 5, 7, 9, 12][Math.min(5, this.coinN++ >> 1)] / 12); this.tone(F, t, f, .12, .13, 'square'); this.tone(F, t + .045, f * 1.5, .16, .1, 'sine'); break; }
      case 'jump': this.tone(F, t, 260, .2, .22, 'triangle', 620); break;
      case 'slide': this.hiss(F, t, .3, .3, 1400, 'bandpass', 400); break;
      case 'lane': this.hiss(F, t, .1, .14, 900, 'bandpass', 1900); break;
      case 'bump': this.tone(F, t, 180, .2, .5, 'square', 70); this.hiss(F, t, .15, .4, 500); break;
      case 'crash': this.tone(F, t, 150, .5, .7, 'sawtooth', 40); this.hiss(F, t, .45, .6, 700, 'lowpass', 120); break;
      case 'smash': this.tone(F, t, 210, .22, .5, 'square', 60); this.hiss(F, t, .25, .5, 1500, 'lowpass', 200); break;
      case 'power': [0, 4, 7, 12].forEach((n, i) => this.tone(F, t + i * .06, 523 * Math.pow(2, n / 12), .22, .18, 'triangle')); break;
      case 'mast': [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => this.tone(F, t + i * .07, 392 * Math.pow(2, n / 12), .3, .2, 'square')); break;
      case 'roar': this.tone(F, t, 170, .6, .5, 'sawtooth', 75, .06); this.tone(F, t, 90, .65, .4, 'square', 55, .05); this.hiss(F, t, .5, .2, 400); break;
      case 'bark': [0, .17].forEach(d => { this.tone(F, t + d, 520, .1, .4, 'sawtooth', 240); this.hiss(F, t + d, .07, .2, 1200); }); break;
      case 'whistle': this.tone(F, t, 1500, .16, .2, 'sine', 2300); this.tone(F, t + .17, 1700, .24, .2, 'sine', 2600); break;
      case 'gem': [0, 7, 12, 19].forEach((n, i) => this.tone(F, t + i * .05, 988 * Math.pow(2, n / 12), .3, .12)); break;
      case 'tap': this.tone(F, t, 500, .06, .15, 'triangle', 700); break;
      case 'no': this.tone(F, t, 200, .16, .22, 'square', 150); break;
      case 'win': [0, 4, 7, 12, 16].forEach((n, i) => this.tone(F, t + i * .1, 523 * Math.pow(2, n / 12), .35, .2, 'triangle')); break;
    }
  }
};
