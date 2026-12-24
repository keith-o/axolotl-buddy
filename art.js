// All the drawing. Everything is painted with code, no image files.
const TAU = Math.PI * 2;
const rnd = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
function ell(c, x, y, rx, ry, col, rot = 0) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); }
function rr(c, x, y, w, h, r, col) { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
function poly(c, pts, col) { c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); }
function txt(c, s, x, y, size, col = '#fff', align = 'center', weight = 800) {
  c.font = `${weight} ${size}px ui-rounded, "SF Pro Rounded", "Trebuchet MS", sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y);
}
const shades = {}; // lighten (k > 0) or darken (k < 0) a #rrggbb color
function shade(hex, k) { const id = hex + k; if (shades[id]) return shades[id]; const n = parseInt(hex.slice(1, 7), 16), f = v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)); return shades[id] = `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; }
function vg(c, y0, y1, ...cols) { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q)); return g; }
function ball(c, x, y, rx, ry, col, rot = 0) { // shaded round shape lit from above
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(rx, ry); const g = c.createRadialGradient(-.2, -.5, .05, 0, 0, 1.05); g.addColorStop(0, shade(col, .4)); g.addColorStop(.5, col); g.addColorStop(1, shade(col, -.42)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore();
}
function glow(c, x, y, r, rgb, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
const sprites = {}; // paint something detailed once, then reuse it
function sprite(key, w, h, paint, res = 2) { if (!sprites[key]) { const s = document.createElement('canvas'); s.width = w * res; s.height = h * res; const q = s.getContext('2d'); q.scale(res, res); paint(q); sprites[key] = s; } return sprites[key]; }
function texture(c, key, base, spots, n = 420) { // seamless grainy tile
  const id = 'tex' + key; if (!sprites[id]) { const s = sprite(id + 'img', 256, 256, q => { q.fillStyle = base; q.fillRect(0, 0, 256, 256);
    for (let i = 0; i < n; i++) { const x = rnd(i) * 256, y = rnd(i + 900) * 256, r = 1 + rnd(i + 300) ** 4 * 22; q.globalAlpha = r > 7 ? .16 : .45; for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) ell(q, x + dx, y + dy, r, r * .55, spots[i % spots.length], rnd(i + 50) * 3); } }, 1); sprites[id] = c.createPattern(s, 'repeat'); } return sprites[id];
}
const PINK = { body: '#f7a3bd', belly: '#ffdbe4', gill: '#c8325f', fleck: '#f2b32c' };
const FRIENDS = [
  { name: 'Luna', body: '#ece6e2', belly: '#fffaf6', gill: '#d9566f', fleck: '#cfc3d8' },
  { name: 'Coco', body: '#6a5a4c', belly: '#9c8a78', gill: '#7d3a4e', fleck: '#c2a05c' },
  { name: 'Sol', body: '#e9bd55', belly: '#fbe6a8', gill: '#c9612f', fleck: '#fff3c4' },
];

function drawAxolotl(c, x, y, o = {}) {
  const { face = 1, t = 0, rot = 0, tail = 1, moving = 0, swim = false, pal = PINK, scale = 1, hat = false, chomp = 0, sleep = false } = o;
  c.save(); c.translate(x, y); c.scale(face * scale, scale); c.rotate(rot); c.lineCap = 'round'; c.lineJoin = 'round';
  const wag = Math.sin(t * (moving ? 12 : 3)) * (moving ? 7 : 3), L = 36 * tail, s = moving ? Math.sin(t * 13) * 6 : 0;
  const gills = (far) => { // feathery gills with fine filaments
    for (let i = 0; i < 3; i++) { const a = -2.85 + i * .48 + Math.sin(t * 2.4 + i * .7) * .09 - (moving ? .12 : 0) + (far ? .22 : 0), len = far ? 17 : 21, gx = 8 + i * 2.2, gy = -7 - i * 1.6;
      const pt = k => [gx + Math.cos(a - k * .25) * len * k, gy + Math.sin(a - k * .25) * len * k];
      c.strokeStyle = shade(pal.gill, far ? -.35 : .12); c.lineWidth = .9; c.beginPath();
      for (let k = .18; k <= 1.02; k += .085) { const [px, py] = pt(k), f = 6.5 * (1.15 - k * .55); for (const d of [-1, 1]) { const b = a + d * 1.05 + Math.sin(t * 4 + k * 8) * .12; c.moveTo(px, py); c.lineTo(px + Math.cos(b) * f, py + Math.sin(b) * f); } } c.stroke();
      c.strokeStyle = shade(pal.body, far ? -.35 : -.1); c.lineWidth = 2.6; c.beginPath(); c.moveTo(gx, gy); for (const k of [.5, 1]) c.lineTo(...pt(k)); c.stroke(); } };
  const leg = (lx, ly, k, far) => { const fx = lx + (swim ? -8 + s * k * .4 : s * k), fy = swim ? 13 + s * k * .3 : 14.5; c.strokeStyle = shade(pal.body, far ? -.32 : -.08); c.lineWidth = 4.6; c.beginPath(); c.moveTo(lx, ly); c.quadraticCurveTo(lx - 3, ly + 5, fx, fy); c.stroke(); c.lineWidth = 1.5; for (const d of [-.5, .1, .7]) { c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + (swim ? -5 : 5) * Math.cos(d), fy + (swim ? 4 : 1.2) * Math.sin(d) + .8); c.stroke(); } };
  leg(-9, 6, -1, true); leg(10, 6, 1, true); gills(true);
  c.fillStyle = shade(pal.gill, .45); c.globalAlpha *= .5; c.beginPath(); c.moveTo(0, -9); c.bezierCurveTo(-14, -17, -20 - L * .55, -17 + wag * .3, -21 - L * 1.12, wag); c.bezierCurveTo(-20 - L * .5, 15 + wag * .3, -20, 11, -14, 8); c.closePath(); c.fill(); c.globalAlpha /= .5;
  c.beginPath(); c.moveTo(31, -1); c.bezierCurveTo(31, -10, 22, -15, 12, -13); c.bezierCurveTo(6, -12, 2, -9, -2, -9); c.bezierCurveTo(-10, -10, -16, -8, -20, -5); c.quadraticCurveTo(-20 - L * .5, -3 + wag * .4, -20 - L, wag); c.quadraticCurveTo(-20 - L * .5, 4 + wag * .4, -18, 7); c.bezierCurveTo(-10, 11, 2, 11, 8, 8); c.bezierCurveTo(16, 11, 31, 9, 31, -1); c.closePath();
  c.fillStyle = vg(c, -14, 11, shade(pal.body, .3), pal.body, shade(pal.body, -.05), shade(pal.body, -.25)); c.fill(); c.save(); c.clip();
  ell(c, 0, 10, 22, 5, pal.belly + 'aa'); ell(c, 23, 8, 11, 4, pal.belly + '99');
  c.strokeStyle = shade(pal.body, -.35); c.globalAlpha *= .3; c.lineWidth = .9; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-15 + i * 3.6, -5); c.quadraticCurveTo(-17 + i * 3.6, 1, -14 + i * 3.6, 6); c.stroke(); } c.globalAlpha /= .3;
  for (let i = 0; i < 46; i++) { const fx = -40 + rnd(i + 7) * 68, fy = -13 + rnd(i + 77) * 17, r = .4 + rnd(i + 177) ** 2 * 1.5; ell(c, fx, fy, r * 1.25, r, i % 5 ? pal.fleck : shade(pal.fleck, .5), rnd(i) * 3); }
  ell(c, 15, -11, 10, 2.2, '#ffffff66', -.08); ell(c, -8, -7.5, 9, 1.3, '#ffffff55'); c.restore();
  leg(-13, 6, 1, false); leg(7, 7, -1, false); gills(false);
  if (sleep) { c.strokeStyle = '#4b2030'; c.lineWidth = 1.4; c.beginPath(); c.arc(22, -5, 3, .2, 2.9); c.stroke(); }
  else { ell(c, 22, -5.5, 3.5, 3.7, shade(pal.fleck, -.15)); ell(c, 22.2, -5.5, 2.8, 3, '#150c14'); ell(c, 23.1, -6.7, 1, 1, '#fff'); ell(c, 21.2, -4.3, .5, .5, '#ffffff99'); }
  ell(c, 17, .5, 3.6, 2, pal.gill + '33'); ell(c, 30, -3.5, .7, .6, shade(pal.body, -.5));
  if (chomp > 0) { ell(c, 27, 3, 4.8, 4.4, '#6e1c36'); ell(c, 26, 5, 3, 1.8, '#d9748c'); } else { c.strokeStyle = shade(pal.body, -.5); c.lineWidth = 1.2; c.beginPath(); c.moveTo(30.3, 1.2); c.quadraticCurveTo(25, 5, 17.5, 2.6); c.stroke(); }
  if (hat) drawSombrero(c, 14, -14, 1); c.restore();
}
function drawSombrero(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); ell(c, 0, 1, 27, 6.5, '#8a5a1c'); ball(c, 0, -1, 26, 5.2, '#dba84c');
  c.fillStyle = vg(c, -24, 0, '#f3d08a', '#d19a3c', '#8f611f'); c.beginPath(); c.moveTo(-11, -2); c.quadraticCurveTo(-7, -23, 0, -23); c.quadraticCurveTo(7, -23, 11, -2); c.quadraticCurveTo(0, 1, -11, -2); c.fill();
  c.strokeStyle = '#8f611f66'; c.lineWidth = .7; for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(0, -1, 25 - i * 3.3, 5 - i * .6, 0, .1, 3.04); c.stroke(); c.beginPath(); c.moveTo(-9 + i, -8 - i * 3); c.quadraticCurveTo(0, -6 - i * 3, 9 - i, -8 - i * 3); c.stroke(); }
  c.strokeStyle = '#a92740'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-10.5, -4.5); c.quadraticCurveTo(0, -1.5, 10.5, -4.5); c.stroke(); c.restore();
}
function drawPeso(c, x, y, t, s = 1) {
  const w = Math.abs(Math.cos(t * 2.4 + x * .01)) * .75 + .25; c.save(); c.translate(x, y); c.scale(w * s, s); ell(c, 0, .8, 11.4, 11.4, '#6d6f74'); ell(c, 0, 0, 11, 11, vg(c, -11, 11, '#fafbfc', '#b9bdc4', '#83878f')); ell(c, 0, 0, 7.8, 7.8, vg(c, -8, 8, '#ffe9a0', '#d9a531', '#9c6d14')); txt(c, '$', 0, 1, 12, '#6b480a'); ell(c, -4, -5, 4, 1.6, '#ffffff88', -.7); c.restore();
}
function drawFish(c, x, y, dir, t, i) {
  const col = ['#d9a860', '#86b9c4', '#d58a72'][i % 3]; c.save(); c.translate(x, y); c.scale(dir * 1.1, 1.1); const w = Math.sin(t * 12 + i) * 3;
  c.globalAlpha *= .75; c.fillStyle = shade(col, -.1); c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(-13, -2, -17, -6 + w); c.quadraticCurveTo(-14, w * .5, -17, 6 + w); c.quadraticCurveTo(-13, 2, -8, 0); c.fill(); poly(c, [[-3, -4], [-1, -8], [4, -4]], shade(col, -.2)); poly(c, [[-3, 4], [-4, 7], [2, 4]], shade(col, -.2)); c.globalAlpha /= .75;
  c.fillStyle = vg(c, -5, 5, shade(col, -.35), col, '#f3f6f4', '#c7d2d0'); c.beginPath(); c.moveTo(12, 0); c.bezierCurveTo(7, -6.5, -3, -6, -10, 0); c.bezierCurveTo(-3, 6, 7, 6, 12, 0); c.fill();
  c.strokeStyle = '#ffffffaa'; c.lineWidth = .8; c.beginPath(); c.moveTo(-8, 0); c.lineTo(5, .3); c.stroke(); c.strokeStyle = shade(col, -.45); c.lineWidth = .6; c.beginPath(); c.arc(4, 0, 4, -1, 1); c.stroke(); ell(c, 8, -1, 1.7, 1.7, '#f0e6b8'); ell(c, 8.2, -1, 1, 1, '#0d1116'); c.restore();
}
function drawSnail(c, x, y, dir, t, s = 1) {
  c.save(); c.translate(x, y); c.scale(dir * s, s); const k = Math.sin(t * 3);
  c.fillStyle = vg(c, -12, 0, '#c9b78e', '#8f7a55', '#5f4f36'); c.beginPath(); c.moveTo(-16 - k, 0); c.quadraticCurveTo(-8, -6, 4, -6); c.quadraticCurveTo(10, -14, 16, -11); c.quadraticCurveTo(20, -7, 15, -3); c.lineTo(17 + k, 0); c.fill();
  c.strokeStyle = '#a8946b'; c.lineWidth = 1.4; c.lineCap = 'round'; for (const d of [0, 4]) { c.beginPath(); c.moveTo(12 + d, -10); c.quadraticCurveTo(14 + d, -14, 14 + d + k * .5, -17); c.stroke(); ell(c, 14 + d + k * .5, -17, 1.4, 1.4, '#1c1510'); }
  ball(c, -1, -11, 10.5, 9.5, '#8d5a35'); c.strokeStyle = '#4c2c17'; c.lineWidth = 1.3; c.beginPath(); for (let a = 0; a < 13; a += .3) { const r = 9 - a * .68; c.lineTo(-1 + Math.cos(a) * r, -11 + Math.sin(a) * r * .92); } c.stroke();
  c.strokeStyle = '#e3bd8a55'; c.lineWidth = .7; for (let i = 0; i < 9; i++) { const a = i * .7; c.beginPath(); c.moveTo(-1 + Math.cos(a) * 6, -11 + Math.sin(a) * 5.6); c.lineTo(-1 + Math.cos(a + .2) * 9.6, -11 + Math.sin(a + .2) * 8.8); c.stroke(); } ell(c, -4, -16, 3.5, 1.6, '#ffffff77', -.4); c.restore();
}
function heronWing(c, flap, far) { const a = Math.atan2(-flap * 72, -46); for (let i = 0; i < 11; i++) { const k = i / 10, b = a + (k - .35) * .95 * (flap >= 0 ? -1 : 1), l = 44 + Math.sin(k * 2.6) * 26; ell(c, -92 - k * 7 + Math.cos(b) * l * .5, -5 + Math.sin(b) * l * .5, l * .55, 5.4, shade(k < .55 ? '#3c4b5c' : '#6f8398', far ? -.28 : k * .15), b); }
  for (let i = 0; i < 7; i++) { const b = a + (i / 6 - .4) * .8 * (flap >= 0 ? -1 : 1); ell(c, -94 + Math.cos(b) * 17, -5 + Math.sin(b) * 17, 18, 5, shade('#8ea1b3', far ? -.3 : i * .03), b); } }
