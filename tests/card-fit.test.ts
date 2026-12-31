import { describe, expect, it } from 'vitest';
import { CARDS } from '../src/data/cards';
import {
  getCardFitNote,
  getCardHelperInfo,
  getCardTags,
  getOwnedCopyCount,
  getUpgradePreview,
} from '../src/game/cardFit';
import type { CardInstance, MonsterInstance, RunState } from '../src/game/types';

function mon(speciesId: string): MonsterInstance {
  return { uid: `m-${speciesId}`, speciesId, hp: 30, maxHp: 30 };
}

function card(cardId: string, uid: string): CardInstance {
  return { uid, cardId, upgraded: false };
}

function runWith(party: string[], reserve: string[], deck: string[] = []): Pick<RunState, 'deck' | 'party' | 'reserve'> {
  return {
    deck: deck.map((cardId, index) => card(cardId, `c-${index}`)),
    party: party.map(mon),
    reserve: reserve.map(mon),
  };
}

describe('getOwnedCopyCount', () => {
  it('counts matching copies in the deck', () => {
    const deck = ['ember_pounce', 'cinder_guard', 'ember_pounce', 'tag_out'].map((id, index) => card(id, `c-${index}`));
    expect(getOwnedCopyCount(deck, 'ember_pounce')).toBe(2);
    expect(getOwnedCopyCount(deck, 'cinder_guard')).toBe(1);
    expect(getOwnedCopyCount(deck, 'tandem_strike')).toBe(0);
    expect(getOwnedCopyCount([], 'ember_pounce')).toBe(0);
  });
});

describe('getCardTags', () => {
  it('derives role and synergy tags from effects, capped to four', () => {
    expect(getCardTags('tag_out')).toEqual(['Switch', 'Block']);
    expect(getCardTags('capture_orb')).toEqual(['Capture']);
    expect(getCardTags('blaze_rush')).toEqual(['Burn']);
    expect(getCardTags('spore_burst')).toEqual(['Weak', 'Vulnerable']);
    expect(getCardTags('static_nip')).toEqual(['Multi-hit']);
    expect(getCardTags('deep_roots')).toEqual(['Strength', 'Block']);
    expect(getCardTags('refresh_tide')).toEqual(['Block', 'Draw', 'Heal']);
    expect(getCardTags('relay_dash')).toEqual(['Switch', 'Block', 'Energy']);
    expect(getCardTags('cinder_guard')).toEqual(['Block']);
    expect(getCardTags('ember_pounce')).toEqual(['Attack']);
  });

  it('tags every card and keeps the list short', () => {
    for (const cardId of Object.keys(CARDS)) {
      const tags = getCardTags(cardId);
      expect(tags.length, cardId).toBeGreaterThanOrEqual(1);
      expect(tags.length, cardId).toBeLessThanOrEqual(4);
      expect(new Set(tags).size, cardId).toBe(tags.length);
      for (const tag of tags) expect(tag.length, cardId).toBeGreaterThan(0);
    }
  });

  it('uses upgraded effects when previewing upgrades', () => {
    // Tag Out+ switches and gives more Block (still the same two tags).
    expect(getCardTags('tag_out', true)).toEqual(['Switch', 'Block']);
  });
});

describe('getCardFitNote', () => {
  it('names a party species match', () => {
    const note = getCardFitNote(runWith(['emberkit', 'tidepaw'], []), 'ember_pounce');
    expect(note).toEqual({ kind: 'species', label: 'Fits Emberkit', detail: 'Matches Emberkit in your party.' });
  });

  it('names a reserve species match', () => {
    const note = getCardFitNote(runWith(['tidepaw'], ['emberkit']), 'cinder_guard');
    expect(note.kind).toBe('species');
    expect(note.label).toBe('Fits Emberkit');
    expect(note.detail).toContain('bench');
  });

  it('names an element match when no species matches', () => {
    const note = getCardFitNote(runWith(['tidepaw'], []), 'bubble_bop');
    expect(note.kind).toBe('element');
    expect(note.label).toBe('Fits Water');
    expect(note.detail).toContain('Water');
  });

  it('uses a bench element match before falling back to neutral', () => {
    const note = getCardFitNote(runWith(['emberkit'], ['tidepaw']), 'bubble_bop');
    expect(note.kind).toBe('element');
    expect(note.label).toBe('Fits Water');
    expect(note.detail).toContain('bench');
  });

  it('reports neutral cards and unmatched cards', () => {
    expect(getCardFitNote(runWith(['emberkit'], []), 'tag_out')).toEqual({
      kind: 'neutral',
      label: 'Neutral',
      detail: 'Neutral card. Fits any party.',
    });
    const unmatched = getCardFitNote(runWith(['emberkit'], []), 'ripple_jab');
    expect(unmatched.kind).toBe('neutral');
    expect(unmatched.label).toBe('Neutral');
    expect(unmatched.detail).toContain('No party match');
  });

  it('handles an empty party safely', () => {
    const note = getCardFitNote(runWith([], []), 'ember_pounce');
    expect(note.kind).toBe('neutral');
  });
});

describe('getUpgradePreview', () => {
  it('summarizes the classic upgrade', () => {
    const preview = getUpgradePreview('ember_pounce');
    expect(preview.name).toBe('Ember Pounce+');
    expect(preview.cost).toBe(1);
    expect(preview.costChange).toBe(0);
    expect(preview.text).toContain('10');
  });

  it('reports a lower upgraded cost', () => {
    const preview = getUpgradePreview('capture_orb');
    expect(preview.cost).toBe(0);
    expect(preview.costChange).toBe(-1);
  });
});

describe('getCardHelperInfo', () => {
  it('combines owned count, tags and fit', () => {
    const info = getCardHelperInfo(runWith(['emberkit'], [], ['ember_pounce']), 'ember_pounce');
    expect(info.owned).toBe(1);
    expect(info.isNew).toBe(false);
    expect(info.ownedLabel).toBe('Owned ×1');
    expect(info.tags).toEqual(['Attack']);
    expect(info.fit.kind).toBe('species');

    const fresh = getCardHelperInfo(runWith(['emberkit'], []), 'ripple_jab');
    expect(fresh.isNew).toBe(true);
    expect(fresh.ownedLabel).toBe('New');
    expect(fresh.fit.kind).toBe('neutral');
  });
});
