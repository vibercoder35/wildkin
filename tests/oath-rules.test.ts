import { describe, expect, it } from 'vitest';
import { MONSTERS } from '../src/data/monsters';
import { PACT_IDS } from '../src/game/pacts';
import {
  OATH_EXTRA_TRAIT_POOL,
  OATH_RULES,
  oathExtraWardenTrait,
  oathRewardCardChoices,
  oathShopStockCounts,
  oathStartPactId,
  oathStartsRandomPact,
  oathWardenEnrageThreshold,
} from '../src/game/oath';
import { BOSS_IDS } from '../src/data/monsters';

describe('Oath rule rank helpers', () => {
  it('defines ten stacking rules with matching ranks and names', () => {
    expect(OATH_RULES).toHaveLength(10);
    expect(OATH_RULES.slice(5).map((rule) => rule.name)).toEqual([
      'Lean Pickings',
      'Old Debts',
      'Sparse Shelves',
      'Quick Wrath',
      'Twin Crowns',
    ]);
    for (const rule of OATH_RULES) {
      expect(rule.rank).toBeGreaterThanOrEqual(1);
      expect(rule.rank).toBeLessThanOrEqual(10);
      expect(rule.name.length).toBeGreaterThan(0);
      expect(rule.description.length).toBeGreaterThan(10);
    }
  });

  it('lowers card reward choices from rank 6 on', () => {
    for (let rank = 0; rank <= 5; rank += 1) expect(oathRewardCardChoices(rank)).toBe(3);
    for (const rank of [6, 7, 8, 9, 10, 99]) expect(oathRewardCardChoices(rank)).toBe(2);
  });

  it('starts Oath VII climbs with a deterministic random Spire Pact burden', () => {
    for (let rank = 0; rank <= 6; rank += 1) expect(oathStartsRandomPact(rank)).toBe(false);
    for (const rank of [7, 8, 9, 10]) expect(oathStartsRandomPact(rank)).toBe(true);

    for (let seed = 0; seed < 20; seed += 1) {
      expect(oathStartPactId(seed, 6)).toBeNull();
      const id = oathStartPactId(seed, 7);
      expect(id).not.toBeNull();
      expect(PACT_IDS).toContain(id);
      expect(oathStartPactId(seed, 7)).toBe(id);
    }
    const seen = new Set<string | null>();
    for (let seed = 0; seed < 80; seed += 1) seen.add(oathStartPactId(seed, 7));
    expect(seen.size).toBeGreaterThan(1);
  });

  it('reduces shop stock from rank 8 on', () => {
    for (let rank = 0; rank <= 7; rank += 1) {
      expect(oathShopStockCounts(rank)).toEqual({ relics: 3, cards: 2 });
    }
    for (const rank of [8, 9, 10, 99]) {
      expect(oathShopStockCounts(rank)).toEqual({ relics: 2, cards: 1 });
    }
  });

  it('raises the Warden enrage line to 65% at rank 9 and above', () => {
    for (let rank = 0; rank <= 8; rank += 1) expect(oathWardenEnrageThreshold(rank)).toBe(0.5);
    for (const rank of [9, 10, 42]) expect(oathWardenEnrageThreshold(rank)).toBe(0.65);
  });

  it('lends an elite habit to the Warden only at rank 10', () => {
    expect(OATH_EXTRA_TRAIT_POOL).toHaveLength(6);
    for (const id of OATH_EXTRA_TRAIT_POOL) {
      expect(MONSTERS[id]).toBeDefined();
      expect(BOSS_IDS).not.toContain(id);
    }
    for (const bossId of BOSS_IDS) {
      for (const seed of [0, 1, 7, 42, 999]) {
        expect(oathExtraWardenTrait(9, seed, bossId)).toBeNull();
        const trait = oathExtraWardenTrait(10, seed, bossId);
        expect(trait).not.toBeNull();
        expect(OATH_EXTRA_TRAIT_POOL).toContain(trait);
        expect(trait).not.toBe(bossId);
        expect(oathExtraWardenTrait(10, seed, bossId)).toBe(trait);
      }
    }
    const seen = new Set<string | null>();
    for (let seed = 0; seed < 80; seed += 1) seen.add(oathExtraWardenTrait(10, seed, 'gloomstag'));
    expect(seen.size).toBeGreaterThan(1);
  });
});
