import { describe, expect, it } from 'vitest';
import { CARDS } from '../src/data/cards';
import { createBattle, playCard } from '../src/game/combat';
import { buildEnemy } from '../src/game/rules';
import { createRun } from '../src/game/run';
import {
  RUN_STAT_MAX,
  applyRunStats,
  createEmptyRunStats,
  getBestCard,
  sanitizeRunStats,
} from '../src/game/runStats';
import type { CombatEvent, RunState } from '../src/game/types';

function cardPlayed(cardId: string): CombatEvent {
  const def = CARDS[cardId];
  return {
    type: 'cardPlayed',
    cardId,
    cardName: def?.name ?? cardId,
    cost: def?.cost ?? 1,
    element: def?.element ?? 'none',
    cardType: def?.type ?? 'attack',
    ...(def?.monsterId ? { monsterId: def.monsterId } : {}),
    upgraded: false,
  };
}

function enemyDamage(amount: number, blocked = 0): CombatEvent {
  return { type: 'damage', target: 'enemy', amount, blocked, effectiveness: 'neutral', source: 'attack' };
}

function playerDamage(amount: number, label?: string, source: 'attack' | 'burn' | 'self' = 'attack'): CombatEvent {
  return {
    type: 'damage',
    target: 'player',
    amount,
    blocked: 0,
    effectiveness: 'neutral',
    source,
    ...(label ? { label } : {}),
  };
}

function bond(speciesId: string, amount: number): CombatEvent {
  return { type: 'bond', speciesId, amount };
}

