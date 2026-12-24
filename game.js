'use strict';
const cv = document.getElementById('c'), ctx = cv.getContext('2d'), W = 960, H = 540;
const dark = document.createElement('canvas'); dark.width = W; dark.height = H; const dctx = dark.getContext('2d');
let view = 1;
function fit() { view = Math.min(innerWidth / W, innerHeight / H); const d = devicePixelRatio || 1; cv.width = W * view * d; cv.height = H * view * d; cv.style.width = W * view + 'px'; cv.style.height = H * view + 'px'; }
addEventListener('resize', fit); fit();

// ---------- save ----------
const KEY = 'axolotl-buddy-save';
const fresh = () => ({ pesos: 0, level: 1, food: 0, owned: {}, decor: {}, best: null, muted: false, grow: 0, guests: {}, map: 0 });
let save = fresh();
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) {}
if (save.map !== 2) { save.map = 2; save.best = null; } // the level got longer, so old best times don't count
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
addEventListener('pagehide', () => store());
const need = () => 6 + save.level * 2;                              // food for next level
const speedMult = () => 1 + Math.min(save.level - 1, 12) * .06;     // faster each level

const SHOP = [
  { id: 'sombrero', name: 'Sombrero', cost: 60, tool: true, desc: 'Press 1: herons can\'t see you' },
  { id: 'bubble', name: 'Bubble Shield', cost: 90, tool: true, desc: 'Press 2: blocks one chomp' },
  { id: 'kelp', name: 'Kelp Bed', cost: 25, x: 330, y: 455, desc: 'Swishy and green' },
  { id: 'friend0', name: 'Picture of Luna', cost: 35, wall: true, x: 330, y: 190, desc: 'Your moonlight friend' },
  { id: 'friend1', name: 'Picture of Coco', cost: 35, wall: true, x: 450, y: 170, desc: 'Your cocoa friend' },
  { id: 'friend2', name: 'Picture of Sol', cost: 35, wall: true, x: 570, y: 190, desc: 'Your sunny friend' },
  { id: 'bed', name: 'Shell Bed', cost: 70, x: 480, y: 455, desc: 'For axolotl naps' },
  { id: 'table', name: 'Flower Table', cost: 50, x: 620, y: 455, desc: 'With a marigold' },
  { id: 'lamp', name: 'Mushroom Lamp', cost: 50, x: 720, y: 455, desc: 'It really glows' },
  { id: 'papel', name: 'Papel Picado', cost: 30, wall: true, x: 450, y: 85, desc: 'Party banners' },
  { id: 'chair', name: 'Woven Chair', cost: 45, x: 400, y: 455, desc: 'Painted wood, friends can sit on it' },
  { id: 'coral', name: 'Coral Armchair', cost: 60, x: 560, y: 455, desc: 'Comfy! Friends can sit on it' },
  ...FRIENDS.map((f, i) => ({ id: 'visit' + i, name: `${f.name} Visits`, cost: 50, visit: true, i, desc: [`Luna hangs out, and grabs pesos for you outside`, `Coco hangs out, and bonks bad guys outside`, `Sol hangs out, lights up the dark and heals you faster`][i] })),
];
const item = id => SHOP.find(s => s.id === id);

// ---------- sound ----------
let ac = null, nextNote = 0, noteI = 0;
function wake() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (A) ac = new A(); } if (ac && ac.state === 'suspended') ac.resume(); }
function tone(f, d = .12, type = 'sine', v = .12, to = f, at = 0) {
  if (!ac || save.muted) return; const s = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(to, s + d); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d);
}
const sfx = {
  peso() { tone(988, .07, 'square', .04); tone(1319, .16, 'square', .04, 1319, .07); }, eat() { tone(320, .09, 'triangle', .18, 160); tone(420, .08, 'triangle', .15, 200, .08); },
  jump() { tone(280, .16, 'sine', .14, 560); }, splash() { tone(520, .2, 'sine', .07, 110); }, hurt() { tone(330, .35, 'sawtooth', .08, 90); },
  level() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, 'triangle', .14, f, i * .1)); }, warn() { tone(740, .12, 'square', .04); tone(740, .12, 'square', .04, 740, .17); },
  buy() { [659, 880, 1175].forEach((f, i) => tone(f, .15, 'triangle', .13, f, i * .07)); }, no() { tone(180, .18, 'square', .05, 140); }, tool() { tone(400, .3, 'sine', .13, 900); },
};
const TUNE = [523, 0, 659, 784, 0, 659, 880, 784, 587, 0, 698, 880, 0, 784, 659, 0], BASS = [131, 131, 175, 196];
function music() {
  if (!ac || save.muted || ac.state !== 'running') return; const slow = scene === 'cave' ? .3 : .21;
  if (nextNote < ac.currentTime) nextNote = ac.currentTime + .05;
  while (nextNote < ac.currentTime + .15) { const at = nextNote - ac.currentTime, f = TUNE[noteI % 16]; if (f) tone(f, .28, 'sine', .035, f, at); if (noteI % 4 === 0) tone(BASS[(noteI >> 2) % 4], .4, 'triangle', .06, BASS[(noteI >> 2) % 4], at); noteI++; nextNote += slow; }
}

