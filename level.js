// Level 1: the canals of Xochimilco. Edit the numbers here to change the level.
// The world is 800 tall. Water fills everything below WATER_Y that isn't ground.
const WATER_Y = 400, WORLD_H = 800;

function makeLevel() {
  // [x, width, top of ground]
  const ground = [
    [-200, 800, 370],                                   // start bank
    [600, 400, 700], [1000, 250, 640], [1250, 450, 720],
    [1700, 600, 360],                                   // garden island
    [2300, 350, 720], [2650, 200, 600], [2850, 650, 730],
    [3500, 500, 760], [4000, 220, 690], [4220, 380, 760], [4600, 180, 700], [4780, 220, 760], // cave floor
    [5000, 500, 730], [5500, 400, 680],
    [5900, 220, 360], [6120, 160, 640], [6280, 180, 340], [6460, 170, 640], [6630, 220, 360], // hopping islands
    [6850, 350, 700], [7200, 300, 740],
    [7500, 420, 360],                                   // flower island
    [7920, 500, 720], [8420, 260, 600], [8680, 520, 740], // sunken ruins
    [9200, 200, 340], [9400, 160, 640], [9560, 220, 360], // more islands
    [9780, 420, 720],
    [10200, 900, 360],                                  // home bank
  ];
  const solids = ground.map(([x, w, y]) => ({ x, y, w, h: 1000 - y, grass: y < WATER_Y }));
  // cliff with the dark cave running underneath
  solids.push({ x: 3500, y: -300, w: 1500, h: 810, cliff: true });
  solids.push({ x: 3820, y: 500, w: 90, h: 90, cliff: true }, { x: 4400, y: 500, w: 110, h: 120, cliff: true });

  solids.push({ x: 8060, y: 560, w: 216, h: 30, stone: true }, { x: 8740, y: 545, w: 270, h: 30, stone: true });

  // things you can stand on from above and hide under
  const platforms = [
    { x: 820, y: 374, w: 200, kind: 'boat', color: '#e8443a', name: 'LUPITA' },
    { x: 1350, y: 392, w: 110, kind: 'lily' }, { x: 1530, y: 392, w: 90, kind: 'lily' },
    { x: 1840, y: 260, w: 130, kind: 'wood' }, { x: 2020, y: 175, w: 130, kind: 'wood' },
    { x: 2420, y: 392, w: 110, kind: 'lily' }, { x: 2940, y: 374, w: 200, kind: 'boat', color: '#2a9d5c', name: 'XOCHITL' },
    { x: 5180, y: 374, w: 200, kind: 'boat', color: '#7b4bc4', name: 'ESTRELLA' },
    { x: 5600, y: 392, w: 110, kind: 'lily' },
    { x: 6310, y: 235, w: 120, kind: 'wood' }, { x: 6670, y: 255, w: 130, kind: 'wood' },
    { x: 6980, y: 392, w: 120, kind: 'lily' }, { x: 7220, y: 392, w: 100, kind: 'lily' },
    { x: 7650, y: 250, w: 140, kind: 'wood' }, { x: 7990, y: 374, w: 200, kind: 'boat', color: '#d9822b', name: 'CARMEN' },
    { x: 8500, y: 392, w: 110, kind: 'lily' }, { x: 9040, y: 392, w: 100, kind: 'lily' },
    { x: 9600, y: 245, w: 130, kind: 'wood' }, { x: 9880, y: 374, w: 200, kind: 'boat', color: '#c23b6e', name: 'FRIDA' },
  ];
  for (const p of platforms) if (p.kind === 'wood') p.base = ground.find(g => p.x >= g[0] && p.x < g[0] + g[1])[2];

  const pesos = [];
  const line = (x, y, n, dx = 38, dy = 0) => { for (let i = 0; i < n; i++) pesos.push({ x: x + i * dx, y: y + i * dy }); };
  const arc = (x, y, n, w, h) => { for (let i = 0; i < n; i++) { const k = i / (n - 1); pesos.push({ x: x + k * w, y: y - Math.sin(k * Math.PI) * h }); } };
  line(330, 335, 4); line(700, 520, 4, 38, 25); line(860, 335, 4); line(1060, 600, 4);
  line(1860, 225, 3); line(2040, 140, 3); arc(2345, 320, 5, 160, 70);
  line(2690, 560, 4); line(2985, 335, 4); line(3200, 690, 4);
  line(3640, 640, 4); line(4030, 640, 4); line(4260, 700, 4); line(4620, 650, 4);
  line(5080, 600, 4); line(5225, 335, 4); line(5560, 630, 4);
  line(5950, 325, 3); arc(6110, 310, 5, 170, 70); line(6335, 200, 3); line(6700, 220, 3);
  arc(6860, 330, 5, 130, 60); line(7230, 620, 4); line(7580, 320, 4);
  line(7675, 210, 3); line(8035, 335, 4); line(8110, 650, 4); line(8480, 550, 4); line(8800, 640, 5);
  line(9240, 300, 3); arc(9390, 290, 5, 180, 70); line(9620, 205, 3); line(9920, 335, 4); line(9920, 640, 4); line(10270, 320, 4);

  const fish = [];
  const school = (x, y, n) => { for (let i = 0; i < n; i++) fish.push({ x: x + (i % 3) * 42, y: y + Math.floor(i / 3) * 34 + (i % 2) * 12, i }); };
  school(760, 600, 3); school(1320, 560, 5); school(2380, 620, 4); school(2900, 620, 4); school(3300, 560, 3);
  school(3650, 590, 3); school(4280, 600, 3); school(4820, 640, 3);
  school(5080, 660, 3); school(5700, 560, 4); school(6900, 580, 4); school(7300, 560, 3);
  school(7980, 480, 4); school(8290, 640, 4); school(8560, 480, 3); school(9080, 600, 5); school(9850, 560, 5); school(10080, 640, 3);
  const snails = [[460, 370], [1100, 640], [1500, 720], [1780, 360], [2150, 360], [2720, 600], [3120, 730], [3700, 760],
    [4100, 690], [4680, 700], [5300, 730], [5760, 680], [5990, 360], [6360, 340], [6740, 360], [7060, 700], [7700, 360], [8180, 720], [8540, 600], [9100, 740], [9320, 340], [9680, 360], [10000, 720], [10400, 360]]
    .map(([x, y]) => ({ x, y }));

  return {
    end: 10700, goal: 10560, ruins: [[8080, 590, 720], [8210, 590, 720], [8765, 575, 740], [8940, 575, 740]], solids, platforms, pesos, fish, snails,
    cave: { x0: 3500, x1: 5000 },
    herons: [[1550, 230], [2480, 200], [3240, 200], [5480, 230], [6500, 250], [7120, 230], [8250, 240], [9060, 170], [9980, 200]].map(([x, range]) => ({ x, home: x, range })),
    anglers: [[4130, 610], [4560, 690], [4880, 600], [8880, 670]].map(([x, y]) => ({ x, y, hx: x, hy: y })),
    crystals: [[3600, 760], [3960, 760], [4350, 760], [4760, 760], [4960, 760]],
    checkpoints: [[120, 340], [1990, 330], [3440, 600], [5060, 600], [5940, 330], [7560, 330], [9230, 310], [10250, 330]].map(([x, y]) => ({ x, y })),
    signs: [
      [230, 370, ['Arrow keys to move', 'SPACE to jump']],
      [530, 370, ['Hop in! Eat fish', 'and snails to level up']],
      [1735, 360, ['Heron shadow? Dive deep', 'or hide under something!']],
      [2235, 360, ['Beak stuck? Jump on', 'the heron to BONK it!']],
    ],
  };
}
