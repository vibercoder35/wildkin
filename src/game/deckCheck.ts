import { CARDS } from '../data/cards';
import { getCardStats } from './rules';
import type { CardInstance } from './types';

/** One column of the energy curve. Cost 4 means "4 or more". */
export interface DeckCurveBucket {
  /** Energy cost bucket: 0–3, or 4 for "4 or more". */
  cost: number;
  /** Visible label, e.g. "1 Energy" or "4+ Energy". */
  label: string;
  count: number;
}

export interface DeckCheck {
  /** Cards in the deck. */
  total: number;
  /** Energy curve for costs 0–3, plus a "4+ Energy" bucket when any card costs 4 or more. */
  curve: DeckCurveBucket[];
  attacks: number;
  skills: number;
  powers: number;
  /** Capture cards and any other card types that are not attack, skill or power. */
  other: number;
  /** Cards that give Block with their current stats. */
  blockCards: number;
  /** Block given by one copy of each Block card in the deck. */
  totalBlock: number;
  upgraded: number;
  /** 1–3 short, read-only hints. Empty only for an empty deck. */
  hints: string[];
}

const HIGH_COST_BUCKET = 4;
const LOW_BLOCK_RATIO = 0.15;
const HEAVY_COST_RATIO = 0.4;

function blockWord(count: number): string {
  return count === 1 ? 'Block card' : 'Block cards';
}

function buildHints(input: {
  total: number;
  curve: DeckCurveBucket[];
  attacks: number;
  blockCards: number;
  upgraded: number;
}): string[] {
  const { total, curve, attacks, blockCards, upgraded } = input;
  if (total === 0) return [];
  const hints: string[] = [];
  const heavy = curve.filter((bucket) => bucket.cost >= 2).reduce((sum, bucket) => sum + bucket.count, 0);

  if (blockCards === 0) {
    hints.push('No Block cards yet. Block stops enemy attacks; look for Block cards at rewards and shops.');
  } else if (total >= 10 && blockCards / total < LOW_BLOCK_RATIO) {
    hints.push(`Only ${blockCards} ${blockWord(blockCards)} for ${total} cards. More Block can help on harder floors.`);
  }

  if (attacks === 0) {
    hints.push('No Attack cards yet. You need attacks to win battles.');
  }

  if (heavy >= 3 && heavy / total >= HEAVY_COST_RATIO) {
    hints.push(
      'Many cards cost 2 or more Energy. You get 3 Energy each turn, so cheap cards help you play more.',
    );
  }

  if (upgraded === 0 && total >= 10) {
    hints.push('No upgraded cards yet. Rest sites can upgrade a card.');
  }

  if (hints.length === 0) {
    return [`Looks balanced: ${blockCards} ${blockWord(blockCards)} and a healthy mix of cards.`];
  }
  return hints.slice(0, 3);
}

/**
 * Read-only deck summary for the deck viewer: energy curve, card types,
 * Block cards, upgrades and a few short hints. Never changes gameplay.
 */
export function analyzeDeck(deck: readonly CardInstance[]): DeckCheck {
  const counts = [0, 0, 0, 0, 0];
  let attacks = 0;
  let skills = 0;
  let powers = 0;
  let other = 0;
  let blockCards = 0;
  let totalBlock = 0;
  let upgraded = 0;

  for (const instance of deck) {
    const def = CARDS[instance.cardId];
    if (!def) continue;
    const stats = getCardStats(def, instance.upgraded, instance.upgradePath ?? 'a');
    const cost = Number.isFinite(stats.cost) ? Math.max(0, Math.floor(stats.cost)) : 0;
    counts[cost >= HIGH_COST_BUCKET ? HIGH_COST_BUCKET : cost] += 1;

    if (def.type === 'attack') attacks += 1;
    else if (def.type === 'skill') skills += 1;
    else if (def.type === 'power') powers += 1;
    else other += 1;

    const block = stats.effects.block ?? 0;
    if (block > 0) {
      blockCards += 1;
      totalBlock += block;
    }
    if (instance.upgraded) upgraded += 1;
  }

  const curve: DeckCurveBucket[] = [0, 1, 2, 3].map((cost) => ({
    cost,
    label: `${cost} Energy`,
    count: counts[cost],
  }));
  if (counts[HIGH_COST_BUCKET] > 0) {
    curve.push({ cost: HIGH_COST_BUCKET, label: '4+ Energy', count: counts[HIGH_COST_BUCKET] });
  }

  return {
    total: deck.length,
    curve,
    attacks,
    skills,
    powers,
    other,
    blockCards,
    totalBlock,
    upgraded,
    hints: buildHints({ total: deck.length, curve, attacks, blockCards, upgraded }),
  };
}