// ---------- input ----------
const keys = {}, hit = {};
const MAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'jump', Enter: 'ok', KeyE: 'ok', Escape: 'esc', Digit1: 't1', Digit2: 't2', KeyM: 'mute', KeyH: 'home' };
addEventListener('keydown', e => { const k = MAP[e.code]; if (!k || e.metaKey || e.ctrlKey) return; e.preventDefault(); wake(); if (!e.repeat) hit[k] = true; keys[k] = true; });
addEventListener('keyup', e => { const k = MAP[e.code]; if (k) keys[k] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (scene === 'level') paused = true; });
const mouse = { x: 0, y: 0, down: false, click: false };
const mpos = e => { const r = cv.getBoundingClientRect(); mouse.x = (e.clientX - r.left) / view; mouse.y = (e.clientY - r.top) / view; };
cv.addEventListener('pointerdown', e => { mpos(e); wake(); mouse.down = mouse.click = true; mouse.cx = mouse.x; mouse.cy = mouse.y; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', mpos); cv.addEventListener('pointerup', e => { mpos(e); mouse.down = false; });
const inBox = (x, y, w, h) => mouse.x > x && mouse.x < x + w && mouse.y > y && mouse.y < y + h;

// ---------- growing kelp: only for looks, gets taller the longer you play ----------
const clamp01 = v => Math.max(0, Math.min(1, v));
const grown = (seed, start) => { const k = clamp01((save.grow - rnd(seed) * 120) / 300); return start + (1 - start) * k * (2 - k); };
const CAVE_KELP = [[350, 150], [378, 95], [430, 180], [552, 120], [580, 205], [668, 90], [765, 170], [455, 60]];
const DOWN_KELP = [[250, 120], [330, 190], [450, 90], [520, 160], [700, 210], [742, 110], [820, 150]];

// ---------- friends visiting the cave ----------
let guests = [];
const HELLOS = ['Hi Tiko!', 'I love your cave!', 'Look how tall the kelp is!', 'Want to play?', 'Got any snails?', 'Wheee!'];
const inRoom = o => (o.room || 0) === room;
const newGuest = (i, x, y) => ({ i, x, y, room: 0, vx: 0, vy: 0, face: -1, rot: 0, tx: 300 + i * 160, ty: 250 + i * 50, timer: 3, say: '', sayT: 0, love: 0, nap: false, leaving: false });
function stepGuests(dt) {
  guests = guests.filter(g => {
    g.timer -= dt; g.sayT -= dt; g.love -= dt; const d = Math.hypot(g.tx - g.x, g.ty - g.y);
    if (g.leaving) { if (g.room) return false; g.tx = 875; g.ty = 385; g.nap = false; if (d < 25) return false; }
    else if (g.timer <= 0) { const r = Math.random(), here = d => d && (d.room || 0) === g.room;
      if (g.room !== room && Math.random() < .7) { g.room = room; g.x = room ? 90 : 262; g.y = room ? 230 : 440; } // follow Tiko up or down the stairs
      const bed = here(save.decor.bed) && save.decor.bed, seat = ['chair', 'coral'].map(k => save.decor[k]).find(d => here(d) && !guests.some(o => o !== g && o.room === g.room && Math.abs(o.tx - d.x) < 20)); g.nap = false; g.timer = 3 + Math.random() * 4;
      if (seat && r > .72) { g.tx = seat.x; g.ty = seat.y - (seat === save.decor.chair ? 58 : 46); g.timer = 8; }
      else if (bed && r < .18 && !guests.some(o => o.nap)) { g.nap = true; g.tx = bed.x; g.ty = bed.y - 34; g.timer = 9; }
      else if (r < .55) { g.tx = p.x + (Math.random() < .5 ? -80 : 80); g.ty = p.y + Math.random() * 60 - 30; } else { g.tx = 100 + Math.random() * 760; g.ty = 140 + Math.random() * 280; }
      g.tx = Math.max(70, Math.min(890, g.tx)); g.ty = Math.max(130, Math.min(435, g.ty)); if (!g.nap && Math.random() < .5) { g.say = HELLOS[Math.floor(Math.random() * HELLOS.length)]; g.sayT = 2.6; } }
    const sp = Math.min(g.leaving ? 260 : 130, d * 1.6), k = Math.min(1, 3 * dt); g.vx += ((g.tx - g.x) / (d || 1) * sp - g.vx) * k; g.vy += ((g.ty - g.y) / (d || 1) * sp - g.vy) * k; g.x += g.vx * dt; g.y += g.vy * dt;
    if (Math.abs(g.vx) > 12) g.face = Math.sign(g.vx); g.rot += (Math.max(-.5, Math.min(.5, g.vy / 200)) - g.rot) * k;
    if (g.love <= 0 && !g.nap && g.room === room && Math.hypot(g.x - p.x, g.y - p.y) < 75) { g.love = 7; pop((g.x + p.x) / 2, Math.min(g.y, p.y) - 34, '♥', '#ff8fb0'); }
    return true; });
}
function drawGuest(g) { const asleep = g.nap && Math.hypot(g.tx - g.x, g.ty - g.y) < 14; drawAxolotl(c, g.x, g.y + Math.sin(t * 1.6 + g.i * 2) * (asleep ? 1 : 4), { face: g.face, t: t + g.i, rot: asleep ? 0 : g.rot, swim: true, moving: Math.hypot(g.vx, g.vy) > 35 ? 1 : 0, pal: FRIENDS[g.i], sleep: asleep });
  if (asleep) txt(c, 'z z z', g.x + 34, g.y - 34 - (t * 8 % 10), 14, '#dff5ee'); else if (g.sayT > 0) { const w = g.say.length * 7.6 + 24, x = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, g.x)); rr(c, x - w / 2, g.y - 74, w, 28, 13, '#fffaf0ee'); poly(c, [[g.x - 6, g.y - 47], [g.x + 6, g.y - 47], [g.x + 3, g.y - 38]], '#fffaf0ee'); txt(c, g.say, x, g.y - 60, 13, '#4a2c0c'); } }

// ---------- snails that wander into the cave ----------
let visitors = [], snailIn = 4;
function stepVisitors(dt) {
  if ((snailIn -= dt) < 0) { snailIn = 7 + Math.random() * 7; if (visitors.filter(inRoom).length < 4) visitors.push({ x: room ? 215 : 815, y: 458, dir: room ? 1 : -1, room, turn: 8, big: .9 + Math.random() * .4 }); }
  visitors = visitors.filter(s => { s.x += s.dir * 16 * dt; s.turn -= dt; if (s.turn < 0 || s.x < 225 || s.x > 890) { s.dir = s.x < 235 ? 1 : s.x > 880 ? -1 : -s.dir; s.turn = 5 + Math.random() * 8; }
    if (!inRoom(s) || Math.hypot(s.x - p.x, s.y - 12 - p.y) > 36) return true; eat(); return false; });
}

