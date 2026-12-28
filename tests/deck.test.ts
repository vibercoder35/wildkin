import { describe, expect, it } from 'vitest';
import { CARDS } from '../src/data/cards';
import {
  createDefaultDeckFilters,
  DECK_TYPE_OPTIONS,
  DECK_UPGRADE_OPTIONS,
  deckGroupKey,
  DEFAULT_DECK_FILTERS,
  filterDeckGroups,
  groupDeck,
  hasActiveDeckFilters,
  matchesDeckFilters,
  reviewDeck,
  type DeckFilters,
} from '../src/game/deck';
import { getCardStats } from '../src/game/rules';
import type { CardInstance } from '../src/game/types';

function card(cardId: string, uid: string, upgraded = false): CardInstance {
  return { uid, cardId, upgraded };
}

const filters = (patch: Partial<DeckFilters> = {}): DeckFilters => ({
  ...DEFAULT_DECK_FILTERS,
  ...patch,
});

describe('deck grouping', () => {
  it('groups identical copies by card id and upgrade state', () => {
    const deck = [
      card('ember_pounce', 'a1'),
      card('ember_pounce', 'a2'),
      card('ember_pounce', 'a3', true),
      card('ember_pounce', 'a4', true),
      card('tag_out', 'b1'),
    ];
    const groups = groupDeck(deck);

    expect(groups).toHaveLength(3);
    const base = groups.find((group) => group.cardId === 'ember_pounce' && !group.upgraded);
    const upgraded = groups.find((group) => group.cardId === 'ember_pounce' && group.upgraded);
    expect(base).toMatchObject({
      key: 'ember_pounce:base',
      count: 2,
      uids: ['a1', 'a2'],
      representative: deck[0],
      stats: { name: 'Ember Pounce', cost: 1, text: 'Deal 7 damage.' },
    });
    expect(upgraded).toMatchObject({
      key: 'ember_pounce:upgraded',
      count: 2,
      uids: ['a3', 'a4'],
      representative: deck[2],
      stats: { name: 'Ember Pounce+', cost: 1, text: 'Deal 10 damage.' },
    });
    expect(base?.def).toBe(CARDS.ember_pounce);
  });

  it('does not mutate the input deck and keeps first-seen representative uid order', () => {
    const deck = [card('tag_out', 'z9'), card('tag_out', 'a1'), card('tag_out', 'm5')];
    const snapshot = structuredClone(deck);
    const groups = groupDeck(deck);
    expect(deck).toEqual(snapshot);
    expect(groups[0].uids).toEqual(['z9', 'a1', 'm5']);
    expect(groups[0].representative.uid).toBe('z9');
    expect(groups[0].count).toBe(3);
  });

  it('sorts groups by cost, then card name, then base before upgraded', () => {
    const deck = [
      card('cinder_guard', 'c1'), // cost 1, Cinder Guard
      card('ember_pounce', 'e1'), // cost 1, Ember Pounce
      card('ember_pounce', 'e2', true),
      card('tag_out', 't1'), // cost 0
      card('capture_orb', 'o1'), // cost 1, Capture Orb
      card('deep_roots', 'd1'), // cost 1 power
    ];
    const groups = groupDeck(deck);
    expect(groups.map((group) => group.stats.name)).toEqual([
      'Tag Out',
      'Capture Orb',
      'Cinder Guard',
      'Deep Roots',
      'Ember Pounce',
      'Ember Pounce+',
    ]);
  });

  it('handles an empty deck', () => {
    expect(groupDeck([])).toEqual([]);
    expect(reviewDeck([])).toEqual([]);
  });

  it('uses a distinct key for base and upgraded copies of the same card', () => {
    expect(deckGroupKey(card('tag_out', '1'))).toBe('tag_out:base');
    expect(deckGroupKey(card('tag_out', '1', true))).toBe('tag_out:upgraded');
    expect(deckGroupKey(card('tag_out', '1'))).not.toBe(deckGroupKey(card('tag_out', '2', true)));
  });
});

