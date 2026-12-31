import { describe, expect, it } from 'vitest';
import { CHALLENGE_IDS } from '../src/game/challenges';
import { STARTER_IDS } from '../src/data/monsters';
// The simulator runs its CLI only when executed directly, so importing it is safe in tests.
import {
  BASELINE_CONFIGS,
  MAX_SIM_SUMMIT_LEGS,
  PROFILE_NAMES,
  parseArgs,
  parseBaselineFile,
  parseChallenge,
  parseLoadout,
  parseStarterList,
  parseSummitLegs,
  runSimulation,
} from '../scripts/simulate';

const ZERO_METRICS = {
  runs: 1,
  wins: 0,
  winRatePct: 0,
  avgFloor: 1,
  avgScore: 0,
  avgCaught: 0,
  avgGold: 0,
  bossReached: 0,
  bossWins: 0,
  bossReachRatePct: 0,
  bossWinRatePct: 0,
  aborted: 0,
  lossRateByFloorPct: Array.from({ length: 13 }, () => 0),
};

describe('simulator CLI options', () => {
  it('keeps classic defaults', () => {
    const options = parseArgs([]);
    expect(options.runs).toBe(200);
    expect(options.oath).toBe(0);
    expect(options.profile).toBe('balanced');
    expect(options.starters).toEqual(['emberkit', 'tidepaw', 'mossling']);
    expect(options.loadout).toBe('classic');
    expect(options.challengeId).toBeNull();
    expect(options.summitLegs).toBe(0);
  });

  it('parses whole-game flags together', () => {
    const options = parseArgs([
      '25',
      '--starters=all',
      '--oath=10',
      '--seed=42',
      '--profile=cautious',
      '--loadout=alternate',
      '--challenge=mono_element',
      '--summit=2',
      '--verbose',
    ]);
    expect(options.runs).toBe(25);
    expect(options.starters).toEqual([...STARTER_IDS]);
    expect(options.starters).toContain('voltfin');
    expect(options.oath).toBe(10);
    expect(options.baseSeed).toBe(42);
    expect(options.profile).toBe('cautious');
    expect(options.loadout).toBe('alternate');
    expect(options.challengeId).toBe('mono_element');
    expect(options.summitLegs).toBe(2);
    expect(options.verbose).toBe(true);
  });

  it('supports space-separated values and challenge none', () => {
    const options = parseArgs(['--loadout', 'classic', '--challenge', 'none', '--summit', '1']);
    expect(options.loadout).toBe('classic');
    expect(options.challengeId).toBeNull();
    expect(options.summitLegs).toBe(1);
  });

  it('parses starter lists, loadouts, challenges and Summit depth', () => {
    expect(parseStarterList('base')).toEqual(['emberkit', 'tidepaw', 'mossling']);
    expect(parseStarterList('all')).toEqual(['emberkit', 'tidepaw', 'mossling', 'voltfin']);
    expect(parseStarterList('voltfin,voltfin,emberkit')).toEqual(['voltfin', 'emberkit']);
    expect(PROFILE_NAMES).toContain('balanced');
    expect(parseLoadout('classic')).toBe('classic');
    expect(parseLoadout('alternate')).toBe('alternate');
    expect(parseChallenge('none')).toBeNull();
    for (const id of CHALLENGE_IDS) expect(parseChallenge(id)).toBe(id);
    expect(parseSummitLegs('0')).toBe(0);
    expect(parseSummitLegs(String(MAX_SIM_SUMMIT_LEGS))).toBe(MAX_SIM_SUMMIT_LEGS);
  });
});

