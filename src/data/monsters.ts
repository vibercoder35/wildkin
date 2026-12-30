import type { MonsterDef } from '../game/types';

/**
 * WILDKIN bestiary.
 * 4 starters + 12 recruitable wilds (6 early, 6 late) + 6 elite aces + 3 bosses.
 */
export const STARTER_IDS: string[] = ['emberkit', 'tidepaw', 'mossling', 'voltfin'];
export const EARLY_WILD_IDS: string[] = ['cindercub', 'bubblefin', 'thistleback', 'sparkit', 'pebblit', 'flurrin'];
export const LATE_WILD_IDS: string[] = ['pyrelash', 'coralisk', 'bloomoth', 'zaprook', 'cragshell', 'frostlynx'];
export const ELITE_IDS: string[] = ['magmaw', 'tidalon', 'bramblehorn', 'stormtalon', 'cairnox', 'winterwing'];
export const BOSS_IDS: string[] = ['gloomstag', 'terravore', 'rimefang'];
export const BOSS_ID = 'gloomstag';

export const TRAINER_NAMES: string[] = [
  'Ranger Elowen',
  'Tamer Bram',
  'Keeper Sable',
  'Warden Isolde',
  'Pathfinder Milo',
  'Beastcaller Yara',
];

export const MONSTERS: Record<string, MonsterDef> = {
  /* ----------------------------- Starters ---------------------------- */

  emberkit: {
    id: 'emberkit',
    name: 'Emberkit',
    title: 'The Hearthfox',
    element: 'fire',
    role: 'starter',
    recruitable: true,
    flavor:
      'A hearth-born fox kit with a tail flame that never quite goes out. It curls up beside travelers on cold nights.',
    maxHp: 56,
    enemyHp: 56,
    starterDeck: [
      { cardId: 'ember_pounce', copies: 2 },
      { cardId: 'cinder_guard', copies: 2 },
      { cardId: 'blaze_rush', copies: 1 },
      { cardId: 'flicker_step', copies: 1 },
      { cardId: 'capture_orb', copies: 2 },
      { cardId: 'tag_out', copies: 1 },
    ],
    signatureCards: ['ember_pounce', 'cinder_guard', 'blaze_rush', 'flicker_step'],
    moves: [
      {
        id: 'emberkit_nip',
        name: 'Ember Nip',
        damage: 6,
        description: 'A quick bite with a spark of heat behind it.',
      },
      {
        id: 'emberkit_curl',
        name: 'Cinder Curl',
        block: 6,
        description: 'Emberkit tucks its tail and raises a glowing guard.',
      },
      {
        id: 'emberkit_pounce',
        name: 'Hearth Pounce',
        damage: 5,
        applyPlayer: { burn: 1 },
        description: 'A leaping strike that leaves a smoldering pawprint.',
      },
      {
        id: 'emberkit_flare',
        name: 'Flare Tail',
        strength: 1,
        description: 'Its tail flares, stoking the fire in its heart.',
      },
    ],
    movePattern: ['emberkit_nip', 'emberkit_curl', 'emberkit_pounce', 'emberkit_flare'],
  },

  tidepaw: {
    id: 'tidepaw',
    name: 'Tidepaw',
    title: 'The Ripple Otter',
    element: 'water',
    role: 'starter',
    recruitable: true,
    flavor:
      'A river otter with a shell charm woven by its dam. It reads the mood of the water better than any map.',
    maxHp: 60,
    enemyHp: 60,
    starterDeck: [
      { cardId: 'ripple_jab', copies: 2 },
      { cardId: 'shell_guard', copies: 2 },
      { cardId: 'undertow', copies: 1 },
      { cardId: 'refresh_tide', copies: 1 },
      { cardId: 'capture_orb', copies: 2 },
      { cardId: 'tag_out', copies: 1 },
    ],
    signatureCards: ['ripple_jab', 'shell_guard', 'undertow', 'refresh_tide'],
    moves: [
      {
        id: 'tidepaw_slap',
        name: 'Ripple Slap',
        damage: 6,
        description: 'A wet paw swings in a wide, stinging arc.',
      },
      {
        id: 'tidepaw_huddle',
        name: 'Shell Huddle',
        block: 6,
        description: 'Tidepaw curls around its shell charm and braces for impact.',
      },
      {
        id: 'tidepaw_pull',
        name: 'Playful Pull',
        damage: 4,
        applyPlayer: { weak: 1 },
        description: 'A tug at the ankles that throws off the steadiest stance.',
      },
      {
        id: 'tidepaw_splash',
        name: 'Tidal Splash',
        damage: 7,
        description: 'A sweeping wave of river water crashes over the foe.',
      },
    ],
    movePattern: ['tidepaw_slap', 'tidepaw_huddle', 'tidepaw_pull', 'tidepaw_splash'],
  },

  mossling: {
    id: 'mossling',
    name: 'Mossling',
    title: 'The Dewdrop Sprout',
    element: 'grass',
    role: 'starter',
    recruitable: true,
    flavor:
      'A round sprout spirit that naps in sunbeams and wakes when it hears rain. Its bud glows brighter with every kindness.',
    maxHp: 62,
    enemyHp: 62,
    starterDeck: [
      { cardId: 'vine_tap', copies: 2 },
      { cardId: 'barkskin', copies: 2 },
      { cardId: 'spore_burst', copies: 1 },
      { cardId: 'deep_roots', copies: 1 },
      { cardId: 'capture_orb', copies: 2 },
      { cardId: 'tag_out', copies: 1 },
    ],
    signatureCards: ['vine_tap', 'barkskin', 'spore_burst', 'deep_roots'],
    moves: [
      {
        id: 'mossling_slap',
        name: 'Sprout Slap',
        damage: 5,
        description: 'A leafy arm swings with more enthusiasm than force.',
      },
      {
        id: 'mossling_root',
        name: 'Root Down',
        block: 6,
        description: 'Tiny roots grip the soil and Mossling becomes very hard to move.',
      },
      {
        id: 'mossling_spores',
        name: 'Drowsy Spores',
        applyPlayer: { weak: 1 },
        description: 'A puff of sleepy spores softens every blow.',
      },
      {
        id: 'mossling_bash',
        name: 'Bud Bash',
        damage: 7,
        description: 'Mossling lowers its glowing bud and charges headfirst.',
      },
    ],
    movePattern: ['mossling_slap', 'mossling_root', 'mossling_spores', 'mossling_bash'],
  },

  voltfin: {
    id: 'voltfin',
    name: 'Voltfin',
    title: 'The Static Minnow',
    element: 'electric',
    role: 'starter',
    recruitable: true,
    flavor:
      'A minnow wrapped in living current. It darts between lily pads and leaves tiny sparks in its wake.',
    maxHp: 54,
    enemyHp: 54,
    starterDeck: [
      { cardId: 'static_nip', copies: 2 },
      { cardId: 'fin_guard', copies: 2 },
      { cardId: 'chain_zap', copies: 1 },
      { cardId: 'relay_dash', copies: 1 },
      { cardId: 'capture_orb', copies: 2 },
      { cardId: 'tag_out', copies: 1 },
    ],
    signatureCards: ['static_nip', 'fin_guard', 'chain_zap', 'relay_dash'],
    moves: [
      {
        id: 'voltfin_nip',
        name: 'Volt Nip',
        damage: 4,
        hits: 2,
        description: 'Two snapping bites, each one bright with static.',
      },
      {
        id: 'voltfin_glint',
        name: 'Fin Glint',
        block: 5,
        description: 'Voltfin fans its fins and catches the light in a crackling shield.',
      },
      {
        id: 'voltfin_ring',
        name: 'Spark Ring',
        damage: 5,
        applyPlayer: { vulnerable: 1 },
        description: 'A ring of sparks outlines the target and finds every weak point.',
      },
      {
        id: 'voltfin_dash',
        name: 'Current Dash',
        damage: 7,
        description: 'A blur of blue light shoots across the field.',
      },
    ],
    movePattern: ['voltfin_nip', 'voltfin_glint', 'voltfin_ring', 'voltfin_dash'],
  },

  /* ---------------------------- Early wilds -------------------------- */

  cindercub: {
    id: 'cindercub',
    name: 'Cindercub',
    title: 'The Ember Cub',
    element: 'fire',
    role: 'wild',
    recruitable: true,
    flavor:
      'A soot-pawed cub that practices its roar at passing moths. Its small flame flares whenever it feels brave.',
    maxHp: 46,
    enemyHp: 26,
    signatureCards: ['cinder_claw', 'warm_coat', 'smoke_swipe', 'bear_hug'],
    moves: [
      {
        id: 'cindercub_claw',
        name: 'Cub Claw',
        damage: 6,
        description: 'A clumsy swipe with claws that are still growing.',
      },
      {
        id: 'cindercub_warm',
        name: 'Warm Up',
        block: 5,
        description: 'The cub fluffs its smoky fur and stands its ground.',
      },
      {
        id: 'cindercub_pounce',
        name: 'Ember Pounce',
        damage: 5,
        applyPlayer: { burn: 1 },
        description: 'A tumbling tackle that scatters hot cinders.',
      },
      {
        id: 'cindercub_puff',
        name: 'Ash Puff',
        applyPlayer: { weak: 1 },
        description: 'A hacking cough of soot and smoke stings the eyes.',
      },
    ],
    movePattern: ['cindercub_claw', 'cindercub_warm', 'cindercub_pounce', 'cindercub_puff'],
    minFloor: 0,
    maxFloor: 5,
  },

  bubblefin: {
    id: 'bubblefin',
    name: 'Bubblefin',
    title: 'The Puddle Puffer',
    element: 'water',
    role: 'wild',
    recruitable: true,
    flavor:
      'A pufferfish that gulps air to look twice its size. Despite the bluster, it blows bubble rings at new friends.',
    maxHp: 48,
    enemyHp: 28,
    signatureCards: ['bubble_bop', 'briny_bulwark', 'pop_spikes', 'deep_breath'],
    moves: [
      {
        id: 'bubblefin_bump',
        name: 'Bubble Bump',
        damage: 6,
        description: 'A rubbery headbutt with a surprisingly firm pop.',
      },
      {
        id: 'bubblefin_puff',
        name: 'Puff Up',
        block: 6,
        description: 'Bubblefin swallows a mouthful of air and swells like a balloon.',
      },
      {
        id: 'bubblefin_spit',
        name: 'Brine Spit',
        damage: 5,
        applyPlayer: { weak: 1 },
        description: 'A stinging spray of salty water catches the eyes.',
      },
    ],
    movePattern: ['bubblefin_bump', 'bubblefin_puff', 'bubblefin_spit'],
    minFloor: 0,
    maxFloor: 5,
  },

  thistleback: {
    id: 'thistleback',
    name: 'Thistleback',
    title: 'The Briar Hedgehog',
    element: 'grass',
    role: 'wild',
    recruitable: true,
    flavor:
      'A shy hedgehog armored in flowering thistle. When startled, it rolls into a ball of soft green needles.',
    maxHp: 50,
    enemyHp: 30,
    signatureCards: ['thorn_flick', 'curl_up', 'nettle_throw', 'photosynth'],
    moves: [
      {
        id: 'thistleback_toss',
        name: 'Quill Toss',
        damage: 6,
        description: 'A flicked thistle quill whistles through the air.',
      },
      {
        id: 'thistleback_ball',
        name: 'Briar Ball',
        block: 6,
        description: 'Thistleback rolls into a tight, prickly ball.',
      },
      {
        id: 'thistleback_prick',
        name: 'Nettle Prick',
        damage: 4,
        applyPlayer: { vulnerable: 1 },
        description: 'A tiny needle finds a gap in even the thickest guard.',
      },
      {
        id: 'thistleback_soak',
        name: 'Sun Soak',
        strength: 1,
        description: 'Thistleback spreads its leaves and drinks in the light.',
      },
    ],
    movePattern: ['thistleback_toss', 'thistleback_ball', 'thistleback_prick', 'thistleback_soak'],
    minFloor: 0,
    maxFloor: 5,
  },

  sparkit: {
    id: 'sparkit',
    name: 'Sparkit',
    title: 'The Live-Wire Hare',
    element: 'electric',
    role: 'wild',
    recruitable: true,
    flavor:
      'A long-eared hare that stores static in its fur. It races dawn shadows across the meadow for fun.',
    maxHp: 44,
    enemyHp: 24,
    signatureCards: ['quick_spark', 'twitch_guard', 'static_hop', 'overcharge'],
    moves: [
      {
        id: 'sparkit_kick',
        name: 'Zap Kick',
        damage: 5,
        description: 'A hind-leg kick delivered with a sharp crackle.',
      },
      {
        id: 'sparkit_guard',
        name: 'Flicker Guard',
        block: 5,
        description: 'Sparkit zigzags so quickly that the strike lands on empty air.',
      },
      {
        id: 'sparkit_hop',
        name: 'Double Hop',
        damage: 3,
        hits: 2,
        description: 'Two bounces, two jolts of static.',
      },
      {
        id: 'sparkit_bristle',
        name: 'Static Bristle',
        applyPlayer: { vulnerable: 1 },
        description: 'Every hair on Sparkit stands on end, and the air turns sharp.',
      },
    ],
    movePattern: ['sparkit_kick', 'sparkit_guard', 'sparkit_hop', 'sparkit_bristle'],
    minFloor: 0,
    maxFloor: 5,
  },

  /* ----------------------------- Late wilds -------------------------- */

  pyrelash: {
    id: 'pyrelash',
    name: 'Pyrelash',
    title: 'The Cinder Salamander',
    element: 'fire',
    role: 'wild',
    recruitable: true,
    flavor:
      'A salamander with basalt scales and twin tails of fire. It basks on warm stones until its hide glows like a forge.',
    maxHp: 54,
    enemyHp: 38,
    signatureCards: ['flame_whip', 'magma_scales', 'sear', 'twin_tail'],
    moves: [
      {
        id: 'pyrelash_lash',
        name: 'Ember Lash',
        damage: 8,
        description: 'One fiery tail cracks like a whip.',
      },
      {
        id: 'pyrelash_guard',
        name: 'Basalt Guard',
        block: 9,
        description: 'Dark scales lock together into a cooling shield.',
      },
      {
        id: 'pyrelash_breath',
        name: 'Scorch Breath',
        damage: 6,
        applyPlayer: { burn: 2 },
        description: 'A gout of cinders and hot ash washes over the foe.',
      },
      {
        id: 'pyrelash_flare',
        name: 'Flare Up',
        strength: 1,
        description: 'Both tail flames leap higher as Pyrelash feeds them.',
      },
    ],
    movePattern: ['pyrelash_lash', 'pyrelash_guard', 'pyrelash_breath', 'pyrelash_flare'],
    minFloor: 5,
    maxFloor: 11,
  },

  coralisk: {
    id: 'coralisk',
    name: 'Coralisk',
    title: 'The Tide Serpent',
    element: 'water',
    role: 'wild',
    recruitable: true,
    flavor:
      'A slender sea serpent crowned in living coral. Its song can calm a squall or lure sailors off course.',
    maxHp: 58,
    enemyHp: 40,
    signatureCards: ['coral_jab', 'tide_ward', 'riptide', 'siren_call'],
    moves: [
      {
        id: 'coralisk_rake',
        name: 'Coral Rake',
        damage: 9,
        description: 'Jagged coral fangs sweep through the air.',
      },
      {
        id: 'coralisk_shell',
        name: 'Tide Shell',
        block: 10,
        description: 'A skin of swirling water hardens around Coralisk.',
      },
      {
        id: 'coralisk_bite',
        name: 'Undertow Bite',
        damage: 7,
        applyPlayer: { weak: 1 },
        description: 'A sudden bite from below drags the target off balance.',
      },
      {
        id: 'coralisk_song',
        name: 'Siren Song',
        applyPlayer: { weak: 1, vulnerable: 1 },
        description: 'A haunting note makes weapons feel heavy and armor feel thin.',
      },
    ],
    movePattern: ['coralisk_rake', 'coralisk_shell', 'coralisk_bite', 'coralisk_song'],
    minFloor: 5,
    maxFloor: 11,
  },

  bloomoth: {
    id: 'bloomoth',
    name: 'Bloomoth',
    title: 'The Moonpetal Moth',
    element: 'grass',
    role: 'wild',
    recruitable: true,
    flavor:
      'A moon-pale moth whose wings shed glowing pollen. It visits night gardens, leaving silver trails on the petals.',
    maxHp: 52,
    enemyHp: 36,
    signatureCards: ['petal_dust', 'cocoon', 'moon_pollen', 'silver_wing'],
    moves: [
      {
        id: 'bloomoth_slice',
        name: 'Wing Slice',
        damage: 8,
        description: 'A razor-edged wing beats down in a blur of silver.',
      },
      {
        id: 'bloomoth_wrap',
        name: 'Cocoon Wrap',
        block: 9,
        description: 'Bloomoth draws a curtain of silk around itself.',
      },
      {
        id: 'bloomoth_dust',
        name: 'Moon Dust',
        applyPlayer: { weak: 1, vulnerable: 1 },
        description: 'Glittering scales settle on the skin and sap the will to fight.',
      },
      {
        id: 'bloomoth_powder',
        name: 'Powder Burst',
        damage: 7,
        applyPlayer: { burn: 2 },
        description: 'A burst of sparking pollen clings and smolders.',
      },
    ],
    movePattern: ['bloomoth_slice', 'bloomoth_wrap', 'bloomoth_dust', 'bloomoth_powder'],
    minFloor: 5,
    maxFloor: 11,
  },

  zaprook: {
    id: 'zaprook',
    name: 'Zaprook',
    title: 'The Storm Rook',
    element: 'electric',
    role: 'wild',
    recruitable: true,
    flavor:
      'A storm rook with lightning in its feathers. It perches atop dead pines and calls thunder down from clear skies.',
    maxHp: 50,
    enemyHp: 38,
    signatureCards: ['beak_strike', 'storm_mantle', 'thunder_dive', 'static_field'],
    moves: [
      {
        id: 'zaprook_peck',
        name: 'Storm Peck',
        damage: 8,
        description: 'A lightning-fast jab from a beak wreathed in sparks.',
      },
      {
        id: 'zaprook_gale',
        name: 'Wing Gale',
        block: 9,
        description: 'Zaprook beats its wings and whips up a shielding gust.',
      },
      {
        id: 'zaprook_flurry',
        name: 'Thunder Peck',
        damage: 4,
        hits: 2,
        description: 'Two rapid pecks, each one punctuated by a snap of static.',
      },
      {
        id: 'zaprook_caw',
        name: 'Static Caw',
        strength: 1,
        description: 'Its harsh cry crackles with static, sharpening every feather.',
      },
    ],
    movePattern: ['zaprook_peck', 'zaprook_gale', 'zaprook_flurry', 'zaprook_caw'],
    minFloor: 5,
    maxFloor: 11,
  },

  /* ------------------------------- Elites ---------------------------- */

  magmaw: {
    id: 'magmaw',
    name: 'Magmaw',
    title: 'The Molten Toad',
    element: 'fire',
    role: 'elite',
    recruitable: false,
    heavy: true,
    flavor:
      'A hulking toad with a belly of slow magma. Trainers say the ground hums when it wakes.',
    maxHp: 58,
    enemyHp: 58,
    signatureCards: [],
    moves: [
      {
        id: 'magmaw_slam',
        name: 'Molten Slam',
        damage: 12,
        description: 'A crushing foreleg blow that leaves a glowing footprint.',
      },
      {
        id: 'magmaw_hide',
        name: 'Lava Hide',
        block: 10,
        strength: 1,
        description: 'Its hide crusts over and splits with fresh heat.',
      },
      {
        id: 'magmaw_spit',
        name: 'Spit Ember',
        damage: 7,
        applyPlayer: { burn: 3 },
        description: 'A gob of burning rock splashes across the target.',
      },
      {
        id: 'magmaw_eruption',
        name: 'Eruption',
        damage: 8,
        hits: 2,
        description: 'Magmaw drums the earth twice and the ground answers with fire.',
      },
    ],
    movePattern: ['magmaw_slam', 'magmaw_hide', 'magmaw_spit', 'magmaw_eruption'],
  },

  tidalon: {
    id: 'tidalon',
    name: 'Tidalon',
    title: 'The Crowned Wave',
    element: 'water',
    role: 'elite',
    recruitable: false,
    heavy: true,
    flavor:
      'A crowned sea lion whose mane rolls like breakers. It guards the tide pools of the Spire and answers no call but its own.',
    maxHp: 62,
    enemyHp: 62,
    signatureCards: [],
    moves: [
      {
        id: 'tidalon_surf',
        name: 'Crown Surf',
        damage: 12,
        description: 'Tidalon rises with a wall of water and crashes down.',
      },
      {
        id: 'tidalon_aegis',
        name: 'Tidal Aegis',
        block: 12,
        description: 'A spinning shell of seawater turns aside every blow.',
      },
      {
        id: 'tidalon_roar',
        name: 'Riptide Roar',
        damage: 8,
        applyPlayer: { weak: 2 },
        description: 'A booming roar drags the strength right out of the knees.',
      },
      {
        id: 'tidalon_maelstrom',
        name: 'Maelstrom',
        damage: 8,
        hits: 2,
        description: 'Two curling waves strike from opposite sides.',
      },
    ],
    movePattern: ['tidalon_surf', 'tidalon_aegis', 'tidalon_roar', 'tidalon_maelstrom'],
  },

  bramblehorn: {
    id: 'bramblehorn',
    name: 'Bramblehorn',
    title: 'The Briar Ram',
    element: 'grass',
    role: 'elite',
    recruitable: false,
    heavy: true,
    flavor:
      'A briar-armored ram that charges first and untangles later. Wildflowers bloom in its wake each spring.',
    maxHp: 64,
    enemyHp: 64,
    signatureCards: [],
    moves: [
      {
        id: 'bramblehorn_charge',
        name: 'Briar Charge',
        damage: 13,
        description: 'A thundering charge behind a crown of hooked thorns.',
      },
      {
        id: 'bramblehorn_guard',
        name: 'Thicket Guard',
        block: 11,
        strength: 1,
        description: 'Bramblehorn stamps once, and a wall of tangled brush rises.',
      },
      {
        id: 'bramblehorn_volley',
        name: 'Thorn Volley',
        damage: 4,
        hits: 2,
        applyPlayer: { vulnerable: 1 },
        description: 'A spray of hard thorns punches through fur and armor.',
      },
      {
        id: 'bramblehorn_snare',
        name: 'Vine Snare',
        block: 4,
        applyPlayer: { weak: 2 },
        description: 'Creeping vines cinch tight and drain the fight from tired limbs.',
      },
    ],
    movePattern: ['bramblehorn_charge', 'bramblehorn_guard', 'bramblehorn_volley', 'bramblehorn_snare'],
  },

  stormtalon: {
    id: 'stormtalon',
    name: 'Stormtalon',
    title: 'The Thunder Hawk',
    element: 'electric',
    role: 'elite',
    recruitable: false,
    heavy: true,
    flavor:
      'A hawk that hunts inside thunderheads. Its talons crackle with every dive.',
    maxHp: 60,
    enemyHp: 60,
    signatureCards: [],
    moves: [
      {
        id: 'stormtalon_stoop',
        name: 'Thunder Stoop',
        damage: 13,
        description: 'Stormtalon folds its wings and drops like a lightning bolt.',
      },
      {
        id: 'stormtalon_wings',
        name: 'Storm Wings',
        block: 10,
        strength: 1,
        description: 'A single beat of its wings throws up a crackling wall of wind.',
      },
      {
        id: 'stormtalon_flurry',
        name: 'Talon Flurry',
        damage: 4,
        hits: 2,
        applyPlayer: { vulnerable: 1 },
        description: 'Two raking talons leave smoking rents in the guard.',
      },
      {
        id: 'stormtalon_cry',
        name: 'Shock Cry',
        applyPlayer: { weak: 1, vulnerable: 2 },
        description: 'A piercing shriek makes the air ring and the muscles seize.',
      },
    ],
    movePattern: ['stormtalon_stoop', 'stormtalon_wings', 'stormtalon_flurry', 'stormtalon_cry'],
  },

  /* -------------------------------- Boss ----------------------------- */

  gloomstag: {
    id: 'gloomstag',
    name: 'Gloomstag',
    title: 'Warden of the Verdant Crown',
    element: 'grass',
    role: 'boss',
    recruitable: false,
    heavy: true,
    flavor:
      'The ancient warden of the Verdant Spire. Moss covers its flanks, and fireflies drift between antlers said to have crowned kings.',
    maxHp: 118,
    enemyHp: 118,
    signatureCards: [],
    moves: [
      {
        id: 'gloomstag_sweep',
        name: 'Bramble Sweep',
        damage: 11,
        block: 6,
        description: 'A sweep of thorned antlers carves the air and leaves Gloomstag shielded behind roots.',
      },
      {
        id: 'gloomstag_crash',
        name: 'Crown Charge',
        damage: 17,
        description: 'Gloomstag lowers its crown of antlers and thunders forward.',
      },
      {
        id: 'gloomstag_bark',
        name: 'Elder Bark',
        block: 12,
        strength: 2,
        description: 'Ancient bark hardens across its flanks while its emerald crown blazes.',
      },
      {
        id: 'gloomstag_bloom',
        name: 'Wither Bloom',
        applyPlayer: { weak: 2, vulnerable: 2 },
        description: 'Pale blossoms burst open, sapping strength and reopening old wounds.',
      },
    ],
    movePattern: ['gloomstag_sweep', 'gloomstag_crash', 'gloomstag_bark', 'gloomstag_bloom'],
  },

  /* -------------------------- Earth wildkin -------------------------- */

  pebblit: {
    id: 'pebblit',
    name: 'Pebblit',
    title: 'The Pebble Mole',
    element: 'earth',
    role: 'wild',
    recruitable: true,
    flavor:
      'A round little mole with stone plates on its back and claws made for digging. It leaves neat piles of pebbles wherever it naps.',
    maxHp: 50,
    enemyHp: 27,
    signatureCards: ['pebble_toss', 'burrow_guard', 'fault_stomp', 'bedrock_stance'],
    moves: [
      {
        id: 'pebblit_claw',
        name: 'Pebble Claw',
        damage: 6,
        description: 'A quick swipe with blunt digging claws.',
      },
      {
        id: 'pebblit_curl',
        name: 'Stone Curl',
        block: 6,
        description: 'Pebblit tucks its chin and shows only its rocky back.',
      },
      {
        id: 'pebblit_toss',
        name: 'Dirt Toss',
        damage: 5,
        applyPlayer: { weak: 1 },
        description: 'A spray of grit stings the eyes and saps the swing.',
      },
      {
        id: 'pebblit_dig',
        name: 'Burrow Dust',
        applyPlayer: { vulnerable: 1 },
        description: 'It tunnels underfoot and pops up, knocking the guard wide open.',
      },
    ],
    movePattern: ['pebblit_claw', 'pebblit_curl', 'pebblit_toss', 'pebblit_dig'],
    minFloor: 0,
    maxFloor: 5,
  },

  cragshell: {
    id: 'cragshell',
    name: 'Cragshell',
    title: 'The Canyon Tortoise',
    element: 'earth',
    role: 'wild',
    recruitable: true,
    flavor:
      'A patient tortoise whose shell has been worn into smooth tiers by canyon wind. It carries a little garden of stonecrop on its back.',
    maxHp: 60,
    enemyHp: 41,
    signatureCards: ['rock_slam', 'canyon_shell', 'fault_line', 'earthshaker'],
    moves: [
      {
        id: 'cragshell_slam',
        name: 'Shell Slam',
        damage: 9,
        description: 'Cragshell leans its whole weight into a shoulder check.',
      },
      {
        id: 'cragshell_wall',
        name: 'Canyon Wall',
        block: 10,
        description: 'It pulls in its head and becomes a wall of layered stone.',
      },
      {
        id: 'cragshell_quake',
        name: 'Quake Stomp',
        damage: 6,
        applyPlayer: { vulnerable: 1 },
        description: 'A heavy stomp rattles the ground and cracks the guard.',
      },
      {
        id: 'cragshell_harden',
        name: 'Hardened Hide',
        strength: 1,
        description: 'Cragshell settles low as the stonecrop on its back takes root.',
      },
    ],
    movePattern: ['cragshell_slam', 'cragshell_wall', 'cragshell_quake', 'cragshell_harden'],
    minFloor: 5,
    maxFloor: 11,
  },

  cairnox: {
    id: 'cairnox',
    name: 'Cairnox',
    title: 'The Quarry Golem',
    element: 'earth',
    role: 'elite',
    recruitable: false,
    heavy: true,
    flavor:
      'A quarry golem built from stacked slabs and bound with old mine rope. Amber light leaks through the cracks when it wakes.',
    maxHp: 66,
    enemyHp: 66,
    signatureCards: [],
    moves: [
      {
        id: 'cairnox_slam',
        name: 'Quarry Slam',
        damage: 12,
        description: 'A fist of stacked granite comes down like a falling cliff.',
      },
      {
        id: 'cairnox_wall',
        name: 'Stone Wall',
        block: 12,
        strength: 1,
        description: 'Cairnox folds its arms and becomes a wall of loose rock.',
      },
      {
        id: 'cairnox_rockslide',
        name: 'Rock Slide',
        damage: 8,
        applyPlayer: { weak: 1 },
        description: 'A shower of rubble batters the guard and knocks the wind loose.',
      },
      {
        id: 'cairnox_quake',
        name: 'Fault Quake',
        damage: 6,
        hits: 2,
        applyPlayer: { vulnerable: 1 },
        description: 'Two heavy stomps split the path and shake the footing.',
      },
    ],
    movePattern: ['cairnox_slam', 'cairnox_wall', 'cairnox_rockslide', 'cairnox_quake'],
  },

  terravore: {
    id: 'terravore',
    name: 'Terravore',
    title: 'Warden of the Underroots',
    element: 'earth',
    role: 'boss',
    recruitable: false,
    heavy: true,
    flavor:
      'An ancient digging beast that sleeps beneath the Spire’s roots. Amber crystals grow along its back, and every step wakes the earth.',
    maxHp: 118,
    enemyHp: 118,
    signatureCards: [],
    moves: [
      {
        id: 'terravore_slam',
        name: 'Titan Slam',
        damage: 13,
        block: 5,
        description: 'Terravore brings its whole weight down and the ground rises to shield it.',
      },
      {
        id: 'terravore_quake',
        name: 'Underroot Quake',
        damage: 7,
        hits: 2,
        applyPlayer: { vulnerable: 1 },
        description: 'Roots heave and split the floor beneath the party.',
      },
      {
        id: 'terravore_hide',
        name: 'Bedrock Hide',
        block: 12,
        strength: 2,
        description: 'Crystals flare along its back as stone hardens over every weak spot.',
      },
      {
        id: 'terravore_bind',
        name: 'Root Bind',
        applyPlayer: { weak: 2, vulnerable: 2 },
        description: 'Ancient roots coil tight around the legs, draining strength and leaving every guard open.',
      },
    ],
    movePattern: ['terravore_slam', 'terravore_quake', 'terravore_hide', 'terravore_bind'],
  },

  /* -------------------------- Frost wildkin -------------------------- */

  flurrin: {
    id: 'flurrin',
    name: 'Flurrin',
    title: 'The Snow Hare',
    element: 'frost',
    role: 'wild',
    recruitable: true,
    flavor:
      'A snow hare with a coat like fresh powder and a blue shadow that follows it on bright days. It loves the first snowfall of the year.',
    maxHp: 44,
    enemyHp: 25,
    signatureCards: ['snow_puff', 'icicle_drop', 'snow_drift', 'first_frost'],
    moves: [
      {
        id: 'flurrin_nip',
        name: 'Frost Nip',
        damage: 5,
        description: 'A quick bite that leaves a cold tingle behind.',
      },
      {
        id: 'flurrin_hop',
        name: 'Snow Hop',
        block: 5,
        description: 'Flurrin kicks up a little drift and ducks behind it.',
      },
      {
        id: 'flurrin_bite',
        name: 'Ice Bite',
        damage: 4,
        applyPlayer: { vulnerable: 1 },
        description: 'Its cold teeth find the weak spot in any guard.',
      },
      {
        id: 'flurrin_dust',
        name: 'Shiver Dust',
        applyPlayer: { weak: 1 },
        description: 'A shake of powder snow leaves the enemy numb and slow.',
      },
    ],
    movePattern: ['flurrin_nip', 'flurrin_hop', 'flurrin_bite', 'flurrin_dust'],
    minFloor: 0,
    maxFloor: 5,
  },

  frostlynx: {
    id: 'frostlynx',
    name: 'Frostlynx',
    title: 'The Glacier Lynx',
    element: 'frost',
    role: 'wild',
    recruitable: true,
    flavor:
      'A pale lynx that walks the blue ice of the upper slopes. Its tufted ears turn to catch sounds before they cross the ridge.',
    maxHp: 54,
    enemyHp: 39,
    signatureCards: ['ice_fang', 'frost_pelt', 'rime_bite', 'avalanche'],
    moves: [
      {
        id: 'frostlynx_pounce',
        name: 'Glacier Pounce',
        damage: 9,
        description: 'Frostlynx vanishes in a blur of white and lands on the target.',
      },
      {
        id: 'frostlynx_veil',
        name: 'Rime Veil',
        block: 9,
        description: 'A curling veil of frost hides its outline and dulls the blow.',
      },
      {
        id: 'frostlynx_bite',
        name: 'Freezing Bite',
        damage: 7,
        applyPlayer: { vulnerable: 1 },
        description: 'A frozen bite that makes the next blow land hard.',
      },
      {
        id: 'frostlynx_flurry',
        name: 'Hail Flurry',
        applyPlayer: { weak: 1, vulnerable: 1 },
        description: 'A swirling gust of hail numbs the limbs and cracks the guard.',
      },
    ],
    movePattern: ['frostlynx_pounce', 'frostlynx_veil', 'frostlynx_bite', 'frostlynx_flurry'],
    minFloor: 5,
    maxFloor: 11,
  },

  winterwing: {
    id: 'winterwing',
    name: 'Winterwing',
    title: 'The Rime Owl',
    element: 'frost',
    role: 'elite',
    recruitable: false,
    heavy: true,
    flavor:
      'A great snowy owl that hunts under the northern lights. Frost crystals crown its brow, and it flies without a sound.',
    maxHp: 60,
    enemyHp: 60,
    signatureCards: [],
    moves: [
      {
        id: 'winterwing_dive',
        name: 'Frost Dive',
        damage: 13,
        description: 'Winterwing drops from above with talons rimed in blue ice.',
      },
      {
        id: 'winterwing_rime',
        name: 'Rime Feathers',
        block: 10,
        strength: 1,
        description: 'It shakes out a cloak of icy feathers and sharpens its focus.',
      },
      {
        id: 'winterwing_gale',
        name: 'Hail Gale',
        damage: 5,
        hits: 2,
        applyPlayer: { vulnerable: 1 },
        description: 'Two beats of its wings drive freezing hail across the field.',
      },
      {
        id: 'winterwing_screech',
        name: 'Snow Screech',
        applyPlayer: { weak: 1, vulnerable: 1 },
        description: 'A ringing screech leaves ears numb and limbs shaky.',
      },
    ],
    movePattern: ['winterwing_dive', 'winterwing_rime', 'winterwing_gale', 'winterwing_screech'],
  },

  rimefang: {
    id: 'rimefang',
    name: 'Rimefang',
    title: 'Warden of the Silent Glacier',
    element: 'frost',
    role: 'boss',
    recruitable: false,
    heavy: true,
    flavor:
      'A huge snow leopard that guards the silent glacier at the top of the Spire. Its fangs shine like cut ice, and the air stills when it steps from the snow.',
    maxHp: 118,
    enemyHp: 118,
    signatureCards: [],
    moves: [
      {
        id: 'rimefang_pounce',
        name: 'Blizzard Pounce',
        damage: 14,
        description: 'Rimefang leaps through a swirl of snow and lands with crushing weight.',
      },
      {
        id: 'rimefang_fangs',
        name: 'Frozen Fangs',
        damage: 7,
        hits: 2,
        description: 'Two bites from fangs colder than the glacier ice.',
      },
      {
        id: 'rimefang_veil',
        name: 'Rime Veil',
        block: 12,
        strength: 2,
        description: 'Ice thickens across its coat as the wind rises around it.',
      },
      {
        id: 'rimefang_howl',
        name: 'Aurora Howl',
        applyPlayer: { weak: 2, vulnerable: 2 },
        description: 'A long howl rolls down the glacier and leaves the party shivering.',
      },
    ],
    movePattern: ['rimefang_pounce', 'rimefang_fangs', 'rimefang_veil', 'rimefang_howl'],
  },
};
