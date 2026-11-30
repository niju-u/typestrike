/* =========================================================
   DOM layer: screens, HUD, overlays, galaxy map, save data.
   ========================================================= */
(function () {
  'use strict';

  const { Levels: L, Sprites } = TS;
  const $ = (id) => document.getElementById(id);
  const SAVE_KEY = 'typestrike.save.v1';

  /* ---------- persistence ---------- */
  const Save = {
    data: { high: 0, unlocked: 1, cleared: [], tier: 0, sound: true },
    load() {
      try {
        const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
        if (raw && typeof raw === 'object') Object.assign(this.data, raw);
      } catch (e) { /* corrupted or blocked storage: keep defaults */ }
      this.data.unlocked = Math.max(1, this.data.unlocked | 0);
      if (!Array.isArray(this.data.cleared)) this.data.cleared = [];
      return this.data;
    },
    write() {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) { /* ignore */ }
    },
  };

  /* ---------- helpers ---------- */
  const lastText = new Map();
  function setText(id, v) {
    v = String(v);
    if (lastText.get(id) === v) return;
    lastText.set(id, v);
    const el = $(id);
    if (el) el.textContent = v;
  }
  function restartAnim(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth; // reflow so the animation replays
    el.classList.add(cls);
  }
  function drawShip(canvas, tier, unit) {
    const img = Sprites.ship(tier, unit);
    canvas.width = img.width;
    canvas.height = img.height;
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.drawImage(img, 0, 0);
  }
  const fmt = (n) => Math.round(n).toLocaleString('en-US');

  const app = $('app');
  let current = 'screen-start';
  let toastTimer = null;
  let lastHealth = null;

  const UI = {
    Save,

    show(id) {
      document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
      current = id;
      // menus need the whole screen: close the phone keyboard
      if (id !== 'screen-transition') $('type-input').blur();
    },
    hideScreens() {
      document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
      current = null;
    },
    get current() { return current; },

    setPlaying(on) {
      app.classList.toggle('playing', on);
      $('hud').classList.toggle('hidden', !on);
      this.syncViewport();
      if (!on) { $('banner').classList.add('hidden'); $('toast').classList.add('hidden'); }
      lastHealth = null;
    },

    setStage(n) { app.dataset.stage = String(n); },

    setMuted(m) { app.classList.toggle('muted', m); $('toggle-sound').checked = !m; },

    /** Fit .app to the part of the screen that is really visible. Phone
        keyboards shrink the visual viewport, not always the window. */
    isTouch() { return matchMedia('(pointer: coarse)').matches; }, // phones/tablets, never a PC

    syncViewport() {
      const vv = window.visualViewport;
      const use = this.isTouch() && vv && Math.abs(vv.scale - 1) < 0.02; // ignore pinch zoom
      const w = window.innerWidth;
      const h = Math.round(use ? vv.height : window.innerHeight);
      app.style.top = (use ? Math.max(0, Math.round(vv.offsetTop)) : 0) + 'px';
      app.style.bottom = 'auto';
      app.style.height = h + 'px';
      const touch = this.isTouch();
      app.classList.toggle('compact', touch && h < 560);
      app.classList.toggle('tiny', touch && h < 260);
      return { w, h };
    },

    /** Rectangle the battlefield may use, excluding HUD panels. */
    playArea() {
      const W = app.clientWidth, H = app.clientHeight;
      const compact = app.classList.contains('compact');
      const hud = $('hud');
      if (hud.classList.contains('hidden')) return { left: 16, right: W - 16, top: 130, bottom: H - 110 };
      // measure relative to .app, which may be offset while a keyboard is open
      const o = app.getBoundingClientRect();
      const rel = (b) => ({ left: Math.round(b.left - o.left), right: Math.round(b.right - o.left), top: Math.round(b.top - o.top), bottom: Math.round(b.bottom - o.top) });
      const r = (id) => rel($(id).getBoundingClientRect());
      if (compact) {
        return { left: 8, right: W - 8, top: r('level-progress-wrap').bottom + (H < 260 ? 12 : 34), bottom: r('typing-box').top - 8, compact };
      }
      const top = r('level-progress-wrap').bottom + 24;
      let bottom = r('typing-box').top - 12;
      let left = 16, right = W - 16;
      const side = rel(document.querySelector('.hud-stats').getBoundingClientRect());
      if (W > 820) {
        left = side.right + 14;
        right = r('hud-power').left - 14;
      } else {
        bottom = Math.min(bottom, side.top - 8, r('hud-power').top - 8);
      }
      return { left, right, top, bottom };
    },

    /* ---------- HUD ---------- */
    hud(s) {
      if (!s) return;
      const high = Math.max(Save.data.high, s.score);
      setText('hud-score', fmt(s.score));
      setText('hud-high', fmt(high));
      setText('hud-wpm', s.wpm);
      setText('hud-acc', Math.round(s.acc * 100) + '%');
      setText('hud-enemies', s.enemies);
      setText('hud-asteroids', s.asteroids);
      setText('hud-level', s.level);
      setText('hud-sector', `SECTOR ${s.stage + 1} · ${s.stageName}`);
      if (s.boss) {
        setText('level-progress-text', 'BOSS BATTLE');
        $('level-progress').style.width = '100%';
      } else {
        setText('level-progress-text', `${Math.min(s.kills, s.targets)} / ${s.targets}`);
        $('level-progress').style.width = Math.min(100, (s.kills / s.targets) * 100) + '%';
      }
      $('boss-indicator').classList.toggle('hidden', !s.nextIsBoss || s.boss);
      setText('typed-text', s.typed);
      $('typing-box').classList.toggle('locked', s.locked);
      setText('hud-tier', s.tier);
      setText('hud-weapon', s.weapon);

      if (lastHealth !== s.health) {
        const hearts = $('hud-health');
        if (hearts.children.length !== 5) hearts.innerHTML = '<span class="heart"></span>'.repeat(5);
        [...hearts.children].forEach((h, i) => {
          const was = h.classList.contains('full');
          const full = i < s.health;
          h.className = 'heart ' + (full ? 'full' : 'empty');
          if (was && !full && lastHealth !== null) restartAnim(h, 'lost');
        });
        lastHealth = s.health;
      }

      // power-up list (rebuilt only when the set changes, bars updated every frame)
      const list = $('pw-list');
      const key = s.powerups.map((p) => p.id).join(',');
      if (list.dataset.key !== key) {
        list.dataset.key = key;
        list.innerHTML = s.powerups.map((p) => {
          const d = L.POWERUPS[p.id];
          return `<li class="pw-item r${d.rarity}${d.dur === Infinity ? ' forever' : ''}" data-id="${p.id}" style="--pc:${d.color}">
              <span class="pw-icon">${d.icon}</span><span class="pw-name">${d.name}</span><span class="pw-bar"><i></i></span></li>`;
        }).join('');
      }
      s.powerups.forEach((p, i) => {
        const li = list.children[i];
        if (!li) return;
        const pct = p.dur === Infinity ? 100 : Math.max(0, (p.t / p.dur) * 100);
        li.querySelector('i').style.width = pct.toFixed(1) + '%';
        li.classList.toggle('ending', p.dur !== Infinity && p.t < 3);
        const name = li.querySelector('.pw-name');
        const label = L.POWERUPS[p.id].name + (p.dur === Infinity ? ' · LEVEL' : ` · ${Math.ceil(p.t)}s`);
        if (name.textContent !== label) name.textContent = label;
      });
    },

    typingError() {
      const box = $('typing-box');
      restartAnim(box, 'error');
      clearTimeout(this._errT);
      this._errT = setTimeout(() => box.classList.remove('error'), 260);
    },

    damage() {}, // the hearts animate in hud(); the canvas does its own shake

    banner(sub, title, note) {
      const b = $('banner');
      $('banner-sub').textContent = sub || '';
      $('banner-title').textContent = title || '';
      $('banner-note').textContent = note || '';
      b.classList.remove('hidden');
      restartAnim(b, 'banner');
      b.style.animation = 'none';
      void b.offsetWidth;
      b.style.animation = '';
    },

    toast(title, color, sub, small) {
      const t = $('toast');
      $('toast-title').textContent = title;
      $('toast-sub').textContent = sub || '';
      t.style.setProperty('--tc', color || '#3ef2ff');
      t.classList.toggle('small', !!small);
      t.classList.remove('hidden');
      t.style.animation = 'none';
      void t.offsetWidth;
      t.style.animation = '';
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => t.classList.add('hidden'), 1850);
    },

    bossWarning(on, name) {
      $('boss-warning').classList.toggle('hidden', !on);
      $('warning-lights').classList.toggle('on', !!on);
      if (on) {
        $('bw-name').textContent = name || '';
        restartAnim(app, 'shake-hard');
        setTimeout(() => app.classList.remove('shake-hard'), 700);
      }
    },

    bossBarBottom() {
      const bar = $('boss-bar');
      return bar.classList.contains('hidden') ? 0 : bar.getBoundingClientRect().bottom - app.getBoundingClientRect().top;
    },

    bossBar(show, name, phase, phases, pct, hit) {
      const bar = $('boss-bar');
      bar.classList.toggle('hidden', !show);
      if (!show) return;
      setText('boss-name', name);
      setText('boss-phase', `PHASE ${phase} / ${phases}`);
      $('boss-bar-fill').style.width = (pct * 100).toFixed(1) + '%';
      bar.querySelector('.boss-bar-ticks').style.background =
        `repeating-linear-gradient(90deg, transparent 0 calc(${100 / phases}% - 2px), #000 calc(${100 / phases}% - 2px) ${100 / phases}%)`;
      if (hit) restartAnim(bar, 'hit');
    },

    /* ---------- result screens ---------- */
    levelComplete(r, unlockedStage) {
      $('victory-kicker').textContent = r.boss ? 'BOSS DEFEATED' : 'LEVEL CLEARED';
      $('victory-kicker').className = 'panel-kicker ' + (r.boss ? 'c-orange' : 'c-green');
      $('victory-title').textContent = r.boss ? `${r.bossName.split(/[ ,]/)[0]} DESTROYED!` : `LEVEL ${r.level} COMPLETE`;
      $('v-score').textContent = fmt(r.score);
      $('v-wpm').textContent = r.wpm;
      $('v-acc').textContent = Math.round(r.acc * 100) + '%';
      $('v-bonus').textContent = '+' + fmt(r.bonus);
      const un = $('unlock-note');
      un.classList.toggle('hidden', !unlockedStage);
      if (unlockedStage) un.textContent = `★ SECTOR ${unlockedStage} UNLOCKED: ${L.STAGES[(unlockedStage - 1) % 5].name} ★`;
      const ev = $('evolve-note');
      ev.classList.toggle('hidden', !r.evolved);
      if (r.evolved) {
        drawShip($('evolve-canvas'), r.tier, 3);
        $('evolve-name').textContent = `${r.evolved.name} ${r.evolved.title}`;
      }
      $('btn-next').textContent = r.boss ? 'NEXT SECTOR ▶' : 'NEXT LEVEL ▶';
      this.show('screen-victory');
      setTimeout(() => $('btn-next').focus(), 50);
    },

    gameOver(r, isRecord) {
      $('go-reached').textContent = `REACHED LEVEL ${r.level} · ${r.stageName}`;
      $('go-record').classList.toggle('hidden', !isRecord);
      $('go-score').textContent = fmt(r.score);
      $('go-wpm').textContent = r.bestWpm;
      $('go-acc').textContent = Math.round(r.acc * 100) + '%';
      $('go-enemies').textContent = r.enemies;
      $('go-asteroids').textContent = r.asteroids;
      this.show('screen-gameover');
      setTimeout(() => $('btn-again').focus(), 50);
    },

    transition(level, done) {
      const s = L.stageOf(level);
      const info = L.STAGES[s % 5];
      this.setStage((s % 5) + 1);
      $('tr-sector').textContent = `SECTOR ${s + 1}` + (s >= 5 ? ` · LOOP ${Math.floor(s / 5) + 1}` : '');
      $('tr-name').textContent = info.name;
      $('tr-desc').textContent = info.desc;
      const scr = $('screen-transition');
      // restart CSS animations
      scr.querySelectorAll('.warp-lines, .transition-content').forEach((el) => {
        el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
      });
      this.show('screen-transition');
      setTimeout(() => { this.hideScreens(); done(); }, 2800);
    },

    /* ---------- start + map ---------- */
    refreshStart() {
      const d = Save.data;
      $('start-high').textContent = fmt(d.high);
      $('continue-level').textContent = 'LV ' + d.unlocked;
    },

    renderMap(onPick) {
      const d = Save.data;
      const cleared = new Set(d.cleared);
      const unlocked = d.unlocked;
      const maxStage = Math.max(5, Math.ceil(unlocked / 5));
      const curStage = L.stageOf(unlocked);

      // hangar
      const sp = Sprites.SHIPS[d.tier];
      drawShip($('hangar-canvas'), d.tier, 4);
      $('hangar-name').textContent = `${sp.name} ${sp.title}`;
      $('hangar-pips').innerHTML = Sprites.SHIPS.map((_, i) => `<i class="${i <= d.tier ? 'on' : ''}"></i>`).join('');
      $('hangar-tip').textContent = d.tier < Sprites.SHIPS.length - 1
        ? `Defeat ${L.STAGES[d.tier].boss} to evolve to ${Sprites.SHIPS[d.tier + 1].name}`
        : 'Fully evolved. The galaxy is yours.';

      // planet route
      document.querySelectorAll('.planet-node').forEach((node) => {
        const s = +node.dataset.sector - 1;
        node.classList.toggle('cleared', cleared.has((s + 1) * 5));
        node.classList.toggle('locked', s * 5 + 1 > unlocked);
        node.classList.toggle('current', s === Math.min(4, curStage));
      });
      $('route-fill').style.width = Math.min(100, (Math.min(4, curStage) / 4) * 100) + '%';

      // sector rows + level buttons (first 5 sectors; later loops replay these themes)
      document.querySelectorAll('.sector').forEach((row) => {
        const s = +row.dataset.sector - 1;
        const first = s * 5 + 1;
        row.classList.toggle('locked', first > unlocked);
        row.classList.toggle('cleared', cleared.has(first + 4));
        const box = row.querySelector('.levels');
        box.innerHTML = '';
        for (let lv = first; lv < first + 5; lv++) {
          const b = document.createElement('button');
          const boss = L.isBoss(lv);
          b.className = 'level-btn' + (boss ? ' boss' : '') + (cleared.has(lv) ? ' done' : '') + (lv === unlocked ? ' current' : '');
          b.textContent = boss ? 'B' + lv : lv;
          b.title = boss ? `Level ${lv}: ${L.STAGES[s].boss}` : `Level ${lv}`;
          b.disabled = lv > unlocked;
          b.addEventListener('click', () => onPick(lv));
          box.appendChild(b);
        }
      });
      // endless levels beyond sector 5
      let extra = $('extra-levels');
      if (unlocked > 25) {
        if (!extra) {
          extra = document.createElement('div');
          extra.id = 'extra-levels';
          extra.className = 'map-extra';
          $('sector-list').after(extra);
        }
        extra.innerHTML = '';
        const btn = document.createElement('button');
        btn.className = 'btn';
        btn.textContent = `DEEP SPACE · CONTINUE LV ${unlocked}`;
        btn.addEventListener('click', () => onPick(unlocked));
        extra.appendChild(btn);
      } else if (extra) extra.remove();
      void maxStage;
    },
  };

  TS.UI = UI;
})();