function drawHeron(c, h, t) { // (h.x, h.y) is the tip of the beak
  c.save(); c.translate(h.x, h.y); c.scale(h.dir, 1); c.lineCap = 'round'; const dive = h.state === 'dive' || h.state === 'stuck'; if (dive) c.rotate(Math.PI / 2); const flap = dive ? .2 : Math.sin(t * 5.5);
  c.strokeStyle = '#8c7a4c'; c.lineWidth = 2.4; for (const d of [0, 4]) { c.beginPath(); c.moveTo(-122, 2 + d); c.lineTo(-150, 5 + d); c.lineTo(-176, 7 + d * 1.6); c.stroke(); } heronWing(c, flap, true);
  c.fillStyle = vg(c, -14, 14, '#aebccb', '#8597aa', '#d5dce3'); c.beginPath(); c.moveTo(-66, -2); c.bezierCurveTo(-76, -17, -108, -15, -142, -1); c.bezierCurveTo(-116, 13, -80, 16, -66, -2); c.fill();
  c.strokeStyle = '#5c6d80'; c.lineWidth = .8; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(-82 - i * 5, 1 + (i % 3) * 3 - 3, 5, .3, 2); c.stroke(); }
  const neck = (w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(-72, -2); if (dive) c.lineTo(-40, -1); else c.bezierCurveTo(-48, 15, -66, -22, -41, -4); c.stroke(); }; neck(10, '#a9b4be'); neck(7, '#e4e8ea'); c.setLineDash([2, 5]); neck(1.4, '#3a4654'); c.setLineDash([]);
  heronWing(c, flap, false); ball(c, -37, -3, 11, 7.2, '#eef1f2'); c.fillStyle = '#1b2632'; c.beginPath(); c.moveTo(-33, -8); c.quadraticCurveTo(-46, -13, -70, -8); c.quadraticCurveTo(-50, -7, -38, -4); c.fill();
  poly(c, [[-29, -6.5], [0, 0], [-29, -.6]], '#d9a441'); poly(c, [[-29, -.6], [0, 0], [-29, 3]], '#a8772a'); ell(c, -32.5, -4.4, 2.3, 2.3, '#f3cf3f'); ell(c, -32.2, -4.4, 1.2, 1.2, '#0c0c0c'); c.restore();
}
function anglerLure(a) { return [a.x + a.dir * 42, a.y - 34]; }
function drawAngler(c, a, t) {
  c.save(); c.translate(a.x, a.y); c.scale(a.dir, 1); c.lineCap = 'round'; const open = a.state === 'lunge' ? 15 : a.state === 'wind' ? 10 : 5, w = Math.sin(t * 5) * 5;
  c.fillStyle = '#2b2230'; c.beginPath(); c.moveTo(-24, -6); c.quadraticCurveTo(-42, -6, -56, -19 + w); c.quadraticCurveTo(-48, w, -56, 18 + w); c.quadraticCurveTo(-42, 6, -24, 6); c.fill();
  c.strokeStyle = '#4d4050'; c.lineWidth = 1; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(-32, i * 2); c.lineTo(-53, i * 7 + w); c.stroke(); }
  for (let i = 0; i < 5; i++) poly(c, [[-20 + i * 6, -20], [-24 + i * 6, -33 + i % 2 * 4], [-13 + i * 6, -22]], '#2b2230');
  ball(c, 0, 0, 37, 27, '#5b4a50'); for (let i = 0; i < 34; i++) { const an = rnd(i + 5) * TAU, r = Math.sqrt(rnd(i + 55)) * .85; ell(c, Math.cos(an) * r * 34 - 2, Math.sin(an) * r * 24, 1 + rnd(i) * 2.6, 1 + rnd(i) * 1.8, i % 3 ? '#2a1f2a77' : '#97828255'); }
  c.fillStyle = '#120a10'; c.beginPath(); c.moveTo(40, -open); c.quadraticCurveTo(20, -open * .3, 5, 4); c.quadraticCurveTo(20, 10 + open * .6, 38, 7 + open); c.closePath(); c.fill();
  for (let i = 0; i < 7; i++) { const k = i / 7, x = 11 + k * 28; poly(c, [[x, 1 - open * k], [x + 3, .5 - open * k], [x + 2, 7 + (i % 2) * 5 - open * k]], '#eee8d2dd'); poly(c, [[x, 6 + open * k], [x + 3, 6.5 + open * k], [x + 1, -1 - (i % 2) * 5 + open * k]], '#d8cfb2dd'); }
  c.strokeStyle = '#7b666a'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(38, 8 + open); c.quadraticCurveTo(20, 12 + open * .6, 5, 5); c.stroke(); ell(c, 14, -13, 5.6, 5.6, '#1b1318'); ball(c, 14, -13, 4.7, 4.7, '#9aa88a'); ell(c, 15, -13, 2.3, 2.7, '#060406'); ell(c, 16, -14.4, .9, .9, '#fff');
  c.fillStyle = '#3a2d36'; c.beginPath(); c.moveTo(-6, 6); c.quadraticCurveTo(-24, 4 + w, -25, 17 + w); c.quadraticCurveTo(-12, 20, -4, 12); c.fill();
  c.strokeStyle = '#6a585c'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(4, -25); c.quadraticCurveTo(18, -60, 42, -34); c.stroke(); glow(c, 42, -34, 26, '150,255,230', .8); ell(c, 42, -34, 5, 6, '#e9fff8'); c.restore();
}
function drawKelp(c, x, y, h, t, col = '#3d6b3a') { // h is how tall it has grown
  if (h < 3) return; const n = h < 25 ? 1 : h < 60 ? 2 : 3; c.lineCap = 'round';
  for (let k = 0; k < n; k++) { const bx = x + (k - (n - 1) / 2) * 11, hh = h * (1 - k * .17), tone = shade(col, k * .14 - .1), pt = q => [bx + Math.sin(t * 1.1 + q * 3 + k + x) * q * q * Math.min(15, hh * .13), y - hh * q];
    c.strokeStyle = shade(col, -.35); c.lineWidth = Math.min(3, 1 + h / 50); c.beginPath(); c.moveTo(bx, y); for (let q = .2; q <= 1.01; q += .2) c.lineTo(...pt(q)); c.stroke();
    const leaves = Math.max(3, Math.floor(hh / 9)); for (let i = 1; i <= leaves; i++) { const q = i / leaves, [px, py] = pt(q), side = i % 2 ? 1 : -1, l = Math.min(17, 3 + hh * .16) * (1.15 - q * .5), a = side > 0 ? -.6 + Math.sin(t * 1.4 + i) * .13 : Math.PI + .6 + Math.sin(t * 1.4 + i) * .13; ell(c, px + Math.cos(a) * l * .8, py + Math.sin(a) * l * .8, l, l * .24, i % 3 ? tone : shade(col, .22), a); } }
}
function flowerHead(q, x, y, r) { for (let ring = 0; ring < 4; ring++) for (let i = 0; i < 15 - ring * 3; i++) { const a = i / (15 - ring * 3) * TAU + ring, d = r * (1 - ring * .25); ell(q, x + Math.cos(a) * d, y + Math.sin(a) * d * .85, r * .34, r * .24, shade('#ee8a1a', -.25 + ring * .13 + rnd(i + ring * 20) * .15), a); } ell(q, x, y, r * .25, r * .2, '#b85a0c'); }
function drawMarigold(c, x, y, s = 1) {
  const m = sprite('marigold', 40, 48, q => { q.strokeStyle = '#3f6a2e'; q.lineWidth = 2; q.beginPath(); q.moveTo(20, 48); q.quadraticCurveTo(18, 32, 20, 18); q.stroke(); for (let i = 0; i < 8; i++) ell(q, 20 + (i % 2 ? 6 : -6), 44 - i * 2.6, 6, 1.6, i % 3 ? '#4c7a37' : '#355c28', i % 2 ? -.5 : .5); flowerHead(q, 20, 14, 9); }, 3); c.drawImage(m, x - 20 * s, y - 40 * s, 40 * s, 40 * s * 1.2);
}
function drawPapel(c, x, y, w, n, t) {
  const cols = ['#c42f68', '#2b8f80', '#d99f28', '#69449f', '#cc5a2c']; c.strokeStyle = '#e9dfca'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y + 56, x + w, y); c.stroke();
  for (let i = 0; i < n; i++) { const k = (i + .5) / n, px = x + k * w, py = y + 112 * k * (1 - k), pw = w / n - 5, sway = Math.sin(t * 2 + i) * 3, col = cols[i % 5]; c.globalAlpha *= .92; c.fillStyle = vg(c, py, py + 30, shade(col, .15), shade(col, -.15)); c.beginPath(); c.moveTo(px - pw / 2, py); c.lineTo(px + pw / 2, py); c.lineTo(px + pw / 2 + sway, py + 24);
    for (let j = 1; j <= 4; j++) c.lineTo(px + pw / 2 - pw * j / 4 + pw / 8 + sway, py + 29), c.lineTo(px + pw / 2 - pw * j / 4 + sway, py + 24); c.closePath(); c.fill(); c.globalAlpha /= .92; for (let j = 0; j < 6; j++) ell(c, px + sway * .5 + Math.cos(j * TAU / 6) * pw * .19, py + 13 + Math.sin(j * TAU / 6) * 6, 1.8, 2.4, '#fff6e077', j); ell(c, px + sway * .5, py + 13, 1.8, 1.8, '#fff6e099'); }
}
function drawPlatform(c, p, t) {
  if (p.kind === 'boat') { const { x, y, w } = p, hull = () => { c.beginPath(); c.moveTo(x - 18, y - 4); c.lineTo(x + w + 18, y - 4); c.quadraticCurveTo(x + w + 6, y + 36, x + w - 14, y + 40); c.lineTo(x + 14, y + 40); c.quadraticCurveTo(x - 6, y + 36, x - 18, y - 4); };
    hull(); c.fillStyle = vg(c, y - 4, y + 40, shade(p.color, -.08), shade(p.color, -.3), shade(p.color, -.62)); c.fill(); hull(); c.save(); c.clip(); c.strokeStyle = '#00000044'; c.lineWidth = 1; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(x - 20, y + i * 9); c.lineTo(x + w + 20, y + i * 9); c.stroke(); } c.fillStyle = '#d8b04a'; c.fillRect(x - 20, y + 3, w + 40, 4); c.restore(); rr(c, x - 18, y - 4, w + 36, 5, 2, '#a37b4c');
    for (const px of [x + 12, x + w - 18]) { c.fillStyle = '#6b4a2b'; c.fillRect(px, y - 92, 6, 90); c.fillStyle = '#9a7146'; c.fillRect(px, y - 92, 2, 90); }
    c.fillStyle = vg(c, y - 124, y - 84, shade(p.color, .12), shade(p.color, -.35)); c.beginPath(); c.moveTo(x - 6, y - 86); c.quadraticCurveTo(x + w / 2, y - 162, x + w + 6, y - 86); c.quadraticCurveTo(x + w / 2, y - 97, x - 6, y - 86); c.fill(); txt(c, p.name, x + w / 2, y - 107, 16, '#f7e8bd');
    const fl = sprite('flower', 20, 20, q => flowerHead(q, 10, 10, 7), 3); for (let i = 0; i <= 18; i++) { const k = i / 18; c.drawImage(fl, x - 14 + k * (w + 12), y - 95 - 152 * k * (1 - k), 16, 16); }
  } else if (p.kind === 'lily') { const x = p.x + p.w / 2; ell(c, x, p.y + 8, p.w / 2, 8, '#16382a'); ball(c, x, p.y + 4, p.w / 2, 7, '#4d8a45'); c.strokeStyle = '#2f5f30'; c.lineWidth = .9; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.moveTo(x, p.y + 4); c.lineTo(x + Math.cos(a) * p.w * .46, p.y + 4 + Math.sin(a) * 6); c.stroke(); }
    const fx = p.x + p.w * .75; for (let i = -4; i < 5; i++) { ell(c, fx + i * 3.2, p.y - 4 - (4 - Math.abs(i)) * .8, 3.4, 9, i % 2 ? '#f3cfdc' : '#e3a4be', i * .24); } ell(c, fx, p.y - 3, 3.5, 3, '#e8c04a');
  } else { c.fillStyle = '#5a412a'; for (const px of [p.x + 14, p.x + p.w - 22]) { c.fillRect(px, p.y + 8, 8, p.base - p.y - 6); c.fillStyle = '#7d5e3f'; c.fillRect(px, p.y + 8, 2.5, p.base - p.y - 6); c.fillStyle = '#5a412a'; } rr(c, p.x, p.y, p.w, 15, 4, vg(c, p.y, p.y + 15, '#9a7850', '#4e3822')); c.strokeStyle = '#3d2b1a88'; c.lineWidth = 1; for (const d of [5, 10]) { c.beginPath(); c.moveTo(p.x + 3, p.y + d); c.lineTo(p.x + p.w - 3, p.y + d); c.stroke(); } grass(c, p.x, p.x + p.w, p.y + 2, 6); }
}
function grass(c, x0, x1, y, h) { x0 = Math.max(x0, cam.x - 20); x1 = Math.min(x1, cam.x + 980); for (const [k, col] of [[0, '#3f6a2c'], [1, '#5f8f3a'], [2, '#86ad4e']]) { c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath(); for (let x = Math.ceil(x0 / 6) * 6 + k * 2; x < x1; x += 6) { const r = rnd(x); c.moveTo(x, y + 2); c.quadraticCurveTo(x, y - h * .5, x + (r - .5) * 9, y - h * (.6 + r * .8)); } c.stroke(); } }
function drawSolid(c, s) {
  const x0 = Math.max(s.x, cam.x - 10), x1 = Math.min(s.x + s.w, cam.x + 970); if (x1 <= x0) return;
  if (s.stone) { c.fillStyle = texture(c, 'stone', '#83857a', ['#5e6158', '#a3a596', '#4d6348']); c.fillRect(s.x, s.y, s.w, s.h); c.strokeStyle = '#3b4038'; c.lineWidth = 2; for (let x = s.x; x <= s.x + s.w; x += 54) c.strokeRect(x, s.y, Math.min(54, s.x + s.w - x), s.h); rr(c, s.x - 3, s.y - 4, s.w + 6, 8, 4, '#4f6b3f'); return; }
  if (s.cliff) { c.fillStyle = texture(c, 'rock', '#5a5650', ['#3f3c39', '#75706a', '#4a4b42', '#2f2d2c']); c.fillRect(s.x, s.y, s.w, s.h); const b = s.y + s.h; c.fillStyle = vg(c, b - 60, b, 'rgba(15,14,18,0)', 'rgba(15,14,18,.75)'); c.fillRect(s.x, b - 60, s.w, 60); c.fillStyle = texture(c, 'rock'); for (let x = s.x + 14; x < s.x + s.w - 10; x += 26) if (x > x0 - 20 && x < x1 + 20) poly(c, [[x - 12, b - 2], [x + 12, b - 2], [x + (rnd(x) - .5) * 10, b + 4 + rnd(x + 1) * 11]], '#33302f'); return; }
  c.fillStyle = s.grass ? texture(c, 'dirt', '#6b4a30', ['#4d3320', '#86603f', '#3d2a1b', '#9a7a58']) : texture(c, 'silt', '#5f5a48', ['#474436', '#787259', '#3b3a30', '#8d866b']); c.fillRect(s.x, s.y, s.w, s.h);
  c.fillStyle = vg(c, s.y, s.y + 260, 'rgba(10,12,16,0)', 'rgba(10,12,16,.6)'); c.fillRect(s.x, s.y, s.w, s.h);
  if (s.grass) { c.strokeStyle = '#33211599'; c.lineWidth = 1.5; for (let x = s.x + 20; x < s.x + s.w; x += 37) if (x > x0 && x < x1) { c.beginPath(); c.moveTo(x, s.y + 8); c.quadraticCurveTo(x + 8 * (rnd(x) - .5), s.y + 25, x + 22 * (rnd(x) - .5), s.y + 30 + rnd(x + 3) * 32); c.stroke(); } rr(c, s.x - 2, s.y, s.w + 4, 9, 4, '#48702f'); grass(c, s.x - 2, s.x + s.w + 2, s.y + 3, 11); }
  else { c.fillStyle = vg(c, s.y, s.y + 14, '#c2ad7c', '#8d7d58'); c.fillRect(s.x, s.y, s.w, 12); for (let x = Math.ceil(x0 / 34) * 34; x < x1 - 8; x += 34) if (x > s.x + 8) ball(c, x + rnd(x) * 12, s.y + 2, 3 + rnd(x + 1) * 7, 2 + rnd(x + 2) * 4, ['#8a8678', '#a39a82', '#6f7268'][x / 34 % 3]); }
}
function tree(i) { return sprite('tree' + i, 110, 300, q => { q.fillStyle = '#4a3a2a'; q.fillRect(52, 150, 6, 150); const h = 230 + rnd(i) * 40; for (let j = 0; j < 520; j++) { const k = rnd(j + i * 700), wd = (15 + 17 * Math.sin(k * 2.9)) * (.75 + rnd(j + 9) * .4), side = rnd(j + i * 31 + 4) * 2 - 1; ell(q, 55 + side * wd, 292 - k * h, 2 + rnd(j) * 2.2, 6 + rnd(j + 2) * 7, ['#2f4d2c', '#456b38', '#5c8246', '#7b9a55'][Math.min(3, Math.floor(rnd(j + 5) * 2.4 + (side < 0 ? 1.3 : 0)))], side * .25); } }); }
function drawSky(c, W, H, camX, camY) {
  c.fillStyle = vg(c, 0, H * .85, '#4f8fc0', '#9cc4d8', '#eedcc0', '#f2c9a0'); c.fillRect(0, 0, W, H); const sx = 760 - camX * .01; glow(c, sx, 100, 190, '255,240,200', .75); ell(c, sx, 100, 26, 26, '#fffbe8');
  for (let i = 0; i < 6; i++) { const s = sprite('cloud' + i % 3, 320, 120, q => { for (let j = 0; j < 60; j++) { const k = rnd(j + i * 90), r = 14 + rnd(j + 7) * 26 * Math.sin(k * 3); glow(q, 40 + k * 240, 75 - rnd(j + 3) * 34 * Math.sin(k * 3), r, j % 4 ? '255,252,246' : '214,214,226', .3); } }, 1); const x = ((i * 290 - camX * .04 + (typeof t === 'number' ? t * 3 : 0)) % 1700 + 1700) % 1700 - 350; c.drawImage(s, x, 15 + (i * 47) % 120 - camY * .15, 320, 120); }
  const oy = 415 - camY * .8, m = -camX * .05; const v = sprite('volcano', 1300, 260, q => { const ridge = (x0, x1, top, a, b, seed) => { q.beginPath(); q.moveTo(x0, 260); const mid = (x0 + x1) / 2, pts = []; for (let k = 0; k <= 60; k++) { const u = k / 60, d = Math.abs(u - .5) * 2, y = 260 - (260 - top) * Math.pow(1 - d, 1.25) * (d < .07 ? .985 : 1) - rnd(k + seed) * 5 * (1 - d); pts.push([x0 + (x1 - x0) * u, y]); q.lineTo(...pts[k]); } q.lineTo(x1, 260); q.closePath(); q.fillStyle = vg(q, top, 260, a, b); q.fill(); q.save(); q.clip(); q.lineWidth = 2; for (let k = 0; k < 90; k++) { const u = rnd(k + seed + 40) - .5; q.strokeStyle = u < 0 ? '#ffffff14' : '#1f2b4a22'; q.lineWidth = 3 + rnd(k) * 7; q.beginPath(); q.moveTo(mid + u * 60, top + 5); q.lineTo(mid + u * (x1 - x0) * 1.05, 260); q.stroke(); }
      for (let k = 0; k < 46; k++) { const u = (k / 45 - .5) * 2, l = 34 + rnd(k + seed) * 48; q.fillStyle = u < .1 ? '#fbfaf7ee' : '#cfd6e4ee'; q.beginPath(); q.moveTo(mid + u * 20, top - 6); q.lineTo(mid + u * (30 + l * .95) - 6, top + l); q.lineTo(mid + u * (30 + l * .95) + 5, top + l * .7); q.fill(); } q.restore(); }; ridge(560, 1290, 95, '#8d97b4', '#b7bccb', 200); ridge(40, 800, 18, '#6f7b9c', '#a9b2c6', 0); }, 1); c.drawImage(v, m + 60, oy - 255); c.fillStyle = vg(c, oy - 90, oy, 'rgba(238,220,196,0)', 'rgba(238,220,196,.8)'); c.fillRect(0, oy - 90, W, 90);
  for (const [par, gap, sc, al] of [[.16, 58, .42, .55], [.3, 105, .66, 1]]) { c.globalAlpha = al; for (let i = 0; i < 75; i++) { const x = i * gap + rnd(i) * 40 - camX * par; if (x < -80 || x > W + 80) continue; const s = sc * (.8 + rnd(i + 8) * .45); c.drawImage(tree(i % 4), x - 55 * s, oy - 296 * s, 110 * s, 300 * s); } c.globalAlpha = 1; }
  c.fillStyle = '#4c6b3b'; c.fillRect(0, oy - 5, W, 14);
}
function drawWater(c, x, w, y, bottom, t) { // the water behind everything
  c.fillStyle = vg(c, y, bottom, '#7fb8a6', '#3f8f8c', '#1f5f6b', '#0f3745'); c.fillRect(x, y, w, bottom - y); c.save(); c.globalCompositeOperation = 'screen';
  for (let i = Math.floor(x / 150) - 2; i < (x + w) / 150 + 3; i++) { const bx = i * 150 + rnd(i) * 90, wd = 24 + rnd(i + 5) * 50, a = .1 + .07 * Math.sin(t * .7 + i * 2); poly(c, [[bx, y], [bx + wd, y], [bx + wd - 90, bottom], [bx - 150, bottom]], vg(c, y, bottom, `rgba(210,255,225,${a})`, 'rgba(210,255,225,0)')); } c.restore();
}
function drawWaterFront(c, x, w, y, bottom, t, solids) { // haze and drifting specks in front
  c.save(); c.beginPath(); c.rect(x, y, w, bottom - y); for (const s of solids) if (s.grass && s.x < x + w && s.x + s.w > x) { const l = Math.max(x, s.x), r = Math.min(x + w, s.x + s.w); c.rect(l, y, r - l, bottom - y); } c.clip('evenodd');
  c.fillStyle = vg(c, y, bottom, 'rgba(90,170,160,.1)', 'rgba(12,50,66,.3)'); c.fillRect(x, y, w, bottom - y);
  for (let i = 0; i < 46; i++) { const px = x + ((rnd(i) * w * 1.3 - x * (.3 + rnd(i + 2) * .5) + t * 6) % w + w) % w, py = y + 12 + (rnd(i + 60) * (bottom - y) + Math.sin(t * .5 + i) * 12); ell(c, px, py, .7 + rnd(i + 3) * 1.3, .7 + rnd(i + 3) * 1.3, '#e6f5dc55'); }
  c.globalAlpha = .28; c.strokeStyle = '#e9ffe9'; c.lineWidth = 1.6; for (const s of solids) if (s.y > y && !s.cliff && s.x < x + w && s.x + s.w > x) { const a = Math.max(x, s.x), b = Math.min(x + w, s.x + s.w); c.beginPath(); for (let q = Math.ceil(a / 38) * 38; q < b - 30; q += 38) { c.moveTo(q, s.y + 5); c.quadraticCurveTo(q + 16 + Math.sin(t * 1.6 + q) * 9, s.y + 1 + Math.sin(t * 2 + q) * 3, q + 32, s.y + 6); } c.stroke(); } c.restore();
}
function drawRuin(c, x, y0, y1) { c.fillStyle = texture(c, 'stone', '#83857a', ['#5e6158', '#a3a596', '#4d6348']); c.fillRect(x, y0, 46, y1 - y0); c.fillStyle = 'rgba(12,34,40,.42)'; c.fillRect(x, y0, 46, y1 - y0); c.fillRect(x + 32, y0, 14, y1 - y0); c.strokeStyle = '#263530'; c.lineWidth = 1.5; for (let y = y0; y < y1; y += 36) c.strokeRect(x, y, 46, Math.min(36, y1 - y)); }
function drawBurrow(c, x, y) { c.save(); c.beginPath(); c.ellipse(x, y + 2, 66, 68, 0, Math.PI, 0); c.clip(); c.fillStyle = texture(c, 'rock', '#5a5650', ['#3f3c39', '#75706a', '#4a4b42', '#2f2d2c']); c.fillRect(x - 70, y - 70, 140, 75); c.fillStyle = vg(c, y - 68, y, 'rgba(255,240,200,.25)', 'rgba(10,10,14,.5)'); c.fillRect(x - 70, y - 70, 140, 75); c.restore(); c.fillStyle = '#100c12'; c.beginPath(); c.ellipse(x, y + 1, 36, 42, 0, Math.PI, 0); c.fill(); glow(c, x, y - 10, 34, '255,190,100', .35); }
function drawCaveRoom(c, t) {
  c.drawImage(sprite('cave', 960, 540, q => { q.fillStyle = texture(q, 'wall', '#4b4d4c', ['#343737', '#626560', '#3b4540', '#777468', '#2b2d2f'], 520); q.fillRect(0, 0, 960, 540); q.fillStyle = vg(q, 60, 470, 'rgba(40,110,120,.55)', 'rgba(18,60,74,.5)'); q.fillRect(0, 0, 960, 540);
    for (let i = 0; i < 70; i++) { const x = rnd(i) * 960, y = 70 + rnd(i + 90) * 380; q.strokeStyle = i % 2 ? '#0d181b55' : '#b8d0c022'; q.lineWidth = 1 + rnd(i + 4) * 2.5; q.beginPath(); q.moveTo(x, y); q.lineTo(x + 20 + rnd(i + 5) * 40, y + (rnd(i + 6) - .5) * 40); q.lineTo(x + 50 + rnd(i + 7) * 60, y + (rnd(i + 8) - .5) * 60); q.stroke(); }
    glow(q, 875, 375, 480, '150,235,225', .42); q.fillStyle = 'rgba(8,12,16,.92)'; q.beginPath(); q.moveTo(0, 0); q.lineTo(960, 0); q.lineTo(960, 210); for (let i = 0; i <= 48; i++) { const u = i / 48, e = Math.abs(u - .5) * 2; q.lineTo(960 - u * 960, 52 + e ** 5 * 150 + rnd(i + 30) * 26); } q.closePath(); q.fill();
    ball(q, 875, 372, 82, 108, '#3a3d3c'); q.fillStyle = vg(q, 290, 465, '#c9f0dc', '#6bbcb4', '#2f7f88'); q.beginPath(); q.ellipse(875, 380, 58, 84, 0, 0, TAU); q.fill();
    q.fillStyle = texture(q, 'sand', '#b39c6c', ['#94804f', '#cdb98a', '#7d6d49', '#dccba0'], 900); q.fillRect(0, 452, 960, 88); q.fillStyle = vg(q, 452, 540, 'rgba(255,245,210,.14)', 'rgba(10,30,40,.5)'); q.fillRect(0, 452, 960, 88); for (let i = 0; i < 40; i++) ball(q, rnd(i + 21) * 960, 456 + rnd(i + 22) * 74, 3 + rnd(i + 23) * 9, 2 + rnd(i + 24) * 5, ['#7f7c70', '#9b927b', '#5f625b'][i % 3]); ball(q, 25, 460, 75, 50, '#3f4241'); }), 0, 0, 960, 540);
  c.save(); c.globalCompositeOperation = 'screen'; for (let i = 0; i < 4; i++) poly(c, [[850, 320 + i * 28], [850, 338 + i * 28], [380 - i * 60, 470 + i * 10], [300 - i * 60, 440 + i * 14]], `rgba(170,240,220,${.045 + .025 * Math.sin(t * .8 + i)})`); c.restore();
}
function drawCounter(c) { rr(c, 78, 408, 134, 50, 4, vg(c, 408, 458, '#8c6640', '#4b3520')); c.strokeStyle = '#2f2013aa'; c.lineWidth = 1.5; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(78 + i * 22, 413); c.lineTo(78 + i * 22, 456); c.stroke(); } rr(c, 70, 399, 150, 13, 4, vg(c, 399, 412, '#c79a64', '#7a5733')); rr(c, 108, 421, 74, 27, 4, '#2f2013'); txt(c, 'SHOP', 145, 435, 20, '#f5e2b4'); }
// ---- cave decorations. (x, y) is bottom middle for floor things, center for wall things ----
const visitCard = (c, x, y, t, i) => { drawAxolotl(c, x + 6, y - 40, { pal: FRIENDS[i], scale: 1.55, t, swim: true }); };
const DECOR = {
  kelp(c, x, y, t) { ball(c, x, y - 6, 46, 9, '#a58a5c'); drawKelp(c, x - 18, y - 8, 85, t); drawKelp(c, x + 20, y - 8, 65, t, '#5b7a3a'); },
  friend0: (c, x, y, t) => photo(c, x, y, t, 0), friend1: (c, x, y, t) => photo(c, x, y, t, 1), friend2: (c, x, y, t) => photo(c, x, y, t, 2),
  bed(c, x, y) { ball(c, x, y - 14, 70, 17, '#b9788c'); for (let i = -4; i < 5; i++) { const px = x + i * 14.5, py = y - 30 - (16 - i * i) * 1.5; ball(c, px, py, 11, 25, i % 2 ? '#e6b9bf' : '#d79fab', i * .17); c.strokeStyle = '#8c526455'; c.lineWidth = 1; c.beginPath(); c.moveTo(px - i, py + 20); c.lineTo(px + i * 3, py - 20); c.stroke(); } ball(c, x, y - 18, 55, 11, '#efe3d3'); },
  table(c, x, y) { rr(c, x - 7, y - 42, 14, 42, 4, vg(c, y - 42, y, '#8f8a7a', '#55544b')); ball(c, x, y - 43, 49, 8, '#8d8778'); ell(c, x, y - 46, 46, 5.5, '#aaa392'); ball(c, x, y - 57, 10, 11, '#2f7f78'); drawMarigold(c, x - 5, y - 62, .8); drawMarigold(c, x + 6, y - 61, .9); },
  lamp(c, x, y, t) { glow(c, x, y - 60, 110, '130,245,215', .42 + Math.sin(t * 1.5) * .06); c.fillStyle = vg(c, y - 60, y, '#e4efe2', '#8d9f92'); c.beginPath(); c.moveTo(x - 5, y - 58); c.quadraticCurveTo(x - 4, y - 20, x - 9, y); c.lineTo(x + 9, y); c.quadraticCurveTo(x + 4, y - 20, x + 5, y - 58); c.fill(); c.fillStyle = vg(c, y - 90, y - 50, '#d5fff0', '#57c9b0', '#23786c'); c.beginPath(); c.moveTo(x - 34, y - 53); c.bezierCurveTo(x - 30, y - 98, x + 30, y - 98, x + 34, y - 53); c.quadraticCurveTo(x, y - 45, x - 34, y - 53); c.fill(); for (let i = 0; i < 9; i++) ell(c, x - 22 + rnd(i) * 44, y - 80 + rnd(i + 3) * 22, 1.5 + rnd(i + 6) * 2, 1.2 + rnd(i + 6) * 1.6, '#effff8bb'); },
  papel(c, x, y, t) { drawPapel(c, x - 120, y - 20, 240, 7, t); },
  visit0: (c, x, y, t) => visitCard(c, x, y, t, 0), visit1: (c, x, y, t) => visitCard(c, x, y, t, 1), visit2: (c, x, y, t) => visitCard(c, x, y, t, 2),
};
function photo(c, x, y, t, i) { const f = FRIENDS[i]; rr(c, x - 43, y - 35, 90, 78, 4, '#0000004d'); rr(c, x - 44, y - 38, 88, 76, 4, vg(c, y - 38, y + 38, '#a87c47', '#5f4122')); rr(c, x - 38, y - 32, 76, 64, 2, '#eee5d0'); rr(c, x - 34, y - 28, 68, 43, 1, vg(c, y - 28, y + 15, '#8cc3bd', '#2c6a72')); drawAxolotl(c, x + 5, y - 5, { pal: f, scale: .68, t: 1 }); txt(c, f.name, x, y + 24, 12, '#4a2c0c'); }
DECOR.chair = (c, x, y) => { // painted wood with a woven palm seat
  c.fillStyle = vg(c, y - 88, y, '#3f8f86', '#1d4f4b'); for (const [dx, h] of [[-24, 88], [18, 88], [-19, 38], [13, 38]]) c.fillRect(x + dx, y - h, 6, h);
  for (const d of [80, 66, 52]) rr(c, x - 22, y - d, 44, 7, 3, d === 66 ? '#d99f28' : '#c2503c'); drawMarigold(c, x, y - 50, .55); c.fillStyle = '#17403d'; c.fillRect(x - 18, y - 18, 36, 4);
  ball(c, x, y - 38, 31, 7, '#cda763'); c.strokeStyle = '#7e5f2e'; c.lineWidth = .8; for (let i = -5; i < 6; i++) { c.beginPath(); c.moveTo(x + i * 5 - 3, y - 42); c.lineTo(x + i * 5 + 3, y - 33); c.stroke(); } };
