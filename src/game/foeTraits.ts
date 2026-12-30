import type { Element } from './types';

/**
 * One signature battle habit for each trainer elite and Grove Warden.
 * These nine species cannot be caught or bonded, so their habit is what makes
 * each fight distinct. The battle engine reads this map, and the Field Guide
 * shows the habit in the battle notes for a species the player has faced.
 */
export type FoeTraitEffect =
  /** When the player plays a card of `element`, the enemy gains Strength. */
  | { type: 'strengthOnElement'; element: Element; amount: number }
  /** When the player plays a card of `element`, the enemy heals HP. */
  | { type: 'healOnElement'; element: Element; amount: number }
  /** When the player gains Block from a card, the enemy gains Block. */
  | { type: 'blockOnBlockGain'; amount: number }
  /** When the player plays an Attack, the active wildkin takes damage that ignores Block. */
  | { type: 'thornsOnAttack'; damage: number }
  /** When the player plays a Skill, the enemy gains Strength. */
  | { type: 'strengthOnSkill'; amount: number }
  /** Each attack hit on the enemy deals less damage (minimum 1). */
  | { type: 'flatArmor'; amount: number }
  /** The first Attack each turn gives the active wildkin Weak. */
  | { type: 'weakOnFirstAttack'; amount: number }
  /** The first Skill each turn gives the active wildkin Weak. */
  | { type: 'weakOnFirstSkill'; amount: number }
  /** Every Nth card each turn deals damage to the active wildkin that ignores Block. */
  | { type: 'pulseEveryCards'; every: number; damage: number };

export interface FoeTraitDef {
  speciesId: string;
  /** Short habit name, shown in battle and in Field Guide notes. */
  name: string;
  /** Full rule text for the Field Guide. */
  description: string;
  /** Compact line for the battle chip. */
  short: string;
  effect: FoeTraitEffect;
}

export const FOE_TRAITS: Record<string, FoeTraitDef> = {
  magmaw: {
    speciesId: 'magmaw',
    name: 'Kindled',
    short: 'Fire cards give +1 Strength.',
    description: 'When you play a Fire card, Magmaw gains 1 Strength.',
    effect: { type: 'strengthOnElement', element: 'fire', amount: 1 },
  },
  tidalon: {
    speciesId: 'tidalon',
    name: 'Rising Tide',
    short: 'Your Block cards give 2 Block.',
    description: 'When you gain Block from a card, Tidalon gains 2 Block.',
    effect: { type: 'blockOnBlockGain', amount: 2 },
  },
  bramblehorn: {
    speciesId: 'bramblehorn',
    name: 'Briar Thorns',
    short: 'Attacks hurt your active for 1.',
    description: 'When you play an Attack, your active wildkin takes 1 damage. This ignores Block.',
    effect: { type: 'thornsOnAttack', damage: 1 },
  },
  stormtalon: {
    speciesId: 'stormtalon',
    name: 'Updraft',
    short: 'Skill cards give +1 Strength.',
    description: 'When you play a Skill, Stormtalon gains 1 Strength.',
    effect: { type: 'strengthOnSkill', amount: 1 },
  },
  cairnox: {
    speciesId: 'cairnox',
    name: 'Stonehide',
    short: 'Attack hits on it deal 2 less.',
    description: 'Each attack hit on Cairnox deals 2 less damage. Damage cannot drop below 1.',
    effect: { type: 'flatArmor', amount: 2 },
  },
  winterwing: {
    speciesId: 'winterwing',
    name: 'Chill Touch',
    short: 'Your first Attack each turn gives 1 Weak.',
    description: 'The first Attack you play each turn gives your active wildkin 1 Weak.',
    effect: { type: 'weakOnFirstAttack', amount: 1 },
  },
  gloomstag: {
    speciesId: 'gloomstag',
    name: 'Gloom Bloom',
    short: 'Grass cards heal it 3 HP.',
    description: 'When you play a Grass card, Gloomstag heals 3 HP.',
    effect: { type: 'healOnElement', element: 'grass', amount: 3 },
  },
  terravore: {
    speciesId: 'terravore',
    name: 'Tremor',
    short: 'Every 3rd card deals 3 to your active.',
    description: 'Every third card you play each turn deals 3 damage to your active wildkin. This ignores Block.',
    effect: { type: 'pulseEveryCards', every: 3, damage: 3 },
  },
  rimefang: {
    speciesId: 'rimefang',
    name: 'Hoarfrost',
    short: 'Your first Skill each turn gives 1 Weak.',
    description: 'The first Skill you play each turn gives your active wildkin 1 Weak.',
    effect: { type: 'weakOnFirstSkill', amount: 1 },
  },
};

export function getFoeTrait(speciesId: string | null | undefined): FoeTraitDef | null {
  return speciesId ? FOE_TRAITS[speciesId] ?? null : null;
}