// ---------- friends helping outside ----------
let helpers = [], trail = [];
const hasHelper = i => helpers.some(h => h.i === i);
function stepHelpers(dt) {
  const q = trail[0]; if (!q || Math.hypot(q[0] - p.x, q[1] - p.y) > 260) { trail = [[p.x, p.y]]; helpers.forEach(h => { h.x = p.x; h.y = p.y; h.job = null; }); } else if (Math.hypot(q[0] - p.x, q[1] - p.y) > 4) { trail.unshift([p.x, p.y]); trail.length = Math.min(trail.length, 80); }
  helpers.forEach((h, n) => { h.cd -= dt; const ox = h.x, oy = h.y, near = o => Math.hypot(o.x - p.x, o.y - p.y);
    if (!h.job && h.cd <= 0) {
      if (h.i === 0) { const o = L.pesos.filter(o => near(o) < 210).sort((a, b) => near(a) - near(b))[0]; if (o) h.job = o; }
      if (h.i === 1) { const e = [...L.herons.filter(e => ['aim', 'dive', 'stuck'].includes(e.state)), ...L.anglers.filter(e => e.state !== 'ko')].find(e => near(e) < 300); if (e) { h.job = e; pop(h.x, h.y - 30, 'I got this!', '#ffe08a'); } } }
    if (h.job) { const o = h.job, d = Math.hypot(o.x - h.x, o.y - h.y), s = Math.min(d, 460 * dt); if (d > 1) { h.x += (o.x - h.x) / d * s; h.y += (o.y - h.y) / d * s; }
      if (h.i === 0) { if (!L.pesos.includes(o)) h.job = null; else if (d < 24) { L.pesos.splice(L.pesos.indexOf(o), 1); getPeso(o); h.job = null; h.cd = .5; } }
      else if (o.state === 'ko' || near(o) > 600) h.job = null; else if (d < 45) { bonk(o); h.job = null; h.cd = 12; } }
    else { const to = trail[Math.min(trail.length - 1, 11 * (n + 1))], k = Math.min(1, 9 * dt); h.x += (to[0] - h.x) * k; h.y += (to[1] - h.y) * k; }
    const vx = (h.x - ox) / dt, vy = (h.y - oy) / dt; h.moving = Math.hypot(vx, vy) > 25 ? 1 : 0; if (Math.abs(vx) > 20) h.face = Math.sign(vx); h.wet = h.y > WATER_Y; h.rot += ((h.wet ? Math.max(-.6, Math.min(.6, vy / 300)) : 0) - h.rot) * Math.min(1, 8 * dt); });
}
function getPeso(o) { save.pesos++; run.pesos++; sfx.peso(); burst(o.x, o.y, '#ffd34d', 5, 80); store(); }
function bonk(e) { e.state = 'ko'; e.timer = 1.6; save.pesos += 5; run.pesos += 5; run.bonks = (run.bonks || 0) + 1; sfx.level(); burst(e.x, e.y - 20, '#ffe08a', 18, 220); pop(e.x, Math.max(cam.y + 90, e.y - 50), 'BONK! +5 pesos', '#ffd34d'); store(); }
function stomp(e) { bonk(e); p.vy = p.wet ? -260 : -480; p.leaping = true; p.inv = Math.max(p.inv, .7); }
// did Tiko come down on top of the heron?
function onHeron(h) { if (p.vy < 40) return false; const flat = h.state === 'fly' || h.state === 'aim', bx = flat ? h.x - h.dir * 92 : h.x; return flat ? Math.abs(p.x - bx) < 62 && Math.abs(p.y + PH - (h.y - 8)) < 18 : Math.abs(p.x - bx) < 42 && p.y + PH > h.y - 145 && p.y + PH < h.y - 45; }

// ---------- state ----------
let room = 0; // 0 is upstairs, 1 is downstairs
function changeRoom(r) { room = r; p.x = r ? 235 : 262; p.y = r ? 300 : 400; p.vx = p.vy = 0; drag = null; msg = null; sfx.splash(); }
let scene = 'title', t = 0, L = null, p = null, cam = { x: 0, y: 0 }, parts = [], pops = [], paused = false, run = null, shopOpen = false, sel = 0, drag = null, msg = null;
const newP = (x, y) => ({ x, y, vx: 0, vy: 0, face: 1, rot: 0, ground: false, wet: false, hearts: 3, regrow: 0, tail: 1, inv: 0, chomp: 0, coyote: 0, hat: 0, hatCd: 0, bub: 0, bubCd: 0 });
function goCave() { scene = 'cave'; room = 0; visitors = []; snailIn = 3; p = newP(480, 380); cam.x = cam.y = 0; parts = []; pops = []; shopOpen = false; drag = null; guests = FRIENDS.map((f, i) => i).filter(i => save.guests[i]).map(i => newGuest(i, 300 + i * 160, 220 + i * 60)); }
function goLevel() {
  scene = 'level'; L = makeLevel(); p = newP(120, 340); parts = []; pops = []; paused = false; run = { time: 0, pesos: 0, food: 0, cp: 0, bonks: 0 };
  trail = []; helpers = FRIENDS.map((f, i) => i).filter(i => save.guests[i]).map(i => ({ i, x: 100, y: 340, face: 1, rot: 0, cd: 1, job: null }));
  L.fish.forEach(f => { f.hx = f.x; f.hy = f.y; f.dir = 1; }); L.snails.forEach((s, i) => { s.hx = s.x; s.dir = i % 2 ? 1 : -1; });
  L.herons.forEach(h => { h.y = 200; h.dir = 1; h.state = 'fly'; h.timer = 1; }); L.anglers.forEach(a => { a.dir = -1; a.state = 'lurk'; a.timer = 0; });
  cam.x = 0; cam.y = 60;
}
function burst(x, y, col, n = 8, v = 120) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = v * (.4 + Math.random() * .6); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .6, col, r: 2 + Math.random() * 3 }); } }
const pop = (x, y, s, col = '#fff') => pops.push({ x, y, s, col, life: 1.1 });
const PW = 20, PH = 15; // half size of Tiko's hit box
const overlaps = s => p.x + PW > s.x && p.x - PW < s.x + s.w && p.y + PH > s.y && p.y - PH < s.y + s.h;

