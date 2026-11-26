/* =========================================================
   Word bank — bucketed by length, with an "advanced" pool
   that is mixed in for later sectors.
   ========================================================= */
(function () {
  'use strict';

  const BASIC = `
    go up at it on in no so we be do by to my ox
    sun sky ray orb ion gas hot red ice arc fly run zap hit aim jet war fox owl
    bat cat dog ant bee elk emu yak cow pig hen egg cup map key box fan gem
    oil ink jam pan pen pot rug toy van web zip wax dot fog hue joy lid mud
    nap oak pea rim sap tag tip tub urn vat wig yen zoo axe bow cap dew
    star moon nova void dust beam zoom fire bolt blue gold dark core warp
    ship ring jump wave glow nose fuel dock hull wing tail rock iron byte
    code data fast slow time zone mars luna halo apex flux echo sync grid
    node rift sonic hero king lion wolf bear frog fish bird tree leaf seed
    rain snow wind cold heat lava mist cave hill lake road path door gate
    wall tower city town home farm mine coal salt sand glass stone metal
    orbit comet laser rocket alien radar pilot cargo boost blast storm
    nebula galaxy plasma photon proton quasar meteor saturn jupiter venus
    pluto solar lunar stellar cosmos vector engine thrust shield armor
    cannon turret hangar beacon signal portal hyper launch charge impact
    crater vortex zenith nadir summit marble castle dragon knight wizard
    garden market planet silver golden yellow purple orange violet bright
    shadow danger escape rescue danger target sector arcade pixel retro
    combat battle attack defend pursue invade hunter ranger falcon raven
    comet spark flare blaze ember frost storm thunder lightning
    asteroid spaceship starship mothership satellite telescope
    astronaut cosmonaut spacesuit gravity momentum velocity distance
    universe infinity eclipse aurora horizon frontier explorer navigator
    commander captain squadron formation interceptor battleship
    `;

  const ADVANCED = `
    zephyr quartz glyph crypt sphinx rhythm lynx myth nymph pixie
    jinx fjord kayak quirk vixen waltz zealot quasar cipher wraith
    phantom specter abyss enigma paradox sigil oxide prism helix
    vertex zodiac oxygen xenon krypton neutron electron positron
    gyroscope magnetar pulsar singularity wormhole antimatter
    hyperdrive subspace ionized molecular nebulous luminous
    obsidian labyrinth juxtapose quixotic rhapsody symphony
    exquisite xylophone zirconium vanguard vigilant juggernaut
    leviathan behemoth colossus titanium tungsten chromium
    cryogenic holographic quantum algorithm syzygy parallax
    perihelion aphelion equinox solstice meridian latitude
    longitude trajectory propulsion combustion ignition
    oscillate synthesize crystalline phosphorus mercurial
    `;

  function bucket(text) {
    const out = {};
    const seen = new Set();
    text.split(/\s+/).forEach((w) => {
      w = w.trim().toLowerCase();
      if (!w || !/^[a-z]+$/.test(w) || seen.has(w)) return;
      seen.add(w);
      (out[w.length] = out[w.length] || []).push(w);
    });
    return out;
  }

  const basic = bucket(BASIC);
  const advanced = bucket(ADVANCED);

  function candidates(min, max, hard) {
    let list = [];
    for (let n = min; n <= max; n++) {
      if (basic[n]) list = list.concat(basic[n]);
      // advanced words are mixed in with a weight that grows with difficulty
      if (hard > 0 && advanced[n]) {
        for (let k = 0; k < hard; k++) list = list.concat(advanced[n]);
      }
    }
    return list;
  }

  const cache = new Map();
  const recent = [];

  /**
   * Pick a word with length in [min, max].
   * avoidFirst: Set of first letters already used by on-screen targets
   *             (keeps auto-targeting unambiguous).
   * hard: 0..3 — how strongly to mix in the advanced vocabulary.
   */
  function pick(min, max, avoidFirst, hard) {
    hard = hard || 0;
    const key = min + ':' + max + ':' + hard;
    let list = cache.get(key);
    if (!list) {
      list = candidates(min, max, hard);
      if (!list.length) list = candidates(3, 6, 0);
      cache.set(key, list);
    }
    let best = null;
    for (let tries = 0; tries < 40; tries++) {
      const w = list[(Math.random() * list.length) | 0];
      if (avoidFirst && avoidFirst.has(w[0])) continue;
      if (recent.includes(w) && tries < 30) continue;
      best = w;
      break;
    }
    if (!best) {
      // fall back to any word whose first letter is free, scanning the whole pool
      const free = list.filter((w) => !avoidFirst || !avoidFirst.has(w[0]));
      best = free.length ? free[(Math.random() * free.length) | 0] : list[(Math.random() * list.length) | 0];
    }
    recent.push(best);
    if (recent.length > 24) recent.shift();
    return best;
  }

  window.TS = window.TS || {};
  TS.Words = { pick };
})();
