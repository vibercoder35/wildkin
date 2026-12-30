import { describe, expect, it } from 'vitest';
import {
  dateKeyToMs,
  formatLogOutcome,
  formatRunLogShareText,
  getDailyCalendar,
  getDailyStreak,
  shiftDateKey,
} from '../src/game/records';
import {
  computeRunScore,
  continueSummit,
  createRun,
  finalizeRun,
  getClearedFloors,
  getResultFloor,
  getSummitLeg,
  getWardenDefeats,
  selectNode,
} from '../src/game/run';
import { summitMapSeed } from '../src/game/map';
import { createDefaultMeta } from '../src/game/save';
import type { DailyResult, MetaState, RunLogEntry, RunState } from '../src/game/types';
import { MAX_SUMMIT_LEG } from '../src/game/types';

function pathOf(length: number): string[] {
  return Array.from({ length }, (_, index) => `n-${index}-0`);
}

function daily(date: string, score: number, won = false): DailyResult {
  return { date, starterId: 'emberkit', score, floor: won ? 13 : 5, won };
}

function baseWinRun(seed = 4242, overrides: Partial<RunState> = {}): RunState {
  const run = structuredClone(createRun('emberkit', { seed, oath: 2, isDaily: true, dailyDate: '2026-12-27' }));
  run.phase = 'won';
  run.path = pathOf(13);
  run.totalCaught = 2;
  run.battlesWon = 13;
  run.relics = ['ember_charm'];
  run.gold = 100;
  run.seenSpecies = ['cindercub'];
  run.caughtSpecies = ['cindercub'];
  run.endedAt = 1_700_000_000_000;
  return { ...run, ...overrides };
}

function baseLossRun(seed: number, scoreGold: number): RunState {
  const run = structuredClone(createRun('emberkit', { seed, oath: 0 }));
  run.phase = 'lost';
  run.path = pathOf(4);
  run.totalCaught = 0;
  run.battlesWon = 3;
  run.relics = [];
  run.gold = scoreGold;
  run.endedAt = 1_700_000_000_000;
  return run;
}

/* ------------------------- Records helpers ------------------------ */