describe('deck filtering', () => {
  const deck = [
    card('capture_orb', 'orb1', true), // capture, none, upgraded
    card('tag_out', 'tag1'), // skill, none, base
    card('tag_out', 'tag2'), // skill, none, base
    card('ember_pounce', 'fire1'), // attack, fire, base
    card('cinder_guard', 'fire2', true), // skill, fire, upgraded
    card('deep_roots', 'grass1'), // power, grass, base
    card('static_nip', 'elec1'), // attack, electric, base
    card('ripple_jab', 'water1', true), // attack, water, upgraded
  ];

  it('defaults to showing every group', () => {
    expect(hasActiveDeckFilters(DEFAULT_DECK_FILTERS)).toBe(false);
    expect(hasActiveDeckFilters(createDefaultDeckFilters())).toBe(false);
    const groups = groupDeck(deck);
    expect(filterDeckGroups(groups, DEFAULT_DECK_FILTERS)).toEqual(groups);
  });

  it('filters by card type', () => {
    const all = groupDeck(deck);
    expect(reviewDeck(deck, filters({ type: 'attack' })).map((group) => group.cardId)).toEqual([
      'ember_pounce',
      'ripple_jab',
      'static_nip',
    ]);
    expect(reviewDeck(deck, filters({ type: 'skill' })).map((group) => group.key)).toEqual([
      'tag_out:base',
      'cinder_guard:upgraded',
    ]);
    expect(reviewDeck(deck, filters({ type: 'power' })).map((group) => group.cardId)).toEqual(['deep_roots']);
    expect(reviewDeck(deck, filters({ type: 'capture' })).map((group) => group.cardId)).toEqual(['capture_orb']);
    expect(DECK_TYPE_OPTIONS.map((option) => option.value)).toEqual(['all', 'attack', 'skill', 'power', 'capture']);
    // Filtering returns a fresh list and leaves the grouped input intact.
    expect(filterDeckGroups(all, filters({ type: 'power' }))).toHaveLength(1);
    expect(all).toHaveLength(7);
  });

  it('filters by element, including neutral cards', () => {
    expect(reviewDeck(deck, filters({ element: 'fire' })).map((group) => group.cardId)).toEqual([
      'cinder_guard',
      'ember_pounce',
    ]);
    expect(reviewDeck(deck, filters({ element: 'water' })).map((group) => group.cardId)).toEqual(['ripple_jab']);
    expect(reviewDeck(deck, filters({ element: 'grass' })).map((group) => group.cardId)).toEqual(['deep_roots']);
    expect(reviewDeck(deck, filters({ element: 'electric' })).map((group) => group.cardId)).toEqual(['static_nip']);
    expect(reviewDeck(deck, filters({ element: 'none' })).map((group) => group.key)).toEqual([
      'capture_orb:upgraded',
      'tag_out:base',
    ]);
  });

  it('filters by upgrade state', () => {
    expect(DECK_UPGRADE_OPTIONS.map((option) => option.value)).toEqual(['all', 'base', 'upgraded']);
    expect(reviewDeck(deck, filters({ upgraded: 'base' })).map((group) => group.key)).toEqual([
      'tag_out:base',
      'deep_roots:base',
      'ember_pounce:base',
      'static_nip:base',
    ]);
    expect(reviewDeck(deck, filters({ upgraded: 'upgraded' })).map((group) => group.key)).toEqual([
      'capture_orb:upgraded',
      'cinder_guard:upgraded',
      'ripple_jab:upgraded',
    ]);
  });

  it('combines type, element, and upgrade filters', () => {
    const result = reviewDeck(deck, filters({ type: 'skill', element: 'fire', upgraded: 'upgraded' }));
    expect(result.map((group) => group.key)).toEqual(['cinder_guard:upgraded']);
    expect(result[0].count).toBe(1);

    // Counts still reflect every copy when a matched group has duplicates.
    const baseSkills = reviewDeck(deck, filters({ type: 'skill', element: 'none', upgraded: 'base' }));
    expect(baseSkills).toHaveLength(1);
    expect(baseSkills[0].count).toBe(2);
    expect(baseSkills[0].uids).toEqual(['tag1', 'tag2']);

    expect(reviewDeck(deck, filters({ type: 'power', element: 'fire' }))).toEqual([]);
    expect(reviewDeck(deck, filters({ type: 'capture', upgraded: 'base' }))).toEqual([]);
  });

  it('reports active filters for any non-default value', () => {
    expect(hasActiveDeckFilters(filters({ type: 'attack' }))).toBe(true);
    expect(hasActiveDeckFilters(filters({ element: 'none' }))).toBe(true);
    expect(hasActiveDeckFilters(filters({ upgraded: 'upgraded' }))).toBe(true);
    expect(hasActiveDeckFilters(createDefaultDeckFilters())).toBe(false);
    expect(createDefaultDeckFilters()).not.toBe(DEFAULT_DECK_FILTERS);
  });

  it('matchesDeckFilters agrees with filterDeckGroups', () => {
    for (const group of groupDeck(deck)) {
      const active = filters({ type: 'attack', element: 'electric', upgraded: 'base' });
      expect(matchesDeckFilters(group, active)).toBe(group.cardId === 'static_nip');
    }
  });
});

describe('upgrade preview data', () => {
  it('exposes the upgraded stats separately from base stats without changing instances', () => {
    const inst = card('ember_pounce', 'e1');
    const base = getCardStats(CARDS[inst.cardId], false);
    const upgraded = getCardStats(CARDS[inst.cardId], true);
    expect(base.text).toBe('Deal 7 damage.');
    expect(upgraded.text).toBe('Deal 10 damage.');
    expect(upgraded.name).toBe('Ember Pounce+');
    expect(inst.upgraded).toBe(false);
  });
});
