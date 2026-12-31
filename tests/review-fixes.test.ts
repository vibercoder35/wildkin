import { describe, expect, it } from 'vitest';
import { createBattle } from '../src/game/combat';
import { createRun, chooseRewardCard, chooseRewardRelic, continueFromVictory, finalizeRun, leaveReward, playCardAction } from '../src/game/run';
import { buildEnemy } from '../src/game/rules';
import { GAUNTLET_IDLE_GAP_MS, getGauntletTimeMs } from '../src/game/gauntlet';
import { createDefaultMeta, migrateRun } from '../src/game/save';
import { settleRunAction } from '../src/game/useGame';
import type { CardInstance, CombatEvent, RunState } from '../src/game/types';

function handCard(cardId = 'ember_pounce'): CardInstance {
  return { uid: 'review-test-card', cardId, upgraded: false };
}

/** Win a normal Spire boss fight, open its reward, and leave the reward screen. */
function winBossThroughReward(run: RunState): RunState {
  const next = structuredClone(run);
  next.phase = 'battle';
  next.currentNodeId = 'boss';
  const boss = buildEnemy('boss', 12, 'gloomstag', undefined, 0);
  const battle = createBattle(next, [boss], 'boss');
  const enemy = battle.enemies[0];
  enemy.hp = 1;
  enemy.block = 0;
  enemy.burn = 0;
  enemy.weak = 0;
  enemy.vulnerable = 0;
  enemy.strength = 0;
  enemy.enraged = true;
  battle.energy = 99;
  battle.hand = [handCard()];
  next.battle = battle;
  const won = playCardAction(next, 0).run;
  const reward = continueFromVictory(won).run;
  let leaving = chooseRewardCard(reward, null).run;
  if (leaving.reward?.relicChoiceMade === false) leaving = chooseRewardRelic(leaving, null).run;
  return leaveReward(leaving).run;
}

/** Win the current Gauntlet battle in one card play and open its reward screen. */
function openGauntletReward(run: RunState): RunState {
  const next = structuredClone(run);
  const battle = next.battle!;
  const enemy = battle.enemies[0];
  enemy.hp = 1;
  enemy.block = 0;
  enemy.burn = 0;
  enemy.weak = 0;
  enemy.vulnerable = 0;
  enemy.strength = 0;
  enemy.enraged = true;
  battle.energy = 99;
  battle.hand = [handCard()];
  const won = playCardAction(next, 0).run;
  return continueFromVictory(won).run;
}

function leaveGauntletReward(run: RunState): RunState {
  let next = chooseRewardCard(run, null).run;
  if (next.reward?.relicChoiceMade === false) next = chooseRewardRelic(next, null).run;
  return leaveReward(next).run;
}

describe('won-run recaps keep final battle turns', () => {
  it('stores final turns for a normal boss win that leaves the reward screen', () => {
    const run = createRun('emberkit', { seed: 31 });
    const won = winBossThroughReward(run);
    expect(won.phase).toBe('won');
    expect(won.battle).toBeNull();
    expect(won.finalBattleTurns?.length).toBeGreaterThan(0);

    const finalized = finalizeRun(won, createDefaultMeta());
    const recap = finalized.meta.runHistory[0].recap;
    expect(recap).toBeDefined();
    expect(recap?.finalTurns.length).toBeGreaterThan(0);
    expect(recap?.finalTurns.map((turn) => turn.turn)).toContain(1);
    expect(recap?.finalTurns.flatMap((turn) => turn.entries).length).toBeGreaterThan(0);
  });

  it('keeps final turns for a cleared Gauntlet run', () => {
    let run = createRun('emberkit', { gauntlet: true, seed: 99 });
    for (let round = 1; round <= 3; round += 1) {
      run = openGauntletReward(run);
      run = leaveGauntletReward(run);
    }
    expect(run.phase).toBe('won');
    expect(run.battle).toBeNull();
    expect(run.finalBattleTurns?.length).toBeGreaterThan(0);

    const finalized = finalizeRun(run, createDefaultMeta());
    const entry = finalized.meta.runHistory[0];
    expect(entry.gauntlet).toBe(true);
    expect(entry.recap?.finalTurns.length).toBeGreaterThan(0);
  });

  it('normalizes finalBattleTurns on save migration and drops damaged data', () => {
    const run = createRun('emberkit', { seed: 32 });
    run.finalBattleTurns = [{ turn: 2, entries: [{ kind: 'card', text: 'Played Ember Pounce.' }] }];
    const clean = migrateRun(JSON.parse(JSON.stringify(run)));
    expect(clean?.finalBattleTurns).toEqual(run.finalBattleTurns);

    const damaged = JSON.parse(JSON.stringify(run)) as Record<string, unknown>;
    damaged.finalBattleTurns = [{ turn: 'bad', entries: [] }];
    const migrated = migrateRun(damaged);
    expect(migrated).not.toBeNull();
    expect(migrated?.finalBattleTurns).toBeUndefined();
  });
});

