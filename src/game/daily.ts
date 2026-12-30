import { STARTER_IDS } from '../data/monsters';
import { MAX_OATH } from './types';
import { getDailySeed, hashString } from './seed';

/** One rotating rule applies to every Daily Spire run on a UTC date. */
export interface DailyRule {
  id: string;
  name: string;
  description: string;
}

export const DAILY_RULES: DailyRule[] = [
  {
    id: 'golden_hour',
    name: 'Golden Hour',
    description: 'Battle gold rewards are 25% higher.',
  },
  {
    id: 'healing_springs',
    name: 'Healing Springs',
    description: 'Rest sites heal an extra 10% of max HP.',
  },
  {
    id: 'thick_hides',
    name: 'Thick Hides',
    description: 'All enemies have 10% more max HP.',
  },
  {
    id: 'rooted_start',
    name: 'Rooted Start',
    description: 'Each battle starts with 5 Block on your active wildkin.',
  },
  {
    id: 'fair_prices',
    name: 'Fair Prices',
    description: 'Shop prices are 20% lower.',
  },
  {
    id: 'deep_breath',
    name: 'Deep Breath',
    description: 'Draw 1 extra card on turn 1 of each battle.',
  },
  {
    id: 'battle_focus',
    name: 'Battle Focus',
    description: 'Each party member starts every battle with 1 Strength.',
  },
  {
    id: 'bright_picks',
    name: 'Bright Picks',
    description: 'Battle card rewards offer 4 choices instead of 3.',
  },
  {
    id: 'ember_tide',
    name: 'Ember Tide',
    description: 'Burn deals 2 more damage each time it ticks on an enemy.',
  },
];

export const DAILY_RULE_IDS: string[] = DAILY_RULES.map((rule) => rule.id);

export interface DailySetup {
  dateKey: string;
  seed: number;
  starterId: string;
  oath: number;
  rule: DailyRule;
}

/**
 * Dates before this cutoff keep the original five-rule pool, so Daily archive
 * dates played before the new rules were added still replay with the rule they
 * had. New dates use all nine rules.
 */
export const DAILY_LEGACY_RULE_CUTOFF = '2026-12-30';
const LEGACY_DAILY_RULE_COUNT = 5;

/** Rule pool for one UTC date: the original five for old dates, all rules for new dates. */
export function getDailyRulePool(dateKey: string): DailyRule[] {
  if (dateKey < DAILY_LEGACY_RULE_CUTOFF) return DAILY_RULES.slice(0, LEGACY_DAILY_RULE_COUNT);
  return DAILY_RULES;
}

/** Fixed Daily Spire setup for a UTC date: shared seed, fixed starter, Oath and rule. */
export function getDailySetup(dateKey: string, seed?: number): DailySetup {
  const resolvedSeed = seed ?? getDailySeed(new Date(`${dateKey}T00:00:00Z`)).seed;
  const starterId = STARTER_IDS[hashString(`daily-starter:${dateKey}`) % STARTER_IDS.length];
  // Daily always uses a fixed Oath. Oath II keeps the shared challenge meaningful without stacking all ten ranks.
  const oath = Math.min(MAX_OATH, 2);
  const pool = getDailyRulePool(dateKey);
  const rule = pool[hashString(`daily-rule:${dateKey}`) % pool.length];
  return { dateKey, seed: resolvedSeed, starterId, oath, rule };
}

export function getDailyRule(ruleId: string | null | undefined): DailyRule | null {
  if (!ruleId) return null;
  return DAILY_RULES.find((rule) => rule.id === ruleId) ?? null;
}

export function dailyGoldMultiplier(run: { dailyRuleId?: string }): number {
  return run.dailyRuleId === 'golden_hour' ? 1.25 : 1;
}

/** Extra rest heal fraction added to the base rest heal. */
export function dailyRestHealBonus(run: { dailyRuleId?: string }): number {
  return run.dailyRuleId === 'healing_springs' ? 0.1 : 0;
}

export function dailyEnemyHpMultiplier(run: { dailyRuleId?: string }): number {
  return run.dailyRuleId === 'thick_hides' ? 1.1 : 1;
}

export function dailyStartBlock(run: { dailyRuleId?: string }): number {
  return run.dailyRuleId === 'rooted_start' ? 5 : 0;
}

/** Fraction discount (0.2 = 20% off). */
export function dailyShopDiscount(run: { dailyRuleId?: string }): number {
  return run.dailyRuleId === 'fair_prices' ? 0.2 : 0;
}

/** Extra cards drawn on turn 1 of each battle. */
export function dailyTurn1Draw(run: { dailyRuleId?: string }): number {
  return run.dailyRuleId === 'deep_breath' ? 1 : 0;
}

/** Strength each party member starts every battle with. */
export function dailyStartStrength(run: { dailyRuleId?: string }): number {
  return run.dailyRuleId === 'battle_focus' ? 1 : 0;
}

/** Extra card choices offered by battle card rewards. */
export function dailyExtraCardChoice(run: { dailyRuleId?: string }): number {
  return run.dailyRuleId === 'bright_picks' ? 1 : 0;
}

/** Extra damage enemy Burn ticks deal. */
export function dailyEnemyBurnBonus(run: { dailyRuleId?: string }): number {
  return run.dailyRuleId === 'ember_tide' ? 2 : 0;
}

/** Local Daily goal: a score-free target shown on the title screen and Field Guide. */
export interface DailyGoal {
  /** Floor that must be reached (Daily result floor: 13 = Warden). */
  floor: number;
  /** True for the Warden goal, which needs a win (a floor-13 loss is not enough). */
  requireWin?: boolean;
  label: string;
}

const DAILY_GOALS: DailyGoal[] = [
  { floor: 8, label: 'Reach floor 8' },
  { floor: 10, label: 'Reach floor 10' },
  { floor: 12, label: 'Reach floor 12' },
  { floor: 13, requireWin: true, label: 'Defeat the Grove Warden' },
];

/** Deterministic local goal for a UTC Daily date. */
export function getDailyGoal(dateKey: string): DailyGoal {
  const goal = DAILY_GOALS[hashString(`daily-goal:${dateKey}`) % DAILY_GOALS.length] ?? DAILY_GOALS[0];
  return { ...goal };
}

/** True when a scored Daily result meets that date's goal. Practice runs are not passed here. */
export function isDailyGoalMet(
  result: { floor: number; won: boolean } | null | undefined,
  dateKey: string,
): boolean {
  if (!result) return false;
  const goal = getDailyGoal(dateKey);
  if (goal.requireWin && !result.won) return false;
  return result.floor >= goal.floor;
}
