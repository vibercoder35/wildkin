import { afterEach, describe, expect, it, vi } from 'vitest';
import { BOSS_IDS, STARTER_IDS } from '../src/data/monsters';
import { getBossSpeciesForSeed, summitMapSeed } from '../src/game/map';
import { createRun, selectNode } from '../src/game/run';
import { RUN_STAT_MAX } from '../src/game/runStats';
import { MAX_SEED, formatSeed, parseSeed } from '../src/game/seed';
import {
  SAVE_EXPORT_FORMAT,
  clearAllSaves,
  clearRun,
  createDefaultMeta,
  exportSaveText,
  isValidRun,
  loadActiveRunId,
  loadMeta,
  loadRun,
  loadRuns,
  migrateRun,
  normalizeMeta,
  parseImportedSave,
  saveActiveRunId,
  saveMeta,
  saveRun,
  saveRuns,
} from '../src/game/save';
import type { MetaState, RunState } from '../src/game/types';
import {
  ACTIVE_RUN_KEY,
  MAX_OATH,
  MAX_RUN_SLOTS,
  MAX_SUMMIT_LEG,
  META_KEY,
  RUNS_KEY,
  RUN_KEY,
  SAVE_VERSION,
} from '../src/game/types';

/* ----------------------------- Helpers ---------------------------- */

function createMemoryStorage() {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => {
      data.clear();
    },
    getItem: (key: string) => (data.has(key) ? data.get(key) ?? null : null),
    key: (index: number) => Array.from(data.keys())[index] ?? null,
    removeItem: (key: string) => {
      data.delete(key);
    },
    setItem: (key: string, value: string) => {
      data.set(key, String(value));
    },
  };
}

function structuredCloneRecord<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function sampleMeta(): MetaState {
  const meta = createDefaultMeta();
  meta.unlockedStarters.push('voltfin');
  meta.bestScore = 1234;
  meta.runsPlayed = 7;
  meta.runsWon = 2;
  meta.highestFloor = 13;
  meta.totalCaught = 5;
  meta.lastStarterId = 'tidepaw';
  meta.muted = true;
  meta.seenSpecies = ['cindercub', 'magmaw', 'gloomstag'];
  meta.caughtSpecies = ['cindercub'];
  meta.starterRecords = {
    emberkit: { runs: 3, wins: 1, bestScore: 1234, bestFloor: 13 },
    tidepaw: { runs: 2, wins: 1, bestScore: 940, bestFloor: 11 },
  };
  meta.oathUnlocked = 2;
  meta.dailyResults = {
    '2026-12-27': { date: '2026-12-27', starterId: 'emberkit', score: 500, floor: 8, won: false },
  };
  meta.oathRecords = {
    '0': { runs: 4, wins: 1, bestScore: 1234, bestFloor: 13 },
    '2': { runs: 1, wins: 1, bestScore: 900, bestFloor: 14 },
  };
  meta.seedRecords = {
    '12345': { seed: 12345, starterId: 'emberkit', oath: 0, score: 1234, floor: 13, won: true, at: 1700000000000 },
  };
  meta.bestSummitFloor = 14;
  meta.runHistory = [
    {
      id: 'run-sample',
      finishedAt: 1700000000000,
      starterId: 'emberkit',
      seed: 12345,
      oath: 0,
      isDaily: true,
      dailyDate: '2026-12-27',
      won: true,
      floor: 13,
      score: 1234,
      caught: 2,
      relics: ['ember_charm'],
      party: ['emberkit', 'cindercub'],
      summitLeg: 0,
    },
  ];
  return meta;
}

