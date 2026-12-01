/* =========================================================
   Game engine: entities, typing/targeting, weapons, power-ups,
   bosses, effects and rendering. DOM work is delegated to the
   `ui` object passed in; persistence is done via `hooks`.
   ========================================================= */
(function () {
  'use strict';

  const { Words, Audio, Sprites, Levels } = TS;
  const L = Levels;

  const MAX_HEALTH = 5;
  const FONT = '"Press Start 2P", ui-monospace, monospace';
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const TAU = Math.PI * 2;

  let nextId = 1;

  class Game {
    constructor(canvas, ui, hooks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.ui = ui;
      this.hooks = hooks || {};
      this.phase = 'idle';
      this.paused = false;
      this.tier = 0;
      this.run = null;
      this.targets = [];
      this.rockets = [];
      this.particles = [];
      this.rings = [];
      this.beams = [];
      this.bolts = [];
      this.popups = [];
      this.timers = [];
      this.dust = [];
      this.shake = 0;
      this.flash = 0;       // white screen flash
      this.hurt = 0;        // red damage vignette
      this.lock = null;
      this.clock = 0;
      this.last = performance.now();
      this.resize();
      window.addEventListener('resize', () => this.resize());
      requestAnimationFrame((t) => this.frame(t));
    }

    /* ======================= setup ======================= */
    /** Round to a whole device pixel (finer than a CSS pixel on sharp screens). */
    snap(v) { return Math.round(v * this.dpr) / this.dpr; }

    resize(force) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const view = this.ui.syncViewport(); // visible area, excluding a soft keyboard
      if (!view.w || !view.h) return;
      // resizing a canvas wipes it, so never do it for a no-op event
      if (force !== true && view.w === this.W && view.h === this.H && dpr === this.dpr) return;
      this.dpr = dpr;
      this.W = view.w;
      this.H = view.h;
      this.canvas.width = Math.round(this.W * dpr);
      this.canvas.height = Math.round(this.H * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.imageSmoothingEnabled = false;
      this.U = clamp(Math.round(Math.min(this.W, this.H * 1.2) / 260), 2, 4);
      this.fontPx = clamp(this.U * 3 + 2, 9, 14);
      this.ctx.font = `${this.fontPx}px ${FONT}`;
      this.charW = this.ctx.measureText('M').width || this.fontPx;
      this.updateArea();
    }

    updateArea() {
      const old = this.area && { ...this.area, shipX: this.shipX, shipY: this.shipY };
      const a = this.ui.playArea ? this.ui.playArea() : null;
      this.area = a || { left: 16, right: this.W - 16, top: 120, bottom: this.H - 110 };
      if (this.area.compact) this.area.top = Math.min(this.area.top, this.area.bottom - 90);
      else if (this.area.bottom - this.area.top < 200) this.area.top = Math.max(60, this.area.bottom - 260);
      const maxLen = this.cfg ? this.cfg.words.max + 2 : 8;
      const laneW = Math.max(110, this.charW * (maxLen + 2));
      this.laneCount = Math.max(2, Math.floor((this.area.right - this.area.left) / laneW));
      this.laneW = (this.area.right - this.area.left) / this.laneCount;
      this.shipX = (this.area.left + this.area.right) / 2;
      this.shipY = this.area.bottom - 34;
      if (old) this.remapTargets(old);
    }

    /** Keep everything in proportion when the battlefield is resized mid-level
        (keyboard opening, rotation), so nothing lands on the ship for free. */
    remapTargets(old) {
      const a = this.area;
      const line = this.shipY - 6, oldLine = old.shipY - 6;
      const kx = (a.right - a.left) / Math.max(1, old.right - old.left);
      const ky = (line - a.top) / Math.max(1, oldLine - old.top);
      if (kx === 1 && ky === 1 && a.top === old.top && a.left === old.left) return;
      const mx = (x) => a.left + (x - old.left) * kx;
      const my = (y) => a.top + (y - old.top) * ky;
      for (const t of this.targets) {
        t.x = mx(t.x);
        t.baseX = mx(t.baseX);
        if (t.slideX != null) t.slideX = mx(t.slideX);
        if (t.kind === 'boss') {
          t.cx = mx(t.cx);
          t.glide = mx(t.glide);
          const atHome = t.y >= t.homeY - 30;
          t.homeY = Math.max(a.top, this.ui.bossBarBottom()) + 16 + t.h / 2;
          t.y = atHome ? t.homeY : my(t.y);
          continue;
        }
        t.y = Math.min(my(t.y), line - t.h / 2 - 4);
        t.vx *= kx;
        t.vy *= ky;
        if (t.amp) t.amp = Math.min(t.amp, this.laneW * 0.22);
        if (t.lane != null) t.lane = clamp(Math.floor((t.baseX - a.left) / this.laneW), 0, this.laneCount - 1);
      }
      for (const r of this.rockets) { r.x = mx(r.x); r.y = my(r.y); }
    }

    laneX(i) { return this.area.left + this.laneW * (i + 0.5); }

    /* ======================= run / level flow ======================= */
    newRun(level, tier) {
      this.tier = tier || 0;
      this.run = {
        score: 0, health: MAX_HEALTH, enemies: 0, asteroids: 0,
        keys: 0, correct: 0, bestWpm: 0, words: 0, combo: 0,
        startLevel: level,
      };
      this.startLevel(level);
    }

    startLevel(level) {
      const cfg = (this.cfg = L.config(level));
      this.level = level;
      this.targets = [];
      this.rockets = [];
      this.beams = [];
      this.bolts = [];
      this.popups = [];
      this.timers = [];
      this.particles = [];
      this.rings = [];
      this.lock = null;
      this.boss = null;
      this.power = { weapon: null, mods: {} };
      this.formKey = '';
      this.morph = 0;
      this.aim = 0;
      this.lv = {
        kills: 0, spawnTimer: 1.2, time: 0, keys: 0, correct: 0, chars: [],
        startScore: this.run.score, startHealth: this.run.health, puSpawned: 0, damage: 0,
      };
      this.run.levelStartScore = this.run.score;
      this.run.levelStartHealth = this.run.health;
      this.paused = false;
      this.updateArea();
      this.ui.setStage(cfg.theme + 1);
      this.ui.bossBar(false);
      if (cfg.boss) {
        this.phase = 'warning';
        this.phaseT = 3.4;
        this.ui.bossWarning(true, L.BOSSES[cfg.bossIndex].name);
        Audio.play('warning');
        this.shake = 8;
      } else {
        this.phase = 'intro';
        this.phaseT = 2.0;
        this.ui.banner(`SECTOR ${cfg.stage + 1} · ${cfg.stageInfo.name}`, `LEVEL ${level}`, `DESTROY ${cfg.targets} TARGETS`);
        Audio.play('level');
      }
    }

    restartLevel() {
      // restore the run to how it was when this level began
      this.run.score = this.run.levelStartScore;
      this.run.health = this.run.levelStartHealth;
      this.startLevel(this.level);
    }

    stop() {
      this.phase = 'idle';
      this.targets = [];
      this.rockets = [];
      this.particles = [];
      this.rings = [];
      this.beams = [];
      this.popups = [];
      this.timers = [];
      this.lock = null;
      this.ui.bossBar(false);
      this.ui.bossWarning(false);
    }

    get playing() {
      return ['intro', 'play', 'clear', 'bossEnter', 'bossFight', 'warning'].includes(this.phase);
    }
    get typingEnabled() {
      return !this.paused && ['play', 'bossFight', 'bossEnter', 'intro'].includes(this.phase);
    }

    /* ======================= typing ======================= */
    targetable(t) {
      return !t.dead && t.word && !t.invuln && t.hp - t.pending > 0.001 && t.y < this.H;
    }

    handleChar(ch) {
      if (!this.typingEnabled) return;
      ch = ch.toLowerCase();
      if (!/^[a-z]$/.test(ch)) return;
      this.run.keys++;
      this.lv.keys++;

      if (this.lock && !this.targetable(this.lock)) this.dropLock();

      if (!this.lock) {
        const cands = this.targets.filter((t) => this.targetable(t) && t.word[0] === ch);
        if (!cands.length) return this.miss();
        // prefer missiles (most urgent), then whatever is closest to the ship
        cands.sort((a, b) => (b.kind === 'missile') - (a.kind === 'missile') || b.y - a.y);
        this.lock = cands[0];
        this.lock.typed = 1;
        Audio.play('lock');
      } else if (this.lock.word[this.lock.typed] === ch) {
        this.lock.typed++;
      } else {
        return this.miss();
      }
      this.hit();
      if (this.lock.typed >= this.lock.word.length) this.fire(this.lock);
    }

    hit() {
      this.run.correct++;
      this.lv.correct++;
      this.lv.chars.push(this.clock);
      Audio.play('type');
      if (this.power.mods.rapid && this.lock) this.fireBolt(this.lock);
    }

    miss() {
      this.run.combo = 0;
      Audio.play('error');
      this.ui.typingError();
    }

    handleBackspace() {
      if (!this.typingEnabled || !this.lock) return;
      this.lock.typed--;
      if (this.lock.typed <= 0) this.dropLock();
    }

    handleEscape() {
      if (!this.typingEnabled) return;
      if (this.lock) { this.dropLock(); Audio.play('click'); }
    }

    dropLock() {
      if (this.lock) this.lock.typed = 0;
      this.lock = null;
    }

    usedLetters(except) {
      const s = new Set();
      for (const t of this.targets) if (!t.dead && t.word && t !== except && t.hp - t.pending > 0) s.add(t.word[0]);
      return s;
    }

    wordFor(kind, adj, except) {
      const w = this.cfg.words;
      const spread = Math.min(0.8, (w.len - 3) * 0.4); // variety around the level's average
      let len = w.len + rand(-spread, spread);
      if (kind === 'missile') len = rand(this.cfg.missileWords.min, this.cfg.missileWords.max);
      else if (kind === 'powerup') len = Math.max(3, w.len - 0.5);
      else if (kind === 'boss') len = Math.min(11, w.len + 0.4 + (this.boss ? this.boss.phaseIdx : 0) * 0.35);
      else len = Math.max(3, len + adj * 0.8);
      return Words.pick(len, this.usedLetters(except), kind !== 'missile' && w.hard);
    }

    /* ======================= weapons ======================= */
    weaponId() { return this.power.weapon ? this.power.weapon.id : 'single'; }

    fire(t) {
      const run = this.run;
      const wpn = L.WEAPONS[this.weaponId()];
      const mega = !!this.power.mods.mega;
      const dmg = wpn.dmg + (mega ? 1 : 0);
      const len = t.word.length;

      run.words++;
      run.combo++;
      const mult = this.comboMult();
      this.addScore(len * 10 * mult, t.x, t.y - 20, mult > 1 ? `x${mult}` : '');

      t.pending += dmg;
      this.lock = null;
      t.typed = 0;
      if (t.hp - t.pending > 0.001) t.word = this.wordFor(t.kind, t.wordAdj || 0, t);

      // side targets for multi-shot weapons
      const sides = [];
      if (wpn.extra) {
        const others = this.targets
          .filter((o) => o !== t && this.targetable(o))
          .sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y))
          .slice(0, wpn.extra);
        for (const o of others) {
          o.pending += wpn.sideDmg;
          if (o.hp - o.pending <= 0.001 && this.lock === o) this.dropLock();
          sides.push(o);
        }
      }

      const muzzles = this.muzzles();
      if (this.weaponId() === 'laser') {
        this.fireLaser(t, dmg);
        return;
      }

      Audio.play('shoot');
      const speedMul = this.power.mods.rapid ? 2.1 : 1;
      if (this.weaponId() === 'double') {
        this.launch(muzzles[0], t, dmg / 2, -0.25, speedMul);
        this.launch(muzzles[muzzles.length - 1], t, dmg / 2, 0.25, speedMul);
      } else {
        this.launch(muzzles[Math.floor(muzzles.length / 2)], t, dmg, 0, speedMul);
        const n = wpn.rockets - 1;
        for (let k = 0; k < n; k++) {
          const side = k % 2 === 0 ? -1 : 1;
          const spreadA = (Math.floor(k / 2) + 1) * (this.weaponId() === 'triple' ? 0.55 : 0.4) * side;
          const m = side < 0 ? muzzles[0] : muzzles[muzzles.length - 1];
          const o = sides[k];
          this.launch(m, o || null, o ? wpn.sideDmg : 0, spreadA, speedMul);
        }
      }
      if (this.weaponId() === 'ultimate') {
        this.shake = Math.max(this.shake, 4);
        this.ring(this.shipX, this.shipY, '#ffffff', 50);
      }
    }

    comboMult() { return Math.min(4, 1 + Math.floor(this.run.combo / 6)); }

    muzzles() {
      const sp = Sprites.SHIPS[this.tier];
      const u = this.shipUnit();
      const top = this.shipY - (sp.h * u) / 2;
      const w = this.weaponId();
      const half = (sp.w * u) / 2;
      if (w === 'double') return [{ x: this.shipX - half * 0.55, y: top + 6 * u }, { x: this.shipX + half * 0.55, y: top + 6 * u }];
      if (w === 'triple' || w === 'spread' || w === 'ultimate') {
        return [{ x: this.shipX - half * 0.7, y: top + 6 * u }, { x: this.shipX, y: top }, { x: this.shipX + half * 0.7, y: top + 6 * u }];
      }
      return [{ x: this.shipX, y: top }];
    }

    launch(from, target, dmg, angle, speedMul) {
      const a = -Math.PI / 2 + angle + this.aim * 0.6;
      const speed = 620 * speedMul * (this.H / 800 + 0.4);
      this.rockets.push({
        x: from.x, y: from.y, vx: Math.cos(a) * speed * 0.55, vy: Math.sin(a) * speed * 0.55,
        speed, target, dmg, age: 0, big: !!this.power.mods.mega || this.weaponId() === 'ultimate',
        lastX: target ? target.x : from.x, lastY: target ? target.y : -100, trail: 0,
      });
    }

    fireLaser(t, dmg) {
      Audio.play('laser');
      const m = this.muzzles()[0];
      this.beams.push({ x0: m.x, y0: m.y, target: t, x1: t.x, y1: t.y, life: 0.35, max: 0.35 });
      this.shake = Math.max(this.shake, 3);
      this.applyDamage(t, dmg);
    }

    fireBolt(t) {
      const m = this.muzzles();
      const from = m[(Math.random() * m.length) | 0];
      this.bolts.push({ x: from.x, y: from.y, tx: t.x, ty: t.y, life: 0.18, max: 0.18 });
      Audio.play('bolt');
    }

    /* ======================= power-ups ======================= */
    collectPowerup(id) {
      const def = L.POWERUPS[id];
      Audio.play('powerup', def.rarity);
      this.addScore(50 * (def.rarity + 1), this.shipX, this.shipY - 60, def.name);
      if (def.kind === 'weapon') {
        const cur = this.power.weapon;
        if (cur && cur.id === 'ultimate' && id !== 'ultimate') {
          this.addScore(250, this.shipX, this.shipY - 90, 'BONUS');
          this.ui.toast('ULTIMATE HOLDS!', '#ffffff', `+250 · ${def.name}`);
          return;
        }
        this.power.weapon = { id, t: def.dur, dur: def.dur };
      } else {
        this.power.mods[id] = { t: def.dur, dur: def.dur };
        if (id === 'shield') Audio.play('shield');
      }
      this.ui.toast(def.toast, def.color, `${def.name} · ${L.RARITY[def.rarity].name}`);
      this.ring(this.shipX, this.shipY, def.color, 80);
      this.burst(this.shipX, this.shipY, [def.color, '#ffffff'], 30, 260);
    }

    updatePower(dt) {
      const p = this.power;
      if (p.weapon) {
        p.weapon.t -= dt;
        if (p.weapon.t <= 0) {
          this.ui.toast(`${L.POWERUPS[p.weapon.id].name} EXPIRED`, '#8a84b8', 'Weapon reverted', true);
          Audio.play('expire');
          p.weapon = null;
        }
      }
      for (const k of Object.keys(p.mods)) {
        p.mods[k].t -= dt;
        if (p.mods[k].t <= 0) {
          delete p.mods[k];
          this.ui.toast(`${L.POWERUPS[k].name} EXPIRED`, '#8a84b8', '', true);
          Audio.play('expire');
        }
      }
      const key = [this.tier, this.weaponId(), ...Object.keys(p.mods).sort()].join('|');
      if (key !== this.formKey) {
        if (this.formKey) this.morph = 0.6;
        this.formKey = key;
      }
    }

    shipUnit() { return this.power && this.power.mods.mega ? Math.round(this.U * 1.5) : this.U; }

    /* ======================= spawning ======================= */
    pickLane() {
      const clearance = new Array(this.laneCount).fill(Infinity);
      const ahead = new Array(this.laneCount).fill(null);
      for (const t of this.targets) {
        if (t.dead || t.lane == null) continue;
        if (t.y < clearance[t.lane]) { clearance[t.lane] = t.y; ahead[t.lane] = t; }
      }
      const minGap = this.area.top + 70 + this.fontPx * 2;
      const free = [];
      for (let i = 0; i < this.laneCount; i++) if (clearance[i] > minGap) free.push(i);
      if (!free.length) return null;
      // prefer the emptiest lanes
      free.sort((a, b) => clearance[b] - clearance[a]);
      const pool = free.slice(0, Math.max(1, Math.ceil(free.length / 2)));
      const lane = pool[(Math.random() * pool.length) | 0];
      return { lane, ahead: ahead[lane] };
    }

    baseSpeed() { return (this.area.bottom - this.area.top + 60) / this.cfg.fallTime; }

    spawnThreat() {
      const slot = this.pickLane();
      if (!slot) return false;
      const isRock = Math.random() < this.cfg.rockShare;
      let t;
      if (isRock) {
        const size = L.weighted(this.cfg.stage >= 1 ? { small: 3, medium: 4, large: 3 } : { small: 4, medium: 4, large: 1 });
        t = this.makeRock(size, this.laneX(slot.lane), this.area.top - 40);
      } else {
        const type = L.weighted(this.cfg.enemyMix);
        t = this.makeEnemy(type, this.laneX(slot.lane), this.area.top - 40);
      }
      t.lane = slot.lane;
      t.countable = true;
      if (slot.ahead && !slot.ahead.dead) t.vy = Math.min(t.vy, slot.ahead.vy);
      this.targets.push(t);
      return true;
    }

    baseEntity(kind, x, y) {
      return {
        id: nextId++, kind, x, y, baseX: x, vx: 0, vy: 0, t: rand(0, 10), typed: 0, pending: 0,
        age: 0, bank: 0, amp: 0, freq: 1, slideX: null, flash: 0, dead: false, lane: null, countable: false, invuln: 0,
      };
    }

    makeEnemy(type, x, y) {
      const def = L.ENEMIES[type];
      const e = this.baseEntity('enemy', x, y);
      e.type = type;
      e.sprite = Sprites.enemy(type, this.cfg.theme, this.U);
      e.white = Sprites.enemy(type, this.cfg.theme, this.U, true);
      e.w = e.sprite.width; e.h = e.sprite.height;
      e.hp = e.maxHp = def.hp;
      e.vy = this.baseSpeed() * def.speed * rand(0.92, 1.08);
      e.move = def.move;
      e.amp = Math.min(this.laneW * 0.22, def.move === 'straight' ? 9 : 40);
      e.freq = rand(1.2, 2.0);
      e.points = def.points;
      e.wordAdj = def.wordAdj;
      e.shoots = def.shoots && this.cfg.stage >= 1;
      e.shotT = rand(1.5, this.cfg.eliteShotEvery);
      e.word = this.wordFor('enemy', def.wordAdj);
      return e;
    }

    makeRock(size, x, y, fragment) {
      const def = L.ROCKS[size];
      const r = this.baseEntity('rock', x, y);
      r.size = size;
      r.sprite = Sprites.rock(def.r, this.cfg.theme, (Math.random() * 6) | 0, this.U);
      r.w = r.sprite.width; r.h = r.sprite.height;
      r.hp = r.maxHp = def.hp;
      r.vy = this.baseSpeed() * def.speed * rand(0.9, 1.15) * (this.cfg.theme === 1 ? 1.1 : 1);
      r.rot = rand(0, TAU);
      r.spin = rand(0.25, 1.1) * (Math.random() < 0.5 ? -1 : 1) * (7 / def.r); // big rocks tumble slowly
      r.amp = rand(2, 7);
      r.freq = rand(0.5, 0.9);
      r.popIn = !!fragment;
      r.points = def.points;
      r.wordAdj = def.wordAdj;
      r.move = 'straight';
      r.word = this.wordFor('rock', fragment ? -1 : def.wordAdj);
      return r;
    }

    makeMissile(x, y) {
      const m = this.baseEntity('missile', x, y);
      m.sprite = Sprites.missile(this.U);
      m.w = m.sprite.width; m.h = m.sprite.height;
      m.hp = m.maxHp = 1;
      m.vx = rand(-0.4, 0.4) * this.baseSpeed();
      m.vy = 0.5 * this.baseSpeed();
      m.popIn = true;
      m.move = 'direct';
      m.points = 25;
      m.word = this.wordFor('missile');
      return m;
    }

    spawnPowerup(id, x, y) {
      const def = L.POWERUPS[id];
      const p = this.baseEntity('powerup', x, y);
      p.pid = id;
      p.def = def;
      p.w = 13 * this.U; p.h = 9 * this.U;
      p.hp = p.maxHp = 0.5;
      p.vy = this.baseSpeed() * 0.55;
      p.move = 'sine';
      p.amp = Math.min(30, this.laneW * 0.2);
      p.freq = 1.4;
      p.points = 0;
      p.word = this.wordFor('powerup');
      this.targets.push(p);
      this.lv.puSpawned++;
      return p;
    }

    maybeSpawnPowerup() {
      if (this.targets.some((t) => t.kind === 'powerup' && !t.dead)) return;
      const chance = this.lv.puSpawned === 0 && this.lv.kills >= 2 ? 0.22 : this.cfg.powerupChance;
      if (Math.random() > chance) return;
      const slot = this.pickLane();
      if (!slot) return;
      const p = this.spawnPowerup(L.rollPowerup(false), this.laneX(slot.lane), this.area.top - 30);
      p.lane = slot.lane;
    }

    /* ======================= boss ======================= */
    spawnBoss() {
      const def = L.BOSSES[this.cfg.bossIndex];
      const u = this.U * 2;
      const b = this.baseEntity('boss', (this.area.left + this.area.right) / 2, this.area.top - 120);
      b.def = def;
      b.sprite = Sprites.boss(this.cfg.bossIndex, u);
      b.white = Sprites.boss(this.cfg.bossIndex, u, true);
      b.w = b.sprite.width; b.h = b.sprite.height;
      b.phaseIdx = 0;
      b.phases = def.phases.map((p) => Math.round(p.hp * this.cfg.bossHpMul));
      b.hp = b.maxHp = b.phases[0];
      this.ui.bossBar(true, def.name, 1, def.phases.length, 1);
      // sit just below the boss health bar
      const barBottom = this.ui.bossBarBottom ? this.ui.bossBarBottom() : this.area.top;
      b.homeY = Math.max(this.area.top, barBottom) + 16 + b.h / 2;
      b.cx = b.x;
      b.vx = b.vy = b.sway = b.ramp = b.pace = b.blink = 0;
      b.glide = b.x;
      b.attackT = 3;
      b.attackIdx = 0;
      b.points = 5000;
      this.boss = b;
      b.word = this.wordFor('boss', 0, b); // shown while it flies in
      this.targets.push(b);
    }

    bossTotalHp() {
      const b = this.boss;
      let left = b.hp, total = 0;
      b.phases.forEach((h, i) => { total += h; if (i > b.phaseIdx) left += h; });
      return clamp(left / total, 0, 1);
    }

    updateBoss(dt) {
      const b = this.boss;
      if (!b || b.dead) return;
      b.blink = Math.max(0, b.blink - dt);
      this.moveBoss(b, dt);
      if (this.phase === 'bossEnter' && b.homeY - b.y < 6) {
        this.phase = 'bossFight';
        if (!b.word && !b.invuln) b.word = this.wordFor('boss', 0, b);
      }
      if (this.phase !== 'bossFight') return;

      if (b.invuln > 0) {
        b.invuln -= dt;
        if (b.invuln <= 0) { b.invuln = 0; if (!b.word || b.hp - b.pending <= 0) b.word = this.wordFor('boss', 0, b); }
        return;
      }

      b.attackT -= dt;
      if (b.attackT <= 0) {
        const ph = b.def.phases[b.phaseIdx];
        b.attackT = ph.every * this.cfg.bossPace * rand(0.85, 1.15);
        const kind = ph.attacks[b.attackIdx++ % ph.attacks.length];
        const threats = this.targets.filter((t) => !t.dead && t.kind !== 'boss' && t.kind !== 'powerup').length;
        if (threats < 4 + Math.min(3, this.cfg.stage)) this.bossAttack(kind);
      }
    }

    /** The boss follows a moving goal on a damped spring. Phase changes, dashes
        and resizes only move the goal, so its path never jumps. */
    moveBoss(b, dt) {
      const a = this.area;
      const mid = (a.left + a.right) / 2;
      const half = Math.max(0, (a.right - a.left) / 2 - b.w / 2 - 10);
      const fighting = this.phase === 'bossFight';
      const reach = Math.min(half, 160 + b.phaseIdx * 40);
      const pace = (b.def.speed / Math.max(half, 1)) * (1 + b.phaseIdx * 0.25);
      b.ramp += ((fighting ? 1 : 0) - b.ramp) * Math.min(1, dt * 1.2);
      b.pace += (pace - b.pace) * Math.min(1, dt * 1.5);
      b.sway += b.pace * b.ramp * dt; // accumulated, so a new pace continues smoothly
      b.glide += (clamp(b.cx, mid - half, mid + half) - b.glide) * Math.min(1, dt * 1.8); // dashes ease off
      let gx = fighting ? b.glide + Math.sin(b.sway) * reach : b.x;
      gx = clamp(gx, mid - half, mid + half);
      const gy = b.homeY + (Math.sin(b.t * 1.3) * 6 + Math.sin(b.sway * 2) * 5) * b.ramp;
      const k = fighting ? 2.6 : 2;
      b.vx += ((gx - b.x) * k * k - b.vx * 2 * k) * dt;
      b.vy += ((gy - b.y) * k * k - b.vy * 2 * k) * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.bank += (clamp(b.vx / 900, -0.14, 0.14) - b.bank) * Math.min(1, dt * 5);
    }

    bossAttack(kind) {
      const b = this.boss;
      const by = b.y + b.h / 2 - 6;
      const p = b.phaseIdx;
      const later = (delay, fn) => this.timers.push({ t: delay, fn });
      switch (kind) {
        case 'missiles': {
          const n = Math.min(4, 1 + p);
          for (let i = 0; i < n; i++) later(i * 0.35, () => {
            if (!b.dead) this.targets.push(this.makeMissile(b.x + (i - (n - 1) / 2) * 30, by));
          });
          break;
        }
        case 'barrage': {
          for (let i = 0; i < 4; i++) later(i * 0.3, () => {
            if (!b.dead) this.targets.push(this.makeMissile(b.x + (i - 1.5) * 44, by));
          });
          break;
        }
        case 'summon':
        case 'swarm': {
          const n = kind === 'swarm' ? 3 : 2 + (p >= 2 ? 1 : 0);
          for (let i = 0; i < n; i++) {
            const side = i % 2 === 0 ? -1 : 1;
            const x = clamp(b.x + side * (b.w / 2 + 20 + Math.floor(i / 2) * 50), this.area.left + 30, this.area.right - 30);
            const e = this.makeEnemy(kind === 'swarm' ? 'scout' : (Math.random() < 0.5 ? 'scout' : 'fighter'), x, by);
            e.vy *= 0.8;
            e.amp = 14;
            // fly out from the boss to its place in the formation
            e.slideX = x;
            e.x = e.baseX = b.x + (x - b.x) * 0.35;
            e.popIn = true;
            this.targets.push(e);
            this.burst(e.x, by, ['#ffffff', Sprites.bossPalette(this.cfg.bossIndex)[1]], 12, 120);
          }
          break;
        }
        case 'rocks': {
          const n = 3 + (p >= 2 ? 1 : 0);
          for (let i = 0; i < n; i++) later(i * 0.4, () => {
            const slot = this.pickLane();
            if (!slot || b.dead) return;
            const r = this.makeRock(Math.random() < 0.6 ? 'small' : 'medium', this.laneX(slot.lane), this.area.top - 30);
            r.lane = slot.lane;
            r.vy *= 1.1;
            this.targets.push(r);
          });
          break;
        }
        case 'teleport': {
          // visual flicker only: the boss stays targetable so typing progress is kept
          b.blink = 1;
          this.burst(b.x, b.y, ['#ffffff', '#b05cff'], 30, 220);
          b.cx = rand(this.area.left + b.w / 2, this.area.right - b.w / 2);
          later(0.55, () => { if (!b.dead) this.targets.push(this.makeMissile(b.x, by)); });
          break;
        }
      }
    }

    bossPhaseDown() {
      const b = this.boss;
      b.phaseIdx++;
      b.hp = b.maxHp = b.phases[b.phaseIdx];
      b.pending = 0;
      b.word = null;
      b.typed = 0;
      b.invuln = 1.8;
      b.attackT = 2.5;
      if (this.lock === b) this.lock = null;
      Audio.play('phase');
      this.shake = 14;
      this.flash = 0.4;
      for (let i = 0; i < 6; i++) {
        this.timers.push({ t: i * 0.15, fn: () => this.explode(b.x + rand(-b.w / 3, b.w / 3), b.y + rand(-b.h / 3, b.h / 3), this.bossColors(), 1.2) });
      }
      this.ui.banner('BOSS', `PHASE ${b.phaseIdx + 1}`, 'IT GROWS STRONGER');
      // reward: a boss-grade power-up
      const pu = this.spawnPowerup(L.rollPowerup(true), b.x, b.y + b.h / 2);
      pu.vy *= 0.8;
    }

    bossColors() {
      const p = Sprites.bossPalette(this.cfg.bossIndex);
      return [p[1], p[2], p[4], '#ffffff', p[6]];
    }

    killBoss() {
      const b = this.boss;
      b.word = null;
      b.dying = true;
      this.phase = 'bossDeath';
      this.phaseT = 3.2;
      this.lock = null;
      Audio.play('bossDie');
      this.ui.bossBar(true, b.def.name, b.phaseIdx + 1, b.phases.length, 0);
      // wipe remaining threats
      this.targets.forEach((t, i) => {
        if (t !== b && !t.dead && t.kind !== 'powerup') this.timers.push({ t: 0.1 + i * 0.08, fn: () => this.destroy(t, true) });
      });
      for (let i = 0; i < 20; i++) {
        this.timers.push({ t: i * 0.13, fn: () => {
          this.explode(b.x + rand(-b.w / 2, b.w / 2), b.y + rand(-b.h / 2, b.h / 2), this.bossColors(), 1.3);
          this.shake = Math.max(this.shake, 10);
        } });
      }
      this.timers.push({ t: 2.7, fn: () => {
        b.dead = true;
        this.flash = 1;
        this.shake = 26;
        for (let k = 0; k < 4; k++) this.ring(b.x, b.y, ['#ffffff', '#ffe066', '#ff9a3c', '#ff4fa3'][k], 140 + k * 70);
        this.burst(b.x, b.y, this.bossColors(), 160, 520);
        this.addScore(b.points * (1 + this.cfg.stage * 0.5), b.x, b.y, 'BOSS DOWN');
      } });
    }

    /* ======================= damage / destruction ======================= */
    applyDamage(t, dmg) {
      if (t.dead) return;
      if (t.kind === 'boss' && (t.dying || t.invuln > 0)) {
        // shots landing during a phase change or death sequence only spark
        this.burst(t.x + rand(-20, 20), t.y + t.h / 3, ['#ffffff', '#8a84b8'], 8, 140);
        return;
      }
      t.hp -= dmg;
      t.pending = Math.max(0, t.pending - dmg);
      t.flash = 0.12;
      if (t.kind === 'boss') {
        Audio.play('bossHit');
        this.shake = Math.max(this.shake, 5);
        this.burst(t.x + rand(-20, 20), t.y + t.h / 3, ['#ffffff', '#ffe066', '#ff9a3c'], 14, 200);
        if (t.hp <= 0.001) {
          if (t.phaseIdx < t.phases.length - 1) this.bossPhaseDown();
          else this.killBoss();
        }
        this.ui.bossBar(true, t.def.name, t.phaseIdx + 1, t.phases.length, this.bossTotalHp(), true);
        return;
      }
      if (t.hp <= 0.001) this.destroy(t, true);
      else { Audio.play('hit'); this.burst(t.x, t.y, ['#ffffff', '#ffe066'], 8, 140); }
    }

    destroy(t, byPlayer) {
      if (t.dead) return;
      t.dead = true;
      if (this.lock === t) this.lock = null;
      const mul = 1 + this.cfg.stage * 0.25;
      if (t.kind === 'enemy') {
        const pal = Sprites.enemyPalette(this.cfg.theme);
        this.explode(t.x, t.y, [pal[1], pal[2], pal[4], '#ffffff'], t.type === 'heavy' ? 1.3 : 1);
        Audio.play('explode');
        if (byPlayer) { this.run.enemies++; this.addScore(Math.round(t.points * mul), t.x, t.y); }
      } else if (t.kind === 'rock') {
        const pal = Sprites.rockPalette(this.cfg.theme);
        this.explode(t.x, t.y, [pal[1], pal[2], pal[3]], t.size === 'large' ? 1.3 : 0.9, true);
        Audio.play('rock');
        if (byPlayer) {
          this.run.asteroids++;
          this.addScore(Math.round(t.points * mul), t.x, t.y);
          if (t.size === 'large' && this.cfg.splitRocks && this.phase === 'play') {
            for (const s of [-1, 1]) {
              const f = this.makeRock('small', t.x + s * 14, t.y, true);
              f.vx = s * 50;
              f.vy = t.vy * 1.05;
              this.targets.push(f);
            }
          }
        }
      } else if (t.kind === 'missile') {
        this.explode(t.x, t.y, ['#ff3b4f', '#ffe066', '#ffffff'], 0.6);
        Audio.play('hit');
        if (byPlayer) this.addScore(25, t.x, t.y);
      } else if (t.kind === 'powerup') {
        if (byPlayer) this.collectPowerup(t.pid);
        this.burst(t.x, t.y, [t.def.color, '#ffffff'], 24, 220);
      }
      if (t.countable && byPlayer) this.lv.kills++;
    }

    damagePlayer(src) {
      if (this.phase === 'over') return;
      if (this.power.mods.shield) {
        Audio.play('shield');
        this.ring(this.shipX, this.shipY, '#5dff8a', 70);
        this.burst(src.x, src.y, ['#5dff8a', '#ffffff'], 14, 200);
        return;
      }
      this.run.health--;
      this.lv.damage++;
      this.run.combo = 0;
      this.hurt = 0.6;
      this.shake = Math.max(this.shake, 12);
      Audio.play('damage');
      this.ui.damage(this.run.health);
      if (this.run.health <= 0) this.gameOver();
    }

    gameOver() {
      this.phase = 'over';
      this.phaseT = 2.2;
      this.lock = null;
      this.explode(this.shipX, this.shipY, ['#3ef2ff', '#4d7cff', '#ffffff', '#ff9a3c'], 2);
      this.ring(this.shipX, this.shipY, '#ff3b4f', 160);
      this.shake = 24;
      Audio.play('gameover');
      this.ui.bossBar(false);
    }

    finishLevel() {
      const cfg = this.cfg;
      const acc = this.lv.keys ? this.lv.correct / this.lv.keys : 1;
      const mins = Math.max(this.lv.time, 1) / 60;
      const wpm = Math.round(this.lv.correct / 5 / mins);
      const bonus = Math.round((acc * 500 + this.run.health * 100) * (1 + cfg.stage * 0.2) * (cfg.boss ? 3 : 1));
      this.run.score += bonus;
      this.run.bestWpm = Math.max(this.run.bestWpm, wpm);
      let evolved = null;
      if (cfg.boss) {
        this.run.health = MAX_HEALTH;
        const newTier = Math.min(Sprites.SHIPS.length - 1, cfg.bossIndex + 1 + cfg.loop * 5);
        if (newTier > this.tier) { this.tier = newTier; evolved = Sprites.SHIPS[newTier]; }
      } else {
        this.run.health = Math.min(MAX_HEALTH, this.run.health + 1);
      }
      this.phase = 'done';
      this.power = { weapon: null, mods: {} };
      Audio.play(cfg.boss ? 'victory' : 'level');
      this.hooks.onLevelComplete && this.hooks.onLevelComplete({
        level: this.level, boss: cfg.boss, bossName: cfg.boss ? L.BOSSES[cfg.bossIndex].name : '',
        stage: cfg.stage, score: this.run.score, wpm, acc, bonus, evolved, tier: this.tier,
      });
    }

    /* ======================= effects ======================= */
    burst(x, y, colors, n, power) {
      for (let i = 0; i < n; i++) {
        const a = rand(0, TAU), s = rand(0.2, 1) * power;
        this.particles.push({
          x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.3, 0.8), max: 0.8,
          color: colors[(Math.random() * colors.length) | 0], size: Math.random() < 0.3 ? 2 : 1,
        });
      }
    }

    explode(x, y, colors, scale, rocky) {
      scale = scale || 1;
      this.burst(x, y, colors, Math.round(26 * scale), 240 * scale);
      this.burst(x, y, ['#ffffff', '#ffe066'], Math.round(10 * scale), 120 * scale);
      // chunky debris
      for (let i = 0; i < 6 * scale; i++) {
        const a = rand(0, TAU), s = rand(60, 180) * scale;
        this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.5, 1), max: 1, color: colors[0], size: rocky ? 3 : 2, drag: 0.96 });
      }
      this.ring(x, y, rocky ? colors[2] || '#ffffff' : '#ffe066', 40 * scale);
      this.shake = Math.max(this.shake, 1.6 * scale);
    }

    ring(x, y, color, max) { this.rings.push({ x, y, r: 4, max, life: 0.45, color }); }

    addScore(n, x, y, label) {
      n = Math.round(n);
      this.run.score += n;
      this.popups.push({ x, y, text: label ? `+${n} ${label}` : `+${n}`, life: 1, max: 1 });
    }

    /* ======================= main loop ======================= */
    frame(now) {
      // even out frame-time jitter so steady motion looks steady
      const raw = clamp((now - this.last) / 1000, 0, 0.05);
      this.last = now;
      this.dt = this.dt ? this.dt + (raw - this.dt) * 0.3 : raw;
      const dt = this.dt;
      if (!this.paused && this.phase !== 'idle') this.update(dt);
      this.draw(now / 1000);
      requestAnimationFrame((t) => this.frame(t));
    }

    update(dt) {
      this.clock += dt;
      if (this.phase !== 'done' && this.phase !== 'over') this.lv.time += dt;
      this.shake = this.shake < 0.15 ? 0 : this.shake * Math.exp(-dt * 5);
      this.flash = Math.max(0, this.flash - dt * 2);
      this.hurt = Math.max(0, this.hurt - dt);
      this.morph = Math.max(0, this.morph - dt);

      // scheduled callbacks
      for (let i = this.timers.length - 1; i >= 0; i--) {
        const tm = this.timers[i];
        tm.t -= dt;
        if (tm.t <= 0) { this.timers.splice(i, 1); tm.fn(); }
      }

      switch (this.phase) {
        case 'intro':
          this.phaseT -= dt;
          if (this.phaseT <= 0) this.phase = 'play';
          break;
        case 'warning':
          this.phaseT -= dt;
          if (Math.random() < dt * 4) this.shake = Math.max(this.shake, 6);
          if (this.phaseT <= 0) {
            this.ui.bossWarning(false);
            this.phase = 'bossEnter';
            this.spawnBoss();
          }
          break;
        case 'play':
          this.lv.spawnTimer -= dt;
          if (this.lv.spawnTimer <= 0) {
            const alive = this.targets.filter((t) => t.countable && !t.dead).length;
            if (this.lv.kills + alive < this.cfg.targets && alive < this.cfg.maxAlive) {
              const ok = this.spawnThreat();
              this.lv.spawnTimer = ok ? this.cfg.spawnEvery * rand(0.8, 1.2) : 0.3;
              if (ok) this.maybeSpawnPowerup();
            } else this.lv.spawnTimer = 0.3;
          }
          if (this.lv.kills >= this.cfg.targets) this.beginClear();
          break;
        case 'clear':
          this.phaseT -= dt;
          if (this.phaseT <= 0) this.finishLevel();
          break;
        case 'bossDeath':
          this.phaseT -= dt;
          if (this.phaseT <= 0.4 && this.phaseT + dt > 0.4) this.ui.bossBar(false);
          if (this.phaseT <= 0) this.finishLevel();
          break;
        case 'over':
          this.phaseT -= dt;
          if (this.phaseT <= 0) {
            this.phase = 'done';
            this.hooks.onGameOver && this.hooks.onGameOver(this.result());
          }
          break;
      }

      if (this.power) this.updatePower(dt);
      this.updateBoss(dt);
      this.updateTargets(dt);
      this.updateRockets(dt);
      this.updateFx(dt);
      this.updateAim(dt);
      this.updateWpm();
    }

    beginClear() {
      this.phase = 'clear';
      this.phaseT = 1.8;
      this.lock = null;
      let i = 0;
      for (const t of this.targets) {
        if (!t.dead && t.kind !== 'powerup') {
          const tt = t;
          this.timers.push({ t: 0.1 + i++ * 0.1, fn: () => this.destroy(tt, true) });
        }
      }
      this.ui.banner('', 'SECTOR CLEAR', '');
    }

    updateTargets(dt) {
      const bottom = this.shipY - 6;
      for (const t of this.targets) {
        if (t.dead) continue;
        t.t += dt;
        t.flash = Math.max(0, t.flash - dt);
        if (t.kind === 'boss') continue;
        t.age += dt;
        this.moveTarget(t, dt);

        if (t.shoots && t.y > this.area.top && t.y < this.area.top + (bottom - this.area.top) * 0.55 && this.phase === 'play') {
          t.shotT -= dt;
          const missiles = this.targets.filter((m) => m.kind === 'missile' && !m.dead).length;
          if (t.shotT <= 0 && missiles < 2 + Math.floor(this.cfg.stage / 2)) {
            t.shotT = this.cfg.eliteShotEvery * rand(0.8, 1.3);
            this.targets.push(this.makeMissile(t.x, t.y + t.h / 2));
          }
        }

        // reached the ship line
        const reached = t.kind === 'missile'
          ? Math.hypot(t.x - this.shipX, t.y - this.shipY) < 22 || t.y > bottom + 10
          : t.y + t.h / 2 > bottom;
        if (reached) {
          if (t.kind === 'powerup') {
            t.dead = true;
            if (this.lock === t) this.lock = null;
            this.burst(t.x, t.y, ['#8a84b8'], 10, 80);
          } else if (this.phase === 'play' || this.phase === 'bossFight' || this.phase === 'intro') {
            this.destroy(t, false);
            this.damagePlayer(t);
          } else this.destroy(t, false);
        }
      }
      // compact
      if (this.targets.length > 40 || Math.random() < 0.05) this.targets = this.targets.filter((t) => !t.dead || t === this.boss);
    }

    moveTarget(t, dt) {
      if (t.kind === 'missile') {
        // leaves the launcher gently, then curves in on the ship
        const sp = this.baseSpeed() * 1.35 * (0.5 + 0.5 * Math.min(1, t.age / 0.6));
        const dx = this.shipX - t.x, dy = this.shipY - t.y, d = Math.hypot(dx, dy) || 1;
        const turn = Math.min(1, dt * 2.6);
        t.vx += ((dx / d) * sp - t.vx) * turn;
        t.vy += ((dy / d) * sp - t.vy) * turn;
        t.x += t.vx * dt;
        t.y += t.vy * dt;
        return;
      }
      t.y += t.vy * dt;
      t.vx *= Math.exp(-dt * 1.2); // fragments lose their sideways push
      t.baseX += t.vx * dt;
      if (t.slideX != null) t.baseX += (t.slideX - t.baseX) * Math.min(1, dt * 2.2 * Math.min(1, t.age * 2));
      // sway fades in, so nothing snaps sideways as it appears
      const r = Math.min(1, t.age / 1.6), ease = r * r * (3 - 2 * r);
      const p = t.t * t.freq;
      let s = Math.sin(p);
      if (t.move === 'zigzag') s = Math.sin(p * 1.4) - Math.sin(p * 4.2) / 9; // zigzag with rounded corners
      else if (t.move === 'straight') s = Math.sin(p) * 0.7 + Math.sin(p * 0.53 + 1) * 0.3;
      // edges push back softly instead of acting as a wall
      const m = t.w / 2 + t.amp;
      const lo = this.area.left + m, hi = this.area.right - m;
      if (hi > lo) {
        if (t.baseX < lo) t.baseX += (lo - t.baseX) * Math.min(1, dt * 1.5);
        else if (t.baseX > hi) t.baseX += (hi - t.baseX) * Math.min(1, dt * 1.5);
      }
      const x0 = t.x;
      t.x = t.baseX + s * t.amp * ease;
      if (t.kind === 'rock') t.rot += t.spin * dt;
      else t.bank += (clamp((t.x - x0) / Math.max(dt, 0.001) / 260, -0.3, 0.3) - t.bank) * Math.min(1, dt * 6);
    }

    updateRockets(dt) {
      for (let i = this.rockets.length - 1; i >= 0; i--) {
        const r = this.rockets[i];
        r.age += dt;
        const tgt = r.target && !r.target.dead ? r.target : null;
        if (tgt) { r.lastX = tgt.x; r.lastY = tgt.y; }
        let done = false;
        if (r.target) {
          const dx = r.lastX - r.x, dy = r.lastY - r.y;
          const d = Math.hypot(dx, dy) || 1;
          const steer = Math.min(1, dt * (6 + r.age * 14));
          r.vx += ((dx / d) * r.speed - r.vx) * steer;
          r.vy += ((dy / d) * r.speed - r.vy) * steer;
          const hitR = tgt ? Math.max(10, Math.min(tgt.w, tgt.h) / 2) : 8;
          if (d < hitR || r.age > 3) {
            done = true;
            if (tgt) this.applyDamage(tgt, r.dmg);
            else this.burst(r.x, r.y, ['#ffe066', '#ffffff'], 8, 120);
          }
        } else {
          // untargeted spread rocket: accelerate along its heading
          const sp = Math.hypot(r.vx, r.vy) || 1;
          r.vx *= 1 + dt * 2; r.vy *= 1 + dt * 2;
          if (sp > r.speed) { r.vx = (r.vx / sp) * r.speed; r.vy = (r.vy / sp) * r.speed; }
          if (r.y < -40 || r.x < -40 || r.x > this.W + 40) done = true;
        }
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.trail -= dt;
        if (r.trail <= 0) {
          r.trail = 0.016;
          this.particles.push({ x: r.x + rand(-1, 1), y: r.y + 6, vx: rand(-20, 20), vy: rand(20, 60), life: 0.35, max: 0.35, color: Math.random() < 0.5 ? '#ff9a3c' : '#ffe066', size: r.big ? 2 : 1 });
        }
        if (done) this.rockets.splice(i, 1);
      }
    }

    updateFx(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) { this.particles.splice(i, 1); continue; }
        const drag = p.drag || 0.9;
        p.vx *= Math.pow(drag, dt * 60 / 4);
        p.vy *= Math.pow(drag, dt * 60 / 4);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      if (this.particles.length > 700) this.particles.splice(0, this.particles.length - 700);
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        r.r += (r.max - r.r) * Math.min(1, dt * 9);
        if (r.life <= 0) this.rings.splice(i, 1);
      }
      for (const arr of [this.beams, this.bolts, this.popups]) {
        for (let i = arr.length - 1; i >= 0; i--) {
          arr[i].life -= dt;
          if (arr[i].life <= 0) arr.splice(i, 1);
        }
      }
      for (const b of this.beams) if (b.target && !b.target.dead) { b.x1 = b.target.x; b.y1 = b.target.y; }
      for (const p of this.popups) p.y -= dt * 40;

      // ultimate / rapid aura particles
      if (this.power && (this.weaponId() === 'ultimate' || this.power.mods.rapid) && this.phase !== 'over') {
        const ult = this.weaponId() === 'ultimate';
        if (Math.random() < (ult ? 0.9 : 0.4)) {
          const a = rand(0, TAU);
          this.particles.push({
            x: this.shipX + Math.cos(a) * 30, y: this.shipY + Math.sin(a) * 24, vx: 0, vy: rand(40, 120),
            life: 0.5, max: 0.5, color: ult ? ['#ff4fa3', '#3ef2ff', '#ffe066', '#ffffff'][(Math.random() * 4) | 0] : '#b05cff', size: 1,
          });
        }
      }
    }

    updateAim(dt) {
      let want = 0;
      const t = this.lock || (this.rockets[0] && this.rockets[0].target);
      if (t && !t.dead) want = clamp(Math.atan2(t.x - this.shipX, this.shipY - t.y), -0.35, 0.35);
      this.aim += (want - this.aim) * Math.min(1, dt * 10);
    }

    updateWpm() {
      const ch = this.lv.chars;
      const window = 20;
      while (ch.length && ch[0] < this.clock - window) ch.shift();
      const span = Math.min(window, this.lv.time);
      this.wpm = span >= 3 ? Math.round(ch.length / 5 / (span / 60)) : 0;
      if (span >= 8) this.run.bestWpm = Math.max(this.run.bestWpm, this.wpm);
    }

    result() {
      const r = this.run;
      return {
        score: r.score, bestWpm: r.bestWpm, acc: r.keys ? r.correct / r.keys : 1,
        enemies: r.enemies, asteroids: r.asteroids, level: this.level, stage: this.cfg.stage,
        stageName: this.cfg.stageInfo.name,
      };
    }

    hudState() {
      if (!this.run || !this.cfg) return null;
      const p = this.power || { weapon: null, mods: {} };
      const list = [];
      if (p.weapon) list.push({ id: p.weapon.id, t: p.weapon.t, dur: p.weapon.dur });
      for (const k of Object.keys(p.mods)) list.push({ id: k, t: p.mods[k].t, dur: p.mods[k].dur });
      return {
        score: this.run.score,
        wpm: this.wpm || 0,
        acc: this.run.keys ? this.run.correct / this.run.keys : 1,
        enemies: this.run.enemies,
        asteroids: this.run.asteroids,
        level: this.level,
        stage: this.cfg.stage,
        stageName: this.cfg.stageInfo.name,
        boss: this.cfg.boss,
        kills: this.lv.kills,
        targets: this.cfg.targets,
        nextIsBoss: L.isBoss(this.level + 1),
        health: this.run.health,
        typed: this.lock ? this.lock.word.slice(0, this.lock.typed) : '',
        locked: !!this.lock,
        powerups: list,
        weapon: L.WEAPONS[this.weaponId()].label,
        tier: Sprites.SHIPS[this.tier].name + ' ' + Sprites.SHIPS[this.tier].title,
        combo: this.comboMult(),
      };
    }

    /* ======================= rendering ======================= */
    draw(time) {
      const g = this.ctx;
      g.clearRect(0, 0, this.W, this.H);
      if (this.phase === 'idle' || !this.cfg) return;

      g.save();
      if (this.shake > 0.3) {
        // smooth wobble rather than random noise, which reads as flicker
        const s = Math.min(this.shake, 14) * 0.5;
        g.translate((Math.sin(time * 41) + Math.sin(time * 67)) * 0.5 * s, (Math.sin(time * 47 + 1) + Math.sin(time * 59)) * 0.5 * s);
      }

      this.drawBackdrop(g, time);
      for (const t of this.targets) if (!t.dead && t.kind !== 'boss') this.drawTarget(g, t, time);
      if (this.boss && !this.boss.dead) this.drawBoss(g, this.boss, time);
      this.drawBeams(g, time);
      this.drawRockets(g);
      if (this.phase !== 'over' && this.phase !== 'done') this.drawShip(g, time);
      else if (this.phase === 'done' && this.run.health > 0) this.drawShip(g, time);
      this.drawFx(g);
      if (this.cfg.dark) this.drawDarkness(g, time);
      this.drawLabels(g, time);
      this.drawPopups(g);
      g.restore();

      if (this.hurt > 0) {
        const grd = g.createRadialGradient(this.W / 2, this.H / 2, this.H * 0.3, this.W / 2, this.H / 2, this.H * 0.8);
        grd.addColorStop(0, 'rgba(255,0,40,0)');
        grd.addColorStop(1, `rgba(255,0,40,${this.hurt * 0.7})`);
        g.fillStyle = grd;
        g.fillRect(0, 0, this.W, this.H);
      }
      if (this.flash > 0) {
        g.fillStyle = `rgba(255,255,255,${Math.min(0.85, this.flash)})`;
        g.fillRect(0, 0, this.W, this.H);
      }
    }

    drawBackdrop(g, time) {
      const tint = this.cfg.stageInfo.tint;
      const grd = g.createLinearGradient(0, 0, 0, this.H);
      grd.addColorStop(0, `rgba(${tint[0]},${tint[1]},${tint[2]},0.18)`);
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, this.W, this.H);
      // fast space dust for a sense of speed
      if (this.dust.length < 40) for (let i = 0; i < 40; i++) this.dust.push({ x: Math.random(), y: Math.random(), s: rand(0.3, 1) });
      g.fillStyle = 'rgba(200,210,255,0.35)';
      const speed = this.cfg.theme === 1 ? 0.5 : 0.3;
      for (const d of this.dust) {
        const y = ((d.y + time * speed * d.s) % 1) * this.H;
        g.fillRect(d.x * this.W, y, 1, 3 + d.s * 6);
      }
      if (this.cfg.theme === 4) {
        // galactic core: swirling glow
        const cx = this.W / 2, cy = this.area.top - 40;
        const cg = g.createRadialGradient(cx, cy, 10, cx, cy, this.H * 0.6);
        cg.addColorStop(0, `rgba(255,120,80,${0.14 + Math.sin(time * 2) * 0.04})`);
        cg.addColorStop(1, 'rgba(255,80,120,0)');
        g.fillStyle = cg;
        g.fillRect(0, 0, this.W, this.H);
      }
    }

    drawTarget(g, t, time) {
      if (t.kind === 'powerup') return this.drawPowerup(g, t, time);
      const img = t.flash > 0 && t.white ? t.white : t.sprite;
      // sub-pixel position and free rotation: slow objects glide instead of ticking
      const pop = t.popIn ? Math.min(1, 0.25 + t.age / 0.4) : 1;
      g.save();
      g.imageSmoothingEnabled = true;
      g.translate(t.x, t.y);
      g.rotate(t.kind === 'rock' ? t.rot : t.kind === 'missile' ? Math.atan2(t.vy, t.vx) - Math.PI / 2 : t.bank);
      if (pop < 1) g.scale(pop, pop);
      if (t.kind === 'enemy') {
        g.fillStyle = Math.sin(time * 30 + t.id) > 0 ? '#ff9a3c' : '#ffe066'; // engine glow
        g.fillRect(-this.U / 2, -t.h / 2 - this.U * 2, this.U, this.U * 2);
      }
      g.drawImage(img, -t.w / 2, -t.h / 2);
      if (t.kind === 'rock' && t.flash > 0) {
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = 0.6;
        g.drawImage(img, -t.w / 2, -t.h / 2);
      }
      g.restore();
      if (t.kind === 'missile' && !this.paused && Math.random() < 0.6) {
        this.particles.push({ x: t.x - t.vx * 0.02, y: t.y - t.vy * 0.02, vx: 0, vy: 0, life: 0.25, max: 0.25, color: '#ff3b4f', size: 1 });
      }
      // multi-hit health pips
      if (t.maxHp > 2 && t.hp > 0) {
        const n = Math.ceil(t.maxHp / 2), left = Math.ceil(t.hp / 2);
        const pw = 6, gap = 2, total = n * pw + (n - 1) * gap;
        for (let i = 0; i < n; i++) {
          g.fillStyle = i < left ? '#5dff8a' : '#2d2257';
          g.fillRect(this.snap(t.x - total / 2) + i * (pw + gap), this.snap(t.y - t.h / 2 - 8), pw, 3);
        }
      }
      if (t === this.lock) this.drawReticle(g, t, time, '#3ef2ff');
    }

    drawPowerup(g, p, time) {
      const r = p.def.rarity;
      const u = this.U;
      const x = this.snap(p.x), y = this.snap(p.y);
      const w = p.w, h = p.h;
      const glow = r === 3 ? `hsl(${(time * 240) % 360},100%,65%)` : L.RARITY[r].glow;
      // glow halo
      g.save();
      g.globalCompositeOperation = 'lighter';
      const pulse = 0.5 + Math.sin(time * (4 + r * 2)) * 0.25;
      const hg = g.createRadialGradient(x, y, 2, x, y, w * (0.9 + r * 0.15));
      hg.addColorStop(0, glow);
      hg.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = 0.35 * pulse + r * 0.08;
      g.fillStyle = hg;
      g.fillRect(x - w * 2, y - w * 2, w * 4, w * 4);
      // rotating rays for epic / legendary
      if (r >= 2) {
        g.globalAlpha = 0.5;
        g.fillStyle = glow;
        for (let i = 0; i < (r === 3 ? 8 : 4); i++) {
          const a = time * 1.5 + (i * TAU) / (r === 3 ? 8 : 4);
          for (let k = 2; k < 6; k++) g.fillRect(Math.round(x + Math.cos(a) * k * u * 2), Math.round(y + Math.sin(a) * k * u * 2), u, u);
        }
      }
      g.restore();
      // capsule body (pixel rounded rect)
      g.fillStyle = '#0b0b1a';
      g.fillRect(x - w / 2 + u, y - h / 2, w - 2 * u, h);
      g.fillRect(x - w / 2, y - h / 2 + u, w, h - 2 * u);
      g.fillStyle = p.def.color;
      g.fillRect(x - w / 2 + 2 * u, y - h / 2 + u, w - 4 * u, h - 2 * u);
      g.fillRect(x - w / 2 + u, y - h / 2 + 2 * u, w - 2 * u, h - 4 * u);
      g.fillStyle = 'rgba(255,255,255,0.55)';
      g.fillRect(x - w / 2 + 2 * u, y - h / 2 + u, w - 4 * u, u);
      g.fillStyle = '#0b0b1a';
      g.font = `${Math.max(8, u * 3)}px ${FONT}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(p.def.icon, x, y + 1);
      if (p.flash > 0) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x - w / 2, y - h / 2, w, h); }
      if (p === this.lock) this.drawReticle(g, p, time, glow);
    }

    drawReticle(g, t, time, color) {
      const pad = 6 + Math.sin(time * 10) * 2;
      const x0 = this.snap(t.x - t.w / 2 - pad), x1 = this.snap(t.x + t.w / 2 + pad);
      const y0 = this.snap(t.y - t.h / 2 - pad), y1 = this.snap(t.y + t.h / 2 + pad);
      const L2 = 6;
      g.fillStyle = color;
      for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
        g.fillRect(sx > 0 ? cx : cx - L2, cy - (sy > 0 ? 0 : 1), L2, 2);
        g.fillRect(cx - (sx > 0 ? 0 : 1), sy > 0 ? cy : cy - L2, 2, L2);
      }
    }

    drawBoss(g, b, time) {
      const flick = b.invuln > 0 && Math.floor(time * 20) % 2 === 0;
      if (b.dying) {
        g.save();
        g.translate(Math.sin(time * 61) * 2.5, Math.sin(time * 73 + 1) * 2.5);
      }
      const img = b.flash > 0 || flick ? b.white : b.sprite;
      // shadowy aura
      g.save();
      g.globalCompositeOperation = 'lighter';
      const pal = Sprites.bossPalette(this.cfg.bossIndex);
      const ag = g.createRadialGradient(b.x, b.y, 10, b.x, b.y, b.w * 0.9);
      ag.addColorStop(0, pal[1] + '55');
      ag.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = ag;
      g.fillRect(b.x - b.w, b.y - b.w, b.w * 2, b.w * 2);
      g.restore();
      // after-images trail a dash
      if (b.blink > 0) {
        for (const k of [0.16, 0.08]) {
          g.globalAlpha = 0.35 * Math.min(1, b.blink * 2);
          g.drawImage(b.sprite, b.x - b.vx * k - b.w / 2, b.y - b.vy * k - b.h / 2);
        }
        g.globalAlpha = 1;
      }
      g.save();
      g.imageSmoothingEnabled = true;
      g.translate(b.x, b.y);
      g.rotate(b.bank);
      g.drawImage(img, -b.w / 2, -b.h / 2);
      // pulsing core / engine lights
      g.fillStyle = Math.sin(time * 12) > 0 ? pal[6] : '#ffffff';
      const u = this.U * 2;
      g.fillRect(-u, b.h / 2 - u, u * 2, u);
      g.restore();
      if (b.dying) g.restore();
      if (b === this.lock) this.drawReticle(g, b, time, '#ffe066');
    }

    drawRockets(g) {
      for (const r of this.rockets) {
        const img = Sprites.rocket(r.big ? this.U : Math.max(2, this.U - 1), r.big);
        g.save();
        g.imageSmoothingEnabled = true;
        g.translate(r.x, r.y);
        g.rotate(Math.atan2(r.vy, r.vx) + Math.PI / 2);
        g.drawImage(img, -img.width / 2, -img.height / 2);
        g.restore();
      }
      for (const b of this.bolts) {
        const k = 1 - b.life / b.max;
        const x = b.x + (b.tx - b.x) * k, y = b.y + (b.ty - b.y) * k;
        g.fillStyle = '#d8b8ff';
        g.fillRect(Math.round(x) - 1, Math.round(y) - 4, 3, 8);
      }
    }

    drawBeams(g, time) {
      for (const b of this.beams) {
        const a = b.life / b.max;
        const w = 8 + Math.sin(time * 60) * 2;
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.lineCap = 'butt';
        g.strokeStyle = `rgba(255,79,163,${0.5 * a})`;
        g.lineWidth = w * 2.2;
        g.beginPath(); g.moveTo(b.x0, b.y0); g.lineTo(b.x1, b.y1); g.stroke();
        g.strokeStyle = `rgba(62,242,255,${0.8 * a})`;
        g.lineWidth = w;
        g.stroke();
        g.strokeStyle = `rgba(255,255,255,${a})`;
        g.lineWidth = w * 0.4;
        g.stroke();
        g.restore();
        if (Math.random() < 0.8) this.particles.push({ x: b.x1 + rand(-8, 8), y: b.y1 + rand(-8, 8), vx: rand(-80, 80), vy: rand(-80, 80), life: 0.3, max: 0.3, color: '#ff4fa3', size: 2 });
      }
    }

    drawShip(g, time) {
      const sp = Sprites.SHIPS[this.tier];
      const u = this.shipUnit();
      const pw = this.power || { weapon: null, mods: {} };
      const wid = this.weaponId();
      const ult = wid === 'ultimate';
      const img = Sprites.ship(this.tier, u);
      const W = img.width, H = img.height;
      const bob = Math.sin(time * 3) * 2;
      // morph pulse: scale bounce while transforming
      const m = this.morph > 0 ? this.morph / 0.6 : 0;
      const scale = 1 + Math.sin(m * Math.PI) * 0.18;

      g.save();
      g.imageSmoothingEnabled = true;
      g.translate(this.shipX, this.shipY + bob);
      g.rotate(this.aim);
      g.scale(scale, scale);

      // glowing wings (ultimate)
      if (ult) {
        const wing = Sprites.part('wing', u * 2);
        g.save();
        g.globalAlpha = 0.75 + Math.sin(time * 8) * 0.2;
        g.globalCompositeOperation = 'lighter';
        g.drawImage(wing, -wing.width / 2, -wing.height * 0.35);
        g.globalAlpha *= 0.5;
        g.drawImage(wing, -wing.width / 2 - u, -wing.height * 0.35 - u);
        g.drawImage(wing, -wing.width / 2 + u, -wing.height * 0.35 - u);
        g.restore();
      }
      // energy aura (ultimate / mega)
      if (ult || pw.mods.mega) {
        g.save();
        g.globalCompositeOperation = 'lighter';
        const ag = g.createRadialGradient(0, 0, 4, 0, 0, W * 0.9);
        ag.addColorStop(0, ult ? 'rgba(255,79,163,0.45)' : 'rgba(255,224,102,0.3)');
        ag.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = ag;
        g.fillRect(-W, -W, W * 2, W * 2);
        g.restore();
      }

      // engines
      const flameLen = (pw.mods.rapid || ult ? 3.2 : 1.6) * u * (1 + Math.random() * 0.6);
      for (const ex of sp.engines) {
        const fx = ex * u;
        const fy = H / 2 - u;
        g.fillStyle = '#ffffff';
        g.fillRect(fx - u / 2, fy, u, u);
        g.fillStyle = '#ffe066';
        g.fillRect(fx - u / 2, fy + u, u, flameLen * 0.6);
        g.fillStyle = pw.mods.rapid ? '#b05cff' : '#ff9a3c';
        g.fillRect(fx - u / 2, fy + u + flameLen * 0.6, u, flameLen * 0.5);
      }

      // mega: golden outline behind the hull
      if (pw.mods.mega) {
        const glow = Sprites.shipGlow(this.tier, u, '#ffe066');
        g.globalAlpha = 0.7;
        for (const [ox, oy] of [[-u, 0], [u, 0], [0, -u], [0, u]]) g.drawImage(glow, -W / 2 + ox, -H / 2 + oy);
        g.globalAlpha = 1;
      }

      g.drawImage(img, -W / 2, -H / 2);

      // weapon hardware
      const barrel = Sprites.part('barrel', u);
      const pod = Sprites.part('pod', u);
      const half = W / 2;
      const by = -H / 2 + sp.barrelY * u - barrel.height / 2;
      if (wid === 'double' || wid === 'triple' || wid === 'spread' || ult) {
        const off = wid === 'double' ? half * 0.55 : half * 0.7;
        g.drawImage(barrel, -off - barrel.width / 2, by);
        g.drawImage(barrel, off - barrel.width / 2, by);
      }
      if (wid === 'triple' || ult) g.drawImage(barrel, -barrel.width / 2, -H / 2 - barrel.height + u * 2);
      if (wid === 'spread' || ult) {
        g.drawImage(pod, -half - pod.width + u, -pod.height / 2 + u * 2);
        g.drawImage(pod, half - u, -pod.height / 2 + u * 2);
      }
      if (wid === 'laser' || ult) {
        const lz = Sprites.part('laser', u);
        g.drawImage(lz, -lz.width / 2, -H / 2 - lz.height + u * 3);
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.fillStyle = `rgba(255,79,163,${0.4 + Math.sin(time * 14) * 0.3})`;
        g.fillRect(-u * 2, -H / 2 - lz.height + u * 2, u * 4, u * 2);
        g.restore();
      }
      if (pw.mods.mega) {
        const plate = Sprites.part('plate', u);
        g.drawImage(plate, -half * 0.45 - plate.width / 2, -plate.height / 2 + u * 2);
        g.drawImage(plate, half * 0.45 - plate.width / 2, -plate.height / 2 + u * 2);
      }

      // morph flash
      if (this.morph > 0) {
        g.globalAlpha = m * 0.9;
        g.drawImage(Sprites.ship(this.tier, u, true), -W / 2, -H / 2);
        g.globalAlpha = 1;
      }
      g.restore();

      // shield bubble (not rotated)
      if (pw.mods.shield) {
        const R = Math.max(W, H) * 0.75 + 6;
        const segs = 28;
        const left = pw.mods.shield.t;
        const blink = left < 3 && Math.floor(time * 8) % 2 === 0;
        if (!blink) {
          g.save();
          g.globalCompositeOperation = 'lighter';
          for (let i = 0; i < segs; i++) {
            const a = (i / segs) * TAU + time * 0.8;
            const on = (i + Math.floor(time * 10)) % 4 !== 0;
            g.fillStyle = on ? 'rgba(93,255,138,0.75)' : 'rgba(62,242,255,0.5)';
            g.fillRect(Math.round(this.shipX + Math.cos(a) * R) - 2, Math.round(this.shipY + Math.sin(a) * R * 0.85) - 2, 4, 4);
          }
          const sg = g.createRadialGradient(this.shipX, this.shipY, R * 0.4, this.shipX, this.shipY, R);
          sg.addColorStop(0, 'rgba(93,255,138,0)');
          sg.addColorStop(1, 'rgba(93,255,138,0.18)');
          g.fillStyle = sg;
          g.beginPath();
          g.ellipse(this.shipX, this.shipY, R, R * 0.85, 0, 0, TAU);
          g.fill();
          g.restore();
        }
      }
      // morph sparkles converge
      if (this.morph > 0 && Math.random() < 0.9) {
        const a = rand(0, TAU), d = 60;
        this.particles.push({ x: this.shipX + Math.cos(a) * d, y: this.shipY + Math.sin(a) * d, vx: -Math.cos(a) * d * 3, vy: -Math.sin(a) * d * 3, life: 0.3, max: 0.3, color: '#ffffff', size: 2 });
      }
      // combo indicator
      const mult = this.comboMult();
      if (mult > 1) {
        g.font = `${this.fontPx}px ${FONT}`;
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        g.fillStyle = ['#fff', '#fff', '#3ef2ff', '#b05cff', '#ff9a3c'][mult];
        g.fillText(`x${mult}`, this.shipX + W / 2 + 14, this.shipY);
      }
    }

    drawFx(g) {
      for (const r of this.rings) {
        g.strokeStyle = r.color;
        g.globalAlpha = Math.max(0, r.life / 0.45);
        g.lineWidth = this.U;
        g.strokeRect(Math.round(r.x - r.r), Math.round(r.y - r.r), Math.round(r.r * 2), Math.round(r.r * 2));
      }
      g.globalAlpha = 1;
      const u = this.U;
      for (const p of this.particles) {
        g.globalAlpha = Math.min(1, p.life / p.max * 1.5);
        g.fillStyle = p.color;
        const s = p.size * u;
        g.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
      }
      g.globalAlpha = 1;
    }

    drawDarkness(g, time) {
      // Dark Nebula: only the area around the ship is clearly visible
      const R = Math.min(this.W, this.H) * 0.55 + Math.sin(time) * 10;
      const dg = g.createRadialGradient(this.shipX, this.shipY, R * 0.25, this.shipX, this.shipY, R * 1.4);
      dg.addColorStop(0, 'rgba(4,2,12,0)');
      dg.addColorStop(0.6, 'rgba(4,2,12,0.55)');
      dg.addColorStop(1, 'rgba(4,2,12,0.82)');
      g.fillStyle = dg;
      g.fillRect(-20, -20, this.W + 40, this.H + 40);
    }

    drawLabels(g, time) {
      const fp = this.fontPx;
      g.font = `${fp}px ${FONT}`;
      g.textBaseline = 'middle';
      g.textAlign = 'left';
      const cw = this.charW;
      const items = [];
      // words show from the moment a target spawns, kept clear of the HUD above
      const top = Math.max(4, this.area.top - 20, this.boss ? this.ui.bossBarBottom() + 8 : 0);
      for (const t of this.targets) {
        if (t.dead || !t.word || t.invuln || t.hp - t.pending <= 0.001) continue;
        const big = t.kind === 'boss';
        const scale = big ? 1.25 : 1;
        const w = t.word.length * cw * scale + 12;
        const h = fp * scale + 10;
        let y = t.kind === 'boss' ? t.y + t.h / 2 + 10 : t.y + t.h / 2 + 6;
        y = Math.max(y, top);
        let x = clamp(t.x - w / 2, 4, this.W - w - 4);
        items.push({ t, x, y, y0: y, w, h, scale });
      }
      // labels are nudged apart vertically; the nudge glides instead of popping
      items.sort((a, b) => a.y - b.y || a.t.id - b.t.id);
      const placed = [];
      for (const it of items) {
        for (let pass = 0; pass < 4; pass++) {
          let moved = false;
          for (const p of placed) {
            if (it.x < p.x + p.w + 2 && it.x + it.w > p.x - 2 && it.y < p.y + p.h + 2 && it.y + it.h > p.y - 2) {
              it.y = p.y + p.h + 3;
              moved = true;
            }
          }
          if (!moved) break;
        }
        placed.push(it);
      }
      const glide = Math.min(1, (this.dt || 0.016) * 10);
      for (const it of placed) {
        const want = it.y - it.y0;
        const t = it.t;
        t.labelDy = t.labelDy == null ? want : t.labelDy + (want - t.labelDy) * glide;
        it.x = this.snap(it.x);
        it.y = this.snap(it.y0 + t.labelDy);
      }
      placed.sort((a, b) => (a.t === this.lock) - (b.t === this.lock)); // locked word on top
      for (const it of placed) {
        const t = it.t;
        const locked = t === this.lock;
        let border = '#3b2e80';
        if (t.kind === 'missile') border = '#ff3b4f';
        else if (t.kind === 'powerup') border = t.def.rarity === 3 ? `hsl(${(time * 240) % 360},100%,65%)` : t.def.color;
        else if (t.kind === 'boss') border = '#ffe066';
        if (locked) border = '#3ef2ff';
        g.fillStyle = locked ? 'rgba(4,30,40,0.92)' : 'rgba(6,4,20,0.85)';
        g.fillRect(it.x, it.y, Math.round(it.w), Math.round(it.h));
        g.fillStyle = border;
        const bw = locked ? 2 : 1;
        g.fillRect(it.x, it.y, Math.round(it.w), bw);
        g.fillRect(it.x, it.y + Math.round(it.h) - bw, Math.round(it.w), bw);
        g.fillRect(it.x, it.y, bw, Math.round(it.h));
        g.fillRect(it.x + Math.round(it.w) - bw, it.y, bw, Math.round(it.h));
        if (it.scale !== 1) g.font = `${Math.round(fp * it.scale)}px ${FONT}`;
        const ccw = cw * it.scale;
        for (let i = 0; i < t.word.length; i++) {
          g.fillStyle = i < t.typed ? '#ff9a3c' : (t.kind === 'missile' ? '#ffb3bd' : '#ffffff');
          if (i === t.typed && locked) g.fillStyle = Math.floor(time * 6) % 2 ? '#3ef2ff' : '#ffffff';
          g.fillText(t.word[i], it.x + Math.round(6 + i * ccw), it.y + Math.round(it.h / 2 + 1));
        }
        if (it.scale !== 1) g.font = `${fp}px ${FONT}`;
      }
    }

    drawPopups(g) {
      g.font = `${Math.max(8, this.fontPx - 3)}px ${FONT}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (const p of this.popups) {
        g.globalAlpha = Math.min(1, p.life * 2);
        g.fillStyle = '#000';
        g.fillText(p.text, Math.round(p.x) + 1, Math.round(p.y) + 1);
        g.fillStyle = '#ffe066';
        g.fillText(p.text, Math.round(p.x), Math.round(p.y));
      }
      g.globalAlpha = 1;
    }

    /* Render a ship tier to a standalone canvas (menus / map). */
    static shipPreview(tier, unit) { return Sprites.ship(tier, unit); }
  }

  TS.Game = Game;
})();
