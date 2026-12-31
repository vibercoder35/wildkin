import { EARLY_WILD_IDS, LATE_WILD_IDS, STARTER_IDS } from '../data/monsters';
import type { BattleState, CardDef, CardEffects, CardType, Element, StatusApplication } from './types';

/**
 * One small signature perk for every playable wildkin (starters and recruitable wilds).
 * Trainer elites and Grove Wardens cannot join the party, so they have no perk.
 */
export type SpeciesPerkKind = 'battleStart' | 'switchIn' | 'turnStart' | 'firstCard';

export interface BattleStartPerkEffect {
  block?: number;
  energy?: number;
}

export interface SwitchInPerkEffect {
  block?: number;
  heal?: number;
  draw?: number;
  energy?: number;
}

export interface TurnStartPerkEffect {
  heal?: number;
  block?: number;
}

export interface FirstCardPerkEffect {
  /** Flat damage added per hit before multipliers. */
  flatDamage?: number;
  /** Block granted in addition to the card, even when the card grants none. */
  selfBlock?: number;
  /** Extra Block added when the card grants Block. */
  blockBonus?: number;
  /** Extra Burn added when the card applies Burn. */
  extraBurn?: number;
  /** Cards drawn when the trigger card resolves. */
  draw?: number;
  /** Statuses applied to the target after the card resolves. */
  targetStatus?: Pick<StatusApplication, 'burn' | 'weak' | 'vulnerable'>;
}

export type SpeciesPerkHook =
  | { type: 'battleStart'; effects: BattleStartPerkEffect }
  | { type: 'switchIn'; effects: SwitchInPerkEffect }
  | { type: 'turnStart'; effects: TurnStartPerkEffect }
  | {
      type: 'firstCard';
      /** Trigger card type, when the perk only watches one type. */
      cardType?: CardType;
      /** Trigger card element, when the perk only watches one element. */
      element?: Element;
      /** Trigger only when the card grants Block. */
      requiresBlock?: boolean;
      /** Trigger only when the card applies Burn. */
      requiresCardAppliesBurn?: boolean;
      effects: FirstCardPerkEffect;
    };

export interface SpeciesPerkDef {
  speciesId: string;
  name: string;
  description: string;
  hook: SpeciesPerkHook;
}

/** All species that can join the player's party. */
export const PLAYABLE_SPECIES_IDS: string[] = [...STARTER_IDS, ...EARLY_WILD_IDS, ...LATE_WILD_IDS];

export const SPECIES_PERKS: Record<string, SpeciesPerkDef> = {
  emberkit: {
    speciesId: 'emberkit',
    name: 'Hearth Warmth',
    description: 'The first time Emberkit switches in each turn, gain 4 Block.',
    hook: { type: 'switchIn', effects: { block: 4 } },
  },
  tidepaw: {
    speciesId: 'tidepaw',
    name: 'Ripple Mark',
    description: 'The first Water Attack you play each turn applies 1 Weak.',
    hook: {
      type: 'firstCard',
      cardType: 'attack',
      element: 'water',
      effects: { targetStatus: { weak: 1 } },
    },
  },
  mossling: {
    speciesId: 'mossling',
    name: 'Dewdrop Guard',
    description: 'The first Skill you play each turn grants 2 Block.',
    hook: { type: 'firstCard', cardType: 'skill', effects: { selfBlock: 2 } },
  },
  voltfin: {
    speciesId: 'voltfin',
    name: 'Static Surge',
    description: 'Start each battle with 1 extra Energy.',
    hook: { type: 'battleStart', effects: { energy: 1 } },
  },
  cindercub: {
    speciesId: 'cindercub',
    name: 'Ember Puff',
    description: 'The first card you play each turn that applies Burn applies 1 extra Burn.',
    hook: { type: 'firstCard', requiresCardAppliesBurn: true, effects: { extraBurn: 1 } },
  },
  bubblefin: {
    speciesId: 'bubblefin',
    name: 'Puffed Up',
    description: 'The first time Bubblefin switches in each turn, gain 5 Block.',
    hook: { type: 'switchIn', effects: { block: 5 } },
  },
  thistleback: {
    speciesId: 'thistleback',
    name: 'Briar Guard',
    description: 'The first Attack you play each turn grants 2 Block.',
    hook: { type: 'firstCard', cardType: 'attack', effects: { selfBlock: 2 } },
  },
  sparkit: {
    speciesId: 'sparkit',
    name: 'Quick Entry',
    description: 'The first time Sparkit switches in each turn, draw 1 card.',
    hook: { type: 'switchIn', effects: { draw: 1 } },
  },
  pebblit: {
    speciesId: 'pebblit',
    name: 'Burrow',
    description: 'Start each battle with 5 Block.',
    hook: { type: 'battleStart', effects: { block: 5 } },
  },
  flurrin: {
    speciesId: 'flurrin',
    name: 'Snow Cloak',
    description: 'The first time Flurrin switches in each turn, gain 2 Block and heal 2 HP.',
    hook: { type: 'switchIn', effects: { block: 2, heal: 2 } },
  },
  pyrelash: {
    speciesId: 'pyrelash',
    name: 'Cinder Coat',
    description: 'The first Attack you play each turn applies 1 Burn.',
    hook: { type: 'firstCard', cardType: 'attack', effects: { targetStatus: { burn: 1 } } },
  },
  coralisk: {
    speciesId: 'coralisk',
    name: 'Tidal Poise',
    description: 'The first time Coralisk switches in each turn, gain 2 Block and draw 1 card.',
    hook: { type: 'switchIn', effects: { block: 2, draw: 1 } },
  },
  bloomoth: {
    speciesId: 'bloomoth',
    name: 'Moon Pollen',
    description: 'At the start of each of your turns after the first, heal 1 HP.',
    hook: { type: 'turnStart', effects: { heal: 1 } },
  },
  zaprook: {
    speciesId: 'zaprook',
    name: 'Storm Eye',
    description: 'The first Skill you play each turn draws 1 card.',
    hook: { type: 'firstCard', cardType: 'skill', effects: { draw: 1 } },
  },
  cragshell: {
    speciesId: 'cragshell',
    name: 'Reinforced Shell',
    description: 'The first card you play each turn that grants Block grants 2 extra Block.',
    hook: { type: 'firstCard', requiresBlock: true, effects: { blockBonus: 2 } },
  },
  frostlynx: {
    speciesId: 'frostlynx',
    name: 'Cold Pursuit',
    description: 'The first Attack you play each turn deals +2 damage per hit.',
    hook: { type: 'firstCard', cardType: 'attack', effects: { flatDamage: 2 } },
  },
};

