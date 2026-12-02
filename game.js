// آخوند کش — Kick-the-Buddy style: beat up a lecturing mullah with items.
const $ = id => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');
let W = 0, H = 0, DPR = 1;
function resize() {
  DPR = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  canvas.width = W * DPR; canvas.height = H * DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
addEventListener('resize', resize); resize();

const FA_D = '۰۱۲۳۴۵۶۷۸۹';
const fa = n => String(Math.max(0, Math.floor(n))).replace(/\d/g, d => FA_D[d]);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

// ---------- sounds (Web Audio synth) ----------
let AC = null, muted = false;
const gmVoice = new Audio('gm-revenge.mp3'); gmVoice.preload = 'auto';
const gunVoice = new Audio('gun-shot.mp3'); gunVoice.preload = 'auto';
function ac() { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; }
function tone(freq, dur, type = 'sine', vol = .25, slide = 0) {
  if (muted) return;
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), a.currentTime + dur);
    g.gain.setValueAtTime(vol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(.001, a.currentTime + dur);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
  } catch (e) { /* audio unavailable */ }
}
function noiseBurst(dur, vol = .3, low = 400) {
  if (muted) return;
  try {
    const a = ac(), len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low;
    const g = a.createGain(); g.gain.value = vol;
    src.connect(f).connect(g).connect(a.destination); src.start();
  } catch (e) { /* audio unavailable */ }
}
const sfx = {
  hit: () => { tone(140, .12, 'sine', .4, -80); noiseBurst(.06, .15, 900); },
  slap: () => { tone(300, .08, 'square', .12, -150); noiseBurst(.05, .2, 2000); },
  splat: () => { noiseBurst(.18, .3, 600); tone(90, .15, 'sine', .3, -40); },
  slash: () => { noiseBurst(.12, .2, 4000); tone(900, .12, 'sawtooth', .06, -600); },
  bang: () => { noiseBurst(.25, .5, 1200); tone(70, .25, 'sine', .5, -40); },
  boom: () => { noiseBurst(.6, .6, 500); tone(50, .5, 'sine', .6, -30); },
  zap: () => { tone(1200, .25, 'sawtooth', .12, -800); noiseBurst(.2, .15, 5000); },
  burn: () => { noiseBurst(.35, .3, 900); tone(160, .3, 'sine', .15, -60); },
  boing: () => tone(200, .25, 'sine', .25, 400),
  coin: () => { tone(880, .07, 'sine', .15); setTimeout(() => tone(1320, .1, 'sine', .15), 60); },
  ouch: () => tone(rand(300, 420), .15, 'sawtooth', .08, 120),
};

// ---------- lecture lines (the mullah keeps preaching) ----------
const LECTURES = [
  'جوان! نماز اول وقت!',
  'این بازی‌ها حرامه!',
  'برو سر کارت، ولگردی نکن!',
  'گناه نکن، عاقبت داره!',
  'موبایلت رو بذار کنار!',
  'حجاب رو رعایت کن!',
  'به پدر و مادرت احترام بذار!',
  'این کارا رو نکن، زشته!',
  'دنیا فانیه، آخرت رو ببین!',
  'چرا این‌قدر سر و صدا می‌کنی؟!',
  'تقوا داشته باش جوان!',
  'این لباس‌ها چیه پوشیدی؟!',
];
const OUCHES = ['آخ!', 'وای!', 'درد گرفت!', 'بسه دیگه!', 'چیکار می‌کنی؟!', 'اوووخ!', 'کمکم!', 'گناه داری!'];

// ---------- weapons ----------
const WEAPONS = [
  { id: 'fist', name: 'مشت', em: '👊', dmg: 8, price: 0, sfx: 'hit', kb: 1 },
  { id: 'bat', name: 'چوب', em: '🏏', dmg: 18, price: 120, sfx: 'hit', kb: 1.6 },
  { id: 'shoe', name: 'کفش', em: '👞', dmg: 26, price: 300, sfx: 'slap', kb: 1.4 },
  { id: 'tomato', name: 'گوجه', em: '🍅', dmg: 34, price: 500, sfx: 'splat', kb: 1.1, splat: true },
  { id: 'chili', name: 'فلفل تند', em: '🌶️', dmg: 50, price: 800, sfx: 'splat', kb: 1.2, spicy: true },
  { id: 'sword', name: 'شمشیر', em: '⚔️', dmg: 55, price: 900, sfx: 'slash', kb: 1.8, slash: true },
  { id: 'bees', name: 'کندو', em: '🐝', dmg: 70, price: 1200, sfx: 'hit', kb: 1, bees: true },
  { id: 'axe', name: 'تبر', em: '🪓', dmg: 85, price: 1600, sfx: 'slash', kb: 2.4, slash: true },
  { id: 'torch', name: 'مشعل', em: '🔥', dmg: 110, price: 2200, sfx: 'burn', kb: 1.6, fire: true },
  { id: 'hammer', name: 'چکش', em: '🔨', dmg: 130, price: 2800, sfx: 'hit', kb: 3 },
  { id: 'shocker', name: 'شوکر', em: '⚡', dmg: 160, price: 3500, sfx: 'zap', kb: 1.5, shock: true },
  { id: 'gun', name: 'تفنگ', em: '🔫', dmg: 200, price: 5000, sfx: 'bang', kb: 2, ranged: true },
  { id: 'bomb', name: 'بمب', em: '💣', dmg: 400, price: 9000, sfx: 'boom', kb: 5, boom: true },
];

