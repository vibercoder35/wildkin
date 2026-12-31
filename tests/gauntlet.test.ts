import { describe, expect, it } from 'vitest';
import { BOSS_IDS, MONSTERS } from '../src/data/monsters';
import { CARDS } from '../src/data/cards';
import {
  GAUNTLET_BETWEEN_HEAL_PERCENT,
  GAUNTLET_ROUNDS,
  buildGauntletReplayOptions,
  computeGauntletScore,
  formatGauntletShareText,
  formatGauntletTime,
  getGauntletCleared,
  getGauntletCompanions,
  getGauntletOrder,
  getGauntletRoundHpMult,
  getGauntletScoreBreakdown,
  getGauntletTimeMs,
  getGauntletWarden,
} from '../src/game/gauntlet';
import {
  canAbandon,
  chooseRewardCard,
  chooseRewardRelic,
  continueFromVictory,
  continueSummit,
  createRun,
  finalizeRun,
  leaveReward,
  playCardAction,
} from '../src/game/run';
import { formatLogOutcome, formatRunLogShareText } from '../src/game/records';
import { getMilestoneProgress, isScoredHistoryEntry } from '../src/game/milestones';
import { createDefaultMeta, exportSaveText, isValidRun, migrateRun, normalizeMeta, parseImportedSave } from '../src/game/save';
import type { CardInstance, MetaState, RunLogEntry, RunState } from '../src/game/types';

function makeHandCard(cardId = 'ember_pounce'): CardInstance {
  return { uid: 'gauntlet-test-card', cardId, upgraded: false };
}

/** Win the current gauntlet battle in one card play by dropping the Warden to 1 HP. */
function winRound(run: RunState): RunState {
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
  battle.hand = [makeHandCard('ember_pounce')];
  const result = playCardAction(next, 0);
  return result.run;
}

/** Continue from victory, skip the reward card and any held-item choice, and leave the reward. */
function finishReward(run: RunState): RunState {
  let next = continueFromVictory(run).run;
  expect(next.phase).toBe('reward');
  next = chooseRewardCard(next, null).run;
  if (next.reward?.relicChoiceMade === false) {
    next = chooseRewardRelic(next, null).run;
  }
  return leaveReward(next).run;
}

/** Play all three Warden rounds and stop on the final result screen. */
function playGauntletToEnd(seed: number, starterId = 'emberkit'): RunState {
  let run = createRun(starterId, { gauntlet: true, seed });
  for (let round = 1; round <= GAUNTLET_ROUNDS; round += 1) {
    run = winRound(run);
    expect(run.gauntlet?.cleared).toBe(round);
    run = finishReward(run);
  }
  return run;
}

