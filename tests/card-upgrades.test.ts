import { describe, expect, it } from 'vitest';
import { CARDS } from '../src/data/cards';
import { getAlternativeUpgrade, getUpgradeVariants, type UpgradeVariant } from '../src/game/cardUpgrades';
import type { CardDef, CardEffects, Element } from '../src/game/types';

const CARD_IDS = Object.keys(CARDS);
const STATUS_WORDS: Record<string, string> = {
  burn: 'Burn',
  weak: 'Weak',
  vulnerable: 'Vulnerable',
  strength: 'Strength',
};

function effectNumbers(effects: CardEffects): number[] {
  const numbers: number[] = [];
  const add = (value: number | undefined) => {
    if (value !== undefined) numbers.push(value);
  };
  add(effects.damage);
  add(effects.hits);
  add(effects.block);
  add(effects.draw);
  add(effects.energy);
  add(effects.heal);
  add(effects.loseHp);
  if (effects.bonusVsStatus) {
    add(effects.bonusVsStatus.amount);
  }
  for (const group of [effects.applyEnemy, effects.applySelf]) {
    if (!group) continue;
    add(group.burn);
    add(group.weak);
    add(group.vulnerable);
    if ('strength' in group) add(group.strength);
  }
  if (effects.triggerVsStatus) {
    add(effects.triggerVsStatus.energy);
    add(effects.triggerVsStatus.draw);
    add(effects.triggerVsStatus.block);
  }
  if (effects.switchBonus) {
    add(effects.switchBonus.damage);
    add(effects.switchBonus.block);
    add(effects.switchBonus.draw);
    add(effects.switchBonus.energy);
  }
  if (effects.detonateStatus) {
    add(effects.detonateStatus.damagePerStack);
  }
  return numbers;
}

function effectKeys(effects: CardEffects): string[] {
  const keys: string[] = [];
  for (const key of [
    'damage',
    'hits',
    'bonusVsStatus',
    'block',
    'draw',
    'energy',
    'heal',
    'loseHp',
    'applyEnemy',
    'applySelf',
    'switchNext',
    'capture',
    'triggerVsStatus',
    'switchBonus',
    'detonateStatus',
    'doubleStatus',
    'allEnemies',
  ] as const) {
    if (effects[key] !== undefined) keys.push(key);
  }
  return keys;
}

function expectValidEffects(variant: UpgradeVariant, def: CardDef) {
  const e = variant.effects;
  expect(Number.isInteger(variant.cost) && variant.cost >= 0 && variant.cost <= 3).toBe(true);
  for (const value of [e.damage, e.hits, e.block, e.draw, e.energy, e.heal, e.loseHp]) {
    if (value !== undefined) {
      expect(Number.isInteger(value), `${def.id} ${variant.path} has a non-integer value`).toBe(true);
      expect(value, `${def.id} ${variant.path} has a non-positive value`).toBeGreaterThan(0);
    }
  }
  if (e.hits !== undefined) expect(e.hits).toBeGreaterThanOrEqual(1);
  if (e.bonusVsStatus) {
    expect(['burn', 'weak', 'vulnerable']).toContain(e.bonusVsStatus.status);
    expect(Number.isInteger(e.bonusVsStatus.amount) && e.bonusVsStatus.amount > 0).toBe(true);
  }
  for (const group of [e.applyEnemy, e.applySelf]) {
    if (!group) continue;
    for (const value of Object.values(group)) {
      expect(Number.isInteger(value) && value > 0, `${def.id} ${variant.path} has an invalid status value`).toBe(true);
    }
  }
  if (e.triggerVsStatus) {
    expect(['burn', 'weak', 'vulnerable']).toContain(e.triggerVsStatus.status);
    for (const value of [e.triggerVsStatus.energy, e.triggerVsStatus.draw, e.triggerVsStatus.block]) {
      if (value !== undefined) expect(Number.isInteger(value) && value > 0, `${def.id} ${variant.path} has an invalid trigger value`).toBe(true);
    }
  }
  if (e.switchBonus) {
    const values = [e.switchBonus.damage, e.switchBonus.block, e.switchBonus.draw, e.switchBonus.energy].filter(
      (value): value is number => value !== undefined,
    );
    expect(values.length, `${def.id} ${variant.path} switchBonus needs a value`).toBeGreaterThan(0);
    for (const value of values) {
      expect(Number.isInteger(value) && value > 0, `${def.id} ${variant.path} has an invalid switch value`).toBe(true);
    }
  }
  if (e.detonateStatus) {
    expect(['burn', 'weak', 'vulnerable']).toContain(e.detonateStatus.status);
    expect(Number.isInteger(e.detonateStatus.damagePerStack) && e.detonateStatus.damagePerStack > 0).toBe(true);
  }
  if (e.doubleStatus !== undefined) {
    expect(['burn', 'weak', 'vulnerable']).toContain(e.doubleStatus);
  }
  if (e.allEnemies !== undefined) expect(e.allEnemies).toBe(true);
  expect(effectKeys(e).length, `${def.id} ${variant.path} has no effects`).toBeGreaterThan(0);
  expect(variant.label.trim().length).toBeGreaterThan(0);
  expect(variant.summary.trim().length).toBeGreaterThan(0);
  expect(variant.text.trim().length).toBeGreaterThan(0);
  expect(variant.name).toBe(`${def.name}+`);
}