// ---------- state ----------
const state = {
  mode: 'loading',
  coins: 0, totalDmg: 0, combo: 0, comboAt: 0, bestCombo: +(localStorage.getItem('ak_best_combo') || 0),
  weapon: WEAPONS[0],
  unlocked: { fist: true },
  shake: 0, finisher: 0,
};
function updateFinBtn() {
  $('finFill').style.width = state.finisher + '%';
  const show = state.finisher >= 100 && !fin.active;
  $('finBtn').classList.toggle('hidden', !show);
  $('gmBtn').classList.toggle('hidden', !show);
}
$('finBtn').addEventListener('click', () => startFinisher());
$('gmBtn').addEventListener('click', () => startFinisher('gm'));
// the mullah — drawn with canvas, center stage
const M = {
  x: 0, y: 0, baseY: 0, scale: 1,
  rot: 0, rotV: 0, offX: 0, offV: 0,
  squash: 0, dizzyUntil: 0, lecturing: false,
  turban: { off: false, x: 0, y: 0, vx: 0, vy: 0, rot: 0, rotV: 0, backAt: 0 },
  armUp: 0, // lecturing gesture
  shockUntil: 0, spicyUntil: 0, scaredUntil: 0,
};
const bees = []; // orbiting bee swarm (DoT)
function layoutMullah() {
  M.x = W / 2; M.baseY = H * .62; M.y = M.baseY;
  M.scale = Math.min(1.15, Math.max(.7, H / 700));
}
layoutMullah();
addEventListener('resize', layoutMullah);