describe('Climb report stats', () => {
  it('creates zeroed stats', () => {
    expect(createEmptyRunStats()).toEqual({
      damageDealt: 0,
      cardsPlayed: 0,
      cardDamage: {},
      bondEarned: 0,
      damageTaken: 0,
      biggestHitTaken: null,
    });
  });

  it('folds card damage, blocked damage, cards played and bond into a new stats object', () => {
    const run = createRun('emberkit', { seed: 7 });
    const events: CombatEvent[] = [
      bond('emberkit', 1),
      cardPlayed('ember_pounce'),
      enemyDamage(6, 2),
      enemyDamage(4),
      playerDamage(5),
    ];
    const snapshot = JSON.stringify(events);
    const after = applyRunStats(run, events);

    expect(after.stats).toEqual({
      damageDealt: 12,
      cardsPlayed: 1,
      cardDamage: { ember_pounce: 12 },
      bondEarned: 1,
      damageTaken: 5,
      biggestHitTaken: { amount: 5, source: 'Enemy attack' },
    });
    // No mutation of the source run or events.
    expect(run.stats).toBeUndefined();
    expect(JSON.stringify(events)).toBe(snapshot);
    expect(after).not.toBe(run);
    expect(after.deck).toBe(run.deck);
  });

  it('attributes each damage event to the most recent card played in the same action', () => {
    const run = createRun('emberkit', { seed: 7 });
    const after = applyRunStats(run, [
      cardPlayed('ember_pounce'),
      enemyDamage(5),
      cardPlayed('cinder_guard'),
      enemyDamage(3, 1),
    ]);

    expect(after.stats).toEqual({
      damageDealt: 9,
      cardsPlayed: 2,
      cardDamage: { ember_pounce: 5, cinder_guard: 4 },
      bondEarned: 0,
      damageTaken: 0,
      biggestHitTaken: null,
    });
  });

  it('counts enemy-turn burn damage without crediting a card', () => {
    const run = createRun('emberkit', { seed: 7 });
    const played = applyRunStats(run, [cardPlayed('ember_pounce'), enemyDamage(7)]);
    const afterBurn = applyRunStats(played, [enemyDamage(6), playerDamage(3)]);

    expect(afterBurn.stats).toEqual({
      damageDealt: 13,
      cardsPlayed: 1,
      cardDamage: { ember_pounce: 7 },
      bondEarned: 0,
      damageTaken: 3,
      biggestHitTaken: { amount: 3, source: 'Enemy attack' },
    });
  });

  it('returns the same run when an action has no stat-bearing events', () => {
    const run = createRun('emberkit', { seed: 7 });
    const events: CombatEvent[] = [
      { type: 'enemyMove', moveName: 'Ember Nip', monsterName: 'Cindercub' },
      bond('gloomstag', 3),
      bond('magmaw', 3),
      bond('emberkit', 0),
    ];
    expect(applyRunStats(run, events)).toBe(run);
    expect(applyRunStats(run, []).stats).toBeUndefined();
  });

  it('ignores bond for species that cannot be caught and floors fractional bond', () => {
    const run = createRun('emberkit', { seed: 7 });
    const after = applyRunStats(run, [bond('gloomstag', 3), bond('cindercub', 2.9), bond('sparkit', 1)]);

    expect(after.stats?.bondEarned).toBe(3);
    expect(after.stats?.damageDealt).toBe(0);
    expect(after.stats?.cardDamage).toEqual({});
  });

  it('accumulates across calls without changing earlier stats objects', () => {
    const run = createRun('emberkit', { seed: 7 });
    const first = applyRunStats(run, [cardPlayed('ember_pounce'), enemyDamage(8), bond('emberkit', 1)]);
    const firstStats = first.stats;
    const second = applyRunStats(first, [cardPlayed('ember_pounce'), enemyDamage(5), bond('emberkit', 2)]);

    expect(firstStats).toEqual({
      damageDealt: 8,
      cardsPlayed: 1,
      cardDamage: { ember_pounce: 8 },
      bondEarned: 1,
      damageTaken: 0,
      biggestHitTaken: null,
    });
    expect(second.stats).toEqual({
      damageDealt: 13,
      cardsPlayed: 2,
      cardDamage: { ember_pounce: 13 },
      bondEarned: 3,
      damageTaken: 0,
      biggestHitTaken: null,
    });
  });

  it('attributes real playCard events to the played card', () => {
    const run = createRun('emberkit', { seed: 42 });
    const battle = createBattle(run, [buildEnemy('wild', 0, 'cindercub')], 'n-0-0');
    run.phase = 'battle';
    run.currentNodeId = 'n-0-0';
    run.battle = battle;
    battle.hand = [{ uid: 'test-ember', cardId: 'ember_pounce', upgraded: false }];
    battle.drawPile = [];
    battle.energy = 3;

    const result = playCard(run, 0);
    const after = applyRunStats(run, result.events);
    const dealt = result.events.reduce((sum, event) => {
      if (event.type !== 'damage' || event.target !== 'enemy') return sum;
      return sum + event.amount + event.blocked;
    }, 0);

    expect(dealt).toBeGreaterThan(0);
    expect(after.stats).toEqual({
      damageDealt: dealt,
      cardsPlayed: 1,
      cardDamage: { ember_pounce: dealt },
      bondEarned: 1,
      damageTaken: 0,
      biggestHitTaken: null,
    });
  });

  it('tracks damage taken and keeps the largest single hit', () => {
    const run = createRun('emberkit', { seed: 7 });
    const first = applyRunStats(run, [playerDamage(4, 'Ember Nip'), playerDamage(2, undefined, 'burn')]);
    expect(first.stats?.damageTaken).toBe(6);
    expect(first.stats?.biggestHitTaken).toEqual({ amount: 4, source: 'Ember Nip' });

    const second = applyRunStats(first, [playerDamage(9, undefined, 'self'), playerDamage(5, undefined, 'burn')]);
    expect(second.stats?.damageTaken).toBe(20);
    expect(second.stats?.biggestHitTaken).toEqual({ amount: 9, source: 'Habit or self cost' });

    // A smaller hit keeps the earlier biggest hit.
    const third = applyRunStats(second, [playerDamage(3, 'Tackle')]);
    expect(third.stats?.damageTaken).toBe(23);
    expect(third.stats?.biggestHitTaken).toEqual({ amount: 9, source: 'Habit or self cost' });
  });
});

