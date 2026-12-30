import { CARDS } from '../data/cards';
import { MONSTERS } from '../data/monsters';
import type { RunState } from './types';

/**
 * Party-aware card reward weighting.
 *
 * Card rewards stay drawn from the full reward pool, but cards that fit the
 * party are weighted up so every draft offers real choices for the climb:
 * - a card belonging to a species in the party or reserve is favourably weighted;
 * - a card matching an element in the party or reserve is weighted up a little less;
 * - neutral cards fit any party and get a small boost;
 * - other cards keep their normal rarity weight so surprises stay possible.
 */

/** Weight multiplier for a card from a species in the party or reserve. */
export const PARTY_SPECIES_REWARD_MULT = 3;
/** Weight multiplier for a card whose element matches a party or reserve wildkin. */
export const PARTY_ELEMENT_REWARD_MULT = 2;
/** Weight multiplier for neutral cards, which have no off-type penalty. */
export const NEUTRAL_REWARD_MULT = 1.25;

export interface PartyRewardInfo {
  /** Multiplier applied to the card's normal rarity weight. */
  weightMult: number;
  /** True when the card fits the party (species, element or neutral). */
  relevant: boolean;
}

/**
 * How much a reward card fits the current party. Unknown card ids and empty
 * parties are safe: they return the neutral weighting.
 */
export function partyRewardInfo(run: Pick<RunState, 'party' | 'reserve'>, cardId: string): PartyRewardInfo {
  const def = CARDS[cardId];
  if (!def) return { weightMult: 1, relevant: false };

  const partySpecies = new Set<string>();
  const partyElements = new Set<string>();
  const members = [...(run.party ?? []), ...(run.reserve ?? [])];
  for (const member of members) {
    const species = MONSTERS[member.speciesId];
    if (!species) continue;
    partySpecies.add(species.id);
    partyElements.add(species.element);
  }

  if (def.monsterId && partySpecies.has(def.monsterId)) {
    return { weightMult: PARTY_SPECIES_REWARD_MULT, relevant: true };
  }
  if (def.element !== 'none' && partyElements.has(def.element)) {
    return { weightMult: PARTY_ELEMENT_REWARD_MULT, relevant: true };
  }
  if (def.element === 'none') {
    return { weightMult: NEUTRAL_REWARD_MULT, relevant: true };
  }
  return { weightMult: 1, relevant: false };
}
