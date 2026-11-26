/* =========================================================
   Retro sound effects — synthesised with WebAudio, no files.
   ========================================================= */
(function () {
  'use strict';

  let ctx = null;
  let master = null;
  let noiseBuf = null;
  let enabled = true;
  let lastType = 0;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  /** Square/saw/triangle blip with a pitch sweep. */
  function tone(type, f0, f1, dur, vol, delay) {
    if (!enabled || !ensure()) return;
    const t = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  /** Filtered noise burst (explosions, thrust). */
  function noise(dur, vol, fFrom, fTo, delay) {
    if (!enabled || !ensure()) return;
    const t = ctx.currentTime + (delay || 0);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(fFrom, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, fTo), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(master);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  const SFX = {
    type() {
      const now = performance.now();
      if (now - lastType < 25) return;
      lastType = now;
      tone('square', 880 + Math.random() * 120, 880, 0.03, 0.06);
    },
    error() { tone('square', 140, 90, 0.12, 0.12); },
    lock() { tone('square', 660, 990, 0.06, 0.08); },
    shoot() {
      tone('sawtooth', 520, 120, 0.22, 0.12);
      noise(0.18, 0.12, 3000, 400);
    },
    laser() {
      tone('sawtooth', 1400, 300, 0.35, 0.1);
      tone('square', 700, 160, 0.35, 0.06);
    },
    bolt() { tone('square', 1500, 900, 0.04, 0.04); },
    hit() { noise(0.12, 0.2, 2500, 300); },
    explode() {
      noise(0.45, 0.35, 1800, 60);
      tone('square', 180, 40, 0.3, 0.12);
    },
    rock() {
      noise(0.35, 0.3, 900, 50);
      tone('triangle', 120, 40, 0.3, 0.15);
    },
    damage() {
      tone('square', 220, 70, 0.35, 0.2);
      noise(0.3, 0.25, 1200, 80);
    },
    shield() { tone('triangle', 300, 900, 0.25, 0.12); },
    powerup(rarity) {
      const base = [523, 587, 659, 784][rarity || 0];
      [0, 1, 2, 3].forEach((i) => tone('square', base * Math.pow(1.26, i), base * Math.pow(1.26, i), 0.09, 0.1, i * 0.07));
      if (rarity >= 3) [0, 1, 2, 3, 4].forEach((i) => tone('triangle', 1046 * Math.pow(1.12, i), 1046, 0.1, 0.08, 0.3 + i * 0.06));
    },
    expire() { tone('square', 600, 200, 0.25, 0.08); },
    evolve() {
      [0, 1, 2, 3, 4, 5].forEach((i) => tone('square', 262 * Math.pow(1.19, i), 262 * Math.pow(1.19, i + 1), 0.12, 0.1, i * 0.09));
    },
    warning() {
      for (let i = 0; i < 4; i++) {
        tone('sawtooth', 440, 880, 0.35, 0.12, i * 0.7);
        tone('sawtooth', 880, 440, 0.35, 0.12, i * 0.7 + 0.35);
      }
    },
    bossHit() { noise(0.2, 0.3, 1500, 100); tone('square', 300, 120, 0.15, 0.12); },
    phase() { tone('sawtooth', 200, 60, 0.8, 0.18); noise(0.8, 0.3, 1200, 50); },
    bossDie() {
      for (let i = 0; i < 6; i++) noise(0.5, 0.35, 2000, 50, i * 0.32);
      tone('sawtooth', 300, 30, 2.2, 0.2);
    },
    level() { [0, 1, 2].forEach((i) => tone('square', 523 * Math.pow(1.335, i), 523 * Math.pow(1.335, i), 0.14, 0.1, i * 0.12)); },
    victory() {
      const notes = [523, 659, 784, 1046, 784, 1046];
      notes.forEach((f, i) => tone('square', f, f, 0.16, 0.11, i * 0.13));
    },
    gameover() {
      [440, 370, 311, 262].forEach((f, i) => tone('triangle', f, f * 0.97, 0.35, 0.15, i * 0.3));
    },
    click() { tone('square', 700, 700, 0.04, 0.06); },
  };

  window.TS = window.TS || {};
  TS.Audio = {
    unlock: ensure,
    play(name, arg) { if (SFX[name]) SFX[name](arg); },
    get enabled() { return enabled; },
    set enabled(v) { enabled = !!v; },
  };
})();
