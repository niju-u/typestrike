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

  const EVERYDAY = `
    ah am an as ax eh ha hi if is me of oh or pi um us ace add ado ago aid ale and ape ark ash ate awe bar
    bay beg bet bib bid bin bog boo bud bug bun but bye cab can cob cod cog con coo cry cub cue cud dab dad
    dam did dim din dip doe don dry dub due dug duo dye eel ego elf elm eon era eve ewe fad fed fee fen few
    fib fig fin fir fix flu foe for fry fun gab gag gal gap gel gig gnu got gum guy had ham has hay hem her
    hew hid him hip his hog how hug hum hut ill imp inn its ivy jab jay jig jog jot jug jut keg ken kin kid
    lab lad lag lap law lay led lee let lie lip lit lob lot low mad mat max may men met mob mom mop mow mug
    nab nag nay nib nil nip nit nod nor not now oar oat off oft ore our out owe pad pal par pat pep per pet
    pew pie ply pop pro pry pub pug pup put quo rag ram rat raw rib rid rig rip rot rub rum rut rye sad sat
    say sew she sip sir sly sob son sow soy spa sub sue sum tab tan tap tar tee the thy tin toe ton too tot
    tow tug vex via vie vim wad wag was wed wee wet who why wit woe wok won woo wry yam yap yaw yep yip you
    yum zag zen ache acre afar aide airy ajar akin alas ally alto amid anew arch area arid aunt auto avid
    axis axle bait bake bald balm bark barn bash bask bath bead beak bean beat beef beep bend best bike bind
    bite blob blog blot blow blur body boil bond boom boot born boss both bowl brag brew brim buck bulb bulk
    bull bump bunk buoy burn bush busy cage cake calf call calm cane cape care cart case cast cell chat chef
    chew chin chop clap clip clog club clue coat coil cola colt comb cone cook cool cope copy cord cork corn
    cost cozy crab crib crop crow curb cure curl damp dare dart dawn deal dear debt deed deep deer desk dial
    dice diet dime dine dirt disc doll dome done dose dove down doze drag dual duck duel dune dusk duty each
    ease easy edit else emit envy ever fade fair fake fang fare fawn fear feat feed feel fern file fill fine
    firm fist five flat flaw flea flow foil fold folk fond food fool foot fort four free full fund fury fuss
    gala gang gasp gaze germ girl give glad glee glue goat golf gong good gown grab gray grew grin grow gulf
    gust hair half hall halt hang hard hare heal heap hear heel heir help herb herd here high hike hint hire
    hive hold hole hood hoof hook hope host hour huge hunt hurl hush husk hymn idle idol into iris isle itch
    jail jazz jeep jest jive joke jury just kale keel kelp kept kiln kind kiwi knee knew knob know lace lack
    lady lamb lamp lane last late lawn lazy lead lean left lend less lick life lift like limb line lint list
    live loaf loan loft logo lone long look lord lose loud love luck lung lure made maid mail main make mall
    malt many mark mask mast math meal mean meat meet mend menu mesh mild mile milk mill mint miss moat mode
    mole monk mood mule muse name navy near neat neck need nerd news nice nine noon norm noun numb obey oboe
    odds odor okay omen omit once only onyx opal open oral ouch oval over pace page paid pail pair pale pane
    park part pass past pave pear peek peel perk pest pick pier pike pile pill pink pint pipe play plot plow
    plug plum plus poem poet poke pole poll polo pond pony pool poor port pose post pour prey prop pull pulp
    pump pure push quay quip quit raid rail rake rank rare rash rate read real rear reed reef rely rent rest
    rice rich ride riot ripe rise risk roam roar robe roll roof room root rope rose ruin rule rung rust safe
    saga sage sale same sang save scan seam seat seek seem self sell send shed shin shoe shop shot show shut
    side sigh sign silk sing sink site size skip slab slam sled slim slip slot snap soak soar sock sofa soft
    soil sole solo some song soon soul soup sour span spot spun stag stay stem step stew stir stop such suit
    sure surf swan swap swim tack take tale talk tall tame tank tape task taxi tear tell tend tent term test
    text thaw them then thin thud thus tick tidy tile till tilt tiny tire toad told tomb tone tool tour tray
    trek trim trio trip true tuna turf turn tusk twig twin type ugly undo upon urge used user vain vane verb
    very vest veto vial vibe vice visa vote wade wage wait wake wand want ward wary wash wasp watt weak wear
    weed week well went west what when whim wide wild will wilt wine wink wipe wire wise wish with wool word
    work worm worn wrap wren yawn year yell yelp yoga yolk your yoyo zest zinc about above acorn acute adapt
    adept admit adobe adopt adore adult after again agent agile aging agree ahead aisle alarm album alert
    alike alive alley allow alloy aloft alone along aloud alpha alter amaze amble ample amuse angle angry
    ankle apron arena argue arise aroma array aside asset attic audio avoid await awake award aware bacon
    badly bagel baker banjo basic basil basin baton beard beast begin being below bench berry birth black
    bland blend bless blimp blind bliss bloom bluff blunt blush bonus booth bound boxer brain brand brass
    bread break breed bring brink brisk broad broom broth brown build bulky bunch bunny burst buyer cacao
    cache camel canal candy canoe canon carol carry catch cause cedar chair chalk champ chant chaos charm
    chart check cheek cheer chest chief child chili chill chime chirp choir chord chunk cider civic claim
    clamp clash class clean clear clerk click climb cling cloak clock clone close cloth clown coach cobra
    cocoa color comic comma coral couch cough count court cover crack crank crate crawl crazy cream creek
    creep crest crisp cross crowd crumb crush crust cubic curly curry curve cycle daily dairy daisy dealt
    debut decal decoy delay dense depot depth derby diary digit diner dingo disco ditch dizzy dough doubt
    dozen draft drain drama dream dress dried drill drink drive drone drove dryer dusty dwarf dwell easel
    ebony eight elbow empty enemy enjoy entry envoy epoch equip erase error essay every exact exert exile
    exist extra fairy faith false favor feast ferry fetch fever fifty fight final finch first fixed flair
    flask float flock floor flour fluff fluid flush flute foggy folio force forty forum found frail frame
    fresh fried frill front frown fruit fudge fully funny fuzzy gauge gavel gecko genie genre giddy given
    gizmo glare gleam glide gloom glory gloss glove goose gourd grace grade grand grant graph grasp grass
    gravy graze great greet grill grind groom group grove growl guess guest guild gusto handy hardy haste
    hatch haven hazel heavy hedge hefty hello hinge hippo hobby hoist honey honor horse hotel hound house
    hunch hurry husky hyena ideal igloo inlet inner issue jaunt jeans jelly jewel joust jumbo jumpy kebab
    kneel knock koala kudos ladle lance larva lasso latch later laugh leafy learn lease leash least leave
    ledge legal lever limit linen liner liver llama lobby local lodge lofty loose lotus lower loyal lunch
    lunge lyric macho manor marsh mason match mayor melon mercy merge merry messy midst might mimic mocha
    model moist money month moose mossy motel motif motto mound mouse mouth movie mulch mural naive nasty
    naval never newer niche niece ninja ninth noisy nomad notch novel nudge nurse nutty nylon oasis occur
    offer often omega opera optic order organ ought ounce ozone panda pasta paste patio pause peace peach
    pearl pecan pedal penny perch petal petty phone photo pinch pitch pivot pizza place plaid plain plank
    plate plaza pluck plume plump plush poise poker polar polka poppy porch pouch pound prank press price
    print probe proof proud prove prowl prune pulse punch pupil puppy purse quack quail quake query quill
    quilt quota quote rally ratio react realm rebel recap refer reign relax relay relic remix repay reply
    reset rhino rhyme ridge rifle right rinse ripen risky rival roast robin rocky rogue roost rough round
    rouse route rowdy rugby ruler rumor rural rusty salad salsa salty sauce sauna savor scare scarf scary
    scone scoop scope score scrap screw scrub sedan sense serve seven shack shaft shake shaky shark shave
    shawl sheep sheet shelf shell shiny shirt shore short shout shove shrub shrug siege sight silly since
    siren sixth sixty skate skull slack slang slate sleek sleep sleet slice slick slope sloth slush small
    smell smile smith snack snail snake snare sneak snore snout sober solve sonar sorry spare speak spell
    spend spill spine spoke spoon sport spout spree sprig spurt squid staff stain stair stake stale stalk
    stall stamp stand stare start state steal steep steer stick stiff still stock stomp stool stoop store
    stork story stove straw strip study stuff stump style sugar suite sunny sushi swamp swarm sweat sweet
    swell swing swirl sword syrup tally talon tango tardy tasty taunt teach tempo tenor tenth thank theme
    there thick thigh thing think third those three throw thumb tidal tight timer timid title today tonic
    tooth topaz topic total totem tough towel toxic trade trait tramp trash tread treat trend trial trick
    troop trout truce truly trunk truth tulip tunic tutor tweak twice twirl twist uncle uncut undue unify
    unite until upset usage usher utter vague valor valve vegan venom venue verge verse villa vinyl viola
    visit vista vocal vogue voter vouch vowel wafer wager waist waste weary weave wedge weird wheat where
    which while whirl whole widen width wield windy witty woman worry worth wreck write wrong yearn yeast
    yummy zippy absent absorb accent accept access across active adjust admire advice afford afraid agenda
    agreed almost amount animal annual anthem anyone appeal appear around arrest arrive artist ascend ashore
    asleep assert assist assume attach attend author avenue badger bakery ballad banana bandit banner barely
    barrel beaker beauty beaver become before behave behind belief belong better bishop bitter bonnet border
    borrow bottle bottom bounce branch breath breeze browse bucket budget buffet bundle bunker butler butter
    cactus camera campus canary cancel canine canopy canvas career caring carrot cashew casual cattle caught
    cavern celery cement census cereal change chapel cheese cherry chisel choice choose chorus chrome cinema
    circus clause clever client clinic closet clover clumsy cobweb coffee collar colony comedy common corner
    cotton county couple coupon cousin cowboy coyote crayon create critic crunch cuddle damage dazzle debate
    decade decent decide defeat define degree deluxe demand depart depend deputy design desire detail devote
    direct doctor domain donate donkey drawer during editor effect effort eighth emerge employ enable endure
    enough ensure entire enzyme errand escort estate evolve exceed except excuse exotic expand expect expire
    export extend family farmer father faucet fellow fiddle figure finale finish flavor flurry follow forget
    fourth fridge friend fringe funnel gadget gallon garlic gazebo gentle ginger glance glitch goblin gopher
    gossip grumpy gutter hamper handle happen health heaven hectic height hermit hiccup hidden hockey hoodie
    hungry hurdle hustle iconic ignite ignore import impose income indeed infant inform injury inland insert
    inside insist intact intend invent invite jaguar jargon jersey jingle jockey jovial juggle jumper karate
    kennel kidney lagoon lament laptop lawyer league legacy lesson letter likely liquid listen litter little
    lively lizard locker locket locust lotion lounge lovely luxury mammal manage manner mantle margin maroon
    martyr mascot matter mayhem meadow medley mellow melody member memory mental merely middle minute mitten
    modern modest moment monkey mosaic mother motion motive muffin museum mutual muzzle myself napkin nation
    nearby nephew nibble nobody noodle notion nozzle nutmeg nugget oblong obtain occupy offset oppose orchid
    outfit outlaw output outrun paddle pantry parcel pardon parent parrot pastel pastry patent peanut pencil
    people period permit person phrase picnic pigeon pillar pillow piston pledge plenty poetry polite pollen
    potato potion powder praise prefer pretty profit prompt proper proven public puddle pulley punish puppet
    quaint quarry quench quiver racket raisin rarely rather rating recall recent recipe reduce refine refuse
    regard region regret reject relate relief remain remark remedy remind remove render repair repeat report
    resist resort result resume retire return reveal review revolt reward riddle ritual robust rodent rookie
    roster rudder rugged runway rustic safety salmon savage scarce scenic scheme screen script second secure
    select senior series settle shovel shrimp shrine sierra single sister sleeve slogan slowly snooze soccer
    social soften source spider splash sponge spread sprint sprout squash stable starch statue status steady
    sticky stitch strand streak street stress strict stride strike stripe strive stroll studio submit subtle
    suburb sudden suffer summer superb supply survey swivel symbol syntax tackle tailor tavern teapot temper
    tender thanks thirst thirty though thread thrill thrive throat throne tickle tinker tissue toffee tomato
    tongue topple toward trance trench tribal tricky trophy tumble turkey turnip turtle tuxedo twenty typing
    unable uneven unfold unfair unlike unpack unseen untold upbeat uphill uproar upside urgent usable vacant
    vacuum vanish vendor verify viable viewer viking visual vivace waffle waiter wallet warmth wealth weasel
    weekly weight whimsy wicked widely willow wiring wooden worker worthy writer yearly yonder sculpt abandon
    abstain acclaim acrobat adapter address adviser airport already amateur amplify analyst anchovy another
    antique anxiety anybody apology approve apricot aquatic archery arrange article artwork athlete attempt
    attract auction average awkward baggage bargain baroque because bedroom beehive believe beneath benefit
    besides between bicycle biology biscuit blanket blender bonfire bookend bouquet bowling briefly brother
    brownie buffalo builder burrito cabbage calcium canteen caption caramel careful cartoon catfish caution
    ceiling century ceramic certain charity charter chatter cheetah chicken chimney chowder citizen clarity
    cleaner clothes coaster coconut coinage college comfort comment company compare compete compose concern
    concert conduct confirm confuse content context convert cooking correct costume cottage council counter
    country courier cracker creator cricket crimson crumble cuisine culture cunning curious curtain cushion
    dancing decline deliver density dentist despite dessert destiny develop devoted dignity diploma dismiss
    distant disturb doorway drawing drizzle drummer durable eagerly earlier earring eastern economy edition
    elastic elegant embrace emotion empower enchant engrave enhance enlarge episode erosion essence eternal
    evening exactly example exclaim execute exhibit expense explain exploit express factory fashion feather
    feature feeling fertile finance fishing fitness flatter flutter foliage footage foreign forever formula
    fortune founder freshly frosted fulfill further gallant garment gesture getaway giraffe glimpse glitter
    gondola gorilla gourmet grammar graphic greater grocery growing grumble gymnast haircut halfway hallway
    hamster handful handbag harmony harness heading helpful herself highway holiday honesty hotspot however
    husband improve indoors inquiry insight install instead intense involve isolate jasmine jealous jewelry
    juggler juniper justify karaoke keynote kitchen knitted ladybug laundry lecture lettuce lighter limited
    lioness lobster logical lottery loyalty lullaby magenta magical magnify mailbox mammoth mandate mansion
    mariner massive meaning meander medical meeting mermaid migrate million mindful minimum mistake monarch
    monitor monsoon musical mustang naughty neither nervous newborn nomadic nonstop nostril notable nourish
    novelty nursery obelisk obvious october octopus odyssey oddball offline omnibus opinion optimal orchard
    organic origami orderly ostrich outcome outline outlook overall oversee pacific pajamas pancake paprika
    parking parsley partial partner pasture patient payment peacock pendant percent perfume persist picture
    pilgrim pinball pitcher planner playful pleased plumber podcast polygon popcorn portion posture pottery
    prairie predict prelude premium prepare preside pretend pretzel prevent preview printer private produce
    product profile promise promote propose prosper protein provide pudding pumpkin purpose pursuit puzzled
    quarrel quibble quietly raccoon ranking rapidly reality realize receipt recital recount recruit recycle
    redwood refresh regular rejoice related remnant replace request require respect respond restore retreat
    reunion revenue revisit rhubarb rivalry roaming romance rooftop rosebud roughly royalty sailing salvage
    sardine sausage savanna scatter scholar scooter seagull seaweed section seminar senator serious service
    session several shallow sharpen sherbet shimmer shorten shuffle sibling silicon similar sincere sixteen
    skating skillet slipper slumber snippet snorkel snuggle society someone soprano spatula speaker species
    spinach spinner splurge sponsor squeeze stadium stagger stamina startle starter stately stencil stretch
    student stumble subject sublime succeed suggest sunbeam support suppose supreme surgeon suspect sustain
    swallow sweater swimmer symptom tadpole tangent tapioca tempest tension theater therapy thicket thimble
    thought through tighten toaster tonight topsoil tourist tractor traffic trailer trapeze trellis tribute
    trouble trumpet tugboat tuition tumbler turmoil turnout twelfth twinkle typical unaware unhappy unicorn
    unified unlucky unravel unusual upright upwards utensil vanilla variety various velvety verdict vibrant
    villain vinegar visitor vitamin waiting walking warning wealthy wedding weekday weekend whistle wildcat
    willing winning without workout wrapper wrestle writing written yardage zestful zoology fifteen hopeful
    sarcasm abstract academic accident accuracy activity actually adequate adhesive adjacent advanced
    advisory airborne allergic alphabet although ambience anaconda ancestor animated announce anything
    anywhere apparent appetite applause approval aquarium argument armchair artistic assembly athletic
    attitude attorney autonomy bachelor bagpipes balanced ballroom barbecue barnacle baseball basement
    bathroom becoming behavior blissful bluebell bookcase bookmark bouncing broccoli brochure bulletin
    business carefree carousel cashmere casually cautious cellular champion charcoal cheerful children
    cinnamon circular civilian clarinet cleanser climbing clothing coherent colander collapse colorful
    combined comeback commence commonly complete composer conclude concrete confetti conflict confront
    constant consumer contract converge convince cookbook coverage cracking creating creative crescent
    criteria cucumber cultured currency customer database daughter dazzling deadlock decorate dedicate
    definite delegate delicate describe designer detailed devotion dialogue diplomat disagree discount
    dispatch dissolve dividend document domestic doorbell doorstep drifting duckling earnings economic
    educator eighteen emerging emphasis employee enormous entirely entrance envision espresso estimate
    eventual everyone evidence exciting exercise explicit exterior fabulous facility faithful familiar
    farmland favorite featured feedback feminine filament finalist firmware flexible floating flourish
    folklore football footpath footstep forecast foremost formally fourteen fraction fragrant freehand
    freshman frequent fruitful gardener gemstone generous gigabyte goldfish gorgeous graceful graduate
    grateful greeting guidance handbook handmade handsome harmless hazelnut headband headline heirloom
    highness hillside homemade homework honeybee hospital humorous idealism imagined implicit improved
    inactive increase indicate indirect informal inherent initiate instance instruct interest interior
    internal interval intimate inviting jalapeno jealousy jovially jumpsuit junkyard juvenile keepsake
    kerosene kindness knitting ladybird landlord landmark lemonade leverage likewise limerick lipstick
    listener literacy location loophole luminary lunchbox luscious magazine magician mainland majestic
    majority mandarin mandolin manifest marigold marinate maritime meatball meditate membrane merchant
    metaphor minister ministry minority mischief mistaken moderate monument moonbeam moreover mosquito
    motorist muscular musician narrator neckline nickname nineteen nonsense normally notation nutrient
    oblivion occasion offshore omelette openness opposite optional organize original ornament outdoors
    outgoing overcast overlook overview painting palisade pamphlet pancakes panorama paradigm parental
    parmesan password pathways pedigree perceive persuade petition pharmacy physical pipeline planning
    playmate playroom pleasant pleasure politely portrait positive possible practice preserve previous
    princess priority probable probably producer profound prolific properly property proposal prospect
    province publicly punctual purchase puzzling quagmire quantify quickest raincoat rainfall randomly
    readable receiver recorder referral regional rehearse reindeer reliable relocate remember renowned
    reporter republic required reserved resident resolute response restrict retrieve reunited revision
    rhetoric richness roadside romantic rosemary sailboat savannah scaffold scramble seashell seasonal
    secluded security semester separate serenade serenity shamrock shepherd shortcut showcase showroom
    sidewalk silently simplify simulate snowball snowfall solitary songbird sorcerer southern souvenir
    specific spinning splendid splinter squirrel stairway standing stimulus straight stranger stubborn
    suddenly suitable suitcase sunshine superior swimsuit syllable sympathy talented tapestry teaspoon
    template tendency thankful thorough together tortoise tracking traction tranquil treasury tutorial
    typeface unafraid underdog unicycle unlikely unstable upcoming upstream validity valuable variable
    vibrancy vigorous villager visiting vitality vocalist volatile waitress wardrobe watchdog watchful
    westward whatever whenever wildlife windfall withdraw woodland workshop yachting reusable snowstorm
    tradition abundance accordion admission admirable aesthetic afternoon agreement allowance alongside
    amazement ambitious amendment ancestral animation annoyance anonymous anthology apartment applicant
    architect armadillo arrowhead assistant associate assurance attribute authentic authority awareness
    backwards badminton ballerina bandwagon bartender beautiful bilingual biography blindfold blueberry
    bookshelf boomerang breakfast briefcase bulldozer buttercup cafeteria candidate cardboard carnivore
    carpenter catalogue cathedral celebrity centipede certainly chameleon checklist childhood cinematic
    classical classroom clearance clipboard coastline collector combining community composure concierge
    conductor connected conscious consensus container cooperate copyright cornfield courtyard craftsman
    criticism curiosity currently customize dandelion decathlon decorator dedicated delicious delighted
    democracy dependent desirable developer dexterity diagnosis diligence disappear discourse diversity
    dominance dragonfly driftwood eagerness eccentric economics editorial eliminate embellish emotional
    empirical encourage endearing enjoyable entertain epicenter evergreen everybody expensive expertise
    extensive extremely fabricate fascinate favorable fertility fireplace firsthand following footprint
    forbidden foreigner forgetful fortunate freelance generally gentleman genuinely goldsmith grandiose
    grapevine gratitude groceries guarantee guitarist hairbrush hamburger handshake heartfelt herbivore
    hopefully horoscope household humankind hydration hypnotize imitation improving inclusive indulgent
    inherited initially innocence insurance integrity interview intricate introduce intuition inventive
    invention jackfruit jellybean judicious knapsacks knowingly landowner lavishing leftovers librarian
    lifestyle lightbulb listening logistics lubricate magically marmalade masterful meanwhile mechanics
    melodious memorable mentality migration modernize moderator monologue motivated moustache mystified
    naturally neighbors newspaper nightlife nonprofit northwest nostalgia obedience observant obsession
    officials operating orangutan orchestra organizer originate overnight oversight ownership packaging
    palatable panoramic paperback paperclip paragraph parchment partition patchwork patriotic penthouse
    perfectly performer perplexed persevere personnel physician pistachio plausible polishing political
    portfolio practical precedent preferred prevalent primarily privilege procedure professor prominent
    promising publicity publisher qualifier quotation quizzical racetrack rationale readiness rearrange
    reasoning recommend rectangle recycling refreshed regularly rehearsal remainder represent residence
    resilient resources rewarding righteous riverbank sandpaper scarecrow sculpture seasoning secretary
    sensitive seriously signature similarly situation skydiving slideshow snowboard sociology sometimes
    sophomore sourdough southeast southwest spaghetti sparkling speculate spherical spiritual sprinkler
    staircase stimulate stopwatch storybook succulent sunflower sunscreen superhero sweetener symposium
    synthetic technique testimony therefore thickness thumbnail timepiece tolerable toothpick touchdown
    trademark transient treatment typically unanimous uncertain undertake unnatural unplugged unselfish
    unusually utterance valuables versatile visionary voluntary wallpaper warehouse waterways whichever
    whimsical wholesale wholesome witnessed wristband sanctuary idealistic loneliness mainstream sandcastle
    silhouette snowmobile tambourine additional adjustment admiration affordable ambassador anticipate
    apologetic appearance appreciate assessment assistance assumption astounding attractive automobile
    beforehand benevolent bestseller biological blackberry bookkeeper brainstorm breathless brightness
    campground capability ceremonial charitable cheesecake chimpanzee commission commitment comparison
    compassion completion compliance conference conscience consistent consultant continuous convenient
    convincing creativity crossroads curriculum decorative dedication delightful democratic department
    depression developing dictionary diplomatic disappoint discipline discussion distribute economical
    elementary encouraged endangered enterprise enthusiasm escalators especially everything exaggerate
    exhibition exposition expression fellowship fictitious figurative foreground forgivable formidable
    frequently functional futuristic generosity gooseberry grasslands gymnastics handicraft handlebars
    headmaster helicopter hospitable houseplant humanities hypothesis illustrate immaculate importance
    impressive individual infinitely ingredient innovative insightful inspection insulation invitation
    irrelevant jackrabbit judgmental knighthood legitimate likelihood limitation literature lumberjack
    magistrate management marionette meaningful membership meticulous metropolis minimalist misfortune
    moderation monumental motivation motorcycle nationwide naturalist negotiator newsletter nourishing
    occasional optimistic orchestral ordinarily originally ornamental painkiller palindrome parliament
    peppermint percentage perfection permission persuasion pedestrian photogenic pickpocket pilgrimage
    playwright politician powerfully preference presidency procedures production profession profitable
    prosperity psychology publishing quickening quizmaster rainforest rationally reasonable recreation
    referendum refreshing regardless relaxation remarkable reputation respectful restaurant retirement
    rhinoceros roadrunner scoreboard screenplay separation shortbread similarity simplicity skateboard
    smartphone snapdragon somersault specialist stagecoach stationery stepladder strengthen stubbornly
    stupendous subsequent suggestion sunglasses supplement surprising sweetheart sweatshirt tablespoon
    technician temptation thankfully thoroughly thoughtful throughout timekeeper toothbrush toothpaste
    trampoline transcript translator transplant ubiquitous ultimately undeniable understand uneventful
    unfriendly uniformity upbringing usefulness vegetarian veterinary viewership vocabulary volleyball
    wallflower watermelon waterproof wellspring wheelchair windowpane woodpecker woodcutter worthwhile
    wristwatch undeniably candlelight gingerbread spontaneity trustworthy advertising aristocrats beachcomber
    bittersweet bookkeeping brotherhood butterflies candlestick caterpillar cauliflower centerpiece
    chronometer circulation commendable complicated composition concentrate confidently convenience
    cooperation countryside credibility culmination curiosities dependently description deservingly
    detrimental disappeared distinguish earnestness educational elaboration embarrassed enlightened
    established everlasting exclusively familiarity fascination flexibility forgiveness fundamental
    furthermore generalized hairdresser handcrafted hummingbird improvement institution interactive
    legislature marketplace mathematics merchandise microscopic moisturizer nationality pomegranate
    predictable publication quicksilver reciprocate remembrance responsible scholarship smithereens
    spectacular storyteller sympathetic traditional unfortunate watercolors wheelbarrow windsurfing
    effortlessly journalistic thanksgiving appreciative breathtaking characterize choreography conversation
    entrepreneur fortuitously horticulture housekeeping illustration intellectual kindergarten manufacturer
    metropolitan microbiology multilingual northwestern orchestrated postgraduate presentation refreshments
    registration salesmanship solicitation southwestern straightaway uncontrolled unbelievable unquestioned
    vocabularies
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

  const basic = bucket(BASIC + MORE + EVERYDAY);
  const full = bucket(BASIC + MORE + EVERYDAY + ADVANCED);
  const MAX_LEN = 12;

  /* Remembers when each word was last dealt. Unseen words always come first,
     then the ones not seen for longest. The order is saved, so restarting a
     level or reloading the page does not bring the same words back. */
  const HISTORY_KEY = 'typestrike.words.v1';
  const RECENT = 80; // never repeat a word this soon if anything else will do
  const lastDealt = new Map();
  let turn = 0;
  let saveTimer = 0;

  function save() {
    clearTimeout(saveTimer);
    saveTimer = 0;
    try {
      const order = [...lastDealt].sort((a, b) => a[1] - b[1]).map((e) => e[0]);
      localStorage.setItem(HISTORY_KEY, order.join(' '));
    } catch (e) { /* storage blocked: history lasts until reload */ }
  }
  try {
    const old = localStorage.getItem(HISTORY_KEY) || '';
    for (const w of old.split(' ')) if (w) lastDealt.set(w, ++turn);
  } catch (e) { /* ignore */ }
  window.addEventListener('pagehide', () => { if (saveTimer) save(); });

  function deal(len, avoidFirst, hard, allowRecent) {
    const fits = ((hard ? full : basic)[len] || []).filter((w) => !avoidFirst || !avoidFirst.has(w[0]));
    let pool = fits.filter((w) => !lastDealt.has(w));
    if (!pool.length) {
      pool = allowRecent ? fits : fits.filter((w) => turn - lastDealt.get(w) >= RECENT);
      pool.sort((a, b) => lastDealt.get(a) - lastDealt.get(b));
      pool = pool.slice(0, Math.ceil(pool.length / 4)); // the longest unseen, in random order
    }
    if (!pool.length) return null;
    const word = pool[(Math.random() * pool.length) | 0];
    lastDealt.set(word, ++turn);
    if (!saveTimer) saveTimer = setTimeout(save, 3000);
    return word;
  }

  /**
   * Deal a word of about `length` letters (fractions are rounded randomly,
   * so 4.25 gives mostly 4s and some 5s).
   * avoidFirst: first letters already on screen, so targeting stays unambiguous.
   * hard: also use the advanced vocabulary.
   */
  function pick(length, avoidFirst, hard) {
    const n = Math.max(2, Math.min(MAX_LEN, Math.floor(length + Math.random())));
    for (const allowRecent of [false, true]) {
      for (const step of [0, -1, 1, -2, 2]) {
        const w = deal(n + step, avoidFirst, hard, allowRecent);
        if (w) return w;
      }
    }
    return deal(n, null, hard, true); // every letter is taken
  }

  window.TS = window.TS || {};
  TS.Words = { pick, MAX_LEN };
})();
