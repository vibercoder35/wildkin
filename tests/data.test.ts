import { describe, expect, it } from 'vitest';
import { CARDS } from '../src/data/cards';
import { EVENTS } from '../src/data/events';
import {
  BOSS_ID,
  EARLY_WILD_IDS,
  ELITE_IDS,
  LATE_WILD_IDS,
  MONSTERS,
  STARTER_IDS,
  TRAINER_NAMES,
} from '../src/data/monsters';
import { RELICS } from '../src/data/relics';

const RELIC_EFFECT_TYPES = new Set([
  'turn1Energy',
  'postBattleHeal',
  'elementDamage',
  'startBlock',
  'firstAttackBonus',
  'burnBonus',
  'blockOnSwitch',
  'turn1Draw',
  'goldBonusPercent',
  'shopDiscountPercent',
  'restHealBonusPercent',
  'maxHp',
]);

describe('monster data', () => {
  it('has 17 monsters with matching ids and roles', () => {
    const allIds = Object.keys(MONSTERS);
    expect(allIds).toHaveLength(17);
    expect(allIds.sort()).toEqual(
      [...STARTER_IDS, ...EARLY_WILD_IDS, ...LATE_WILD_IDS, ...ELITE_IDS, BOSS_ID].sort(),
    );

    for (const id of STARTER_IDS) expect(MONSTERS[id]?.role).toBe('starter');
    for (const id of [...EARLY_WILD_IDS, ...LATE_WILD_IDS]) {
      expect(MONSTERS[id]?.role).toBe('wild');
      expect(MONSTERS[id]?.recruitable).toBe(true);
    }
    for (const id of ELITE_IDS) {
      expect(MONSTERS[id]?.role).toBe('elite');
      expect(MONSTERS[id]?.recruitable).toBe(false);
    }
    expect(MONSTERS[BOSS_ID]?.role).toBe('boss');
    expect(MONSTERS[BOSS_ID]?.recruitable).toBe(false);

    for (const [key, def] of Object.entries(MONSTERS)) {
      expect(def.id, `monster ${key} id mismatch`).toBe(key);
      expect(def.name.length).toBeGreaterThan(0);
      expect(def.title.length).toBeGreaterThan(0);
      expect(def.flavor.length).toBeGreaterThan(10);
      expect(def.maxHp).toBeGreaterThan(0);
      expect(def.enemyHp).toBeGreaterThan(0);
      expect(['fire', 'water', 'grass', 'electric']).toContain(def.element);
    }
  });

  it('gives every wildkin valid signature cards and valid moves', () => {
    for (const def of Object.values(MONSTERS)) {
      expect(def.moves.length, `${def.id} needs moves`).toBeGreaterThan(0);
      expect(def.movePattern.length, `${def.id} needs a move pattern`).toBeGreaterThan(0);
      const moveIds = new Set(def.moves.map((move) => move.id));
      expect(moveIds.size, `${def.id} has duplicate move ids`).toBe(def.moves.length);
      for (const moveId of def.movePattern) {
        expect(moveIds.has(moveId), `${def.id} pattern references unknown move ${moveId}`).toBe(true);
      }
      for (const move of def.moves) {
        expect(move.id.length).toBeGreaterThan(0);
        expect(move.name.length).toBeGreaterThan(0);
      }

      const shouldHaveCards = def.recruitable;
      if (shouldHaveCards) {
        expect(def.signatureCards, `${def.id} signature card count`).toHaveLength(4);
        expect(new Set(def.signatureCards).size).toBe(4);
      } else {
        expect(def.signatureCards).toEqual([]);
      }
      for (const cardId of def.signatureCards) {
        const card = CARDS[cardId];
        expect(card, `${def.id} references unknown card ${cardId}`).toBeDefined();
        if (card) {
          expect(card.monsterId, `${cardId} should belong to ${def.id}`).toBe(def.id);
          expect(card.text.length).toBeGreaterThan(0);
          expect(card.cost).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it('gives each starter a valid deck of at least 9 cards', () => {
    for (const starterId of STARTER_IDS) {
      const def = MONSTERS[starterId];
      expect(def).toBeDefined();
      const deck = def.starterDeck ?? [];
      const total = deck.reduce((sum, entry) => sum + entry.copies, 0);
      expect(total, `${starterId} starter deck size`).toBeGreaterThanOrEqual(9);
      for (const entry of deck) {
        expect(entry.copies).toBeGreaterThan(0);
        expect(CARDS[entry.cardId], `${starterId} deck references unknown card ${entry.cardId}`).toBeDefined();
      }
    }
    expect(TRAINER_NAMES.length).toBeGreaterThan(0);
    for (const name of TRAINER_NAMES) expect(name.length).toBeGreaterThan(0);
  });
});

describe('card, relic, and event data', () => {
  it('has 50 cards with matching keys, names, costs, and text', () => {
    const entries = Object.entries(CARDS);
    expect(entries).toHaveLength(50);
    for (const [key, card] of entries) {
      expect(card.id, `card ${key} id mismatch`).toBe(key);
      expect(card.name.length).toBeGreaterThan(0);
      expect(card.text.length).toBeGreaterThan(0);
      expect(card.cost).toBeGreaterThanOrEqual(0);
      expect(['attack', 'skill', 'power', 'capture']).toContain(card.type);
      expect(['fire', 'water', 'grass', 'electric', 'none']).toContain(card.element);
      expect(['starter', 'common', 'uncommon', 'rare', 'special']).toContain(card.rarity);
      if (card.effects.capture) expect(card.type).toBe('capture');
    }
  });

  it('has 15 relics with valid effects and matching ids', () => {
    const entries = Object.entries(RELICS);
    expect(entries).toHaveLength(15);
    for (const [key, relic] of entries) {
      expect(relic.id, `relic ${key} id mismatch`).toBe(key);
      expect(relic.name.length).toBeGreaterThan(0);
      expect(relic.description.length).toBeGreaterThan(0);
      expect(relic.price).toBeGreaterThan(0);
      expect(RELIC_EFFECT_TYPES.has(relic.effect.type), `relic ${key} unknown effect ${relic.effect.type}`).toBe(true);
      expect(relic.flavor.length).toBeGreaterThan(0);
    }
    const restRelics = Object.values(RELICS).filter((relic) => relic.effect.type === 'restHealBonusPercent');
    expect(restRelics.map((relic) => relic.id)).toEqual(['hearth_tea']);
  });

  it('has 5 events whose options are complete', () => {
    expect(EVENTS).toHaveLength(5);
    expect(new Set(EVENTS.map((event) => event.id)).size).toBe(EVENTS.length);
    for (const event of EVENTS) {
      expect(event.title.length).toBeGreaterThan(0);
      expect(event.description.length).toBeGreaterThan(10);
      expect(event.options.length).toBeGreaterThanOrEqual(2);
      const optionIds = new Set(event.options.map((option) => option.id));
      expect(optionIds.size).toBe(event.options.length);
      for (const option of event.options) {
        expect(option.id.length).toBeGreaterThan(0);
        expect(option.label.length).toBeGreaterThan(0);
        expect(option.resultText.length).toBeGreaterThan(0);
        if (option.requiresGold !== undefined) expect(option.requiresGold).toBeGreaterThan(0);
        expect(Object.keys(option.effects).length).toBeGreaterThan(0);
        for (const relicId of option.effects.grantRelicId ? [option.effects.grantRelicId] : []) {
          expect(RELICS[relicId], `event ${event.id} grants unknown relic ${relicId}`).toBeDefined();
        }
      }
    }
  });
});
