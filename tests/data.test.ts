import { describe, expect, it } from 'vitest';
import { CARDS } from '../src/data/cards';
import { EVENTS } from '../src/data/events';
import {
  BOSS_IDS,
  EARLY_WILD_IDS,
  ELITE_IDS,
  LATE_WILD_IDS,
  MONSTERS,
  STARTER_IDS,
  TRAINER_NAMES,
} from '../src/data/monsters';
import { ALL_RELIC_IDS, FORGED_RELIC_IDS, RELIC_IDS, RELICS } from '../src/data/relics';
import { SUMMIT_ALT_PATTERNS } from '../src/game/summit';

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
  'firstCardDiscount',
  'firstSkillDiscount',
  'captureDiscount',
  'switchDraw',
  'switchHeal',
  'enemyBurnBonus',
  'statusDamageBonus',
  'startStrength',
  'extraCardChoice',
]);

describe('monster data', () => {
  it('has 25 monsters with matching ids and roles', () => {
    const allIds = Object.keys(MONSTERS);
    expect(allIds).toHaveLength(25);
    expect(allIds.sort()).toEqual(
      [...STARTER_IDS, ...EARLY_WILD_IDS, ...LATE_WILD_IDS, ...ELITE_IDS, ...BOSS_IDS].sort(),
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
    expect(BOSS_IDS).toHaveLength(3);
    for (const id of BOSS_IDS) {
      expect(MONSTERS[id]?.role).toBe('boss');
      expect(MONSTERS[id]?.recruitable).toBe(false);
    }

    for (const [key, def] of Object.entries(MONSTERS)) {
      expect(def.id, `monster ${key} id mismatch`).toBe(key);
      expect(def.name.length).toBeGreaterThan(0);
      expect(def.title.length).toBeGreaterThan(0);
      expect(def.flavor.length).toBeGreaterThan(10);
      expect(def.maxHp).toBeGreaterThan(0);
      expect(def.enemyHp).toBeGreaterThan(0);
      expect(['fire', 'water', 'grass', 'electric', 'earth', 'frost']).toContain(def.element);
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

  it('gives every elite and boss a Summit alternate pattern that reorders its real moves', () => {
    for (const id of [...ELITE_IDS, ...BOSS_IDS]) {
      const def = MONSTERS[id];
      const alt = SUMMIT_ALT_PATTERNS[id];
      expect(alt, `${id} needs a Summit pattern`).toBeDefined();
      expect([...alt].sort(), `${id} Summit pattern should use the same moves`).toEqual([...def.movePattern].sort());
    }
    for (const id of Object.keys(SUMMIT_ALT_PATTERNS)) {
      expect([...ELITE_IDS, ...BOSS_IDS], `${id} is not an elite or boss`).toContain(id);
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
  it('has 75 cards with matching keys, names, costs, and text', () => {
    const entries = Object.entries(CARDS);
    expect(entries).toHaveLength(75);
    for (const [key, card] of entries) {
      expect(card.id, `card ${key} id mismatch`).toBe(key);
      expect(card.name.length).toBeGreaterThan(0);
      expect(card.text.length).toBeGreaterThan(0);
      expect(card.cost).toBeGreaterThanOrEqual(0);
      expect(['attack', 'skill', 'power', 'capture']).toContain(card.type);
      expect(['fire', 'water', 'grass', 'electric', 'earth', 'frost', 'none']).toContain(card.element);
      expect(['starter', 'common', 'uncommon', 'rare', 'special']).toContain(card.rarity);
      if (card.effects.capture) expect(card.type).toBe('capture');
    }
  });

  it('has 24 base relics and 5 forged relics with valid effects and matching ids', () => {
    const entries = Object.entries(RELICS);
    expect(entries).toHaveLength(29);
    expect(RELIC_IDS).toHaveLength(24);
    expect(FORGED_RELIC_IDS).toHaveLength(5);
    expect(ALL_RELIC_IDS).toHaveLength(29);
    expect([...RELIC_IDS, ...FORGED_RELIC_IDS]).toEqual(ALL_RELIC_IDS);
    for (const [key, relic] of entries) {
      expect(relic.id, `relic ${key} id mismatch`).toBe(key);
      expect(relic.name.length).toBeGreaterThan(0);
      expect(relic.description.length).toBeGreaterThan(0);
      expect(RELIC_EFFECT_TYPES.has(relic.effect.type), `relic ${key} unknown effect ${relic.effect.type}`).toBe(true);
      expect(relic.flavor.length).toBeGreaterThan(0);
      const forged = FORGED_RELIC_IDS.includes(key);
      expect(forged, `relic ${key} forge status`).toBe(!RELIC_IDS.includes(key));
      if (forged) {
        expect(relic.price).toBe(0);
        expect(relic.bonusEffects?.length ?? 0).toBeGreaterThan(0);
      } else {
        expect(relic.price).toBeGreaterThan(0);
      }
      for (const effect of relic.bonusEffects ?? []) {
        expect(RELIC_EFFECT_TYPES.has(effect.type), `relic ${key} unknown bonus effect ${effect.type}`).toBe(true);
      }
    }
    const restRelics = Object.values(RELICS).filter((relic) => relic.effect.type === 'restHealBonusPercent');
    expect(restRelics.map((relic) => relic.id)).toEqual(['hearth_tea', 'hearth_pearl']);
  });

  it('has 30 events: 5 standard, 12 species encounters and 13 story events, with complete reactive options', () => {
    const elements = new Set(['fire', 'water', 'grass', 'electric', 'earth', 'frost']);
    const wildIds = [...EARLY_WILD_IDS, ...LATE_WILD_IDS];
    const standard = EVENTS.filter((event) => !event.speciesId && !event.story);
    const encounters = EVENTS.filter((event) => event.speciesId);
    const storyEvents = EVENTS.filter((event) => event.story);

    expect(EVENTS).toHaveLength(30);
    expect(new Set(EVENTS.map((event) => event.id)).size).toBe(EVENTS.length);
    expect(standard.map((event) => event.id).sort()).toEqual(
      ['whispering_spring', 'lost_satchel', 'mossy_shrine', 'wandering_merchant', 'ember_campfire'].sort(),
    );
    expect(encounters).toHaveLength(wildIds.length);
    expect(encounters.map((event) => event.speciesId).sort()).toEqual([...wildIds].sort());
    expect(storyEvents).toHaveLength(13);
    expect(new Set(storyEvents.map((event) => event.story?.chainId)).size).toBe(5);
    for (const event of storyEvents) {
      expect(event.story?.chainTitle.length).toBeGreaterThan(0);
      expect(event.story?.step).toBeGreaterThanOrEqual(1);
      expect(event.story?.totalSteps).toBeGreaterThanOrEqual(event.story?.step ?? 0);
      if (event.story?.step === 1) {
        expect(event.requiresChoice).toBeUndefined();
      } else {
        expect(event.requiresChoice, `story event ${event.id} needs requiresChoice`).toBeDefined();
        const source = EVENTS.find((candidate) => candidate.id === event.requiresChoice?.eventId);
        expect(source?.story?.chainId).toBe(event.story?.chainId);
        expect(source?.story?.step).toBeLessThan(event.story?.step ?? 0);
        expect(source?.options.some((option) => option.id === event.requiresChoice?.optionId)).toBe(true);
      }
    }

    for (const event of EVENTS) {
      expect(event.title.length).toBeGreaterThan(0);
      expect(event.description.length).toBeGreaterThan(10);
      expect(event.options.length).toBeGreaterThanOrEqual(2);
      const optionIds = new Set(event.options.map((option) => option.id));
      expect(optionIds.size, `event ${event.id} has duplicate option ids`).toBe(event.options.length);

      // Every event keeps at least two options that are never hidden (gold costs may still lock them).
      const alwaysVisible = event.options.filter(
        (option) =>
          !option.requiresSpecies &&
          !option.requiresElement &&
          !option.requiresRelicId &&
          !option.requiresChoice &&
          option.minFloor === undefined &&
          option.maxFloor === undefined,
      );
      expect(alwaysVisible.length, `event ${event.id} needs at least 2 unconditional options`).toBeGreaterThanOrEqual(2);

      if (event.speciesId) {
        expect(MONSTERS[event.speciesId], `event ${event.id} has unknown species ${event.speciesId}`).toBeDefined();
        expect(MONSTERS[event.speciesId]?.role).toBe('wild');
        expect(MONSTERS[event.speciesId]?.recruitable).toBe(true);
        expect(event.minFloor, `event ${event.id} needs a home floor window`).toBeGreaterThanOrEqual(2);
        expect(event.maxFloor, `event ${event.id} needs a home floor window`).toBeLessThanOrEqual(11);
        expect(event.maxFloor!).toBeGreaterThanOrEqual(event.minFloor!);
        if (EARLY_WILD_IDS.includes(event.speciesId)) {
          expect(event.minFloor).toBe(2);
          expect(event.maxFloor).toBe(6);
        } else {
          expect(event.minFloor).toBe(6);
          expect(event.maxFloor).toBe(11);
        }
        // Every encounter can train one of its own species' signature cards.
        const ownUpgrade = event.options.find((option) => option.effects.upgradeCards?.speciesId === event.speciesId);
        expect(ownUpgrade, `event ${event.id} needs an upgrade option for ${event.speciesId}`).toBeDefined();
        expect(ownUpgrade?.effects.upgradeCards?.fallbackGold).toBeGreaterThan(0);
      } else if (!event.story) {
        expect(event.minFloor, `standard event ${event.id} should not set an event floor window`).toBeUndefined();
        expect(event.maxFloor, `standard event ${event.id} should not set an event floor window`).toBeUndefined();
      }

      for (const option of event.options) {
        expect(option.id.length).toBeGreaterThan(0);
        expect(option.label.length).toBeGreaterThan(0);
        expect(option.resultText.length).toBeGreaterThan(0);
        if (option.requiresGold !== undefined) expect(option.requiresGold).toBeGreaterThan(0);
        expect(Object.keys(option.effects).length).toBeGreaterThan(0);

        if (option.requiresSpecies !== undefined) {
          expect(MONSTERS[option.requiresSpecies], `event ${event.id}/${option.id} unknown species`).toBeDefined();
        }
        if (option.requiresElement !== undefined) {
          expect(elements.has(option.requiresElement), `event ${event.id}/${option.id} unknown element`).toBe(true);
        }
        if (option.requiresRelicId !== undefined) {
          expect(RELICS[option.requiresRelicId], `event ${event.id}/${option.id} unknown relic`).toBeDefined();
        }
        if (option.requiresChoice !== undefined) {
          const source = EVENTS.find((candidate) => candidate.id === option.requiresChoice?.eventId);
          expect(source, `event ${event.id}/${option.id} references unknown event`).toBeDefined();
          expect(
            source?.options.some((candidate) => candidate.id === option.requiresChoice?.optionId),
            `event ${event.id}/${option.id} references unknown option`,
          ).toBe(true);
        }
        if (option.minFloor !== undefined) expect(option.minFloor).toBeGreaterThanOrEqual(1);
        if (option.maxFloor !== undefined) expect(option.maxFloor).toBeLessThanOrEqual(13);
        if (option.minFloor !== undefined && option.maxFloor !== undefined) {
          expect(option.maxFloor).toBeGreaterThanOrEqual(option.minFloor);
        }

        if (option.effects.grantRelicId) {
          expect(RELICS[option.effects.grantRelicId], `event ${event.id} grants unknown relic`).toBeDefined();
        }

        const upgrade = option.effects.upgradeCards;
        if (upgrade) {
          const targets = [upgrade.cardId, upgrade.element, upgrade.speciesId].filter((value) => value !== undefined);
          expect(targets.length, `event ${event.id}/${option.id} upgradeCards needs a target`).toBeGreaterThan(0);
          if (upgrade.cardId !== undefined) {
            expect(CARDS[upgrade.cardId], `event ${event.id}/${option.id} unknown card ${upgrade.cardId}`).toBeDefined();
          }
          if (upgrade.element !== undefined) {
            expect(elements.has(upgrade.element), `event ${event.id}/${option.id} unknown element ${upgrade.element}`).toBe(true);
          }
          if (upgrade.speciesId !== undefined) {
            expect(MONSTERS[upgrade.speciesId], `event ${event.id}/${option.id} unknown species ${upgrade.speciesId}`).toBeDefined();
          }
          expect(upgrade.fallbackGold, `event ${event.id}/${option.id} upgradeCards needs fallback gold`).toBeGreaterThan(0);
          if (upgrade.count !== undefined) {
            expect(Number.isInteger(upgrade.count) && upgrade.count >= 1).toBe(true);
          }
        }
      }
    }

    // The standard events react to more than gold: party, relics, floor, and earlier choices.
    const standardOptions = standard.flatMap((event) => event.options);
    expect(standardOptions.some((option) => option.requiresSpecies)).toBe(true);
    expect(standardOptions.some((option) => option.requiresElement)).toBe(true);
    expect(standardOptions.some((option) => option.requiresRelicId)).toBe(true);
    expect(standardOptions.some((option) => option.requiresChoice)).toBe(true);
    expect(standardOptions.some((option) => option.minFloor !== undefined)).toBe(true);
    expect(standardOptions.some((option) => option.effects.upgradeCards)).toBe(true);
    for (const option of standardOptions) {
      if (option.requiresChoice) {
        expect(option.requiresChoice.eventId, `event option ${option.id} should react to a different event`).not.toBe(
          standard.find((event) => event.options.includes(option))?.id,
        );
      }
    }
  });
});
