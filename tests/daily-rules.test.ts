import { describe, expect, it } from 'vitest';
import { STARTER_IDS } from '../src/data/monsters';
import {
  DAILY_RULES,
  DAILY_RULE_IDS,
  dailyEnemyBurnBonus,
  dailyEnemyHpMultiplier,
  dailyExtraCardChoice,
  dailyGoldMultiplier,
  dailyRestHealBonus,
  dailyShopDiscount,
  dailyStartBlock,
  dailyStartStrength,
  dailyTurn1Draw,
  getDailyGoal,
  getDailyRule,
  getDailySetup,
  isDailyGoalMet,
} from '../src/game/daily';

const ALL_RULE_IDS = [
  'golden_hour',
  'healing_springs',
  'thick_hides',
  'rooted_start',
  'fair_prices',
  'deep_breath',
  'battle_focus',
  'bright_picks',
  'ember_tide',
];

describe('Daily Spire rules', () => {
  it('has nine unique rules with clear text', () => {
    expect(DAILY_RULES).toHaveLength(9);
    expect(DAILY_RULE_IDS).toEqual(ALL_RULE_IDS);
    expect(new Set(DAILY_RULE_IDS).size).toBe(DAILY_RULE_IDS.length);
    for (const rule of DAILY_RULES) {
      expect(rule.name.length).toBeGreaterThan(0);
      expect(rule.description.length).toBeGreaterThan(10);
      expect(getDailyRule(rule.id)).toEqual(rule);
    }
    expect(getDailyRule(null)).toBeNull();
    expect(getDailyRule('unknown_rule')).toBeNull();
  });

  it('applies each existing modifier only for its own rule', () => {
    expect(dailyGoldMultiplier({ dailyRuleId: 'golden_hour' })).toBe(1.25);
    expect(dailyGoldMultiplier({ dailyRuleId: 'fair_prices' })).toBe(1);
    expect(dailyRestHealBonus({ dailyRuleId: 'healing_springs' })).toBe(0.1);
    expect(dailyRestHealBonus({})).toBe(0);
    expect(dailyEnemyHpMultiplier({ dailyRuleId: 'thick_hides' })).toBe(1.1);
    expect(dailyEnemyHpMultiplier({ dailyRuleId: 'ember_tide' })).toBe(1);
    expect(dailyStartBlock({ dailyRuleId: 'rooted_start' })).toBe(5);
    expect(dailyStartBlock({ dailyRuleId: 'deep_breath' })).toBe(0);
    expect(dailyShopDiscount({ dailyRuleId: 'fair_prices' })).toBe(0.2);
    expect(dailyShopDiscount({ dailyRuleId: 'golden_hour' })).toBe(0);
  });

  it('applies the four new rule helpers only for their own rule', () => {
    expect(dailyTurn1Draw({ dailyRuleId: 'deep_breath' })).toBe(1);
    expect(dailyTurn1Draw({ dailyRuleId: 'battle_focus' })).toBe(0);
    expect(dailyStartStrength({ dailyRuleId: 'battle_focus' })).toBe(1);
    expect(dailyStartStrength({ dailyRuleId: 'bright_picks' })).toBe(0);
    expect(dailyExtraCardChoice({ dailyRuleId: 'bright_picks' })).toBe(1);
    expect(dailyExtraCardChoice({ dailyRuleId: 'ember_tide' })).toBe(0);
    expect(dailyEnemyBurnBonus({ dailyRuleId: 'ember_tide' })).toBe(2);
    expect(dailyEnemyBurnBonus({ dailyRuleId: 'deep_breath' })).toBe(0);
    expect(dailyTurn1Draw({})).toBe(0);
    expect(dailyStartStrength({})).toBe(0);
    expect(dailyExtraCardChoice({})).toBe(0);
    expect(dailyEnemyBurnBonus({})).toBe(0);
  });

  it('derives a deterministic setup whose rule comes from the rule list', () => {
    const seenRules = new Set<string>();
    const seenStarters = new Set<string>();
    for (let day = 1; day <= 60; day += 1) {
      const dateKey = `2027-01-${String((day % 28) + 1).padStart(2, '0')}`;
      const setup = getDailySetup(dateKey);
      expect(setup).toEqual(getDailySetup(dateKey));
      expect(setup.oath).toBe(2);
      expect(DAILY_RULE_IDS).toContain(setup.rule.id);
      expect(getDailyRule(setup.rule.id)?.name).toBe(setup.rule.name);
      expect(STARTER_IDS).toContain(setup.starterId);
      expect(Number.isInteger(setup.seed)).toBe(true);
      expect(setup.seed).toBeGreaterThanOrEqual(0);
      expect(setup.seed).toBeLessThanOrEqual(0xffffffff);
      seenRules.add(setup.rule.id);
      seenStarters.add(setup.starterId);
    }
    expect(seenRules.size).toBeGreaterThan(2);
    expect(seenStarters.size).toBeGreaterThan(1);
  });
});

describe('Daily goals', () => {
  const dates = Array.from({ length: 60 }, (_, i) => `2027-02-${String((i % 28) + 1).padStart(2, '0')}`);

  it('picks a deterministic goal for each date from the four goal kinds', () => {
    const kinds = new Map<string, { floor: number; requireWin?: boolean; label: string }>();
    for (const date of dates) {
      const goal = getDailyGoal(date);
      expect(goal).toEqual(getDailyGoal(date));
      expect(goal.label.length).toBeGreaterThan(0);
      expect([8, 10, 12, 13]).toContain(goal.floor);
      if (goal.floor === 13) expect(goal.requireWin).toBe(true);
      else expect(goal.requireWin).toBeUndefined();
      kinds.set(goal.label, goal);
    }
    expect(kinds.size).toBe(4);
    // Returning a copy keeps callers from changing the shared goal table.
    const goal = getDailyGoal(dates[0]);
    goal.label = 'changed';
    expect(getDailyGoal(dates[0]).label).not.toBe('changed');
  });

  it('marks a goal met only when the result reaches its floor (and wins for the Warden goal)', () => {
    const date = dates.find((item) => getDailyGoal(item).floor === 10) ?? dates[0];
    expect(getDailyGoal(date).floor).toBe(10);
    expect(isDailyGoalMet(undefined, date)).toBe(false);
    expect(isDailyGoalMet({ floor: 9, won: false }, date)).toBe(false);
    expect(isDailyGoalMet({ floor: 10, won: false }, date)).toBe(true);
    expect(isDailyGoalMet({ floor: 13, won: true }, date)).toBe(true);

    const winDate = dates.find((item) => getDailyGoal(item).requireWin === true) ?? dates[0];
    expect(getDailyGoal(winDate).requireWin).toBe(true);
    expect(isDailyGoalMet({ floor: 13, won: false }, winDate)).toBe(false);
    expect(isDailyGoalMet({ floor: 12, won: false }, winDate)).toBe(false);
    expect(isDailyGoalMet({ floor: 13, won: true }, winDate)).toBe(true);
  });
});
