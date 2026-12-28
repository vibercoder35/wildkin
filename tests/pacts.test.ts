import { describe, expect, it } from 'vitest';
import {
  PACTS,
  PACT_IDS,
  describeActivePacts,
  getPactDef,
  isPactId,
  pactBattleGoldMultiplier,
  pactBurdenTotal,
  pactEnemyHpMultiplier,
  pactEnemyStartStrength,
  pactFirstTurnEnergyPenalty,
  pactRestHealPenalty,
  pactShopPriceMultiplier,
} from '../src/game/pacts';
import { MAX_PACTS } from '../src/game/types';
import type { PactBurdenType } from '../src/game/types';

const BURDEN_TYPES: PactBurdenType[] = [
  'enemyStartStrength',
  'restHealPenaltyPercent',
  'enemyHpPercent',
  'battleGoldPercent',
  'shopPricePercent',
  'firstTurnEnergyPenalty',
];

describe('Spire Pact definitions', () => {
  it('defines six unique pacts with complete text and valid payloads', () => {
    expect(PACTS).toHaveLength(6);
    expect(PACTS.length).toBeLessThanOrEqual(MAX_PACTS);
    expect(new Set(PACTS.map((pact) => pact.id)).size).toBe(PACTS.length);
    expect(PACT_IDS).toEqual(PACTS.map((pact) => pact.id));

    for (const pact of PACTS) {
      expect(pact.id).toMatch(/^[a-z][a-z0-9_]*$/);
      expect(isPactId(pact.id)).toBe(true);
      expect(getPactDef(pact.id)).toBe(pact);
      expect(pact.name.trim().length).toBeGreaterThan(0);
      expect(pact.description.trim().length).toBeGreaterThan(0);
      expect(pact.burdenLabel.trim().length).toBeGreaterThan(0);
      expect(pact.rewardLabel.trim().length).toBeGreaterThan(0);
      expect(pact.rewardText.trim().length).toBeGreaterThan(0);
      expect(pact.burdens.length).toBeGreaterThan(0);

      for (const burden of pact.burdens) {
        expect(BURDEN_TYPES).toContain(burden.type);
        expect(Number.isFinite(burden.amount)).toBe(true);
        expect(burden.amount).not.toBe(0);
      }

      switch (pact.reward.type) {
        case 'grantRelic':
          expect(pact.reward.rarities.length).toBeGreaterThan(0);
          for (const rarity of pact.reward.rarities) {
            expect(['common', 'uncommon', 'rare']).toContain(rarity);
          }
          break;
        case 'upgradeRandomCards':
          expect(pact.reward.count).toBeGreaterThan(0);
          break;
        case 'gold':
          expect(pact.reward.amount).toBeGreaterThan(0);
          break;
        case 'maxHpGain':
          expect(pact.reward.amount).toBeGreaterThan(0);
          break;
        case 'addRandomCard':
          expect(['common', 'uncommon', 'rare']).toContain(pact.reward.rarity);
          break;
      }
    }

    expect(getPactDef(null)).toBeNull();
    expect(getPactDef(undefined)).toBeNull();
    expect(getPactDef('unknown_pact')).toBeNull();
    expect(isPactId('unknown_pact')).toBe(false);
    expect(isPactId(null)).toBe(false);
    expect(isPactId(42)).toBe(false);
  });

  it('contains the intended burden amounts and rewards', () => {
    const byId = Object.fromEntries(PACTS.map((pact) => [pact.id, pact]));
    expect(byId.iron_toll.burdens).toEqual([{ type: 'enemyStartStrength', amount: 1 }]);
    expect(byId.iron_toll.reward).toEqual({ type: 'grantRelic', rarities: ['rare', 'uncommon'] });
    expect(byId.heavy_air.burdens).toEqual([{ type: 'restHealPenaltyPercent', amount: 10 }]);
    expect(byId.heavy_air.reward).toEqual({ type: 'upgradeRandomCards', count: 2 });
    expect(byId.brass_skies.burdens).toEqual([{ type: 'enemyHpPercent', amount: 15 }]);
    expect(byId.brass_skies.reward).toEqual({ type: 'gold', amount: 60 });
    expect(byId.closed_lantern.burdens).toEqual([{ type: 'battleGoldPercent', amount: -25 }]);
    expect(byId.closed_lantern.reward).toEqual({ type: 'maxHpGain', amount: 12 });
    expect(byId.long_shadow.burdens).toEqual([{ type: 'shopPricePercent', amount: 20 }]);
    expect(byId.long_shadow.reward).toEqual({ type: 'addRandomCard', rarity: 'rare' });
    expect(byId.empty_coffer.burdens).toEqual([{ type: 'firstTurnEnergyPenalty', amount: 1 }]);
    expect(byId.empty_coffer.reward).toEqual({ type: 'gold', amount: 80 });
  });
});

