/* =========================================================
   Campaign data: sectors, per-level difficulty, bosses and
   power-ups. Pure data + small pure functions.
   ========================================================= */
(function () {
  'use strict';

  const LEVELS_PER_STAGE = 5;

  const STAGES = [
    { name: 'OUTER SPACE', desc: 'Scout patrols and drifting rock. Learn the basics.', boss: 'XYRAX', tint: [20, 40, 110] },
    { name: 'METEOR ZONE', desc: 'Dense asteroid fields. Faster hostiles.', boss: 'GRAVLOK', tint: [110, 50, 10] },
    { name: 'ALIEN TERRITORY', desc: 'Advanced alien ships with aggressive attacks.', boss: 'QUEEN ZYTH', tint: [10, 90, 50] },
    { name: 'DARK NEBULA', desc: 'Reduced visibility. Elite squadrons lurk.', boss: 'UMBRAX', tint: [60, 20, 110] },
    { name: 'GALACTIC CORE', desc: 'The heart of the galaxy. Only legends return.', boss: 'OMEGA CORE', tint: [120, 20, 50] },
  ];

  /* Enemy archetypes. hp is in damage units (a basic rocket deals 2). */
  const ENEMIES = {
    scout:   { hp: 2, speed: 1.25, move: 'straight', points: 100, wordAdj: -1 },
    fighter: { hp: 2, speed: 1.0,  move: 'sine',     points: 150, wordAdj: 0 },
    saucer:  { hp: 2, speed: 1.0,  move: 'zigzag',   points: 175, wordAdj: 0 },
    heavy:   { hp: 4, speed: 0.68, move: 'straight', points: 300, wordAdj: 1 },
    elite:   { hp: 2, speed: 1.4,  move: 'sine',     points: 250, wordAdj: 0, shoots: true },
  };

  const ROCKS = {
    small:  { r: 4,  hp: 2, speed: 1.2, points: 50,  wordAdj: -1 },
    medium: { r: 7,  hp: 2, speed: 1.0, points: 100, wordAdj: 0 },
    large:  { r: 10, hp: 4, speed: 0.8, points: 200, wordAdj: 1 },
  };

  // [stage index] → weights per enemy type (levelInStage gates the tougher ones)
  const ENEMY_MIX = [
    (i) => ({ scout: 5, fighter: 3, heavy: i >= 2 ? 1 : 0 }),
    (i) => ({ scout: 3, fighter: 4, heavy: 2, elite: i >= 2 ? 1 : 0 }),
    () => ({ scout: 2, saucer: 4, heavy: 2, elite: 2 }),
    () => ({ scout: 2, saucer: 3, heavy: 3, elite: 3 }),
    () => ({ scout: 1, fighter: 2, saucer: 3, heavy: 3, elite: 4 }),
  ];

  /* Average word length: grows on every single level, from 3 letters at
     level 1 to about 8.5 at level 25, then more slowly in the endless loops. */
  function wordLength(level) {
    return level <= 25 ? 3 + (level - 1) * 0.23 : Math.min(10, 8.52 + (level - 25) * 0.06);
  }

  /**
   * Bosses. phases[]: hp (damage units), attack interval (s) and the
   * attack pool for that phase. Attack kinds handled by the engine:
   * missiles, summon, swarm, rocks, teleport, barrage.
   */
  const BOSSES = [
    {
      name: 'XYRAX THE DEVOURER', speed: 60,
      phases: [
        { hp: 8, every: 5.0, attacks: ['missiles'] },
        { hp: 8, every: 4.2, attacks: ['missiles', 'summon'] },
        { hp: 10, every: 3.4, attacks: ['missiles', 'summon', 'missiles'] },
      ],
    },
    {
      name: 'GRAVLOK THE MOUNTAIN', speed: 45,
      phases: [
        { hp: 10, every: 4.6, attacks: ['rocks'] },
        { hp: 10, every: 4.0, attacks: ['rocks', 'missiles'] },
        { hp: 12, every: 3.4, attacks: ['rocks', 'summon', 'rocks'] },
      ],
    },
    {
      name: 'QUEEN ZYTH', speed: 80,
      phases: [
        { hp: 10, every: 4.4, attacks: ['summon', 'missiles'] },
        { hp: 12, every: 3.8, attacks: ['swarm', 'missiles'] },
        { hp: 14, every: 3.2, attacks: ['swarm', 'missiles', 'summon'] },
      ],
    },
    {
      name: 'UMBRAX, SHADOW OF THE VOID', speed: 70,
      phases: [
        { hp: 12, every: 4.2, attacks: ['missiles', 'teleport'] },
        { hp: 14, every: 3.6, attacks: ['teleport', 'summon', 'missiles'] },
        { hp: 16, every: 3.0, attacks: ['teleport', 'missiles', 'rocks'] },
      ],
    },
    {
      name: 'OMEGA CORE', speed: 90,
      phases: [
        { hp: 10, every: 4.6, attacks: ['missiles', 'summon'] },
        { hp: 12, every: 4.2, attacks: ['rocks', 'missiles'] },
        { hp: 12, every: 3.8, attacks: ['summon', 'teleport', 'missiles'] },
        { hp: 14, every: 3.9, attacks: ['barrage', 'summon', 'teleport', 'rocks'] },
      ],
    },
  ];

  /* Power-ups. rarity: 0 common · 1 rare · 2 epic · 3 legendary.
     kind 'weapon' = firing pattern (only one at a time), 'mod' = stacks. */
  const POWERUPS = {
    double:   { name: 'DOUBLE SHOT',  icon: '2X', rarity: 0, kind: 'weapon', dur: 20, color: '#3ef2ff', toast: 'WEAPON UPGRADED!' },
    shield:   { name: 'SHIELD',       icon: 'SH', rarity: 0, kind: 'mod',    dur: 14, color: '#5dff8a', toast: 'SHIELD ONLINE!' },
    triple:   { name: 'TRIPLE SHOT',  icon: '3X', rarity: 1, kind: 'weapon', dur: 18, color: '#4d7cff', toast: 'TRIPLE SHOT ACTIVATED!' },
    rapid:    { name: 'RAPID FIRE',   icon: 'RF', rarity: 1, kind: 'mod',    dur: 18, color: '#b05cff', toast: 'RAPID FIRE!' },
    spread:   { name: 'SPREAD SHOT',  icon: 'SP', rarity: 2, kind: 'weapon', dur: 15, color: '#ff9a3c', toast: 'SPREAD SHOT ACTIVATED!' },
    mega:     { name: 'MEGA SHIP',    icon: 'MG', rarity: 2, kind: 'mod',    dur: Infinity, color: '#ffe066', toast: 'SHIP EVOLUTION!' },
    laser:    { name: 'LASER CANNON', icon: 'LZ', rarity: 2, kind: 'weapon', dur: 12, color: '#ff4fa3', toast: 'LASER CANNON ONLINE!' },
    ultimate: { name: 'ULTIMATE',     icon: 'UL', rarity: 3, kind: 'weapon', dur: 11, color: '#ffffff', toast: 'ULTIMATE MODE!' },
  };
  const RARITY = [
    { name: 'COMMON', weight: 56, glow: '#3ef2ff' },
    { name: 'RARE', weight: 28, glow: '#4d7cff' },
    { name: 'EPIC', weight: 13, glow: '#ff9a3c' },
    { name: 'LEGENDARY', weight: 3, glow: '#ffffff' },
  ];

  /** Weapon stats: rockets per word, damage on main target, extra side targets. */
  const WEAPONS = {
    single:   { label: 'SINGLE',   rockets: 1, dmg: 2, extra: 0, sideDmg: 0 },
    double:   { label: 'DOUBLE',   rockets: 2, dmg: 3, extra: 0, sideDmg: 0 },
    triple:   { label: 'TRIPLE',   rockets: 3, dmg: 3, extra: 2, sideDmg: 2 },
    spread:   { label: 'SPREAD',   rockets: 5, dmg: 2, extra: 4, sideDmg: 2 },
    laser:    { label: 'LASER',    rockets: 0, dmg: 4, extra: 0, sideDmg: 0 },
    ultimate: { label: 'ULTIMATE', rockets: 5, dmg: 4, extra: 4, sideDmg: 4 },
  };

  function stageOf(level) { return Math.floor((level - 1) / LEVELS_PER_STAGE); }
  function isBoss(level) { return level % LEVELS_PER_STAGE === 0; }

  /** Full config for a level. Difficulty jumps at every new sector. */
  function config(level) {
    const s = stageOf(level);               // 0,1,2… (keeps growing past 5)
    const theme = s % STAGES.length;        // visual theme loops
    const loop = Math.floor(s / STAGES.length);
    const i = (level - 1) % LEVELS_PER_STAGE; // 0..3 normal, 4 = boss
    const d = Math.min(s, 6) + loop * 0.5;  // effective difficulty step

    const len = wordLength(level);
    const words = { len, max: Math.ceil(len + 1.6), hard: level > 10 };
    // long words take longer to type, so ease the pace past 6 letters
    const ease = 1 + Math.max(0, wordLength(level) - 6) * 0.12;
    const fallTime = ease * Math.max(8, 17 - d * 1.4 - i * 0.35); // seconds to cross the field
    return {
      level, stage: s, theme, loop, indexInStage: i,
      boss: isBoss(level),
      bossIndex: theme,
      bossPace: 1.3, // stretches the gap between boss attacks
      bossHpMul: 1 + s * 0.05 + loop * 0.3,
      stageInfo: STAGES[theme],
      targets: Math.min(26, 8 + s * 2 + i * 2),
      spawnEvery: ease * Math.max(1.0, 2.7 - d * 0.25 - i * 0.1),
      maxAlive: Math.min(8, 3 + Math.floor(d * 0.6) + (i >= 2 ? 1 : 0)),
      fallTime,
      rockShare: theme === 1 ? 0.6 : 0.33,
      splitRocks: s >= 1,
      enemyMix: ENEMY_MIX[Math.min(s, ENEMY_MIX.length - 1)](i),
      words,
      missileWords: { min: 2 + Math.min(2, Math.floor(s / 2)), max: 3 + Math.min(2, Math.floor(s / 2)) },
      eliteShotEvery: Math.max(3.5, 7 - d * 0.6),
      powerupChance: 0.075,
      dark: theme === 3,
    };
  }

  function weighted(weights) {
    let total = 0;
    for (const k in weights) total += weights[k];
    let r = Math.random() * total;
    for (const k in weights) { r -= weights[k]; if (r <= 0) return k; }
    return Object.keys(weights)[0];
  }

  function rollPowerup(bonus) {
    // bonus shifts weight toward rarer drops (used for boss rewards)
    const w = RARITY.map((r, i) => r.weight * (bonus ? [0.4, 1, 2.2, 4][i] : 1));
    let total = w.reduce((a, b) => a + b, 0), r = Math.random() * total, rarity = 0;
    for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) { rarity = i; break; } }
    const pool = Object.keys(POWERUPS).filter((k) => POWERUPS[k].rarity === rarity);
    return pool[(Math.random() * pool.length) | 0];
  }

  window.TS = window.TS || {};
  TS.Levels = {
    LEVELS_PER_STAGE, STAGES, ENEMIES, ROCKS, BOSSES, POWERUPS, RARITY, WEAPONS,
    config, stageOf, isBoss, weighted, rollPowerup,
  };
})();
