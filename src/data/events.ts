import type { MysteryEventDef } from '../game/types';
import { STORY_EVENTS } from './storyEvents';

/**
 * Mystery Events found on `event` nodes of the Verdant Spire map.
 *
 * Standard events always have at least two unconditional options. Reactive
 * options use the condition fields on MysteryOption (party species, element,
 * held item, earlier choice, or floor window); the engine hides an option
 * until its non-gold condition is met.
 *
 * Species encounters set `speciesId` and a home floor window. The engine only
 * offers them when that species is in the party or reserve, and picks unseen
 * eligible encounters first. Each encounter can train one of the species’
 * signature cards (with fallback gold when they are all upgraded).
 *
 * Effects are resolved by the run engine. Numbers in hints and resultText
 * must match the `effects` payload exactly.
 */
const BASE_EVENTS: MysteryEventDef[] = [
  /* --------------------------- Standard events --------------------------- */

  {
    id: 'whispering_spring',
    title: 'The Whispering Spring',
    description:
      'A still pool sits cupped in mossy roots, its surface smooth as green glass. When you speak, the ripples lean toward you as if listening. Silver shapes drift below, circling something bright on the bottom.',
    options: [
      {
        id: 'drink',
        label: 'Drink from the spring',
        hint: 'Heal 25% max HP for the whole party.',
        effects: { healPartyPercent: 25 },
        resultText:
          'The water tastes of cold mint and old rain. Every party member recovers 25% of their max HP, and even fainted wildkin stir awake.',
      },
      {
        id: 'offer_coin',
        label: 'Toss in 15 gold',
        hint: 'Costs 15 gold. Upgrade 1 random card.',
        requiresGold: 15,
        effects: { gold: -15, upgradeRandomCards: 1 },
        resultText:
          'Your 15 coins sink in a spiral of light. The spring hums a single clear note, and one of your cards awakens in a sharper form.',
      },
      {
        id: 'ask_gift',
        label: 'Ask the spring for a gift',
        hint: 'Gain a random uncommon card.',
        effects: { addRandomCard: 'uncommon' },
        resultText:
          'The ripples part and lift a shimmering memory into your hands. You add a random uncommon card to your deck.',
      },
      {
        id: 'water_listen',
        label: 'Let a water wildkin listen to the ripples',
        hint: 'Upgrade 1 water card. If none can be upgraded, gain 20 gold.',
        requiresElement: 'water',
        effects: { upgradeCards: { element: 'water', count: 1, fallbackGold: 20 } },
        resultText:
          'Your water wildkin leans close and answers the spring with a soft trill. One of your water cards sharpens into its upgraded form. If every water card was already upgraded, the spring leaves 20 gold on the bank instead.',
      },
      {
        id: 'tide_echo',
        label: 'Offer the Tide Locket to the water',
        hint: 'Heal 15% max HP for the whole party and gain 15 gold.',
        requiresRelicId: 'tide_locket',
        effects: { healPartyPercent: 15, gold: 15 },
        resultText:
          'The Tide Locket hums against the pool and the water rises to meet it. Every party member recovers 15% of their max HP, and 15 gold washes up at your feet.',
      },
    ],
  },

  {
    id: 'lost_satchel',
    title: 'The Lost Satchel',
    description:
      'A moss-eaten satchel hangs from a bramble, still buckled tight. Something inside clinks softly, keeping time with your footsteps. A scrap of map flutters from its strap, pointing deeper into the Spire.',
    options: [
      {
        id: 'open_satchel',
        label: 'Open the satchel',
        hint: 'Gain 30 gold.',
        effects: { gold: 30 },
        resultText:
          "Inside: a coin purse, three buttons, and a note that reads 'For whoever climbs next.' You pocket 30 gold.",
      },
      {
        id: 'leave_it',
        label: 'Leave it be and thank the bramble',
        hint: 'Every party member gains +6 max HP.',
        effects: { maxHpGain: 6 },
        resultText:
          'You loosen the strap and step back. The bramble rustles in thanks, and a warm green pulse settles into your whole party, raising each member’s max HP by 6.',
      },
      {
        id: 'hidden_pocket',
        label: 'Wrench open the thorn-wrapped pocket',
        hint: 'Active wildkin loses 10% max HP. Gain 55 gold.',
        effects: { hurtActivePercent: 10, gold: 55 },
        resultText:
          'Thorns bite your active wildkin for 10% of its max HP, but the hidden pocket holds a merchant’s stash: 55 gold in all.',
      },
      {
        id: 'sparkit_seams',
        label: 'Let Sparkit sniff out the hidden seams',
        hint: 'Gain 25 gold and a random common card.',
        requiresSpecies: 'sparkit',
        effects: { gold: 25, addRandomCard: 'common' },
        resultText:
          'Sparkit’s ears twitch and its nose finds a seam no eye could see. A hidden fold opens to reveal 25 gold and a small folded card, which joins your deck as a random common card.',
      },
      {
        id: 'notes_map',
        label: 'Compare the scrap with your Field Notes',
        hint: 'Upgrade 1 random card and gain 10 gold.',
        requiresRelicId: 'field_notes',
        effects: { upgradeRandomCards: 1, gold: 10 },
        resultText:
          'The scrap matches a margin scribble in your Field Notes. Following the marked trail sharpens one of your cards into its upgraded form, and a forgotten 10 gold waits at the trail’s end.',
      },
    ],
  },

  {
    id: 'mossy_shrine',
    title: 'The Mossy Shrine',
    description:
      'A squat stone shrine wears a cloak of thick moss. Someone has left offerings at its feet: a cracked bowl, a child’s wooden whistle, a single unlit candle. The air waits, patient as a held breath.',
    options: [
      {
        id: 'pray',
        label: 'Kneel and offer thanks',
        hint: 'Gain the Ironbark Buckler relic. Duplicates sell for 20 gold.',
        effects: { grantRelicId: 'bark_shield' },
        resultText:
          'You bow your head. The moss on the shrine peels away and curls into a sturdy buckler that settles onto your pack: the Ironbark Buckler is yours.',
      },
      {
        id: 'rest',
        label: 'Rest in the shrine’s shade',
        hint: 'Heal 15% max HP for the party and gain 10 gold.',
        effects: { healPartyPercent: 15, gold: 10 },
        resultText:
          'You doze to the sound of wind in the stones. The party wakes restored for 15% of max HP, and 10 gold has been tucked into your pack by no hand you saw.',
      },
      {
        id: 'prise_idol',
        label: 'Prise the idol loose',
        hint: 'Active wildkin loses 12% max HP. Gain a random rare card.',
        effects: { hurtActivePercent: 12, addRandomCard: 'rare' },
        resultText:
          'The stone grinds and bites back, costing your active wildkin 12% of its max HP. Beneath it rests a scroll of rare power, which joins your deck.',
      },
      {
        id: 'leaf_wreath',
        label: 'Weave a wreath of living leaves for the shrine',
        hint: 'Every party member gains +8 max HP.',
        requiresElement: 'grass',
        effects: { maxHpGain: 8 },
        resultText:
          'Your grass wildkin winds fresh leaves around the old stone, and the moss drinks in the gift. A warm green pulse spreads through the party, raising each member’s max HP by 8.',
      },
      {
        id: 'spared_bramble',
        label: 'Thank the bramble that followed you',
        hint: 'Heal 20% max HP for the whole party.',
        requiresChoice: { eventId: 'lost_satchel', optionId: 'leave_it' },
        effects: { healPartyPercent: 20 },
        resultText:
          'The bramble you spared beside the lost satchel has trailed you here. It curls around the shrine and releases a wave of soft green light: every party member recovers 20% of max HP.',
      },
    ],
  },

  {
    id: 'wandering_merchant',
    title: 'The Wandering Merchant',
    description:
      'A hooded peddler sits on an upturned stump beside a cart far too large for one beast to pull. Paper lanterns drift around them like slow fireflies. They smile before you say a word: “For travelers with coin—or good stories—I have just the thing.”',
    options: [
      {
        id: 'buy_acorn',
        label: 'Buy the golden acorn',
        hint: 'Costs 25 gold. Gain the Gilded Acorn relic. Duplicates sell for 20 gold.',
        requiresGold: 25,
        effects: { gold: -25, grantRelicId: 'gilded_acorn' },
        resultText:
          'The merchant pockets your 25 gold and drops a small golden acorn into your palm. It hums with the weight of future fortune: the Gilded Acorn is yours.',
      },
      {
        id: 'buy_bundle',
        label: 'Buy the traveler’s bundle',
        hint: 'Costs 30 gold. Gain a random uncommon card and heal 10% max HP for the party.',
        requiresGold: 30,
        effects: { gold: -30, addRandomCard: 'uncommon', healPartyPercent: 10 },
        resultText:
          'For 30 gold, the peddler wraps a slim scroll in waxed cloth and presses a warm tonic into your hands. You gain a random uncommon card, and the party recovers 10% of max HP.',
      },
      {
        id: 'share_story',
        label: 'Trade a story instead',
        hint: 'Gain 8 gold and heal 6 HP for the whole party.',
        effects: { gold: 8, healPartyFlat: 6 },
        resultText:
          'You tell of the climb so far. The merchant laughs in all the wrong places, then presses 8 gold and a cup of spiced cordial on you. Every party member heals 6 HP.',
      },
      {
        id: 'shrine_tale',
        label: 'Tell how you thanked the Mossy Shrine',
        hint: 'Gain 30 gold.',
        requiresChoice: { eventId: 'mossy_shrine', optionId: 'pray' },
        effects: { gold: 30 },
        resultText:
          'You describe kneeling at the shrine and the Ironbark Buckler that answered. The merchant listens with both hands folded, then presses 30 gold into your palm for the tale.',
      },
      {
        id: 'late_scroll',
        label: 'Buy the rain-spotted scroll',
        hint: 'Costs 40 gold. Gain a random rare card.',
        requiresGold: 40,
        minFloor: 7,
        effects: { gold: -40, addRandomCard: 'rare' },
        resultText:
          'The peddler studies your climb-worn party, then lifts a rain-spotted scroll from the bottom of the cart. You pay 40 gold, and a random rare card joins your deck.',
      },
    ],
  },

  {
    id: 'ember_campfire',
    title: 'The Ember Campfire',
    description:
      'In a hollow between two roots, a fire burns without wood. Its flames lean toward your party like friendly hounds, and every wildkin draws a little closer. A kettle hangs above the coals, humming softly to itself.',
    options: [
      {
        id: 'rest',
        label: 'Rest beside the embers',
        hint: 'Heal 30% max HP for the whole party.',
        effects: { healPartyPercent: 30 },
        resultText:
          'The fire keeps watch while you doze. Every party member recovers 30% of max HP, and even fainted wildkin wake.',
      },
      {
        id: 'feed_fire',
        label: 'Feed the fire 20 gold',
        hint: 'Costs 20 gold. Every party member gains +10 max HP.',
        requiresGold: 20,
        effects: { gold: -20, maxHpGain: 10 },
        resultText:
          'The 20 coins melt into the coals and the fire leaps higher. Warmth sinks into every party member, raising each one’s max HP by 10.',
      },
      {
        id: 'wish',
        label: 'Make a wish on a glowing coal',
        hint: 'Upgrade 1 random card and gain 15 gold.',
        effects: { upgradeRandomCards: 1, gold: 15 },
        resultText:
          'You whisper a hope and the coal pops in a shower of sparks. One random card sharpens into its upgraded form, and 15 gold cools in the ash.',
      },
      {
        id: 'fire_training',
        label: 'Train beside the fire with a fire wildkin',
        hint: 'Upgrade 1 fire card. If none can be upgraded, gain 20 gold.',
        requiresElement: 'fire',
        effects: { upgradeCards: { element: 'fire', count: 1, fallbackGold: 20 } },
        resultText:
          'Your fire wildkin steps into the ring of embers and the living flame bends to greet it. One of your fire cards sharpens into its upgraded form. If every fire card was already upgraded, the coals cool into 20 gold instead.',
      },
      {
        id: 'tea_brew',
        label: 'Brew Hearthleaf Tea at the embers',
        hint: 'Heal 20% max HP for the whole party and gain 10 gold.',
        requiresRelicId: 'hearth_tea',
        effects: { healPartyPercent: 20, gold: 10 },
        resultText:
          'You steep the Hearthleaf Tea over the fire and pass the warm cup around. Every party member recovers 20% of max HP, and 10 gold sits in the kettle’s place when you lift it.',
      },
    ],
  },

  /* ------------------------- Species encounters ------------------------- */
  /* Early species appear on floors 2–6; late species appear on floors 6–11. */

  {
    id: 'encounter_cindercub',
    title: 'The Soot-Paw Trial',
    speciesId: 'cindercub',
    minFloor: 2,
    maxFloor: 6,
    description:
      'Your Cindercub plants its paws on a warm stone and tries a roar. A ring of old embers answers, flaring in time with its small flame. It glances back at you, waiting to see if you will join in.',
    options: [
      {
        id: 'roar_together',
        label: 'Roar back and coach its flame',
        hint: 'Upgrade 1 Cindercub signature card. If all are upgraded, gain 25 gold.',
        effects: { upgradeCards: { speciesId: 'cindercub', count: 1, fallbackGold: 25 } },
        resultText:
          'You roar together and Cindercub’s flame jumps higher. One of its signature cards awakens into its upgraded form. If all of its cards were already upgraded, it proudly digs up 25 gold instead.',
      },
      {
        id: 'share_warmth',
        label: 'Share the warm ashes with the party',
        hint: 'Heal 20% max HP for the whole party.',
        effects: { healPartyPercent: 20 },
        resultText:
          'The cub curls beside each party member in turn, spreading its steady warmth. Every party member recovers 20% of max HP.',
      },
      {
        id: 'chase_moths',
        label: 'Chase moths until dusk',
        hint: 'Every party member gains +4 max HP and Cindercub finds 10 gold.',
        effects: { maxHpGain: 4, gold: 10 },
        resultText:
          'The chase carries the whole party in laughing circles until the moths escape. The exercise leaves every party member with +4 max HP, and Cindercub paws 10 gold from a hollow root.',
      },
    ],
  },

  {
    id: 'encounter_bubblefin',
    title: 'The Bubble Ring',
    speciesId: 'bubblefin',
    minFloor: 2,
    maxFloor: 6,
    description:
      'Your Bubblefin puffs up beside a rain-fed pool and blows a ring of bubbles almost as wide as the clearing. Silver minnows circle below, and something glints between the stones at the bottom.',
    options: [
      {
        id: 'ring_practice',
        label: 'Practice bubble rings with Bubblefin',
        hint: 'Upgrade 1 Bubblefin signature card. If all are upgraded, gain 25 gold.',
        effects: { upgradeCards: { speciesId: 'bubblefin', count: 1, fallbackGold: 25 } },
        resultText:
          'Bubblefin blows a ring so round it holds the sunlight. One of its signature cards awakens into its upgraded form. If all of its cards were already upgraded, it spits up 25 gold instead.',
      },
      {
        id: 'cool_dip',
        label: 'Take a cool dip in the pool',
        hint: 'Heal 25% max HP for the whole party.',
        effects: { healPartyPercent: 25 },
        resultText:
          'The spring-fed water washes away dust and bruises. Every party member recovers 25% of max HP.',
      },
      {
        id: 'dive_coins',
        label: 'Dive for the glinting coins',
        hint: 'Active wildkin loses 8% max HP. Gain 35 gold.',
        effects: { hurtActivePercent: 8, gold: 35 },
        resultText:
          'Your active wildkin dives into the cold pool, scraping itself on the stones for 8% of its max HP. It surfaces with a fistful of old coins: 35 gold in all.',
      },
    ],
  },

  {
    id: 'encounter_thistleback',
    title: 'The Briar Garden',
    speciesId: 'thistleback',
    minFloor: 2,
    maxFloor: 6,
    description:
      'Your Thistleback leads you to a quiet garden choked with wildflowers. It rolls into a ball of green needles, then peeks out to watch the morning sun climb over the wall.',
    options: [
      {
        id: 'sun_soak',
        label: 'Soak up the morning sun together',
        hint: 'Upgrade 1 Thistleback signature card. If all are upgraded, gain 25 gold.',
        effects: { upgradeCards: { speciesId: 'thistleback', count: 1, fallbackGold: 25 } },
        resultText:
          'You sit in the sun while Thistleback spreads its leaves wide. One of its signature cards awakens into its upgraded form. If all of its cards were already upgraded, it rolls out 25 gold from a hollow burrow instead.',
      },
      {
        id: 'flower_nap',
        label: 'Nap among the thistles',
        hint: 'Heal 15% max HP for the party and gain 10 gold.',
        effects: { healPartyPercent: 15, gold: 10 },
        resultText:
          'The garden smells of cut stems and warm earth. The party wakes with 15% of max HP restored, and 10 gold rests in a folded leaf beside you.',
      },
      {
        id: 'clear_brambles',
        label: 'Clear the brambles from the garden path',
        hint: 'Every party member gains +6 max HP.',
        effects: { maxHpGain: 6 },
        resultText:
          'You work together to free the path from choking brambles. The garden seems to breathe easier, and every party member gains +6 max HP.',
      },
    ],
  },

  {
    id: 'encounter_sparkit',
    title: 'The Dawn Race',
    speciesId: 'sparkit',
    minFloor: 2,
    maxFloor: 6,
    description:
      'Your Sparkit crouches at the lip of a misty ridge as the first light breaks. Static runs down its ears and pops from every hair. It looks at you, then at the long path ahead, and grins.',
    options: [
      {
        id: 'race_dawn',
        label: 'Race Sparkit along the ridge',
        hint: 'Upgrade 1 Sparkit signature card. If all are upgraded, gain 25 gold.',
        effects: { upgradeCards: { speciesId: 'sparkit', count: 1, fallbackGold: 25 } },
        resultText:
          'You run until your lungs burn and Sparkit’s sparks leave bright lines in the mist. One of its signature cards awakens into its upgraded form. If all of its cards were already upgraded, it finds 25 gold on the ridge instead.',
      },
      {
        id: 'charge_coil',
        label: 'Let Sparkit charge a spare coil',
        hint: 'Upgrade 1 electric card. If none can be upgraded, gain 20 gold.',
        effects: { upgradeCards: { element: 'electric', count: 1, fallbackGold: 20 } },
        resultText:
          'Sparkit presses its nose to a fallen coil and lets the static flow. One of your electric cards sharpens into its upgraded form. If every electric card was already upgraded, a flung spark lands on 20 gold instead.',
      },
      {
        id: 'rest_ridge',
        label: 'Rest while Sparkit runs laps',
        hint: 'Heal 15% max HP for the whole party.',
        effects: { healPartyPercent: 15 },
        resultText:
          'You watch the sunrise while Sparkit zigzags around you in happy circles. Every party member recovers 15% of max HP.',
      },
    ],
  },

  {
    id: 'encounter_pyrelash',
    title: 'The Basalt Forge',
    speciesId: 'pyrelash',
    minFloor: 6,
    maxFloor: 11,
    description:
      'Your Pyrelash settles onto a shelf of warm basalt, twin flames reflected in the dark stone like a pair of forge doors. The air shimmers. A seam of ore glints in the rock nearby.',
    options: [
      {
        id: 'temper_scales',
        label: 'Temper Pyrelash’s scales in the heat',
        hint: 'Upgrade 1 Pyrelash signature card. If all are upgraded, gain 25 gold.',
        effects: { upgradeCards: { speciesId: 'pyrelash', count: 1, fallbackGold: 25 } },
        resultText:
          'Pyrelash basks until its basalt hide glows, and you help it cool in the mountain mist. One of its signature cards awakens into its upgraded form. If all of its cards were already upgraded, it cracks open 25 gold from the rock instead.',
      },
      {
        id: 'forge_rest',
        label: 'Bask on the warm stones',
        hint: 'Heal 25% max HP for the whole party.',
        effects: { healPartyPercent: 25 },
        resultText:
          'The heat seeps into tired muscles and stiff wings. Every party member recovers 25% of max HP.',
      },
      {
        id: 'melt_ore',
        label: 'Melt the fallen ore vein with Pyrelash',
        hint: 'Active wildkin loses 10% max HP. Gain 45 gold.',
        effects: { hurtActivePercent: 10, gold: 45 },
        resultText:
          'Pyrelash breathes on the vein until it runs bright. The splashing heat costs your active wildkin 10% of its max HP, but the cooled nuggets are worth 45 gold.',
      },
    ],
  },

  {
    id: 'encounter_coralisk',
    title: 'The Coral Grotto',
    speciesId: 'coralisk',
    minFloor: 6,
    maxFloor: 11,
    description:
      'Your Coralisk winds through a tide-fed grotto high in the Spire, its living coral crown brushing the hanging stones. Its song echoes softly from the walls, and bright water pools at its feet.',
    options: [
      {
        id: 'learn_song',
        label: 'Learn the cadence of Coralisk’s song',
        hint: 'Upgrade 1 Coralisk signature card. If all are upgraded, gain 25 gold.',
        effects: { upgradeCards: { speciesId: 'coralisk', count: 1, fallbackGold: 25 } },
        resultText:
          'You hum the tide-song back until Coralisk trills in approval. One of its signature cards awakens into its upgraded form. If all of its cards were already upgraded, it nudges 25 gold from the pool instead.',
      },
      {
        id: 'tide_rest',
        label: 'Let the tide-song soothe the party',
        hint: 'Heal 20% max HP for the whole party.',
        effects: { healPartyPercent: 20 },
        resultText:
          'Coralisk sings low and slow while the bright water laps at your feet. Every party member recovers 20% of max HP.',
      },
      {
        id: 'tide_gift',
        label: 'Drink from the bright tide pool',
        hint: 'Every party member gains +5 max HP.',
        effects: { maxHpGain: 5 },
        resultText:
          'The water tastes of salt and summer storms. A steady warmth settles into each wildkin, and every party member gains +5 max HP.',
      },
    ],
  },

  {
    id: 'encounter_bloomoth',
    title: 'The Moonpetal Glade',
    speciesId: 'bloomoth',
    minFloor: 6,
    maxFloor: 11,
    description:
      'Your Bloomoth drifts into a glade of moonpetals, silver pollen falling from its wings like slow rain. The flowers turn toward it, and the whole clearing seems to hold its breath.',
    options: [
      {
        id: 'wing_dance',
        label: 'Dance beneath Bloomoth’s wings',
        hint: 'Upgrade 1 Bloomoth signature card. If all are upgraded, gain 25 gold.',
        effects: { upgradeCards: { speciesId: 'bloomoth', count: 1, fallbackGold: 25 } },
        resultText:
          'You step in time with the drifting pollen until the whole glade glows. One of Bloomoth’s signature cards awakens into its upgraded form. If all of its cards were already upgraded, it leaves 25 gold among the petals instead.',
      },
      {
        id: 'pollen_dream',
        label: 'Sleep in the silver pollen',
        hint: 'Fully heal every party member.',
        effects: { fullHealParty: true },
        resultText:
          'The silver pollen settles over the camp like a blanket. When you wake, every party member is fully healed, and even fainted wildkin stand restored.',
      },
      {
        id: 'gather_petals',
        label: 'Collect the glowing petals',
        hint: 'Gain 25 gold.',
        effects: { gold: 25 },
        resultText:
          'Bloomoth brushes a wing across the flowers and a handful of glowing petals fall into your palm. A collector would pay well for these: you gain 25 gold.',
      },
    ],
  },

  {
    id: 'encounter_zaprook',
    title: 'The Storm Perch',
    speciesId: 'zaprook',
    minFloor: 6,
    maxFloor: 11,
    description:
      'Your Zaprook lands on the crown of a dead pine above the clouds. It calls once, and thunder rolls back from a clear sky. Blue sparks dance across the needles and down the trunk.',
    options: [
      {
        id: 'call_thunder',
        label: 'Answer Zaprook’s thunder call',
        hint: 'Upgrade 1 Zaprook signature card. If all are upgraded, gain 25 gold.',
        effects: { upgradeCards: { speciesId: 'zaprook', count: 1, fallbackGold: 25 } },
        resultText:
          'You shout into the wind and Zaprook answers with a crackling cry. One of its signature cards awakens into its upgraded form. If all of its cards were already upgraded, a bolt strikes 25 gold loose from the trunk instead.',
      },
      {
        id: 'shelter_gale',
        label: 'Shelter under the storm-mantle',
        hint: 'Heal 20% max HP for the party and gain 10 gold.',
        effects: { healPartyPercent: 20, gold: 10 },
        resultText:
          'Zaprook spreads its wings and turns the gale into a roof. Every party member recovers 20% of max HP, and 10 gold shakes free from the old pine’s branches.',
      },
      {
        id: 'test_static',
        label: 'Hold up a coin to the static',
        hint: 'Active wildkin loses 8% max HP. Gain 40 gold.',
        effects: { hurtActivePercent: 8, gold: 40 },
        resultText:
          'A blue arc jumps from the needles to the coin and through your active wildkin, costing it 8% of its max HP. The scorched coins it leaves behind total 40 gold.',
      },
    ],
  },

  {
    id: 'encounter_pebblit',
    title: 'The Warm Burrow',
    speciesId: 'pebblit',
    minFloor: 2,
    maxFloor: 6,
    description:
      'Your Pebblit stops beside a slope of sun-warmed earth and digs in with both claws. The tunnel it opens breathes out a soft, dry heat, and a second pair of eyes blinks from the dark.',
    options: [
      {
        id: 'dig_together',
        label: 'Help Pebblit widen the burrow',
        hint: 'Upgrade 1 Pebblit signature card. If all are upgraded, gain 25 gold.',
        effects: { upgradeCards: { speciesId: 'pebblit', count: 1, fallbackGold: 25 } },
        resultText:
          'You scoop earth alongside Pebblit until the burrow is roomy and sound. One of Pebblit’s signature cards awakens into its upgraded form. If all of its cards were already upgraded, you find 25 gold tucked among the roots instead.',
      },
      {
        id: 'warm_rest',
        label: 'Rest on the sun-warmed stones',
        hint: 'Heal 20% max HP for the whole party.',
        effects: { healPartyPercent: 20 },
        resultText:
          'The stones hold the day’s heat like a hearth. Every party member rests against them and recovers 20% of max HP.',
      },
      {
        id: 'side_tunnel',
        label: 'Follow the side tunnel for buried gems',
        hint: 'Active wildkin loses 8% max HP. Gain 35 gold.',
        effects: { hurtActivePercent: 8, gold: 35 },
        resultText:
          'The side tunnel narrows to a squeeze, and your active wildkin scrapes through at a cost of 8% of its max HP. Beyond it, a seam of dull gems yields 35 gold.',
      },
    ],
  },

  {
    id: 'encounter_flurrin',
    title: 'The First Snow',
    speciesId: 'flurrin',
    minFloor: 2,
    maxFloor: 6,
    description:
      'Snow begins to fall in slow, fat flakes. Your Flurrin bounds into the open with its ears straight up, kicking up little clouds of powder while the rest of the Spire turns white and quiet.',
    options: [
      {
        id: 'snow_dance',
        label: 'Dance through the first snow with Flurrin',
        hint: 'Upgrade 1 Flurrin signature card. If all are upgraded, gain 25 gold.',
        effects: { upgradeCards: { speciesId: 'flurrin', count: 1, fallbackGold: 25 } },
        resultText:
          'You spin and skip through the falling flakes until Flurrin is dizzy with joy. One of Flurrin’s signature cards awakens into its upgraded form. If all of its cards were already upgraded, it shakes 25 gold from its fur instead.',
      },
      {
        id: 'snow_angel',
        label: 'Nap in the soft drift',
        hint: 'Heal 15% max HP for the whole party. Gain 10 gold.',
        effects: { healPartyPercent: 15, gold: 10 },
        resultText:
          'The snow is cold at first, then strangely warm. Every party member recovers 15% of max HP, and a dropped pouch in the drift adds 10 gold.',
      },
      {
        id: 'crisp_air',
        label: 'Brace the party in the crisp air',
        hint: 'Every party member gains +5 max HP.',
        effects: { maxHpGain: 5 },
        resultText:
          'The first cold breath of winter fills every lung. Each party member gains +5 max HP.',
      },
    ],
  },

  {
    id: 'encounter_cragshell',
    title: 'The Canyon Ledge',
    speciesId: 'cragshell',
    minFloor: 6,
    maxFloor: 11,
    description:
      'The path narrows to a ledge above a deep canyon. Your Cragshell plants itself at the edge and leans out, watching the river far below catch the light. A dry wind carries the smell of warm stone.',
    options: [
      {
        id: 'polish_shell',
        label: 'Buff Cragshell’s shell in the canyon wind',
        hint: 'Upgrade 1 Cragshell signature card. If all are upgraded, gain 25 gold.',
        effects: { upgradeCards: { speciesId: 'cragshell', count: 1, fallbackGold: 25 } },
        resultText:
          'You rub canyon dust along Cragshell’s shell until every tier shines. One of Cragshell’s signature cards awakens into its upgraded form. If all of its cards were already upgraded, it nudges 25 gold out from under a loose stone instead.',
      },
      {
        id: 'ledge_rest',
        label: 'Rest on the canyon ledge',
        hint: 'Heal 20% max HP for the whole party. Gain 10 gold.',
        effects: { healPartyPercent: 20, gold: 10 },
        resultText:
          'The warm stone takes the ache out of tired legs. Every party member recovers 20% of max HP, and 10 gold glints between the rocks.',
      },
      {
        id: 'crystal_dig',
        label: 'Dig for canyon crystals',
        hint: 'Active wildkin loses 10% max HP. Gain 45 gold.',
        effects: { hurtActivePercent: 10, gold: 45 },
        resultText:
          'The crystal seam is wedged tight, and prying it loose costs your active wildkin 10% of its max HP. The clean pieces sell well below: you gain 45 gold.',
      },
    ],
  },

  {
    id: 'encounter_frostlynx',
    title: 'The Frozen Ridge',
    speciesId: 'frostlynx',
    minFloor: 6,
    maxFloor: 11,
    description:
      'Wind moans along a ridge of blue ice. Your Frostlynx pads to the crest without a sound, tufted ears turning, and frost blooms on every stone where its paws have been.',
    options: [
      {
        id: 'ridge_stalk',
        label: 'Stalk the frozen ridge with Frostlynx',
        hint: 'Upgrade 1 Frostlynx signature card. If all are upgraded, gain 25 gold.',
        effects: { upgradeCards: { speciesId: 'frostlynx', count: 1, fallbackGold: 25 } },
        resultText:
          'You follow Frostlynx across the ridge, quiet as falling snow. One of Frostlynx’s signature cards awakens into its upgraded form. If all of its cards were already upgraded, you find 25 gold frozen into the ice instead.',
      },
      {
        id: 'ridge_shelter',
        label: 'Shelter in the lee of the ridge',
        hint: 'Heal 25% max HP for the whole party.',
        effects: { healPartyPercent: 25 },
        resultText:
          'Out of the wind, the ice gives off a pale, gentle light. Every party member rests in the shelter and recovers 25% of max HP.',
      },
      {
        id: 'ice_blooms',
        label: 'Break the glowing ice blooms',
        hint: 'Every party member gains +6 max HP.',
        effects: { maxHpGain: 6 },
        resultText:
          'Each crystal breaks with a clean note and a wash of cold air. The steady breath of the glacier settles into the party: every party member gains +6 max HP.',
      },
    ],
  },
];

/** All standard, species and multi-step story events available in the Spire. */
export const EVENTS: MysteryEventDef[] = [...BASE_EVENTS, ...STORY_EVENTS];