/** A v1-shaped run: a real battle run with the v2 fields removed and non-starter members added. */
function makeV1Run(): Record<string, unknown> {
  const source = selectNode(createRun('emberkit', { seed: 777 }), 'n-0-0').run;
  if (!source.battle) throw new Error('Expected a battle');
  source.battle.enemies[0].speciesId = 'sparkit';
  delete source.battle.log;
  delete source.dailyArchive;
  delete source.starterLoadout;
  delete source.assists;
  delete source.requests;
  delete source.recentBondGains;
  delete source.bondLevelUps;
  delete source.newMilestones;
  source.party.push({ uid: 'm900', speciesId: 'cindercub', hp: 23, maxHp: 46 });
  source.reserve.push({ uid: 'm901', speciesId: 'magmaw', hp: 58, maxHp: 58 });

  const v1 = structuredCloneRecord(source) as unknown as Record<string, unknown>;
  v1.version = 1;
  delete v1.oath;
  delete v1.isDaily;
  delete v1.dailyDate;
  delete v1.rngState;
  delete v1.seenSpecies;
  delete v1.caughtSpecies;
  delete v1.summitLeg;
  delete v1.eventChoices;
  return v1;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

/* ------------------------------ Meta ------------------------------ */

describe('meta defaults and normalization', () => {
  it('creates the full default meta shape', () => {
    const meta = createDefaultMeta();
    expect(meta).toEqual({
      unlockedStarters: ['emberkit', 'tidepaw', 'mossling'],
      bestScore: 0,
      runsPlayed: 0,
      runsWon: 0,
      highestFloor: 0,
      totalCaught: 0,
      lastStarterId: 'emberkit',
      muted: false,
      seenSpecies: [],
      caughtSpecies: [],
      scoredCaughtSpecies: [],
      starterRecords: {},
      oathUnlocked: 0,
      dailyResults: {},
      oathRecords: {},
      seedRecords: {},
      runHistory: [],
      bestSummitFloor: 0,
      settings: {
        battleSpeed: 'normal',
        largeText: false,
        reducedMotion: false,
        volume: 0.75,
        musicEnabled: true,
        musicVolume: 0.45,
        highContrast: false,
        tipsEnabled: true,
      },
      tutorialDone: false,
      seenTips: [],
      milestones: {},
      bonds: {},
      seenCards: [],
      seenRelics: [],
      dailyAttempts: {},
    });
  });

  it('upgrades a v1 meta object and fills the new fields', () => {
    const v1 = {
      unlockedStarters: ['emberkit', 'tidepaw', 'mossling', 'voltfin', 'bogus-starter'],
      bestScore: 321,
      runsPlayed: 4,
      runsWon: 1,
      highestFloor: 9,
      totalCaught: 3,
      lastStarterId: 'tidepaw',
      muted: true,
    };
    const meta = normalizeMeta(v1);
    expect(meta.unlockedStarters).toEqual(['emberkit', 'tidepaw', 'mossling', 'voltfin']);
    expect(meta.bestScore).toBe(321);
    expect(meta.runsPlayed).toBe(4);
    expect(meta.runsWon).toBe(1);
    expect(meta.highestFloor).toBe(9);
    expect(meta.totalCaught).toBe(3);
    expect(meta.lastStarterId).toBe('tidepaw');
    expect(meta.muted).toBe(true);
    expect(meta.seenSpecies).toEqual([]);
    expect(meta.caughtSpecies).toEqual([]);
    expect(meta.starterRecords).toEqual({});
    expect(meta.oathUnlocked).toBe(0);
    expect(meta.dailyResults).toEqual({});
    expect(meta.oathRecords).toEqual({});
    expect(meta.seedRecords).toEqual({});
    expect(meta.runHistory).toEqual([]);
    expect(meta.bestSummitFloor).toBe(0);
  });

  it('returns defaults for non-object input', () => {
    const base = createDefaultMeta();
    expect(normalizeMeta(null)).toEqual(base);
    expect(normalizeMeta(undefined)).toEqual(base);
    expect(normalizeMeta('nope')).toEqual(base);
    expect(normalizeMeta(123)).toEqual(base);
    expect(normalizeMeta([])).toEqual(base);
  });

  it('sanitizes species lists, records, Oath ranks, and daily history', () => {
    const meta = normalizeMeta({
      unlockedStarters: ['emberkit', 'tidepaw'],
      bestScore: 50,
      seenSpecies: ['cindercub', 'not-a-species', 'emberkit', 7, 'cindercub', 'gloomstag'],
      caughtSpecies: ['cindercub', 'gloomstag', 'magmaw', 'emberkit', 'cindercub', 'sparkit'],
      starterRecords: {
        emberkit: { runs: 2, wins: 1, bestScore: 500, bestFloor: 13 },
        fake: { runs: 9, wins: 9, bestScore: 9, bestFloor: 9 },
        tidepaw: { runs: -5, wins: 2.9, bestScore: 'many', bestFloor: null },
      },
      oathUnlocked: 99,
      dailyResults: {
        'not-a-date': { starterId: 'emberkit', score: 10, floor: 1, won: false },
        '2026-12-27': { starterId: 'emberkit', score: 300, floor: 5, won: true },
        '2026-12-28': { starterId: 'unknown', score: -4, floor: 2.9, won: 1 },
      },
    });

    // Invalid species ids are dropped; caught wildkin always count as seen too.
    expect(meta.seenSpecies).toEqual(['cindercub', 'emberkit', 'gloomstag', 'sparkit']);
    expect(meta.caughtSpecies).toEqual(['cindercub', 'sparkit']);

    // Only real starters are kept; numbers are clamped to non-negative whole values.
    expect(Object.keys(meta.starterRecords).sort()).toEqual(['emberkit', 'tidepaw']);
    expect(meta.starterRecords.emberkit).toEqual({ runs: 2, wins: 1, bestScore: 500, bestFloor: 13 });
    expect(meta.starterRecords.tidepaw).toEqual({ runs: 0, wins: 2, bestScore: 0, bestFloor: 0 });
    expect(meta.starterRecords.fake).toBeUndefined();

    // Oath rank is clamped to 0..5.
    expect(meta.oathUnlocked).toBe(MAX_OATH);

    // Daily entries need a real date key; bad fields fall back safely and invalid starter ids become the default.
    expect(Object.keys(meta.dailyResults).sort()).toEqual(['2026-12-27', '2026-12-28']);
    expect(meta.dailyResults['not-a-date']).toBeUndefined();
    expect(meta.dailyResults['2026-12-27']).toEqual({ date: '2026-12-27', starterId: 'emberkit', score: 300, floor: 5, won: true });
    expect(meta.dailyResults['2026-12-28']).toEqual({ date: '2026-12-28', starterId: 'emberkit', score: 0, floor: 2, won: true });
  });

  it('clamps Oath ranks, falls back for bad last starters, and prunes old daily results', () => {
    const negative = normalizeMeta({ oathUnlocked: -3, lastStarterId: 'not-a-starter', runsWon: -2, bestScore: Number.NaN });
    expect(negative.oathUnlocked).toBe(0);
    expect(negative.lastStarterId).toBe('emberkit');
    expect(negative.runsWon).toBe(0);
    expect(negative.bestScore).toBe(0);

    const dailyResults: Record<string, unknown> = {};
    const dates: string[] = [];
    for (let i = 0; i < 65; i += 1) {
      const date = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
      dates.push(date);
      dailyResults[date] = { starterId: 'emberkit', score: i, floor: 1 + (i % 13), won: i % 5 === 0 };
    }
    const pruned = normalizeMeta({ dailyResults });
    const kept = Object.keys(pruned.dailyResults).sort();
    expect(kept).toHaveLength(60);
    expect(kept[0]).toBe(dates[5]);
    expect(kept[kept.length - 1]).toBe(dates[64]);
    expect(pruned.dailyResults[dates[0]]).toBeUndefined();
    expect(pruned.dailyResults[dates[64]]).toEqual({ date: dates[64], starterId: 'emberkit', score: 64, floor: 13, won: false });
  });
});

/* --------------------------- migrateRun --------------------------- */

describe('migrateRun and isValidRun', () => {
  it('round-trips a current save-version run unchanged', () => {
    const run = createRun('emberkit', { seed: 98765, oath: 3 });
    const migrated = migrateRun(structuredCloneRecord(run));
    expect(migrated).not.toBeNull();
    expect(migrated).toEqual(run);
    expect(migrated?.version).toBe(SAVE_VERSION);
    expect(isValidRun(run)).toBe(true);
  });

  it('backfills the Grove Warden on older maps and rejects unknown wardens', () => {
    const legacy = createRun('emberkit', { seed: 4242 });
    delete legacy.map.bossSpeciesId;
    const migrated = migrateRun(legacy);
    expect(migrated).not.toBeNull();
    expect(migrated?.map.bossSpeciesId).toBe(getBossSpeciesForSeed(4242));
    expect(BOSS_IDS).toContain(migrated?.map.bossSpeciesId);

    // A legacy save mid-Summit picks its Warden from the Summit map seed, not the base seed.
    const summitLegacy = createRun('emberkit', { seed: 4242 });
    summitLegacy.summitLeg = 1;
    delete summitLegacy.map.bossSpeciesId;
    const summitMigrated = migrateRun(summitLegacy);
    expect(summitMigrated?.map.bossSpeciesId).toBe(getBossSpeciesForSeed(summitMapSeed(4242, 1)));

    const tampered = createRun('emberkit', { seed: 4242 });
    tampered.map.bossSpeciesId = 'cindercub';
    expect(migrateRun(tampered)).toBeNull();

    // Every Grove Warden appears across seeds.
    const picks = new Set(Array.from({ length: 80 }, (_, seed) => getBossSpeciesForSeed(seed)));
    expect([...picks].sort()).toEqual([...BOSS_IDS].sort());
  });

  it('upgrades a v1 run to the current save version with Oath/day defaults, RNG state, and Field Guide discoveries', () => {
    const v1 = makeV1Run();
    const migrated = migrateRun(v1);

    expect(migrated).not.toBeNull();
    if (!migrated) return;
    expect(migrated.version).toBe(SAVE_VERSION);
    expect(migrated.version).toBe(7);
    expect(migrated.summitLeg).toBe(0);
    expect(migrated.pacts).toEqual([]);
    expect(migrated.forgedRelics).toEqual([]);
    expect(migrated.forgeUsed).toBe(false);
    expect(migrated.landmarkVisit).toBeNull();
    expect(migrated.eventChoices).toEqual({});
    expect(migrated.oath).toBe(0);
    expect(migrated.isDaily).toBe(false);
    expect(migrated.dailyDate).toBeUndefined();
    expect(typeof migrated.rngState).toBe('number');
    expect(Number.isFinite(migrated.rngState)).toBe(true);
    expect(migrated.seed).toBe(777);
    expect(migrated.dailyArchive).toBe(false);
    expect(migrated.starterLoadout).toBe('classic');
    expect(migrated.assists).toEqual({ extraHp: false, softerEnemies: false });
    expect(migrated.requests).toEqual({ active: null, completed: [], lastResult: null });
    expect(migrated.recentBondGains).toEqual({});
    expect(migrated.bondLevelUps).toEqual([]);
    expect(migrated.newMilestones).toEqual([]);
    expect(migrated.battle?.log).toEqual([]);

    // Seen: battle enemy + non-starter party/reserve members. Caught: recruitable wilds only.
    expect([...migrated.seenSpecies].sort()).toEqual(['cindercub', 'magmaw', 'sparkit']);
    expect(migrated.caughtSpecies).toEqual(['cindercub']);
    expect(migrated.seenSpecies).not.toContain('emberkit');

    // The original object is untouched.
    expect(v1.version).toBe(1);
    expect(v1.seenSpecies).toBeUndefined();
    expect(isValidRun(v1)).toBe(true);
  });

  it('rejects damaged, incomplete, and future-version runs', () => {
    const good = structuredCloneRecord(createRun('emberkit', { seed: 42 }));

    const withoutMap = structuredCloneRecord(good) as unknown as Record<string, unknown>;
    delete withoutMap.map;
    const withoutParty = structuredCloneRecord(good) as unknown as Record<string, unknown>;
    delete withoutParty.party;
    const withoutDeck = structuredCloneRecord(good) as unknown as Record<string, unknown>;
    delete withoutDeck.deck;
    const withoutSeed = structuredCloneRecord(good) as unknown as Record<string, unknown>;
    delete withoutSeed.seed;
    const badPhase = { ...structuredCloneRecord(good), phase: 'flying' };
    const missingBattle = { ...structuredCloneRecord(good), phase: 'battle', battle: null };
    const missingReward = { ...structuredCloneRecord(good), phase: 'reward', reward: null };
    const missingShop = { ...structuredCloneRecord(good), phase: 'shop', shop: null };
    const missingEvent = { ...structuredCloneRecord(good), phase: 'event', eventVisit: null };
    const future = { ...structuredCloneRecord(good), version: SAVE_VERSION + 1 };
    const zeroVersion = { ...structuredCloneRecord(good), version: 0 };

    for (const value of [
      null,
      undefined,
      'run',
      42,
      [],
      {},
      withoutMap,
      withoutParty,
      withoutDeck,
      withoutSeed,
      badPhase,
      missingBattle,
      missingReward,
      missingShop,
      missingEvent,
      future,
      zeroVersion,
    ]) {
      expect(migrateRun(value), `expected invalid: ${JSON.stringify(value)?.slice(0, 60)}`).toBeNull();
      expect(isValidRun(value)).toBe(false);
    }
  });
});

describe('run validation hardening', () => {
  it('keeps 7-character seed codes through createRun, migrateRun, and export/import', () => {
    const seed = parseSeed('WILDKIN');
    expect(seed).toBe(70781330975);
    const run = createRun('emberkit', { seed: seed as number });
    expect(formatSeed(run.seed)).toBe('WILDKIN');

    const migrated = migrateRun(structuredCloneRecord(run));
    expect(migrated).not.toBeNull();
    expect(migrated?.seed).toBe(seed);
    expect(migrated).toEqual(run);

    const parsed = parseImportedSave(exportSaveText(createDefaultMeta(), run));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.run?.seed).toBe(seed);
  });

  it('round-trips an active battle run through export and import', () => {
    const meta = sampleMeta();
    const run = selectNode(createRun('tidepaw', { seed: 31415, oath: 1 }), 'n-0-0').run;
    expect(run.phase).toBe('battle');
    expect(run.battle).not.toBeNull();

    const parsed = parseImportedSave(exportSaveText(meta, run));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.run).toEqual(structuredCloneRecord(run));
  });

  it('rejects runs with unknown ids, broken nests, or out-of-range seeds', () => {
    const good = structuredCloneRecord(createRun('emberkit', { seed: 42 }));
    const battleGood = selectNode(createRun('emberkit', { seed: 42 }), 'n-0-0').run;
    const shopNode = good.map.rows.flat().find((node) => node.type === 'shop');
    if (!shopNode) throw new Error('Expected a shop node');

    const badShop = {
      ...structuredCloneRecord(good),
      phase: 'shop' as const,
      currentNodeId: shopNode.id,
      shop: {
        nodeId: shopNode.id,
        relicIds: ['not_a_relic'],
        cardIds: ['capture_orb'],
        soldRelics: [],
        soldCards: [],
        removeCost: 50,
        removeUsed: false,
      },
    };
    const badBattleEnemy = structuredCloneRecord(battleGood);
    if (!badBattleEnemy.battle) throw new Error('Expected a battle');
    badBattleEnemy.battle.enemies[0].speciesId = 'not_a_monster';
    const badBattleHand = structuredCloneRecord(battleGood);
    if (!badBattleHand.battle) throw new Error('Expected a battle');
    badBattleHand.battle.hand[0].cardId = 'not_a_card';
    const badBattleActive = structuredCloneRecord(battleGood);
    if (!badBattleActive.battle) throw new Error('Expected a battle');
    badBattleActive.battle.activeUid = 'm999';

    const cases: Array<[string, unknown]> = [
      ['unknown starter', { ...structuredCloneRecord(good), starterId: 'not_a_monster' }],
      [
        'unknown party species',
        (() => {
          const r = structuredCloneRecord(good);
          r.party[0].speciesId = 'not_a_monster';
          return r;
        })(),
      ],
      [
        'unknown deck card',
        (() => {
          const r = structuredCloneRecord(good);
          r.deck[0].cardId = 'not_a_card';
          return r;
        })(),
      ],
      [
        'unknown relic',
        (() => {
          const r = structuredCloneRecord(good);
          r.relics.push('not_a_relic');
          return r;
        })(),
      ],
      [
        'unknown path node',
        (() => {
          const r = structuredCloneRecord(good);
          r.path = ['not_a_node'];
          return r;
        })(),
      ],
      [
        'path that skips the first row',
        (() => {
          const r = structuredCloneRecord(good);
          r.path = ['n-1-0'];
          return r;
        })(),
      ],
      ['seed above the 7-character range', { ...structuredCloneRecord(good), seed: MAX_SEED + 1 }],
      ['negative seed', { ...structuredCloneRecord(good), seed: -5 }],
      ['battle with unknown enemy', badBattleEnemy],
      ['battle with unknown hand card', badBattleHand],
      ['battle with unknown active uid', badBattleActive],
      ['shop with unknown relic', badShop],
      [
        'event with unknown event id',
        { ...structuredCloneRecord(good), phase: 'event', eventVisit: { eventId: 'not_an_event', resolved: false } },
      ],
      [
        'reward with unknown card choice',
        {
          ...structuredCloneRecord(good),
          phase: 'reward',
          reward: { nodeId: 'n-0-0', nodeType: 'wild', gold: 10, cardChoices: ['not_a_card'], cardChoiceMade: false, chosenCardId: null },
        },
      ],
    ];

    for (const [label, value] of cases) {
      expect(migrateRun(value), label).toBeNull();
      expect(isValidRun(value), label).toBe(false);
    }

    const payload = JSON.parse(exportSaveText(sampleMeta(), null)) as Record<string, unknown>;
    payload.run = cases[0][1];
    expect(parseImportedSave(JSON.stringify(payload))).toEqual({
      ok: false,
      error: 'The active climb in this save is damaged and cannot be restored.',
    });
  });
});