describe('Warden Gauntlet setup', () => {
  it('builds a ready three-member party, three-Warden order and round 1 battle', () => {
    const run = createRun('emberkit', { gauntlet: true, seed: 4242 });
    const order = getGauntletOrder(4242);

    expect(run.gauntlet).toBeDefined();
    expect(run.gauntlet).toMatchObject({ round: 1, totalRounds: 3, cleared: 0 });
    expect(run.gauntlet?.order).toEqual(order);
    expect(order).toHaveLength(3);
    expect(new Set(order).size).toBe(3);
    expect([...order].sort()).toEqual([...BOSS_IDS].sort());

    expect(run.party).toHaveLength(3);
    expect(run.party[0].speciesId).toBe('emberkit');
    const companions = run.party.slice(1).map((m) => m.speciesId);
    expect(new Set(companions).size).toBe(2);
    expect(companions).toEqual(getGauntletCompanions(4242));
    for (const id of companions) {
      const def = MONSTERS[id];
      expect(def.role).toBe('wild');
      expect(def.recruitable).toBe(true);
      expect(def.signatureCards.length).toBeGreaterThan(0);
      for (const cardId of def.signatureCards) {
        expect(CARDS[cardId]).toBeDefined();
        expect(run.deck.some((card) => card.cardId === cardId)).toBe(true);
      }
    }
    expect(run.deck.length).toBe(17);
    expect(run.party.every((m) => m.hp === m.maxHp)).toBe(true);

    expect(run.oath).toBe(0);
    expect(run.isDaily).toBe(false);
    expect(run.challengeId).toBeNull();
    expect(run.pacts).toEqual([]);
    expect(run.summitLeg).toBe(0);
    expect(run.path).toEqual([]);
    expect(run.currentNodeId).toBeNull();
    expect(run.requests?.active).toBeNull();
    expect(run.assists).toEqual({ extraHp: false, softerEnemies: false });

    expect(run.phase).toBe('battle');
    expect(run.battle?.kind).toBe('boss');
    expect(run.battle?.enemies).toHaveLength(1);
    expect(run.battle?.enemies[0].speciesId).toBe(order[0]);
    expect(run.battle?.nodeId).toBe('boss');
    expect(run.battle?.log?.some((entry) => /Warden Gauntlet — Round 1 of 3/.test(entry.text))).toBe(true);
  });

  it('is deterministic by seed, varies order across seeds and supports alternate loadouts only when unlocked', () => {
    const a = createRun('tidepaw', { gauntlet: true, seed: 99 });
    const b = createRun('tidepaw', { gauntlet: true, seed: 99 });
    expect(a.gauntlet?.order).toEqual(b.gauntlet?.order);
    expect(getGauntletCompanions(99)).toEqual(getGauntletCompanions(99));
    expect(getGauntletRoundHpMult(1)).toBe(1);
    expect(getGauntletRoundHpMult(2)).toBeCloseTo(1.1);
    expect(getGauntletRoundHpMult(3)).toBeCloseTo(1.2);

    const orders = new Set(Array.from({ length: 20 }, (_, index) => getGauntletOrder(index + 1).join(',')));
    expect(orders.size).toBeGreaterThan(1);
    for (const order of orders) {
      expect(order.split(',')).toHaveLength(3);
      expect(new Set(order.split(',')).size).toBe(3);
    }

    const locked = createRun('emberkit', { gauntlet: true, seed: 12, loadout: 'alternate' });
    expect(locked.starterLoadout).toBe('classic');
    const unlocked = createRun('emberkit', {
      gauntlet: true,
      seed: 12,
      loadout: 'alternate',
      bondLevels: { emberkit: 2 },
    });
    expect(unlocked.starterLoadout).toBe('alternate');

    // Even if Daily or challenge options are passed, gauntlet ignores them.
    const forced = createRun('emberkit', {
      gauntlet: true,
      seed: 12,
      isDaily: true,
      oath: 9,
      challengeId: 'random_starter',
    });
    expect(forced.oath).toBe(0);
    expect(forced.isDaily).toBe(false);
    expect(forced.challengeId).toBeNull();
    expect(forced.starterId).toBe('emberkit');
  });
});