function movePlayer(dt) {
  const ix = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), up = keys.up || keys.jump, iy = (keys.down ? 1 : 0) - (up ? 1 : 0), sp = speedMult();
  const ease = (a, b, r) => a + (b - a) * Math.min(1, r * dt), wasWet = p.wet;
  if (ix) p.face = ix;
  if (p.wet) { const n = ix && iy ? .75 : 1; p.vx = ease(p.vx, ix * 235 * sp * n, 7); p.vy = ease(p.vy, iy ? iy * 215 * sp * n : 14, 6); }
  else {
    p.vx = ease(p.vx, ix * 250 * sp, p.ground ? 12 : 6); p.vy = Math.min(p.vy + 1400 * dt, 700); p.coyote = p.ground ? .1 : p.coyote - dt;
    if ((hit.jump || hit.up) && p.coyote > 0) { p.vy = -620; p.coyote = 0; sfx.jump(); } else if (!up && p.vy < -260 && p.leaping !== true) p.vy = -260;
  }
  p.x += p.vx * dt;
  for (const s of L.solids) if (overlaps(s)) { p.x = p.vx > 0 ? s.x - PW : s.x + s.w + PW; p.vx = 0; }
  const oldB = p.y + PH; p.y += p.vy * dt; p.ground = false;
  for (const s of L.solids) if (overlaps(s)) { if (p.vy >= 0) { p.y = s.y - PH; if (!p.wet) p.ground = true; } else p.y = s.y + s.h + PH; p.vy = 0; }
  if (p.vy >= 0 && !keys.down) for (const q of L.platforms) if (oldB <= q.y + 1 && p.y + PH >= q.y && p.x + PW * .7 > q.x && p.x - PW * .7 < q.x + q.w) { p.y = q.y - PH; p.vy = 0; p.ground = true; }
  p.x = Math.max(20, Math.min(L.end - 20, p.x));
  p.wet = p.y > WATER_Y; if (p.ground) p.leaping = false;
  if (p.wet !== wasWet) {
    if (Math.abs(p.vy) > 60) { sfx.splash(); burst(p.x, WATER_Y, '#c9f3ff', 10, 150); }
    if (p.wet) { p.vy *= .4; p.leaping = false; } else if (up) { p.vy = -540; p.leaping = true; }
  }
  p.rot = ease(p.rot, p.wet ? Math.max(-.7, Math.min(.7, p.vy / 300)) : 0, 9);
}
function hurt(from) {
  if (p.inv > 0) return;
  if (p.bub > 0) { p.bub = 0; p.inv = 1.2; sfx.tool(); burst(p.x, p.y, '#bff4ff', 16, 200); pop(p.x, p.y - 30, 'Blocked!', '#bff4ff'); return; }
  p.hearts--; p.tail = 0; p.regrow = 8; p.inv = 1.8; p.vx = (p.x < from ? -1 : 1) * 260; p.vy = -150; sfx.hurt(); burst(p.x, p.y, '#ff9ec4', 12);
  if (p.hearts <= 0) { const c = L.checkpoints[run.cp], keep = { hatCd: p.hatCd, bubCd: p.bubCd }; p = Object.assign(newP(c.x, c.y), keep); p.wet = p.y > WATER_Y; p.inv = 2.5; pop(p.x, p.y - 40, 'Try again, Tiko!', '#ffe08a'); L.anglers.forEach(a => { if (a.state === 'ko') return; a.x = a.hx; a.y = a.hy; a.state = 'lurk'; }); }
  else pop(p.x, p.y - 30, 'Ouch! Tail will grow back', '#ffd3e3');
}
function eat() {
  if (scene === 'level') run.food++; save.food++; p.chomp = .2; sfx.eat(); pop(p.x, p.y - 25, 'Yum!', '#ffe08a');
  if (save.food >= need()) { save.food -= need(); save.level++; sfx.level(); burst(p.x, p.y, '#ffd34d', 24, 230); pop(p.x, p.y - 55, `Level ${save.level}! Faster!`, '#ffd34d'); } store();
}
function diveDepth(x) { let y = WATER_Y + 175; for (const s of [...L.solids, ...L.platforms]) if (x > s.x - 12 && x < s.x + s.w + 12 && s.y > 130) y = Math.min(y, s.y); return y; }
function stepLevel(dt) {
  if (hit.esc) paused = !paused;
  if (paused) { if (hit.home) goCave(); else if (hit.ok || mouse.click) paused = false; return; }
  run.time += dt; movePlayer(dt); stepHelpers(dt);
  for (const k of ['inv', 'chomp', 'hat', 'hatCd', 'bub', 'bubCd']) p[k] = Math.max(0, p[k] - dt);
  if (p.hearts < 3 || p.tail < 1) { p.regrow -= dt * (hasHelper(2) ? 2 : 1); p.tail = Math.max(p.tail, Math.min(1, 1 - p.regrow / 8)); if (p.regrow <= 0) { p.tail = 1; if (p.hearts < 3) { p.hearts++; pop(p.x, p.y - 30, 'Grew back!', '#ff9ec4'); if (p.hearts < 3) p.regrow = 8; } } }
  const use = (key, id, a, cd, len) => { if (!hit[key]) return; if (!save.owned[id]) { sfx.no(); pop(p.x, p.y - 30, 'Buy it at home!'); } else if (p[cd] > 0) sfx.no(); else { p[a] = len; p[cd] = 20; sfx.tool(); } };
  use('t1', 'sombrero', 'hat', 'hatCd', 8); use('t2', 'bubble', 'bub', 'bubCd', 12);
  const near = (o, r) => Math.hypot(o.x - p.x, o.y - p.y) < r;
  L.pesos = L.pesos.filter(o => { if (!near(o, 30)) return true; getPeso(o); return false; });
  L.fish = L.fish.filter(f => {
    f.hx += 0; const scared = near(f, 95), ox = f.x;
    if (scared) { f.x += Math.sign(f.x - p.x) * 70 * dt; f.y += Math.sign(f.y - p.y) * 25 * dt; }
    else { f.x += (f.hx + Math.sin(t * .7 + f.i * .4) * 45 - f.x) * dt * 1.5; f.y += (f.hy + Math.sin(t * 1.3 + f.i) * 8 - f.y) * dt * 1.5; }
    f.y = Math.max(WATER_Y + 20, f.y); for (const s of L.solids) if (f.x > s.x - 12 && f.x < s.x + s.w + 12 && f.y > s.y - 8 && f.y < s.y + s.h + 8) f.x = ox;
    if (Math.abs(f.x - ox) > .05) f.dir = Math.sign(f.x - ox); if (!near(f, 30)) return true; eat(); return false; });
  L.snails = L.snails.filter(s => { s.x += s.dir * 9 * dt; if (Math.abs(s.x - s.hx) > 24) s.dir = -Math.sign(s.x - s.hx); if (!near({ x: s.x, y: s.y - 10 }, 33)) return true; eat(); return false; });
  L.herons = L.herons.filter(h => h.state !== 'ko' || h.timer > 0); L.anglers = L.anglers.filter(a => a.state !== 'ko' || a.timer > 0);
  for (const h of L.herons) {
    h.timer -= dt; if (h.state === 'ko') { h.y -= 330 * dt; h.x -= h.dir * 160 * dt; continue; } if (onHeron(h)) { stomp(h); continue; }
    const sees = p.hat <= 0 && p.inv <= 0 && Math.abs(p.x - h.home) < h.range + 40 && p.y < WATER_Y + 200;
    if (h.state === 'fly') { h.x += h.dir * 95 * dt; h.y += (200 + Math.sin(t * 2) * 8 - h.y) * dt * 3; if (Math.abs(h.x - h.home) > h.range) h.dir = -Math.sign(h.x - h.home); if (h.timer <= 0 && sees && Math.abs(p.x - h.x) < 170) { h.state = 'aim'; h.timer = 1; sfx.warn(); if (!run.warned) { run.warned = true; pop(p.x, p.y - 45, 'Heron! Dive deep or dodge!', '#ff9a8a'); } } }
    else if (h.state === 'aim') { if (!sees) { h.state = 'fly'; h.timer = 1; } else { if (h.timer > .35) { const d = p.x - h.x; h.x += Math.sign(d) * Math.min(Math.abs(d), 260 * dt); if (Math.abs(d) > 20) h.dir = Math.sign(d); } if (h.timer <= 0) { h.state = 'dive'; h.to = diveDepth(h.x); } } }
    else if (h.state === 'dive') { const was = h.y; h.y = Math.min(h.to, h.y + 720 * dt); if (was < WATER_Y && h.y >= WATER_Y) { sfx.splash(); burst(h.x, WATER_Y, '#c9f3ff', 14, 200); } if (h.y >= h.to) { h.state = 'stuck'; h.timer = 1.5; if (!run.told) { run.told = true; pop(h.x, h.y - 150, 'Its beak is stuck! Jump on it!', '#ffe08a'); } } }
    else if (h.state === 'stuck') { if (h.timer <= 0) h.state = 'rise'; }
    else { h.y -= 260 * dt; if (h.y <= 200) { h.state = 'fly'; h.timer = 1.8; } }
    if ((h.state === 'dive' || (h.state === 'stuck' && h.timer > 1.3)) && Math.abs(p.x - h.x) < 27 && p.y > h.y - 75 && p.y - PH < h.y) hurt(h.x);
  }
  for (const a of L.anglers) {
    a.timer -= dt; if (a.state === 'ko') { a.x -= a.dir * 260 * dt; continue; } const d = Math.hypot(p.x - a.x, p.y - a.y);
    if (d < 58 && p.vy > 60 && p.y < a.y - 18) { stomp(a); continue; }
    if (a.state === 'lurk') { a.x += (a.hx - a.x) * dt; a.y += (a.hy + Math.sin(t * 1.4 + a.hx) * 14 - a.y) * dt * 1.5; if (d < 300) a.dir = p.x < a.x ? -1 : 1; if (d < 200 && a.timer <= 0 && p.inv <= 0) { a.state = 'wind'; a.timer = .65; sfx.warn(); } }
    else if (a.state === 'wind') { a.x -= a.dir * 25 * dt; if (a.timer <= 0) { const k = 330 / (d || 1); a.vx = (p.x - a.x) * k; a.vy = (p.y - a.y) * k; a.dir = Math.sign(a.vx) || 1; a.state = 'lunge'; a.timer = .6; } }
    else { a.x += a.vx * dt; a.y = Math.max(540, Math.min(725, a.y + a.vy * dt)); if (a.timer <= 0) { a.state = 'lurk'; a.timer = 1.8; } }
    if (d < 46) hurt(a.x);
  }
  L.checkpoints.forEach((c, i) => { if (i > run.cp && p.x > c.x) { run.cp = i; pop(c.x, p.y - 45, 'Checkpoint!', '#ffd34d'); sfx.buy(); } });
  if (p.x > L.goal && p.ground) { scene = 'win'; run.left = L.pesos.length; if (!save.best || run.time < save.best) { save.best = run.time; run.isBest = true; } store(); sfx.level(); }
  cam.x += (Math.max(0, Math.min(L.end - W, p.x - W * .42 + p.face * 40)) - cam.x) * Math.min(1, 5 * dt); cam.y += (Math.max(0, Math.min(WORLD_H - H, p.y - H * .52)) - cam.y) * Math.min(1, 5 * dt);
}
function buy(i) { const s = SHOP[i];
  if (s.visit && save.owned[s.id]) { const on = save.guests[s.i] = !save.guests[s.i], g = guests.find(q => q.i === s.i); if (g) g.leaving = !on; else if (on) guests.push(newGuest(s.i, 875, 385)); msg = { s: on ? `${FRIENDS[s.i].name} is coming over!` : `Bye bye, ${FRIENDS[s.i].name}!`, life: 3 }; sfx.buy(); store(); return; }
  if (save.owned[s.id]) return; if (save.pesos < s.cost) { sfx.no(); msg = { s: `You need ${s.cost - save.pesos} more pesos!`, life: 2 }; return; } save.pesos -= s.cost; save.owned[s.id] = true; if (s.visit) { save.guests[s.i] = true; guests.push(newGuest(s.i, 875, 385)); } else if (!s.tool) save.decor[s.id] = { x: s.x, y: s.y }; msg = { s: s.visit ? `${FRIENDS[s.i].name} is coming over!` : s.tool ? `${s.name} unlocked!` : `${s.name} is in your cave! Drag it anywhere.`, life: 3 }; sfx.buy(); store(); }