describe('records and Summit save validation', () => {
  it('migrates a v2 run to the current save version with Summit and event-choice defaults', () => {
    const v2 = structuredCloneRecord(createRun('emberkit', { seed: 99 })) as unknown as Record<string, unknown>;
    v2.version = 2;
    delete v2.summitLeg;
    delete v2.eventChoices;
    const migrated = migrateRun(v2);
    expect(migrated).not.toBeNull();
    expect(migrated?.version).toBe(SAVE_VERSION);
    expect(migrated?.summitLeg).toBe(0);
    expect(migrated?.eventChoices).toEqual({});
  });

  it('accepts valid Summit and event-choice state, and rejects bad values', () => {
    const base = createRun('emberkit', { seed: 42 });
    const summit = structuredCloneRecord(base);
    summit.summitLeg = 2;
    summit.summitBankedCaught = 0;
    summit.eventChoices = { whispering_spring: 'drink', ember_campfire: 'rest' };
    expect(migrateRun(structuredCloneRecord(summit))).not.toBeNull();

    const eventRun = {
      ...structuredCloneRecord(summit),
      phase: 'event',
      eventVisit: { eventId: 'whispering_spring', resolved: true, chosenOptionId: 'drink' },
    };
    expect(migrateRun(eventRun)).not.toBeNull();

    for (const bad of [
      { ...structuredCloneRecord(summit), eventChoices: { whispering_spring: 'not-an-option' } },
      { ...structuredCloneRecord(summit), eventChoices: { fake_event: 'drink' } },
      { ...structuredCloneRecord(summit), eventChoices: [] },
      { ...structuredCloneRecord(summit), summitLeg: -1 },
      { ...structuredCloneRecord(summit), summitLeg: MAX_SUMMIT_LEG + 1 },
      { ...structuredCloneRecord(summit), summitLeg: 'two' },
      { ...structuredCloneRecord(summit), summitBankedCaught: 1 },
      { ...structuredCloneRecord(summit), summitBankedCaught: -1 },
      { ...structuredCloneRecord(summit), summitBankedCaught: 'one' },
    ]) {
      expect(migrateRun(bad), `expected invalid: ${JSON.stringify(bad.eventChoices ?? bad.summitLeg)}`).toBeNull();
    }

    // Battle floor rows may continue past row 12 in the Summit, up to the safety cap.
    const battle = structuredCloneRecord(selectNode(base, 'n-0-0').run);
    battle.summitLeg = 1;
    if (!battle.battle) throw new Error('Expected a battle');
    battle.battle.floorRow = 25;
    battle.battle.enemies[0].floorRow = 25;
    expect(migrateRun(structuredCloneRecord(battle))).not.toBeNull();

    const badBattleRow = structuredCloneRecord(battle);
    badBattleRow.battle!.floorRow = 2000;
    expect(migrateRun(badBattleRow)).toBeNull();
    const badEnemyRow = structuredCloneRecord(battle);
    badEnemyRow.battle!.enemies[0].floorRow = 2000;
    expect(migrateRun(badEnemyRow)).toBeNull();
  });

  it('normalizes climb history, per-Oath records, seed records, and the best Summit floor', () => {
    const history = Array.from({ length: 32 }, (_, index) => ({
      id: `run-${index}`,
      finishedAt: 1_700_000_000_000 + index * 1000,
      starterId: index % 2 === 0 ? 'emberkit' : 'tidepaw',
      seed: 100 + index,
      oath: index % 6,
      isDaily: index === 31,
      dailyDate: '2026-12-27',
      won: index % 3 === 0,
      floor: 5 + (index % 10),
      score: 300 + index,
      caught: index % 4,
      relics: index === 0 ? ['ember_charm', 'fake_relic', 'ember_charm'] : [],
      party: index === 0 ? ['emberkit', 'cindercub', 'not-a-species', 'emberkit'] : ['emberkit'],
      summitLeg: 0,
    }));
    const originalRunZero = history[0];
    const duplicateNewer = { ...originalRunZero, finishedAt: 1_700_000_050_000 };
    history.push(duplicateNewer);
    history.push({ ...originalRunZero, id: 'run-newer-duplicate', finishedAt: 1_700_000_000_500 });
    history.push({ ...originalRunZero, id: 'run-bad-party', party: ['not-a-species'], finishedAt: 1_800_000_000_000 });
    history.push({ ...originalRunZero, id: 'run-bad-seed', seed: -2, finishedAt: 1_800_000_000_000 });
    history.push({ ...originalRunZero, id: 'run-bad-date', isDaily: true, dailyDate: 'bad-date', finishedAt: 1_800_000_000_000 });

    const meta = normalizeMeta({
      oathRecords: {
        '0': { runs: 2, wins: 1, bestScore: 500, bestFloor: 13 },
        '2': { runs: -1, wins: 1.8, bestScore: 'many', bestFloor: null },
        '15': { runs: 9, wins: 9, bestScore: 9, bestFloor: 9 },
        emberkit: { runs: 1, wins: 1, bestScore: 1, bestFloor: 1 },
      },
      seedRecords: {
        '123': { starterId: 'emberkit', oath: 2, score: 500, floor: 13, won: true, at: 1000 },
        '888': { starterId: 'tidepaw', oath: 99, score: -5, floor: 5000, won: 1, at: -3 },
        bad: { starterId: 'emberkit', oath: 0, score: 1, floor: 1, won: false, at: 1 },
        '777': { starterId: 'fake-starter', oath: 0, score: 1, floor: 1, won: false, at: 1 },
        '999999999999': { starterId: 'emberkit', oath: 0, score: 1, floor: 1, won: false, at: 1 },
      },
      runHistory: history,
      bestSummitFloor: 16.9,
    });

    expect(Object.keys(meta.oathRecords).sort()).toEqual(['0', '2']);
    expect(meta.oathRecords['0']).toEqual({ runs: 2, wins: 1, bestScore: 500, bestFloor: 13 });
    expect(meta.oathRecords['2']).toEqual({ runs: 0, wins: 1, bestScore: 0, bestFloor: 0 });

    expect(Object.keys(meta.seedRecords).sort()).toEqual(['123', '888']);
    expect(meta.seedRecords['123']).toMatchObject({ seed: 123, won: true, score: 500, at: 1000 });
    expect(meta.seedRecords['888']).toEqual({
      seed: 888,
      starterId: 'tidepaw',
      oath: MAX_OATH,
      score: 0,
      floor: 13 * (MAX_SUMMIT_LEG + 1),
      won: true,
      at: 0,
    });

    // Sorted newest first, deduped by id (newest duplicate kept), capped at 30.
    expect(meta.runHistory).toHaveLength(30);
    expect(new Set(meta.runHistory.map((entry) => entry.id)).size).toBe(30);
    // An invalid daily date is dropped from the entry; the entry itself stays.
    expect(meta.runHistory[0]).toMatchObject({ id: 'run-bad-date', isDaily: true, finishedAt: 1_800_000_000_000 });
    expect(meta.runHistory[0].dailyDate).toBeUndefined();
    // The newest duplicate id is kept with sanitized relics and party.
    const runZero = meta.runHistory.find((entry) => entry.id === 'run-0');
    expect(runZero).toMatchObject({
      finishedAt: 1_700_000_050_000,
      relics: ['ember_charm'],
      party: ['emberkit', 'cindercub'],
    });
    expect(meta.runHistory.some((entry) => entry.id === 'run-1')).toBe(false);
    expect(meta.runHistory.some((entry) => entry.id === 'run-bad-party')).toBe(false);
    expect(meta.runHistory.some((entry) => entry.id === 'run-bad-seed')).toBe(false);
    expect(meta.bestSummitFloor).toBe(16);
  });
});

