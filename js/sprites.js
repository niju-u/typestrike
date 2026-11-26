/* =========================================================
   Pixel-art sprites.
   Ships are authored as LEFT HALVES (last column = centre line)
   and mirrored, which keeps every design perfectly symmetric.
   Sprites are pre-rendered to off-screen canvases per pixel
   scale and cached.
   ========================================================= */
(function () {
  'use strict';

  /* ---------- helpers ---------- */
  function sym(rows) {
    const w = Math.max(...rows.map((r) => r.length));
    return rows.map((r) => {
      r = r.padStart(w, '.');
      return r + r.slice(0, -1).split('').reverse().join('');
    });
  }

  function renderMap(rows, pal, unit, opts) {
    opts = opts || {};
    const h = rows.length;
    const w = Math.max(...rows.map((r) => r.length));
    const c = document.createElement('canvas');
    c.width = w * unit;
    c.height = h * unit;
    const g = c.getContext('2d');
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const col = opts.solid || pal[ch];
        if (!col) continue;
        g.fillStyle = col;
        g.fillRect(x * unit, y * unit, unit, unit);
      }
    }
    c.pw = w; // width in sprite pixels
    c.ph = h;
    return c;
  }

  /* ---------- player ship tiers (face up) ---------- */
  const SHIP_PAL = {
    w: '#ffffff', c: '#3ef2ff', l: '#9ff8ff', t: '#14b8a6', b: '#3b5bdb', B: '#1e2f8a',
    g: '#b8bfd6', G: '#6b7290', k: '#0b0b1a', o: '#ff9a3c', y: '#ffe066', Y: '#d99a1e',
    m: '#ff4fa3', M: '#a3127a', p: '#b05cff', r: '#ff3b4f',
  };

  const SHIPS = [
    { // MK I — basic arrow
      name: 'MK I', title: 'SCOUT',
      half: [
        '......c', '......b', '.....bg', '.....bc', '.....bg', '....bgk', '....bkl', '....bkl',
        '...bgkt', '...bgkc', '..bggkc', '..bgggk', '.bgggbb', 'bggbbgg', 'c..bk..',
      ],
      engines: [0], barrelY: 6,
    },
    { // MK II — double-cannon wings
      name: 'MK II', title: 'STRIKER',
      half: [
        '.........k', '........kb', '........bl', '.......kbl', '.......bbc', 'k.....kbbb',
        'bk...kbbbB', 'bbk.kbbBbb', 'bbbkbbbBcb', 'gbbbbbbBbb', 'kbbbbbBbbB', 'k.o..o.kBk',
      ],
      engines: [-4, 4, -1, 1], barrelY: 5,
    },
    { // MK III — advanced, raised wing cannons
      name: 'MK III', title: 'VANGUARD',
      half: [
        '..........g', '.........gb', 'o........gc', 'g........gb', 'g.....o.wgg', 'gk....g.ggG',
        'gc....gwgbb', 'gg...gggbcc', 'Ggg.ggGgbcc', 'GgggggGgbbb', '.GgggGGggbb', '..Gg.GgggGg',
        '......GgGGg',
      ],
      engines: [-2, 2, -4, 4], barrelY: 5,
    },
    { // MK IV — heavy magenta destroyer
      name: 'MK IV', title: 'DESTROYER',
      half: [
        '...........m', '..........mw', '..........ml', 'm.........mc', 'm......m.mMc', 'mk.....mmmMm',
        'mm....mmyMmm', 'Mmm..mmmmMlm', 'MmmmmmmMmMcc', 'kMmmmmmMmmcc', '.kMmmyMMmmMm', '..kMmmMcmmMm',
        '...kMMMcMmMk',
      ],
      engines: [-5, 5, -2, 2], barrelY: 5,
    },
    { // MK V — golden galaxy flagship
      name: 'MK V', title: 'GALAXY',
      half: [
        '............y', '...........yw', '...........yl', 'y..........yc', 'yy.......y.yc', 'wyy......yyyw',
        'ywyy....yywyy', '.ywyy..yyoyyy', '..ywyyyyyoyly', '..yywyyyyyycl', '...yywwyyyycc', '....yyyyoyyyy',
        '.....yyyyoyoy', '......c.yyyky',
      ],
      engines: [-6, 6, -3, 3, 0], barrelY: 6,
    },
  ];
  SHIPS.forEach((s) => { s.rows = sym(s.half); s.w = s.rows[0].length; s.h = s.rows.length; });

  /* ---------- upgrade parts (attached to any tier) ---------- */
  const PARTS = {
    barrel: { rows: ['cc', 'ww', 'gg', 'gG', 'gG', 'GG', 'kk'], pal: SHIP_PAL },
    pod: { rows: ['.o.', 'gwg', 'gcg', 'GcG', 'GgG', 'GbG', 'G.G'], pal: SHIP_PAL },
    laser: { rows: ['.l.', 'lwl', 'cwc', 'cwc', 'bcb', 'bcb', 'BbB', 'kBk'], pal: SHIP_PAL },
    plate: { rows: ['YyY', 'yYy', 'YyY', 'yYy'], pal: SHIP_PAL },
    wing: {
      rows: sym(['m.....', 'mm....', 'pmm...', 'ppmm..', '.ppmm.', '..ppm.', '...pp.']),
      pal: SHIP_PAL,
    },
  };

  /* ---------- enemies (face down) ---------- */
  const ENEMY_SHAPES = {
    scout: sym(['3....', '31...', '311.2', '.1112', '..124', '...12', '....1']),
    fighter: sym(['1.....', '1..222', '11.214', '.11222', '..1111', '.12.11', '12..3.', '1.....']),
    heavy: sym(['...3333', '.331111', '3112222', '3121111', '3121441', '3122221', '.311111', '..3.312', '..3..31', '...5..3']),
    elite: sym(['2......', '21.....', '211..12', '.2111.1', '..21114', '...2115', '..21.11', '.21...1', '21.....']),
    saucer: sym(['....333', '...3444', '..32444', '3322222', '1111111', '.151515', '..11111', '...3.3.']),
  };

  // per-sector enemy palettes: 1 primary, 2 secondary, 3 dark, 4 cockpit, 5 light
  const ENEMY_PAL = [
    { 1: '#ff4f6e', 2: '#b0204a', 3: '#4a0c22', 4: '#ffe066', 5: '#ffffff' },
    { 1: '#ff9a3c', 2: '#b5541c', 3: '#4a1d08', 4: '#3ef2ff', 5: '#fff1c4' },
    { 1: '#5dff8a', 2: '#1f9a55', 3: '#0b3d22', 4: '#ff4fa3', 5: '#e6ffe9' },
    { 1: '#b05cff', 2: '#6a2cc0', 3: '#24104a', 4: '#3ef2ff', 5: '#f0e0ff' },
    { 1: '#ffe066', 2: '#ff4f6e', 3: '#5a0c2a', 4: '#3ef2ff', 5: '#ffffff' },
  ];

  /* ---------- bosses (face down) ---------- */
  const BOSS_SHAPES = [
    sym([ // XYRAX — crab devourer
      '..33.........', '..313........', '.3113........', '.31113...3333', '..3113.311111', '...3113122222',
      '....311122444', '.....31122555', '....311111111', '...3111611116', '..311.311.111', '.311..31..311',
      '311...3...3.1', '11....6...6..',
    ]),
    sym([ // GRAVLOK — rock titan
      '......3333333', '....331111111', '...3112222222', '..31122333322', '..31223444444', '.311223455555',
      '3111223444444', '3112222333333', '3112111111111', '31.3112222222', '31..31166..66', '3...3.66...66',
      '.......6....6',
    ]),
    sym([ // QUEEN ZYTH — alien hive queen
      '3...........4', '13.........34', '113.......344', '2113.....3111', '22113...31222', '.221133311244',
      '..22111111455', '...2211112444', '..22.31112222', '.22..3.311111', '22...3.3.3111', '2....3.3..316',
      '...........66',
    ]),
    sym([ // UMBRAX — shadow manta
      '............3', '...........31', '..........312', '3........3122', '13......31224', '113...3311244',
      '2111333111245', '2221111112255', '.222221111111', '...22223311.1', '......2.3..66', '........3...6',
    ]),
    sym([ // OMEGA CORE — machine heart of the galaxy
      '........33333', '......3311111', '3....31222222', '13..312244444', '.133122445555', '..31224456666',
      '..31224456666', '.133122445555', '13..312244444', '3....31222222', '......3311111', '........33333',
      '..........6.6',
    ]),
  ];
  const BOSS_PAL = [
    { 1: '#ff4f6e', 2: '#c2264a', 3: '#3a0a1a', 4: '#ffe066', 5: '#ffffff', 6: '#ff9a3c' },
    { 1: '#c98a4b', 2: '#8a5226', 3: '#2e1808', 4: '#ff6a3c', 5: '#ffe066', 6: '#ff9a3c' },
    { 1: '#5dff8a', 2: '#1f9a55', 3: '#08301b', 4: '#ff4fa3', 5: '#ffffff', 6: '#b05cff' },
    { 1: '#8a5cff', 2: '#3d1f8a', 3: '#120826', 4: '#3ef2ff', 5: '#e8e6ff', 6: '#ff4fa3' },
    { 1: '#ffe066', 2: '#ff4f6e', 3: '#3a0a1a', 4: '#ffffff', 5: '#3ef2ff', 6: '#ff9a3c' },
  ];

  /* ---------- projectiles ---------- */
  const ROCKET = ['.w.', 'wcw', 'cbc', 'cbc', 'gBg', 'o.o'];
  const ROCKET_BIG = ['..w..', '.wcw.', '.ccc.', 'wcbcw', 'cbbbc', 'gbBbg', 'g.B.g', 'o...o'];
  const MISSILE = ['.y.', 'yry', 'rrr', 'r1r', '.r.'];
  const MISSILE_PAL = { y: '#ffe066', r: '#ff3b4f', 1: '#ffffff' };

  /* ---------- asteroids (procedural) ---------- */
  const ROCK_PAL = [
    ['#2a2340', '#4a3d6b', '#6b5a8e', '#9887b8'], // stage 1 violet-grey
    ['#3a1a0a', '#7a3a14', '#b5641e', '#ff9a3c'], // stage 2 molten
    ['#0d2a1e', '#1f5a3d', '#3c8f5f', '#7fd49a'], // stage 3 alien
    ['#120a24', '#2a1a4a', '#4a2f7a', '#7a5ab8'], // stage 4 dark
    ['#2a0a14', '#6b1a2a', '#b5384a', '#ffb45e'], // stage 5 core
  ];

  function makeRock(radius, palIdx, seed, unit) {
    let s = seed * 9301 + 49297;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const n = radius * 2 + 1;
    const pal = ROCK_PAL[palIdx % ROCK_PAL.length];
    const bumps = [];
    for (let i = 0; i < 7; i++) bumps.push(rnd() * 0.35);
    const craters = [];
    for (let i = 0; i < Math.max(1, radius / 3); i++) {
      craters.push({ x: (rnd() - 0.5) * radius, y: (rnd() - 0.5) * radius, r: 1 + rnd() * radius * 0.25 });
    }
    const rows = [];
    for (let y = 0; y < n; y++) {
      let row = '';
      for (let x = 0; x < n; x++) {
        const dx = x - radius, dy = y - radius;
        const d = Math.hypot(dx, dy);
        const a = (Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2) * 7;
        const i0 = Math.floor(a) % 7, i1 = (i0 + 1) % 7, f = a - Math.floor(a);
        const edge = radius * (0.78 + bumps[i0] * (1 - f) + bumps[i1] * f);
        if (d > edge) { row += '.'; continue; }
        if (d > edge - 1) { row += '0'; continue; }
        // light from top-left
        const lit = (-dx - dy) / (radius * 1.4) + 0.2;
        let shade = lit > 0.45 ? 3 : lit > 0 ? 2 : 1;
        for (const c of craters) {
          if (Math.hypot(dx - c.x, dy - c.y) < c.r) shade = Math.max(0, shade - 1);
        }
        row += String(shade);
      }
      rows.push(row);
    }
    return renderMap(rows, { 0: pal[0], 1: pal[1], 2: pal[2], 3: pal[3] }, unit);
  }

  /* ---------- cache ---------- */
  const cache = new Map();
  function cached(key, fn) {
    let c = cache.get(key);
    if (!c) { c = fn(); cache.set(key, c); }
    return c;
  }

  window.TS = window.TS || {};
  TS.Sprites = {
    SHIPS,
    SHIP_PAL,
    ENEMY_SHAPES,
    clear() { cache.clear(); },

    ship(tier, unit, white) {
      const s = SHIPS[Math.min(tier, SHIPS.length - 1)];
      return cached(`ship${tier}:${unit}:${white ? 1 : 0}`, () => renderMap(s.rows, SHIP_PAL, unit, white ? { solid: '#ffffff' } : null));
    },
    shipGlow(tier, unit, color) {
      const s = SHIPS[Math.min(tier, SHIPS.length - 1)];
      return cached(`shipglow${tier}:${unit}:${color}`, () => renderMap(s.rows, SHIP_PAL, unit, { solid: color }));
    },
    part(name, unit) {
      const p = PARTS[name];
      return cached(`part${name}:${unit}`, () => renderMap(p.rows, p.pal, unit));
    },
    enemy(type, stage, unit, white) {
      return cached(`en${type}:${stage}:${unit}:${white ? 1 : 0}`, () =>
        renderMap(ENEMY_SHAPES[type], ENEMY_PAL[stage % 5], unit, white ? { solid: '#ffffff' } : null));
    },
    boss(idx, unit, white) {
      return cached(`boss${idx}:${unit}:${white ? 1 : 0}`, () =>
        renderMap(BOSS_SHAPES[idx % 5], BOSS_PAL[idx % 5], unit, white ? { solid: '#ffffff' } : null));
    },
    rock(radius, stage, seed, unit) {
      return cached(`rock${radius}:${stage}:${seed}:${unit}`, () => makeRock(radius, stage, seed, unit));
    },
    rocket(unit, big) {
      return cached(`rocket${unit}:${big ? 1 : 0}`, () => renderMap(big ? ROCKET_BIG : ROCKET, SHIP_PAL, unit));
    },
    missile(unit) {
      return cached(`missile${unit}`, () => renderMap(MISSILE, MISSILE_PAL, unit));
    },
    enemyPalette(stage) { return ENEMY_PAL[stage % 5]; },
    bossPalette(idx) { return BOSS_PAL[idx % 5]; },
    rockPalette(stage) { return ROCK_PAL[stage % 5]; },
  };
})();