const card = i => [70 + (i % 5) * 166, 78 + Math.floor(i / 5) * 134, 156, 126];
function stepCave(dt) {
  if (msg && (msg.life -= dt) < 0) msg = null; stepGuests(dt); if (!shopOpen) stepVisitors(dt);
  if (shopOpen) {
    const n = SHOP.length; if (hit.left) sel = (sel + n - 1) % n; if (hit.right) sel = (sel + 1) % n; if (hit.up && sel > 4) sel -= 5; if (hit.down) sel = Math.min(n - 1, sel + 5);
    if (hit.ok || hit.jump) buy(sel);
    if (mouse.click) { let on = false; SHOP.forEach((s, i) => { if (inBox(...card(i))) { sel = i; buy(i); on = true; } }); if (!on) shopOpen = false; }
    if (hit.esc) shopOpen = false; return;
  }
  const ix = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), iy = (keys.down ? 1 : 0) - (keys.up || keys.jump ? 1 : 0), k = Math.min(1, 7 * dt), sp = 230 * speedMult();
  if (ix) p.face = ix; p.vx += (ix * sp - p.vx) * k; p.vy += ((iy ? iy * sp * .85 : 16) - p.vy) * k; p.x = Math.max(60, Math.min(900, p.x + p.vx * dt)); p.y = Math.max(110, Math.min(440, p.y + p.vy * dt)); p.rot += (Math.max(-.6, Math.min(.6, p.vy / 300)) * (p.y < 438 ? 1 : 0) - p.rot) * k;
  if (mouse.click) {
    for (const id of Object.keys(save.decor).reverse()) { if (!inRoom(save.decor[id])) continue; const d = save.decor[id], s = item(id), hw = id === 'papel' ? 120 : 50; if (inBox(d.x - hw, d.y - (s.wall ? 40 : 95), hw * 2, s.wall ? 80 : 95)) { drag = { id, dx: d.x - mouse.x, dy: d.y - mouse.y }; break; } }
    if (!drag && room) { if (inBox(20, 200, 190, 265)) return changeRoom(0); }
    else if (!drag) { if (inBox(205, 460, 115, 75)) return changeRoom(1); if (inBox(70, 350, 135, 110)) { shopOpen = true; return; } if (inBox(800, 270, 150, 190)) return goLevel(); }
  }
  if (drag) { const d = save.decor[drag.id]; d.x = Math.max(60, Math.min(900, mouse.x + drag.dx)); if (item(drag.id).wall) d.y = Math.max(80, Math.min(390, mouse.y + drag.dy)); if (!mouse.down) { if (room ? inBox(20, 200, 190, 265) : inBox(205, 440, 115, 100)) { d.room = room ? 0 : 1; d.x = item(drag.id).x; d.y = item(drag.id).y; msg = { s: `${item(drag.id).name} went ${room ? 'up' : 'down'}stairs!`, life: 3 }; sfx.buy(); } drag = null; store(); } }
  if (hit.ok) { if (room) { if (p.x < 250) changeRoom(0); } else if (p.x < 205) shopOpen = true; else if (p.x < 325) changeRoom(1); else if (p.x > 770) goLevel(); }
}
function step(dt) {
  // handle a click where it started, even if the mouse has already moved on or let go
  const now = mouse.click ? [mouse.x, mouse.y, mouse.down] : null; if (now) { mouse.x = mouse.cx; mouse.y = mouse.cy; mouse.down = true; }
  t += dt; if (scene === 'cave' || (scene === 'level' && !paused)) { const was = Math.floor(save.grow / 5); save.grow += dt; if (Math.floor(save.grow / 5) !== was) store(); }
  if (hit.mute) { save.muted = !save.muted; store(); }
  if (scene === 'title') { if (hit.ok || hit.jump || mouse.click) { goCave(); sfx.level(); } }
  else if (scene === 'cave') stepCave(dt); else if (scene === 'level') stepLevel(dt); else if (hit.ok || mouse.click) goCave();
  parts = parts.filter(q => { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 200 * dt; return q.life > 0; }); pops = pops.filter(q => { q.y -= 32 * dt; return (q.life -= dt) > 0; });
  for (const k in hit) delete hit[k]; mouse.click = false; if (now) [mouse.x, mouse.y, mouse.down] = now;
}

