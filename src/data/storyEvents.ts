import type { MysteryEventDef } from '../game/types';

/**
 * Multi-step story events for the Verdant Spire.
 *
 * Each chain has two or three linked events. The first event has no
 * `requiresChoice`; every later event sets both `story` metadata and an
 * event-level `requiresChoice` that points to the exact earlier event and
 * option that opens it. Picking a different option at the earlier event ends
 * that lead.
 *
 * Every event keeps at least two unconditional options. Optional bonus options
 * can react to held items or elements, and floor windows keep each step inside
 * the Spire's event rows.
 */
export const STORY_EVENTS: MysteryEventDef[] = [
  /* ------------------------- The Lantern Road ------------------------- */
  {
    id: 'lantern_roots',
    title: 'A Lantern in the Roots',
    minFloor: 2,
    maxFloor: 6,
    story: {
      chainId: 'lantern_road',
      chainTitle: 'The Lantern Road',
      step: 1,
      totalSteps: 3,
      leadHint: 'A moss-lit lantern hums in your pack and seems to lean toward the old bridge.',
    },
    description:
      'A brass lantern hangs from a tangle of pale roots, still burning with a cool green flame. Moths drift around it in slow circles. When you step closer, the flame bends toward you like a small animal deciding whether to trust a hand.',
    options: [
      {
        id: 'take_lantern',
        label: 'Take the moss-lit lantern',
        hint: 'Gain the Field Notes relic. Duplicates give 20 gold instead.',
        effects: { grantRelicId: 'field_notes' },
        resultText:
          'The lantern’s handle fits your palm as if it had been waiting for you. Its light settles into a neat bundle of Field Notes (or 20 gold if you already carry them), and the flame keeps pointing toward the bridge deeper in the Spire.',
      },
      {
        id: 'leave_lantern',
        label: 'Leave the lantern for the next traveler',
        hint: 'Heal 15% max HP for the whole party.',
        effects: { healPartyPercent: 15 },
        resultText:
          'You hang the lantern back on its root and step away. Its green warmth lingers on your shoulders, and every party member recovers 15% of max HP.',
      },
    ],
  },
  {
    id: 'lantern_bridge',
    title: 'The Bridge of Moths',
    minFloor: 4,
    maxFloor: 9,
    requiresChoice: { eventId: 'lantern_roots', optionId: 'take_lantern' },
    story: {
      chainId: 'lantern_road',
      chainTitle: 'The Lantern Road',
      step: 2,
      totalSteps: 3,
      leadHint: 'The lantern from the roots points toward a bridge of pale moths.',
    },
    description:
      'The path opens onto a rope bridge sagging between two ancient trunks. A river of pale moths pours across it, their wings catching the lantern’s green glow. Under the bridge, the dark roots of the Spire breathe slowly in and out.',
    options: [
      {
        id: 'follow_moths',
        label: 'Follow the moths across the old bridge',
        hint: 'Upgrade 1 random card and gain 15 gold.',
        effects: { upgradeRandomCards: 1, gold: 15 },
        resultText:
          'You walk where the moths lead, one careful plank at a time. Their wings lift a forgotten coin from the railing into your hand: 15 gold. The lantern’s light sharpens one random card in your deck.',
      },
      {
        id: 'consult_notes',
        label: 'Compare the bridge runes with your Field Notes',
        hint: 'Heal 10% max HP for the party and gain 25 gold.',
        requiresRelicId: 'field_notes',
        effects: { healPartyPercent: 10, gold: 25 },
        resultText:
          'Your Field Notes sketch matches the runes carved into the bridge posts. Tracing them wakes a warm draft under your feet: every party member recovers 10% of max HP, and 25 gold tumbles out of a hollow rail.',
      },
      {
        id: 'cross_in_dark',
        label: 'Wait for the moths to pass, then cross in the dark',
        hint: 'Gain 10 gold.',
        effects: { gold: 10 },
        resultText:
          'You wait until the last wing fades and cross by feel alone. On the far side, your hand finds 10 gold wedged between two planks. The lantern’s flame dims and the moths scatter into the roots.',
      },
    ],
  },
  {
    id: 'lantern_rest',
    title: 'The Lamplighter’s Rest',
    minFloor: 6,
    maxFloor: 12,
    requiresChoice: { eventId: 'lantern_bridge', optionId: 'follow_moths' },
    story: {
      chainId: 'lantern_road',
      chainTitle: 'The Lantern Road',
      step: 3,
      totalSteps: 3,
      leadHint: 'The moths have led you to the Lamplighter’s Rest.',
    },
    description:
      'Beyond the bridge, the moths gather around a stone hut built into the trunk of an enormous tree. Inside, a hundred unlit lanterns wait on hooks. One hook is empty, and the green flame in your lantern strains toward it.',
    options: [
      {
        id: 'relight_great_lamp',
        label: 'Relight the great lamp',
        hint: 'Gain 50 gold and upgrade 1 random card.',
        effects: { gold: 50, upgradeRandomCards: 1 },
        resultText:
          'You lift your lantern to the great lamp and its green fire leaps across every wick in the hut. The Lamplighter’s hidden purse spills open: 50 gold. In the bright flare, one random card in your deck awakens.',
      },
      {
        id: 'share_tea',
        label: 'Share tea with the Lamplighter’s memory',
        hint: 'Fully heal the party and gain 20 gold.',
        effects: { fullHealParty: true, gold: 20 },
        resultText:
          'You set a kettle on the cold hearth and pour two cups. The hut fills with the smell of leaves and rain. When you rise, every party member is fully healed, and 20 gold rests beside the empty cup.',
      },
    ],
  },

  /* ------------------------- The Drowned Bell ------------------------- */
  {
    id: 'bell_reeds',
    title: 'A Bell in the Reeds',
    minFloor: 2,
    maxFloor: 6,
    story: {
      chainId: 'drowned_bell',
      chainTitle: 'The Drowned Bell',
      step: 1,
      totalSteps: 3,
      leadHint: 'The drowned bell’s echo still pulls at your Tide Locket, pointing down the slope.',
    },
    description:
      'A bronze bell lies half-sunk in a pool of black water, its crown wrapped in reeds. Every few heartbeats it shivers and lets out a note too low to hear. The water around it dimples in the shape of a spiral stair.',
    options: [
      {
        id: 'ring_bell',
        label: 'Wade in and ring the drowned bell',
        hint: 'Active wildkin loses 8% max HP. Gain the Tide Locket relic. Duplicates give 20 gold instead.',
        effects: { hurtActivePercent: 8, grantRelicId: 'tide_locket' },
        resultText:
          'The cold water bites your active wildkin for 8% of its max HP. You pull the clapper back and strike once. The note rolls down into the roots, and the Tide Locket settles into your pack (or 20 gold if you already own it).',
      },
      {
        id: 'leave_reeds',
        label: 'Let the reeds keep their secret',
        hint: 'Gain 15 gold.',
        effects: { gold: 15 },
        resultText:
          'You step back from the pool and leave the bell to its reeds. A few old coins glint on the bank where your feet had been: 15 gold. The low note fades behind you.',
      },
    ],
  },
  {
    id: 'bell_keeper_path',
    title: 'The Bell-Keeper’s Path',
    minFloor: 4,
    maxFloor: 9,
    requiresChoice: { eventId: 'bell_reeds', optionId: 'ring_bell' },
    story: {
      chainId: 'drowned_bell',
      chainTitle: 'The Drowned Bell',
      step: 2,
      totalSteps: 3,
      leadHint: 'The bell’s echo follows a spiral stair down toward the Bell-Keeper’s path.',
    },
    description:
      'A stair of wet stones curls down around the trunk of the Spire. On every step, a little tide pool holds a single bronze fish that swims in circles. The bell’s echo rolls up from below, patient and steady.',
    options: [
      {
        id: 'follow_echo',
        label: 'Follow the echo down the spiral stair',
        hint: 'Heal 15% max HP for the whole party.',
        effects: { healPartyPercent: 15 },
        resultText:
          'You descend beside the bronze fish, letting the cool mist settle on your skin. Every party member recovers 15% of max HP, and the echo grows clearer with each turn of the stair.',
      },
      {
        id: 'tide_locket_echo',
        label: 'Hold the Tide Locket out to the echo',
        hint: 'Heal 15% max HP for the party and gain 20 gold.',
        requiresRelicId: 'tide_locket',
        effects: { healPartyPercent: 15, gold: 20 },
        resultText:
          'The Tide Locket answers the bell with a clear, bright chime. The little bronze fish rise in a ring and the mist pours into your party: 15% max HP restored, and 20 gold left shining on the step.',
      },
      {
        id: 'climb_back',
        label: 'Leave the stair and climb back toward the Spire',
        hint: 'Gain 10 gold.',
        effects: { gold: 10 },
        resultText:
          'You turn around and climb back into the light. A bronze scale rattles loose on the top step, worth 10 gold. The echo grows quiet behind you.',
      },
    ],
  },
  {
    id: 'bell_heart',
    title: 'The Heart of the Bell',
    minFloor: 6,
    maxFloor: 12,
    requiresChoice: { eventId: 'bell_keeper_path', optionId: 'follow_echo' },
    story: {
      chainId: 'drowned_bell',
      chainTitle: 'The Drowned Bell',
      step: 3,
      totalSteps: 3,
      leadHint: 'The spiral stair ends at the Heart of the Bell.',
    },
    description:
      'The stair ends in a round chamber filled with warm, singing water. At its center floats the bell’s missing heart: a bronze sphere wrapped in tideweed, beating like a slow drum. When it sees you, the water falls still.',
    options: [
      {
        id: 'return_bell',
        label: 'Return the bell’s heart to the tide',
        hint: 'Gain the Hearthleaf Tea relic and 30 gold. Duplicates give 20 gold instead.',
        effects: { grantRelicId: 'hearth_tea', gold: 30 },
        resultText:
          'You lower the bronze heart into the water and the whole chamber exhales. A kettle-warm bundle of Hearthleaf Tea drifts to your hands (or 20 gold if you already own it), along with 30 gold carried up from the deep roots.',
      },
      {
        id: 'still_water',
        label: 'Sing the bell to sleep',
        hint: 'Every party member gains +8 max HP and heals 8 HP.',
        effects: { maxHpGain: 8 },
        resultText:
          'You hum a slow, steady note until the heart’s drumbeat matches your breath. The water settles. A warm strength spreads through every party member, raising each one’s max HP by 8.',
      },
    ],
  },

  /* ------------------------- The Stolen Feather ----------------------- */
  {
    id: 'empty_perch',
    title: 'The Empty Perch',
    minFloor: 2,
    maxFloor: 7,
    story: {
      chainId: 'stolen_feather',
      chainTitle: 'The Stolen Feather',
      step: 1,
      totalSteps: 2,
      leadHint: 'A trail of bright feathers winds away from the empty perch.',
    },
    description:
      'A woven nest sits on a high root, empty except for a single bright blue feather. Below it, a trail of smaller feathers drifts through the undergrowth, as if something carried a stolen prize in a hurry.',
    options: [
      {
        id: 'follow_feathers',
        label: 'Follow the trail of bright feathers',
        hint: 'Gain 12 gold.',
        effects: { gold: 12 },
        resultText:
          'You pluck the blue feather and follow the smaller ones into the brush. A dropped coin purse catches on a root along the way: 12 gold. The trail bends upward toward the canopy.',
      },
      {
        id: 'gather_fluff',
        label: 'Gather the soft fluff from the perch',
        hint: 'Heal 15% max HP for the whole party.',
        effects: { healPartyPercent: 15 },
        resultText:
          'You line your packs with the nest’s warm fluff and rest a moment beneath the root. Every party member recovers 15% of max HP. The feather trail fades into the leaves.',
      },
    ],
  },
  {
    id: 'canopy_thief',
    title: 'The Thief of the Canopy',
    minFloor: 5,
    maxFloor: 12,
    requiresChoice: { eventId: 'empty_perch', optionId: 'follow_feathers' },
    story: {
      chainId: 'stolen_feather',
      chainTitle: 'The Stolen Feather',
      step: 2,
      totalSteps: 2,
      leadHint: 'The bright feather trail ends at the Thief of the Canopy.',
    },
    description:
      'The feather trail ends at a nest built from lost buttons, ribbon, and shiny scraps. A small, clever wildkin peers out, clutching a brilliant blue feather in its paws. It chatters at you and points first at its treasure, then at your coin pouch.',
    options: [
      {
        id: 'barter_feather',
        label: 'Trade a shiny coin for the feather',
        hint: 'Costs 25 gold. Gain the Gilded Acorn relic. Duplicates give 20 gold instead.',
        requiresGold: 25,
        effects: { gold: -25, grantRelicId: 'gilded_acorn' },
        resultText:
          'The thief studies your 25 gold coin, bites it once, and happily trades over the blue feather. It presses the Gilded Acorn into your palm as a bonus (or 20 gold if you already own it). Then it vanishes into the canopy.',
      },
      {
        id: 'chase_thief',
        label: 'Chase the thief along the branch',
        hint: 'Active wildkin loses 8% max HP. Gain a random rare card.',
        effects: { hurtActivePercent: 8, addRandomCard: 'rare' },
        resultText:
          'You scramble after the thief through a tangle of branches. The chase costs your active wildkin 8% of its max HP, but the thief drops a rain-spotted scroll as it flees. A random rare card joins your deck.',
      },
      {
        id: 'spark_truce',
        label: 'Let an electric wildkin spark a truce',
        hint: 'Gain 35 gold and upgrade 1 electric card. If none can be upgraded, gain 20 gold instead.',
        requiresElement: 'electric',
        effects: { gold: 35, upgradeCards: { element: 'electric', count: 1, fallbackGold: 20 } },
        resultText:
          'Your electric wildkin lets a bright spark dance between its ears. The thief claps in delight, trades the feather for the light, and tips out its coin hoard: 35 gold. One of your electric cards sharpens into its upgraded form, or the thief adds 20 gold if every electric card is already upgraded.',
      },
    ],
  },

  /* ------------------------- The Cinder Seed -------------------------- */
  {
    id: 'seed_ash',
    title: 'A Seed in the Ash',
    minFloor: 2,
    maxFloor: 6,
    story: {
      chainId: 'cinder_seed',
      chainTitle: 'The Cinder Seed',
      step: 1,
      totalSteps: 3,
      leadHint: 'The cinder seed pulses warmly, pointing toward a garden of coals.',
    },
    description:
      'In a cold fire pit at the edge of the path, one black seed sits in a bed of ash. Thin orange veins glow along its shell, brightening when you come near. A single ember floats above it, waiting for someone to decide.',
    options: [
      {
        id: 'warm_seed',
        label: 'Warm the seed in your hands',
        hint: 'Active wildkin loses 6% max HP. Gain the Slow Ember relic. Duplicates give 20 gold instead.',
        effects: { hurtActivePercent: 6, grantRelicId: 'slow_ember' },
        resultText:
          'The seed sears your palms and costs your active wildkin 6% of its max HP. The floating ember sinks into your pack as a Slow Ember relic (or 20 gold if you already own it). Deep in the ash, a trail of warm coals begins to glow.',
      },
      {
        id: 'scatter_ash',
        label: 'Scatter the ash and move on',
        hint: 'Gain 10 gold.',
        effects: { gold: 10 },
        resultText:
          'You stir the cold ash with your boot and leave the seed to its sleep. A small melted coin rolls free of the pit: 10 gold. The orange veins fade behind you.',
      },
    ],
  },
  {
    id: 'coal_garden',
    title: 'The Garden of Coals',
    minFloor: 4,
    maxFloor: 9,
    requiresChoice: { eventId: 'seed_ash', optionId: 'warm_seed' },
    story: {
      chainId: 'cinder_seed',
      chainTitle: 'The Cinder Seed',
      step: 2,
      totalSteps: 3,
      leadHint: 'The warm trail of coals leads to the Garden of Coals.',
    },
    description:
      'A hidden terrace glows with rows of coal-beds, each one warm as fresh bread. Black stalks push up between the embers, their tips not yet open. The seed in your pack pulls toward an empty bed at the center of the garden.',
    options: [
      {
        id: 'plant_seed',
        label: 'Plant the seed in the warm earth',
        hint: 'Every party member gains +5 max HP.',
        effects: { maxHpGain: 5 },
        resultText:
          'You press the seed into the center bed. Warmth climbs through your boots and into the whole party, raising each member’s max HP by 5. Above the soil, a tiny green shoot unfolds toward the light.',
      },
      {
        id: 'slow_ember_smoke',
        label: 'Let the Slow Ember breathe smoke over the beds',
        hint: 'Upgrade 1 fire card. If none can be upgraded, gain 20 gold.',
        requiresRelicId: 'slow_ember',
        effects: { upgradeCards: { element: 'fire', count: 1, fallbackGold: 20 } },
        resultText:
          'The Slow Ember sends a ribbon of fragrant smoke across the garden. One of your fire cards sharpens into its upgraded form. If every fire card was already upgraded, the coals cool into 20 gold instead.',
      },
      {
        id: 'take_cooled_coins',
        label: 'Pick the cooled coins from the ash',
        hint: 'Gain 20 gold.',
        effects: { gold: 20 },
        resultText:
          'You gather the old coins that gardeners once pressed into the ash as thanks. They are cool enough to pocket: 20 gold. The unplanted seed settles deeper into your pack and its glow dims.',
      },
    ],
  },
  {
    id: 'first_flame',
    title: 'The First Flame',
    minFloor: 6,
    maxFloor: 12,
    requiresChoice: { eventId: 'coal_garden', optionId: 'plant_seed' },
    story: {
      chainId: 'cinder_seed',
      chainTitle: 'The Cinder Seed',
      step: 3,
      totalSteps: 3,
      leadHint: 'The cinder seed has grown into the First Flame.',
    },
    description:
      'The shoot has become a young fire-tree, its branches tipped with small, steady flames that give no smoke. It leans toward your party and drops a single bright coal into your hands. The garden hums with quiet pride.',
    options: [
      {
        id: 'share_harvest',
        label: 'Share the garden’s first harvest',
        hint: 'Every party member gains +10 max HP and heals 20% max HP.',
        effects: { maxHpGain: 10, healPartyPercent: 20 },
        resultText:
          'You gather the warm seed-pods and share them around. Every party member gains +10 max HP, and the fire-tree’s gentle heat restores 20% of max HP to the whole party.',
      },
      {
        id: 'carry_living_coal',
        label: 'Carry a living coal back to the Spire',
        hint: 'Gain the Heartwood Core relic and 25 gold. Duplicates give 20 gold instead.',
        effects: { grantRelicId: 'heartwood_core', gold: 25 },
        resultText:
          'You tuck the bright coal into your pack, where it settles into a Heartwood Core (or 20 gold if you already own one). The fire-tree also lets a handful of old coins fall into your palm: 25 gold.',
      },
    ],
  },

  /* --------------------- The Cartographer’s Debt ---------------------- */
  {
    id: 'torn_map',
    title: 'The Torn Map',
    minFloor: 2,
    maxFloor: 7,
    story: {
      chainId: 'cartographers_debt',
      chainTitle: 'The Cartographer’s Debt',
      step: 1,
      totalSteps: 2,
      leadHint: 'The torn map marks a cartographer’s camp somewhere higher in the Spire.',
    },
    description:
      'A sheet of thick parchment is pinned under a stone beside the path, torn clean in half. The visible half shows the Spire’s roots and a small camp marker crossed out in red ink. Notes in a hurried hand fill the margins.',
    options: [
      {
        id: 'keep_map',
        label: 'Keep the torn map',
        hint: 'Gain the Field Notes relic. Duplicates give 20 gold instead.',
        effects: { grantRelicId: 'field_notes' },
        resultText:
          'You fold the torn map into your pack, where its notes settle alongside your Field Notes (or 20 gold if you already carry them). The red camp marker seems to glow faintly, pointing upward.',
      },
      {
        id: 'burn_map',
        label: 'Burn the map and take the reward hidden beneath it',
        hint: 'Active wildkin loses 6% max HP. Gain 30 gold.',
        effects: { hurtActivePercent: 6, gold: 30 },
        resultText:
          'The parchment curls in the flame and your active wildkin snatches it free, losing 6% of its max HP to the heat. Beneath the stone waits a small purse: 30 gold. The camp marker turns to ash.',
      },
      {
        id: 'read_map',
        label: 'Read the margin notes by the light',
        hint: 'Upgrade 1 random card.',
        effects: { upgradeRandomCards: 1 },
        resultText:
          'The cartographer’s hurried notes describe a trick for balancing a deck in the middle of a fight. One random card in your deck sharpens into its upgraded form, but the torn half slips from your hand and blows away.',
      },
    ],
  },
  {
    id: 'cartographer_camp',
    title: 'The Cartographer’s Camp',
    minFloor: 5,
    maxFloor: 12,
    requiresChoice: { eventId: 'torn_map', optionId: 'keep_map' },
    story: {
      chainId: 'cartographers_debt',
      chainTitle: 'The Cartographer’s Debt',
      step: 2,
      totalSteps: 2,
      leadHint: 'The torn map leads to the Cartographer’s Camp.',
    },
    description:
      'A small camp sits on a ledge, empty except for a desk weighed down with ink pots and rolled charts. A note pinned to the desk reads: “Half my map for half my debt. A fair trade for whoever finds it.”',
    options: [
      {
        id: 'pay_debt',
        label: 'Leave 30 gold to settle the debt',
        hint: 'Costs 30 gold. Gain the Merchant’s Seal relic. Duplicates give 20 gold instead.',
        requiresGold: 30,
        effects: { gold: -30, grantRelicId: 'merchant_seal' },
        resultText:
          'You set 30 gold on the desk and tuck the cartographer’s seal into your pack (or 20 gold if you already own one). The ink pots rattle in approval as the torn map joins its other half.',
      },
      {
        id: 'settle_with_notes',
        label: 'Complete the map with your Field Notes',
        hint: 'Upgrade 1 random card and gain 20 gold.',
        requiresRelicId: 'field_notes',
        effects: { upgradeRandomCards: 1, gold: 20 },
        resultText:
          'Your Field Notes fill every gap in the torn map. The finished chart reveals a safe route through the Spire, and a hidden 20 gold tucked in the desk’s false drawer. One random card sharpens into its upgraded form.',
      },
      {
        id: 'walk_away',
        label: 'Leave the camp untouched',
        hint: 'Gain 15 gold.',
        effects: { gold: 15 },
        resultText:
          'You leave the charts where they lie and step back onto the path. A few loose coins catch under your boot at the camp’s edge: 15 gold. The camp marker fades from memory.',
      },
    ],
  },
];
