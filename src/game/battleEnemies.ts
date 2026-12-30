import { EARLY_WILD_IDS, LATE_WILD_IDS, MONSTERS } from '../data/monsters';
import { hashString } from './seed';
import type { RunState } from './types';

/**
 * Multi-enemy wild packs.
 *
 * Elites and Wardens always fight alone. Some wild stops hold a pack of two
 * wildkin: the normal primary wildkin plus a second, smaller wildkin from the
 * same floor pool. Pack choices come from hashed seed + node data, so they never
 * consume run RNG and stay deterministic for a seed and node.
 *
 * Tuned against the balance simulator: packs were a 2–5 point win-rate drag at
 * 35% / 0.65× HP, so they now appear at 25% with a 0.55× HP packmate.
 */

/** Chance (percent) that a wild stop (past floor 1) holds a pack of two. */
export const WILD_PACK_CHANCE_PERCENT = 25;
/** Max HP multiplier for the second wildkin in a pack. */
export const PACK_HP_MULT = 0.55;

/** True when this wild node should hold two wildkin instead of one. */
export function shouldMakeWildPack(
  run: Pick<RunState, 'seed'>,
  nodeId: string,
  floorRow: number,
): boolean {
  if (floorRow <= 0) return false;
  return hashString(`wild-pack:${run.seed}:${nodeId}`) % 100 < WILD_PACK_CHANCE_PERCENT;
}

/**
 * Deterministic second species for a wild pack: from the same early/late pool
 * as the primary wildkin, never the same species. Respects the One Note
 * challenge by keeping the second wildkin in the starter's element when it can.
 */
export function pickPackSpecies(
  run: Pick<RunState, 'seed' | 'challengeId' | 'starterId'>,
  nodeId: string,
  primarySpeciesId: string,
  row: number,
): string | null {
  const base = row <= 4 ? EARLY_WILD_IDS : LATE_WILD_IDS;
  let pool = base.filter((id) => id !== primarySpeciesId && Boolean(MONSTERS[id]));
  if (run.challengeId === 'mono_element') {
    const starterElement = MONSTERS[run.starterId]?.element;
    const allowed = pool.filter((id) => MONSTERS[id]?.element === starterElement);
    if (allowed.length === 0) return null;
    pool = allowed;
  }
  if (pool.length === 0) return null;
  const index = hashString(`wild-pack-species:${run.seed}:${nodeId}:${primarySpeciesId}`) % pool.length;
  return pool[index] ?? null;
}