/* -------------------------- Export/import ------------------------- */

describe('exportSaveText and parseImportedSave', () => {
  it('round-trips meta and an active run', () => {
    const meta = sampleMeta();
    const run = createRun('tidepaw', { seed: 2024, oath: 2, isDaily: true, dailyDate: '2026-12-27' });
    const text = exportSaveText(meta, run);
    const payload = JSON.parse(text) as Record<string, unknown>;

    expect(payload.format).toBe(SAVE_EXPORT_FORMAT);
    expect(payload.version).toBe(SAVE_VERSION);
    expect(typeof payload.exportedAt).toBe('string');
    expect(Number.isNaN(Date.parse(String(payload.exportedAt)))).toBe(false);
    expect(payload.run).not.toBeNull();

    const parsed = parseImportedSave(text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.meta).toEqual(meta);
    expect(parsed.run).toEqual(run);
    expect(parsed.run?.version).toBe(SAVE_VERSION);
    expect(parsed.meta.bestScore).toBe(1234);
    expect(parsed.meta.oathUnlocked).toBe(2);
    expect(parsed.meta.seenSpecies).toEqual(['cindercub', 'magmaw', 'gloomstag']);
    expect(parsed.meta.caughtSpecies).toEqual(['cindercub']);
    expect(parsed.meta.starterRecords.emberkit).toEqual({ runs: 3, wins: 1, bestScore: 1234, bestFloor: 13 });
    expect(parsed.meta.dailyResults['2026-12-27']?.score).toBe(500);
  });

  it('round-trips a records-only save and omits finished runs', () => {
    const meta = sampleMeta();
    const text = exportSaveText(meta, null);
    const parsed = parseImportedSave(text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.run).toBeNull();
    expect(parsed.meta).toEqual(meta);

    const finished = { ...createRun('emberkit', { seed: 8 }), phase: 'won' as const };
    const payload = JSON.parse(exportSaveText(meta, finished)) as Record<string, unknown>;
    expect(payload.run).toBeNull();
    expect(parseImportedSave(JSON.stringify(payload))).toMatchObject({ ok: true, run: null });
  });

  it('accepts a v1 run inside an imported save and migrates it', () => {
    const meta = createDefaultMeta();
    const payload = JSON.parse(exportSaveText(meta, null)) as Record<string, unknown>;
    payload.run = makeV1Run();

    const parsed = parseImportedSave(JSON.stringify(payload));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.run).not.toBeNull();
    expect(parsed.run?.version).toBe(SAVE_VERSION);
    expect(parsed.run?.summitLeg).toBe(0);
    expect(parsed.run?.eventChoices).toEqual({});
    expect(parsed.run?.oath).toBe(0);
    expect(parsed.run?.seenSpecies).toContain('sparkit');
    expect(parsed.run?.caughtSpecies).toEqual(['cindercub']);
  });

  it('drops a finished run from an imported save', () => {
    const meta = createDefaultMeta();
    const payload = JSON.parse(exportSaveText(meta, null)) as Record<string, unknown>;
    payload.run = { ...createRun('emberkit', { seed: 8 }), phase: 'lost' };

    const parsed = parseImportedSave(JSON.stringify(payload));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.run).toBeNull();
  });

  it('round-trips all saved climbs in slot order and drops finished ones', () => {
    const meta = sampleMeta();
    const one = createRun('emberkit', { seed: 11 });
    const two = createRun('tidepaw', { seed: 22, oath: 2 });
    const three = createRun('mossling', { seed: 33, isDaily: true, dailyDate: '2026-12-27' });
    const finished = { ...createRun('emberkit', { seed: 44 }), phase: 'lost' as const };

    const text = exportSaveText(meta, [one, finished, two, three]);
    const payload = JSON.parse(text) as { version: number; run: RunState; runs: RunState[] };
    expect(payload.version).toBe(SAVE_VERSION);
    expect(payload.run.id).toBe(one.id);
    expect(payload.runs.map((run) => run.seed)).toEqual([11, 22, 33]);

    const parsed = parseImportedSave(text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.runs.map((run) => run.seed)).toEqual([11, 22, 33]);
    expect(parsed.run?.id).toBe(one.id);
    expect(parsed.meta).toEqual(meta);
  });

  it('imports legacy single-run backups without a runs list', () => {
    const meta = createDefaultMeta();
    const run = createRun('emberkit', { seed: 55 });
    const payload = JSON.parse(exportSaveText(meta, run)) as Record<string, unknown>;
    delete payload.runs;
    const parsed = parseImportedSave(JSON.stringify(payload));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.run).toEqual(run);
    expect(parsed.runs).toEqual([run]);
  });

  it('rejects too many, damaged, or duplicate climbs in a backup', () => {
    const meta = createDefaultMeta();
    const base = JSON.parse(exportSaveText(meta, createRun('emberkit', { seed: 1 }))) as {
      format: string;
      version: number;
      meta: unknown;
      runs: unknown[];
    };
    const runs = Array.from({ length: MAX_RUN_SLOTS + 1 }, (_, index) => createRun('emberkit', { seed: 100 + index }));

    const tooMany = parseImportedSave(JSON.stringify({ ...base, runs }));
    expect(tooMany.ok).toBe(false);
    if (!tooMany.ok) expect(tooMany.error).toContain('more than');

    const damaged = parseImportedSave(JSON.stringify({ ...base, runs: [{ broken: true }] }));
    expect(damaged.ok).toBe(false);
    if (!damaged.ok) expect(damaged.error).toContain('damaged');

    const duplicate = parseImportedSave(JSON.stringify({ ...base, runs: [runs[0], structuredCloneRecord(runs[0])] }));
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) expect(duplicate.error).toContain('twice');
  });

  it('rejects malformed codes, wrong formats, future versions, and damaged runs', () => {
    const base = { format: SAVE_EXPORT_FORMAT, version: SAVE_VERSION, meta: {} };

    const badInputs: string[] = [
      '',
      'not json at all',
      '   ',
      '[]',
      JSON.stringify({ ...base, format: 'other-save' }),
      JSON.stringify({ ...base, version: SAVE_VERSION + 1 }),
      JSON.stringify({ ...base, version: 0 }),
      JSON.stringify({ ...base, version: 'two' }),
      JSON.stringify({ format: SAVE_EXPORT_FORMAT, version: SAVE_VERSION }),
      JSON.stringify({ ...base, meta: 'records' }),
      JSON.stringify({ ...base, run: { version: SAVE_VERSION, broken: true } }),
      JSON.stringify({ ...base, run: { ...createRun('emberkit', { seed: 1 }), map: undefined } }),
    ];

    for (const raw of badInputs) {
      const result = parseImportedSave(raw);
      expect(result.ok, `expected rejection for ${raw.slice(0, 80)}`).toBe(false);
      if (!result.ok) {
        expect(typeof result.error).toBe('string');
        expect(result.error.length).toBeGreaterThan(5);
      }
    }

    // Valid minimal meta is accepted and filled with defaults.
    const minimal = parseImportedSave(JSON.stringify(base));
    expect(minimal.ok).toBe(true);
    if (minimal.ok) {
      expect(minimal.run).toBeNull();
      expect(minimal.meta).toEqual(createDefaultMeta());
    }
  });
});

