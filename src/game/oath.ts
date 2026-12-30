import { PACT_IDS } from './pacts';
import { hashString } from './seed';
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
  { rank: 6, name: 'Lean Pickings', description: 'Card rewards offer 2 choices instead of 3.' },
  { rank: 7, name: 'Old Debts', description: 'Start each climb with one random Spire Pact burden (no reward).' },
  { rank: 8, name: 'Sparse Shelves', description: 'Shops stock 2 held items and 1 card instead of 3 and 2.' },
  { rank: 9, name: 'Quick Wrath', description: 'The Warden enrages at 65% HP instead of 50%.' },
  { rank: 10, name: 'Twin Crowns', description: 'The Warden also has one elite habit (shown in battle).' },
];

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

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

/** Card choices offered by a battle reward (rank 6 lowers the draft from 3 cards to 2). */
export function oathRewardCardChoices(rank: number): number {
  return clampOath(rank) >= 6 ? 2 : 3;
}

/** True when the climb starts with one random Spire Pact burden (rank 7). */
export function oathStartsRandomPact(rank: number): boolean {
  return clampOath(rank) >= 7;
}

/** Deterministic starting pact id for an Oath run at rank 7+ (null below rank 7). */
export function oathStartPactId(seed: number, rank: number): string | null {
  if (!oathStartsRandomPact(rank) || PACT_IDS.length === 0) return null;
  const index = hashString(`oath-pact:${seed}`) % PACT_IDS.length;
  return PACT_IDS[index] ?? null;
}

/** Held items and cards stocked by each shop (rank 8 lowers the stock). */
export function oathShopStockCounts(rank: number): { relics: number; cards: number } {
  return clampOath(rank) >= 8 ? { relics: 2, cards: 1 } : { relics: 3, cards: 2 };
}

/** HP fraction at which a Warden enrages (rank 9 raises it from 0.5 to 0.65). */
export function oathWardenEnrageThreshold(rank: number): number {
  return clampOath(rank) >= 9 ? 0.65 : 0.5;
}

/** Elite habit species a Warden also uses at rank 10+ (null below rank 10). */
export function oathExtraWardenTrait(rank: number, seed: number, bossSpeciesId: string): string | null {
  if (clampOath(rank) < 10) return null;
  const pool = OATH_EXTRA_TRAIT_POOL.filter((id) => id !== bossSpeciesId);
  if (pool.length === 0) return null;
  const index = hashString(`oath-extra-trait:${seed}:${bossSpeciesId}`) % pool.length;
  return pool[index] ?? null;
}

/** Species whose habits can be lent to a Warden at Oath X. */
export const OATH_EXTRA_TRAIT_POOL: readonly string[] = [
  'magmaw',
  'tidalon',
  'bramblehorn',
  'stormtalon',
  'cairnox',
  'winterwing',
];
