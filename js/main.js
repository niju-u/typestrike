/* =========================================================
   Bootstrap: wires the UI, the game engine, input and saving.
   ========================================================= */
(function () {
  'use strict';

  const { UI, Audio, Levels: L } = TS;
  const $ = (id) => document.getElementById(id);
  const save = UI.Save.load();

  Audio.enabled = save.sound !== false;
  UI.setMuted(!Audio.enabled);
  UI.refreshStart();

  const game = new TS.Game($('game-canvas'), UI, {
    onLevelComplete(r) {
      const d = UI.Save.data;
      if (!d.cleared.includes(r.level)) d.cleared.push(r.level);
      const before = d.unlocked;
      d.unlocked = Math.max(d.unlocked, r.level + 1);
      d.high = Math.max(d.high, r.score);
      d.tier = Math.max(d.tier, r.tier);
      UI.Save.write();
      const newStage = r.boss && d.unlocked > before ? L.stageOf(r.level + 1) + 1 : 0;
      // short beat before the results; skip if the player has already moved on
      setTimeout(() => {
        if (game.phase === 'done' && game.level === r.level) UI.levelComplete(r, newStage);
      }, r.boss ? 200 : 600);
    },
    onGameOver(r) {
      const d = UI.Save.data;
      const record = r.score > d.high;
      d.high = Math.max(d.high, r.score);
      UI.Save.write();
      UI.gameOver(r, record && r.score > 0);
    },
  });

  /* ---------- flow ---------- */
  function startRun(level) {
    Audio.unlock();
    UI.hideScreens();
    focusInput(); // iOS only opens the keyboard from inside the tap itself
    const go = () => {
      UI.setPlaying(true);
      game.newRun(level, UI.Save.data.tier);
      game.updateArea();
      focusInput();
    };
    if (level % L.LEVELS_PER_STAGE === 1) UI.transition(level, go);
    else go();
  }

  function nextLevel() {
    const level = game.level + 1;
    UI.hideScreens();
    focusInput();
    const go = () => {
      UI.setPlaying(true);
      game.startLevel(level);
      focusInput();
    };
    if (level % L.LEVELS_PER_STAGE === 1) { UI.setPlaying(false); UI.transition(level, go); }
    else go();
  }

  function toMenu() {
    game.stop();
    game.paused = false;
    UI.setPlaying(false);
    UI.setStage(1);
    UI.refreshStart();
    UI.show('screen-start');
    $('type-input').blur();
  }

  function pause() {
    if (!game.playing || game.paused) return;
    game.paused = true;
    UI.show('screen-pause');
    setTimeout(() => $('btn-resume').focus(), 30);
  }

  function resume() {
    if (!game.paused) return;
    game.paused = false;
    game.last = performance.now();
    UI.hideScreens();
    focusInput();
  }

  function openMap() {
    UI.renderMap((lv) => { Audio.play('click'); startRun(lv); });
    UI.show('screen-map');
  }

  /* ---------- buttons ---------- */
  const click = (id, fn) => $(id).addEventListener('click', (e) => { Audio.unlock(); Audio.play('click'); fn(e); });
  click('btn-continue', () => startRun(UI.Save.data.unlocked));
  click('btn-new', () => startRun(1));
  click('btn-map', openMap);
  click('btn-howto', () => UI.show('screen-howto'));
  document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => { Audio.play('click'); UI.refreshStart(); UI.show('screen-start'); }));
  click('btn-pause', pause);
  click('btn-resume', resume);
  click('btn-restart', () => { UI.hideScreens(); game.restartLevel(); focusInput(); });
  click('btn-pause-menu', toMenu);
  click('btn-next', nextLevel);
  click('btn-victory-menu', toMenu);
  click('btn-again', () => startRun(game.level));
  click('btn-go-menu', toMenu);

  function setSound(on) {
    Audio.enabled = on;
    UI.Save.data.sound = on;
    UI.Save.write();
    UI.setMuted(!on);
  }
  click('btn-sound', () => setSound(!Audio.enabled));
  $('toggle-sound').addEventListener('change', (e) => setSound(e.target.checked));

  /* ---------- keyboard ---------- */
  const inGame = () => UI.current === null && game.playing && !game.paused;

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;

    if (k === 'Tab') {
      e.preventDefault();
      if (inGame()) pause();
      else if (game.paused) resume();
      return;
    }

    if (inGame()) {
      if (k === 'Escape') { e.preventDefault(); game.handleEscape(); return; }
      if (k === 'Backspace') { e.preventDefault(); game.handleBackspace(); return; }
      if (k.length === 1 && /[a-z]/i.test(k)) {
        e.preventDefault();
        game.handleChar(k);
      }
      return;
    }

    // menus
    if (k === 'Escape') {
      if (game.paused) return resume();
      if (UI.current === 'screen-map' || UI.current === 'screen-howto') { UI.refreshStart(); UI.show('screen-start'); }
      return;
    }
    if (k === 'Enter' && UI.current === 'screen-start' && document.activeElement === document.body) {
      e.preventDefault();
      Audio.unlock();
      startRun(UI.Save.data.unlocked);
    }
  });

  /* ---------- mobile / soft keyboard ---------- */
  const input = $('type-input');
  function focusInput() {
    // only steal focus on touch devices, desktop uses window keydown
    if (UI.isTouch()) input.focus({ preventScroll: true });
  }
  input.addEventListener('input', () => {
    const v = input.value;
    input.value = '';
    if (!inGame()) return;
    for (const ch of v) if (/[a-z]/i.test(ch)) game.handleChar(ch);
  });
  // taps must not move focus away from the input, or the keyboard closes again
  $('app').addEventListener('mousedown', (e) => { if (UI.isTouch() && inGame()) e.preventDefault(); });
  $('app').addEventListener('click', (e) => {
    if (UI.isTouch() && inGame() && !e.target.closest('button')) input.focus({ preventScroll: true });
  });
  input.addEventListener('focus', () => $('app').classList.add('kb-focus'));
  input.addEventListener('blur', () => $('app').classList.remove('kb-focus'));

  /* ---------- auto-pause ---------- */
  window.addEventListener('blur', () => { if (inGame()) pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && inGame()) pause(); });

  /* ---------- HUD refresh + layout ---------- */
  let areaTimer = 0;
  function hudLoop() {
    if (game.run && game.phase !== 'idle') UI.hud(game.hudState());
    requestAnimationFrame(hudLoop);
  }
  requestAnimationFrame(hudLoop);
  window.addEventListener('resize', () => {
    clearTimeout(areaTimer);
    areaTimer = setTimeout(() => game.updateArea(), 120);
  });

  if (window.visualViewport) {
    const fit = () => game.resize();
    window.visualViewport.addEventListener('resize', fit);
    window.visualViewport.addEventListener('scroll', fit);
  }

  // make sure the pixel font is ready before canvas text is measured
  if (document.fonts && document.fonts.load) {
    document.fonts.load('12px "Press Start 2P"').then(() => game.resize(true)).catch(() => {});
  }

  // debug handle for testing in the console
  window.__game = game;
})();
