import type { BattleKind } from './types';
import { MAX_OATH } from './types';

/**
 * Warden's Oath ranks. Each rank adds one rule, and the rules stack:
 * Oath III applies ranks 1, 2 and 3.
 */
export interface OathRule {
  rank: number;
  name: string;
  description: string;
}

export const OATH_RULES: OathRule[] = [
  { rank: 1, name: 'Thick Hide', description: 'All enemies have 10% more max HP.' },
  { rank: 2, name: 'Thin Air', description: 'Rest sites heal 20% max HP instead of 30%.' },
  { rank: 3, name: "Warden's Ferment", description: 'Trainer elites and the Warden start each battle with +1 Strength.' },
  { rank: 4, name: 'Sparse Coin', description: 'Battle gold rewards are 25% lower.' },
  { rank: 5, name: 'Crown of Thorns', description: 'The Warden has 25% more max HP and starts each battle with +2 Strength.' },
];

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];

export function clampOath(rank: number): number {
  if (!Number.isFinite(rank)) return 0;
  return Math.max(0, Math.min(MAX_OATH, Math.floor(rank)));
}

/** Roman numeral for a rank ('' for rank 0). */
export function oathRoman(rank: number): string {
  return ROMAN[clampOath(rank)] ?? '';
}

/** Short label such as "Oath II" or "No Oath". */
export function oathLabel(rank: number): string {
  const r = clampOath(rank);
  return r === 0 ? 'No Oath' : `Oath ${ROMAN[r]}`;
}

/** Rules active at a rank, in rank order. */
export function getActiveOathRules(rank: number): OathRule[] {
  const r = clampOath(rank);
  return OATH_RULES.filter((rule) => rule.rank <= r);
}

/** Max HP multiplier from Oath rules (rank 1: enemies, rank 5: Warden only). */
export function oathEnemyHpMultiplier(kind: BattleKind, rank: number): number {
  const r = clampOath(rank);
  let mult = 1;
  if (r >= 1) mult *= 1.1;
  if (r >= 5 && kind === 'boss') mult *= 1.25;
  return mult;
}

/** Starting Strength for an enemy from Oath rules (rank 3: elites + Warden, rank 5: Warden +2). */
export function oathEnemyStartStrength(kind: BattleKind, rank: number): number {
  const r = clampOath(rank);
  let strength = 0;
  if (r >= 3 && (kind === 'elite' || kind === 'boss')) strength += 1;
  if (r >= 5 && kind === 'boss') strength += 2;
  return strength;
}

/** Rest heal base fraction from Oath rules (rank 2 lowers it to 20%). */
export function oathRestHealBase(rank: number): number {
  return clampOath(rank) >= 2 ? 0.2 : 0.3;
}

/** Battle gold multiplier from Oath rules (rank 4: 25% less gold). */
export function oathGoldMultiplier(rank: number): number {
  return clampOath(rank) >= 4 ? 0.75 : 1;
}
