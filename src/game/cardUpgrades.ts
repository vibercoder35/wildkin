import type { CardDef, CardEffects, UpgradePathId } from './types';

/**
 * Branching card upgrades.
 *
 * Path 'a' is always the classic upgrade already stored on CardDef
 * (`upgradedCost`, `upgradedEffects`, `upgradedText`). Path 'b' is an
 * alternative build for the same card: it keeps the card's role, element and
 * type, and trades the classic numbers for a different strength (lower cost,
 * extra Block or statuses, more hits, more draw, and so on).
 *
 * Text and effect payloads must stay in lockstep: the engine resolves
 * `effects` while players read `text`.
 */
export interface UpgradeVariant {
  path: UpgradePathId;
  /** Short name for this upgrade path, e.g. "Classic" or "Fleet". */
  label: string;
  /** One-line summary of what changes, shown beside the path name. */
  summary: string;
  cost: number;
  effects: CardEffects;
  text: string;
  name: string;
}

interface PathBEntry {
  label: string;
  summary: string;
  cost: number;
  effects: CardEffects;
  text: string;
}

/**
 * Hand-checked alternative upgrades keyed by base card id.
 * Cost is the upgraded cost on path 'b'.
 */
const PATH_B: Record<string, PathBEntry> = {
  /* ----------------------------- Neutral ----------------------------- */

  capture_orb: {
    label: 'Swift Orb',
    summary: 'Draws 1 card',
    cost: 0,
    effects: { capture: true, draw: 1 },
    text: 'Catch a wild enemy that has 30% HP or less. Draw 1 card. Ends the battle.',
  },
  tag_out: {
    label: 'Tag Along',
    summary: 'Draws 1 card',
    cost: 0,
    effects: { switchNext: true, block: 5, draw: 1 },
    text: 'Switch to the next living wildkin. It gains 5 Block. Draw 1 card.',
  },

  /* ----------------------------- Emberkit ---------------------------- */

  ember_pounce: {
    label: 'Fleet Pounce',
    summary: 'Costs 0 Energy, 6 damage',
    cost: 0,
    effects: { damage: 6 },
    text: 'Deal 6 damage.',
  },
  cinder_guard: {
    label: 'Quick Guard',
    summary: 'Costs 0 Energy, 4 Block',
    cost: 0,
    effects: { block: 4 },
    text: 'Gain 4 Block.',
  },
  blaze_rush: {
    label: 'Ember Trail',
    summary: 'Applies 2 Burn',
    cost: 1,
    effects: { damage: 7, bonusVsStatus: { status: 'burn', amount: 4 }, applyEnemy: { burn: 2 } },
    text: 'Deal 7 damage. Deals 4 extra damage if the enemy has Burn. Apply 2 Burn.',
  },
  flicker_step: {
    label: 'Flicker Feint',
    summary: 'Costs 0 Energy, 4 Block',
    cost: 0,
    effects: { switchNext: true, block: 4, applyEnemy: { burn: 1 } },
    text: 'Switch to the next living wildkin. It gains 4 Block. Apply 1 Burn.',
  },

  /* ----------------------------- Tidepaw ----------------------------- */

  ripple_jab: {
    label: 'Weakening Jab',
    summary: 'Applies 1 Weak',
    cost: 1,
    effects: { damage: 8, applyEnemy: { weak: 1 } },
    text: 'Deal 8 damage. Apply 1 Weak.',
  },
  shell_guard: {
    label: 'Soothing Shell',
    summary: 'Heals 5 HP',
    cost: 1,
    effects: { block: 5, heal: 5 },
    text: 'Gain 5 Block. Heal 5 HP.',
  },
  undertow: {
    label: 'Drowning Pull',
    summary: 'Also applies Vulnerable',
    cost: 1,
    effects: { damage: 7, applyEnemy: { weak: 2, vulnerable: 1 } },
    text: 'Deal 7 damage. Apply 2 Weak. Apply 1 Vulnerable.',
  },
  refresh_tide: {
    label: 'Rising Tide',
    summary: 'Draws 2 cards',
    cost: 1,
    effects: { block: 4, heal: 4, draw: 2 },
    text: 'Gain 4 Block. Heal 4 HP. Draw 2 cards.',
  },

  /* ----------------------------- Mossling ---------------------------- */

  vine_tap: {
    label: 'Rooted Tap',
    summary: 'Also gains 4 Block',
    cost: 1,
    effects: { damage: 7, block: 4 },
    text: 'Deal 7 damage. Gain 4 Block.',
  },
  barkskin: {
    label: 'Living Bark',
    summary: 'Heals 2 HP',
    cost: 1,
    effects: { block: 6, heal: 2 },
    text: 'Gain 6 Block. Heal 2 HP.',
  },
  spore_burst: {
    label: 'Choking Spores',
    summary: 'Applies 2 Weak and 2 Vulnerable',
    cost: 1,
    effects: { damage: 3, applyEnemy: { weak: 2, vulnerable: 2 } },
    text: 'Deal 3 damage. Apply 2 Weak. Apply 2 Vulnerable.',
  },
  deep_roots: {
    label: 'Anchored Roots',
    summary: 'Gains 2 Strength',
    cost: 1,
    effects: { block: 4, applySelf: { strength: 2 } },
    text: 'Gain 4 Block. Gain 2 Strength.',
  },

  /* ------------------------------ Voltfin ---------------------------- */

  static_nip: {
    label: 'Triple Nip',
    summary: 'Deals 3 damage 3 times',
    cost: 1,
    effects: { damage: 3, hits: 3 },
    text: 'Deal 3 damage 3 times.',
  },
  fin_guard: {
    label: 'Quick Fins',
    summary: 'Draws 2 cards',
    cost: 1,
    effects: { block: 4, draw: 2 },
    text: 'Gain 4 Block. Draw 2 cards.',
  },
  chain_zap: {
    label: 'Static Mark',
    summary: 'Applies 2 Vulnerable',
    cost: 1,
    effects: {
      damage: 6,
      bonusVsStatus: { status: 'vulnerable', amount: 3 },
      applyEnemy: { vulnerable: 2 },
    },
    text: 'Deal 6 damage. Deals 3 extra damage if the enemy has Vulnerable. Apply 2 Vulnerable.',
  },
  relay_dash: {
    label: 'Relay Loop',
    summary: 'Draws 1 card',
    cost: 1,
    effects: { switchNext: true, energy: 1, block: 4, draw: 1 },
    text: 'Switch to the next living wildkin. It gains 4 Block. Gain 1 Energy. Draw 1 card.',
  },

  /* ----------------------------- Cindercub --------------------------- */

  cinder_claw: {
    label: 'Slow Burn',
    summary: 'Applies 3 Burn',
    cost: 1,
    effects: { damage: 7, applyEnemy: { burn: 3 } },
    text: 'Deal 7 damage. Apply 3 Burn.',
  },
  warm_coat: {
    label: 'Cozy Coat',
    summary: 'Heals 4 HP',
    cost: 1,
    effects: { block: 7, heal: 4 },
    text: 'Gain 7 Block. Heal 4 HP.',
  },
  smoke_swipe: {
    label: 'Smothering Swipe',
    summary: 'Applies 1 Vulnerable',
    cost: 1,
    effects: { damage: 6, applyEnemy: { weak: 1, vulnerable: 1 } },
    text: 'Deal 6 damage. Apply 1 Weak. Apply 1 Vulnerable.',
  },
  bear_hug: {
    label: 'Tight Hug',
    summary: 'Costs 1 Energy, 10 Block',
    cost: 1,
    effects: { block: 10, applySelf: { strength: 1 } },
    text: 'Gain 10 Block. Gain 1 Strength.',
  },

  /* ----------------------------- Bubblefin --------------------------- */

  bubble_bop: {
    label: 'Soapy Pop',
    summary: 'Applies 2 Weak',
    cost: 1,
    effects: { damage: 5, applyEnemy: { weak: 2 } },
    text: 'Deal 5 damage. Apply 2 Weak.',
  },
  briny_bulwark: {
    label: 'Tidewall',
    summary: 'Draws 1 card',
    cost: 1,
    effects: { block: 6, draw: 1 },
    text: 'Gain 6 Block. Draw 1 card.',
  },
  pop_spikes: {
    label: 'More Spikes',
    summary: 'Hits 4 times, +3 vs Vulnerable',
    cost: 1,
    effects: { damage: 2, hits: 4, bonusVsStatus: { status: 'vulnerable', amount: 3 } },
    text: 'Deal 2 damage 4 times. Deals 3 extra damage per hit if the enemy has Vulnerable.',
  },
  deep_breath: {
    label: 'Deep Draw',
    summary: 'Draws 2 cards',
    cost: 1,
    effects: { heal: 5, draw: 2 },
    text: 'Heal 5 HP. Draw 2 cards.',
  },

  /* ---------------------------- Thistleback -------------------------- */

  thorn_flick: {
    label: 'Barbed Flick',
    summary: 'Applies 2 Weak',
    cost: 1,
    effects: { damage: 6, bonusVsStatus: { status: 'weak', amount: 3 }, applyEnemy: { weak: 2 } },
    text: 'Deal 6 damage. Deals 3 extra damage if the enemy has Weak. Apply 2 Weak.',
  },
  curl_up: {
    label: 'Cozy Curl',
    summary: 'Heals 3 HP',
    cost: 1,
    effects: { block: 6, applySelf: { strength: 1 }, heal: 3 },
    text: 'Gain 6 Block. Gain 1 Strength. Heal 3 HP.',
  },
  nettle_throw: {
    label: 'Nettle Spread',
    summary: 'Applies 1 Weak and 2 Vulnerable',
    cost: 1,
    effects: {
      damage: 5,
      bonusVsStatus: { status: 'weak', amount: 3 },
      applyEnemy: { weak: 1, vulnerable: 2 },
    },
    text: 'Deal 5 damage. Deals 3 extra damage if the enemy has Weak. Apply 1 Weak. Apply 2 Vulnerable.',
  },
  photosynth: {
    label: 'Sunburst',
    summary: 'Costs 0 Energy, 5 Block',
    cost: 0,
    effects: { block: 5, draw: 1 },
    text: 'Gain 5 Block. Draw 1 card. Exhaust.',
  },

  /* ------------------------------ Sparkit ---------------------------- */

  quick_spark: {
    label: 'Spark Notes',
    summary: 'Draws 2 cards',
    cost: 1,
    effects: { damage: 3, hits: 2, draw: 2 },
    text: 'Deal 3 damage 2 times. Draw 2 cards.',
  },
  twitch_guard: {
    label: 'Double Flinch',
    summary: 'Applies 2 Weak',
    cost: 1,
    effects: { block: 5, applyEnemy: { weak: 2 } },
    text: 'Gain 5 Block. Apply 2 Weak.',
  },
  static_hop: {
    label: 'Hop Chain',
    summary: 'Deals 2 damage 4 times',
    cost: 0,
    effects: { damage: 2, hits: 4 },
    text: 'Deal 2 damage 4 times.',
  },
  overcharge: {
    label: 'Controlled Surge',
    summary: 'Draws 1 card, loses 2 HP',
    cost: 0,
    effects: { energy: 2, applySelf: { strength: 1 }, loseHp: 2, draw: 1 },
    text: 'Gain 2 Energy. Gain 1 Strength. Lose 2 HP. Draw 1 card. Exhaust.',
  },

  /* ------------------------------ Pyrelash --------------------------- */

  flame_whip: {
    label: 'Ember Whip',
    summary: 'Applies 5 Burn',
    cost: 1,
    effects: { damage: 5, applyEnemy: { burn: 5 } },
    text: 'Deal 5 damage. Apply 5 Burn.',
  },
  magma_scales: {
    label: 'Heated Scales',
    summary: 'Applies 4 Burn',
    cost: 1,
    effects: { block: 4, applyEnemy: { burn: 4 } },
    text: 'Gain 4 Block. Apply 4 Burn.',
  },
  sear: {
    label: 'Quick Sear',
    summary: 'Costs 1 Energy, 10 damage',
    cost: 1,
    effects: { damage: 10, bonusVsStatus: { status: 'burn', amount: 4 } },
    text: 'Deal 10 damage. Deals 4 extra damage if the enemy has Burn.',
  },
  twin_tail: {
    label: 'Whirling Tails',
    summary: 'Deals 6 damage 3 times',
    cost: 2,
    effects: { damage: 6, hits: 3, applyEnemy: { burn: 2 } },
    text: 'Deal 6 damage 3 times. Apply 2 Burn.',
  },

  /* ------------------------------ Coralisk --------------------------- */

  coral_jab: {
    label: 'Coral Mark',
    summary: 'Applies 1 Vulnerable',
    cost: 1,
    effects: {
      damage: 8,
      bonusVsStatus: { status: 'vulnerable', amount: 3 },
      applyEnemy: { vulnerable: 1 },
    },
    text: 'Deal 8 damage. Deals 3 extra damage if the enemy has Vulnerable. Apply 1 Vulnerable.',
  },
  tide_ward: {
    label: 'Soothing Ward',
    summary: 'Heals 3 HP',
    cost: 1,
    effects: { block: 6, heal: 3 },
    text: 'Gain 6 Block. Heal 3 HP.',
  },
  riptide: {
    label: 'Undertow',
    summary: 'Applies 2 Vulnerable',
    cost: 2,
    effects: { damage: 6, hits: 2, applyEnemy: { vulnerable: 2 } },
    text: 'Deal 6 damage 2 times. Apply 2 Vulnerable.',
  },
  siren_call: {
    label: 'Siren Chorus',
    summary: '3 Weak, 3 Vulnerable, draw 2',
    cost: 1,
    effects: { applyEnemy: { weak: 3, vulnerable: 3 }, draw: 2 },
    text: 'Apply 3 Weak. Apply 3 Vulnerable. Draw 2 cards.',
  },

  /* ------------------------------ Bloomoth --------------------------- */

  petal_dust: {
    label: 'Thick Dust',
    summary: '2 Weak and 2 Vulnerable, 4 Block',
    cost: 1,
    effects: { block: 4, applyEnemy: { weak: 2, vulnerable: 2 } },
    text: 'Gain 4 Block. Apply 2 Weak. Apply 2 Vulnerable.',
  },
  cocoon: {
    label: 'Deep Cocoon',
    summary: 'Gains 2 Strength',
    cost: 1,
    effects: { block: 6, applySelf: { strength: 2 } },
    text: 'Gain 6 Block. Gain 2 Strength.',
  },
  moon_pollen: {
    label: 'Heavy Pollen',
    summary: '4 Burn and 2 Weak',
    cost: 1,
    effects: { damage: 5, applyEnemy: { burn: 4, weak: 2 } },
    text: 'Deal 5 damage. Apply 4 Burn. Apply 2 Weak.',
  },
  silver_wing: {
    label: 'Silver Gale',
    summary: 'Draws 3 cards',
    cost: 1,
    effects: { switchNext: true, block: 6, draw: 3 },
    text: 'Switch to the next living wildkin. It gains 6 Block. Draw 3 cards.',
  },

  /* ------------------------------ Zaprook ---------------------------- */

  beak_strike: {
    label: 'Skewering Peck',
    summary: 'Applies 2 Weak',
    cost: 1,
    effects: { damage: 7, bonusVsStatus: { status: 'weak', amount: 4 }, applyEnemy: { weak: 2 } },
    text: 'Deal 7 damage. Deals 4 extra damage if the enemy has Weak. Apply 2 Weak.',
  },
  storm_mantle: {
    label: 'Light Mantle',
    summary: 'Costs 1 Energy, +1 Strength',
    cost: 1,
    effects: { block: 8, applySelf: { strength: 1 } },
    text: 'Gain 8 Block. Gain 1 Strength.',
  },
  thunder_dive: {
    label: 'Diving Strike',
    summary: 'Costs 1 Energy, 2 Weak',
    cost: 1,
    effects: { damage: 13, applyEnemy: { weak: 2 } },
    text: 'Deal 13 damage. Apply 2 Weak.',
  },
  static_field: {
    label: 'Charged Field',
    summary: '2 Vulnerable and 2 Weak',
    cost: 1,
    effects: { applyEnemy: { vulnerable: 2, weak: 2 }, draw: 1 },
    text: 'Apply 2 Vulnerable. Apply 2 Weak. Draw 1 card.',
  },

  /* ------------------------------ Pebblit ---------------------------- */

  pebble_toss: {
    label: 'Double Toss',
    summary: '4 damage 2 times, 1 Weak',
    cost: 1,
    effects: { damage: 4, hits: 2, applyEnemy: { weak: 1 } },
    text: 'Deal 4 damage 2 times. Apply 1 Weak.',
  },
  burrow_guard: {
    label: 'Burrow Rest',
    summary: 'Costs 0 Energy, 4 Block',
    cost: 0,
    effects: { block: 4 },
    text: 'Gain 4 Block.',
  },
  fault_stomp: {
    label: 'Fault Break',
    summary: 'Costs 0 Energy, 2 Weak',
    cost: 0,
    effects: { damage: 3, hits: 2, applyEnemy: { weak: 2 } },
    text: 'Deal 3 damage 2 times. Apply 2 Weak.',
  },
  bedrock_stance: {
    label: 'Rooted Stance',
    summary: 'Costs 1 Energy, 6 Block',
    cost: 1,
    effects: { block: 6, applySelf: { strength: 1 }, draw: 1 },
    text: 'Gain 6 Block. Gain 1 Strength. Draw 1 card.',
  },

  /* ------------------------------ Flurrin ---------------------------- */

  snow_puff: {
    label: 'Snow Spray',
    summary: '2 damage 3 times, +2 vs Weak',
    cost: 1,
    effects: { damage: 2, hits: 3, bonusVsStatus: { status: 'weak', amount: 2 } },
    text: 'Deal 2 damage 3 times. Deals 2 extra damage per hit if the enemy has Weak.',
  },
  icicle_drop: {
    label: 'Falling Icicles',
    summary: '5 damage, 2 Vulnerable',
    cost: 1,
    effects: { damage: 5, applyEnemy: { vulnerable: 2 } },
    text: 'Deal 5 damage. Apply 2 Vulnerable.',
  },
  snow_drift: {
    label: 'Drifting Snow',
    summary: '4 Block, 2 Weak',
    cost: 1,
    effects: { switchNext: true, block: 4, applyEnemy: { weak: 2 } },
    text: 'Switch to the next living wildkin. It gains 4 Block. Apply 2 Weak.',
  },
  first_frost: {
    label: 'Early Frost',
    summary: 'Costs 1 Energy, 4 Block',
    cost: 1,
    effects: { block: 4, applyEnemy: { weak: 1, vulnerable: 1 } },
    text: 'Gain 4 Block. Apply 1 Weak. Apply 1 Vulnerable.',
  },

  /* ------------------------------ Cragshell -------------------------- */

  rock_slam: {
    label: 'Heavy Slam',
    summary: '7 damage, 1 Weak',
    cost: 1,
    effects: { damage: 7, block: 3, applyEnemy: { weak: 1 } },
    text: 'Deal 7 damage. Gain 3 Block. Apply 1 Weak.',
  },
  canyon_shell: {
    label: 'Sunbaked Shell',
    summary: 'Heals 3 HP',
    cost: 1,
    effects: { block: 6, heal: 3 },
    text: 'Gain 6 Block. Heal 3 HP.',
  },
  fault_line: {
    label: 'Tremor Line',
    summary: 'Costs 1 Energy, 4 Block',
    cost: 1,
    effects: { damage: 4, hits: 2, block: 4 },
    text: 'Deal 4 damage 2 times. Gain 4 Block.',
  },
  earthshaker: {
    label: 'Quake Step',
    summary: 'Costs 1 Energy, 6 damage 2 times',
    cost: 1,
    effects: { damage: 6, hits: 2, applyEnemy: { weak: 1 } },
    text: 'Deal 6 damage 2 times. Apply 1 Weak.',
  },

  /* ------------------------------ Frostlynx -------------------------- */

  ice_fang: {
    label: 'Chilling Fang',
    summary: '7 damage, applies 2 Weak',
    cost: 1,
    effects: { damage: 7, bonusVsStatus: { status: 'weak', amount: 3 }, applyEnemy: { weak: 2 } },
    text: 'Deal 7 damage. Deals 3 extra damage if the enemy has Weak. Apply 2 Weak.',
  },
  frost_pelt: {
    label: 'Winter Pelt',
    summary: 'Heals 3 HP, applies Vulnerable',
    cost: 1,
    effects: { block: 5, heal: 3, applyEnemy: { vulnerable: 1 } },
    text: 'Gain 5 Block. Heal 3 HP. Apply 1 Vulnerable.',
  },
  rime_bite: {
    label: 'Frozen Bite',
    summary: 'Costs 1 Energy, 4 damage 2 times',
    cost: 1,
    effects: { damage: 4, hits: 2, applyEnemy: { vulnerable: 1 } },
    text: 'Deal 4 damage 2 times. Apply 1 Vulnerable.',
  },
  avalanche: {
    label: 'Snowslide',
    summary: 'Costs 1 Energy, 8 damage 2 times',
    cost: 1,
    effects: { damage: 8, hits: 2, applyEnemy: { weak: 1 } },
    text: 'Deal 8 damage 2 times. Apply 1 Weak.',
  },

  /* ------------------------ Neutral reward cards --------------------- */

  tandem_strike: {
    label: 'Tag Team',
    summary: 'Draws 1 card on a switch',
    cost: 1,
    effects: { damage: 6, switchBonus: { damage: 4, draw: 1 } },
    text: 'Deal 6 damage. If you switched wildkin this turn, deal 4 more and draw 1 card.',
  },
  trail_ward: {
    label: 'Guarded Step',
    summary: 'Costs 0 Energy, 3 Block and 3 more on a switch',
    cost: 0,
    effects: { block: 3, switchBonus: { block: 3 } },
    text: 'Gain 3 Block. If you switched wildkin this turn, gain 3 more Block.',
  },
  ember_tap: {
    label: 'Cinder Sip',
    summary: 'Grants 8 Block instead of Energy and cards',
    cost: 0,
    effects: { triggerVsStatus: { status: 'burn', block: 8 } },
    text: 'If the enemy has Burn, gain 8 Block. Exhaust.',
  },
  cinder_burst: {
    label: 'Slow Burn',
    summary: 'Applies 2 Burn after detonating',
    cost: 1,
    effects: { damage: 4, detonateStatus: { status: 'burn', damagePerStack: 2 }, applyEnemy: { burn: 2 } },
    text: 'Deal 4 damage. Then deal 2 damage per Burn on the enemy, remove all Burn, and apply 2 Burn.',
  },
  weak_point: {
    label: 'Exploit',
    summary: 'Draws 2 cards instead of gaining Energy',
    cost: 1,
    effects: { damage: 5, triggerVsStatus: { status: 'weak', draw: 2 } },
    text: 'Deal 5 damage. If the enemy is Weak, draw 2 cards.',
  },
  expose_weakness: {
    label: 'Open Guard',
    summary: 'Costs 0 Energy, 1 Weak',
    cost: 0,
    effects: { applyEnemy: { weak: 1 }, triggerVsStatus: { status: 'vulnerable', energy: 1 } },
    text: 'Apply 1 Weak. If the enemy is Vulnerable, gain 1 Energy.',
  },
  stoke: {
    label: 'Banked Coals',
    summary: 'Costs 0 Energy, no draw',
    cost: 0,
    effects: { doubleStatus: 'burn' },
    text: "Double the enemy's Burn.",
  },
  primal_roar: {
    label: 'Echoing Roar',
    summary: 'Gain 1 Strength and 2 Energy on a switch',
    cost: 2,
    effects: { applySelf: { strength: 1 }, switchBonus: { energy: 2 } },
    text: 'Gain 1 Strength. If you switched wildkin this turn, gain 2 Energy.',
  },
  scatter_spores: {
    label: 'Choking Spores',
    summary: '4 damage to all enemies and 1 Weak',
    cost: 1,
    effects: { damage: 4, allEnemies: true, applyEnemy: { weak: 1 } },
    text: 'Deal 4 damage to all enemies. Apply 1 Weak to each enemy.',
  },
};