/* ----------------------- localStorage helpers --------------------- */

describe('localStorage save helpers', () => {
  it('saves and loads meta and runs through window.localStorage', () => {
    const storage = createMemoryStorage();
    vi.stubGlobal('window', { localStorage: storage });

    const meta = sampleMeta();
    saveMeta(meta);
    expect(storage.getItem(META_KEY)).not.toBeNull();
    expect(loadMeta()).toEqual(meta);

    const run = createRun('emberkit', { seed: 31415, oath: 1 });
    saveRun(run);
    expect(loadRun()).toEqual(run);

    // Saving null removes the active run only.
    saveRun(null);
    expect(storage.getItem(RUN_KEY)).toBeNull();
    expect(loadRun()).toBeNull();
    expect(storage.getItem(META_KEY)).not.toBeNull();

    saveRun(run);
    clearRun();
    expect(loadRun()).toBeNull();
    expect(loadMeta()).toEqual(meta);

    saveRun(run);
    clearAllSaves();
    expect(loadRun()).toBeNull();
    expect(storage.getItem(META_KEY)).toBeNull();
    expect(loadMeta()).toEqual(createDefaultMeta());
  });

  it('migrates v1 runs found in storage and normalizes stored meta', () => {
    const storage = createMemoryStorage();
    vi.stubGlobal('window', { localStorage: storage });

    storage.setItem(RUN_KEY, JSON.stringify(makeV1Run()));
    const loaded = loadRun();
    expect(loaded).not.toBeNull();
    expect(loaded?.version).toBe(SAVE_VERSION);
    expect(loaded?.summitLeg).toBe(0);
    expect(loaded?.eventChoices).toEqual({});
    expect(loaded?.oath).toBe(0);
    expect(loaded?.caughtSpecies).toEqual(['cindercub']);
    expect(loaded?.seenSpecies).toContain('sparkit');

    storage.setItem(META_KEY, JSON.stringify({ bestScore: 77, unlockedStarters: ['emberkit', 'voltfin'], oathUnlocked: 99 }));
    const meta = loadMeta();
    expect(meta.bestScore).toBe(77);
    expect(meta.unlockedStarters).toEqual(['emberkit', 'tidepaw', 'mossling', 'voltfin']);
    expect(meta.oathUnlocked).toBe(MAX_OATH);
    expect(meta.seenSpecies).toEqual([]);
  });

  it('survives corrupt storage and works without localStorage', () => {
    const storage = createMemoryStorage();
    vi.stubGlobal('window', { localStorage: storage });

    storage.setItem(META_KEY, '{broken json');
    storage.setItem(RUN_KEY, '{broken json');
    expect(loadMeta()).toEqual(createDefaultMeta());
    expect(loadRun()).toBeNull();

    // Wrong JSON types also fall back safely.
    storage.setItem(META_KEY, 'null');
    storage.setItem(RUN_KEY, JSON.stringify({ version: 1 }));
    expect(loadMeta()).toEqual(createDefaultMeta());
    expect(loadRun()).toBeNull();

    // A throwing storage must not crash loaders or savers.
    const throwing = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    vi.stubGlobal('window', { localStorage: throwing });
    expect(loadMeta()).toEqual(createDefaultMeta());
    expect(loadRun()).toBeNull();
    expect(() => saveMeta(sampleMeta())).not.toThrow();
    expect(() => saveRun(createRun('emberkit', { seed: 1 }))).not.toThrow();
    expect(() => clearRun()).not.toThrow();
    expect(() => clearAllSaves()).not.toThrow();

    // Without a window object the game still defaults safely.
    vi.unstubAllGlobals();
    expect(loadMeta()).toEqual(createDefaultMeta());
    expect(loadRun()).toBeNull();
    expect(() => saveMeta(sampleMeta())).not.toThrow();
  });

  it('saves up to three climbs, mirrors the active climb, and remembers the active id', () => {
    const storage = createMemoryStorage();
    vi.stubGlobal('window', { localStorage: storage });

    const one = createRun('emberkit', { seed: 101, oath: 1 });
    const two = createRun('tidepaw', { seed: 202 });
    const three = createRun('mossling', { seed: 303 });
    const four = createRun('emberkit', { seed: 404 });

    saveRuns([one, two, three, four], two.id);
    expect(loadRuns().map((run) => run.seed)).toEqual([101, 202, 303]);
    expect(JSON.parse(storage.getItem(RUN_KEY) ?? 'null').seed).toBe(202);
    saveActiveRunId(two.id);
    expect(loadActiveRunId()).toBe(two.id);

    // Replacing a slot keeps the slot order and updates the mirror.
    saveRuns([one, three], three.id);
    expect(loadRuns().map((run) => run.seed)).toEqual([101, 303]);
    expect(JSON.parse(storage.getItem(RUN_KEY) ?? 'null').seed).toBe(303);
    expect(JSON.parse(storage.getItem(RUNS_KEY) ?? '[]')).toHaveLength(2);

    // Finished climbs are never stored, and an empty list clears both run keys.
    const finished = { ...structuredCloneRecord(one), phase: 'won' as const };
    saveRuns([finished], one.id);
    expect(loadRuns()).toEqual([]);
    expect(storage.getItem(RUNS_KEY)).toBeNull();
    expect(storage.getItem(RUN_KEY)).toBeNull();

    saveActiveRunId(null);
    expect(storage.getItem(ACTIVE_RUN_KEY)).toBeNull();
    expect(loadActiveRunId()).toBeNull();
  });

  it('falls back to a legacy single run and ignores corrupt run lists', () => {
    const storage = createMemoryStorage();
    vi.stubGlobal('window', { localStorage: storage });

    const legacy = createRun('tidepaw', { seed: 909 });
    storage.setItem(RUN_KEY, JSON.stringify(legacy));
    expect(loadRuns()).toEqual([legacy]);

    storage.setItem(RUNS_KEY, '{broken json');
    expect(loadRuns()).toEqual([]);

    storage.setItem(RUNS_KEY, JSON.stringify([{ broken: true }, legacy]));
    expect(loadRuns()).toEqual([legacy]);
  });

  it('keeps starter ids aligned with the monster data used by meta validation', () => {
    expect([...STARTER_IDS]).toEqual(['emberkit', 'tidepaw', 'mossling', 'voltfin']);
  });
});

