import { describe, expect, it } from 'vitest';
import { CARDS } from '../src/data/cards';
import { MONSTERS, STARTER_IDS } from '../src/data/monsters';
import { analyzeDeck } from '../src/game/deckCheck';
import type { CardDef, CardInstance } from '../src/game/types';

function card(cardId: string, uid: string, upgraded = false, upgradePath?: 'a' | 'b'): CardInstance {
  return upgradePath ? { uid, cardId, upgraded, upgradePath } : { uid, cardId, upgraded };
}

function starterDeck(starterId: string): CardInstance[] {
  const deck: CardInstance[] = [];
  let index = 0;
  for (const entry of MONSTERS[starterId].starterDeck) {
    for (let copy = 0; copy < entry.copies; copy += 1) {
      deck.push(card(entry.cardId, `${starterId}-${index}`));
      index += 1;
    }
  }
  return deck;
}

/** Add a temporary card definition for a test and always remove it afterwards. */
function withTempCard<T>(id: string, def: CardDef, run: () => T): T {
  const table = CARDS as Record<string, CardDef>;
  const hadCard = Object.prototype.hasOwnProperty.call(table, id);
  const previous = table[id];
  table[id] = def;
  try {
    return run();
  } finally {
    if (hadCard) table[id] = previous;
    else delete table[id];
  }
}

const heavySkill: CardDef = {
  id: 'test_heavy_skill',
  name: 'Test Heavy Skill',
  element: 'none',
  type: 'skill',
  rarity: 'special',
  cost: 4,
  effects: { draw: 1 },
  text: 'Test only.',
  art: 'guard',
};