function expectTextMatchesEffects(variant: UpgradeVariant, def: CardDef) {
  const e = variant.effects;
  for (const value of effectNumbers(e)) {
    expect(variant.text, `${def.id} ${variant.path} text should mention ${value}`).toContain(String(value));
  }
  for (const status of ['burn', 'weak', 'vulnerable'] as const) {
    const amount = (e.applyEnemy?.[status] ?? 0) + (e.applySelf?.[status] ?? 0);
    if (amount > 0) expect(variant.text).toContain(STATUS_WORDS[status]);
  }
  if ((e.applySelf?.strength ?? 0) > 0) expect(variant.text).toContain('Strength');
  if (e.switchNext) expect(variant.text).toContain('Switch');
  if (e.capture) expect(variant.text).toContain('Catch');
  if (def.exhaust) expect(variant.text).toContain('Exhaust');
  if (e.triggerVsStatus) expect(variant.text).toContain(STATUS_WORDS[e.triggerVsStatus.status]);
  if (e.detonateStatus) expect(variant.text).toContain(STATUS_WORDS[e.detonateStatus.status]);
  if (e.doubleStatus) expect(variant.text).toContain(STATUS_WORDS[e.doubleStatus]);
  if (e.switchBonus) expect(variant.text.toLowerCase()).toContain('switch');
  if (e.allEnemies) expect(variant.text.toLowerCase()).toContain('all enemies');
}

