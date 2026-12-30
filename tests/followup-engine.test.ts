import { describe, expect, it } from 'vitest';
import { CARDS } from '../src/data/cards';
import { EARLY_WILD_IDS, LATE_WILD_IDS } from '../src/data/monsters';
import { RELIC_IDS } from '../src/data/relics';
import { createDefaultMeta } from '../src/game/save';
import {
  chooseRewardCard,
  continueFromVictory,
  createRun,
  endTurnAction,
  finalizeRun,
  leaveReward,
  playCardAction,
  resolveEnemyTurnAction,
  selectNode,
} from '../src/game/run';
import { createBattle } from '../src/game/combat';
import { buildEnemy, emptyStatus, getCurrentMove, getEnemyIntent, getMonsterDef } from '../src/game/rules';
import { getAvailableNodes } from '../src/game/map';
import {
  getStarterLoadout,
  getStarterLoadouts,
  isLoadoutUnlocked,
  LOADOUT_UNLOCK_BOND_LEVEL,
} from '../src/game/loadouts';
import {
  ASSIST_ENEMY_DAMAGE_MULTIPLIER,
  ASSIST_EXTRA_HP_MULTIPLIER,
  assistEnemyDamageMultiplier,
  assistPartyMaxHp,
  isAssistedRun,
} from '../src/game/assists';
import {
  applyRequestEvents,
  claimCompletedRequest,
  ensureActiveRequest,
  getRequestDef,
  REQUESTS,
  resetRequestForBattle,
} from '../src/game/requests';
import { evaluateMilestones, getMilestoneProgress, MILESTONES, MILESTONE_IDS } from '../src/game/milestones';
import { appendBattleLog, MAX_BATTLE_LOG } from '../src/game/battleLog';
import { getDailySetup } from '../src/game/daily';
import { CHALLENGES } from '../src/game/challenges';
import type { CombatEvent, RunLogEntry, RunState } from '../src/game/types';

function enterWild(run: RunState): RunState {
  const node = getAvailableNodes(run).find((item) => item.type === 'wild');
  if (!node) throw new Error('No wild node available');
  return selectNode(run, node.id).run;
}

function prepareNeutralCindercubFight(run: RunState, hp = 100): RunState {
  const b = run.battle!;
  b.enemies[0].speciesId = 'cindercub';
  b.enemies[0].kind = 'wild';
  b.enemies[0].hp = hp;
  b.enemies[0].maxHp = hp;
  b.enemies[0].block = 0;
  b.enemies[0].burn = 0;
  b.enemies[0].weak = 0;
  b.enemies[0].vulnerable = 0;
  b.enemies[0].strength = 0;
  b.enemies[0].patternIndex = 0;
  b.enemies[0].enraged = false;
  return run;
}

function wonRun(overrides: Partial<RunState> = {}): RunState {
  const run = structuredClone(createRun('emberkit', { seed: 123 }));
  run.phase = 'won';
  run.path = [run.map.rows[0][0].id];
  run.battlesWon = 1;
  run.endedAt = 1_700_000_000_000;
  return { ...run, ...overrides };
}

