import { describe, expect, it } from 'vitest';
import { CARDS } from '../src/data/cards';
import { MONSTERS } from '../src/data/monsters';
import {
  NEUTRAL_REWARD_MULT,
  PARTY_ELEMENT_REWARD_MULT,
  PARTY_SPECIES_REWARD_MULT,
  partyRewardInfo,
} from '../src/game/partyRewards';
import type { RunState } from '../src/game/types';

function findCard(predicate: (card: (typeof CARDS)[string]) => boolean): string {
  const found = Object.values(CARDS).find(predicate);
  if (!found) throw new Error('Test data is missing an expected card');
  return found.id;
}

function partyOf(...speciesIds: string[]): Pick<RunState, 'party' | 'reserve'> {
  return {
    party: speciesIds.slice(0, 3).map((speciesId, index) => ({
      uid: `m${index}`,
      speciesId,
      hp: 20,
      maxHp: 20,
    })),
    reserve: speciesIds.slice(3).map((speciesId, index) => ({
      uid: `r${index}`,
      speciesId,
      hp: 20,
      maxHp: 20,
    })),
  };
}

describe('party-aware reward weighting', () => {
  const run = partyOf('emberkit');

  it('heavily weights cards from a species in the party', () => {
    expect(Object.keys(CARDS).some((id) => id === 'ember_pounce')).toBe(true);
    expect(partyRewardInfo(run, 'ember_pounce')).toEqual({
      weightMult: PARTY_SPECIES_REWARD_MULT,
      relevant: true,
    });
  });

  it('weights cards whose element matches a party element, below species matches', () => {
    // Find a reward card of the starter's element owned by another species.
    const starterElement = MONSTERS[run.party[0].speciesId].element;
    const otherElementCard = findCard(
      (card) =>
        card.element === starterElement &&
        Boolean(card.monsterId) &&
        card.monsterId !== run.party[0].speciesId &&
        (card.rarity === 'common' || card.rarity === 'uncommon' || card.rarity === 'rare'),
    );
    expect(partyRewardInfo(run, otherElementCard)).toEqual({
      weightMult: PARTY_ELEMENT_REWARD_MULT,
      relevant: true,
    });
  });

  it('gives neutral cards a small boost and marks them relevant', () => {
    expect(partyRewardInfo(run, 'tag_out')).toEqual({ weightMult: NEUTRAL_REWARD_MULT, relevant: true });
    expect(partyRewardInfo(run, 'tag_out').weightMult).toBeLessThan(PARTY_ELEMENT_REWARD_MULT);
  });

  it('leaves unrelated cards at their normal weight and not relevant', () => {
    const starterElement = MONSTERS[run.party[0].speciesId].element;
    const unrelated = findCard(
      (card) =>
        card.element !== 'none' &&
        card.element !== starterElement &&
        (!card.monsterId || !run.party.some((member) => member.speciesId === card.monsterId)) &&
        card.rarity !== 'starter' &&
        card.rarity !== 'special',
    );
    expect(partyRewardInfo(run, unrelated)).toEqual({ weightMult: 1, relevant: false });
  });

  it('returns the neutral fallback for unknown card ids', () => {
    expect(partyRewardInfo(run, 'not_a_real_card')).toEqual({ weightMult: 1, relevant: false });
  });

  it('uses reserve species and elements too', () => {
    const withReserve: Pick<RunState, 'party' | 'reserve'> = {
      party: [],
      reserve: [{ uid: 'm99', speciesId: 'tidepaw', hp: 10, maxHp: 20 }],
    };
    expect(partyRewardInfo(withReserve, 'ripple_jab')).toEqual({
      weightMult: PARTY_SPECIES_REWARD_MULT,
      relevant: true,
    });
    const otherWater = findCard(
      (card) =>
        card.element === 'water' &&
        Boolean(card.monsterId) &&
        card.monsterId !== 'tidepaw' &&
        (card.rarity === 'common' || card.rarity === 'uncommon' || card.rarity === 'rare'),
    );
    expect(partyRewardInfo(withReserve, otherWater)).toEqual({
      weightMult: PARTY_ELEMENT_REWARD_MULT,
      relevant: true,
    });
  });

  it('is safe for an empty party', () => {
    const empty: Pick<RunState, 'party' | 'reserve'> = { party: [], reserve: [] };
    expect(partyRewardInfo(empty, 'ember_pounce')).toEqual({ weightMult: 1, relevant: false });
    expect(partyRewardInfo(empty, 'tag_out')).toEqual({ weightMult: NEUTRAL_REWARD_MULT, relevant: true });
  });

  it('never mutates the run', () => {
    const snapshot = JSON.stringify(run);
    partyRewardInfo(run, 'ember_pounce');
    expect(JSON.stringify(run)).toBe(snapshot);
  });

  it('handles a full party with mixed elements', () => {
    const mixed = partyOf('emberkit', 'tidepaw', 'mossling');
    expect(partyRewardInfo(mixed, 'ember_pounce')).toEqual({ weightMult: 3, relevant: true });
    expect(partyRewardInfo(mixed, 'ripple_jab')).toEqual({ weightMult: 3, relevant: true });
    expect(partyRewardInfo(mixed, 'tag_out')).toEqual({ weightMult: 1.25, relevant: true });
  });
});
