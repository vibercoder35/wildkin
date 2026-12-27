import { describe, expect, it } from 'vitest';
import { EVENTS } from '../src/data/events';
import { EARLY_WILD_IDS } from '../src/data/monsters';
import { canPlayCard } from '../src/game/combat';
import { generateRowTypes, getAvailableNodes } from '../src/game/map';
import { getCardDef, getCardStats } from '../src/game/rules';
import {
  chooseEventOption,
  chooseRewardCard,
  computeRunScore,
  createRun,
  endTurnAction,
  finalizeRun,
  getEventOptionAvailable,
  getRestHealPercent,
  getVisibleEventOptions,
  getResultFloor,
  leaveEvent,
  leaveReward,
  leaveShop,
  mergeDiscoveries,
  playCardAction,
  resolveEnemyTurnAction,
  restHeal,
  selectNode,
} from '../src/game/run';
import { createDefaultMeta } from '../src/game/save';
import type { RunState } from '../src/game/types';
import { MAX_OATH, SAVE_VERSION, STARTING_GOLD } from '../src/game/types';

/* ----------------------------- Helpers ---------------------------- */

function stripVolatile(run: RunState): RunState {
  const copy = structuredClone(run) as RunState & Record<string, unknown>;
  delete copy.id;
  delete copy.startedAt;
  delete copy.endedAt;
  return copy;
}

function pathOf(length: number): string[] {
  return Array.from({ length }, (_, index) => `n-${index}-0`);
}

/** One deterministic engine step used to compare seeded runs. */
function autoStep(run: RunState): RunState {
  if (run.phase === 'map') {
    const nodes = getAvailableNodes(run);
    return nodes.length > 0 ? selectNode(run, nodes[0].id).run : run;
  }
  if (run.phase === 'battle' && run.battle) {
    if (run.battle.phase === 'player') {
      for (let i = 0; i < run.battle.hand.length; i += 1) {
        if (canPlayCard(run, i)) return playCardAction(run, i).run;
      }
      return endTurnAction(run).run;
    }
    if (run.battle.phase === 'enemy') return resolveEnemyTurnAction(run).run;
    return run;
  }
  if (run.phase === 'reward' && run.reward) {
    if (!run.reward.cardChoiceMade) return chooseRewardCard(run, run.reward.cardChoices[0] ?? null).run;
    return leaveReward(run).run;
  }
  if (run.phase === 'rest') return restHeal(run).run;
  if (run.phase === 'shop') return leaveShop(run).run;
  if (run.phase === 'event' && run.eventVisit) {
    if (!run.eventVisit.resolved) {
      const def = EVENTS.find((eventDef) => eventDef.id === run.eventVisit?.eventId);
      const visible = def ? getVisibleEventOptions(run, def) : [];
      const option = visible.find((opt) => getEventOptionAvailable(run, opt));
      if (option) return chooseEventOption(run, option.id).run;
      return run;
    }
    return leaveEvent(run).run;
  }
  return run;
}

function playSteps(run: RunState, steps: number): RunState {
  let current = run;
  for (let i = 0; i < steps; i += 1) {
    const next = autoStep(current);
    if (next === current) break;
    current = next;
  }
  return current;
}

function playAuto(run: RunState, maxSteps = 600): RunState {
  let current = run;
  for (let step = 0; step < maxSteps; step += 1) {
    if (current.phase === 'won' || current.phase === 'lost') break;
    const next = autoStep(current);
    if (next === current) break;
    current = next;
  }
  return current;
}

function finishedRun(overrides: Partial<RunState> = {}): RunState {
  const base = createRun('emberkit', { seed: 4242, oath: 0, isDaily: true, dailyDate: '2026-12-27' });
  const run: RunState = structuredClone(base);
  run.phase = 'won';
  run.path = pathOf(5);
  run.totalCaught = 2;
  run.battlesWon = 4;
  run.relics = ['ember_charm'];
  run.gold = 50;
  run.seenSpecies = ['cindercub', 'magmaw'];
  run.caughtSpecies = ['cindercub'];
  run.endedAt = 1700000000000;
  return { ...run, ...overrides };
}

/* ----------------------------- New run ---------------------------- */