describe('Spire Pact modifier helpers', () => {
  it('returns neutral values with no pacts', () => {
    const empty = { pacts: [] };
    expect(describeActivePacts(empty)).toEqual([]);
    expect(describeActivePacts({})).toEqual([]);
    expect(pactEnemyStartStrength(empty)).toBe(0);
    expect(pactEnemyHpMultiplier(empty)).toBe(1);
    expect(pactRestHealPenalty(empty)).toBe(0);
    expect(pactBattleGoldMultiplier(empty)).toBe(1);
    expect(pactShopPriceMultiplier(empty)).toBe(1);
    expect(pactFirstTurnEnergyPenalty(empty)).toBe(0);
    expect(pactEnemyStartStrength({ pacts: undefined })).toBe(0);
  });

  it('applies each pact burden through its matching helper', () => {
    const active = (id: string) => ({ pacts: [id] });
    expect(pactEnemyStartStrength(active('iron_toll'))).toBe(1);
    expect(pactRestHealPenalty(active('heavy_air'))).toBeCloseTo(0.1);
    expect(pactEnemyHpMultiplier(active('brass_skies'))).toBeCloseTo(1.15);
    expect(pactBattleGoldMultiplier(active('closed_lantern'))).toBeCloseTo(0.75);
    expect(pactShopPriceMultiplier(active('long_shadow'))).toBeCloseTo(1.2);
    expect(pactFirstTurnEnergyPenalty(active('empty_coffer'))).toBe(1);
    expect(describeActivePacts(active('iron_toll'))).toEqual(['Iron Toll']);
  });

  it('stacks burdens across several active pacts', () => {
    const run = {
      pacts: ['iron_toll', 'heavy_air', 'brass_skies', 'closed_lantern', 'long_shadow', 'empty_coffer'],
    };
    expect(describeActivePacts(run)).toEqual([
      'Iron Toll',
      'Heavy Air',
      'Brass Skies',
      'Closed Lantern',
      'Long Shadow',
      'Empty Coffer',
    ]);
    expect(pactEnemyStartStrength(run)).toBe(1);
    expect(pactRestHealPenalty(run)).toBeCloseTo(0.1);
    expect(pactEnemyHpMultiplier(run)).toBeCloseTo(1.15);
    expect(pactBattleGoldMultiplier(run)).toBeCloseTo(0.75);
    expect(pactShopPriceMultiplier(run)).toBeCloseTo(1.2);
    expect(pactFirstTurnEnergyPenalty(run)).toBe(1);

    for (const type of BURDEN_TYPES) {
      const expected = PACTS.flatMap((pact) => pact.burdens)
        .filter((burden) => burden.type === type)
        .reduce((sum, burden) => sum + burden.amount, 0);
      expect(pactBurdenTotal(run, type)).toBeCloseTo(expected);
    }
  });

  it('ignores unknown and duplicate pact ids safely', () => {
    const run = {
      pacts: ['iron_toll', 'iron_toll', 'not_a_pact', '', 'heavy_air', 'iron_toll'],
    };
    expect(describeActivePacts(run)).toEqual(['Iron Toll', 'Heavy Air']);
    expect(pactEnemyStartStrength(run)).toBe(1);
    expect(pactRestHealPenalty(run)).toBeCloseTo(0.1);
    expect(pactEnemyHpMultiplier(run)).toBe(1);
    expect(pactBattleGoldMultiplier(run)).toBe(1);
    expect(pactShopPriceMultiplier(run)).toBe(1);
    expect(pactFirstTurnEnergyPenalty(run)).toBe(0);

    const onlyUnknown = { pacts: ['not_a_pact', 'also_unknown'] };
    expect(describeActivePacts(onlyUnknown)).toEqual([]);
    expect(pactBurdenTotal(onlyUnknown, 'enemyStartStrength')).toBe(0);
    expect(pactEnemyStartStrength({ pacts: null as unknown as string[] })).toBe(0);
  });
});