// ---------- drawing ----------
const c = ctx, big = (s, x, y, size, col) => { c.lineJoin = 'round'; c.lineWidth = size * .2; c.strokeStyle = '#3a1c4d'; txt(c, s, x, y, size, col); c.strokeText(s, x, y); c.fillText(s, x, y); };
function drawFx() { for (const q of parts) { c.globalAlpha = Math.min(1, q.life * 2); ell(c, q.x, q.y, q.r, q.r, q.col); } for (const q of pops) { c.globalAlpha = Math.min(1, q.life * 2); big(q.s, q.x, q.y, 17, q.col); } c.globalAlpha = 1; }
const tiko = () => { if (p.inv > 0 && Math.floor(t * 12) % 2) c.globalAlpha = .45; drawAxolotl(c, p.x, p.y - 1, { face: p.face, t, rot: p.rot, tail: p.tail, moving: Math.hypot(p.vx, p.wet ? p.vy : 0) > 30 ? 1 : 0, swim: p.wet, hat: p.hat > 0, chomp: p.chomp }); c.globalAlpha = 1; if (p.bub > 0) { c.strokeStyle = '#dffaff'; c.lineWidth = 3; ell(c, p.x, p.y - 3, 42, 38, '#9fe8ff44'); c.stroke(); ell(c, p.x - 15, p.y - 22, 6, 4, '#ffffffbb', -.6); } };
function drawLevel() {
  drawSky(c, W, H, cam.x, cam.y); const on = (x, w = 0) => x + w > cam.x - 220 && x < cam.x + W + 220;
  c.save(); c.translate(-cam.x, -cam.y);
  drawWater(c, cam.x, W, WATER_Y, WORLD_H, t); for (const [x, a, b] of L.ruins) if (on(x)) drawRuin(c, x, a, b);
  for (const s of L.solids) if (on(s.x, s.w)) { if (!s.cliff && !s.grass && !s.stone) for (let x = s.x + 40; x < s.x + s.w - 20; x += 95) if (on(x)) drawKelp(c, x, s.y + 4, (60 + rnd(x) * 130) * grown(x, .12 + rnd(x + 1) * .35), t, ['#3d6b3a', '#5b7a3a', '#35695a'][x % 3]); }
  for (const s of L.solids) if (on(s.x, s.w)) { drawSolid(c, s); if (s.grass) for (let x = s.x + 35; x < s.x + s.w - 20; x += 85) drawMarigold(c, x, s.y + 3, .8 + (x % 3) * .15); }
  for (const [x, y] of L.crystals) for (const [d, h, r] of [[-9, 22, -.3], [0, 34, 0], [10, 20, .3]]) ball(c, x + d, y - h / 2, 5, h / 2, '#7fd6e0', r);
  for (const [x, y, s] of L.signs) if (on(x)) { c.fillStyle = '#5a412a'; c.fillRect(x - 4, y - 60, 8, 60); rr(c, x - 98, y - 112, 196, 56, 4, vg(c, y - 112, y - 56, '#94704a', '#5d432a')); rr(c, x - 93, y - 107, 186, 46, 3, '#e6d3a6'); s.forEach((q, i) => txt(c, q, x, y - 94 + i * 20, 14, '#5a3413')); }
  L.checkpoints.forEach((k, i) => { if (!i || !on(k.x)) return; const lit = run.cp >= i; rr(c, k.x - 3, k.y - 25, 6, 56, 3, '#7a4f30'); ell(c, k.x, k.y - 32, 12, 14, lit ? '#ffd34d' : '#7d8794'); if (lit) ell(c, k.x, k.y - 32, 24, 26, '#ffd34d33'); });
  for (const q of L.platforms) if (on(q.x, q.w)) drawPlatform(c, q, t);
  { const x = L.goal; c.fillStyle = '#7a4f30'; c.fillRect(x - 95, 215, 10, 145); c.fillRect(x + 85, 215, 10, 145); drawPapel(c, x - 90, 218, 180, 6, t); drawBurrow(c, x + 20, 360); big('HOME', x, 195, 30, '#ffd34d'); }
  for (const s of L.snails) if (on(s.x)) drawSnail(c, s.x, s.y, s.dir, t); for (const o of L.pesos) if (on(o.x)) drawPeso(c, o.x, o.y + Math.sin(t * 3 + o.x) * 2, t); for (const f of L.fish) if (on(f.x)) drawFish(c, f.x, f.y, f.dir, t, f.i);
  for (const a of L.anglers) if (on(a.x)) { c.globalAlpha = a.state === 'ko' ? clamp01(a.timer) : 1; drawAngler(c, a, t); c.globalAlpha = 1; }
  for (const h of L.herons) if (on(h.x)) { if (h.state === 'aim' || h.state === 'dive') { const y = Math.min(diveDepth(h.x), WATER_Y); ell(c, h.x, y + 3, 34 + Math.sin(t * 18) * 4, 9, '#10202e99'); if (h.state === 'aim') big('!', h.x, h.y - 45, 38, '#ff5a4d'); } drawHeron(c, h.state === 'stuck' ? { ...h, x: h.x + Math.sin(t * 40) * 2 } : h, t); }
  for (const h of helpers) drawAxolotl(c, h.x, h.y, { face: h.face, rot: h.rot, t: t + h.i, moving: h.moving, swim: h.wet, pal: FRIENDS[h.i], scale: .85 });
  tiko(); drawWaterFront(c, cam.x, W, WATER_Y, WORLD_H, t, L.solids);
  c.strokeStyle = '#f1fff4cc'; c.lineWidth = 2; c.beginPath(); let pen = false; for (let x = Math.floor(cam.x / 12) * 12; x < cam.x + W + 12; x += 12) { if (L.solids.some(s => x >= s.x && x <= s.x + s.w && s.y < WATER_Y)) { pen = false; continue; } const y = WATER_Y + Math.sin(x * .03 + t * 2) * 2.5; pen ? c.lineTo(x, y) : c.moveTo(x, y); pen = true; } c.stroke();
  c.restore();
  const depth = Math.max(0, Math.min(1, (p.x - L.cave.x0 + 80) / 250, (L.cave.x1 + 80 - p.x) / 250)); // cave darkness
  if (depth > 0) {
    dctx.globalCompositeOperation = 'source-over'; dctx.clearRect(0, 0, W, H); dctx.fillStyle = `rgba(6,8,26,${.93 * depth})`; dctx.fillRect(0, 0, W, H); dctx.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a = 1) => { x -= cam.x; y -= cam.y; const q = dctx.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(.5, `rgba(0,0,0,${a * .7})`); q.addColorStop(1, 'rgba(0,0,0,0)'); dctx.fillStyle = q; dctx.fillRect(x - r, y - r, r * 2, r * 2); };
    hole(p.x, p.y, 175); helpers.forEach(h => hole(h.x, h.y, h.i === 2 ? 290 : 80, h.i === 2 ? 1 : .7)); L.crystals.forEach(([x, y]) => hole(x, y - 15, 90, .8)); L.anglers.forEach(a => { const [x, y] = anglerLure(a); hole(x, y, a.state === 'lurk' ? 38 : 120); }); c.drawImage(dark, 0, 0, W, H);
  }
  c.save(); c.translate(-cam.x, -cam.y); drawFx(); c.restore(); hud();
}
function heart(x, y, col) { ell(c, x - 6, y - 3, 7.5, 7.5, col); ell(c, x + 6, y - 3, 7.5, 7.5, col); poly(c, [[x - 13, y], [x + 13, y], [x, y + 14]], col); }
function hud() {
  const lvl = scene === 'level'; rr(c, 14, 12, lvl ? 330 : 230, 46, 23, '#1d1433bb'); let x = 38; if (lvl) for (let i = 0; i < 3; i++, x += 33) heart(x, 34, i < p.hearts ? '#ff5f8f' : '#5d5373');
  drawPeso(c, x + 2, 35, 0, 1.1); txt(c, save.pesos, x + 20, 36, 20, '#ffe08a', 'left'); x += 72; txt(c, 'Lv ' + save.level, x, 27, 15, '#fff', 'left'); rr(c, x, 38, 96, 10, 5, '#4d4266'); rr(c, x, 38, Math.max(10, 96 * save.food / need()), 10, 5, '#7ee08a');
  if (lvl) { const slot = (sx, n, id, on, cd) => { rr(c, sx, 12, 58, 58, 12, on > 0 ? '#3f8f6bdd' : '#1d1433bb'); c.globalAlpha = save.owned[id] ? (cd > 0 && on <= 0 ? .35 : 1) : .18; toolIcon(id, sx + 30, 44, .8); c.globalAlpha = 1; txt(c, n, sx + 11, 23, 13); if (save.owned[id] && cd > 0) txt(c, Math.ceil(on > 0 ? on : cd), sx + 47, 60, 14, '#ffe08a'); }; slot(822, 1, 'sombrero', p.hat, p.hatCd); slot(888, 2, 'bubble', p.bub, p.bubCd); }
}
function toolIcon(id, x, y, s) { if (id === 'sombrero') drawSombrero(c, x, y + 6, s); else { c.strokeStyle = '#dffaff'; c.lineWidth = 2.5; ell(c, x, y, 21 * s, 21 * s, '#9fe8ff66'); c.stroke(); ell(c, x - 7 * s, y - 9 * s, 5 * s, 3 * s, '#fff', -.6); } }
function drawCave() {
  // way out
  if (room) drawDownstairs(c, t); else { drawCaveRoom(c, t); drawKelp(c, 830, 458, 70, t); } (room ? DOWN_KELP : CAVE_KELP).forEach(([x, h], i) => drawKelp(c, x, 458, h * grown(i, .07), t + i, ['#3d6b3a', '#5b7a3a', '#35695a'][i % 3]));
  if (room) big('UP', 62, 180, 21, '#ffd34d'); else { big('EXPLORE', 875, 268, 21, '#ffd34d'); drawStairsDown(c); big('DOWN', 262, 502, 17, '#ffd34d'); }
  for (const id in save.decor) if (item(id).wall && inRoom(save.decor[id])) DECOR[id](c, save.decor[id].x, save.decor[id].y, t);
  if (!room) { drawSnail(c, 145, 402, 1, t, 2.6); drawCounter(c); }
  for (const id in save.decor) if (!item(id).wall && inRoom(save.decor[id])) DECOR[id](c, save.decor[id].x, save.decor[id].y, t);
  visitors.filter(inRoom).forEach(s => drawSnail(c, s.x, s.y, s.dir, t, s.big)); guests.filter(inRoom).forEach(drawGuest); p.wet = true; tiko(); for (let i = 0; i < 12; i++) { const y = 450 - (t * 28 + i * 71) % 390; c.strokeStyle = '#ffffff55'; c.lineWidth = 1.5; c.beginPath(); c.arc((i * 83 + 30) % W, y, 3 + i % 4, 0, TAU); c.stroke(); }
  drawFx(); hud(); big(room ? 'Downstairs' : "Tiko's Cave", 480, 34, 26, '#ff9ec4');
  const hint = room ? (p.x < 250 ? 'Press E to go upstairs' : Object.values(save.decor).some(inRoom) ? 'Drag things onto the stairs to move them up' : 'Drag decorations onto the stairs to bring them down here') : p.x < 205 ? 'Press E to shop' : p.x < 325 ? 'Press E to go downstairs' : p.x > 770 ? 'Press E to explore the canals' : Object.keys(save.decor).length ? 'Drag your decorations with the mouse' : 'Swim left to the shop, or right to explore'; if (!shopOpen) big(msg ? msg.s : hint, 580, 510, 17, '#fff3d0');
  if (shopOpen) {
    c.fillStyle = '#120c22bb'; c.fillRect(0, 0, W, H); rr(c, 45, 14, 870, 512, 18, '#ecd9ac'); txt(c, "Señor Caracol's Shop", 70, 46, 27, '#7a2f4f', 'left'); drawPeso(c, 800, 46, 0, 1.4); txt(c, save.pesos, 824, 47, 25, '#7a2f4f', 'left');
    SHOP.forEach((s, i) => { const [x, y, w, h] = card(i), own = save.owned[s.id]; if (i === sel) rr(c, x - 4, y - 4, w + 8, h + 8, 16, '#e8487f'); rr(c, x, y, w, h, 13, own ? '#bfe3b4' : '#fff8e6'); c.save(); c.translate(x + w / 2, y + 42);
      if (s.tool) toolIcon(s.id, 0, 4, 1.4); else { const k = s.id === 'papel' ? .52 : .6; c.scale(k, k); DECOR[s.id](c, 0, s.wall ? 0 : 52, t); } c.restore(); txt(c, s.name, x + w / 2, y + 88, 15, '#4a2c0c'); if (own) txt(c, s.visit ? (save.guests[s.i] ? 'Visiting now!' : 'Invite again') : 'Yours!', x + w / 2, y + 109, 15, '#2c7a3f'); else { drawPeso(c, x + w / 2 - 14, y + 109, 0, .8); txt(c, s.cost, x + w / 2 + 2, y + 110, 17, save.pesos >= s.cost ? '#4a2c0c' : '#b9462f', 'left'); } });
    txt(c, msg ? msg.s : (SHOP[sel].visit && save.owned[SHOP[sel].id] ? (save.guests[SHOP[sel].i] ? 'Enter: say bye for now' : 'Enter: invite back (free)') + '   Esc: close' : SHOP[sel].desc + '   |   Enter: buy   Esc: close'), 480, 499, 17, '#7a2f4f');
  }
}
function render() {
  const s = cv.width / W; c.setTransform(s, 0, 0, s, 0, 0);
  if (scene === 'title') {
    drawSky(c, W, H, t * 25 % 900, 0); drawWater(c, 0, W, 330, H + 80, t); for (let i = 0; i < 9; i++) drawKelp(c, 40 + i * 112, 545, 70 + (i * 37) % 70, t);
    drawPapel(c, 60, 14, 840, 18, t); big('Axolotl Buddy', 480, 145, 84, '#ff9ec4'); drawAxolotl(c, 470, 385 + Math.sin(t * 2) * 9, { scale: 2.9, t, moving: 1, swim: true, hat: true }); for (let i = 0; i < 4; i++) drawFish(c, 650 + i * 46, 400 + Math.sin(t * 2 + i) * 14 + i % 2 * 30, 1, t, i); big('Press SPACE to play', 480, 500, 27, '#ffd34d');
  } else if (scene === 'cave') drawCave(); else {
    drawLevel(); if (paused || scene === 'win') { c.fillStyle = '#120c2299'; c.fillRect(0, 0, W, H); rr(c, 250, 110, 460, 320, 24, '#f7e3b8'); }
    if (paused) { txt(c, 'Paused', 480, 175, 42, '#7a2f4f'); txt(c, 'Enter: keep playing', 480, 255, 22, '#4a2c0c'); txt(c, 'H: go home', 480, 295, 22, '#4a2c0c'); txt(c, 'M: sound on / off', 480, 335, 22, '#4a2c0c'); }
    else if (scene === 'win') { txt(c, 'Tiko made it home!', 480, 155, 36, '#c22f68'); drawAxolotl(c, 475, 222, { scale: 1.8, t, moving: 1 }); txt(c, `Pesos found: ${run.pesos}`, 480, 285, 22, '#4a2c0c'); txt(c, `Snacks eaten: ${run.food}     Bonks: ${run.bonks}`, 480, 315, 22, '#4a2c0c'); txt(c, `Time: ${run.time.toFixed(1)}s${run.isBest ? '  New best!' : ''}`, 480, 345, 22, '#4a2c0c'); txt(c, 'Press Enter to go to your cave', 480, 397, 19, '#c22f68'); }
  }
}
let last = 0, acc = 0;
function frame(now) { acc += Math.min(.1, (now - last) / 1000 || 0); last = now; while (acc >= 1 / 60) { step(1 / 60); acc -= 1 / 60; } music(); render(); requestAnimationFrame(frame); }
requestAnimationFrame(frame);
window.__game = { step, render, keys, hit, goLevel, goCave, get p() { return p; }, get L() { return L; }, get run() { return run; }, get scene() { return scene; }, get guests() { return guests; }, get helpers() { return helpers; }, get visitors() { return visitors; }, get room() { return room; }, changeRoom, buy, SHOP, get save() { return save; }, cam, reset() { save = fresh(); store(); } };