describe('Warden Gauntlet flow', () => {
  it('runs three Warden fights, heals living party members between rounds and ends in victory after round 3', () => {
    let run = createRun('emberkit', { gauntlet: true, seed: 777 });
    const order = run.gauntlet!.order;
    const round1MaxHp = run.battle!.enemies[0].maxHp;

    // Round 1 win -> victory pause -> reward.
    run = winRound(run);
    expect(run.phase).toBe('victory');
    expect(run.gauntlet?.cleared).toBe(1);
    expect(run.reward?.gold).toBeGreaterThan(0);
    expect(run.reward?.nodeType).toBe('wild');
    expect(run.reward?.cardChoices.length).toBeGreaterThan(0);
    expect(run.reward?.relicChoices?.length).toBeGreaterThan(0);

    // Hurt the party before leaving the reward to prove the between-round heal works.
    run.party[0].hp = Math.max(1, run.party[0].maxHp - 100);
    run.party[1].hp = 0;
    const hpBefore = run.party[0].hp;
    const maxHp = run.party[0].maxHp;
    run = finishReward(run);

    expect(run.phase).toBe('battle');
    expect(run.gauntlet).toMatchObject({ round: 2, cleared: 1 });
    const expectedHeal = Math.max(1, Math.round(maxHp * GAUNTLET_BETWEEN_HEAL_PERCENT));
    expect(run.party[0].hp).toBe(Math.min(maxHp, hpBefore + expectedHeal));
    expect(run.party[1].hp).toBe(0);
    expect(run.gauntlet?.lastHeal).toBeGreaterThan(0);
    expect(run.battle?.enemies[0].speciesId).toBe(order[1]);
    expect(run.battle?.enemies[0].maxHp).toBeGreaterThan(round1MaxHp);
    expect(run.battle?.log?.some((entry) => /Gauntlet rest/.test(entry.text))).toBe(true);

    // Round 2 win: no Spire Pacts are offered in a gauntlet.
    run = winRound(run);
    expect(run.gauntlet?.cleared).toBe(2);
    expect(run.reward?.nodeType).toBe('wild');
    expect(run.reward?.pactOffer).toBeUndefined();
    run = finishReward(run);
    expect(run.phase).toBe('battle');
    expect(run.gauntlet).toMatchObject({ round: 3, cleared: 2 });
    expect(run.battle?.enemies[0].speciesId).toBe(order[2]);

    // Round 3 win: final Warden reward uses the boss result look, then the run ends.
    run = winRound(run);
    expect(run.gauntlet?.cleared).toBe(3);
    expect(run.gauntlet?.round).toBe(3);
    expect(run.reward?.nodeType).toBe('boss');
    run = finishReward(run);
    expect(run.phase).toBe('won');
    expect(run.endedAt).toBeDefined();
    expect(run.currentNodeId).toBeNull();
    expect(run.path).toEqual([]);
    expect(run.pendingSummitBoon).toBe(false);
    expect(getGauntletCleared(run)).toBe(3);
    expect(getGauntletWarden(run)).toBe(order[2]);
    expect(continueSummit(run).run.phase).toBe('won');
    expect(continueSummit(run).run.summitLeg).toBe(0);
    expect(canAbandon(run)).toBe(false);
  });

  it('records a loss on the current round without a clear time', () => {
    const base = createRun('emberkit', { gauntlet: true, seed: 31 });
    const lost = structuredClone(base);
    lost.id = 'gauntlet-loss';
    lost.gauntlet = { ...lost.gauntlet!, round: 2, cleared: 1, startedAt: 1_000_000 };
    lost.phase = 'lost';
    lost.endedAt = 1_007_500;
    lost.defeatReason = 'Terravore';
    if (lost.battle) {
      lost.battle.phase = 'lost';
      lost.battle.defeatedBy = 'Terravore';
    }
    const meta = createDefaultMeta();
    const finalized = finalizeRun(lost, meta);
    expect(finalized.run.score).toBe(computeGauntletScore(lost));
    expect(finalized.meta.gauntletRuns).toBe(1);
    expect(finalized.meta.gauntletClears).toBeUndefined();
    expect(finalized.meta.gauntletBestTimeMs).toBeUndefined();
    expect(finalized.meta.gauntletBestScore).toBe(finalized.run.score);
    const entry = finalized.meta.runHistory[0];
    expect(entry).toMatchObject({ gauntlet: true, won: false, floor: 1, score: finalized.run.score });
    expect(entry.gauntletTimeMs).toBeUndefined();
    expect(formatLogOutcome(entry)).toBe('Gauntlet · 1/3 Wardens');
    const share = formatRunLogShareText(entry);
    expect(share).toContain('Gauntlet · 1/3 Wardens');
    expect(share).toContain('Seed');
  });
});