describe('alternate starter loadouts', () => {
  it('gives every starter a 9-card classic and alternate deck with valid cards', () => {
    for (const starterId of ['emberkit', 'tidepaw', 'mossling', 'voltfin']) {
      const loadouts = getStarterLoadouts(starterId);
      expect(loadouts).toHaveLength(2);
      expect(loadouts[0].id).toBe('classic');
      expect(loadouts[1].id).toBe('alternate');
      expect(loadouts[1].unlockBondLevel).toBe(LOADOUT_UNLOCK_BOND_LEVEL);
      for (const loadout of loadouts) {
        const total = loadout.deck.reduce((sum, entry) => sum + entry.copies, 0);
        expect(total).toBe(9);
        expect(loadout.deck.every((entry) => Boolean(CARDS[entry.cardId]))).toBe(true);
      }
    }
    expect(isLoadoutUnlocked('classic', 0)).toBe(true);
    expect(isLoadoutUnlocked('alternate', 1)).toBe(false);
    expect(isLoadoutUnlocked('alternate', LOADOUT_UNLOCK_BOND_LEVEL)).toBe(true);
  });

  it('uses the alternate deck only when unlocked and not forced to classic', () => {
    const alt = createRun('emberkit', {
      seed: 42,
      loadout: 'alternate',
      bondLevels: { emberkit: LOADOUT_UNLOCK_BOND_LEVEL },
    });
    expect(alt.starterLoadout).toBe('alternate');
    expect(alt.deck).toHaveLength(9);
    expect(alt.deck.filter((card) => card.cardId === 'blaze_rush')).toHaveLength(2);
    expect(alt.deck.filter((card) => card.cardId === 'flicker_step')).toHaveLength(2);
    expect(alt.deck.filter((card) => card.cardId === 'capture_orb')).toHaveLength(2);

    const locked = createRun('emberkit', {
      seed: 42,
      loadout: 'alternate',
      bondLevels: { emberkit: LOADOUT_UNLOCK_BOND_LEVEL - 1 },
    });
    expect(locked.starterLoadout).toBe('classic');
    expect(locked.deck.filter((card) => card.cardId === 'cinder_guard')).toHaveLength(2);
    const altLoadout = getStarterLoadout('emberkit', 'alternate');
    expect(altLoadout.deck.reduce((sum, entry) => sum + entry.copies, 0)).toBe(9);
  });

  it('forces the classic deck for Daily runs and the Wild Card challenge', () => {
    const daily = createRun('emberkit', {
      seed: 42,
      isDaily: true,
      dailyDate: '2026-12-27',
      loadout: 'alternate',
      bondLevels: { emberkit: 3 },
    });
    expect(daily.starterLoadout).toBe('classic');

    const wildCard = createRun('emberkit', {
      seed: 42,
      challengeId: 'random_starter',
      loadout: 'alternate',
      bondLevels: { emberkit: 3, tidepaw: 3, mossling: 3, voltfin: 3 },
    });
    expect(wildCard.starterLoadout).toBe('classic');
    expect(wildCard.deck).toHaveLength(9);
  });
});

