import type { PactBurdenType, RunState, SpirePactDef } from './types';

/**
 * Optional Spire Pacts: mid-run bargains offered after some battles.
 * Each pact adds one lasting burden for the rest of the climb and pays its
 * reward immediately when accepted. Burdens stack when several pacts are active.
 */
export const PACTS: SpirePactDef[] = [
  {
    id: 'iron_toll',
    name: 'Iron Toll',
    description: 'The Spire’s old bell rings once, and every guard stand a little taller. Take its toll in iron and leave with a rare treasure.',
    burdenLabel: 'All enemies start every battle with +1 Strength.',
    rewardLabel: 'Gain a rare held item (uncommon or rare).',
    rewardText: 'The bell falls silent and a rare held item from the Spire’s stock is yours immediately.',
    burdens: [{ type: 'enemyStartStrength', amount: 1 }],
    reward: { type: 'grantRelic', rarities: ['rare', 'uncommon'] },
  },
  {
    id: 'heavy_air',
    name: 'Heavy Air',
    description: 'The hidden springs run thin and the quiet hollows feel cold. Trade some comfort at rest for a burst of sharpening now.',
    burdenLabel: 'Rest sites heal 10% less max HP.',
    rewardLabel: 'Upgrade 2 random cards now.',
    rewardText: 'Two random cards in your deck sharpen into their upgraded forms immediately.',
    burdens: [{ type: 'restHealPenaltyPercent', amount: 10 }],
    reward: { type: 'upgradeRandomCards', count: 2 },
  },
  {
    id: 'brass_skies',
    name: 'Brass Skies',
    description: 'A brass-colored haze settles over the upper roots, thickening every shadow. The Spire pays well for the weight you carry.',
    burdenLabel: 'All enemies have 15% more max HP.',
    rewardLabel: 'Gain 60 gold.',
    rewardText: 'Sixty gold coins press into your palm immediately.',
    burdens: [{ type: 'enemyHpPercent', amount: 15 }],
    reward: { type: 'gold', amount: 60 },
  },
  {
    id: 'closed_lantern',
    name: 'Closed Lantern',
    description: 'Shutter your lantern and travel by memory. The dark hides the Spire’s coin, but the road hardens everyone who walks it.',
    burdenLabel: 'Battle gold rewards are 25% lower.',
    rewardLabel: 'Every party member gains +12 max HP.',
    rewardText: 'Every party member gains +12 max HP and heals 12 HP immediately.',
    burdens: [{ type: 'battleGoldPercent', amount: -25 }],
    reward: { type: 'maxHpGain', amount: 12 },
  },
  {
    id: 'long_shadow',
    name: 'Long Shadow',
    description: 'Your shadow stretches ahead of you and the peddlers notice. Goods grow dearer, yet the Spire offers a rare secret for the trouble.',
    burdenLabel: 'Shop prices are 20% higher.',
    rewardLabel: 'Gain a random rare card.',
    rewardText: 'A random rare card joins your deck immediately.',
    burdens: [{ type: 'shopPricePercent', amount: 20 }],
    reward: { type: 'addRandomCard', rarity: 'rare' },
  },
  {
    id: 'empty_coffer',
    name: 'Empty Coffer',
    description: 'Begin every fight with a thin breath and an empty purse. The Spire’s weight is paid forward: gold now, a slower start later.',
    burdenLabel: 'Start every battle with 1 less Energy on turn 1.',
    rewardLabel: 'Gain 80 gold.',
    rewardText: 'Eighty gold coins spill from the coffer into your pack immediately.',
    burdens: [{ type: 'firstTurnEnergyPenalty', amount: 1 }],
    reward: { type: 'gold', amount: 80 },
  },
];

export const PACT_IDS: string[] = PACTS.map((pact) => pact.id);

const PACT_BY_ID: Record<string, SpirePactDef> = Object.fromEntries(PACTS.map((pact) => [pact.id, pact]));
const PACT_BURDEN_TYPES: readonly PactBurdenType[] = [
  'enemyStartStrength',
  'restHealPenaltyPercent',
  'enemyHpPercent',
  'battleGoldPercent',
  'shopPricePercent',
  'firstTurnEnergyPenalty',
];

export function getPactDef(id: string | null | undefined): SpirePactDef | null {
  if (!id) return null;
  return PACT_BY_ID[id] ?? null;
}

export function isPactId(value: unknown): value is string {
  return typeof value === 'string' && Boolean(PACT_BY_ID[value]);
}

/** Names of the active, known pacts in the order they appear on the run. */
export function describeActivePacts(run: Pick<RunState, 'pacts'>): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const id of activePactIds(run)) {
    if (seen.has(id)) continue;
    seen.add(id);
    const def = getPactDef(id);
    if (def) names.push(def.name);
  }
  return names;
}

/** Sum the amounts of one burden type across all active, known pacts. */
export function pactBurdenTotal(run: Pick<RunState, 'pacts'>, type: PactBurdenType): number {
  if (!PACT_BURDEN_TYPES.includes(type)) return 0;
  let total = 0;
  for (const id of activePactIds(run)) {
    const def = getPactDef(id);
    if (!def) continue;
    for (const burden of def.burdens) {
      if (burden.type === type && Number.isFinite(burden.amount)) total += burden.amount;
    }
  }
  return total;
}

export function pactEnemyStartStrength(run: Pick<RunState, 'pacts'>): number {
  return pactBurdenTotal(run, 'enemyStartStrength');
}

/** Enemy max HP multiplier, e.g. 1.15 with +15% enemy HP. */
export function pactEnemyHpMultiplier(run: Pick<RunState, 'pacts'>): number {
  return Math.max(0, 1 + pactBurdenTotal(run, 'enemyHpPercent') / 100);
}

/** Fraction subtracted from rest healing, e.g. 0.1 for 10% less healing. */
export function pactRestHealPenalty(run: Pick<RunState, 'pacts'>): number {
  return Math.max(0, pactBurdenTotal(run, 'restHealPenaltyPercent') / 100);
}

/** Battle gold multiplier, e.g. 0.75 when a pact lowers battle gold by 25%. */
export function pactBattleGoldMultiplier(run: Pick<RunState, 'pacts'>): number {
  return Math.max(0, 1 + pactBurdenTotal(run, 'battleGoldPercent') / 100);
}

/** Shop price multiplier, e.g. 1.2 when a pact raises shop prices by 20%. */
export function pactShopPriceMultiplier(run: Pick<RunState, 'pacts'>): number {
  return Math.max(0, 1 + pactBurdenTotal(run, 'shopPricePercent') / 100);
}

/** Energy removed from the first turn of each battle. */
export function pactFirstTurnEnergyPenalty(run: Pick<RunState, 'pacts'>): number {
  return Math.max(0, pactBurdenTotal(run, 'firstTurnEnergyPenalty'));
}

/** Valid, unique active pact ids in order. Unknown or duplicate ids are skipped. */
function activePactIds(run: Pick<RunState, 'pacts'>): string[] {
  const raw = run.pacts;
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of raw) {
    if (typeof id !== 'string' || seen.has(id) || !PACT_BY_ID[id]) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}