describe('best card and stats cleanup', () => {
  it('picks the card with the most damage and breaks ties by name', () => {
    expect(getBestCard(undefined)).toBeNull();
    expect(getBestCard(createEmptyRunStats())).toBeNull();
    expect(getBestCard({ damageDealt: 0, cardsPlayed: 0, cardDamage: { ember_pounce: 0 }, bondEarned: 0 })).toBeNull();

    const best = getBestCard({
      damageDealt: 40,
      cardsPlayed: 9,
      cardDamage: { ember_pounce: 30, blaze_rush: 12, cinder_guard: 4 },
      bondEarned: 1,
    });
    expect(best).toEqual({ cardId: 'ember_pounce', name: CARDS.ember_pounce.name, damage: 30 });

    const tie = getBestCard({
      damageDealt: 20,
      cardsPlayed: 4,
      cardDamage: { ember_pounce: 10, cinder_guard: 10 },
      bondEarned: 0,
    });
    expect(tie?.cardId).toBe('cinder_guard');
  });

  it('cleans saved stats and drops damaged ones', () => {
    expect(sanitizeRunStats(undefined)).toBeUndefined();
    expect(sanitizeRunStats(null)).toBeUndefined();
    expect(sanitizeRunStats([])).toBeUndefined();
    expect(sanitizeRunStats('stats')).toBeUndefined();
    expect(sanitizeRunStats({ damageDealt: 10, cardsPlayed: 2 })).toBeUndefined();
    expect(sanitizeRunStats({ damageDealt: 10, cardsPlayed: -1, bondEarned: 0, cardDamage: {} })).toBeUndefined();
    expect(sanitizeRunStats({ damageDealt: Number.NaN, cardsPlayed: 1, bondEarned: 0, cardDamage: {} })).toBeUndefined();

    expect(
      sanitizeRunStats({
        damageDealt: 12.9,
        cardsPlayed: 3,
        bondEarned: 1e15,
        cardDamage: { ember_pounce: 7.8, not_a_card: 9, cinder_guard: -2, flicker_step: 0, blaze_rush: '4' },
      }),
    ).toEqual({
      damageDealt: 12,
      cardsPlayed: 3,
      bondEarned: RUN_STAT_MAX,
      cardDamage: { ember_pounce: 7 },
    });

    expect(sanitizeRunStats({ damageDealt: 0, cardsPlayed: 0, bondEarned: 0 })).toEqual({
      damageDealt: 0,
      cardsPlayed: 0,
      bondEarned: 0,
      cardDamage: {},
    });
  });

  it('keeps and cleans the defeat-recap fields when present', () => {
    expect(
      sanitizeRunStats({
        damageDealt: 5,
        cardsPlayed: 1,
        bondEarned: 0,
        cardDamage: {},
        damageTaken: 12.9,
        biggestHitTaken: { amount: 7.8, source: '  Ember Nip  ' },
      }),
    ).toEqual({
      damageDealt: 5,
      cardsPlayed: 1,
      cardDamage: {},
      bondEarned: 0,
      damageTaken: 12,
      biggestHitTaken: { amount: 7, source: 'Ember Nip' },
    });

    const clamped = sanitizeRunStats({
      damageDealt: 1,
      cardsPlayed: 1,
      bondEarned: 0,
      cardDamage: {},
      damageTaken: 1e15,
      biggestHitTaken: { amount: 1e15, source: 'x'.repeat(200) },
    });
    expect(clamped?.damageTaken).toBe(RUN_STAT_MAX);
    expect(clamped?.biggestHitTaken?.amount).toBe(RUN_STAT_MAX);
    expect(clamped?.biggestHitTaken?.source).toHaveLength(80);

    // Damaged optional fields are dropped instead of rejecting the whole report.
    expect(
      sanitizeRunStats({
        damageDealt: 1,
        cardsPlayed: 1,
        bondEarned: 0,
        cardDamage: {},
        damageTaken: -1,
        biggestHitTaken: { amount: 0, source: '' },
      }),
    ).toEqual({ damageDealt: 1, cardsPlayed: 1, bondEarned: 0, cardDamage: {} });
    expect(
      sanitizeRunStats({ damageDealt: 1, cardsPlayed: 1, bondEarned: 0, cardDamage: {}, biggestHitTaken: null })?.biggestHitTaken,
    ).toBeNull();
  });
});
