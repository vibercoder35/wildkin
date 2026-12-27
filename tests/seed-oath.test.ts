import { describe, expect, it } from 'vitest';
import {
  DAILY_SEED_PREFIX,
  formatSeed,
  formatShareText,
  getDailySeed,
  getUtcDateKey,
  hashString,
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

    const values = [0, 1, 2, 35, 36, 37, 1295, 1296, 123456789, 0xfffffffe, 0xffffffff];
    for (let i = 0; i < 300; i += 1) values.push(Math.imul(i + 1, 2654435761) >>> 0);

    for (const value of values) {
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
  });

  it('rejects invalid seed codes', () => {
    for (const raw of ['', '   ', '#', 'ABC DEF', '12345678', '!!!', 'ABC-123', 'ABC_123', 'ZZZZZZZZ', 'é']) {
      expect(parseSeed(raw), `expected ${JSON.stringify(raw)} to be rejected`).toBeNull();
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
    expect(
      formatShareText({ starterName: 'Emberkit', seed: 123456789, score: 1240, floor: 8, won: false }),
    ).toBe('Wildkin — Floor 8 with Emberkit · 1,240 pts · Seed 21I3V9');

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
    ).toBe('Wildkin — WIN with Emberkit (Oath II) · 1,240 pts · Seed 21I3V9 · Daily 2026-12-27');

    const noOath = formatShareText({ starterName: 'Tidepaw', seed: 36, score: 0, floor: 1, won: false, oath: 0, isDaily: true });
    expect(noOath).toBe('Wildkin — Floor 1 with Tidepaw · 0 pts · Seed 10');
    expect(noOath).not.toContain('Oath');
    expect(noOath).not.toContain('Daily');
  });
});

describe('Warden’s Oath rules', () => {
  const kinds: BattleKind[] = ['wild', 'elite', 'boss'];

  it('clamps ranks and exposes labels', () => {
    expect(clampOath(-5)).toBe(0);
    expect(clampOath(0)).toBe(0);
    expect(clampOath(2.9)).toBe(2);
    expect(clampOath(5)).toBe(5);
    expect(clampOath(99)).toBe(5);
    expect(clampOath(Number.NaN)).toBe(0);
    expect(clampOath(Number.POSITIVE_INFINITY)).toBe(0);

    expect(oathRoman(0)).toBe('');
    expect(oathRoman(1)).toBe('I');
    expect(oathRoman(5)).toBe('V');
    expect(oathRoman(99)).toBe('V');
    expect(oathLabel(0)).toBe('No Oath');
    expect(oathLabel(1)).toBe('Oath I');
    expect(oathLabel(4)).toBe('Oath IV');

    expect(getActiveOathRules(0)).toEqual([]);
    expect(getActiveOathRules(1).map((rule) => rule.rank)).toEqual([1]);
    expect(getActiveOathRules(3).map((rule) => rule.rank)).toEqual([1, 2, 3]);
    expect(getActiveOathRules(9)).toEqual(OATH_RULES);
    expect(OATH_RULES).toHaveLength(5);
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
  });

  it('grants starting Strength only at Oath III and V', () => {
    for (const kind of kinds) {
      expect(oathEnemyStartStrength(kind, 0)).toBe(0);
      expect(oathEnemyStartStrength(kind, 2)).toBe(0);
      expect(oathEnemyStartStrength(kind, 3)).toBe(kind === 'wild' ? 0 : 1);
      expect(oathEnemyStartStrength(kind, 4)).toBe(kind === 'wild' ? 0 : 1);
      expect(oathEnemyStartStrength(kind, 5)).toBe(kind === 'wild' ? 0 : kind === 'elite' ? 1 : 3);
    }
  });

  it('lowers rest healing and battle gold at the right ranks', () => {
    expect(oathRestHealBase(0)).toBe(0.3);
    expect(oathRestHealBase(1)).toBe(0.3);
    expect(oathRestHealBase(2)).toBe(0.2);
    expect(oathRestHealBase(5)).toBe(0.2);

    expect(oathGoldMultiplier(0)).toBe(1);
    expect(oathGoldMultiplier(3)).toBe(1);
    expect(oathGoldMultiplier(4)).toBe(0.75);
    expect(oathGoldMultiplier(5)).toBe(0.75);
  });
});