describe('assist mode', () => {
  it('boosts starting party HP and lowers enemy damage in both intent and the real turn', () => {
    const assists = { extraHp: true, softerEnemies: true };
    const run = createRun('emberkit', { seed: 777, assists });
    expect(run.assists).toEqual(assists);
    expect(isAssistedRun(run)).toBe(true);
    expect(run.party[0].maxHp).toBe(Math.round(getMonsterDef('emberkit').maxHp * ASSIST_EXTRA_HP_MULTIPLIER));
    expect(run.party[0].hp).toBe(run.party[0].maxHp);
    expect(assistEnemyDamageMultiplier(assists)).toBe(ASSIST_ENEMY_DAMAGE_MULTIPLIER);

    const plainBattle = prepareNeutralCindercubFight(enterWild(createRun('emberkit', { seed: 777 })));
    const assistBattle = prepareNeutralCindercubFight(enterWild(createRun('emberkit', { seed: 777, assists })));
    expect(assistBattle.battle!.enemies[0].assistDamageMult).toBe(ASSIST_ENEMY_DAMAGE_MULTIPLIER);
    const activeDef = getMonsterDef('emberkit');
    const plainIntent = getEnemyIntent(plainBattle.battle!.enemies[0], activeDef, emptyStatus());
    const assistIntent = getEnemyIntent(assistBattle.battle!.enemies[0], activeDef, emptyStatus());
    expect(plainIntent.isAttack).toBe(true);
    expect(assistIntent.totalDamage!).toBeLessThan(plainIntent.totalDamage!);

    const plainEnemy = structuredClone(plainBattle);
    plainEnemy.battle!.phase = 'enemy';
    const assistEnemy = structuredClone(assistBattle);
    assistEnemy.battle!.phase = 'enemy';
    const plainRes = resolveEnemyTurnAction(plainEnemy);
    const assistRes = resolveEnemyTurnAction(assistEnemy);
    const plainLoss = plainEnemy.party[0].hp - plainRes.run.party[0].hp;
    const assistLoss = assistEnemy.party[0].hp - assistRes.run.party[0].hp;
    expect(plainLoss).toBeGreaterThan(assistLoss);
    expect(assistLoss).toBeGreaterThan(0);
  });

  it('gives caught wildkin the extra HP boost too', () => {
    const run = prepareNeutralCindercubFight(enterWild(createRun('emberkit', { seed: 777, assists: { extraHp: true, softerEnemies: false } })), 100);
    const battle = run.battle!;
    battle.enemies[0].hp = 1;
    expect(battle.enemies[0].hp * 10).toBeLessThan(battle.enemies[0].maxHp * 3);
    battle.energy = 3;
    battle.hand = [{ uid: 'capture_test', cardId: 'capture_orb', upgraded: false }];
    const res = playCardAction(run, 0);
    expect(res.run.phase).toBe('victory');
    expect(res.run.reward?.caught?.speciesId).toBe('cindercub');
    const rewardRun = continueFromVictory(res.run).run;
    expect(rewardRun.phase).toBe('reward');
    expect(rewardRun.reward?.caught?.speciesId).toBe('cindercub');
    const recruit = res.run.party.find((member) => member.speciesId === 'cindercub');
    expect(recruit).toBeTruthy();
    const expectedMax = assistPartyMaxHp(getMonsterDef('cindercub').maxHp, res.run.assists);
    expect(expectedMax).toBe(Math.round(getMonsterDef('cindercub').maxHp * ASSIST_EXTRA_HP_MULTIPLIER));
    expect(recruit?.maxHp).toBe(expectedMax);
    expect(recruit?.hp).toBe(Math.round(expectedMax * 0.5));
  });

  it('keeps assisted runs out of best scores, records and unlocks', () => {
    const meta = createDefaultMeta();
    const res = finalizeRun(wonRun({ assists: { extraHp: true, softerEnemies: false } }), meta);
    expect(res.run.resultRecorded).toBe(true);
    expect(res.run.score).toBeGreaterThan(0);
    expect(res.meta.bestScore).toBe(0);
    expect(res.meta.highestFloor).toBe(0);
    expect(res.meta.bestSummitFloor).toBe(0);
    expect(res.meta.runsPlayed).toBe(0);
    expect(res.meta.runsWon).toBe(0);
    expect(res.meta.unlockedStarters).not.toContain('voltfin');
    expect(res.meta.oathUnlocked).toBe(0);
    expect(res.meta.seedRecords).toEqual({});
    expect(res.meta.dailyResults).toEqual({});
    expect(res.meta.oathRecords).toEqual({});
    expect(res.run.newOath).toBeUndefined();
    expect(res.run.unlocks).toEqual([]);
    expect(res.run.newMilestones).toEqual([]);
    expect(res.meta.runHistory[0]).toMatchObject({
      won: true,
      assisted: true,
      deckSize: res.run.deck.length,
      partySize: res.run.party.length,
    });
    expect(res.meta.milestones).toEqual({});
  });

  it('keeps scored runs scored, unlocks Voltfin, records party and deck sizes, and unlocks milestones', () => {
    const res = finalizeRun(wonRun(), createDefaultMeta());
    expect(res.meta.bestScore).toBeGreaterThan(0);
    expect(res.meta.runsWon).toBe(1);
    expect(res.meta.unlockedStarters).toContain('voltfin');
    expect(res.meta.runHistory[0]).toMatchObject({ won: true, deckSize: res.run.deck.length, partySize: 1 });
    expect(res.meta.runHistory[0].assisted).toBeUndefined();
    expect(res.run.newMilestones).toContain('first_win');
    expect(res.meta.milestones.first_win).toBe(res.run.endedAt);
    expect(res.meta.equippedMilestone).toBe('first_win');
  });
});

