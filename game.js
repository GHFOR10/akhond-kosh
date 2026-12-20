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
function gxPath(a){ctx.beginPath();for(let i=0;i<a.length;i++)i?ctx.lineTo(a[i][0],a[i][1]):ctx.moveTo(a[i][0],a[i][1]);ctx.closePath()}
function gxStar(x,y,r,c){ctx.save();ctx.translate(x,y);ctx.fillStyle=c;ctx.beginPath();for(let i=0;i<10;i++){let q=i*Math.PI/5;let z=i%2?r:r*.4;ctx.lineTo(Math.cos(q)*z,Math.sin(q)*z)}ctx.closePath();ctx.fill();ctx.restore()}
function gxTurban(x,y,s,r){
  ctx.save();ctx.translate(x,y);ctx.rotate(r||0);ctx.scale(s,s);
  ctx.fillStyle="#eee";ctx.strokeStyle="#aeb4bd";ctx.lineWidth=1.5;
  ctx.beginPath();ctx.ellipse(0,-8,35,25,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle="#d2d6dc";ctx.beginPath();ctx.ellipse(0,-18,25,16,0,Math.PI,Math.PI*2);ctx.fill();
  ctx.strokeStyle="#a3a9b2";ctx.lineWidth=2;
  for(let i=-2;i<=2;i++){ctx.beginPath();ctx.arc(i*7,-10,24,Math.PI*.1,Math.PI*1.05);ctx.stroke()}
  ctx.fillStyle="#fff";ctx.beginPath();ctx.ellipse(-12,-22,13,8,-.25,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#e8ebef";ctx.beginPath();ctx.moveTo(24,3);ctx.quadraticCurveTo(42,13,28,28);ctx.quadraticCurveTo(19,16,11,10);ctx.fill();
  ctx.restore()
}
function drawMullah(now){
  let t=now*.001, j=(M.shockUntil>now||M.scaredUntil>now)?(Math.sin(now*.09)*2):0;
  let bx=M.x+(M.offX||0)+j, by=M.baseY, sc=M.scale||1, sq=M.squash||1;
  ctx.save();ctx.globalAlpha=.28;ctx.fillStyle="#060711";ctx.filter="blur(7px)";
  ctx.beginPath();ctx.ellipse(bx,by+7,52*sc,13*sc,0,0,Math.PI*2);ctx.fill();ctx.restore();
  if(M.turban&&M.turban.off)gxTurban(bx+(M.turban.x||0),by+(M.turban.y||-100),sc,M.turban.rot||0);
  ctx.save();ctx.translate(bx,by);ctx.rotate(M.rot||0);ctx.scale(sc,sc*sq);
  let breath=Math.sin(t*2)*1.2;
  ctx.save();ctx.translate(0,breath);
  let cloak=ctx.createLinearGradient(-46,0,47,0);cloak.addColorStop(0,"#080b14");cloak.addColorStop(.35,"#252a38");cloak.addColorStop(.58,"#111520");cloak.addColorStop(1,"#03050b");
  ctx.fillStyle=cloak;ctx.strokeStyle="#69717e";ctx.lineWidth=1.4;
  ctx.beginPath();ctx.moveTo(-31,-32);ctx.quadraticCurveTo(-45,9,-48,91);ctx.quadraticCurveTo(-34,112,-8,116);ctx.quadraticCurveTo(13,121,45,106);ctx.quadraticCurveTo(43,47,30,-31);ctx.quadraticCurveTo(0,-49,-31,-32);ctx.fill();ctx.stroke();
  ctx.save();ctx.clip();ctx.strokeStyle="rgba(170,180,194,.25)";ctx.lineWidth=2;
  for(let i=-2;i<5;i++){ctx.beginPath();ctx.moveTo(i*17,-23);ctx.quadraticCurveTo(i*14+8,43,i*19-5,111);ctx.stroke()}
  ctx.strokeStyle="rgba(255,255,255,.18)";ctx.beginPath();ctx.moveTo(-41,31);ctx.quadraticCurveTo(-22,51,-39,101);ctx.moveTo(39,28);ctx.quadraticCurveTo(20,66,36,101);ctx.stroke();ctx.restore();
  let qaba=ctx.createLinearGradient(-19,-27,20,103);qaba.addColorStop(0,"#555b68");qaba.addColorStop(.4,"#1b202c");qaba.addColorStop(1,"#090c14");
  ctx.fillStyle=qaba;ctx.beginPath();ctx.moveTo(-17,-30);ctx.lineTo(17,-30);ctx.lineTo(23,99);ctx.quadraticCurveTo(0,108,-23,99);ctx.closePath();ctx.fill();
  ctx.strokeStyle="#aab1bc";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,-27);ctx.lineTo(0,98);ctx.stroke();
  for(let y=-10;y<78;y+=18){ctx.fillStyle="#d8b85f";ctx.beginPath();ctx.arc(0,y,2.7,0,7);ctx.fill();ctx.strokeStyle="#69572c";ctx.stroke()}
  let au=M.armUp?1:0;
  ctx.strokeStyle="#090b12";ctx.lineWidth=15;ctx.lineCap="round";
  ctx.beginPath();ctx.moveTo(-25,-14);ctx.quadraticCurveTo(-49,12,-40,58);ctx.stroke();
  ctx.beginPath();ctx.moveTo(24,-17);ctx.quadraticCurveTo(39,-12,au?34:-42,au?-74:49);ctx.stroke();
  ctx.strokeStyle="#545b68";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-30,0);ctx.quadraticCurveTo(-42,23,-37,54);ctx.moveTo(29,-5);ctx.quadraticCurveTo(40,5,au?34:-40,au?-70:45);ctx.stroke();
  ctx.fillStyle="#c98767";ctx.strokeStyle="#6d3e39";ctx.lineWidth=1;
  if(au){ctx.beginPath();ctx.arc(34,-78,8,0,7);ctx.fill();ctx.stroke();ctx.strokeStyle="#c98767";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(34,-82);ctx.lineTo(34,-96);ctx.moveTo(38,-82);ctx.lineTo(43,-91);ctx.stroke();ctx.fillStyle="#e4a17a";ctx.beginPath();ctx.arc(34,-99,2.5,0,7);ctx.fill()}
  else{ctx.beginPath();ctx.arc(-42,53,8,0,7);ctx.fill();ctx.stroke()}
  ctx.strokeStyle="#c8a74e";ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(-43,59,9,0,7);ctx.stroke();
  for(let i=0;i<4;i++){let a=-1.2+i*.65;ctx.fillStyle="#d8bd63";ctx.beginPath();ctx.arc(-43+Math.cos(a)*9,59+Math.sin(a)*9,2.1,0,7);ctx.fill()}
  let skin=ctx.createRadialGradient(-10,-112,5,0,-101,37);skin.addColorStop(0,"#f2b18c");skin.addColorStop(1,"#a85e50");
  ctx.fillStyle=skin;ctx.strokeStyle="#663e3d";ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(0,-103,35,38,0,0,7);ctx.fill();ctx.stroke();
  ctx.fillStyle="#ba705d";ctx.beginPath();ctx.ellipse(-35,-103,7,12,0,0,7);ctx.ellipse(35,-103,7,12,0,0,7);ctx.fill();
  ctx.fillStyle="#db876b";ctx.beginPath();ctx.moveTo(0,-105);ctx.quadraticCurveTo(9,-96,1,-88);ctx.quadraticCurveTo(-7,-91,0,-105);ctx.fill();
  ctx.fillStyle="rgba(240,105,92,.35)";ctx.beginPath();ctx.arc(-22,-91,8,0,7);ctx.arc(22,-91,8,0,7);ctx.fill();
  let dizzy=M.dizzyUntil>now, scared=M.scaredUntil>now, blink=Math.sin(now*.0013)>0.985;
  ctx.strokeStyle="#33212a";ctx.lineWidth=4;ctx.lineCap="round";
  ctx.beginPath();ctx.moveTo(-25,-119);ctx.quadraticCurveTo(-14,-125,-5,-119);ctx.moveTo(5,-119);ctx.quadraticCurveTo(17,-126,26,-118);ctx.stroke();
  ctx.fillStyle="#faf8e8";
  for(let x of [-16,16]){ctx.beginPath();ctx.ellipse(x,-108,9,6,0,0,7);ctx.fill();ctx.strokeStyle="#5a3438";ctx.stroke();ctx.fillStyle="#191522";if(dizzy){ctx.strokeStyle="#191522";ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,-108,5,0,5.8);ctx.stroke()}else if(blink){ctx.strokeStyle="#291c26";ctx.beginPath();ctx.moveTo(x-7,-108);ctx.lineTo(x+7,-108);ctx.stroke()}else{ctx.beginPath();ctx.arc(x+(scared?0:1),-108,3,0,7);ctx.fill()}}
  if(scared){ctx.strokeStyle="#edddcf";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(27,-84);ctx.lineTo(31,-76);ctx.stroke()}
  ctx.fillStyle="#f0f0e9";ctx.beginPath();ctx.moveTo(-29,-83);ctx.quadraticCurveTo(0,-62,29,-83);ctx.quadraticCurveTo(25,-51,0,-48);ctx.quadraticCurveTo(-25,-53,-29,-83);ctx.fill();ctx.strokeStyle="#aaa9a7";ctx.stroke();
  ctx.strokeStyle="#a7a7a3";ctx.lineWidth=1;for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(i*7,-78);ctx.quadraticCurveTo(i*8,-61,i*6,-51);ctx.stroke()}
  ctx.strokeStyle="#694039";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-12,-87);ctx.quadraticCurveTo(0,-82,12,-87);ctx.stroke();
  ctx.strokeStyle="#f4f0dc";ctx.lineWidth=1;for(let i=0;i<18;i++){let a=i/17*6.2;ctx.beginPath();ctx.moveTo(Math.cos(a)*28,-78+Math.sin(a)*17);ctx.lineTo(Math.cos(a)*35,-76+Math.sin(a)*21);ctx.stroke()}
  if(M.lecturing||M.armUp){ctx.fillStyle="#5b151f";ctx.globalAlpha=.32;ctx.beginPath();ctx.arc(0,-101,34,0,7);ctx.fill();ctx.globalAlpha=1}
  if(!M.turban||!M.turban.off)gxTurban(0,-137,1,0);
  ctx.restore();ctx.restore();
  if(dizzy){ctx.save();ctx.translate(bx,by-153*sc);for(let i=0;i<3;i++){let a=t*2+i*2.1;gxStar(Math.cos(a)*30*sc,Math.sin(a)*8*sc,4*sc,"#ffe47a")}ctx.restore()}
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
function burst(x,y,n,color,speed=260){
  let shapes=["star","dot","ring","spark","coin","feather"];
  for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,v=speed*(.35+Math.random()*.8),p={x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-70,life:.55+Math.random()*.65,max:0,color:color||pick(["#ffd34e","#ff7868","#8ee7ff","#fff"]),size:3+Math.random()*6,shape:pick(shapes),rot:Math.random()*6.28};p.max=p.life;particles.push(p)}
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
function drawFx(){
  for(let p of particles){let q=Math.max(0,p.life/p.max),u=1-q,x=p.x+p.vx*u*.08,y=p.y+p.vy*u*.08+u*u*90,s=p.size*(.5+.5*q);ctx.save();ctx.translate(x,y);ctx.rotate((p.rot||0)+u*2);ctx.globalAlpha=q;ctx.fillStyle=p.color;ctx.strokeStyle=p.color;ctx.lineWidth=1.5;ctx.shadowColor=p.color;ctx.shadowBlur= p.shape==="dot"?5:0;
    if(p.shape==="dot"){ctx.beginPath();ctx.arc(0,0,s,0,7);ctx.fill()}else if(p.shape==="ring"){ctx.globalAlpha=q*.8;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,s*(1+u*2),0,7);ctx.stroke()}else if(p.shape==="spark"){ctx.beginPath();ctx.moveTo(-s*2,0);ctx.lineTo(s*2,0);ctx.moveTo(0,-s*2);ctx.lineTo(0,s*2);ctx.stroke()}else if(p.shape==="coin"){ctx.scale(Math.cos(u*9),1);ctx.beginPath();ctx.arc(0,0,s,0,7);ctx.fill();ctx.strokeStyle="#fff1a0";ctx.stroke()}else if(p.shape==="feather"){ctx.beginPath();ctx.moveTo(-s, s);ctx.quadraticCurveTo(s,-s,s*1.6,-s*1.5);ctx.quadraticCurveTo(0,-s,-s,s);ctx.fill();ctx.stroke()}else gxStar(0,0,s,p.color);ctx.restore()}
  for(let f of floaters){let q=Math.max(0,f.life/(f.max||1)),pop=Math.sin(Math.min(1,(1-q)*5)*Math.PI/2);ctx.save();ctx.globalAlpha=q;ctx.translate(f.x,f.y-(1-q)*28);ctx.rotate(f.rot||0);ctx.scale(.75+.35*pop,.75+.35*pop);ctx.font="bold "+(f.size||18)+"px sans-serif";ctx.textAlign="center";ctx.lineWidth=4;ctx.strokeStyle="rgba(20,10,28,.8)";ctx.strokeText(f.text,0,0);ctx.fillStyle=f.color||"#fff3a0";ctx.fillText(f.text,0,0);ctx.restore()}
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
function drawBackground(now){
  let t=now*.001,fy=M.baseY+118*M.scale;
  let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,"#090d2a");g.addColorStop(.55,"#20275b");g.addColorStop(1,"#542642");ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  let mh=ctx.createRadialGradient(W*.78,H*.18,5,W*.78,H*.18,100);mh.addColorStop(0,"#fffbd2");mh.addColorStop(.35,"#ffeeb0");mh.addColorStop(1,"rgba(255,232,153,0)");
  ctx.fillStyle=mh;ctx.fillRect(0,0,W,H);ctx.fillStyle="#fff6c5";ctx.beginPath();ctx.arc(W*.78,H*.18,31,0,7);ctx.fill();ctx.fillStyle="#d9bd80";for(let q of [[-8,-9,5],[10,6,4],[-13,12,3]]){ctx.beginPath();ctx.arc(W*.78+q[0],H*.18+q[1],q[2],0,7);ctx.fill()}
  for(let s of stars){let a=.45+.5*Math.sin(t*2+s.tw);ctx.fillStyle="rgba(255,242,180,"+a+")";ctx.beginPath();ctx.arc(s.x*W,s.y*H,s.r*(.7+.3*a),0,7);ctx.fill()}
  let k=Math.floor(now/7000)%9;if(k===2){let u=(now%7000)/7000;ctx.strokeStyle="rgba(255,240,190,.8)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo((.1+u*.5)*W,(.16+u*.22)*H);ctx.lineTo((.15+u*.5)*W,(.18+u*.22)*H);ctx.stroke()}
  for(let i=0;i<4;i++){let x=(i*.31+(t*.006*(i%2?1:-1)))%1;let y=.25+i*.07+Math.sin(t+i)*.01;ctx.fillStyle="rgba(155,171,211,.16)";ctx.beginPath();ctx.ellipse(x*W,y*H,70+i*18,17,0,0,7);ctx.ellipse(x*W+35,y*H-5,45,15,0,0,7);ctx.fill()}
  ctx.fillStyle="#101535";ctx.beginPath();ctx.moveTo(0,H*.61);for(let i=0;i<9;i++)ctx.lineTo(i*W/8,H*(.48+(i%3)*.06));ctx.lineTo(W,H*.61);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
  ctx.fillStyle="#090d1b";let cy=fy-77;ctx.fillRect(W*.37,cy,W*.26,H-cy);ctx.beginPath();ctx.arc(W*.5,cy,62,Math.PI,0);ctx.fill();ctx.fillRect(W*.47,cy-68,6,18);
  for(let x of [W*.39,W*.61]){ctx.fillRect(x,cy-105,11,H-cy+105);ctx.beginPath();ctx.moveTo(x-9,cy-105);ctx.lineTo(x+5,cy-137);ctx.lineTo(x+20,cy-105);ctx.fill();ctx.strokeStyle="#f6df8d";ctx.lineWidth=2;ctx.beginPath();ctx.arc(x+5,cy-143,7,0,Math.PI*1.5);ctx.stroke()}
  ctx.fillStyle="#e8c976";for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(W*(.425+i*.038),cy+24+(i%2)*19,3,0,7);ctx.fill()}
  ctx.strokeStyle="#d6a94d";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,fy-32);ctx.quadraticCurveTo(W*.5,fy-75,W,fy-32);ctx.stroke();for(let i=0;i<18;i++){let x=i*W/17,y=fy-32-Math.sin(x/W*Math.PI)*43;ctx.fillStyle=i%3?"#ffdb68":"#ff856e";ctx.beginPath();ctx.arc(x,y,3,0,7);ctx.fill()}
  let cone=ctx.createLinearGradient(M.x,fy-190,M.x,fy);cone.addColorStop(0,"rgba(255,242,185,.04)");cone.addColorStop(1,"rgba(255,242,185,.18)");ctx.fillStyle=cone;ctx.beginPath();ctx.moveTo(M.x-92,fy);ctx.lineTo(M.x-24,fy-210);ctx.lineTo(M.x+24,fy-210);ctx.lineTo(M.x+92,fy);ctx.fill();
  ctx.fillStyle="#302334";ctx.fillRect(0,fy,W,H-fy);ctx.strokeStyle="rgba(230,181,122,.18)";ctx.lineWidth=1;
  for(let y=fy+12;y<H;y+=18){let p=(y-fy)/(H-fy);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();for(let x=-W;x<W*2;x+=70){ctx.beginPath();ctx.moveTo(W/2+(x-W/2)*p,y);ctx.lineTo(W/2+(x-W/2)*(p+.055),y+18);ctx.stroke()}}
  ctx.fillStyle="rgba(137,32,44,.8)";ctx.fillRect(M.x-68,fy-3,136,Math.min(42,H-fy));ctx.strokeStyle="#d69a5c";ctx.strokeRect(M.x-68,fy-3,136,Math.min(42,H-fy));ctx.strokeStyle="rgba(246,190,93,.5)";for(let x=M.x-58;x<M.x+60;x+=20){ctx.beginPath();ctx.arc(x,fy+16,6,0,7);ctx.stroke()}
  for(let i=0;i<18;i++){let x=(i*83+now*.012)%W,y=fy-20-((i*47+now*.02)%Math.max(30,fy));ctx.fillStyle="rgba(255,224,154,.35)";ctx.beginPath();ctx.arc(x,y,1.5,0,7);ctx.fill()}
  let vg=ctx.createRadialGradient(W/2,H*.45,H*.2,W/2,H*.45,H*.75);vg.addColorStop(0,"transparent");vg.addColorStop(1,"rgba(0,0,10,.5)");ctx.fillStyle=vg;ctx.fillRect(0,0,W,H)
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