describe('follow-up persistence (v6)', () => {
  it('keeps scored catches separate and falls back to all catches for older saves', () => {
    const legacy = normalizeMeta({ caughtSpecies: ['cindercub', 'bubblefin'] });
    expect(legacy.scoredCaughtSpecies).toEqual(['cindercub', 'bubblefin']);

    const current = normalizeMeta({
      caughtSpecies: ['cindercub', 'bubblefin', 'gloomstag'],
      scoredCaughtSpecies: ['cindercub', 'sparkit', 'gloomstag'],
    });
    expect(current.caughtSpecies).toEqual(['cindercub', 'bubblefin']);
    expect(current.scoredCaughtSpecies).toEqual(['cindercub']);
  });

  it('normalizes tips, milestones, equipped titles and the tips setting', () => {
    const meta = normalizeMeta({
      seenTips: ['burn', 'fake', 'burn', 3, 'shop'],
      milestones: { first_win: 100, all_wilds: 200, collector: 250.7, fake: 10, oath_iii: -1 },
      equippedMilestone: 'collector',
      settings: { tipsEnabled: false, battleSpeed: 'fast' },
    });
    expect(meta.seenTips).toEqual(['burn', 'shop']);
    expect(meta.milestones).toEqual({ first_win: 100, all_wilds: 200 });
    // collector is not a valid unlocked milestone (bad timestamp), so the title is dropped.
    expect(meta.equippedMilestone).toBeUndefined();
    expect(meta.settings.tipsEnabled).toBe(false);
    expect(meta.settings.battleSpeed).toBe('fast');

    const titled = normalizeMeta({
      milestones: { first_win: 100, all_wilds: 200 },
      equippedMilestone: 'all_wilds',
      settings: { tipsEnabled: 'yes' },
    });
    expect(titled.equippedMilestone).toBe('all_wilds');
    expect(titled.settings.tipsEnabled).toBe(true);

    const lockedTitle = normalizeMeta({ milestones: { first_win: 100 }, equippedMilestone: 'all_wilds' });
    expect(lockedTitle.equippedMilestone).toBeUndefined();
  });

  it('keeps optional follow-up fields on climb log entries', () => {
    const meta = normalizeMeta({
      runHistory: [
        {
          id: 'run-followup',
          finishedAt: 1_700_000_000_000,
          starterId: 'emberkit',
          seed: 42,
          oath: 0,
          isDaily: true,
          dailyDate: '2026-12-27',
          won: false,
          floor: 5,
          score: 300,
          caught: 1,
          relics: [],
          party: ['emberkit'],
          summitLeg: 0,
          dailyPractice: true,
          dailyArchive: true,
          assisted: true,
          deckSize: 18,
          partySize: 2,
        },
      ],
    });
    expect(meta.runHistory[0]).toMatchObject({
      dailyPractice: true,
      dailyArchive: true,
      assisted: true,
      deckSize: 18,
      partySize: 2,
    });
  });

  it('migrates a v5 run to v6 with safe defaults, including battle log', () => {
    const source = selectNode(createRun('emberkit', { seed: 42 }), 'n-0-0').run;
    const v5 = structuredCloneRecord(source) as unknown as Record<string, unknown>;
    v5.version = 5;
    delete v5.dailyArchive;
    delete v5.starterLoadout;
    delete v5.assists;
    delete v5.requests;
    delete v5.recentBondGains;
    delete v5.bondLevelUps;
    delete v5.newMilestones;
    const battle = v5.battle as Record<string, unknown>;
    delete battle.log;

    const migrated = migrateRun(v5);
    expect(migrated).not.toBeNull();
    if (!migrated) return;
    expect(migrated.version).toBe(SAVE_VERSION);
    expect(migrated.dailyArchive).toBe(false);
    expect(migrated.starterLoadout).toBe('classic');
    expect(migrated.assists).toEqual({ extraHp: false, softerEnemies: false });
    expect(migrated.requests).toEqual({ active: null, completed: [], lastResult: null });
    expect(migrated.recentBondGains).toEqual({});
    expect(migrated.bondLevelUps).toEqual([]);
    expect(migrated.newMilestones).toEqual([]);
    expect(migrated.battle?.log).toEqual([]);
    expect(v5.version).toBe(5);
  });

  it('round-trips valid follow-up run state through export and import', () => {
    const run = selectNode(createRun('emberkit', { seed: 77 }), 'n-0-0').run;
    const custom = structuredCloneRecord(run) as RunState;
    custom.dailyArchive = false;
    custom.starterLoadout = 'alternate';
    custom.assists = { extraHp: true, softerEnemies: true };
    custom.requests = {
      active: { defId: 'emberkit_three_flames', speciesId: 'emberkit', progress: 2, target: 3, ready: false },
      completed: [],
      lastResult: null,
    };
    custom.recentBondGains = { emberkit: 2 };
    custom.bondLevelUps = [{ speciesId: 'emberkit', fromLevel: 0, toLevel: 1 }];
    custom.newMilestones = ['first_win'];
    if (custom.battle) {
      custom.battle.enemies[0].assistDamageMult = 0.75;
      custom.battle.log = [
        { id: 1, turn: 1, kind: 'system', text: 'Battle start.' },
        { id: 2, turn: 1, kind: 'damage', text: 'Ember Pounce deals 7 damage.', detail: 'Base 7 → 7.' },
      ];
    }

    const parsed = parseImportedSave(exportSaveText(sampleMeta(), custom));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.run).toEqual(custom);
  });

  it('rejects damaged follow-up fields but accepts valid request, bond, assist and log state', () => {
    const good = structuredCloneRecord(selectNode(createRun('emberkit', { seed: 42 }), 'n-0-0').run) as RunState;
    const withState = (mutate: (run: RunState) => void): RunState => {
      const copy = structuredCloneRecord(good);
      mutate(copy);
      return copy;
    };

    const valid = withState((run) => {
      run.starterLoadout = 'alternate';
      run.assists = { extraHp: true, softerEnemies: false };
      run.requests = {
        active: { defId: 'emberkit_three_flames', speciesId: 'emberkit', progress: 1, target: 3 },
        completed: [],
        lastResult: null,
      };
      run.recentBondGains = { emberkit: 1 };
      run.bondLevelUps = [{ speciesId: 'emberkit', fromLevel: 1, toLevel: 2 }];
      run.newMilestones = ['first_win'];
      if (run.battle) run.battle.enemies[0].assistDamageMult = 0.75;
    });
    expect(migrateRun(structuredCloneRecord(valid))).not.toBeNull();

    const badCases: Array<[string, RunState]> = [
      ['bad loadout', withState((run) => { run.starterLoadout = 'turbo' as never; })],
      ['bad assists', withState((run) => { run.assists = { extraHp: true } as never; })],
      ['bad assist multiplier', withState((run) => { if (run.battle) run.battle.enemies[0].assistDamageMult = 1.5; })],
      ['unknown request def', withState((run) => { run.requests = { active: { defId: 'fake', speciesId: 'emberkit', progress: 0, target: 1 }, completed: [], lastResult: null }; })],
      ['request species mismatch', withState((run) => { run.requests = { active: { defId: 'emberkit_three_flames', speciesId: 'tidepaw', progress: 0, target: 3 }, completed: [], lastResult: null }; })],
      ['request target mismatch', withState((run) => { run.requests = { active: { defId: 'emberkit_three_flames', speciesId: 'emberkit', progress: 0, target: 9 }, completed: [], lastResult: null }; })],
      ['duplicate completed request', withState((run) => { run.requests = { active: null, completed: ['emberkit_three_flames', 'emberkit_three_flames'], lastResult: null }; })],
      ['active request also completed', withState((run) => { run.requests = { active: { defId: 'emberkit_three_flames', speciesId: 'emberkit', progress: 0, target: 3 }, completed: ['emberkit_three_flames'], lastResult: null }; })],
      ['bad bond map', withState((run) => { run.recentBondGains = { emberkit: -1 }; })],
      ['bond level too high', withState((run) => { run.bondLevels = { emberkit: 4 }; })],
      ['request progress too high', withState((run) => { run.requests = { active: { defId: 'emberkit_three_flames', speciesId: 'emberkit', progress: 4, target: 3 }, completed: [], lastResult: null }; })],
      ['battle log ids out of order', withState((run) => { if (run.battle) run.battle.log = [{ id: 2, turn: 1, kind: 'system', text: 'Two.' }, { id: 1, turn: 1, kind: 'system', text: 'One.' }]; })],
      ['bad bond level ups', withState((run) => { run.bondLevelUps = [{ speciesId: 'emberkit', fromLevel: 2, toLevel: 2 }]; })],
      ['bad milestone', withState((run) => { run.newMilestones = ['fake_milestone']; })],
      ['bad battle log', withState((run) => { if (run.battle) run.battle.log = [{ id: 1, turn: 1, kind: 'system', text: '' }]; })],
      ['bad log kind', withState((run) => { if (run.battle) run.battle.log = [{ id: 1, turn: 1, kind: 'magic' as never, text: 'hi' }]; })],
      ['bad daily archive flag', withState((run) => { run.dailyArchive = 'yes' as never; })],
      ['bad reward request result', withState((run) => {
        run.phase = 'reward';
        run.battle = null;
        run.reward = {
          nodeId: run.map.rows[0][0].id,
          nodeType: 'wild',
          gold: 10,
          cardChoices: ['ember_pounce'],
          cardChoiceMade: false,
          chosenCardId: null,
          requestResult: {
            defId: 'emberkit_three_flames',
            speciesId: 'tidepaw',
            title: 'Keep the Hearth Lit',
            rewardText: '+3 bond with Emberkit',
          },
        };
      })],
    ];
    for (const [label, value] of badCases) {
      expect(migrateRun(value), label).toBeNull();
    }
  });
});