describe('branching card upgrades', () => {
  it('covers every card in the library', () => {
    expect(CARD_IDS.length).toBe(75);
    for (const id of CARD_IDS) {
      const variants = getUpgradeVariants(CARDS[id]);
      expect(variants, id).toHaveLength(2);
      expect(variants[0].path).toBe('a');
      expect(variants[1].path).toBe('b');
      expect(variants[1].label).not.toBe(variants[0].label);
    }
  });

  it('keeps path A identical to the existing classic upgrade for every card', () => {
    for (const id of CARD_IDS) {
      const def = CARDS[id];
      const [classic] = getUpgradeVariants(def);
      expect(classic.path, id).toBe('a');
      expect(classic.cost, id).toBe(def.upgradedCost ?? def.cost);
      expect(classic.effects, id).toEqual(def.upgradedEffects ?? def.effects);
      expect(classic.text, id).toBe(def.upgradedText ?? def.text);
      expect(classic.name, id).toBe(`${def.name}+`);
      expect(classic.label, id).toBe('Classic');
      expect(classic.summary.trim().length, id).toBeGreaterThan(0);
    }
  });

  it('gives every card a valid alternative path B that differs from both base and path A', () => {
    for (const id of CARD_IDS) {
      const def = CARDS[id];
      const [classic, alt] = getUpgradeVariants(def);
      expect(alt.path, id).toBe('b');
      expect(alt.effects, `${id} B effects must differ from base`).not.toEqual(def.effects);
      expect(alt.effects, `${id} B effects must differ from path A`).not.toEqual(classic.effects);
      expect(
        alt.cost !== def.cost || alt.text !== def.text,
        `${id} B must differ from base in cost or text`,
      ).toBe(true);
      expect(
        alt.cost !== classic.cost || alt.text !== classic.text,
        `${id} B must differ from path A in cost or text`,
      ).toBe(true);
      expect(alt.text, `${id} B text must differ from base text`).not.toBe(def.text);
      expect(alt.text, `${id} B text must differ from path A text`).not.toBe(classic.text);
      expectValidEffects(alt, def);
      expectTextMatchesEffects(alt, def);
    }
  });

  it('keeps card identity: element/type data untouched, capture and switch cards keep their role', () => {
    for (const id of CARD_IDS) {
      const def = CARDS[id];
      const [, alt] = getUpgradeVariants(def);
      expect(Boolean(alt.effects.capture), `${id} capture role`).toBe(Boolean(def.effects.capture));
      if (def.effects.capture) expect(def.type).toBe('capture');
      if (def.effects.switchNext) expect(alt.effects.switchNext, `${id} switch role`).toBe(true);
      // Every alternative keeps at least one core effect family from the base card.
      const sharedKeys = effectKeys(alt.effects).filter((key) => effectKeys(def.effects).includes(key));
      expect(sharedKeys.length, `${id} should keep a core effect`).toBeGreaterThan(0);
    }
  });

  it('keeps alternatives bounded and sensible', () => {
    for (const id of CARD_IDS) {
      const def = CARDS[id];
      const [, alt] = getUpgradeVariants(def);
      // No alternative is more than one Energy cheaper than the base card.
      expect(alt.cost, `${id} cost should not drop by more than 1`).toBeGreaterThanOrEqual(def.cost - 1);
      expect(alt.cost, `${id} cost should be at most base + 1`).toBeLessThanOrEqual(def.cost + 1);
      // A single hit cap and draw cap keep upgrades in the same balance band.
      if (alt.effects.hits !== undefined) expect(alt.effects.hits, id).toBeLessThanOrEqual(4);
      if (alt.effects.draw !== undefined) expect(alt.effects.draw, id).toBeLessThanOrEqual(3);
      if (alt.effects.heal !== undefined) expect(alt.effects.heal, id).toBeLessThanOrEqual(8);
    }
  });

  it('mentions required keywords in path A as well', () => {
    for (const id of CARD_IDS) {
      const def = CARDS[id];
      const [classic] = getUpgradeVariants(def);
      expectTextMatchesEffects(classic, def);
    }
  });

  it('is deterministic and getAlternativeUpgrade matches the second variant', () => {
    for (const id of CARD_IDS) {
      const def = CARDS[id];
      const a = getUpgradeVariants(def);
      const b = getUpgradeVariants(def);
      expect(a).toEqual(b);
      expect(getAlternativeUpgrade(def)).toEqual(a[1]);
      expect(a).not.toBe(b);
    }
  });

  it('covers diverse elements and card types with genuinely different tradeoffs', () => {
    const coveredElements = new Set<Element>();
    const changedCosts: string[] = [];
    const addedStatuses: string[] = [];
    for (const id of CARD_IDS) {
      const def = CARDS[id];
      const [, alt] = getUpgradeVariants(def);
      if (def.element !== 'none') coveredElements.add(def.element);
      if (alt.cost !== (def.upgradedCost ?? def.cost)) changedCosts.push(id);
      if (alt.effects.applyEnemy || alt.effects.applySelf) addedStatuses.push(id);
    }
    expect(Array.from(coveredElements).sort()).toEqual(['earth', 'electric', 'fire', 'frost', 'grass', 'water']);
    expect(changedCosts.length).toBeGreaterThanOrEqual(8);
    expect(addedStatuses.length).toBeGreaterThanOrEqual(12);
  });
});