describe('Warden Gauntlet records and scoring', () => {
  it('saves local best score and best clear time without changing Spire records, unlocks or milestones', () => {
    const finished = playGauntletToEnd(555);
    expect(finished.phase).toBe('won');
    finished.gauntlet = { ...finished.gauntlet!, startedAt: 1_000_000 };
    finished.endedAt = 1_030_000;

    const before = createDefaultMeta();
    before.bestScore = 1200;
    before.runsPlayed = 4;
    before.runsWon = 2;
    before.highestFloor = 13;
    before.totalCaught = 5;
    before.oathUnlocked = 3;
    before.bestSummitFloor = 20;
    before.starterRecords = { emberkit: { runs: 2, wins: 1, bestScore: 1200, bestFloor: 13 } };
    before.seedRecords = { '555': { seed: 555, starterId: 'emberkit', oath: 0, score: 900, floor: 13, won: true, at: 5 } };
    before.milestones = { first_friend: 123 };

    const { run, meta } = finalizeRun(finished, before);
    expect(run.resultRecorded).toBe(true);
    expect(run.unlocks).toEqual([]);
    expect(run.newMilestones).toEqual([]);
    expect(run.newOath).toBeUndefined();
    expect(run.score).toBe(computeGauntletScore(finished));
    expect(getGauntletTimeMs(run)).toBe(30_000);

    expect(meta.gauntletRuns).toBe(1);
    expect(meta.gauntletClears).toBe(1);
    expect(meta.gauntletBestScore).toBe(run.score);
    expect(meta.gauntletBestTimeMs).toBe(30_000);

    // Normal Spire records and unlocks are untouched.
    expect(meta.bestScore).toBe(1200);
    expect(meta.runsPlayed).toBe(4);
    expect(meta.runsWon).toBe(2);
    expect(meta.highestFloor).toBe(13);
    expect(meta.totalCaught).toBe(5);
    expect(meta.oathUnlocked).toBe(3);
    expect(meta.bestSummitFloor).toBe(20);
    expect(meta.unlockedStarters).toEqual(['emberkit', 'tidepaw', 'mossling']);
    expect(meta.starterRecords).toEqual(before.starterRecords);
    expect(meta.seedRecords).toEqual(before.seedRecords);
    expect(meta.milestones).toEqual(before.milestones);
    expect(meta.oathRecords).toEqual({});
    expect(meta.dailyResults).toEqual({});

    const entry = meta.runHistory[0];
    expect(entry).toMatchObject({
      id: run.id,
      starterId: 'emberkit',
      seed: 555,
      won: true,
      floor: 3,
      gauntlet: true,
      gauntletTimeMs: 30_000,
      summitLeg: 0,
      oath: 0,
      isDaily: false,
    });
    expect(entry.recap?.deck.length).toBeGreaterThan(0);
    expect(isScoredHistoryEntry(entry)).toBe(false);
    expect(getMilestoneProgress(meta, 'first_win').current).toBe(0);
    expect(getMilestoneProgress(meta, 'full_party').current).toBe(0);
    expect(getMilestoneProgress(meta, 'ten_seeds').current).toBe(0);
    expect(formatLogOutcome(entry)).toBe('Gauntlet cleared');
    expect(formatRunLogShareText(entry)).toContain('Gauntlet cleared');
    expect(formatRunLogShareText(entry)).toContain('0:30');
  });

  it('updates best score and best clear time only when a new gauntlet result is better', () => {
    const first = playGauntletToEnd(101);
    first.id = 'gauntlet-best-1';
    first.gauntlet = { ...first.gauntlet!, startedAt: 2_000_000 };
    first.endedAt = 2_030_000;
    first.gold = 0;
    const one = finalizeRun(first, createDefaultMeta()).meta;
    const firstScore = one.gauntletBestScore!;
    expect(one.gauntletBestTimeMs).toBe(30_000);

    const better = playGauntletToEnd(102);
    better.id = 'gauntlet-best-2';
    better.gauntlet = { ...better.gauntlet!, startedAt: 2_000_000 };
    better.endedAt = 2_012_000;
    better.gold += 1000;
    const two = finalizeRun(better, one).meta;
    expect(two.gauntletBestScore).toBe(computeGauntletScore(better));
    expect(two.gauntletBestScore!).toBeGreaterThan(firstScore);
    expect(two.gauntletBestTimeMs).toBe(12_000);
    expect(two.gauntletRuns).toBe(2);
    expect(two.gauntletClears).toBe(2);

    const worse = playGauntletToEnd(103);
    worse.id = 'gauntlet-best-3';
    worse.gauntlet = { ...worse.gauntlet!, startedAt: 2_000_000 };
    worse.endedAt = 2_050_000;
    worse.gold = 0;
    worse.party.forEach((m) => {
      m.hp = 1;
    });
    expect(computeGauntletScore(worse)).toBeLessThan(two.gauntletBestScore!);
    const three = finalizeRun(worse, two).meta;
    expect(three.gauntletBestScore).toBe(two.gauntletBestScore);
    expect(three.gauntletBestTimeMs).toBe(12_000);
    expect(three.gauntletRuns).toBe(3);
    expect(three.gauntletClears).toBe(3);
  });

  it('computes a documented breakdown and formats times', () => {
    const run = createRun('emberkit', { gauntlet: true, seed: 4 });
    run.deck[0].upgraded = true;
    run.relics = ['ember_charm'];
    run.gold = 31;
    const rows = getGauntletScoreBreakdown(run);
    expect(rows.reduce((sum, row) => sum + row.points, 0)).toBe(computeGauntletScore(run));
    expect(rows.find((row) => row.key === 'wardens')?.points).toBe(0);
    expect(rows.find((row) => row.key === 'upgrades')?.points).toBe(15);
    expect(rows.find((row) => row.key === 'relics')?.points).toBe(10);
    expect(rows.find((row) => row.key === 'gold')?.points).toBe(15);
    expect(rows.some((row) => row.key === 'clear')).toBe(false);

    expect(formatGauntletTime(0)).toBe('0:00');
    expect(formatGauntletTime(65_000)).toBe('1:05');
    expect(formatGauntletTime(3_665_000)).toBe('1:01:05');
    expect(getGauntletTimeMs({ gauntlet: { ...run.gauntlet!, startedAt: 1000 }, endedAt: 500 })).toBe(0);

    expect(
      formatGauntletShareText({
        starterId: 'emberkit',
        seed: 4,
        score: 1234,
        cleared: 3,
        won: true,
        timeMs: 65_000,
      }),
    ).toContain('Gauntlet cleared with Emberkit');
    expect(
      buildGauntletReplayOptions({ seed: 4, starterLoadout: 'alternate' }),
    ).toMatchObject({ gauntlet: true, seed: 4, loadout: 'alternate', oath: 0, challengeId: null, isDaily: false });
  });
});