DECOR.coral = (c, x, y) => { // an armchair grown out of coral
  for (let i = -4; i < 5; i++) { const a = i * .24, h = 78 - i * i * 1.6; for (let k = 0; k < 6; k++) { const q = k / 5; ball(c, x + i * 6 + Math.sin(a) * h * q, y - 24 - (h - 24) * q, 6 - q * 1.5, 7, i % 2 ? '#d9614f' : '#e98a6b'); } }
  ball(c, x - 34, y - 28, 10, 19, '#cf5546'); ball(c, x + 34, y - 28, 10, 19, '#cf5546'); ball(c, x, y - 14, 38, 14, '#c64e42'); ball(c, x, y - 25, 30, 8, '#f3dcc0'); };
function drawStairsDown(c) { // hole in the upstairs floor
  ball(c, 262, 496, 62, 40, '#6d6a5e'); c.save(); c.beginPath(); c.ellipse(262, 496, 52, 32, 0, 0, TAU); c.clip(); c.fillStyle = '#081014'; c.fillRect(200, 455, 130, 80); for (let i = 0; i < 5; i++) { const y = 526 - i * 12, w = 50 - i * 5; c.fillStyle = shade('#8f897a', -.12 * (4 - i) - .05); c.fillRect(262 - w, 466 + i * 12, w * 2, 6); c.fillStyle = shade('#5d594f', -.12 * (4 - i) - .1); c.fillRect(262 - w, 472 + i * 12, w * 2, 6); } c.restore(); glow(c, 262, 500, 46, '110,220,255', .3); }
