import { describe, expect, it } from 'vitest';
import {
  DAILY_SEED_PREFIX,
  MAX_SEED,
  formatSeed,
  formatShareText,
  msUntilNextUtcMidnight,
  getDailySeed,
  getUtcDateKey,
  hashString,
  isValidSeed,
  parseSeed,
  randomSeed,
} from '../src/game/seed';
import {
  OATH_RULES,
  clampOath,
  getActiveOathRules,
  oathEnemyHpMultiplier,
  oathEnemyStartStrength,
  oathGoldMultiplier,
  oathLabel,
  oathRestHealBase,
  oathRoman,
} from '../src/game/oath';
import type { BattleKind } from '../src/game/types';

describe('seed helpers', () => {
  it('formats and parses seed codes as base-36 round trips', () => {
    expect(formatSeed(123456789)).toBe('21I3V9');
    expect(parseSeed('21I3V9')).toBe(123456789);

    const values = [
      0,
      1,
      2,
      35,
      36,
      37,
      1295,
      1296,
      123456789,
      0xfffffffe,
      0xffffffff,
      0x100000000,
      MAX_SEED - 1,
      MAX_SEED,
    ];
    for (let i = 0; i < 300; i += 1) values.push(Math.imul(i + 1, 2654435761) >>> 0);
    // Deterministic 7-character codes across the full 36^7 range.
    for (let i = 0; i < 67; i += 1) {
      let code = '';
      let state = Math.imul(i + 1, 2654435761) >>> 0;
      for (let c = 0; c < 7; c += 1) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        code += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ23456789'[state % 32];
      }
      values.push(parseSeed(code) as number);
    }

    for (const value of values) {
      expect(isValidSeed(value)).toBe(true);
      const code = formatSeed(value);
      expect(code).toMatch(/^[0-9A-Z]{1,7}$/);
      expect(parseSeed(code)).toBe(value);
      expect(parseSeed(code.toLowerCase())).toBe(value);
      expect(parseSeed(`#${code}`)).toBe(value);
      expect(parseSeed(`  ${code.toLowerCase()}  `)).toBe(value);
    }
    expect(formatSeed(0)).toBe('0');
    expect(formatSeed(0xffffffff)).toBe('1Z141Z3');
    expect(parseSeed('1Z141Z3')).toBe(0xffffffff);
    expect(formatSeed(0x100000000)).toBe('1Z141Z4');
    expect(parseSeed('1Z141Z4')).toBe(0x100000000);
    expect(MAX_SEED).toBe(78364164095);
    expect(parseSeed('WILDKIN')).toBe(70781330975);
    expect(formatSeed(70781330975)).toBe('WILDKIN');
    expect(parseSeed('ZZZZZZZ')).toBe(MAX_SEED);
    expect(formatSeed(MAX_SEED)).toBe('ZZZZZZZ');
  });

  it('rejects invalid seed codes and values outside the 7-character range', () => {
    for (const raw of ['', '   ', '#', 'ABC DEF', '12345678', '!!!', 'ABC-123', 'ABC_123', 'ZZZZZZZZ', 'é']) {
      expect(parseSeed(raw), `expected ${JSON.stringify(raw)} to be rejected`).toBeNull();
    }
    for (const value of [-1, 1.5, MAX_SEED + 1, Number.NaN, Number.POSITIVE_INFINITY, 'WILDKIN', null, undefined]) {
      expect(isValidSeed(value)).toBe(false);
    }
  });

  it('builds UTC date keys and shared daily seeds', () => {
    const beforeMidnight = new Date('2026-12-27T23:59:59.999Z');
    const midnight = new Date('2026-12-28T00:00:00.000Z');
    expect(getUtcDateKey(beforeMidnight)).toBe('2026-12-27');
    expect(getUtcDateKey(midnight)).toBe('2026-12-28');

    const a1 = getDailySeed(beforeMidnight);
    const a2 = getDailySeed(new Date('2026-12-27T00:00:00.000Z'));
    const b = getDailySeed(midnight);

    expect(a1.dateKey).toBe('2026-12-27');
    expect(a2.dateKey).toBe('2026-12-27');
    expect(a1).toEqual(a2);
    expect(a1.seed).toBe(hashString(`${DAILY_SEED_PREFIX}2026-12-27`));
    expect(b.dateKey).toBe('2026-12-28');
    expect(b.seed).not.toBe(a1.seed);
    expect(Number.isInteger(a1.seed)).toBe(true);
    expect(a1.seed).toBeGreaterThanOrEqual(0);
    expect(a1.seed).toBeLessThanOrEqual(0xffffffff);
    expect(b.seed).toBeGreaterThanOrEqual(0);
    expect(b.seed).toBeLessThanOrEqual(0xffffffff);
  });

  it('returns fresh uint32 seeds', () => {
    const seeds = new Set<number>();
    for (let i = 0; i < 40; i += 1) {
      const seed = randomSeed();
      expect(Number.isInteger(seed)).toBe(true);
      expect(seed).toBeGreaterThanOrEqual(0);
      expect(seed).toBeLessThanOrEqual(0xffffffff);
      seeds.add(seed);
    }
    expect(seeds.size).toBeGreaterThan(1);
  });

  it('formats share text with optional Oath and Daily parts', () => {
    const play = '\nPlay: https://wildkin-d17iwz-preview.freebuff.site';
    expect(
      formatShareText({ starterName: 'Emberkit', seed: 123456789, score: 1240, floor: 8, won: false }),
    ).toBe(`Wildkin — Floor 8 with Emberkit · 1,240 pts · Seed 21I3V9${play}`);

    expect(
      formatShareText({
        starterName: 'Emberkit',
        seed: 123456789,
        score: 1240,
        floor: 13,
        won: true,
        oath: 2,
        isDaily: true,
        dailyDate: '2026-12-27',
      }),
    ).toBe(`Wildkin — WIN with Emberkit (Oath II) · 1,240 pts · Seed 21I3V9 · Daily 2026-12-27${play}`);

    const noOath = formatShareText({ starterName: 'Tidepaw', seed: 36, score: 0, floor: 1, won: false, oath: 0, isDaily: true });
    expect(noOath).toBe(`Wildkin — Floor 1 with Tidepaw · 0 pts · Seed 10${play}`);
    expect(noOath).not.toContain('Oath');
    expect(noOath).not.toContain('Daily');

    // 7-character codes such as WILDKIN appear unchanged in shared text.
    const bigSeed = formatShareText({ starterName: 'Tidepaw', seed: 70781330975, score: 10, floor: 1, won: false });
    expect(bigSeed).toContain('Seed WILDKIN');
    expect(bigSeed).toContain('Play: https://wildkin-d17iwz-preview.freebuff.site');

    // Summit runs name the Summit leg, and keep Oath and Daily parts.
    expect(
      formatShareText({
        starterName: 'Emberkit',
        seed: 123456789,
        score: 1400,
        floor: 16,
        won: false,
        oath: 2,
        isDaily: true,
        dailyDate: '2026-12-27',
        summitLeg: 1,
      }),
    ).toBe(
      `Wildkin — Summit 1 · Floor 16 with Emberkit (Oath II) · 1,400 pts · Seed 21I3V9 · Daily 2026-12-27${play}`,
    );
    expect(
      formatShareText({ starterName: 'Tidepaw', seed: 36, score: 2000, floor: 26, won: true, summitLeg: 1 }),
    ).toBe(`Wildkin — Summit 1 WIN with Tidepaw · 2,000 pts · Seed 10${play}`);

    expect(msUntilNextUtcMidnight(new Date(Date.UTC(2026, 11, 28, 23, 59, 59, 500)))).toBe(500);
    expect(msUntilNextUtcMidnight(new Date(Date.UTC(2026, 11, 28, 0, 0, 0)))).toBe(86_400_000);

    // Unscored runs keep their Assisted or practice marker in shared text.
    expect(
      formatShareText({
        starterName: 'Emberkit',
        seed: 123456789,
        score: 900,
        floor: 8,
        won: false,
        isDaily: true,
        dailyDate: '2026-12-27',
        dailyPractice: true,
      }),
    ).toBe(`Wildkin — Floor 8 with Emberkit · 900 pts · Seed 21I3V9 · Daily 2026-12-27 (practice)${play}`);
    expect(
      formatShareText({ starterName: 'Emberkit', seed: 123456789, score: 900, floor: 8, won: false, assisted: true }),
    ).toBe(`Wildkin — Floor 8 with Emberkit · 900 pts · Seed 21I3V9 · Assisted${play}`);
  });
});

