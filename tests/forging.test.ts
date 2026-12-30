import { describe, expect, it } from 'vitest';
import {
  ALL_RELIC_IDS,
  FORGED_RELIC_IDS,
  RELICS,
  RELIC_IDS,
} from '../src/data/relics';
import {
  FORGE_RECIPES,
  FORGE_RECIPE_IDS,
  canForgeRecipe,
  getForgeRecipe,
  getForgeableRecipeIds,
  getForgedRelicIds,
  getMissingIngredients,
  getRecipeIngredients,
  isForgeRecipeId,
  isForgedRelicId,
} from '../src/game/forging';
import type { RunState } from '../src/game/types';

const runWith = (relics: string[], forgeUsed = false): Pick<RunState, 'relics' | 'forgeUsed'> => ({
  relics,
  forgeUsed,
});

describe('forged held items data', () => {
  it('keeps the base 24 items separate from the 5 forged items', () => {
    expect(RELIC_IDS).toHaveLength(24);
    expect(FORGED_RELIC_IDS).toHaveLength(5);
    expect(ALL_RELIC_IDS).toHaveLength(29);
    expect(new Set(ALL_RELIC_IDS).size).toBe(29);
    expect([...ALL_RELIC_IDS].sort()).toEqual(Object.keys(RELICS).sort());
    for (const id of FORGED_RELIC_IDS) {
      expect(RELIC_IDS).not.toContain(id);
      expect(RELICS[id]).toBeDefined();
    }
    expect(FORGED_RELIC_IDS.sort()).toEqual(
      ['cinder_crown', 'hearth_pearl', 'ironbark_heart', 'storm_lantern', 'tidal_bloom'].sort(),
    );
  });

  it('defines forged effects and bonus effects that match their descriptions', () => {
    expect(RELICS.cinder_crown).toMatchObject({
      name: 'Cinder Crown',
      rarity: 'rare',
      price: 0,
      effect: { type: 'elementDamage', element: 'fire', amount: 4 },
      bonusEffects: [{ type: 'burnBonus', amount: 3 }],
    });
    expect(RELICS.cinder_crown.description).toContain('+4');
    expect(RELICS.cinder_crown.description).toContain('3 more Burn');

    expect(RELICS.tidal_bloom).toMatchObject({
      name: 'Tidal Bloom',
      rarity: 'rare',
      price: 0,
      effect: { type: 'elementDamage', element: 'water', amount: 4 },
      bonusEffects: [{ type: 'postBattleHeal', amount: 8 }],
    });
    expect(RELICS.tidal_bloom.description).toContain('+4');
    expect(RELICS.tidal_bloom.description).toContain('8 HP');

    expect(RELICS.ironbark_heart).toMatchObject({
      name: 'Ironbark Heart',
      rarity: 'rare',
      price: 0,
      effect: { type: 'elementDamage', element: 'grass', amount: 4 },
      bonusEffects: [{ type: 'startBlock', amount: 10 }],
    });
    expect(RELICS.ironbark_heart.description).toContain('+4');
    expect(RELICS.ironbark_heart.description).toContain('10 Block');

    expect(RELICS.storm_lantern).toMatchObject({
      name: 'Storm Lantern',
      rarity: 'rare',
      price: 0,
      effect: { type: 'elementDamage', element: 'electric', amount: 4 },
      bonusEffects: [{ type: 'turn1Energy', amount: 1 }],
    });
    expect(RELICS.storm_lantern.description).toContain('+4');
    expect(RELICS.storm_lantern.description).toContain('1 extra Energy');

    expect(RELICS.hearth_pearl).toMatchObject({
      name: 'Hearth Pearl',
      rarity: 'rare',
      price: 0,
      effect: { type: 'restHealBonusPercent', amount: 15 },
      bonusEffects: [{ type: 'maxHp', amount: 14 }],
    });
    expect(RELICS.hearth_pearl.description).toContain('15%');
    expect(RELICS.hearth_pearl.description).toContain('+14 max HP');
    expect(RELICS.hearth_pearl.description).toContain('heals 14 HP');
  });

  it('gives every forged item at least two passive effects', () => {
    for (const id of FORGED_RELIC_IDS) {
      const def = RELICS[id];
      expect(def.name.length).toBeGreaterThan(0);
      expect(def.flavor.length).toBeGreaterThan(0);
      expect(def.description.length).toBeGreaterThan(0);
      expect(def.bonusEffects?.length ?? 0).toBeGreaterThan(0);
    }
  });
});