describe('Wildkin requests', () => {
  it('defines one valid request for every recruitable wildkin and starts the starter request', () => {
    const recruitable = [...new Set([...EARLY_WILD_IDS, ...LATE_WILD_IDS, 'emberkit', 'tidepaw', 'mossling', 'voltfin'])];
    for (const speciesId of recruitable) {
      const def = REQUESTS.find((item) => item.speciesId === speciesId);
      expect(def, speciesId).toBeTruthy();
      expect(getRequestDef(def!.id)?.speciesId).toBe(speciesId);
    }
    const run = createRun('emberkit', { seed: 42 });
    expect(run.requests?.active?.defId).toBe('emberkit_three_flames');
    expect(run.requests?.active).toMatchObject({ speciesId: 'emberkit', progress: 0, target: 3, ready: false });
    expect(getRequestDef('emberkit_three_flames')?.description).toContain('Play 3 Fire cards');
  });

  it('tracks progress from combat events, completes on victory, pays bond and assigns the next species request', () => {
    let run = createRun('emberkit', { seed: 777 });
    run.party.push({ uid: 'm900', speciesId: 'cindercub', hp: 46, maxHp: 46 });
    run = prepareNeutralCindercubFight(enterWild(run), 999);
    const b = run.battle!;
    b.energy = 10;
    b.hand = Array.from({ length: 5 }, (_, index) => ({ uid: `t${index}`, cardId: 'ember_pounce', upgraded: false }));

    for (let i = 0; i < 3; i += 1) {
      const mid = playCardAction(run, 0);
      run = mid.run;
      expect(run.phase).toBe('battle');
    }
    expect(run.requests?.active?.progress).toBe(3);
    expect(run.requests?.active?.ready).toBeFalsy();
    expect(run.requests?.completed).toEqual([]);

    // Fourth Fire card kills the enemy: progress caps at 3, victory readies it, and spoils pay out.
    run.battle!.enemies[0].hp = 1;
    const res = playCardAction(run, 0);
    expect(res.run.phase).toBe('victory');
    expect(res.run.requests?.active).toBeNull();
    expect(res.run.requests?.completed).toContain('emberkit_three_flames');
    expect(res.run.reward?.requestResult).toMatchObject({
      defId: 'emberkit_three_flames',
      speciesId: 'emberkit',
      title: 'Keep the Hearth Lit',
      rewardText: '+3 bond with Emberkit',
    });
    const bondEvent = res.events.find((event) => event.type === 'bond' && event.label === 'Keep the Hearth Lit');
    expect(bondEvent).toMatchObject({ type: 'bond', speciesId: 'emberkit', amount: 3 });

    const rewardRun = continueFromVictory(res.run).run;
    expect(rewardRun.phase).toBe('reward');
    const picked = chooseRewardCard(rewardRun, null).run;
    const left = leaveReward(picked).run;
    expect(left.phase).toBe('map');
    expect(left.requests?.lastResult).toBeNull();
    expect(left.requests?.active?.defId).toBe('cindercub_smoke_sparks');
    expect(left.requests?.active?.progress).toBe(0);
  });

  it('resets battle progress at the start of the next battle and applies signature upgrades or fallback gold', () => {
    const run = createRun('emberkit', { seed: 5 });
    run.deck.push({ uid: 'sig-test', cardId: 'cinder_claw', upgraded: false });
    run.requests = {
      active: { defId: 'cindercub_smoke_sparks', speciesId: 'cindercub', progress: 1, target: 1, ready: false },
      completed: [],
      lastResult: null,
    };
    resetRequestForBattle(run);
    expect(run.requests.active).toMatchObject({ progress: 0, ready: false });

    const events: CombatEvent[] = [{ type: 'victory', reason: 'defeat' }];
    run.requests.active = { defId: 'cindercub_smoke_sparks', speciesId: 'cindercub', progress: 1, target: 1, ready: false };
    applyRequestEvents(run, events);
    expect(run.requests.active.ready).toBe(true);
    const summary = claimCompletedRequest(run, []);
    expect(summary?.rewardText).toBe('Cinder Claw+ upgraded');
    expect(run.deck.find((card) => card.uid === 'sig-test')?.upgraded).toBe(true);
    expect(run.requests.active).toBeNull();

    // A second Cindercub request with no un-upgraded signature card pays fallback gold instead.
    const beforeGold = run.gold;
    const beforeEarned = run.goldEarned;
    run.requests.active = { defId: 'cindercub_smoke_sparks', speciesId: 'cindercub', progress: 1, target: 1, ready: true };
    const fallback = claimCompletedRequest(run, []);
    expect(fallback?.rewardText).toBe('+20 gold (no signature card left to upgrade)');
    expect(run.gold).toBe(beforeGold + 20);
    expect(run.goldEarned).toBe(beforeEarned + 20);
  });

  it('returns no reward when the goal is not ready and tracks status requests from events', () => {
    const run = createRun('emberkit', { seed: 9 });
    run.requests = {
      active: { defId: 'coralisk_hushing_song', speciesId: 'coralisk', progress: 0, target: 2, ready: false },
      completed: [],
      lastResult: null,
    };
    const events: CombatEvent[] = [
      { type: 'status', target: 'enemy', status: 'weak', amount: 2 },
      { type: 'victory', reason: 'defeat' },
    ];
    applyRequestEvents(run, events);
    expect(run.requests.active).toMatchObject({ progress: 2, ready: true });
    const before = run.gold;
    const summary = claimCompletedRequest(run, []);
    expect(summary?.rewardText).toBe('+3 bond with Coralisk');
    expect(getRequestDef('coralisk_hushing_song')?.reward.type).toBe('bond');
    expect(run.gold).toBe(before);
    expect(claimCompletedRequest(run, [])).toBeNull();
    expect(applyRequestEvents(run, [{ type: 'victory', reason: 'defeat' }])).toBeUndefined();
  });
});