describe('whole-game baseline matrix', () => {
  it('keeps the original configs and adds whole-roster, alternate, high Oath, challenge, and Summit rows', () => {
    const names = BASELINE_CONFIGS.map((config) => config.name);
    expect(new Set(names).size).toBe(names.length);
    for (const original of ['balanced-oath0', 'cautious-oath0', 'greedy-oath0', 'balanced-oath3']) {
      expect(names).toContain(original);
    }

    const allStarters = BASELINE_CONFIGS.find((config) => config.name === 'all-starters-oath0');
    expect(allStarters?.starters).toBe('all');
    expect(parseStarterList(allStarters?.starters ?? 'base')).toContain('voltfin');

    expect(BASELINE_CONFIGS.some((config) => config.loadout === 'alternate')).toBe(true);
    expect(BASELINE_CONFIGS.some((config) => config.oath >= 7)).toBe(true);
    expect(BASELINE_CONFIGS.some((config) => config.oath === 10)).toBe(true);
    expect(BASELINE_CONFIGS.some((config) => config.summitLegs >= 1)).toBe(true);

    for (const id of CHALLENGE_IDS) {
      expect(BASELINE_CONFIGS.some((config) => config.challengeId === id), id).toBe(true);
    }
  });

  it('has valid fields and reasonable run counts for every config', () => {
    for (const config of BASELINE_CONFIGS) {
      expect(PROFILE_NAMES).toContain(config.profile);
      expect(config.oath).toBeGreaterThanOrEqual(0);
      expect(config.oath).toBeLessThanOrEqual(10);
      expect(config.runs).toBeGreaterThanOrEqual(80);
      expect(config.runs).toBeLessThanOrEqual(200);
      expect(Number.isInteger(config.baseSeed)).toBe(true);
      expect(config.baseSeed).toBeGreaterThanOrEqual(0);
      expect(['base', 'all']).toContain(config.starters);
      expect(['classic', 'alternate']).toContain(config.loadout);
      if (config.challengeId !== null) expect(CHALLENGE_IDS).toContain(config.challengeId);
      expect(config.summitLegs).toBeGreaterThanOrEqual(0);
      expect(config.summitLegs).toBeLessThanOrEqual(MAX_SIM_SUMMIT_LEGS);
    }
    // Runs across the matrix stay within a practical CI budget.
    const totalRuns = BASELINE_CONFIGS.reduce((sum, config) => sum + config.runs, 0);
    expect(totalRuns).toBeLessThanOrEqual(1800);
  });

  it('accepts the expanded config shape in baseline files and normalizes older entries', () => {
    const file = parseBaselineFile(
      JSON.stringify({
        format: 'wildkin-balance-baseline',
        version: 1,
        tolerances: {},
        configs: [
          {
            name: 'legacy-entry',
            profile: 'balanced',
            oath: 0,
            runs: 10,
            baseSeed: 1,
            starters: 'base',
            metrics: ZERO_METRICS,
          },
          {
            name: 'expanded-entry',
            profile: 'cautious',
            oath: 7,
            runs: 100,
            baseSeed: 2,
            starters: 'all',
            loadout: 'alternate',
            challengeId: 'mono_element',
            summitLegs: 1,
            metrics: ZERO_METRICS,
          },
        ],
      }),
    );
    expect(file.configs[0]).toMatchObject({
      loadout: 'classic',
      challengeId: null,
      summitLegs: 0,
      starters: 'base',
    });
    expect(file.configs[1]).toMatchObject({
      loadout: 'alternate',
      challengeId: 'mono_element',
      summitLegs: 1,
      starters: 'all',
    });
  });
});

describe('simulator whole-game reports', () => {
  it('reports per-Warden rows and Summit stats deterministically', () => {
    const options = {
      runs: 4,
      oath: 0,
      starters: ['tidepaw'],
      baseSeed: 11000,
      profile: 'balanced' as const,
      verbose: false,
      loadout: 'classic' as const,
      challengeId: null,
      summitLegs: 1,
    };
    const first = runSimulation(options);
    const second = runSimulation(options);
    expect(first.wardenRows.map((row) => row.speciesId)).toEqual(['gloomstag', 'terravore', 'rimefang']);
    for (const row of first.wardenRows) {
      expect(row.baseFought).toBe(row.baseWins + row.baseLosses);
      expect(row.summitFought).toBe(row.summitWins + row.summitLosses);
    }
    expect(first.summitStats.legsCleared).toBeLessThanOrEqual(first.summitStats.legsEntered);
    expect(first.summitStats.wardenWins + first.summitStats.wardenLosses).toBe(first.summitStats.wardenFights);
    expect(first.metrics).toEqual(second.metrics);
    expect(first.outcomes.map((outcome) => outcome.floor)).toEqual(second.outcomes.map((outcome) => outcome.floor));
    expect(first.perStarter.has('tidepaw')).toBe(true);
    expect(first.outcomes.every((outcome) => !outcome.aborted)).toBe(true);
  });

  it('plumbs alternate loadouts, challenges, and Summit legs into real runs', () => {
    const runOne = (patch: Partial<Parameters<typeof runSimulation>[0]>) =>
      runSimulation({
        runs: 1,
        oath: 0,
        starters: ['tidepaw'],
        baseSeed: 42,
        profile: 'balanced',
        verbose: false,
        ...patch,
      });

    const alternate = runOne({ loadout: 'alternate' });
    expect(alternate.outcomes[0]?.aborted).toBe(false);
    expect(alternate.config.loadout).toBe('alternate');

    const challenge = runOne({ challengeId: 'no_relics' });
    expect(challenge.outcomes[0]?.aborted).toBe(false);
    expect(challenge.config.challengeId).toBe('no_relics');

    const summit = runOne({ summitLegs: 1 });
    expect(summit.outcomes[0]?.aborted).toBe(false);
    expect(summit.config.summitLegs).toBe(1);
    expect(Array.isArray(summit.outcomes[0]?.wardenFights)).toBe(true);
  });
});