describe('Climb report stats persistence', () => {
  it('round-trips valid Climb report stats through export and import', () => {
    const run = selectNode(createRun('emberkit', { seed: 77 }), 'n-0-0').run;
    const custom = structuredCloneRecord(run) as RunState;
    custom.stats = {
      damageDealt: 214,
      cardsPlayed: 37,
      cardDamage: { ember_pounce: 150, blaze_rush: 64 },
      bondEarned: 11,
    };

    const parsed = parseImportedSave(exportSaveText(sampleMeta(), custom));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.run?.stats).toEqual(custom.stats);
  });

  it('cleans damaged stats instead of rejecting the run', () => {
    const base = selectNode(createRun('emberkit', { seed: 77 }), 'n-0-0').run;
    const dirty = structuredCloneRecord(base) as unknown as Record<string, unknown>;
    dirty.stats = {
      damageDealt: 40.9,
      cardsPlayed: 5,
      bondEarned: 1e15,
      cardDamage: { ember_pounce: 21.5, not_a_card: 50, cinder_guard: -3 },
    };
    const migrated = migrateRun(dirty);
    expect(migrated).not.toBeNull();
    expect(migrated?.stats).toEqual({
      damageDealt: 40,
      cardsPlayed: 5,
      bondEarned: RUN_STAT_MAX,
      cardDamage: { ember_pounce: 21 },
    });
  });

  it('drops stats with damaged counters and keeps old runs without stats', () => {
    const base = selectNode(createRun('emberkit', { seed: 77 }), 'n-0-0').run;
    const broken = structuredCloneRecord(base) as unknown as Record<string, unknown>;
    broken.stats = { damageDealt: 10, cardsPlayed: -2, bondEarned: 0, cardDamage: {} };
    const migratedBroken = migrateRun(broken);
    expect(migratedBroken).not.toBeNull();
    expect(migratedBroken?.stats).toBeUndefined();

    const notObject = structuredCloneRecord(base) as unknown as Record<string, unknown>;
    notObject.stats = 'broken';
    const migratedBad = migrateRun(notObject);
    expect(migratedBad).not.toBeNull();
    expect(migratedBad?.stats).toBeUndefined();

    const noStats = structuredCloneRecord(base) as unknown as Record<string, unknown>;
    delete noStats.stats;
    const migratedOld = migrateRun(noStats);
    expect(migratedOld).not.toBeNull();
    expect(migratedOld?.stats).toBeUndefined();
  });
});