describe('forge recipes', () => {
  it('has five unique, valid recipes using base ingredients', () => {
    expect(FORGE_RECIPES).toHaveLength(5);
    expect(FORGE_RECIPE_IDS).toHaveLength(5);
    expect(new Set(FORGE_RECIPE_IDS).size).toBe(5);
    for (const recipe of FORGE_RECIPES) {
      expect(recipe.id.length).toBeGreaterThan(0);
      expect(recipe.name.length).toBeGreaterThan(0);
      expect(recipe.blurb.length).toBeGreaterThan(0);
      expect(isForgeRecipeId(recipe.id)).toBe(true);
      expect(getForgeRecipe(recipe.id)).toBe(recipe);
      expect(FORGED_RELIC_IDS).toContain(recipe.resultRelicId);
      expect(RELICS[recipe.resultRelicId].name).toBe(recipe.name);
      expect(recipe.ingredients[0]).not.toBe(recipe.ingredients[1]);
      for (const ingredientId of recipe.ingredients) {
        expect(RELIC_IDS).toContain(ingredientId);
        expect(RELICS[ingredientId]).toBeDefined();
      }
      const [first, second] = getRecipeIngredients(recipe);
      expect(first.id).toBe(recipe.ingredients[0]);
      expect(second.id).toBe(recipe.ingredients[1]);
      expect(getMissingIngredients(runWith([]), recipe)).toEqual([first.name, second.name]);
    }
  });

  it('maps each forged item to the requested related base pair', () => {
    const byResult = Object.fromEntries(FORGE_RECIPES.map((recipe) => [recipe.resultRelicId, recipe.ingredients]));
    expect(byResult.cinder_crown).toEqual(['ember_charm', 'slow_ember']);
    expect(byResult.tidal_bloom).toEqual(['tide_locket', 'dew_moss']);
    expect(byResult.ironbark_heart).toEqual(['moss_clasp', 'bark_shield']);
    expect(byResult.storm_lantern).toEqual(['storm_coil', 'storm_battery']);
    expect(byResult.hearth_pearl).toEqual(['hearth_tea', 'heartwood_core']);
  });

  it('validates recipe ids and forged relic ids safely', () => {
    expect(getForgeRecipe('missing')).toBeNull();
    expect(getForgeRecipe(null)).toBeNull();
    expect(isForgeRecipeId('forge_cinder_crown')).toBe(true);
    expect(isForgeRecipeId('ember_charm')).toBe(false);
    expect(isForgeRecipeId(42)).toBe(false);
    expect(isForgedRelicId('cinder_crown')).toBe(true);
    expect(isForgedRelicId('ember_charm')).toBe(false);
    expect(isForgedRelicId(undefined)).toBe(false);
    expect(getForgedRelicIds()).toEqual(FORGED_RELIC_IDS);
    expect(getForgedRelicIds()).not.toBe(FORGED_RELIC_IDS);
  });

  it('can forge only when both ingredients are owned and forging is unused', () => {
    const recipe = 'forge_cinder_crown';
    expect(canForgeRecipe(runWith(['ember_charm']), recipe)).toEqual({
      ok: false,
      reason: 'Missing Slow Ember',
    });
    expect(canForgeRecipe(runWith([]), recipe)).toEqual({
      ok: false,
      reason: 'Missing Cinder Charm, Slow Ember',
    });
    expect(canForgeRecipe(runWith(['ember_charm', 'slow_ember']), recipe)).toEqual({ ok: true });
    expect(canForgeRecipe(runWith(['ember_charm', 'slow_ember'], true), recipe)).toEqual({
      ok: false,
      reason: 'Forge already used this run',
    });
    expect(canForgeRecipe(runWith(['ember_charm', 'slow_ember', 'cinder_crown']), recipe)).toEqual({
      ok: false,
      reason: 'Already forged',
    });
    expect(canForgeRecipe(runWith(['ember_charm', 'slow_ember']), 'nope')).toEqual({
      ok: false,
      reason: 'Unknown forge recipe',
    });
  });

  it('lists forgeable recipes without mutating the run', () => {
    const run = runWith(['ember_charm', 'slow_ember', 'tide_locket', 'dew_moss', 'moss_clasp']);
    const snapshot = structuredClone(run);
    expect(getForgeableRecipeIds(run)).toEqual(['forge_cinder_crown', 'forge_tidal_bloom']);
    expect(run).toEqual(snapshot);
    expect(getForgeableRecipeIds(runWith(['ember_charm', 'slow_ember'], true))).toEqual([]);
    expect(getForgeableRecipeIds(runWith([]))).toEqual([]);
  });

  it('tolerates duplicate and unknown relic ids', () => {
    const run = runWith(['ember_charm', 'ember_charm', 'mystery_item', 'slow_ember']);
    expect(canForgeRecipe(run, 'forge_cinder_crown')).toEqual({ ok: true });
    const recipe = getForgeRecipe('forge_cinder_crown')!;
    expect(getMissingIngredients(runWith(['mystery_item']), recipe)).toEqual(['Cinder Charm', 'Slow Ember']);
  });
});