// ---------- drawing the mullah ----------
function drawMullah(now) {
  const s = M.scale;
  const dizzy = now < M.dizzyUntil;
  ctx.save();
  ctx.translate(M.x + M.offX, M.y);
  if (now < M.shockUntil) ctx.translate(rand(-4, 4), rand(-3, 3)); // electric shake
  if (now < M.scaredUntil) ctx.translate(rand(-2, 2), rand(-1, 1)); // trembling in fear
  ctx.rotate(M.rot);
  const sq = 1 - M.squash * .18;
  ctx.scale(s * (1 + M.squash * .12), s * sq);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath(); ctx.ellipse(0, 118, 95, 14, 0, 0, Math.PI * 2); ctx.fill();
  // cloak (عبا) — long black robe
  ctx.fillStyle = '#171717';
  ctx.beginPath();
  ctx.moveTo(-58, -58);
  ctx.quadraticCurveTo(-72, 20, -66, 118);
  ctx.quadraticCurveTo(0, 128, 66, 118);
  ctx.quadraticCurveTo(72, 20, 58, -58);
  ctx.quadraticCurveTo(0, -78, -58, -58);
  ctx.fill();
  // cloak folds
  ctx.strokeStyle = 'rgba(255,255,255,.09)'; ctx.lineWidth = 3;
  for (const fx of [-34, -12, 12, 34]) {
    ctx.beginPath(); ctx.moveTo(fx, -40); ctx.quadraticCurveTo(fx + 4, 40, fx - 2, 112); ctx.stroke();
  }
  // inner shirt (قبا)
  ctx.fillStyle = '#6b5d4f';
  ctx.beginPath(); ctx.moveTo(-20, -62); ctx.lineTo(20, -62); ctx.lineTo(12, 30); ctx.lineTo(-12, 30); ctx.closePath(); ctx.fill();
  // arms
  ctx.strokeStyle = '#171717'; ctx.lineWidth = 22; ctx.lineCap = 'round';
  // left arm resting
  ctx.beginPath(); ctx.moveTo(-52, -46); ctx.quadraticCurveTo(-78, 0, -70, 46); ctx.stroke();
  // right arm — raised with a finger when lecturing
  const up = M.armUp;
  const hx = -52 + up * 96, hy = -46 - up * 84;
  ctx.beginPath(); ctx.moveTo(52, -46);
  ctx.quadraticCurveTo(74 - up * 8, -10 - up * 40, hx, hy); ctx.stroke();
  if (up > .6) {
    // wagging finger
    ctx.strokeStyle = '#f2c89b'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 6, hy - 22); ctx.stroke();
  }
  // head
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(0, -96, 36, 0, Math.PI * 2); ctx.fill();
  // beard — big white beard
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.moveTo(-32, -92);
  ctx.quadraticCurveTo(-36, -52, -18, -38);
  ctx.quadraticCurveTo(0, -28, 18, -38);
  ctx.quadraticCurveTo(36, -52, 32, -92);
  ctx.quadraticCurveTo(0, -80, -32, -92);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 2;
  for (const bx of [-16, 0, 16]) {
    ctx.beginPath(); ctx.moveTo(bx, -66); ctx.lineTo(bx + 2, -44); ctx.stroke();
  }
  // mustache
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath(); ctx.ellipse(-9, -82, 11, 5, -.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(9, -82, 11, 5, .2, 0, Math.PI * 2); ctx.fill();
  // eyes
  const eyeY = -102;
  if (now < M.scaredUntil) {
    // wide scared eyes + sweat drop
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-14, eyeY, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, eyeY, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(-14, eyeY, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, eyeY, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath(); ctx.moveTo(34, -118); ctx.quadraticCurveTo(40, -106, 34, -102); ctx.quadraticCurveTo(28, -106, 34, -118); ctx.fill();
  } else if (dizzy) {
    // X eyes
    ctx.strokeStyle = '#111'; ctx.lineWidth = 3;
    for (const ex of [-14, 14]) {
      ctx.beginPath();
      ctx.moveTo(ex - 6, eyeY - 6); ctx.lineTo(ex + 6, eyeY + 6);
      ctx.moveTo(ex + 6, eyeY - 6); ctx.lineTo(ex - 6, eyeY + 6);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(-14, eyeY, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, eyeY, 4, 0, Math.PI * 2); ctx.fill();
    // angry brows while lecturing
    if (M.lecturing) {
      ctx.strokeStyle = '#111'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-20, -114); ctx.lineTo(-8, -109); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(20, -114); ctx.lineTo(8, -109); ctx.stroke();
    }
  }
  // mouth — open O when dizzy, frown otherwise
  ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 3;
  if (dizzy) {
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath(); ctx.arc(0, -70, 7, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(0, -62, 10, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  }
  // red-hot face after eating chili
  if (now < M.spicyUntil) {
    ctx.fillStyle = 'rgba(239,68,68,.35)';
    ctx.beginPath(); ctx.arc(0, -96, 36, 0, Math.PI * 2); ctx.fill();
  }
  // turban (عمامه سفید) — stacked wrapped bands
  if (!M.turban.off) {
    ctx.fillStyle = '#f8f8f8';
    ctx.beginPath(); ctx.ellipse(0, -128, 40, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -138, 34, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -147, 26, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.14)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, -128, 40, 16, 0, .15, Math.PI - .15); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -138, 34, 13, 0, .2, Math.PI - .2); ctx.stroke();
  }
  ctx.restore();
  // flying turban (separate physics)
  if (M.turban.off) {
    const t = M.turban;
    ctx.save();
    ctx.translate(t.x, t.y); ctx.rotate(t.rot);
    ctx.fillStyle = '#f8f8f8';
    ctx.beginPath(); ctx.ellipse(0, 0, 40 * s, 16 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -10 * s, 34 * s, 13 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}
function updateTurban(dt, now) {
  const t = M.turban;
  if (!t.off) return;
  if (now > t.backAt) {
    // flies back to his head
    const hx = M.x + M.offX, hy = M.y - 132 * M.scale;
    t.x += (hx - t.x) * Math.min(1, dt * 6);
    t.y += (hy - t.y) * Math.min(1, dt * 6);
    t.rot *= .85;
    if (Math.hypot(hx - t.x, hy - t.y) < 12) { t.off = false; }
    return;
  }
  t.vy += 900 * dt;
  t.x += t.vx * dt; t.y += t.vy * dt; t.rot += t.rotV * dt;
  const floor = M.baseY + 118 * M.scale;
  if (t.y > floor) { t.y = floor; t.vy *= -.45; t.vx *= .7; t.rotV *= .6; }
  if (t.x < 30) { t.x = 30; t.vx = Math.abs(t.vx) * .6; }
  if (t.x > W - 30) { t.x = W - 30; t.vx = -Math.abs(t.vx) * .6; }
}

// ---------- particles & floating damage numbers ----------
const particles = [];
const floaters = [];
function burst(x, y, n, color, speed = 260) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2), v = rand(speed * .3, speed);
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: rand(.4, .9), max: .9, color, size: rand(3, 8), shape: Math.random() < .4 ? 'star' : 'dot' });
  }
}
function updateFx(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.y -= 70 * dt; f.life -= dt;
    if (f.life <= 0) floaters.splice(i, 1);
  }
}
function drawFx() {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    if (p.shape === 'star') {
      ctx.font = `${p.size * 3}px sans-serif`;
      ctx.fillText('✦', p.x, p.y);
    } else {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const f of floaters) {
    ctx.globalAlpha = Math.min(1, f.life * 2);
    ctx.font = `900 ${f.size}px Vazirmatn, Tahoma, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.7)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

// ---------- slash arcs & gun tracers ----------
const slashes = [];
const tracerLines = [];

// ---------- speech bubble ----------
let bubbleTimer = null;
function showBubble(text, ms = 2200) {
  const b = $('bubble');
  b.textContent = text;
  b.classList.remove('hidden');
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => b.classList.add('hidden'), ms);
}

// ---------- HUD & shop ----------
function updateHUD() {
  $('coins').textContent = fa(state.coins);
  $('combo').textContent = fa(state.combo);
  $('totalDmg').textContent = fa(state.totalDmg);
}
function buildShop() {
  const bar = $('weapons');
  bar.innerHTML = '';
  for (const w of WEAPONS) {
    const b = document.createElement('button');
    b.className = 'wbtn';
    b.dataset.id = w.id;
    b.innerHTML = `<span class="em">${w.em}</span><span class="nm">${w.name}</span><span class="pr">${w.price ? '🪙 ' + fa(w.price) : 'رایگان'}</span>`;
    b.addEventListener('click', () => {
      if (state.unlocked[w.id]) { state.weapon = w; markShop(); sfx.coin(); return; }
      if (state.coins >= w.price) {
        state.coins -= w.price; state.unlocked[w.id] = true; state.weapon = w;
        sfx.coin(); updateHUD(); markShop();
        showBubble(`آفرین! ${w.name} رو خریدی 😄`, 1800);
      } else {
        showBubble('سکه‌ت کمه! بیشتر بزنش 😄', 1800);
      }
    });
    bar.appendChild(b);
  }
  markShop();
}
function markShop() {
  document.querySelectorAll('.wbtn').forEach(b => {
    const w = WEAPONS.find(x => x.id === b.dataset.id);
    b.classList.toggle('active', state.weapon.id === w.id);
    b.classList.toggle('locked', !state.unlocked[w.id]);
  });
}

// ---------- hitting ----------
function hit(cx, cy) {
  if (state.mode !== 'playing' || fin.active) return;
  const now = performance.now();
  const w = state.weapon;
  const s = M.scale;
  const hx = M.x + M.offX, hy = M.y;
  const dx = cx - hx, dy = cy - hy;
  const inRange = Math.abs(dx) < 150 * s && dy > -190 * s && dy < 150 * s;
  if (!inRange && !w.ranged) {
    floaters.push({ x: cx, y: cy, text: 'وووش!', life: .7, size: 20, color: '#94a3b8' });
    return;
  }
  // combo
  state.combo = (now - state.comboAt < 1500) ? state.combo + 1 : 1;
  state.comboAt = now;
  if (state.combo > state.bestCombo) {
    state.bestCombo = state.combo;
    localStorage.setItem('ak_best_combo', state.bestCombo);
  }
  const mult = Math.min(3, 1 + (state.combo - 1) * .05);
  const dmg = Math.round(w.dmg * mult);
  state.coins += dmg; state.totalDmg += dmg;
  state.finisher = Math.min(100, state.finisher + dmg / 10);
  updateFinBtn();
  // physics reaction
  const dir = dx >= 0 ? 1 : -1;
  M.offV += dir * 60 * w.kb;
  M.rotV += rand(-1, 1) * .12 * w.kb;
  M.squash = Math.min(1, .4 + w.kb * .15);
  M.dizzyUntil = now + 350 + w.kb * 120;
  // turban flies off on heavy hits
  if (!M.turban.off && (w.kb >= 2.4 || Math.random() < dmg / 500)) {
    const t = M.turban;
    t.off = true;
    t.x = hx; t.y = hy - 132 * s;
    t.vx = rand(-320, 320); t.vy = -520; t.rot = 0; t.rotV = rand(-8, 8);
    t.backAt = now + 2200;
    sfx.boing();
  }
  // weapon effects
  const ix = hx + rand(-30, 30), iy = hy - rand(40, 140);
  if (w.splat) burst(ix, iy, 16, '#ef4444', 300);
  if (w.slash) slashes.push({ x: ix, y: iy, a: rand(-.6, .6), life: .18 });
  if (w.ranged) tracerLines.push({ x1: W - 40, y1: H - 90, x2: ix, y2: iy, life: .12 });
  if (w.boom) { burst(ix, iy, 40, '#f97316', 520); burst(ix, iy, 20, '#fbbf24', 380); state.shake = 16; }
  else if (w.kb >= 2) state.shake = Math.max(state.shake, 5);
  if (w.shock) {
    M.shockUntil = now + 450;
    burst(ix, iy, 18, '#fde047', 320); burst(ix, iy, 10, '#93c5fd', 260);
  }
  if (w.fire) {
    for (let i = 0; i < 18; i++) particles.push({ x: ix + rand(-25, 25), y: iy + rand(-10, 30), vx: rand(-30, 30), vy: rand(-260, -120), life: rand(.5, 1), max: 1, color: pick(['#f97316', '#fbbf24', '#ef4444']), size: rand(4, 9), shape: 'dot' });
  }
  if (w.spicy) {
    M.spicyUntil = now + 2000;
    for (let i = 0; i < 8; i++) particles.push({ x: hx + rand(-20, 20), y: hy - 150 * s, vx: rand(-15, 15), vy: rand(-140, -80), life: rand(.6, 1.2), max: 1.2, color: '#e2e8f0', size: rand(5, 9), shape: 'dot' });
    showBubble('آخ! دهنم سوخت! 🌶️', 1500);
  }
  if (w.bees) {
    bees.push({ angle: rand(0, 6), r: 95 * s, life: 2.5, nextTick: now + 500 });
    showBubble('زنبور! زنبور! 🐝', 1500);
  }
  burst(ix, iy, 8, '#fde68a', 240);
  floaters.push({
    x: ix, y: iy - 20, text: '−' + fa(dmg), life: .9,
    size: dmg >= 200 ? 34 : dmg >= 60 ? 28 : 22,
    color: dmg >= 200 ? '#ef4444' : dmg >= 60 ? '#fb923c' : '#fde047',
  });
  if (w.ranged) { if (!muted) { const gv = gunVoice.cloneNode(); gv.play().catch(() => {}); } }
  else sfx[w.sfx]();
  sfx.ouch();
  if (Math.random() < .45) showBubble(pick(OUCHES), 1200);
  updateHUD();
}
canvas.addEventListener('pointerdown', e => {
  ac();
  hit(e.clientX, e.clientY);
});
$('muteBtn').addEventListener('click', () => {
  muted = !muted;
  $('muteBtn').textContent = muted ? '🔇' : '🔊';
});

// ---------- background: night sky, stars, mosque silhouette ----------
const stars = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random() * .5, r: rand(.5, 1.8), tw: rand(0, 6) }));
function drawBackground(now) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1e1b4b'); g.addColorStop(.6, '#312e81'); g.addColorStop(1, '#0f172a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  for (const st of stars) {
    ctx.globalAlpha = .3 + .7 * Math.abs(Math.sin(now / 900 + st.tw));
    ctx.beginPath(); ctx.arc(st.x * W, st.y * H, st.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // mosque silhouette
  const fy = M.baseY + 118 * M.scale;
  ctx.fillStyle = '#0b1026';
  ctx.fillRect(0, fy, W, H - fy);
  ctx.fillStyle = '#131a3a';
  // dome
  ctx.beginPath(); ctx.arc(W * .12, fy, 52, Math.PI, 0); ctx.fill();
  ctx.fillRect(W * .12 - 52, fy, 104, 8);
  // minarets
  for (const mx of [W * .86, W * .93]) {
    ctx.fillRect(mx - 8, fy - 150, 16, 150);
    ctx.beginPath(); ctx.arc(mx, fy - 150, 16, Math.PI, 0); ctx.fill();
    ctx.fillRect(mx - 1.5, fy - 185, 3, 22);
  }
  // floor line
  ctx.fillStyle = '#1e293b'; ctx.fillRect(0, fy, W, 4);
}

// ---------- main loop ----------
let lastT = 0, lectureAt = 0;
function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min((t - lastT) / 1000 || 0, .05);
  lastT = t;
  const now = performance.now();
  if (state.mode !== 'playing') return;
  if (fin.active) { updateFinisher(dt, now); return; }
  // mullah spring physics
  M.rotV += -M.rot * 14 * dt; M.rotV *= Math.pow(.12, dt); M.rot += M.rotV * dt;
  M.offV += -M.offX * 10 * dt; M.offV *= Math.pow(.08, dt); M.offX += M.offV * dt;
  M.squash = Math.max(0, M.squash - dt * 3);
  // combo expiry
  if (state.combo && now - state.comboAt > 1500) { state.combo = 0; updateHUD(); }
  // lectures
  if (now > lectureAt) {
    showBubble(pick(LECTURES), 2600);
    M.lecturing = true; M.armUp = 1;
    lectureAt = now + rand(4500, 7500);
    setTimeout(() => { M.lecturing = false; }, 2600);
  }
  M.armUp += ((M.lecturing ? 1 : 0) - M.armUp) * Math.min(1, dt * 8);
  updateTurban(dt, now);
  updateFx(dt);
  // bees orbit his head and sting every half second
  for (let i = bees.length - 1; i >= 0; i--) {
    const b = bees[i];
    b.life -= dt; b.angle += dt * 5;
    if (now > b.nextTick) {
      b.nextTick = now + 500;
      state.coins += 5; state.totalDmg += 5;
      floaters.push({ x: M.x + M.offX + Math.cos(b.angle) * b.r, y: M.y - 100 * M.scale + Math.sin(b.angle) * 40, text: '−۵', life: .7, size: 18, color: '#fde047' });
      updateHUD();
    }
    if (b.life <= 0) bees.splice(i, 1);
  }
  // draw
  ctx.save();
  if (state.shake > .3) {
    ctx.translate(rand(-state.shake, state.shake), rand(-state.shake, state.shake));
    state.shake *= Math.pow(.02, dt);
  }
  drawBackground(now);
  drawMullah(now);
  for (const b of bees) {
    ctx.font = '22px sans-serif';
    ctx.fillText('🐝', M.x + M.offX + Math.cos(b.angle) * b.r, M.y - 100 * M.scale + Math.sin(b.angle) * 40);
  }
  drawFx();
  drawSlashTracer(dt);
  ctx.restore();
}

// ---------- flow ----------
$('startBtn').addEventListener('click', () => {
  ac();
  $('menu').classList.add('hidden');
  $('gameWrap').classList.remove('hidden');
  state.mode = 'playing';
  layoutMullah();
  buildShop();
  updateHUD();
  lectureAt = performance.now() + 2500;
  showBubble('جوان! این بازی‌ها حرامه! 😠', 2600);
  M.lecturing = true;
  setTimeout(() => { M.lecturing = false; }, 2600);
  requestAnimationFrame(loop);
});
(function loading() {
  let p = 0;
  const iv = setInterval(() => {
    p = Math.min(100, p + rand(10, 24));
    $('loadFill').style.width = p + '%';
    $('loadText').textContent = p < 100 ? 'در حال آماده‌سازی آخوند…' : 'آماده است!';
    if (p >= 100) {
      clearInterval(iv);
      setTimeout(() => {
        $('loading').classList.add('hidden');
        $('menu').classList.remove('hidden');
      }, 300);
    }
  }, 130);
})();

// ---------- finishers 💀 ----------
// body parts drawn separately so they can fly apart
function drawBodyAt(x, y, rot, s, squash = 0) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s * (1 - squash * .85));
  ctx.fillStyle = '#171717';
  ctx.beginPath();
  ctx.moveTo(-58, -58);
  ctx.quadraticCurveTo(-72, 20, -66, 118);
  ctx.quadraticCurveTo(0, 128, 66, 118);
  ctx.quadraticCurveTo(72, 20, 58, -58);
  ctx.quadraticCurveTo(0, -78, -58, -58);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.09)'; ctx.lineWidth = 3;
  for (const fx of [-34, -12, 12, 34]) {
    ctx.beginPath(); ctx.moveTo(fx, -40); ctx.quadraticCurveTo(fx + 4, 40, fx - 2, 112); ctx.stroke();
  }
  ctx.fillStyle = '#6b5d4f';
  ctx.beginPath(); ctx.moveTo(-20, -62); ctx.lineTo(20, -62); ctx.lineTo(12, 30); ctx.lineTo(-12, 30); ctx.closePath(); ctx.fill();
  // bloody neck stump
  ctx.fillStyle = '#dc2626';
  ctx.beginPath(); ctx.ellipse(0, -62, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function drawHeadAt(x, y, rot, s) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.moveTo(-32, 4);
  ctx.quadraticCurveTo(-36, 44, -18, 58);
  ctx.quadraticCurveTo(0, 68, 18, 58);
  ctx.quadraticCurveTo(36, 44, 32, 4);
  ctx.quadraticCurveTo(0, 16, -32, 4);
  ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath(); ctx.ellipse(-9, 14, 11, 5, -.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(9, 14, 11, 5, .2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#111'; ctx.lineWidth = 3;
  for (const ex of [-14, 14]) {
    ctx.beginPath();
    ctx.moveTo(ex - 6, -12); ctx.lineTo(ex + 6, 0);
    ctx.moveTo(ex + 6, -12); ctx.lineTo(ex - 6, 0);
    ctx.stroke();
  }
  ctx.fillStyle = '#7c2d12';
  ctx.beginPath(); ctx.arc(0, 26, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function drawTurbanAt(x, y, rot, s) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = '#f8f8f8';
  ctx.beginPath(); ctx.ellipse(0, 0, 40 * s, 16 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -10 * s, 34 * s, 13 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function drawSlashTracer(dt) {
  for (let i = slashes.length - 1; i >= 0; i--) {
    const sl = slashes[i];
    sl.life -= dt;
    if (sl.life <= 0) { slashes.splice(i, 1); continue; }
    ctx.save();
    ctx.translate(sl.x, sl.y); ctx.rotate(sl.a);
    ctx.strokeStyle = `rgba(255,255,255,${sl.life * 5})`;
    ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 70, -.8, .9); ctx.stroke();
    ctx.restore();
  }
  for (let i = tracerLines.length - 1; i >= 0; i--) {
    const tr = tracerLines[i];
    tr.life -= dt;
    if (tr.life <= 0) { tracerLines.splice(i, 1); continue; }
    ctx.strokeStyle = `rgba(254,240,138,${tr.life * 8})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(tr.x1, tr.y1); ctx.lineTo(tr.x2, tr.y2); ctx.stroke();
  }
}