describe('createRun options', () => {
  it('creates a seeded, daily, Oath run with the expected starter setup', () => {
    const run = createRun('emberkit', { seed: 12345, oath: 2, isDaily: true, dailyDate: '2026-12-27' });
    expect(run.version).toBe(SAVE_VERSION);
    expect(run.version).toBe(3);
    expect(run.seed).toBe(12345);
    expect(run.summitLeg).toBe(0);
    expect(run.eventChoices).toEqual({});
    expect(run.oath).toBe(2);
    expect(run.isDaily).toBe(true);
    expect(run.dailyDate).toBe('2026-12-27');
    expect(typeof run.rngState).toBe('number');
    expect(Number.isFinite(run.rngState)).toBe(true);
    expect(run.seenSpecies).toEqual([]);
    expect(run.caughtSpecies).toEqual([]);
    expect(run.starterId).toBe('emberkit');
    expect(run.party).toHaveLength(1);
    expect(run.party[0].speciesId).toBe('emberkit');
    expect(run.party[0].hp).toBe(56);
    expect(run.deck).toHaveLength(9);
    expect(run.gold).toBe(STARTING_GOLD);
    expect(run.phase).toBe('map');
    expect(run.path).toEqual([]);
    expect(run.battle).toBeNull();
    expect(run.resultRecorded).toBe(false);
    expect(run.map.rows).toHaveLength(13);
  });

  it('falls back for unknown starters and clamps Oath ranks', () => {
    const unknown = createRun('not-a-wildkin', { seed: 5 });
    expect(unknown.starterId).toBe('emberkit');
    expect(unknown.party[0].speciesId).toBe('emberkit');
    expect(unknown.oath).toBe(0);

    expect(createRun('emberkit', { seed: 5, oath: 99 }).oath).toBe(MAX_OATH);
    expect(createRun('emberkit', { seed: 5, oath: -4 }).oath).toBe(0);
    expect(createRun('emberkit', { seed: 5, oath: 2.8 }).oath).toBe(2);

    const dailyDefault = createRun('tidepaw', { seed: 5, isDaily: true });
    expect(dailyDefault.isDaily).toBe(true);
    expect(dailyDefault.dailyDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    const plain = createRun('tidepaw', { seed: 5 });
    expect(plain.isDaily).toBe(false);
    expect(plain.dailyDate).toBeUndefined();
  });
});

/* --------------------------- Determinism -------------------------- */

describe('seeded determinism', () => {
  it('produces identical state for the same seed and action sequence', () => {
    const a0 = createRun('emberkit', { seed: 555 });
    const b0 = createRun('emberkit', { seed: 555 });

    const a8 = playSteps(a0, 8);
    const b8 = playSteps(b0, 8);
    expect(stripVolatile(a8)).toEqual(stripVolatile(b8));
    expect(a8.phase !== 'map' || a8.path.length > 0).toBe(true);
    expect(a8.battle === null ? null : a8.battle.enemy.speciesId).toBe(
      b8.battle === null ? null : b8.battle.enemy.speciesId,
    );

    // A full auto-played run stays in lockstep, including rewards, shops and battles.
    const aDone = playAuto(a0, 600);
    const bDone = playAuto(b0, 600);
    expect(stripVolatile(aDone)).toEqual(stripVolatile(bDone));

    // Different seeds give a different map layout.
    const signature = (seed: number) => generateRowTypes(seed).map((row) => row.join(',')).join('|');
    const otherSeed = [556, 557, 558, 559, 560].find((seed) => signature(seed) !== signature(555));
    expect(otherSeed).toBeDefined();
    if (otherSeed !== undefined) {
      const other = createRun('emberkit', { seed: otherSeed });
      expect(signature(other.seed)).not.toBe(signature(555));
      expect(stripVolatile(other).map).not.toEqual(stripVolatile(a0).map);
    }
  });

  it('enters battle on a wild node and records the species as seen', () => {
    const run = createRun('emberkit', { seed: 999 });
    const node = getAvailableNodes(run)[0];
    expect(node.row).toBe(0);
    expect(node.type).toBe('wild');

    const res = selectNode(run, node.id);
    expect(res.run).not.toBe(run);
    expect(res.run.phase).toBe('battle');
    expect(res.run.currentNodeId).toBe(node.id);
    expect(res.run.battle).not.toBeNull();
    const species = res.run.battle?.enemy.speciesId ?? '';
    expect(res.run.seenSpecies).toContain(species);
    expect(res.run.caughtSpecies).toEqual([]);
    // The input run is never mutated.
    expect(run.phase).toBe('map');
    expect(run.seenSpecies).toEqual([]);
  });
});

/* ----------------------------- Battles ---------------------------- */

describe('battle flow', () => {
  it('resolves turns back and forth without errors across several seeds', () => {
    for (const seed of [11, 22, 33, 44, 55]) {
      let run = createRun('tidepaw', { seed });
      const node = getAvailableNodes(run)[0];
      run = selectNode(run, node.id).run;
      expect(run.phase).toBe('battle');
      expect(run.battle?.phase).toBe('player');

      let guard = 0;
      while (run.phase === 'battle' && run.battle && guard < 30) {
        if (run.battle.phase === 'player') {
          let played = false;
          for (let i = 0; i < run.battle.hand.length; i += 1) {
            if (canPlayCard(run, i)) {
              const res = playCardAction(run, i);
              expect(res.run).not.toBe(run);
              run = res.run;
              played = true;
              break;
            }
          }
          if (run.phase === 'battle' && run.battle?.phase === 'player') {
            const ended = endTurnAction(run).run;
            expect(ended).not.toBe(run);
            run = ended;
            if (run.phase === 'battle') {
              expect(run.battle?.phase).toBe('enemy');
            }
          } else if (!played) {
            break;
          }
        } else if (run.battle.phase === 'enemy') {
          const resolved = resolveEnemyTurnAction(run);
          expect(resolved.run).not.toBe(run);
          run = resolved.run;
          if (run.phase === 'battle') {
            expect(['player', 'won', 'lost']).toContain(run.battle?.phase);
          }
        } else {
          break;
        }
        guard += 1;
      }
      expect(['battle', 'reward', 'won', 'lost']).toContain(run.phase);
      expect(guard).toBeLessThanOrEqual(30);
    }
  });

  it('a playable attack card reduces enemy HP', () => {
    let tested = false;
    for (const seed of [2024, 2025, 2026, 2027]) {
      let run = createRun('emberkit', { seed });
      const node = getAvailableNodes(run).find((n) => n.type === 'wild');
      if (!node) continue;
      run = selectNode(run, node.id).run;

      for (let turn = 0; turn < 12 && !tested; turn += 1) {
        if (run.phase !== 'battle' || !run.battle) break;
        if (run.battle.phase === 'enemy') {
          run = resolveEnemyTurnAction(run).run;
          continue;
        }
        if (run.battle.phase !== 'player') break;

        const beforeHp = run.battle.enemy.hp;
        let attackIndex = -1;
        for (let i = 0; i < run.battle.hand.length; i += 1) {
          if (!canPlayCard(run, i)) continue;
          const inst = run.battle.hand[i];
          const stats = getCardStats(getCardDef(inst.cardId), inst.upgraded);
          if ((stats.effects.damage ?? 0) > 0) {
            attackIndex = i;
            break;
          }
        }

        if (attackIndex >= 0) {
          const res = playCardAction(run, attackIndex);
          expect(res.run).not.toBe(run);
          const won = res.run.phase === 'reward' || res.run.phase === 'won';
          expect(won || (res.run.battle?.enemy.hp ?? 0) < beforeHp).toBe(true);
          tested = true;
          break;
        }

        const ended = endTurnAction(run).run;
        if (ended.phase !== 'battle' || !ended.battle) break;
        run = ended.battle.phase === 'enemy' ? resolveEnemyTurnAction(ended).run : ended;
        if (run.phase !== 'battle') break;
      }
      if (tested) break;
    }
    expect(tested).toBe(true);
  });

  it('only spawns early wild species on floors 1 and 2', () => {
    const observed = new Set<string>();
    let row1Checked = 0;

    for (let seed = 1; seed <= 40; seed += 1) {
      const run = createRun('emberkit', { seed });

      const firstNode = getAvailableNodes(run)[0];
      const entered = selectNode(run, firstNode.id).run;
      expect(entered.phase).toBe('battle');
      const firstSpecies = entered.battle?.enemy.speciesId ?? '';
      expect(EARLY_WILD_IDS).toContain(firstSpecies);
      expect(entered.seenSpecies).toContain(firstSpecies);
      observed.add(firstSpecies);

      // Pretend floor 1 ended at node n-0-0 and look at reachable row-1 wild nodes.
      const atRow1: RunState = structuredClone(run);
      atRow1.path = ['n-0-0'];
      const row1Wild = getAvailableNodes(atRow1).filter((node) => node.row === 1 && node.type === 'wild');
      for (const node of row1Wild.slice(0, 1)) {
        const next = selectNode(atRow1, node.id).run;
        expect(next.phase).toBe('battle');
        const species = next.battle?.enemy.speciesId ?? '';
        expect(EARLY_WILD_IDS).toContain(species);
        row1Checked += 1;
      }
    }

    expect(observed.size).toBeGreaterThan(0);
    expect(row1Checked).toBeGreaterThan(0);
  });
});

/* ------------------------- Rest and healing ----------------------- */

describe('rest healing with Oath and relics', () => {
  it('applies the base 30%, Oath II 20%, and Hearthleaf Tea +10%', () => {
    const base = createRun('emberkit', { seed: 7, oath: 0 });
    expect(getRestHealPercent(base)).toBeCloseTo(0.3, 10);

    const oath1 = createRun('emberkit', { seed: 7, oath: 1 });
    expect(getRestHealPercent(oath1)).toBeCloseTo(0.3, 10);

    const tea = { ...base, relics: ['hearth_tea'] };
    expect(getRestHealPercent(tea)).toBeCloseTo(0.4, 10);

    const oath2 = createRun('emberkit', { seed: 7, oath: 2 });
    expect(getRestHealPercent(oath2)).toBeCloseTo(0.2, 10);

    const oath2Tea = { ...oath2, relics: ['hearth_tea'] };
    expect(getRestHealPercent(oath2Tea)).toBeCloseTo(0.3, 10);

    const oath5Tea = { ...createRun('emberkit', { seed: 7, oath: 5 }), relics: ['hearth_tea'] };
    expect(getRestHealPercent(oath5Tea)).toBeCloseTo(0.3, 10);
  });
});

/* ------------------------ Field Guide merges ---------------------- */

describe('mergeDiscoveries', () => {
  it('returns the same meta object when nothing is new', () => {
    const meta = createDefaultMeta();
    const run = createRun('emberkit', { seed: 1 });
    expect(mergeDiscoveries(meta, run)).toBe(meta);

    run.seenSpecies = ['cindercub', 'magmaw'];
    run.caughtSpecies = ['cindercub'];
    const once = mergeDiscoveries(meta, run);
    expect(once).not.toBe(meta);
    expect(once.seenSpecies).toEqual(['cindercub', 'magmaw']);
    expect(once.caughtSpecies).toEqual(['cindercub']);
    expect(meta.seenSpecies).toEqual([]);

    expect(mergeDiscoveries(once, run)).toBe(once);

    const again = mergeDiscoveries(once, { ...run, seenSpecies: ['cindercub', 'magmaw', 'sparkit'], caughtSpecies: ['cindercub', 'sparkit'] });
    expect(again).not.toBe(once);
    expect(again.seenSpecies).toEqual(['cindercub', 'magmaw', 'sparkit']);
    expect(again.caughtSpecies).toEqual(['cindercub', 'sparkit']);
  });
});

/* ---------------------------- finalizeRun ------------------------- */

describe('finalizeRun', () => {
  it('records a loss without win rewards', () => {
    const run = finishedRun({
      phase: 'lost',
      isDaily: false,
      dailyDate: undefined,
      path: pathOf(4),
      totalCaught: 1,
      battlesWon: 3,
      relics: [],
      gold: 21,
      oath: 0,
      seenSpecies: ['sparkit'],
      caughtSpecies: [],
    });
    const meta = createDefaultMeta();
    const res = finalizeRun(run, meta);

    expect(res.run.resultRecorded).toBe(true);
    expect(res.run.score).toBe(185); // 120 floors + 30 battles + 25 caught + 10 gold
    expect(computeRunScore(run)).toBe(185);
    expect(res.newlyUnlocked).toEqual([]);
    expect(res.run.unlocks).toEqual([]);
    expect(res.run.newOath).toBeUndefined();

    expect(res.meta.runsPlayed).toBe(1);
    expect(res.meta.runsWon).toBe(0);
    expect(res.meta.bestScore).toBe(185);
    // 4 cleared floors, then a loss on floor 5: the reached floor is recorded.
    expect(res.meta.highestFloor).toBe(5);
    expect(res.meta.totalCaught).toBe(1);
    expect(res.meta.oathUnlocked).toBe(0);
    expect(res.meta.unlockedStarters).not.toContain('voltfin');
    expect(res.meta.starterRecords.emberkit).toEqual({ runs: 1, wins: 0, bestScore: 185, bestFloor: 5 });
    expect(res.meta.seenSpecies).toEqual(['sparkit']);
    expect(res.meta.caughtSpecies).toEqual([]);
    expect(res.meta.dailyResults).toEqual({});

    // Input objects are untouched.
    expect(meta.runsPlayed).toBe(0);
    expect(run.resultRecorded).toBe(false);
    expect(run.score).toBeUndefined();
  });

  it('records a win at Oath 0: score, Voltfin, Oath I, records, discoveries, and daily entry', () => {
    const meta = createDefaultMeta();
    const res = finalizeRun(finishedRun(), meta);

    // 5 floors ×30 + 4 battles ×10 + 2 caught ×25 + 1 relic ×15 + 300 win + floor(50/2)
    expect(res.run.score).toBe(580);
    expect(res.run.resultRecorded).toBe(true);
    expect(res.run.unlocks).toEqual(['voltfin']);
    expect(res.newlyUnlocked).toEqual(['voltfin']);
    expect(res.run.newOath).toBe(1);

    expect(res.meta.bestScore).toBe(580);
    expect(res.meta.runsPlayed).toBe(1);
    expect(res.meta.runsWon).toBe(1);
    expect(res.meta.highestFloor).toBe(5);
    expect(res.meta.totalCaught).toBe(2);
    expect(res.meta.unlockedStarters).toContain('voltfin');
    expect(res.meta.oathUnlocked).toBe(1);
    expect(res.meta.starterRecords.emberkit).toEqual({ runs: 1, wins: 1, bestScore: 580, bestFloor: 5 });
    expect(res.meta.seenSpecies).toEqual(['cindercub', 'magmaw']);
    expect(res.meta.caughtSpecies).toEqual(['cindercub']);
    expect(res.meta.dailyResults['2026-12-27']).toEqual({
      date: '2026-12-27',
      starterId: 'emberkit',
      score: 580,
      floor: 5,
      won: true,
    });
  });

  it('is idempotent: finalizing a recorded run again changes nothing', () => {
    const once = finalizeRun(finishedRun(), createDefaultMeta());
    const twice = finalizeRun(once.run, once.meta);
    expect(twice.run).toBe(once.run);
    expect(twice.meta).toBe(once.meta);
    expect(twice.newlyUnlocked).toEqual([]);
    expect(twice.meta.runsPlayed).toBe(1);
    expect(twice.meta.runsWon).toBe(1);
    expect(twice.meta.starterRecords.emberkit?.runs).toBe(1);

    // Already-marked runs are ignored even for other finished phases.
    const stale = finishedRun({ resultRecorded: true, phase: 'lost' });
    expect(finalizeRun(stale, createDefaultMeta()).meta).toEqual(createDefaultMeta());
  });

  it('unlocks the next Oath rank after a win, caps at V, and never lowers progress', () => {
    const winAt3 = finalizeRun(finishedRun({ oath: 3 }), createDefaultMeta());
    expect(winAt3.meta.oathUnlocked).toBe(4);
    expect(winAt3.run.newOath).toBe(4);

    const at3Oath2 = finalizeRun(finishedRun({ oath: 2 }), { ...createDefaultMeta(), oathUnlocked: 3 });
    expect(at3Oath2.meta.oathUnlocked).toBe(3);
    expect(at3Oath2.run.newOath).toBeUndefined();

    const maxed = finalizeRun(finishedRun({ oath: 3 }), {
      ...createDefaultMeta(),
      unlockedStarters: ['emberkit', 'tidepaw', 'mossling', 'voltfin'],
      oathUnlocked: MAX_OATH,
    });
    expect(maxed.meta.oathUnlocked).toBe(MAX_OATH);
    expect(maxed.run.newOath).toBeUndefined();
    expect(maxed.newlyUnlocked).toEqual([]);

    const at4 = finalizeRun(finishedRun({ oath: 4 }), { ...createDefaultMeta(), oathUnlocked: 4 });
    expect(at4.meta.oathUnlocked).toBe(5);
    expect(at4.run.newOath).toBe(5);
  });

  it('keeps the best Daily Spire result for each UTC date', () => {
    // A high-scoring loss: 10 cleared floors ×30 + 8 battles ×10 + 3 caught ×25 + 100 gold ÷2 = 505.
    // The climb ended on floor 11, so the Daily record stores floor 11.
    const lossDaily = finishedRun({
      phase: 'lost',
      isDaily: true,
      dailyDate: '2026-12-28',
      path: pathOf(10),
      totalCaught: 3,
      battlesWon: 8,
      relics: [],
      gold: 100,
      oath: 0,
    });
    expect(computeRunScore(lossDaily)).toBe(505);
    const afterLoss = finalizeRun(lossDaily, createDefaultMeta()).meta;
    expect(afterLoss.dailyResults['2026-12-28']).toEqual({
      date: '2026-12-28',
      starterId: 'emberkit',
      score: 505,
      floor: 11,
      won: false,
    });

    // Same score, but a win: replaces the loss.
    const equalWin = finishedRun({
      phase: 'won',
      isDaily: true,
      dailyDate: '2026-12-28',
      path: pathOf(5),
      totalCaught: 1,
      battlesWon: 2,
      relics: [],
      gold: 20,
      oath: 0,
    });
    expect(computeRunScore(equalWin)).toBe(505);
    const afterEqualWin = finalizeRun(equalWin, afterLoss).meta;
    expect(afterEqualWin.dailyResults['2026-12-28']).toMatchObject({ score: 505, won: true, starterId: 'emberkit' });

    // A lower-scoring win does not replace the 505 entry.
    const lowerWin = finishedRun({
      phase: 'won',
      isDaily: true,
      dailyDate: '2026-12-28',
      path: pathOf(1),
      totalCaught: 0,
      battlesWon: 0,
      relics: [],
      gold: 0,
      oath: 0,
    });
    expect(computeRunScore(lowerWin)).toBe(330);
    const afterLower = finalizeRun(lowerWin, afterEqualWin).meta;
    expect(afterLower.dailyResults['2026-12-28']?.score).toBe(505);

    // A higher-scoring win replaces it.
    const higherWin = finishedRun({
      phase: 'won',
      isDaily: true,
      dailyDate: '2026-12-28',
      path: pathOf(6),
      totalCaught: 2,
      battlesWon: 5,
      relics: ['ember_charm'],
      gold: 40,
      oath: 0,
    });
    expect(computeRunScore(higherWin)).toBe(615);
    const afterHigher = finalizeRun(higherWin, afterLower).meta;
    expect(afterHigher.dailyResults['2026-12-28']).toEqual({
      date: '2026-12-28',
      starterId: 'emberkit',
      score: 615,
      floor: 6,
      won: true,
    });

    // Non-daily finished runs never touch dailyResults.
    const plainWin = finishedRun({ isDaily: false, dailyDate: undefined, path: pathOf(13) });
    const afterPlain = finalizeRun(plainWin, createDefaultMeta()).meta;
    expect(afterPlain.dailyResults).toEqual({});
  });

  it('records the floor where a lost run ended in records and Daily history', () => {
    const floorOne = finalizeRun(
      finishedRun({
        phase: 'lost',
        isDaily: true,
        dailyDate: '2026-12-29',
        path: [],
        totalCaught: 0,
        battlesWon: 0,
        relics: [],
        gold: 0,
        oath: 0,
        seenSpecies: [],
        caughtSpecies: [],
      }),
      createDefaultMeta(),
    );
    expect(floorOne.meta.highestFloor).toBe(1);
    expect(floorOne.meta.starterRecords.emberkit).toEqual({ runs: 1, wins: 0, bestScore: 0, bestFloor: 1 });
    expect(floorOne.meta.dailyResults['2026-12-29']).toEqual({
      date: '2026-12-29',
      starterId: 'emberkit',
      score: 0,
      floor: 1,
      won: false,
    });

    const bossLoss = finalizeRun(
      finishedRun({
        phase: 'lost',
        isDaily: false,
        dailyDate: undefined,
        path: pathOf(12),
        totalCaught: 0,
        battlesWon: 3,
        relics: [],
        gold: 0,
        oath: 0,
        seenSpecies: [],
        caughtSpecies: [],
      }),
      createDefaultMeta(),
    );
    expect(bossLoss.meta.highestFloor).toBe(13);
    expect(bossLoss.meta.starterRecords.emberkit?.bestFloor).toBe(13);
  });

  it('computes the result floor for active runs, losses, and wins', () => {
    const base = createRun('emberkit', { seed: 9 });
    expect(getResultFloor(base)).toBe(1);
    expect(getResultFloor({ ...base, phase: 'battle', path: pathOf(2) })).toBe(3);
    expect(getResultFloor({ ...base, phase: 'lost', path: [] })).toBe(1);
    expect(getResultFloor({ ...base, phase: 'lost', path: pathOf(12) })).toBe(13);
    expect(getResultFloor({ ...base, phase: 'won', path: pathOf(13) })).toBe(13);
  });
});
