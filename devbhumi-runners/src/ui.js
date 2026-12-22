/* ---------- Screens, HUD and touch ---------- */
const $ = id => document.getElementById(id);
const IC = {
  coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#f59f00"/><circle cx="12" cy="12" r="7.6" fill="#ffdb4a"/><path d="M6.8 15.5 12 7l5.2 8.5z" fill="#e67700"/></svg>',
  mani: '<svg viewBox="0 0 24 24"><path d="M12 1.5 20 9l-8 13.5L4 9z" fill="#38c4ee"/><path d="M12 1.5 20 9h-6z" fill="#b8f4ff"/><path d="M4 9h10l-2 13.5z" fill="#7fe0fa"/></svg>',
  whistle: '<svg viewBox="0 0 24 24"><circle cx="9" cy="14" r="7" fill="#ffb01a"/><path d="M8 7h14v5h-7z" fill="#ffb01a"/><circle cx="9" cy="14" r="2.8" fill="#5a2415"/></svg>',
  magnet: '<svg viewBox="0 0 24 24"><path d="M3 21V11a9 9 0 0 1 18 0v10h-6V11a3 3 0 0 0-6 0v10z" fill="#e8202f"/><path d="M3 17h6v4H3zM15 17h6v4h-6z" fill="#fff"/></svg>',
  double: '<svg viewBox="0 0 24 24"><rect x="1" y="4" width="22" height="16" rx="5" fill="#7a45e0"/><path d="m5 9 6 6M11 9l-6 6M14 9h5v3h-5v3h5" stroke="#ffe25a" stroke-width="2.2" fill="none"/></svg>',
  boots: '<svg viewBox="0 0 24 24"><path d="M7 2h7v9l7 2v4H7z" fill="#19b36b"/><path d="M8 19h12M8 22h12" stroke="#cfd6de" stroke-width="2"/></svg>',
  glide: '<svg viewBox="0 0 24 24"><path d="M1 11C3 3 21 3 23 11l-5-2-6 2-6-2z" fill="#ff5a3a"/><path d="m3 10 9 11 9-11" stroke="#fff" stroke-width="1.4" fill="none"/><circle cx="12" cy="20.5" r="2.5" fill="#ffd23f"/></svg>',
  mast: '<svg viewBox="0 0 24 24"><path d="M13 1 4 14h7l-1 9 10-14h-7z" fill="#ffd23f"/></svg>',
  dog: '<svg viewBox="0 0 24 24"><path d="M4 4l5 3h6l5-3v8l-3 7-5 3-5-3-3-7z" fill="#3a302b"/><path d="M9 14h6l-1 5-2 1-2-1z" fill="#c98b4b"/><circle cx="9" cy="11" r="1.4" fill="#fff"/><circle cx="15" cy="11" r="1.4" fill="#fff"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/></svg>', lock: '<svg viewBox="0 0 24 24"><path d="M6 10V8a6 6 0 0 1 12 0v2h2v12H4V10zm3 0h6V8a3 3 0 0 0-6 0z" fill="currentColor"/></svg>',
  runner: '<svg viewBox="0 0 24 24"><circle cx="15" cy="4" r="2.6" fill="currentColor"/><path d="m13 8-5 1-3 4M13 8l-2 6 4 3v5M11 14l-3 3-5 1M13 8l3 4 4 0" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M12 2 3 12h5v10h8V12h5z" fill="currentColor"/></svg>', flag: '<svg viewBox="0 0 24 24"><path d="M5 2v20" stroke="currentColor" stroke-width="2.4"/><path d="M6 3h14l-4 5 4 5H6z" fill="currentColor"/></svg>',
  note: '<svg viewBox="0 0 24 24"><path d="M9 4v12.2A3.6 3.6 0 1 0 11 19V9l8-2v7.2A3.6 3.6 0 1 0 21 17V1z" fill="currentColor"/></svg>', speaker: '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="M16 8a5 5 0 0 1 0 8M18.5 5a9 9 0 0 1 0 14" stroke="currentColor" stroke-width="2" fill="none"/></svg>'
};
const num = n => Math.floor(n).toLocaleString('en-IN');
const UI = {
  sheet: null, tt: 0, last: {},
  set(id, v) { if (this.last[id] !== v) { this.last[id] = v; $(id).textContent = v; } },
  screen(html, cls = '') { const s = $('screen'); s.className = cls; s.innerHTML = html; s.hidden = !html; },
  wallet() { return `<div class="wallet"><span>${IC.coin}${num(SAVE.coins)}</span><span>${IC.mani}${SAVE.mani}</span><span>${IC.whistle}${SAVE.whistle}</span></div>`; },
  menu() {
    this.sheet = null; $('hud').hidden = true; $('mastFx').className = '';
    this.screen(`${this.wallet()}<header><h1>Devbhumi<b>Runners</b></h1><p>${SAVE.best ? `સૌથી વધુ સ્કોર ${num(SAVE.best)}` : 'હિમાલયમાં દોડો, યેતીથી બચો!'}</p></header>
      <div class="dock"><button id="bPlay" class="play">દોડો!</button><nav><button data-s="heroes">${IC.runner}રનર</button><button data-s="up">${IC.up}પાવર</button><button data-s="miss">${IC.flag}મિશન</button></nav>
      <div class="snd"><button id="bMus" aria-pressed="${SAVE.music}">${IC.note}સંગીત</button><button id="bSfx" aria-pressed="${SAVE.sfx}">${IC.speaker}અવાજ</button></div></div>`, 'menu');
    $('bPlay').onclick = () => { AUDIO.init(); this.go(); }; document.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { AUDIO.init(); AUDIO.play('tap'); this[b.dataset.s](); });
    for (const [id, k] of [['bMus', 'music'], ['bSfx', 'sfx']]) $(id).onclick = () => { AUDIO.init(); SAVE[k] = !SAVE[k]; save(); AUDIO.levels(); $(id).setAttribute('aria-pressed', SAVE[k]); };
  },
  go() { this.sheet = null; this.screen(''); $('hud').hidden = false; $('toast').className = ''; $('hint').className = ''; this.last = {}; this.powKey = ''; startRun(); },
  panel(title, body) { this.sheet = title; this.screen(`${this.wallet()}<section class="sheet"><div class="cap"><h2>${title}</h2><button id="bBack">પાછા</button></div><div class="body">${body}</div></section>`, 'menu open'); $('bBack').onclick = () => { AUDIO.play('tap'); if (R.hero.cfg.id !== SAVE.hero) setHero(SAVE.hero); this.menu(); }; },
  heroes(sel = SAVE.hero) {
    const h = HEROES.find(x => x.id === sel), own = SAVE.owned.includes(sel); if (R.hero.cfg.id !== sel) setHero(sel);
    this.panel('રનર પસંદ કરો', `<div class="chips">${HEROES.map(x => `<button data-h="${x.id}" class="${x.id === sel ? 'on' : ''}" style="--c:${x.top === '#eef8ff' ? '#7fc4e6' : x.top}">${x.name}${SAVE.owned.includes(x.id) ? '' : IC.lock}</button>`).join('')}</div><h3>${h.name}</h3><p>${h.perk}</p>
      <button id="bHero" class="buy" ${own && sel === SAVE.hero ? 'disabled' : ''}>${own ? (sel === SAVE.hero ? 'આ જ દોડે છે' : 'આને દોડાવો') : `${IC.coin}${num(h.price)} માં લો`}</button>`);
    document.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { AUDIO.play('tap'); this.heroes(b.dataset.h); });
    $('bHero').onclick = () => { if (!own) { if (SAVE.coins < h.price) return this.poor($('bHero'), h.price - SAVE.coins); SAVE.coins -= h.price; SAVE.owned.push(sel); AUDIO.play('win'); } else AUDIO.play('power'); SAVE.hero = sel; save(); this.heroes(sel); };
  },
  poor(b, n) { AUDIO.play('no'); b.textContent = `હજી ${num(n)} સિક્કા જોઈએ`; b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 400); },
  up() {
    this.panel('પાવર વધારો', Object.entries(UPGRADES).map(([k, u]) => { const l = SAVE.up[k]; return `<div class="row">${IC[k]}<div><b>${u.name}</b><small>${u.info}, ${(+(u.base + u.step * l).toFixed(1))} સેકન્ડ</small><i class="lv">${[0, 1, 2, 3, 4].map(i => `<u class="${i < l ? 'on' : ''}"></u>`).join('')}</i></div><button data-u="${k}" ${l > 4 ? 'disabled' : ''}>${l > 4 ? 'પૂરું' : IC.coin + num(upCost(l))}</button></div>`; }).join('') +
      `<div class="row">${IC.whistle}<div><b>શેરુની સીટી</b><small>બે વાર ટેપ, એક ટક્કરથી બચાવે</small></div><button data-w="1">${IC.coin}400</button></div><div class="row">${IC.mani}<div><b>હિમમણિ</b><small>પકડાયા પછી ફરી દોડો</small></div><button data-w="2">${IC.coin}700</button></div>`);
    document.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { const k = b.dataset.u, c = upCost(SAVE.up[k]); if (SAVE.coins < c) return this.poor(b, c - SAVE.coins); SAVE.coins -= c; SAVE.up[k]++; save(); AUDIO.play('power'); this.up(); });
    document.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { const w = b.dataset.w === '1', c = w ? 400 : 700; if (SAVE.coins < c) return this.poor(b, c - SAVE.coins); SAVE.coins -= c; w ? SAVE.whistle++ : SAVE.mani++; save(); AUDIO.play('gem'); this.up(); });
  },
  mission() { return missionSet().map(m => { const p = Math.floor(SAVE.mission.prog[m.i]); return `<div class="mis ${p >= m.n ? 'done' : ''}"><span>${m.t(num(m.n))}</span><em>${p >= m.n ? 'પૂરું' : `${num(p)}/${num(m.n)}`}</em><i style="width:${Math.min(100, p / m.n * 100)}%"></i></div>`; }).join(''); },
  miss() { this.panel('મિશન', `<p>ત્રણેય પૂરાં કરો એટલે સ્કોર ×${baseMult()} માંથી ×${baseMult() + 1} થશે, અને ${300 + (SAVE.mission.set + 1) * 100} સિક્કા મળશે.</p>${this.mission()}`); },
  pause() { if (G.state !== 'run') return; G.state = 'pause'; AUDIO.stop(); save(); this.screen(`<section class="card"><h2>થોડો આરામ</h2>${this.mission()}<button id="bGo" class="play">ચાલુ રાખો</button><button id="bHome" class="ghost">ઘરે જાઓ</button></section>`, 'dim'); $('bGo').onclick = () => { AUDIO.init(); this.screen(''); this.count(); }; $('bHome').onclick = () => { SAVE.coins += G.coins; SAVE.best = Math.max(SAVE.best, Math.floor(G.score)); SAVE.runs++; save(); toMenu(); }; },
  count() { let n = 3; const h = $('count'); const f = () => { if (!n) { h.textContent = ''; if (G.state === 'pause') { G.state = 'run'; AUDIO.start(); } return; } h.textContent = n--; AUDIO.play('tap'); setTimeout(f, 550); }; f(); },
  askRevive(c) {
    this.screen(`<section class="card low"><h2>યેતીએ પકડી લીધા!</h2><p>હિમમણિ આપો તો છોડી દેશે. તમારી પાસે ${SAVE.mani} છે.</p><button id="bRev" class="play">${IC.mani}${c} આપીને દોડો<i></i></button><button id="bNo" class="ghost">ના, પૂરું કરો</button></section>`); const end = () => { clearTimeout(tm); if (G.state === 'caught') { this.screen(''); finish(); } }, tm = setTimeout(end, 5000);
    $('bRev').onclick = () => { clearTimeout(tm); this.screen(''); revive(); }; $('bNo').onclick = end;
  },
  result() {
    $('hud').hidden = true; $('mastFx').className = ''; $('hint').className = '';
    this.screen(`<section class="card low"><h2>${G.isBest ? 'નવો રેકોર્ડ!' : 'મજા આવી?'}</h2><div class="big">${num(G.score)}</div><div class="trio"><span><b>${num(G.dist)}</b>મીટર</span><span><b>${num(G.coins)}</b>સિક્કા</span><span><b>${num(SAVE.best)}</b>બેસ્ટ</span></div><button id="bAgain" class="play">ફરી દોડો!</button><button id="bHome" class="ghost">ઘરે જાઓ</button></section>`);
    $('bAgain').onclick = () => { R.snap = true; this.go(); }; $('bHome').onclick = () => toMenu();
  },
  hud(dt) {
    if (this.tt > 0 && (this.tt -= dt) <= 0) $('toast').className = ''; if (G.state !== 'run') return;
    this.set('hScore', num(G.score)); this.set('hCoin', num(G.coins)); this.set('hMult', '×' + G.mult * (G.power.double > 0 ? 2 : 1)); this.set('hDist', num(G.dist) + ' મી'); this.set('hWh', String(SAVE.whistle));
    const m = G.power.mast > 0, f = Math.round((m ? G.power.mast / powerTime('mast') : G.fever / FEVER_MAX) * 100); if (this.last.f !== f) { this.last.f = f; $('fever').style.setProperty('--f', f + '%'); } $('fever').classList.toggle('on', m);
    const act = ['magnet', 'double', 'boots', 'glide'].filter(k => G.power[k] > 0); if (DOG.t > 0) act.push('dog'); const key = act.join(); if (key !== this.powKey) { this.powKey = key; $('pows').innerHTML = act.map(k => `<div>${IC[k]}<i id="pw_${k}"></i></div>`).join(''); }
    for (const k of act) $('pw_' + k).style.width = (k === 'dog' ? DOG.t / 22 : G.power[k] / powerTime(k)) * 100 + '%';
  },
  toast(a, b) { const t = $('toast'); t.innerHTML = `<b>${a}</b>${b ? `<span>${b}</span>` : ''}`; t.className = ''; void t.offsetWidth; t.className = 'in'; this.tt = 1.9; },
  zone(z) { this.toast(z.name, z.sub); }, mast(on) { $('mastFx').className = on ? 'on' : ''; if (on) this.toast('મસ્ત મોડ!', 'બધું તોડી નાખો'); },
  warn() { const w = $('warn'); w.className = ''; void w.offsetWidth; w.className = 'on'; },
  warnLane(l) { const e = document.createElement('b'); e.className = 'rock'; e.textContent = '!'; e.style.left = 50 + l * 24 + '%'; $('hud').append(e); AUDIO.play('no'); setTimeout(() => e.remove(), 1100); },
  hint(k) { const h = $('hint'), T = { swipe: ['ડાબે કે જમણે સ્વાઇપ કરો', 'h'], up: ['ઉપર સ્વાઇપ કરો, કૂદો!', 'u'], down: ['નીચે સ્વાઇપ કરો, સરકો!', 'd'] }[k]; h.className = T ? 'on ' + T[1] : ''; if (T) h.innerHTML = `<i></i><span>${T[0]}</span>`; }
};
/* Touch: a swipe acts as soon as it is clear, and changes one lane at most: lift the finger for the next lane. */
(() => {
  let sx, sy, id = null, moved = false, side = false, tap = 0; const el = $('touch');
  el.addEventListener('pointerdown', e => { AUDIO.init(); if (id !== null) return; id = e.pointerId; sx = e.clientX; sy = e.clientY; moved = side = false; try { el.setPointerCapture(id); } catch (_) { /* ignore */ } });
  el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const dx = e.clientX - sx, dy = e.clientY - sy, m = Math.max(24, Math.min(innerWidth, innerHeight) * .06); if (Math.max(Math.abs(dx), Math.abs(dy)) < m) return; if (moved && Math.max(Math.abs(dx), Math.abs(dy)) < m * 2) return; moved = true; sx = e.clientX; sy = e.clientY; if (Math.abs(dx) > Math.abs(dy)) { if (!side) move(Math.sign(dx)); side = true; } else dy < 0 ? jump() : slide(); });
  const up = e => { if (e.pointerId !== id) return; id = null; if (!moved && e.type === 'pointerup') { const n = performance.now(); if (n - tap < 330) { whistle(); tap = 0; } else tap = n; } };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  addEventListener('keydown', e => { if (e.repeat) return; const k = e.key; if (G.state === 'run') { if (k === 'ArrowLeft' || k === 'a') move(-1); else if (k === 'ArrowRight' || k === 'd') move(1); else if (k === 'ArrowUp' || k === 'w') jump(); else if (k === 'ArrowDown' || k === 's') slide(); else if (k === ' ') whistle(); else if (k === 'Escape' || k === 'p') UI.pause(); else return; e.preventDefault(); } else if (k === 'Enter' && document.activeElement === document.body) { const b = document.querySelector('.play'); if (b) b.click(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { UI.pause(); if (AUDIO.ctx) AUDIO.ctx.suspend(); } else if (AUDIO.ctx) AUDIO.ctx.resume(); });
  /* Android app: pause when it leaves the screen, and give the back button something to do */
  window.__pause = () => UI.pause();
  window.__back = () => { if (G.state === 'run') UI.pause(); else if (G.state === 'pause') { if ($('bGo')) $('bGo').click(); } else if (G.state === 'over') toMenu(); else if (G.state === 'menu') { if (!UI.sheet) return false; $('bBack').click(); } return true; };
  $('bPause').innerHTML = IC.pause; $('bPause').onclick = () => UI.pause(); $('bWhistle').onclick = () => whistle(); $('bWhistle').insertAdjacentHTML('afterbegin', IC.whistle); $('hCoinI').innerHTML = IC.coin; document.addEventListener('contextmenu', e => e.preventDefault());
})();
(async () => {
  try { await Promise.race([Promise.all([document.fonts.load('800 40px "Baloo Bhai 2"', 'દેવ'), document.fonts.load('600 20px "Baloo Bhai 2"', 'દેવ')]), new Promise(r => setTimeout(r, 2500))]); } catch (e) { /* system font */ }
  await new Promise(r => setTimeout(r, 30));
  try { initScene(); } catch (e) { console.error(e); $('boot').textContent = 'આ ફોન કે બ્રાઉઝરમાં 3D (WebGL) ચાલતું નથી. Chrome માં ખોલી જુઓ.'; return; }
  $('boot').remove(); R.snap = true; UI.menu(); requestAnimationFrame(loop);
})();