describe('Warden Gauntlet saves and logs', () => {
  it('round-trips active, victory and reward gauntlet runs through save validation and import', () => {
    const active = createRun('emberkit', { gauntlet: true, seed: 202 });
    expect(isValidRun(active)).toBe(true);
    expect(migrateRun(active)?.gauntlet).toEqual(active.gauntlet);

    const victory = winRound(active);
    expect(victory.phase).toBe('victory');
    expect(isValidRun(victory)).toBe(true);

    const reward = continueFromVictory(victory).run;
    expect(reward.phase).toBe('reward');
    expect(reward.reward?.nodeType).toBe('wild');
    expect(isValidRun(reward)).toBe(true);

    const meta = createDefaultMeta();
    const exported = exportSaveText(meta, reward);
    const imported = parseImportedSave(exported);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.runs).toHaveLength(1);
      expect(imported.runs[0].gauntlet).toEqual(reward.gauntlet);
      expect(imported.runs[0].battle?.enemies[0].speciesId).toBe(reward.battle?.enemies[0].speciesId);
    }

    const nextRound = finishReward(reward);
    expect(nextRound.phase).toBe('battle');
    expect(isValidRun(nextRound)).toBe(true);
    const finished = finishReward(winRound(finishReward(winRound(nextRound))));
    expect(finished.phase).toBe('won');
    expect(isValidRun(finished)).toBe(true);
  });

  it('rejects damaged gauntlet state and keeps legacy and meta saves compatible', () => {
    const run = createRun('emberkit', { gauntlet: true, seed: 8 });
    const badRound = structuredClone(run);
    badRound.gauntlet = { ...badRound.gauntlet!, round: 0 };
    expect(isValidRun(badRound)).toBe(false);

    const badOrder = structuredClone(run);
    badOrder.gauntlet = { ...badOrder.gauntlet!, order: ['gloomstag', 'gloomstag', 'terravore'] };
    expect(isValidRun(badOrder)).toBe(false);

    const badTotal = structuredClone(run);
    badTotal.gauntlet = { ...badTotal.gauntlet!, totalRounds: 2 };
    expect(isValidRun(badTotal)).toBe(false);

    const badOath = structuredClone(run);
    badOath.oath = 3;
    expect(isValidRun(badOath)).toBe(false);

    const legacy = createRun('emberkit', { seed: 8 });
    expect(legacy.gauntlet).toBeUndefined();
    expect(isValidRun(legacy)).toBe(true);

    const defaultMeta = createDefaultMeta();
    expect(defaultMeta.gauntletBestScore).toBeUndefined();
    expect(defaultMeta.gauntletBestTimeMs).toBeUndefined();
    expect(defaultMeta.gauntletRuns).toBeUndefined();
    expect(defaultMeta.gauntletClears).toBeUndefined();

    const saved = normalizeMeta({
      ...defaultMeta,
      gauntletBestScore: 900,
      gauntletBestTimeMs: 12_345,
      gauntletRuns: 4,
      gauntletClears: 2,
    });
    expect(saved).toMatchObject({
      gauntletBestScore: 900,
      gauntletBestTimeMs: 12_345,
      gauntletRuns: 4,
      gauntletClears: 2,
    });
    const cleaned = normalizeMeta({
      ...defaultMeta,
      gauntletBestScore: -5,
      gauntletBestTimeMs: 'fast',
      gauntletRuns: 1.5,
      gauntletClears: -1,
    });
    expect(cleaned.gauntletBestScore).toBeUndefined();
    expect(cleaned.gauntletBestTimeMs).toBeUndefined();
    expect(cleaned.gauntletRuns).toBeUndefined();
    expect(cleaned.gauntletClears).toBeUndefined();
  });

  it('keeps gauntlet flags and times on Climb log entries through normalization', () => {
    const finished = playGauntletToEnd(88);
    finished.gauntlet = { ...finished.gauntlet!, startedAt: 5_000 };
    finished.endedAt = 74_000;
    const finalizedMeta = finalizeRun(finished, createDefaultMeta()).meta;
    const entry = finalizedMeta.runHistory[0];
    const meta = normalizeMeta({ ...finalizedMeta });
    const stored = meta.runHistory[0] as RunLogEntry;
    expect(stored.gauntlet).toBe(true);
    expect(stored.gauntletTimeMs).toBe(69_000);
    expect(formatLogOutcome(stored)).toBe('Gauntlet cleared');
    expect(formatRunLogShareText(stored)).toContain('Gauntlet cleared');

    const badEntry = { ...entry, floor: 4 };
    const cleaned = normalizeMeta({ ...createDefaultMeta(), runHistory: [badEntry] });
    expect(cleaned.runHistory).toHaveLength(0);

    const activeMeta: MetaState = meta;
    expect(activeMeta.gauntletClears).toBe(1);
  });
});