const fin = { active: false, type: null, t: 0, dur: 3.4, parts: [], blood: 0, shotDone: false, flashUntil: 0, gun: null, startAt: 0 };
const FINISHERS = ['sword', 'kick', 'hammer', 'boom'];
function startFinisher(forced) {
  if (state.mode !== 'playing' || fin.active || state.finisher < 100) return;
  state.finisher = 0; updateFinBtn();
  const type = forced || pick(FINISHERS);
  const s = M.scale, hx = M.x + M.offX, hy = M.y;
  const headY = hy - 96 * s;
  fin.active = true; fin.type = type; fin.t = 0;
  fin.dur = type === 'gm' ? 4.2 : 3.4;
  fin.parts = []; fin.blood = .05; fin.shotDone = false; fin.flashUntil = 0; fin.gun = null;
  fin.startAt = performance.now();
  M.turban.off = false;
  const bloodAt = (x, y, n) => burst(x, y, n, '#dc2626', 420);
  if (type === 'gm') {
    // 🔫 انتقام GM: revolver slides in, aims at his head, BANG — «تق خارکسه!»
    M.scaredUntil = performance.now() + 1400;
    tone(80, .9, 'sine', .2, -30);
    showBubble('وای! نه! نکن! 😱', 1400);
    return; // the shot happens in updateFinisher at t = 1.2
  }
  if (type === 'sword') {
    // ⚔️ decapitation: head flies right, turban flies left, blood everywhere
    slashes.push({ x: hx, y: headY, a: .5, life: .3 });
    bloodAt(hx, headY, 30);
    fin.parts.push({ kind: 'head', x: hx, y: headY, vx: 380, vy: -460, rot: 0, rotV: 9 });
    fin.parts.push({ kind: 'turban', x: hx, y: headY - 30 * s, vx: -320, vy: -520, rot: 0, rotV: -12 });
    fin.parts.push({ kind: 'body', x: hx, y: hy, vx: -40, vy: -60, rot: 0, rotV: -1.2 });
    sfx.slash(); sfx.boom();
  } else if (type === 'kick') {
    // 🥾 a giant boot kicks his head off — head one way, turban the other
    fin.parts.push({ kind: 'boot', x: hx - 420, y: hy - 60 * s, vx: 1500, vy: 0, rot: 0, rotV: 0, life: .3 });
    fin.parts.push({ kind: 'head', x: hx, y: headY, vx: -520, vy: -380, rot: 0, rotV: -11, delay: .28 });
    fin.parts.push({ kind: 'turban', x: hx, y: headY - 30 * s, vx: 430, vy: -480, rot: 0, rotV: 13, delay: .28 });
    fin.parts.push({ kind: 'body', x: hx, y: hy, vx: 120, vy: -40, rot: 0, rotV: 1.5, delay: .28 });
    setTimeout(() => { bloodAt(hx, headY, 30); sfx.hit(); state.shake = 8; }, 280);
    sfx.boing();
  } else if (type === 'hammer') {
    // 🔨 giant hammer from the sky squashes him flat
    fin.parts.push({ kind: 'hammer', x: hx, y: hy - 520, vx: 0, vy: 950, rot: .3, rotV: 0, stopY: hy - 30 * s });
    fin.parts.push({ kind: 'body', x: hx, y: hy, vx: 0, vy: 0, rot: 0, rotV: 0, squash: 1 });
    fin.parts.push({ kind: 'head', x: hx, y: headY, vx: 260, vy: -300, rot: 0, rotV: 8, delay: .55 });
    fin.parts.push({ kind: 'turban', x: hx, y: headY - 30 * s, vx: -240, vy: -420, rot: 0, rotV: -9, delay: .55 });
    setTimeout(() => { state.shake = 14; bloodAt(hx, hy + 60, 25); sfx.boom(); }, 550);
  } else {
    // 💥 total explosion — everything flies apart
    bloodAt(hx, hy - 60, 40);
    burst(hx, hy - 60, 40, '#f97316', 560); burst(hx, hy - 60, 25, '#fbbf24', 420);
    state.shake = 18;
    fin.parts.push({ kind: 'head', x: hx, y: headY, vx: rand(-350, 350), vy: -560, rot: 0, rotV: 10 });
    fin.parts.push({ kind: 'turban', x: hx, y: headY - 30 * s, vx: rand(-400, 400), vy: -600, rot: 0, rotV: -14 });
    fin.parts.push({ kind: 'body', x: hx, y: hy, vx: rand(-200, 200), vy: -300, rot: 0, rotV: 6 });
    sfx.boom();
  }
  showBubble(pick(['💀 فینیشر!', 'وای! سرم!', 'این دیگه چی بود؟!']), 2000);
}
// big stylized revolver for the GM revenge finisher
function drawRevolver(gx, gy, angle, s) {
  ctx.save();
  ctx.translate(gx, gy); ctx.rotate(angle); ctx.scale(s, s);
  // wooden grip
  ctx.fillStyle = '#92400e';
  ctx.beginPath(); ctx.moveTo(-28, 6); ctx.lineTo(-14, 6); ctx.lineTo(-6, 44); ctx.lineTo(-26, 48); ctx.closePath(); ctx.fill();
  // frame + barrel
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(-34, -10, 120, 20);
  // cylinder with chambers
  ctx.beginPath(); ctx.arc(8, 0, 19, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#374151';
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    ctx.beginPath(); ctx.arc(8 + Math.cos(a) * 10, Math.sin(a) * 10, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  // hammer + front sight
  ctx.fillStyle = '#111827';
  ctx.fillRect(-40, -18, 10, 12);
  ctx.fillRect(78, -16, 5, 6);
  ctx.restore();
}
function updateFinisher(dt, now) {
  fin.t = (now - fin.startAt) / 1000; // real-time clock, not frame-counted
  fin.blood = Math.min(1, fin.blood + dt * .5);
  // 🔫 GM revenge: the shot at t = 1.2
  if (fin.type === 'gm' && !fin.shotDone && fin.t >= 1.2) {
    fin.shotDone = true;
    const s = M.scale, hx = M.x + M.offX, hy = M.y, headY = hy - 96 * s;
    fin.flashUntil = performance.now() + 140;
    sfx.bang(); state.shake = 16;
    if (!muted) setTimeout(() => { gmVoice.currentTime = 0; gmVoice.play().catch(() => {}); }, 250);
    burst(hx, headY, 30, '#dc2626', 420);
    fin.parts.push({ kind: 'head', x: hx, y: headY, vx: 430, vy: -380, rot: 0, rotV: 10 });
    fin.parts.push({ kind: 'turban', x: hx, y: headY - 30 * s, vx: -380, vy: -500, rot: 0, rotV: -13 });
    fin.parts.push({ kind: 'body', x: hx, y: hy, vx: 60, vy: -40, rot: 0, rotV: 1.4 });
    floaters.push({ x: hx, y: headY - 40, text: 'تق!', life: 1, size: 44, color: '#ef4444' });
    showBubble('تق خارکسه! 💥', 2600);
  }
  const floor = M.baseY + 118 * M.scale;
  for (let i = fin.parts.length - 1; i >= 0; i--) {
    const p = fin.parts[i];
    if (p.delay && fin.t < p.delay) continue;
    if (p.life !== undefined) { p.life -= dt; if (p.life <= 0) { fin.parts.splice(i, 1); continue; } }
    if (p.kind === 'hammer') {
      p.y += p.vy * dt;
      if (p.y >= p.stopY) { p.y = p.stopY; p.vy = 0; }
      continue;
    }
    p.vy += 900 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.rotV * dt;
    const restY = p.kind === 'head' ? floor - 30 * M.scale : p.kind === 'turban' ? floor - 10 : floor;
    if (p.y > restY) { p.y = restY; p.vy *= -.35; p.vx *= .6; p.rotV *= .5; }
    if (p.x < 25) { p.x = 25; p.vx = Math.abs(p.vx) * .5; }
    if (p.x > W - 25) { p.x = W - 25; p.vx = -Math.abs(p.vx) * .5; }
  }
  updateFx(dt);
  ctx.save();
  if (state.shake > .3) {
    ctx.translate(rand(-state.shake, state.shake), rand(-state.shake, state.shake));
    state.shake *= Math.pow(.02, dt);
  }
  // cinematic zoom for the GM revenge
  if (fin.type === 'gm') {
    const z = 1 + .12 * Math.min(1, fin.t / 1.2);
    ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
  }
  if (fin.type === 'gm' && !fin.shotDone) {
    // pre-shot: scared mullah, revolver sliding in, crosshair on his head
    drawBackground(now);
    drawMullah(now);
    const s = M.scale, hx = M.x + M.offX, headY = M.y - 96 * s;
    const aimX = Math.min(W - 120, hx + 260), aimY = Math.min(H - 90, headY + 190);
    const k = Math.min(1, fin.t / .9), e = k * k * (3 - 2 * k);
    const gx = (W + 160) + (aimX - (W + 160)) * e;
    const gy = (H - 40) + (aimY - (H - 40)) * e;
    const ang = Math.atan2(headY - gy, hx - gx);
    fin.gun = { x: gx, y: gy, ang };
    drawRevolver(gx, gy, ang, 2);
    if (fin.t > .45) {
      const r = 26 + Math.sin(now / 90) * 4;
      ctx.strokeStyle = 'rgba(239,68,68,.95)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(hx, headY, r, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(hx - r - 10, headY); ctx.lineTo(hx - r + 6, headY);
      ctx.moveTo(hx + r - 6, headY); ctx.lineTo(hx + r + 10, headY);
      ctx.moveTo(hx, headY - r - 10); ctx.lineTo(hx, headY - r + 6);
      ctx.moveTo(hx, headY + r - 6); ctx.lineTo(hx, headY + r + 10);
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(hx, headY, 3, 0, Math.PI * 2); ctx.fill();
    }
    drawFx();
    ctx.restore();
    return;
  }
  drawBackground(now);
  // blood pool
  ctx.fillStyle = 'rgba(127,29,29,.85)';
  ctx.beginPath();
  ctx.ellipse(M.x, floor, 60 + fin.blood * 90, 10 + fin.blood * 6, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const p of fin.parts) {
    if (p.delay && fin.t < p.delay) continue;
    if (p.kind === 'head') drawHeadAt(p.x, p.y, p.rot, M.scale);
    else if (p.kind === 'body') drawBodyAt(p.x, p.y, p.rot, M.scale, p.squash || 0);
    else if (p.kind === 'turban') drawTurbanAt(p.x, p.y, p.rot, M.scale);
    else if (p.kind === 'boot') {
      ctx.save(); ctx.textAlign = 'center'; ctx.font = '110px sans-serif';
      ctx.fillText('🥾', p.x, p.y); ctx.restore();
    } else if (p.kind === 'hammer') {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.textAlign = 'center';
      ctx.font = '150px sans-serif'; ctx.fillText('🔨', 0, 0); ctx.restore();
    }
  }
  drawFx();
  drawSlashTracer(dt);
  // muzzle flash at the revolver's barrel tip
  if (fin.flashUntil && now < fin.flashUntil && fin.gun) {
    const tx = fin.gun.x + Math.cos(fin.gun.ang) * 172;
    const ty = fin.gun.y + Math.sin(fin.gun.ang) * 172;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.fillStyle = 'rgba(253,224,71,.95)';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      const r = i % 2 ? 14 : 42;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  if (fin.t > fin.dur) {
    // he comes back, still lecturing
    fin.active = false;
    M.rot = 0; M.offX = 0; M.rotV = 0; M.offV = 0; M.squash = 0; M.turban.off = false;
    state.coins += 500; state.totalDmg += 500;
    floaters.push({ x: M.x, y: M.y - 200, text: 'فینیشر! +۵۰۰', life: 1.2, size: 30, color: '#f87171' });
    updateHUD(); updateFinBtn();
    showBubble(pick(['دوباره برگشتم! 😠', 'هنوز نصیحت دارم!', 'این‌قدر وحشی نباش!']), 2200);
  }
}