describe('analyzeDeck', () => {
  it('returns an empty summary for an empty deck', () => {
    const result = analyzeDeck([]);
    expect(result.total).toBe(0);
    expect(result.curve).toEqual([
      { cost: 0, label: '0 Energy', count: 0 },
      { cost: 1, label: '1 Energy', count: 0 },
      { cost: 2, label: '2 Energy', count: 0 },
      { cost: 3, label: '3 Energy', count: 0 },
    ]);
    expect(result.attacks).toBe(0);
    expect(result.skills).toBe(0);
    expect(result.powers).toBe(0);
    expect(result.other).toBe(0);
    expect(result.blockCards).toBe(0);
    expect(result.totalBlock).toBe(0);
    expect(result.upgraded).toBe(0);
    expect(result.hints).toEqual([]);
  });

  it('reads every starter deck as balanced', () => {
    for (const starterId of STARTER_IDS) {
      const result = analyzeDeck(starterDeck(starterId));
      expect(result.total, starterId).toBe(9);
      expect(result.attacks, starterId).toBe(3);
      expect(result.curve.map((bucket) => bucket.count), starterId).toEqual([1, 8, 0, 0]);
      expect(result.blockCards, starterId).toBeGreaterThanOrEqual(3);
      expect(result.totalBlock, starterId).toBeGreaterThanOrEqual(12);
      expect(result.upgraded, starterId).toBe(0);
      expect(result.attacks + result.skills + result.powers + result.other, starterId).toBe(result.total);
      expect(result.hints, starterId).toEqual([
        `Looks balanced: ${result.blockCards} Block cards and a healthy mix of cards.`,
      ]);
    }
  });

  it('uses upgraded stats and alternate upgrade paths for costs and Block', () => {
    const deck = [
      card('cinder_guard', 'a1'),
      card('cinder_guard', 'a2', true, 'a'),
      card('cinder_guard', 'a3', true, 'b'),
      card('ember_pounce', 'a4', true, 'b'),
      card('cocoon', 'a5'),
      card('cocoon', 'a6', true, 'a'),
      card('capture_orb', 'a7'),
      card('overcharge', 'a8'),
    ];
    const result = analyzeDeck(deck);
    expect(result.total).toBe(8);
    expect(result.curve.map((bucket) => bucket.count)).toEqual([4, 4, 0, 0]);
    expect(result.attacks).toBe(1);
    expect(result.skills).toBe(3);
    expect(result.powers).toBe(3);
    expect(result.other).toBe(1);
    // Cinder Guard 5, classic+ 8, Fleet+ 4, Cocoon 6, Cocoon+ 6.
    expect(result.blockCards).toBe(5);
    expect(result.totalBlock).toBe(29);
    expect(result.upgraded).toBe(4);
    expect(result.hints).toEqual(['Looks balanced: 5 Block cards and a healthy mix of cards.']);
  });

  it('adds a 4+ Energy bucket only when a card costs 4 or more', () => {
    withTempCard('test_heavy_skill', heavySkill, () => {
      const result = analyzeDeck([
        card('test_heavy_skill', 'h1'),
        card('test_heavy_skill', 'h2', true, 'a'),
        card('ember_pounce', 'h3'),
      ]);
      expect(result.curve).toHaveLength(5);
      expect(result.curve[4]).toEqual({ cost: 4, label: '4+ Energy', count: 2 });
      expect(result.curve.slice(0, 4).map((bucket) => bucket.count)).toEqual([0, 1, 0, 0]);
      expect(result.skills).toBe(2);
    });
    const plain = analyzeDeck([card('ember_pounce', 'h1')]);
    expect(plain.curve).toHaveLength(4);
    expect(plain.curve.some((bucket) => bucket.cost === 4)).toBe(false);
  });

  it('ignores unknown card ids without crashing', () => {
    const result = analyzeDeck([card('ember_pounce', 'u1'), card('not_a_real_card', 'u2')]);
    expect(result.total).toBe(2);
    expect(result.attacks).toBe(1);
    expect(result.curve.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(1);
  });

  it('points out a deck with no Block cards', () => {
    const deck = [
      ...Array.from({ length: 6 }, (_, i) => card('ember_pounce', `b${i}`)),
      card('overcharge', 'b6'),
      card('overcharge', 'b7'),
      card('capture_orb', 'b8'),
    ];
    const result = analyzeDeck(deck);
    expect(result.blockCards).toBe(0);
    expect(result.totalBlock).toBe(0);
    expect(result.hints).toEqual([
      'No Block cards yet. Block stops enemy attacks; look for Block cards at rewards and shops.',
    ]);
  });

  it('points out few Block cards in a larger deck', () => {
    const oneBlock = [card('cinder_guard', 'c0'), ...Array.from({ length: 11 }, (_, i) => card('ember_pounce', `c${i + 1}`))];
    expect(analyzeDeck(oneBlock).hints[0]).toBe(
      'Only 1 Block card for 12 cards. More Block can help on harder floors.',
    );

    const twoOfFourteen = [
      card('cinder_guard', 'd0', false),
      card('cinder_guard', 'd1', false),
      ...Array.from({ length: 12 }, (_, i) => card('ember_pounce', `d${i + 2}`)),
    ];
    expect(analyzeDeck(twoOfFourteen).hints[0]).toBe(
      'Only 2 Block cards for 14 cards. More Block can help on harder floors.',
    );

    const twoOfTen = [
      card('cinder_guard', 'e0'),
      card('cinder_guard', 'e1'),
      ...Array.from({ length: 8 }, (_, i) => card('ember_pounce', `e${i + 2}`, true)),
    ];
    expect(analyzeDeck(twoOfTen).hints.some((hint) => hint.startsWith('Only'))).toBe(false);
  });

  it('points out a deck with no Attack cards', () => {
    const deck = [
      ...Array.from({ length: 6 }, (_, i) => card('cinder_guard', `f${i}`)),
      card('tag_out', 'f6'),
      card('tag_out', 'f7'),
      card('cocoon', 'f8'),
      card('cocoon', 'f9'),
    ];
    const result = analyzeDeck(deck);
    expect(result.attacks).toBe(0);
    expect(result.hints).toEqual([
      'No Attack cards yet. You need attacks to win battles.',
      'No upgraded cards yet. Rest sites can upgrade a card.',
    ]);
  });

  it('points out a deck heavy on 2+ Energy cards, with sensible thresholds', () => {
    const fill = (searCount: number, guardCount: number, pounceCount: number) => [
      ...Array.from({ length: searCount }, (_, i) => card('sear', `g1-${i}`)),
      ...Array.from({ length: guardCount }, (_, i) => card('cinder_guard', `g2-${i}`)),
      ...Array.from({ length: pounceCount }, (_, i) => card('ember_pounce', `g3-${i}`)),
    ];
    const heavy = analyzeDeck(fill(4, 4, 2));
    expect(heavy.hints).toEqual([
      'Many cards cost 2 or more Energy. You get 3 Energy each turn, so cheap cards help you play more.',
      'No upgraded cards yet. Rest sites can upgrade a card.',
    ]);

    // 3 of 10 cards cost 2 Energy: under the 40% share, so no Energy hint.
    const lighter = analyzeDeck(fill(3, 5, 2));
    expect(lighter.hints.some((hint) => hint.startsWith('Many cards cost'))).toBe(false);

    // 2 of 5 is 40%, but fewer than 3 cards: no Energy hint.
    const small = analyzeDeck([
      card('sear', 's1'),
      card('sear', 's2'),
      card('cinder_guard', 's3'),
      card('cinder_guard', 's4'),
      card('ember_pounce', 's5'),
    ]);
    expect(small.hints.some((hint) => hint.startsWith('Many cards cost'))).toBe(false);
  });

  it('points out decks of 10+ cards with no upgrades, and stays quiet for smaller decks', () => {
    const base = [
      ...Array.from({ length: 6 }, (_, i) => card('ember_pounce', `i${i}`)),
      ...Array.from({ length: 4 }, (_, i) => card('cinder_guard', `i${i + 6}`, false)),
    ];
    expect(analyzeDeck(base).hints).toEqual(['No upgraded cards yet. Rest sites can upgrade a card.']);

    const upgraded = base.map((entry, index) => (index === 0 ? { ...entry, upgraded: true } : entry));
    expect(analyzeDeck(upgraded).hints).toEqual(['Looks balanced: 4 Block cards and a healthy mix of cards.']);

    const small = [
      ...Array.from({ length: 6 }, (_, i) => card('ember_pounce', `j${i}`)),
      card('cinder_guard', 'j6'),
    ];
    expect(analyzeDeck(small).hints.some((hint) => hint.includes('upgraded'))).toBe(false);
  });

  it('keeps at most three hints, starting with Block and attacks', () => {
    withTempCard('test_heavy_skill', heavySkill, () => {
      const deck = [
        ...Array.from({ length: 4 }, (_, i) => card('test_heavy_skill', `k${i}`)),
        ...Array.from({ length: 3 }, (_, i) => card('overcharge', `k${i + 4}`)),
        ...Array.from({ length: 3 }, (_, i) => card('capture_orb', `k${i + 7}`)),
      ];
      const result = analyzeDeck(deck);
      expect(result.total).toBe(10);
      expect(result.blockCards).toBe(0);
      expect(result.attacks).toBe(0);
      expect(result.hints).toHaveLength(3);
      expect(result.hints[0]).toMatch(/^No Block cards yet\./);
      expect(result.hints[1]).toMatch(/^No Attack cards yet\./);
      expect(result.hints[2]).toMatch(/^Many cards cost 2 or more Energy\./);
      expect(result.hints.some((hint) => hint.includes('No upgraded cards'))).toBe(false);
    });
  });
});