describe('Gauntlet progression isolation', () => {
  it('applies stats but not bond or codex progress during gauntlet actions', () => {
    const meta = createDefaultMeta();
    const run = createRun('emberkit', { gauntlet: true, seed: 123 });
    const events: CombatEvent[] = [
      { type: 'bond', speciesId: 'emberkit', amount: 2 },
      {
        type: 'damage',
        target: 'enemy',
        amount: 12,
        blocked: 0,
        effectiveness: 'neutral',
        source: 'attack',
      },
    ];

    const settled = settleRunAction(meta, { run, events });

    expect(settled.run?.stats?.damageDealt).toBe(12);
    expect(settled.meta.bonds).toEqual(meta.bonds);
    expect(settled.meta.seenSpecies).toEqual(meta.seenSpecies);
    expect(settled.meta.seenCards).toEqual(meta.seenCards);
    expect(settled.meta.seenRelics).toEqual(meta.seenRelics);
    expect(settled.meta.scoredCaughtSpecies).toEqual(meta.scoredCaughtSpecies);
    expect(settled.run?.recentBondGains ?? {}).toEqual({});
  });

  it('records gauntlet bests without changing promotion or normal records on a win', () => {
    const meta = createDefaultMeta();
    const run = createRun('emberkit', { gauntlet: true, seed: 321 });
    run.phase = 'won';
    run.battle = null;
    run.endedAt = Date.now() + 60_000;
    run.gauntlet = { ...run.gauntlet!, cleared: 3 };
    const events: CombatEvent[] = [
      { type: 'bond', speciesId: 'emberkit', amount: 2 },
      { type: 'damage', target: 'enemy', amount: 8, blocked: 0, effectiveness: 'neutral', source: 'attack' },
    ];

    const settled = settleRunAction(meta, { run, events });

    expect(settled.meta.gauntletRuns).toBe(1);
    expect(settled.meta.gauntletClears).toBe(1);
    expect(settled.meta.gauntletBestScore).toBeGreaterThan(0);
    expect(settled.meta.gauntletBestTimeMs).toBeDefined();
    expect(settled.meta.bestScore).toBe(meta.bestScore);
    expect(settled.meta.runsWon).toBe(meta.runsWon);
    expect(settled.meta.bonds).toEqual(meta.bonds);
    expect(settled.meta.seenSpecies).toEqual(meta.seenSpecies);
    expect(settled.meta.seenCards).toEqual(meta.seenCards);
    expect(settled.meta.seenRelics).toEqual(meta.seenRelics);
    expect(settled.meta.unlockedStarters).toEqual(meta.unlockedStarters);
    expect(settled.meta.oathUnlocked).toBe(meta.oathUnlocked);
    expect(settled.meta.milestones).toEqual(meta.milestones);
    expect(settled.meta.runHistory[0]?.gauntlet).toBe(true);
  });
});

describe('Gauntlet active time', () => {
  it('counts short gaps between actions and skips long idle or offline gaps', () => {
    const meta = createDefaultMeta();
    const start = 1_000_000;
    const base = createRun('emberkit', { gauntlet: true, seed: 5 });
    base.gauntlet = { ...base.gauntlet!, startedAt: start, elapsedMs: 0, lastTickAt: start };

    let res = settleRunAction(meta, { run: base, events: [] }, start + 30_000);
    expect(res.run?.gauntlet?.elapsedMs).toBe(30_000);

    const offlineAt = start + 5 * 60 * 60 * 1000;
    res = settleRunAction(meta, { run: res.run!, events: [] }, offlineAt);
    expect(res.run?.gauntlet?.elapsedMs).toBe(30_000);

    res = settleRunAction(meta, { run: res.run!, events: [] }, offlineAt + 12_000);
    expect(res.run?.gauntlet?.elapsedMs).toBe(42_000);
    expect(getGauntletTimeMs(res.run!)).toBe(42_000);

    res = settleRunAction(
      meta,
      { run: res.run!, events: [] },
      offlineAt + 12_000 + GAUNTLET_IDLE_GAP_MS + 1,
    );
    expect(res.run?.gauntlet?.elapsedMs).toBe(42_000);
  });

  it('drops damaged gauntlet timer fields on save migration', () => {
    const run = createRun('emberkit', { gauntlet: true, seed: 6 });
    const damaged = JSON.parse(JSON.stringify(run)) as { gauntlet: Record<string, unknown> };
    damaged.gauntlet.elapsedMs = Number.MAX_SAFE_INTEGER;
    damaged.gauntlet.lastTickAt = -5;
    const migrated = migrateRun(damaged);
    expect(migrated).not.toBeNull();
    expect(migrated?.gauntlet?.elapsedMs).toBeUndefined();
    expect(migrated?.gauntlet?.lastTickAt).toBeUndefined();
  });
});