function drawDownstairs(c, t) {
  c.drawImage(sprite('downstairs', 960, 540, q => { q.fillStyle = texture(q, 'wall', '#4b4d4c', ['#343737', '#626560', '#3b4540', '#777468', '#2b2d2f'], 520); q.fillRect(0, 0, 960, 540); q.fillStyle = vg(q, 60, 470, 'rgba(52,40,104,.62)', 'rgba(20,34,78,.6)'); q.fillRect(0, 0, 960, 540);
    for (const x of [380, 640, 875]) glow(q, x, 420, 210, '110,190,255', .32); q.fillStyle = 'rgba(8,8,18,.94)'; q.beginPath(); q.moveTo(0, 0); q.lineTo(960, 0); q.lineTo(960, 330); for (let i = 0; i <= 48; i++) { const u = i / 48, e = Math.abs(u - .5) * 2; q.lineTo(960 - u * 960, 58 + e ** 8 * 150 + rnd(i + 130) ** 3 * 60); } q.closePath(); q.fill();
    q.fillStyle = texture(q, 'sand', '#b39c6c', ['#94804f', '#cdb98a', '#7d6d49', '#dccba0'], 900); q.fillRect(0, 452, 960, 88); q.fillStyle = 'rgba(24,26,72,.48)'; q.fillRect(0, 452, 960, 88); for (let i = 0; i < 40; i++) ball(q, rnd(i + 61) * 960, 458 + rnd(i + 62) * 74, 3 + rnd(i + 63) * 9, 2 + rnd(i + 64) * 5, ['#6d6c78', '#86829a', '#54566a'][i % 3]);
    for (let i = 0; i < 8; i++) { const x = 28 + i * 21, h = 262 - i * 32; q.fillStyle = texture(q, 'stone', '#83857a', ['#5e6158', '#a3a596', '#4d6348']); q.fillRect(x, 460 - h, 22, h); q.fillStyle = 'rgba(20,20,60,.35)'; q.fillRect(x, 460 - h, 22, h); q.fillStyle = '#b9bba9'; q.fillRect(x - 2, 460 - h, 25, 4); } glow(q, 45, 150, 130, '190,250,230', .55);
    for (const [x, s] of [[380, 1], [640, .75], [905, 1.25]]) for (const [d, h, r] of [[-16, 34, -.4], [-6, 52, -.12], [7, 44, .15], [18, 28, .45]]) ball(q, x + d * s, 456 - h * s * .5, 6 * s, h * s * .55, d % 4 ? '#7fb6ea' : '#a48be0', r); }), 0, 0, 960, 540);
  for (let i = 0; i < 26; i++) { const a = .25 + .25 * Math.sin(t * 1.4 + i * 2); glow(c, 190 + rnd(i + 40) * 740, 110 + rnd(i + 41) * 320 + Math.sin(t * .4 + i) * 14, 7, '150,240,255', a); }
}