/** Safe fallback for cards added after this table. Real cards all use PATH_B. */
function fallbackEntry(def: CardDef): PathBEntry {
  if (def.effects.capture) {
    const draw = (def.effects.draw ?? 0) + 1;
    return {
      label: 'Adapted',
      summary: 'Draws 1 extra card',
      cost: def.upgradedCost ?? def.cost,
      effects: { ...def.effects, capture: true, draw },
      text: `${def.text} Draw ${draw} card${draw === 1 ? '' : 's'}.`,
    };
  }
  if (def.upgradedCost !== undefined && !def.upgradedEffects) {
    const draw = (def.effects.draw ?? 0) + 1;
    return {
      label: 'Adapted',
      summary: 'Draws 1 extra card',
      cost: def.upgradedCost,
      effects: { ...def.effects, draw },
      text: `${def.text} Draw ${draw} card${draw === 1 ? '' : 's'}.`,
    };
  }
  const effects: CardEffects = { ...def.effects };
  if (effects.block !== undefined) effects.block += 2;
  else if (effects.heal !== undefined) effects.heal += 2;
  else if (effects.damage !== undefined) effects.damage += 2;
  else if (effects.draw !== undefined) effects.draw += 1;
  else effects.draw = 1;
  return {
    label: 'Adapted',
    summary: 'Stronger effects',
    cost: def.cost,
    effects,
    text: def.text,
  };
}