describe('Warden’s Oath rules', () => {
  const kinds: BattleKind[] = ['wild', 'elite', 'boss'];

  it('clamps ranks and exposes labels', () => {
    expect(clampOath(-5)).toBe(0);
    expect(clampOath(0)).toBe(0);
    expect(clampOath(2.9)).toBe(2);
    expect(clampOath(5)).toBe(5);
    expect(clampOath(10)).toBe(10);
    expect(clampOath(99)).toBe(10);
    expect(clampOath(Number.NaN)).toBe(0);
    expect(clampOath(Number.POSITIVE_INFINITY)).toBe(0);

    expect(oathRoman(0)).toBe('');
    expect(oathRoman(1)).toBe('I');
    expect(oathRoman(5)).toBe('V');
    expect(oathRoman(6)).toBe('VI');
    expect(oathRoman(9)).toBe('IX');
    expect(oathRoman(10)).toBe('X');
    expect(oathRoman(99)).toBe('X');
    expect(oathLabel(0)).toBe('No Oath');
    expect(oathLabel(1)).toBe('Oath I');
    expect(oathLabel(4)).toBe('Oath IV');
    expect(oathLabel(10)).toBe('Oath X');

    expect(getActiveOathRules(0)).toEqual([]);
    expect(getActiveOathRules(1).map((rule) => rule.rank)).toEqual([1]);
    expect(getActiveOathRules(3).map((rule) => rule.rank)).toEqual([1, 2, 3]);
    expect(getActiveOathRules(9).map((rule) => rule.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(getActiveOathRules(10)).toEqual(OATH_RULES);
    expect(getActiveOathRules(99)).toEqual(OATH_RULES);
    expect(OATH_RULES).toHaveLength(10);
    expect(OATH_RULES.map((rule) => rule.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const rule of OATH_RULES) {
      expect(rule.name.length).toBeGreaterThan(0);
      expect(rule.description.length).toBeGreaterThan(0);
    }
  });

  it('stacks enemy max HP multipliers', () => {
    for (const kind of kinds) {
      expect(oathEnemyHpMultiplier(kind, 0)).toBe(1);
    }
    for (const rank of [1, 2, 3, 4]) {
      for (const kind of kinds) {
        expect(oathEnemyHpMultiplier(kind, rank)).toBeCloseTo(1.1, 10);
      }
    }
    expect(oathEnemyHpMultiplier('wild', 5)).toBeCloseTo(1.1, 10);
    expect(oathEnemyHpMultiplier('elite', 5)).toBeCloseTo(1.1, 10);
    expect(oathEnemyHpMultiplier('boss', 5)).toBeCloseTo(1.375, 10);
    for (const rank of [6, 9, 10]) {
      expect(oathEnemyHpMultiplier('wild', rank)).toBeCloseTo(1.1, 10);
      expect(oathEnemyHpMultiplier('elite', rank)).toBeCloseTo(1.1, 10);
      expect(oathEnemyHpMultiplier('boss', rank)).toBeCloseTo(1.375, 10);
    }
  });

  it('grants starting Strength only at Oath III and V', () => {
    for (const kind of kinds) {
      expect(oathEnemyStartStrength(kind, 0)).toBe(0);
      expect(oathEnemyStartStrength(kind, 2)).toBe(0);
      expect(oathEnemyStartStrength(kind, 3)).toBe(kind === 'wild' ? 0 : 1);
      expect(oathEnemyStartStrength(kind, 4)).toBe(kind === 'wild' ? 0 : 1);
      expect(oathEnemyStartStrength(kind, 5)).toBe(kind === 'wild' ? 0 : kind === 'elite' ? 1 : 3);
      expect(oathEnemyStartStrength(kind, 10)).toBe(kind === 'wild' ? 0 : kind === 'elite' ? 1 : 3);
    }
  });

  it('lowers rest healing and battle gold at the right ranks', () => {
    expect(oathRestHealBase(0)).toBe(0.3);
    expect(oathRestHealBase(1)).toBe(0.3);
    expect(oathRestHealBase(2)).toBe(0.2);
    expect(oathRestHealBase(5)).toBe(0.2);
    expect(oathRestHealBase(10)).toBe(0.2);

    expect(oathGoldMultiplier(0)).toBe(1);
    expect(oathGoldMultiplier(3)).toBe(1);
    expect(oathGoldMultiplier(4)).toBe(0.75);
    expect(oathGoldMultiplier(5)).toBe(0.75);
    expect(oathGoldMultiplier(10)).toBe(0.75);
  });
});
