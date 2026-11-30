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

  const MORE = `
    act age air arm art ask bad bag bed big bit box boy bus buy car cut day den dig ear eat end eye far fit
    fur get gym hat hop hub ice ink jaw job joy key kit leg log man mix net new nut odd old one own paw pay
    pin pod ray red rob row run saw sea set shy sit six ski spy tax tea ten tie top try two use vet vow war
    way win wow yes yet zap able acid army atom aura away back ball band bank base bell bird boat bone book
    buzz camp card cash chip city claw clay coin crew cube dash deck dish dive door draw drop drum earn east
    edge epic even exit face fact fall film find flag flip foam fork fuse game gate gear gift goal grip hail
    hand harp hawk hide holy horn icon idea inch item jade join jolt jump keen kick kite knot land leap lens
    lime link lock loop maze melt mind moss nail nest next note oath oven pack palm path peak pine plan quad
    quiz race raft ramp ruby rush sail seal skin soap spin team tide torch tune unit vast veil view vine volt
    walk whip wing yard yarn zero amber angel apple arrow badge beach blade blank blink block board brave
    brick brush cabin cable chain chase chess cliff cloud coast craft crane crash crown dance delta diver
    dodge drift eager eagle earth elite enter equal event fable fancy fence fiber field flame flash fleet
    flood focus forge ghost giant globe grain grape green guard guide habit happy heart hover human image
    index input ivory joint jolly joker judge juice karma knife known label large layer lemon level light
    logic lucky magic major maple march medal minor motor mount music night noble noise north ocean olive
    onion orbit otter outer paint panel paper patch phase piano pilot plane plant point power pride prime
    prize queen quest quick quiet racer radio rainy ranch rapid reach ready rider river robot rover royal
    scale scene scout shade shape sharp shift shine shock skill slide smart smoke solid sound south spear
    speed spice spike spray squad stack stage steam steel stern sting strap super surge sweep swift table
    thorn tiger titan toast token touch tower trace track trail train tribe truck trust ultra under union
    unity upper urban usual valid value vapor vault video vigor visor vital vivid voice wagon watch water
    whale wheel white world woven wrist yacht yield young youth zebra zesty action almond anchor answer arctic
    autumn bamboo basket beacon beyond blazer bridge bronze bubble button candle canyon carbon carpet center
    circle cobalt column copper cosmic cradle credit crisis cruise custom dagger decode deploy desert device
    dinner divide double driver eleven empire energy enrich expert fabric factor famous filter finger fierce
    flight flower forest formal fossil freeze frozen future gallop gather genius glider global gravel guitar
    hammer harbor hazard helmet hollow honest humble hybrid icicle impact indigo insect island itself jacket
    jigsaw jungle junior kernel kettle kindle kitten ladder launch leader legend lumber magnet manual marine
    master matrix method mirror mobile module muscle mystic narrow native nature needle nickel nimble normal
    notice number object office online option origin oxygen oyster palace parade patrol pebble pepper photon
    pirate pocket points prince puzzle python quaver quartz rabbit radius random ravine reason record reflex
    remote ribbon ripple rocket rubber runner saddle safari sailor salute sample school scroll search season
    secret sensor shower simple sketch smooth socket spiral spirit spring square static stream string strong
    sunset switch system tablet talent temple tennis theory ticket timber toggle travel treaty tunnel twelve
    unique unlock update upward useful valley vector velvet vessel victor violin virtue vision volume walnut
    wander weapon window winter wisdom wonder yogurt zigzag zipper ability academy account advance airlock
    airship alchemy amazing ancient android anomaly antenna archive armored arrival balance balloon battery
    bearing blaster blossom bravery breaker broadly cabinet caliber capsule capture captain caravan cascade
    central chamber channel chapter chemist circuit classic climate cluster collide combine command compass
    complex concept connect console contact control courage crystal current cyclone defense deposit diagram
    digital discover display dolphin dynamic eclipse element emerald emperor endless enforce evident examine
    explode explore extreme faculty falling fantasy fiction fighter firefly fission flannel forward fragile
    freedom freight gallery gateway general genuine geology glacier granite gravity grenade habitat halogen
    hammock harvest healthy history horizon hostile hundred iceberg iguana illegal imagine impulse include
    inertia initial invader isotope jackpot javelin journal journey justice ketchup keyhole kinetic kingdom
    landing lantern leather liberty library machine maximum measure mercury message mineral miracle mission
    mixture monster morning mustard mystery natural network neutral nothing nuclear nucleus obscure observe
    octagon offense opening optical orbiter outpost outside oxidize package painter panther passage pattern
    penguin perfect phoenix physics pioneer plastic platoon popular powered present primary problem process
    project protect pyramid quantum quarter quicken quilted radiant railway rainbow reactor rebound recover
    reflect release repairs rescuer reserve resolve reverse routine sandbox satchel science scanner
    seaside segment shelter shooter silence skyline soldier special sparkle station stellar storage strange
    stealth success summary sunrise surface survive tactics teacher texture thermal thunder titanic tornado
    torpedo transit trigger trooper turbine twister typhoon uniform unknown upgrade utility vaccine vampire
    vehicle venture village vintage visible volcano voltage voyager warhead warrior weather welcome western
    whisper witness yawning younger zealous zeppelin absolute accurate activate aircraft airspace alliance
    altitude ambition antidote aperture approach assemble atlantic audience backbone backpack ballista
    beginner birthday blackout blizzard boundary bracelet building calendar campaign capacity cardinal
    carnival catalyst category chemical chipmunk clockwork colonial commando compound computer conquest
    corridor creature critical crossbow cupboard daybreak daylight deadline decision defender delivery
    detector diameter dinosaur disaster distance dominant downfall dramatic dynamite earphone eclipsed
    electric elephant elevator emission emperors engineer envelope equation exchange exposure fearless
    festival firewall flagship flamingo formulas fountain fragment friendly frontier function galactic
    gasoline generate geometry gladiator glorious graphite guardian hardware headlong heritage highland
    homeland humanity hydrogen identity illusion imperial incident industry infinite infrared innocent
    intercom invasion invented inventor isolated jeopardy joystick jubilant junction jamboree kangaroo
    keyboard keystone kilogram kilowatt language laughter lavender lifeboat lifetime lockdown
    machines magnetic maneuver marathon material mechanic medicine megaphone memorial midnight military
    minerals molecule momentum monolith mountain movement multiply mushroom national navigate nebulous
    nocturne northern notebook observer obstacle official operator opponent optimist ordinary organism
    overcome overhaul overload oxidizer paradise parallel particle patience pavilion pendulum peaceful
    pinnacle platinum polaroid position postcard powerful precious pressure prisoner progress protocol
    prototype quadrant quantity question quotient radiance railroad reaction rebellion recharge recovery
    redshift register relative renegade research resource restless rotation sandwich sapphire scenario
    schedule scorpion sequence sergeant shipyard shoulder skeleton skirmish snapshot software solution
    spectrum sprinter squadron standard starfish starship strategy strength struggle stunning sunlight
    surprise surround survival survivor swimming symmetry tactical tangible teammate teleport terminal
    thirteen thousand threaten timeless tomorrow training transfer traveler treasure triangle tropical
    turbofan twilight ultimate umbrella uncommon universe unlocked upheaval username vacation validate
    vanquish vastness velocity vertical vicinity victory volcanic warplane warranty waterway weakness weaponry
    wildfire windmill wireless yearbook yearling abandoned accompany adventure advantage aerospace afterglow
    alignment ambulance amplifier apparatus artifacts asteroids astronomy atmosphere attention automatic
    avalanche beginning benchmark biosphere blueprint bombshell breakneck brilliant broadcast butterfly
    calculate carefully cartridge celebrate celestial centurion challenge champions character chemistry
    chocolate chronicle cockroach colonists commander companion component condition confident construct
    continent crocodile crossfire dangerous dashboard daredevil dauntless deception defensive departure
    destroyer detonator different dimension direction discharge discovery dispersal duplicate earthling
    education effective elaborate elevation emergency encounter endurance energetic equipment essential
    evolution excellent exclusive execution existence expansion explosion extension fantastic federation
    fireworks flashback forgotten formation fortified framework frequency frostbite furniture galvanize
    gathering generator geography grapefruit gravitate guideline gyroscope hailstone happiness hardcover
    harmonica headlight heartbeat hexagonal hibernate highlight hurricane hydraulic hypernova identical
    ignorance immediate implosion important incursion independent indicator inflation influence intellect
    intensity intercept interface intrepid invisible isosceles jackknife jellyfish judgement
    juxtapose kilometer kinematic knowledge labyrinth landscape launching legendary lifeguard lightyear
    limestone limitless liquefied longitude luminance machinery magnitude marvelous mechanism megahertz
    messenger meteorite microchip microwave millennia milestone minefield moonlight multitude narrative
    navigator necessary networked nightfall nightmare northward nutrition objective obsidian offensive
    onslaught operation oscillate outskirts overdrive overpower pantomime passenger patrolman peninsula
    perimeter permanent pineapple planetary platforms polarized porcupine potential precision president
    primitive principle processor projector propeller protector quadruple qualified quicksand radiation
    raspberry realistic recurrent reference reflector reinforce relentless rendition replicate resonance
    responded revolving rotations sandstorm satellite saxophone scientist searching secondary selection
    sensation september shipwreck simulator snowflake something soundwave spaceship spearhead spectacle
    spotlight stability starboard starlight statement strategic structure submarine substance surrender
    survivors suspended symphony tactician tangerine technical telegraph telemetry telephone telescope
    temporary terminate territory threshold tormented transform translate transport traveling treadmill
    triumphant turbulent ultimatum unfolding universal untouched valentine vanishing vaporizer variation
    vegetable vengeance ventilate vibration vigilance viewpoint virtually volunteer wandering waterfall
    wavefront weathered whirlpool whirlwind wonderful workbench workplace xylophone yesterday youngster
    zookeeper absorption acceptance accelerate adventurer aggression ammunition amphibians apocalypse
    apparition artificial assignment astronauts astronomer attachment background ballistics barricades
    basketball battlefield beneficial binoculars blackboard blacksmith blockbuster bombarding boundaries
    breakwater broadsword calculator catapulted centrifuge challenger chandelier characters checkpoint
    chronicles collection combustion commanders commercial completely conclusion confidence connection
    controlled conversion coordinate cultivated daydreamer decelerate declassify definition deflection
    dependable deployment descending desolation detachment determined detonation diagnostic difference
    dimensions discharged discoverer distortion downstream earthbound earthquake efficiency electrical
    electronic elliptical employment encryption engineered equivalent evaluation evaporated excavation
    excitement expedition experience experiment explosives extinction firefights flashlight floodlight
    foundation friendship frustrated generation geological geothermal goalkeeper government graduation
    gravitated greenhouse groundwork guardhouse habitation handcuffed harmonious heliograph
    hemisphere historical homecoming hovercraft hydroplane hyperspace hypersonic illuminate imaginable
    impossible incredible indigenous industrial inevitable initialize innovation instrument integrated
    investment invincible ionosphere journalist jubilation juggernaut kilometers kingfisher laboratory
    leadership lieutenant lighthouse locomotion locomotive luminosity maelstroms magnetized mainframes
    manuscript mastermind mechanical memorandum methodical microphone microscope militarize millennium
    motherland motherboard mysterious navigation networking neutralize nightstick northbound obligation
    obliterate obstructed occupation opposition oscillator outlandish outperform overloaded overpowers
    overthrown parachutes paratroops particular peacemaker percussion periscopes persistent phenomenon
    philosophy photograph pioneering planetoids playground population powerhouse precaution prediction
    preventing projectile propellant propulsion protection prototypes punishment quarantine quaternary
    questioned radiometer reactivate reclaimed recognized reconsider redemption reflecting regenerate
    reluctance renovation repository resilience resistance resolution respirator revolution rotational
    satellites scientific searchlight settlement shockwaves simulation skyscraper solar spacecraft spacewalks
    spectators stabilizer statistics stratagems strawberry stronghold submarines
    successful supersonic supervisor suspension switchgear tactically technology telepathic
    television tenderness terraforms theatrical themselves thermostat threatened thunderous tournament
    trajectory transistor transition transponder triangular turbulence typewriter ultrasonic underwater
    undefeated unexpected university unstoppable unyielding utilizing vanquisher ventilator vertebrate
    victorious vigorously visibility vulnerable wastelands watercolor watchtower wavelength weaponless
    weightless wilderness windshield worldwide yardsticks yesteryear youthfully zoological accelerator
    achievement acquisition affirmative aggravation agriculture alternative anniversary antigravity
    approximate arrangement atmospheric backpacking battlefront beautifully bombardment calculation
    calibration cartography catastrophe celebration certificate combination communicate competition
    compression confederate consequence containment controlling counterpart declaration demonstrate
    destination destruction development directional disassemble disposition distinctive earthenware
    electricity electronics elimination emplacement encounters endangering engineering entertainer environment
    equilibrium examination expeditions exploration exponential extravagant fabrication firefighter
    flamboyance fluorescent forthcoming gravitation grandfather grasshopper groundbreak handwriting
    headquarter heavyweight highlighter horseradish hospitality hyperactive illuminated imagination
    immortality information inspiration installment instruction instruments intelligent interceptor
    interesting intervening investigate irradiation journalists jurisdiction kaleidoscope kinetically
    kindhearted kilocalorie lightweight luminescent magnificent maintenance manufacture masterpiece
    measurement millimeters mothership necessarily neutralizer observation observatory obstruction
    operational opportunity orchestrate outstanding overpowered participant penetration performance
    permutation personality perspective photography playgrounds possibility predicament preparation
    preservation programming prominently proposition pyrotechnic qualitative quarterback questioning
    radioactive rattlesnake recognition reconnaissance refrigerate reliability replacement restoration
    retaliation sensational shipbuilder significant speculation spontaneous stratosphere
    substantial supercharge supervision surrounding synthesizer technically temperature territorial
    thermometer transaction translation transmitter transparent trapezoidal treacherous triumphantly
    ultraviolet unavoidable underground unification unimportant utilization vaporizing ventilation versatility
    videography voluntarily warehousing watchmaking waterproofs weatherproof whereabouts withdrawals
    woodworking xylophonist youngsters zoologists acceleration accumulation annihilation appreciation
    architecture astrophysics battleground breakthrough championship civilization commencement commissioned
    conservation constellation construction contribution coordination cosmological decommission deceleration
    demonstrator disintegrate displacement encyclopedia entanglement experimental extinguisher gravitations
    headquarters hydrodynamic illumination independence intelligence interception interstellar intervention
    introduction laboratories liberation magnetically magnetometer marksmanship mathematical metamorphism
    neighborhood nevertheless northeastern obliteration organization oscillations oversimplify
    photographer productivity professional quantization quarterfinal questionable radiotherapy refrigerator
    regeneration relationship resurrection satisfaction significance spectrometer subterranean surveillance
    technologies thunderstorm transmission troubleshoot underwritten universality verification
    wholehearted zoogeography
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

  const basic = bucket(BASIC + MORE);
  const full = bucket(BASIC + MORE + ADVANCED);
  const MAX_LEN = 12;

  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  /* One shuffled deck per length. A word is not dealt again until its deck
     has run low, and decks carry on from level to level. */
  const decks = new Map();
  function deal(len, avoidFirst, hard) {
    const key = len + (hard ? 'h' : '');
    const source = (hard ? full : basic)[len] || [];
    const free = (w) => !avoidFirst || !avoidFirst.has(w[0]);
    let deck = decks.get(key);
    if (!deck) decks.set(key, (deck = shuffle(source.slice())));
    let i = deck.findIndex(free);
    if (i < 0) {
      // nothing left that fits: shuffle the dealt words in behind the rest
      const left = new Set(deck);
      deck.push(...shuffle(source.filter((w) => !left.has(w))));
      i = deck.findIndex(free);
    }
    return i < 0 ? null : deck.splice(i, 1)[0];
  }

  /**
   * Deal a word of about `length` letters (fractions are rounded randomly,
   * so 4.25 gives mostly 4s and some 5s).
   * avoidFirst: first letters already on screen, so targeting stays unambiguous.
   * hard: also use the advanced vocabulary.
   */
  function pick(length, avoidFirst, hard) {
    const n = Math.max(2, Math.min(MAX_LEN, Math.floor(length + Math.random())));
    for (const step of [0, -1, 1, -2, 2]) {
      const w = deal(n + step, avoidFirst, hard);
      if (w) return w;
    }
    return deal(n, null, hard); // every letter is taken
  }

  window.TS = window.TS || {};
  TS.Words = { pick, MAX_LEN };
})();