describe('battle log', () => {
  it('starts a log and records card plays, damage math, Block and HP changes', () => {
    const base = createRun('emberkit', { seed: 777 });
    base.relics.push('ember_charm');
    const run = prepareNeutralCindercubFight(enterWild(base), 100);
    expect(run.battle!.log?.[0]).toMatchObject({ turn: 1, kind: 'system' });
    expect(run.battle!.log?.[0]?.text).toContain('Battle start');
    const b = run.battle!;
    b.energy = 10;
    b.enemies[0].block = 2;
    b.hand = [{ uid: 'log-card', cardId: 'ember_pounce', upgraded: false }];

    const res = playCardAction(run, 0);
    expect(res.events[0]).toMatchObject({
      type: 'cardPlayed',
      cardId: 'ember_pounce',
      cardName: 'Ember Pounce',
      cost: 1,
      element: 'fire',
      cardType: 'attack',
      monsterId: 'emberkit',
      upgraded: false,
    });
    const log = res.run.battle!.log!;
    expect(log.some((entry) => entry.kind === 'card' && entry.text.includes('Played Ember Pounce'))).toBe(true);
    const damage = [...log].reverse().find((entry) => entry.kind === 'damage');
    expect(damage).toBeTruthy();
    // Emberkit (Fire) uses Ember Pounce (Fire) on Cindercub (Fire): 9 base x 1.25 same type = 11.25 -> 11.
    expect(damage!.text).toContain('Ember Pounce deals 11 damage to Cindercub');
    expect(damage!.text).toContain('2 absorbed by Block, 9 HP lost');
    expect(damage!.text).toContain('Enemy HP 100 → 91');
    expect(damage!.detail).toMatch(/Base 7 \+ 2 Fire relic = 9 base/);
    expect(damage!.detail).toContain('same type ×1.25 → 11 per hit');
    expect(damage!.detail).toContain('Enemy Block absorbed 2; 9 HP lost; HP 100 → 91.');
  });

  it('logs enemy attacks with scaled math, strength, statuses and Block absorption', () => {
    const plain = prepareNeutralCindercubFight(enterWild(createRun('emberkit', { seed: 777 })), 100);
    plain.battle!.enemies[0].strength = 1;
    const move = getCurrentMove(plain.battle!.enemies[0]);
    const ended = endTurnAction(plain);
    const res = resolveEnemyTurnAction(ended.run);
    const log = res.run.battle!.log!;
    expect(log.some((entry) => entry.kind === 'enemy' && entry.text === `Cindercub uses ${move.name}!`)).toBe(true);
    const damage = [...log].reverse().find((entry) => entry.kind === 'damage' && entry.text.startsWith(move.name));
    expect(damage).toBeTruthy();
    expect(damage!.detail).toMatch(/Base 6/);
    expect(damage!.detail).toContain('+ 1 Strength');
    expect(damage!.detail).toContain('→ 7 per hit');
    expect(damage!.detail).toMatch(/Block absorbed 0; 7 HP lost; HP 56 → 49\./);
    expect(log.some((entry) => entry.kind === 'system' && entry.text.includes('Turn 2 begins'))).toBe(true);
  });

  it('shows the Assisted multiplier in enemy attack details', () => {
    const assisted = prepareNeutralCindercubFight(
      enterWild(createRun('emberkit', { seed: 777, assists: { extraHp: false, softerEnemies: true } })),
      100,
    );
    const move = getCurrentMove(assisted.battle!.enemies[0]);
    const ended = endTurnAction(assisted);
    const res = resolveEnemyTurnAction(ended.run);
    const log = res.run.battle!.log!;
    const damage = [...log].reverse().find((entry) => entry.kind === 'damage' && entry.text.startsWith(move.name));
    expect(damage).toBeTruthy();
    expect(damage!.detail).toContain('Base 6 × 0.75 Assisted = 5');
    expect(damage!.detail).toContain('→ 5 per hit');
    expect(damage!.detail).toContain('HP 56 → 51');
  });

  it('logs Burn ticks with the ignore-Block rule and drops the stack by one', () => {
    const run = prepareNeutralCindercubFight(enterWild(createRun('emberkit', { seed: 777 })), 100);
    const b = run.battle!;
    b.partyStatus[b.activeUid].burn = 2;
    const ended = endTurnAction(run);
    const burn = [...ended.run.battle!.log!].reverse().find((entry) => entry.kind === 'damage' && entry.text.includes('Burn damage'));
    expect(burn).toBeTruthy();
    expect(burn!.detail).toBe('Burn 2 ignores Block and drops to 1. Emberkit HP 56 → 54.');
    expect(ended.run.battle!.partyStatus[b.activeUid].burn).toBe(1);
    expect(ended.run.battle!.log!.some((entry) => entry.text === 'Turn 1 ended.')).toBe(true);
  });

  it('caps the log at 80 entries while keeping increasing ids', () => {
    const battle = createBattle(createRun('emberkit', { seed: 1 }), [buildEnemy('wild', 0, 'cindercub')], 'n-0-0');
    for (let i = 0; i < 100; i += 1) {
      appendBattleLog(battle, { turn: 1 + Math.floor(i / 5), kind: 'system', text: `entry ${i}` });
    }
    expect(battle.log).toHaveLength(MAX_BATTLE_LOG);
    expect(battle.log![0].text).toBe('entry 20');
    expect(battle.log![battle.log!.length - 1].text).toBe('entry 99');
    expect(battle.log![battle.log!.length - 1].id).toBe(101);
    for (let i = 1; i < battle.log!.length; i += 1) {
      expect(battle.log![i].id).toBe(battle.log![i - 1].id + 1);
    }
  });
});

