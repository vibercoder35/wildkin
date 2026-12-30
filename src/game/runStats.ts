import { CARDS } from '../data/cards';
import { isBondableSpecies } from './progression';
import type { CombatEvent, RunState, RunStats } from './types';

/** Largest counter a saved Climb report can hold (keeps hand-edited saves sane). */
export const RUN_STAT_MAX = 1_000_000_000;
/** Longest hit source label kept in a saved Climb report. */
export const HIT_SOURCE_MAX = 80;

/** Zeroed Climb report stats for a new run. */
export function createEmptyRunStats(): RunStats {
  return {
    damageDealt: 0,
    cardsPlayed: 0,
    cardDamage: {},
    bondEarned: 0,
    damageTaken: 0,
    biggestHitTaken: null,
  };
}

function positiveInt(value: number): number {
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

function clampCount(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
  return Math.min(RUN_STAT_MAX, Math.floor(value));
}

/** Readable source for a hit taken by the party (move name, Burn, or a generic label). */
function hitSourceLabel(event: Extract<CombatEvent, { type: 'damage' }>): string {
  const label = typeof event.label === 'string' ? event.label.trim() : '';
  if (label.length > 0) return label.slice(0, HIT_SOURCE_MAX);
  if (event.source === 'burn') return 'Burn';
  if (event.source === 'self') return 'Habit or self cost';
  return 'Enemy attack';
}

function normalizeBiggestHit(
  value: RunStats['biggestHitTaken'],
): { amount: number; source: string } | null {
  if (!value || typeof value !== 'object') return null;
  const amount = positiveInt(value.amount);
  const source = typeof value.source === 'string' ? value.source.trim().slice(0, HIT_SOURCE_MAX) : '';
  if (amount <= 0 || source.length === 0) return null;
  return { amount, source };
}

/**
 * Fold the events of one action into the run's Climb report stats.
 * Never mutates the run or the events. Returns the same run when no
 * stat-bearing event is present, so non-battle actions stay cheap.
 *
 * Rules:
 * - `damage` events on the enemy add HP lost plus Block absorbed to `damageDealt`.
 * - `cardPlayed` events count cards played. Damage dealt to the enemy after a
 *   `cardPlayed` event (in the same action) is attributed to that card, so
 *   playing a card sums its damage into `cardDamage[cardId]`. Enemy-turn burn
 *   has no `cardPlayed` event in its action and is not attributed.
 * - `damage` events on the player add HP lost to `damageTaken` and update
 *   `biggestHitTaken` when the single hit is the largest so far.
 * - `bond` events for catchable species add to `bondEarned`.
 */
export function applyRunStats(run: RunState, events: readonly CombatEvent[]): RunState {
  let added = false;
  let gainedDamage = 0;
  let gainedCards = 0;
  let gainedBond = 0;
  let gainedDamageTaken = 0;
  let gainedBiggestHit: { amount: number; source: string } | null = null;
  const gainedCardDamage: Record<string, number> = {};
  let currentCardId: string | null = null;

  for (const event of events) {
    switch (event.type) {
      case 'cardPlayed': {
        currentCardId = event.cardId;
        gainedCards += 1;
        added = true;
        break;
      }
      case 'damage': {
        if (event.target === 'player') {
          const amount = positiveInt(event.amount);
          if (amount <= 0) break;
          gainedDamageTaken += amount;
          added = true;
          if (!gainedBiggestHit || amount > gainedBiggestHit.amount) {
            gainedBiggestHit = { amount, source: hitSourceLabel(event) };
          }
          break;
        }
        if (event.target !== 'enemy') break;
        const total = positiveInt(event.amount) + positiveInt(event.blocked);
        if (total <= 0) break;
        gainedDamage += total;
        added = true;
        if (currentCardId && CARDS[currentCardId]) {
          gainedCardDamage[currentCardId] = (gainedCardDamage[currentCardId] ?? 0) + total;
        }
        break;
      }
      case 'bond': {
        if (event.amount <= 0 || !isBondableSpecies(event.speciesId)) break;
        const amount = positiveInt(event.amount);
        if (amount <= 0) break;
        gainedBond += amount;
        added = true;
        break;
      }
      default:
        break;
    }
  }

  if (!added) return run;

  const prev = run.stats;
  const cardDamage: Record<string, number> = { ...(prev?.cardDamage ?? {}) };
  for (const [cardId, amount] of Object.entries(gainedCardDamage)) {
    const total = positiveInt(cardDamage[cardId] ?? 0) + amount;
    if (total > 0) cardDamage[cardId] = total;
  }
  for (const cardId of Object.keys(cardDamage)) {
    if (cardDamage[cardId] <= 0) delete cardDamage[cardId];
  }

  // A fresh climb (no stats yet) gets the defeat-recap fields. Old saves have stats
  // without them: keep that shape so a recap never shows a partial total for a
  // climb that began before the update.
  const tracksDamageTaken = prev === undefined || typeof prev.damageTaken === 'number';
  const tracksBiggestHit = prev === undefined || prev.biggestHitTaken !== undefined;
  const previousBiggest = normalizeBiggestHit(prev?.biggestHitTaken);
  let biggestHitTaken: { amount: number; source: string } | null = previousBiggest;
  if (tracksBiggestHit && gainedBiggestHit && (!biggestHitTaken || gainedBiggestHit.amount > biggestHitTaken.amount)) {
    biggestHitTaken = { ...gainedBiggestHit };
  }

  const stats: RunStats = {
    damageDealt: positiveInt(prev?.damageDealt ?? 0) + gainedDamage,
    cardsPlayed: positiveInt(prev?.cardsPlayed ?? 0) + gainedCards,
    cardDamage,
    bondEarned: positiveInt(prev?.bondEarned ?? 0) + gainedBond,
    ...(tracksDamageTaken ? { damageTaken: positiveInt(prev?.damageTaken ?? 0) + gainedDamageTaken } : {}),
    ...(tracksBiggestHit ? { biggestHitTaken } : {}),
  };
  return { ...run, stats };
}

export interface BestCardSummary {
  cardId: string;
  name: string;
  damage: number;
}

function cardNameFor(cardId: string): string {
  return CARDS[cardId]?.name ?? cardId;
}

/**
 * Card that dealt the most damage across the climb, or null when no card dealt
 * damage. Ties break by card name, then card id, so the result is stable.
 */
export function getBestCard(stats: RunStats | null | undefined): BestCardSummary | null {
  if (!stats || !stats.cardDamage) return null;
  let bestId: string | null = null;
  let bestDamage = 0;
  let bestName = '';
  for (const [cardId, rawDamage] of Object.entries(stats.cardDamage)) {
    const damage = positiveInt(rawDamage);
    if (damage <= 0) continue;
    const name = cardNameFor(cardId);
    const better =
      bestId === null ||
      damage > bestDamage ||
      (damage === bestDamage &&
        (name.localeCompare(bestName) < 0 || (name === bestName && cardId.localeCompare(bestId) < 0)));
    if (better) {
      bestId = cardId;
      bestDamage = damage;
      bestName = name;
    }
  }
  return bestId === null ? null : { cardId: bestId, name: bestName, damage: bestDamage };
}

/**
 * Clean one saved biggest-hit record. Returns undefined for a damaged value,
 * null for an explicit null, and a capped object for valid data.
 */
function sanitizeBiggestHit(value: unknown): { amount: number; source: string } | null | undefined {
  if (value === null) return null;
  if (typeof value !== 'object' || Array.isArray(value)) return undefined;
  const record = value as Record<string, unknown>;
  const amount = clampCount(record.amount);
  if (amount === null || amount <= 0) return undefined;
  const source = typeof record.source === 'string' ? record.source.trim().slice(0, HIT_SOURCE_MAX) : '';
  if (source.length === 0) return undefined;
  return { amount, source };
}

/**
 * Clean Climb report stats from a saved run. Returns undefined when the object
 * is missing or its core counters are damaged, so the save can still load and
 * simply omit the Climb report. Unknown card ids and non-positive card totals
 * are dropped; fractional or oversized numbers are floored and capped.
 * The defeat-recap fields (damageTaken, biggestHitTaken) are kept only when
 * valid, so older saves without them stay in their original shape.
 */
export function sanitizeRunStats(value: unknown): RunStats | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
  const record = value as Record<string, unknown>;
  const damageDealt = clampCount(record.damageDealt);
  const cardsPlayed = clampCount(record.cardsPlayed);
  const bondEarned = clampCount(record.bondEarned);
  if (damageDealt === null || cardsPlayed === null || bondEarned === null) return undefined;
  const cardDamage: Record<string, number> = {};
  const rawCardDamage = record.cardDamage;
  if (typeof rawCardDamage === 'object' && rawCardDamage !== null && !Array.isArray(rawCardDamage)) {
    for (const [cardId, rawAmount] of Object.entries(rawCardDamage as Record<string, unknown>)) {
      if (!CARDS[cardId]) continue;
      const amount = clampCount(rawAmount);
      if (amount !== null && amount > 0) cardDamage[cardId] = amount;
    }
  }
  const stats: RunStats = { damageDealt, cardsPlayed, cardDamage, bondEarned };
  if (record.damageTaken !== undefined) {
    const damageTaken = clampCount(record.damageTaken);
    if (damageTaken !== null) stats.damageTaken = damageTaken;
  }
  if (record.biggestHitTaken !== undefined) {
    const biggestHitTaken = sanitizeBiggestHit(record.biggestHitTaken);
    if (biggestHitTaken !== undefined) stats.biggestHitTaken = biggestHitTaken;
  }
  return stats;
}