function classicSummary(def: CardDef): string {
  const classicCost = def.upgradedCost ?? def.cost;
  const changesCost = classicCost !== def.cost;
  const changesEffects = def.upgradedEffects !== undefined;
  if (changesCost && !changesEffects) return `Costs ${classicCost} Energy`;
  if (changesCost) return `Costs ${classicCost} Energy, stronger effects`;
  return 'Stronger effects';
}

/**
 * The two upgrade paths for a card, in display order.
 * Path 'a' always matches the existing classic upgraded values.
 */
export function getUpgradeVariants(def: CardDef): [UpgradeVariant, UpgradeVariant] {
  const classic: UpgradeVariant = {
    path: 'a',
    label: 'Classic',
    summary: classicSummary(def),
    cost: def.upgradedCost ?? def.cost,
    effects: def.upgradedEffects ?? def.effects,
    text: def.upgradedText ?? def.text,
    name: `${def.name}+`,
  };
  const alt = PATH_B[def.id] ?? fallbackEntry(def);
  const alternative: UpgradeVariant = {
    path: 'b',
    label: alt.label,
    summary: alt.summary,
    cost: alt.cost,
    effects: alt.effects,
    text: alt.text,
    name: `${def.name}+`,
  };
  return [classic, alternative];
}

/** The alternative ('b') upgrade path for a card. */
export function getAlternativeUpgrade(def: CardDef): UpgradeVariant {
  return getUpgradeVariants(def)[1];
}
