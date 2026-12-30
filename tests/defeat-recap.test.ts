import { describe, expect, it } from 'vitest';
import { MONSTERS } from '../src/data/monsters';
import { buildDefeatRecap } from '../src/game/defeatRecap';
import { createRun } from '../src/game/run';
import type { BattleState, RunState } from '../src/game/types';

function lostRun(patch: Partial<RunState> = {}): RunState {
  return { ...createRun('emberkit', { seed: 7 }), phase: 'lost', ...patch };
}

function fakeBattle(patch: Partial<BattleState> & { enemies: Array<{ speciesId: string; hp?: number }> }): BattleState {
  return { turn: 1, targetIndex: 0, ...patch } as unknown as BattleState;
}

describe('defeat recap', () => {
  it('returns null unless the run was lost', () => {
    expect(buildDefeatRecap(createRun('emberkit', { seed: 7 }))).toBeNull();
    expect(buildDefeatRecap(lostRun({ phase: 'won' }))).toBeNull();
    expect(buildDefeatRecap(lostRun({ phase: 'map' }))).toBeNull();
  });

  it('explains who ended the climb, the floor, turns and damage', () => {
    const run = lostRun({
      path: ['n-0-0', 'n-1-1'],
      defeatReason: 'Cindercub',
      stats: {
        damageDealt: 40,
        cardsPlayed: 9,
        cardDamage: {},
        bondEarned: 2,
        damageTaken: 1234,
        biggestHitTaken: { amount: 41, source: 'Ember Nip' },
      },
      battle: fakeBattle({
        turn: 6,
        targetIndex: 0,
        enemies: [{ speciesId: 'cindercub' }],
      }),
    });
    const recap = buildDefeatRecap(run);
    expect(recap).not.toBeNull();
    expect(recap).toMatchObject({
      floor: 3,
      enemyName: 'Cindercub',
      fatalTurn: 6,
      damageTaken: 1234,
      biggestHit: { amount: 41, source: 'Ember Nip' },
    });
    expect(recap?.lines).toEqual([
      'Defeated by Cindercub on floor 3.',
      'The final battle lasted 6 turns.',
      'Took 1,234 HP of damage this climb.',
      'Biggest hit taken: 41 from Ember Nip.',
    ]);
  });

  it('falls back to the targeted saved enemy and tolerates missing stats', () => {
    const targetName = MONSTERS.sparkit?.name ?? 'Sparkit';
    const run = lostRun({
      defeatReason: undefined,
      battle: fakeBattle({
        turn: 1,
        targetIndex: 1,
        enemies: [
          { speciesId: 'cindercub', hp: 0 },
          { speciesId: 'sparkit', hp: 5 },
        ],
      }),
    });
    const recap = buildDefeatRecap(run);
    expect(recap?.floor).toBe(1);
    expect(recap?.enemyName).toBe(targetName);
    expect(recap?.fatalTurn).toBe(1);
    expect(recap?.damageTaken).toBe(0);
    expect(recap?.biggestHit).toBeUndefined();
    expect(recap?.lines).toEqual([`Defeated by ${targetName} on floor 1.`, 'The final battle lasted 1 turn.']);

    const noBattle = lostRun({ defeatReason: undefined });
    const bare = buildDefeatRecap(noBattle);
    expect(bare?.enemyName).toBe('The Spire');
    expect(bare?.fatalTurn).toBeUndefined();
    expect(bare?.lines).toEqual(['Defeated by The Spire on floor 1.']);
  });

  it('prefers a living enemy over the targeted slot when the target has fallen', () => {
    const aliveName = MONSTERS.sparkit?.name ?? 'Sparkit';
    const run = lostRun({
      defeatReason: undefined,
      battle: fakeBattle({
        targetIndex: 0,
        enemies: [
          { speciesId: 'cindercub', hp: 0 },
          { speciesId: 'sparkit', hp: 4 },
        ],
      }),
    });
    // Slot 0 is still present, so the target lookup wins while the slot exists.
    expect(buildDefeatRecap(run)?.enemyName).toBe(MONSTERS.cindercub?.name ?? 'Cindercub');

    const shifted = lostRun({
      defeatReason: undefined,
      battle: fakeBattle({
        targetIndex: 5,
        enemies: [
          { speciesId: 'cindercub', hp: 0 },
          { speciesId: 'sparkit', hp: 4 },
        ],
      }),
    });
    expect(buildDefeatRecap(shifted)?.enemyName).toBe(aliveName);
  });

  it('counts Summit floors past 13', () => {
    const run = lostRun({ path: ['n-0-0'], summitLeg: 1, defeatReason: 'Magmaw' });
    const recap = buildDefeatRecap(run);
    expect(recap?.floor).toBe(15);
    expect(recap?.lines[0]).toBe('Defeated by Magmaw on floor 15.');
  });

  it('ignores damaged optional stats gracefully', () => {
    const run = lostRun({
      defeatReason: 'Cindercub',
      stats: {
        damageDealt: 1,
        cardsPlayed: 1,
        cardDamage: {},
        bondEarned: 0,
        damageTaken: Number.NaN,
        biggestHitTaken: { amount: 0, source: '' },
      },
    });
    const recap = buildDefeatRecap(run);
    expect(recap?.damageTaken).toBe(0);
    expect(recap?.biggestHit).toBeUndefined();
    expect(recap?.lines).toEqual(['Defeated by Cindercub on floor 1.', 'Took 0 HP of damage this climb.']);
  });
});