export function getSpeciesPerk(speciesId: string | null | undefined): SpeciesPerkDef | null {
  if (!speciesId) return null;
  return SPECIES_PERKS[speciesId] ?? null;
}

export function hasPerkTriggered(battle: Pick<BattleState, 'perkTriggers'> | null | undefined, key: string): boolean {
  return Boolean(battle?.perkTriggers?.includes(key));
}

/** Record that a perk already fired this turn. */
export function markPerkTriggered(battle: BattleState, key: string): void {
  if (!Array.isArray(battle.perkTriggers)) battle.perkTriggers = [];
  if (!battle.perkTriggers.includes(key)) battle.perkTriggers.push(key);
}

export function switchInPerkKey(speciesId: string): string {
  return `switchIn:${speciesId}`;
}

export function firstCardPerkKey(speciesId: string): string {
  return `firstCard:${speciesId}`;
}

/** Start-of-battle perk for the active wildkin, if any. */
export function getBattleStartPerk(
  speciesId: string | null | undefined,
): { perk: SpeciesPerkDef; effects: BattleStartPerkEffect } | null {
  const perk = getSpeciesPerk(speciesId);
  if (!perk || perk.hook.type !== 'battleStart') return null;
  return { perk, effects: perk.hook.effects };
}

/** First switch-in perk this turn for the incoming wildkin, if it has not fired yet. */
export function resolveSwitchInPerk(
  speciesId: string | null | undefined,
  battle: Pick<BattleState, 'perkTriggers'> | null | undefined,
): { perk: SpeciesPerkDef; key: string; effects: SwitchInPerkEffect } | null {
  const perk = getSpeciesPerk(speciesId);
  if (!perk || !speciesId || perk.hook.type !== 'switchIn') return null;
  const key = switchInPerkKey(speciesId);
  if (hasPerkTriggered(battle, key)) return null;
  return { perk, key, effects: perk.hook.effects };
}

/** Start-of-turn perk for the active wildkin, if any. */
export function getTurnStartPerk(
  speciesId: string | null | undefined,
): { perk: SpeciesPerkDef; effects: TurnStartPerkEffect } | null {
  const perk = getSpeciesPerk(speciesId);
  if (!perk || perk.hook.type !== 'turnStart') return null;
  return { perk, effects: perk.hook.effects };
}

/** Resolve the once-per-turn first-card perk for the active wildkin and this card, if it fires. */
export function resolveFirstCardPerk(input: {
  speciesId: string | null | undefined;
  battle: Pick<BattleState, 'perkTriggers'> | null | undefined;
  cardDef: CardDef;
  effects: CardEffects;
  /** True when this card will grant Block from any source (card, trigger or switch bonus). */
  cardGrantsBlock: boolean;
}): { perk: SpeciesPerkDef; key: string; effects: FirstCardPerkEffect } | null {
  const { speciesId, battle, cardDef, effects, cardGrantsBlock } = input;
  const perk = getSpeciesPerk(speciesId);
  if (!perk || !speciesId || perk.hook.type !== 'firstCard') return null;
  const hook = perk.hook;
  const key = firstCardPerkKey(speciesId);
  if (hasPerkTriggered(battle, key)) return null;
  if (hook.cardType && cardDef.type !== hook.cardType) return null;
  if (hook.element && cardDef.element !== hook.element) return null;
  if (hook.requiresBlock && !cardGrantsBlock) return null;
  if (hook.requiresCardAppliesBurn && !((effects.applyEnemy?.burn ?? 0) > 0)) return null;
  return { perk, key, effects: hook.effects };
}
