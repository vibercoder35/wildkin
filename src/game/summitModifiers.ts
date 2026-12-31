import { hashString } from './seed';
import type { RunState, SummitModifierId } from './types';

/**
 * One seeded twist applies to each Summit leg. Modifiers change real rules for
 * that leg only and reset when the next leg begins.
 */
export interface SummitModifierDef {
  id: SummitModifierId;
  name: string;
  description: string;
  /** Multiplier on every enemy's max HP. */
  enemyHpMult?: number;
  /** Extra multiplier on elite and Warden max HP (stacked with enemyHpMult). */
  eliteHpMult?: number;
  /** Extra multiplier on Warden max HP (stacked with the other HP multipliers). */
  wardenHpMult?: number;
  /** Strength every enemy starts each battle with. */
  enemyStartStrength?: number;
  /** Burn stacks every enemy starts each battle with. */
  enemyStartBurn?: number;
  /** Block the active wildkin starts each battle with. */
  playerStartBlock?: number;
  /** Extra cards drawn on turn 1 of each battle. */
  extraTurn1Draw?: number;
  /** Multiplier on battle gold rewards. */
  goldMult?: number;
  /** Extra card choices offered after battles. */
  extraCardChoice?: number;
  /** Multiplier on rest-site healing percentage. */
  restHealMult?: number;
  /** Multiplier on shop prices. */
  shopPriceMult?: number;
}

export const SUMMIT_MODIFIERS: readonly SummitModifierDef[] = [
  {
    id: 'ashen_sky',
    name: 'Ashen Sky',
    description: 'Enemies start each battle with 2 Burn.',
    enemyStartBurn: 2,
  },
  {
    id: 'gilded_trail',
    name: 'Gilded Trail',
    description: 'Enemies have 15% more max HP. Battle gold rewards are 35% higher.',
    enemyHpMult: 1.15,
    goldMult: 1.35,
  },
  {
    id: 'predator_wind',
    name: 'Predator Wind',
    description: 'Enemies start each battle with 1 Strength. Battle card rewards offer 1 extra choice.',
    enemyStartStrength: 1,
    extraCardChoice: 1,
  },
  {
    id: 'quiet_hearth',
    name: 'Quiet Hearth',
    description: 'Rest sites heal 25% less. Shop prices are 20% lower.',
    restHealMult: 0.75,
    shopPriceMult: 0.8,
  },
  {
    id: 'open_sky',
    name: 'Open Sky',
    description: 'Start each battle with 8 Block. The Warden has 15% more max HP.',
    playerStartBlock: 8,
    wardenHpMult: 1.15,
  },
  {
    id: 'moonlit_road',
    name: 'Moonlit Road',
    description: 'Draw 1 extra card on turn 1 of each battle. Elites and the Warden have 10% more max HP.',
    extraTurn1Draw: 1,
    eliteHpMult: 1.1,
  },
];

export const SUMMIT_MODIFIER_IDS: readonly SummitModifierId[] = SUMMIT_MODIFIERS.map((mod) => mod.id);

export function isSummitModifierId(value: unknown): value is SummitModifierId {
  return typeof value === 'string' && (SUMMIT_MODIFIER_IDS as readonly string[]).includes(value);
}

export function getSummitModifierDef(id: string | null | undefined): SummitModifierDef | null {
  if (!id) return null;
  return SUMMIT_MODIFIERS.find((mod) => mod.id === id) ?? null;
}

/**
 * Deterministic modifier for a seed and Summit leg. Consecutive legs always get
 * a different twist because the seed picks the starting point in the cycle.
 */
export function getSummitModifierForLeg(seed: number, leg: number): SummitModifierDef | null {
  const safeLeg = Number.isFinite(leg) ? Math.max(0, Math.floor(leg)) : 0;
  if (safeLeg <= 0) return null;
  const offset = hashString(`summit-modifier:${seed}`) % SUMMIT_MODIFIERS.length;
  return SUMMIT_MODIFIERS[(offset + safeLeg - 1) % SUMMIT_MODIFIERS.length] ?? null;
}

/** Active modifier for a run, with a deterministic fallback for older Summit saves. */
export function getRunSummitModifier(
  run: Pick<RunState, 'seed' | 'summitLeg' | 'summitModifierId'>,
): SummitModifierDef | null {
  const leg = Number.isFinite(run.summitLeg) ? Math.max(0, Math.floor(run.summitLeg)) : 0;
  if (leg <= 0) return null;
  return getSummitModifierDef(run.summitModifierId) ?? getSummitModifierForLeg(run.seed, leg);
}