describe('Daily streak and calendar helpers', () => {
  it('validates and shifts UTC date keys', () => {
    expect(dateKeyToMs('2026-12-27')).toBe(Date.UTC(2026, 11, 27));
    expect(dateKeyToMs('2026-02-30')).toBeNull();
    expect(dateKeyToMs('not-a-date')).toBeNull();
    expect(shiftDateKey('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftDateKey('2026-03-01', -1)).toBe('2026-02-28');
    expect(shiftDateKey('bad', 1)).toBe('bad');
  });

  it('counts current and best streaks, including a streak alive from yesterday', () => {
    const results: Record<string, DailyResult> = {
      '2026-12-24': daily('2026-12-24', 100),
      '2026-12-25': daily('2026-12-25', 200),
      '2026-12-26': daily('2026-12-26', 300, true),
      '2026-12-27': daily('2026-12-27', 400),
      '2026-12-20': daily('2026-12-20', 50),
      '2026-12-19': daily('2026-12-19', 40),
      'bad-key': daily('bad-key', 999),
    };
    expect(getDailyStreak(results, '2026-12-27')).toEqual({ current: 4, best: 4, played: 6, won: 1 });
    // Today not played yet: the streak still counts through yesterday.
    expect(getDailyStreak(results, '2026-12-28')).toEqual({ current: 4, best: 4, played: 6, won: 1 });
    // Missed a full day: the current streak resets, the best remains.
    expect(getDailyStreak(results, '2026-12-29')).toEqual({ current: 0, best: 4, played: 6, won: 1 });
    expect(getDailyStreak({}, '2026-12-27')).toEqual({ current: 0, best: 0, played: 0, won: 0 });
  });

  it('builds a 14-day calendar oldest to newest', () => {
    const calendar = getDailyCalendar({ '2026-12-27': daily('2026-12-27', 400) }, '2026-12-27', 14);
    expect(calendar).toHaveLength(14);
    expect(calendar[0].date).toBe('2026-12-14');
    expect(calendar[13].date).toBe('2026-12-27');
    expect(calendar[13].result?.score).toBe(400);
    expect(calendar[12].result).toBeNull();
  });
});

describe('climb log formatting', () => {
  const base: RunLogEntry = {
    id: 'run-1',
    finishedAt: 1_700_000_000_000,
    starterId: 'emberkit',
    seed: 123456789,
    oath: 2,
    isDaily: true,
    dailyDate: '2026-12-27',
    won: true,
    floor: 13,
    score: 1240,
    caught: 2,
    relics: ['ember_charm'],
    party: ['emberkit', 'cindercub'],
    summitLeg: 0,
  };

  it('labels base and Summit outcomes', () => {
    expect(formatLogOutcome(base)).toBe('Victory');
    expect(formatLogOutcome({ ...base, won: false, floor: 8 })).toBe('Floor 8');
    expect(formatLogOutcome({ ...base, won: false, floor: 16, summitLeg: 1 })).toBe('Summit 1 · Floor 16');
    expect(formatLogOutcome({ ...base, won: true, floor: 26, summitLeg: 1 })).toBe('Summit 1 cleared');
  });

  it('builds share text from a log row, including Summit and Daily info', () => {
    expect(formatRunLogShareText(base)).toContain('Wildkin — WIN with Emberkit (Oath II) · 1,240 pts · Seed 21I3V9 · Daily 2026-12-27');
    expect(formatRunLogShareText({ ...base, won: false, floor: 16, summitLeg: 1 })).toContain(
      'Wildkin — Summit 1 · Floor 16 with Emberkit (Oath II) · 1,240 pts',
    );
    expect(formatRunLogShareText({ ...base, won: true, floor: 26, summitLeg: 1, isDaily: false, dailyDate: undefined })).toContain(
      'Wildkin — Summit 1 WIN with Emberkit (Oath II) · 1,240 pts · Seed 21I3V9\nPlay:',
    );
    expect(formatRunLogShareText({ ...base, assisted: true, dailyPractice: true })).toContain(
      'Daily 2026-12-27 (practice) · Assisted',
    );
  });
});

/* ------------------------ Meta record updates --------------------- */

describe('finalizeRun records: climb log, Oath ranks, and seeds', () => {
  it('records base losses and wins in history, Oath records, and seed records', () => {
    const loss = finalizeRun(baseLossRun(111, 20), createDefaultMeta());
    expect(loss.meta.runHistory).toHaveLength(1);
    expect(loss.meta.runHistory[0]).toMatchObject({
      id: loss.run.id,
      starterId: 'emberkit',
      seed: 111,
      oath: 0,
      won: false,
      floor: 5,
      score: loss.run.score,
      caught: 0,
      summitLeg: 0,
    });
    expect(loss.meta.oathRecords['0']).toEqual({ runs: 1, wins: 0, bestScore: loss.run.score, bestFloor: 5 });
    expect(loss.meta.seedRecords['111']).toMatchObject({ seed: 111, score: loss.run.score, won: false, floor: 5 });

    const win = finalizeRun(baseWinRun(111), loss.meta);
    expect(win.meta.runHistory).toHaveLength(2);
    expect(win.meta.runHistory[0]).toMatchObject({ won: true, floor: 13, oath: 2, summitLeg: 0 });
    expect(win.meta.runHistory[0].score).toBe(win.run.score);
    // Separate records for each Oath rank.
    expect(win.meta.oathRecords['2']).toEqual({ runs: 1, wins: 1, bestScore: win.run.score, bestFloor: 13 });
    expect(win.meta.oathRecords['0']?.bestScore).toBe(loss.run.score);
    // Same seed: the higher-scoring win replaces the best result.
    expect(win.meta.seedRecords['111']).toMatchObject({ won: true, score: win.run.score, oath: 2, floor: 13 });
  });

  it('keeps only better seed results and tie-breaks by win', () => {
    const meta = createDefaultMeta();
    const high = finalizeRun(baseLossRun(222, 120), meta);
    const lower = finalizeRun(baseLossRun(222, 0), high.meta);
    expect(lower.meta.seedRecords['222']?.score).toBe(high.run.score);

    // Equal score of 330: a loss (10 floors + 3 battles) and a win (1 floor + Warden bonus).
    const loss330 = baseLossRun(444, 0);
    loss330.path = pathOf(10);
    loss330.battlesWon = 3;
    const win330 = baseWinRun(444, {
      oath: 0,
      path: pathOf(1),
      battlesWon: 0,
      totalCaught: 0,
      relics: [],
      gold: 0,
    });
    expect(computeRunScore(loss330)).toBe(330);
    expect(computeRunScore(win330)).toBe(330);

    const afterLoss = finalizeRun(loss330, createDefaultMeta()).meta;
    expect(afterLoss.seedRecords['444']).toMatchObject({ score: 330, won: false });
    const afterWin = finalizeRun(win330, afterLoss).meta;
    expect(afterWin.seedRecords['444']).toMatchObject({ score: 330, won: true });
    // A later equal-scoring loss does not replace the win.
    const lossAgain = structuredClone(loss330);
    lossAgain.id = 'run-loss-again';
    const afterLossAgain = finalizeRun(lossAgain, afterWin).meta;
    expect(afterLossAgain.seedRecords['444']?.won).toBe(true);
  });

  it('caps the climb log at 30 runs and seed records at 100 seeds', () => {
    let meta: MetaState = createDefaultMeta();
    for (let i = 0; i < 35; i += 1) {
      const run = baseLossRun(1000 + i, i);
      run.id = `run-${i}`;
      run.endedAt = 1_700_000_000_000 + i * 1000;
      meta = finalizeRun(run, meta).meta;
    }
    expect(meta.runHistory).toHaveLength(30);
    expect(meta.runHistory[0].id).toBe('run-34');
    expect(meta.runHistory[29].id).toBe('run-5');
    expect(meta.runHistory.some((entry) => entry.id === 'run-0')).toBe(false);
    expect(meta.runsPlayed).toBe(35);

    for (let i = 0; i < 110; i += 1) {
      const run = baseLossRun(5000 + i, i);
      run.id = `seed-run-${i}`;
      run.endedAt = 1_710_000_000_000 + i * 1000;
      meta = finalizeRun(run, meta).meta;
    }
    const seedKeys = Object.keys(meta.seedRecords);
    expect(seedKeys).toHaveLength(100);
    expect(seedKeys).toContain('5109');
    expect(seedKeys).not.toContain('5000');
  });

  it('sorts history newest first and leaves the input meta untouched', () => {
    const meta = createDefaultMeta();
    const older = baseLossRun(10, 10);
    older.id = 'run-older';
    older.endedAt = 1_700_000_000_000;
    const newer = baseLossRun(11, 11);
    newer.id = 'run-newer';
    newer.endedAt = 1_700_000_100_000;
    const afterOlder = finalizeRun(older, meta).meta;
    const afterNewer = finalizeRun(newer, afterOlder).meta;
    expect(afterNewer.runHistory.map((entry) => entry.id)).toEqual(['run-newer', 'run-older']);
    expect(meta.runHistory).toEqual([]);
    expect(meta.oathRecords).toEqual({});
  });
});

/* ---------------------------- Summit mode ------------------------- */

describe('Summit mode', () => {
  it('starts a new harder map with the same run and deterministic seed', () => {
    const base = baseWinRun();
    const finalized = finalizeRun(base, createDefaultMeta());
    const continued = continueSummit(finalized.run);
    expect(continued.run).not.toBe(finalized.run);
    expect(continued.run.phase).toBe('map');
    expect(continued.run.summitLeg).toBe(1);
    expect(continued.run.path).toEqual([]);
    expect(continued.run.currentNodeId).toBeNull();
    expect(continued.run.battle).toBeNull();
    expect(continued.run.reward).toBeNull();
    expect(continued.run.resultRecorded).toBe(false);
    expect(continued.run.score).toBeUndefined();
    expect(continued.run.unlocks).toEqual([]);
    expect(continued.run.newOath).toBeUndefined();
    expect(continued.run.id).toBe(finalized.run.id);
    expect(continued.run.party).toEqual(finalized.run.party);
    expect(continued.run.deck).toEqual(finalized.run.deck);
    expect(continued.run.relics).toEqual(finalized.run.relics);
    expect(continued.run.gold).toBe(finalized.run.gold);
    expect(continued.run.map.rows).toHaveLength(13);
    expect(continued.run.shops).toEqual({});

    // The next map is deterministic for the seed + leg.
    const again = continueSummit(finalized.run);
    expect(again.run.map).toEqual(continued.run.map);
    expect(summitMapSeed(base.seed, 1)).toBe(summitMapSeed(base.seed, 1));
    expect(summitMapSeed(base.seed, 1)).not.toBe(summitMapSeed(base.seed, 2));

    // Only a won run can continue, and the safety cap applies.
    const lost = baseLossRun(1, 0);
    expect(continueSummit(lost).run).toBe(lost);
    const capped = { ...finalized.run, summitLeg: MAX_SUMMIT_LEG };
    expect(continueSummit(capped).run).toBe(capped);
  });

  it('scales Summit battles past the base floors and keeps validate-able floor rows', () => {
    const started = continueSummit(finalizeRun(baseWinRun(), createDefaultMeta()).run).run;
    const entered = selectNode(started, 'n-0-0').run;
    expect(entered.phase).toBe('battle');
    expect(entered.battle?.floorRow).toBe(13);
    expect(entered.battle?.enemies[0].floorRow).toBe(13);
    expect(entered.battle?.nodeId).toBe('n-0-0');
    expect(getSummitLeg(entered)).toBe(1);
  });

  it('updates the same log entry and records when the Summit ends, without counting a new run or win', () => {
    const baseFinal = finalizeRun(baseWinRun(), createDefaultMeta());
    const baseScore = baseFinal.run.score as number;
    const baseMeta = baseFinal.meta;
    expect(baseMeta.runsPlayed).toBe(1);
    expect(baseMeta.runsWon).toBe(1);
    expect(baseMeta.totalCaught).toBe(2);
    expect(baseMeta.runHistory).toHaveLength(1);

    const started = continueSummit(baseFinal.run).run;
    // Win one floor, catch one more, earn more gold, then fall on Summit floor 16.
    const loss = structuredClone(started);
    loss.phase = 'lost';
    loss.path = pathOf(2);
    loss.totalCaught = 3;
    loss.battlesWon = 15;
    loss.gold = 140;
    loss.endedAt = 1_700_000_500_000;
    expect(getClearedFloors(loss)).toBe(15);
    expect(getResultFloor(loss)).toBe(16);
    expect(getWardenDefeats(loss)).toBe(1); // base Warden bonus is kept
    const lossScore = computeRunScore(loss);
    expect(lossScore).toBe(baseScore + 30 * 2 + 20 + 25 + 20);

    const finalized = finalizeRun(loss, baseMeta);
    expect(finalized.run.resultRecorded).toBe(true);
    expect(finalized.run.score).toBe(lossScore);
    expect(finalized.run.unlocks).toEqual([]);
    expect(finalized.run.newOath).toBeUndefined();
    expect(finalized.newlyUnlocked).toEqual([]);

    expect(finalized.meta.runsPlayed).toBe(1);
    expect(finalized.meta.runsWon).toBe(1);
    expect(finalized.meta.totalCaught).toBe(3); // only the one new catch was added
    expect(finalized.meta.bestScore).toBe(lossScore);
    expect(finalized.meta.highestFloor).toBe(16);
    expect(finalized.meta.bestSummitFloor).toBe(16);
    expect(finalized.meta.unlockedStarters).toContain('voltfin');
    expect(finalized.meta.oathUnlocked).toBe(3);

    expect(finalized.meta.runHistory).toHaveLength(1);
    expect(finalized.meta.runHistory[0]).toMatchObject({
      id: baseFinal.run.id,
      won: false,
      floor: 16,
      score: lossScore,
      caught: 3,
      summitLeg: 1,
    });

    expect(finalized.meta.starterRecords.emberkit).toEqual({
      runs: 1,
      wins: 1,
      bestScore: lossScore,
      bestFloor: 16,
    });
    expect(finalized.meta.oathRecords['2']).toEqual({
      runs: 1,
      wins: 1,
      bestScore: lossScore,
      bestFloor: 16,
    });
    expect(finalized.meta.seedRecords['4242']).toMatchObject({ score: lossScore, floor: 16, won: true, oath: 2 });
    // Daily result keeps its win flag (the Warden fell) and takes the better Summit score.
    expect(finalized.meta.dailyResults['2026-12-27']).toEqual({
      date: '2026-12-27',
      starterId: 'emberkit',
      score: lossScore,
      floor: 16,
      won: true,
    });

    // Idempotent once recorded.
    const again = finalizeRun(finalized.run, finalized.meta);
    expect(again.run).toBe(finalized.run);
    expect(again.meta).toBe(finalized.meta);
  });

  it('adds only new Summit catches even when the climb-log entry is missing', () => {
    const baseFinal = finalizeRun(baseWinRun(), createDefaultMeta());
    expect(baseFinal.meta.totalCaught).toBe(2);
    const started = continueSummit(baseFinal.run).run;
    expect(started.summitBankedCaught).toBe(2);

    const loss = structuredClone(started);
    loss.phase = 'lost';
    loss.path = pathOf(2);
    loss.totalCaught = 5; // two base catches + three new Summit catches
    loss.endedAt = 1_700_000_550_000;

    const strippedMeta = structuredClone(baseFinal.meta);
    strippedMeta.runHistory = [];
    const finalized = finalizeRun(loss, strippedMeta);
    expect(finalized.meta.totalCaught).toBe(5); // base 2 + 3 new, not base 2 + all 5
    expect(finalized.meta.runHistory).toHaveLength(1);
    expect(finalized.meta.runHistory[0]).toMatchObject({ caught: 5, summitLeg: 1, floor: 16 });
  });

  it('adds a Warden bonus for each cleared Summit leg and preserves earlier bonuses', () => {
    const baseFinal = finalizeRun(baseWinRun(), createDefaultMeta());
    const summit1 = structuredClone(continueSummit(baseFinal.run).run);
    summit1.phase = 'won';
    summit1.path = pathOf(13);
    summit1.battlesWon = 20;
    summit1.endedAt = 1_700_000_600_000;
    expect(getClearedFloors(summit1)).toBe(26);
    expect(getWardenDefeats(summit1)).toBe(2);
    const score1 = computeRunScore(summit1);
    const fin1 = finalizeRun(summit1, baseFinal.meta);
    expect(fin1.run.score).toBe(score1);
    expect(fin1.meta.runsPlayed).toBe(1);
    expect(fin1.meta.runsWon).toBe(1);
    expect(fin1.meta.bestSummitFloor).toBe(26);
    expect(fin1.meta.runHistory[0]).toMatchObject({ won: true, summitLeg: 1, floor: 26, score: score1 });
    expect(fin1.meta.oathRecords['2']?.wins).toBe(1);
    expect(fin1.meta.starterRecords.emberkit?.wins).toBe(1);

    // Continue into leg 2 and lose on its first floor: both earlier bonuses stay.
    const summit2 = continueSummit(fin1.run).run;
    expect(summit2.summitLeg).toBe(2);
    expect(getClearedFloors(summit2)).toBe(26);
    const loss2 = structuredClone(summit2);
    loss2.phase = 'lost';
    loss2.path = [];
    loss2.endedAt = 1_700_000_700_000;
    expect(getResultFloor(loss2)).toBe(27);
    expect(getWardenDefeats(loss2)).toBe(2);
    const fin2 = finalizeRun(loss2, fin1.meta);
    expect(fin2.meta.runsPlayed).toBe(1);
    expect(fin2.meta.runsWon).toBe(1);
    expect(fin2.meta.bestSummitFloor).toBe(27);
    expect(fin2.meta.runHistory[0]).toMatchObject({ won: false, summitLeg: 2, floor: 27 });
    expect(fin2.meta.oathRecords['2']?.runs).toBe(1);
    expect(fin2.meta.oathRecords['2']?.wins).toBe(1);
    expect(computeRunScore(loss2)).toBe(score1); // both Warden bonuses stay
  });

  it('records base floor helpers for Summit wins, losses, and active legs', () => {
    const base = createRun('emberkit', { seed: 7 });
    const summit = { ...base, summitLeg: 1 };
    expect(getResultFloor({ ...summit, phase: 'lost', path: [] })).toBe(14);
    expect(getResultFloor({ ...summit, phase: 'lost', path: pathOf(12) })).toBe(26);
    expect(getResultFloor({ ...summit, phase: 'won', path: pathOf(13) })).toBe(26);
    expect(getClearedFloors({ ...summit, phase: 'battle', path: pathOf(3) })).toBe(16);
    expect(getSummitLeg({ ...base, summitLeg: -4 })).toBe(0);
    expect(getSummitLeg({ ...base, summitLeg: MAX_SUMMIT_LEG + 5 })).toBe(MAX_SUMMIT_LEG);
  });

  it('works when finalizing with an older meta object that lacks the new fields', () => {
    const legacy = createDefaultMeta() as Partial<MetaState>;
    delete legacy.oathRecords;
    delete legacy.seedRecords;
    delete legacy.runHistory;
    delete legacy.bestSummitFloor;
    const res = finalizeRun(baseLossRun(55, 10), legacy as MetaState);
    expect(res.meta.oathRecords['0']?.runs).toBe(1);
    expect(res.meta.seedRecords['55']?.seed).toBe(55);
    expect(res.meta.runHistory).toHaveLength(1);
    expect(res.meta.bestSummitFloor).toBe(0);
  });
});