describe('milestones and Daily archive', () => {
  it('evaluates local milestones from scored history and ignores practice or assisted entries', () => {
    const meta = createDefaultMeta();
    meta.caughtSpecies = [...EARLY_WILD_IDS, ...LATE_WILD_IDS];
    meta.scoredCaughtSpecies = [...EARLY_WILD_IDS, ...LATE_WILD_IDS];
    const starters = ['emberkit', 'tidepaw', 'mossling', 'voltfin'];
    const entries: RunLogEntry[] = [];
    for (let i = 0; i < 10; i += 1) {
      entries.push({
        id: `r-${i}`,
        finishedAt: 1000 + i,
        starterId: starters[i % starters.length],
        seed: 100 + i,
        oath: i === 0 ? 3 : 0,
        isDaily: false,
        won: true,
        floor: 13,
        score: 200 + i,
        caught: 0,
        relics: i === 0 ? RELIC_IDS.slice(0, 5) : [RELIC_IDS[0]],
        party: i === 0 ? ['emberkit', 'tidepaw', 'mossling'] : ['emberkit'],
        summitLeg: i === 0 ? 2 : 0,
        ...(i < CHALLENGES.length ? { challengeId: CHALLENGES[i].id } : {}),
        deckSize: i === 0 ? 25 : 9,
        partySize: i === 0 ? 3 : 1,
      });
    }
    meta.runHistory = entries;
    meta.dailyResults = {
      '2026-12-25': { date: '2026-12-25', starterId: 'emberkit', score: 100, floor: 13, won: true },
      '2026-12-26': { date: '2026-12-26', starterId: 'tidepaw', score: 90, floor: 10, won: false },
      '2026-12-27': { date: '2026-12-27', starterId: 'mossling', score: 110, floor: 13, won: true },
    };
    const res = evaluateMilestones(meta, 5000);
    expect(res.newlyUnlocked).toHaveLength(MILESTONES.length);
    expect([...res.newlyUnlocked].sort()).toEqual([...MILESTONE_IDS].sort());
    expect(res.meta.milestones.first_win).toBe(5000);
    expect(res.meta.equippedMilestone).toBe('first_catch');
    const again = evaluateMilestones(res.meta, 9000);
    expect(again.newlyUnlocked).toEqual([]);
    expect(again.meta).toBe(res.meta);

    const ignored = createDefaultMeta();
    ignored.runHistory = [
      { ...entries[0], id: 'assisted', assisted: true },
      { ...entries[0], id: 'practice', dailyPractice: true },
      { ...entries[1], id: 'assisted-two', assisted: true, seed: 999 },
    ];
    expect(evaluateMilestones(ignored, 1).newlyUnlocked).toEqual([]);
    expect(getMilestoneProgress(ignored, 'collector').current).toBe(0);
  });

  it('counts catch milestones from scored runs only', () => {
    const caughtOnly = createDefaultMeta();
    caughtOnly.caughtSpecies = ['cindercub'];
    expect(evaluateMilestones(caughtOnly, 1).newlyUnlocked).not.toContain('first_catch');

    const assisted = finalizeRun(
      wonRun({ caughtSpecies: ['cindercub'], totalCaught: 1, assists: { extraHp: true, softerEnemies: false } }),
      createDefaultMeta(),
    );
    expect(assisted.meta.scoredCaughtSpecies).toEqual([]);
    expect(assisted.meta.milestones.first_catch).toBeUndefined();

    const archived = finalizeRun(
      wonRun({ caughtSpecies: ['cindercub'], totalCaught: 1, isDaily: true, dailyDate: '2026-12-27', dailyPractice: true, dailyArchive: true }),
      createDefaultMeta(),
    );
    expect(archived.meta.scoredCaughtSpecies).toEqual([]);
    expect(archived.meta.milestones.first_catch).toBeUndefined();

    const scored = finalizeRun(wonRun({ caughtSpecies: ['cindercub'], totalCaught: 1 }), createDefaultMeta());
    expect(scored.meta.scoredCaughtSpecies).toEqual(['cindercub']);
    expect(scored.meta.milestones.first_catch).toBe(scored.run.endedAt);
    expect(scored.run.newMilestones).toContain('first_catch');
  });

  it('creates Daily archive runs with the past setup, classic deck, no assists and practice flags', () => {
    const setup = getDailySetup('2026-12-27');
    const run = createRun('emberkit', {
      seed: setup.seed,
      oath: setup.oath,
      isDaily: true,
      dailyDate: '2026-12-27',
      dailyArchive: true,
      dailyPractice: true,
      challengeId: null,
      loadout: 'alternate',
      assists: { extraHp: true, softerEnemies: true },
      bondLevels: { emberkit: 3 },
    });
    expect(run.isDaily).toBe(true);
    expect(run.dailyDate).toBe('2026-12-27');
    expect(run.dailyArchive).toBe(true);
    expect(run.dailyPractice).toBe(true);
    expect(run.dailyRuleId).toBe(setup.rule.id);
    expect(run.starterId).toBe(setup.starterId);
    expect(run.seed).toBe(setup.seed);
    expect(run.oath).toBe(setup.oath);
    expect(run.starterLoadout).toBe('classic');
    expect(isAssistedRun(run)).toBe(false);
    expect(run.assists).toEqual({ extraHp: false, softerEnemies: false });
  });

  it('keeps archive practice history marked without scoring it', () => {
    const setup = getDailySetup('2026-12-27');
    const run = wonRun({
      starterId: setup.starterId,
      seed: setup.seed,
      oath: setup.oath,
      isDaily: true,
      dailyDate: '2026-12-27',
      dailyArchive: true,
      dailyPractice: true,
    });
    const res = finalizeRun(run, createDefaultMeta());
    expect(res.meta.bestScore).toBe(0);
    expect(res.meta.dailyResults).toEqual({});
    expect(res.meta.runsPlayed).toBe(0);
    expect(res.meta.runHistory[0]).toMatchObject({ dailyPractice: true, dailyArchive: true });
    expect(res.meta.runHistory[0].assisted).toBeUndefined();
  });
});
