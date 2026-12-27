import type { MysteryEventDef } from '../game/types';

/**
 * Mystery Events found on `event` nodes of the Verdant Spire map.
 * Effects are resolved by the run engine. Numbers in hints and resultText
 * must match the `effects` payload exactly.
 */
export const EVENTS: MysteryEventDef[] = [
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
    ],
  },
];
